import type { Order, PaymentState } from '../types/catering';

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const MONTHS_LONG_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_LONG_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return rupiahFormatter.format(safe);
}

export function formatNumber(val: number): string {
  const safe = Number.isFinite(val) ? Math.round(val) : 0;
  return numberFormatter.format(safe);
}

export function parseIsoDateLocal(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIsoLocal(baseIso: string, offsetDays: number): string {
  const base = parseIsoDateLocal(baseIso) || new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, '0');
  const d = String(next.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateShortId(dateStr: string): string {
  const d = parseIsoDateLocal(dateStr);
  if (!d) return dateStr || '-';
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateLongId(dateStr: string): string {
  const d = parseIsoDateLocal(dateStr);
  if (!d) return dateStr || '-';
  return `${DAYS_LONG_ID[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateCompactDay(dateStr: string): string {
  const d = parseIsoDateLocal(dateStr);
  if (!d) return dateStr;
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]}`;
}

export function formatRelativeDateLabel(dateStr: string): string {
  const today = getTodayIsoLocal();
  const tomorrow = addDaysIsoLocal(today, 1);
  if (dateStr === today) return 'Hari ini';
  if (dateStr === tomorrow) return 'Besok';
  return formatDateShortId(dateStr);
}

export function dateKeyFromIso(dateStr: string): string {
  return dateStr.replace(/-/g, '');
}

export function formatOrderNumber(dateKey: string, seq: number): string {
  const padded = String(seq).padStart(3, '0');
  return `CTR-${dateKey}-${padded}`;
}

export function getPaymentState(order: Pick<Order, 'totalPrice' | 'dpAmount' | 'settlementAmount' | 'remainingAmount'>): PaymentState {
  if (order.totalPrice > 0 && order.remainingAmount === 0) return 'lunas';
  if (order.dpAmount + order.settlementAmount > 0 && order.remainingAmount > 0) return 'dp';
  return 'belum_bayar';
}

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const digitsOnly = phone.replace(/\D/g, '');
  let normalized = digitsOnly;
  if (normalized.startsWith('0')) {
    normalized = '62' + normalized.slice(1);
  } else if (!normalized.startsWith('62') && normalized.length >= 8) {
    normalized = '62' + normalized;
  }
  const query = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${normalized}${query}`;
}

export function buildOrderReminderMessage(order: Order, customTemplate?: string): string {
  const base =
    customTemplate && customTemplate.trim().length > 0
      ? customTemplate.trim()
      : `Halo {nama}, berikut rincian pesanan catering Anda:\nNo. Pesanan: {no_pesanan}\nMenu: {menu}\nPengiriman: {tanggal} pukul {jam}\nTotal: {total}\nSudah Dibayar: {dibayar}\nSisa Pembayaran: {sisa}\n\nTerima kasih telah memesan!`;

  return base
    .replaceAll('{nama}', order.customerName)
    .replaceAll('{no_pesanan}', order.orderNumber)
    .replaceAll('{menu}', `${order.menu} (${order.quantity} porsi)`)
    .replaceAll('{tanggal}', formatDateLongId(order.deliveryDate))
    .replaceAll('{jam}', order.deliveryTime)
    .replaceAll('{total}', formatRupiah(order.totalPrice))
    .replaceAll('{dibayar}', formatRupiah(order.dpAmount + order.settlementAmount))
    .replaceAll('{sisa}', formatRupiah(order.remainingAmount));
}

export function exportOrdersToCsv(orders: Order[]): void {
  const headers = [
    'No. Pesanan',
    'Tanggal Kirim',
    'Jam',
    'Pelanggan',
    'WhatsApp',
    'Jenis Produk',
    'Menu',
    'Jumlah',
    'Harga Satuan',
    'Total Harga',
    'DP',
    'Pelunasan',
    'Sisa Pembayaran',
    'Status',
    'Alamat',
    'Catatan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.deliveryDate,
      o.deliveryTime,
      o.customerName,
      o.whatsapp,
      o.productType,
      o.menu,
      o.quantity,
      o.unitPrice,
      o.totalPrice,
      o.dpAmount,
      o.settlementAmount,
      o.remainingAmount,
      o.status,
      o.address,
      o.notes,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `buku-pesanan-${getTodayIsoLocal()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Menghitung tanggal awal (Senin) dan akhir (Minggu) dari sebuah tanggal ISO.
 */
export function getWeekBoundsMondayIso(dateIso: string): { weekStart: string; weekEnd: string } {
  const d = parseIsoDateLocal(dateIso) || new Date();
  const day = d.getDay(); // 0=Minggu, 1=Senin
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const mondayIso = addDaysIsoLocal(dateIso, diffToMonday);
  const sundayIso = addDaysIsoLocal(mondayIso, 6);
  return { weekStart: mondayIso, weekEnd: sundayIso };
}

export function formatMonthShortId(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  return `${MONTHS_SHORT_ID[monthIdx] ?? match[2]} ${year}`;
}

export function exportFinanceToCsv(
  rows: Array<{
    date: string;
    type: string;
    category: string;
    description: string;
    orderNumber: string;
    amount: number;
    notes: string;
  }>
): void {
  const headers = [
    'Tanggal',
    'Jenis',
    'Kategori',
    'Deskripsi',
    'No. Pesanan',
    'Nominal (Rp)',
    'Catatan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = rows.map((r) =>
    [r.date, r.type, r.category, r.description, r.orderNumber, r.amount, r.notes]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `catatan-keuangan-${getTodayIsoLocal()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportGenericCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = rows.map((r) => r.map(escapeCsv).join(','));
  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadJsonBackup(filename: string, data: unknown): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
