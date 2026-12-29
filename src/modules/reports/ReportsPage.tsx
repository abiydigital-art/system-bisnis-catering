import { useMemo, useState } from 'react';
import { Download, MessageCircle, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PRODUCT_TYPE_LABELS,
  type Customer,
  type FinanceEntry,
  type Order,
  type ProductType,
} from '../../types/catering';
import {
  addDaysIsoLocal,
  buildOrderReminderMessage,
  buildWhatsAppUrl,
  exportGenericCsv,
  formatDateShortId,
  formatNumber,
  formatRupiah,
  getTodayIsoLocal,
} from '../../utils/formatters';

interface ReportsPageProps {
  orders: Order[];
  customers: Customer[];
  financeEntries: FinanceEntry[];
  loading: boolean;
  businessName?: string;
  waReminderTemplate?: string;
  onSelectOrder: (order: Order) => void;
}

type PeriodPreset = 'this_month' | 'last_30' | 'this_year' | 'all' | 'custom';
type ReportTab = 'products' | 'receivables' | 'customers';

export function ReportsPage({
  orders,
  customers,
  financeEntries,
  loading,
  businessName,
  waReminderTemplate,
  onSelectOrder,
}: ReportsPageProps) {
  const today = getTodayIsoLocal();
  const [preset, setPreset] = useState<PeriodPreset>('this_month');
  const [customStart, setCustomStart] = useState(`${today.slice(0, 7)}-01`);
  const [customEnd, setCustomEnd] = useState(today);
  const [tab, setTab] = useState<ReportTab>('products');

  const dateRange = useMemo(() => {
    if (preset === 'this_month') {
      return { start: `${today.slice(0, 7)}-01`, end: `${today.slice(0, 7)}-31` };
    }
    if (preset === 'last_30') {
      return { start: addDaysIsoLocal(today, -29), end: today };
    }
    if (preset === 'this_year') {
      return { start: `${today.slice(0, 4)}-01-01`, end: `${today.slice(0, 4)}-12-31` };
    }
    if (preset === 'custom') {
      return { start: customStart || '0000-01-01', end: customEnd || '9999-12-31' };
    }
    return { start: '0000-01-01', end: '9999-12-31' };
  }, [preset, today, customStart, customEnd]);

  const scopedOrders = useMemo(() => {
    return orders.filter(
      (o) =>
        o.status !== 'batal' &&
        o.deliveryDate >= dateRange.start &&
        o.deliveryDate <= dateRange.end
    );
  }, [orders, dateRange]);

  const scopedExpenses = useMemo(() => {
    return financeEntries
      .filter(
        (e) =>
          e.type === 'pengeluaran' &&
          e.entryDate >= dateRange.start &&
          e.entryDate <= dateRange.end
      )
      .reduce((s, e) => s + e.amount, 0);
  }, [financeEntries, dateRange]);

  const scopedExtraIncome = useMemo(() => {
    return financeEntries
      .filter(
        (e) =>
          e.type === 'pemasukan' &&
          e.entryDate >= dateRange.start &&
          e.entryDate <= dateRange.end
      )
      .reduce((s, e) => s + e.amount, 0);
  }, [financeEntries, dateRange]);

  const summary = useMemo(() => {
    const omzet = scopedOrders.reduce((s, o) => s + o.totalPrice, 0);
    const cashIn =
      scopedOrders.reduce((s, o) => s + o.dpAmount + o.settlementAmount, 0) + scopedExtraIncome;
    const receivables = scopedOrders.reduce((s, o) => s + o.remainingAmount, 0);
    const portions = scopedOrders.reduce((s, o) => s + o.quantity, 0);
    return {
      orderCount: scopedOrders.length,
      omzet,
      cashIn,
      expenses: scopedExpenses,
      netCash: cashIn - scopedExpenses,
      receivables,
      portions,
    };
  }, [scopedOrders, scopedExpenses, scopedExtraIncome]);

  const productReport = useMemo(() => {
    return (Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((type) => {
      const subset = scopedOrders.filter((o) => o.productType === type);
      const revenue = subset.reduce((s, o) => s + o.totalPrice, 0);
      const portions = subset.reduce((s, o) => s + o.quantity, 0);
      const count = subset.length;
      const avgOrder = count > 0 ? Math.round(revenue / count) : 0;
      const sharePct = summary.omzet > 0 ? Math.round((revenue / summary.omzet) * 100) : 0;
      return {
        type,
        label: PRODUCT_TYPE_LABELS[type],
        count,
        portions,
        revenue,
        avgOrder,
        sharePct,
      };
    });
  }, [scopedOrders, summary.omzet]);

  const receivablesList = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'batal' && o.remainingAmount > 0)
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
  }, [orders]);

  const topCustomers = useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        name: string;
        whatsapp: string;
        orderCount: number;
        portions: number;
        spend: number;
        remaining: number;
        lastDate: string;
      }
    >();

    for (const o of scopedOrders) {
      const cur = map.get(o.customerId) || {
        id: o.customerId,
        name: o.customerName,
        whatsapp: o.whatsapp,
        orderCount: 0,
        portions: 0,
        spend: 0,
        remaining: 0,
        lastDate: o.deliveryDate,
      };
      cur.orderCount += 1;
      cur.portions += o.quantity;
      cur.spend += o.totalPrice;
      cur.remaining += o.remainingAmount;
      if (o.deliveryDate > cur.lastDate) cur.lastDate = o.deliveryDate;
      map.set(o.customerId, cur);
    }

    return Array.from(map.values()).sort((a, b) => b.spend - a.spend);
  }, [scopedOrders]);

  const handleExportActiveTab = () => {
    if (tab === 'products') {
      exportGenericCsv(
        `laporan-produk-${today}.csv`,
        ['Jenis Produk', 'Jumlah Pesanan', 'Total Porsi', 'Omzet (Rp)', 'Rata-rata/Pesanan (Rp)', 'Kontribusi (%)'],
        productReport.map((r) => [r.label, r.count, r.portions, r.revenue, r.avgOrder, r.sharePct])
      );
      return;
    }
    if (tab === 'receivables') {
      exportGenericCsv(
        `laporan-piutang-${today}.csv`,
        ['No. Pesanan', 'Tanggal Kirim', 'Pelanggan', 'WhatsApp', 'Total (Rp)', 'Sudah Dibayar (Rp)', 'Sisa Tagihan (Rp)'],
        receivablesList.map((o) => [
          o.orderNumber,
          o.deliveryDate,
          o.customerName,
          o.whatsapp,
          o.totalPrice,
          o.dpAmount + o.settlementAmount,
          o.remainingAmount,
        ])
      );
      return;
    }
    exportGenericCsv(
      `laporan-pelanggan-${today}.csv`,
      ['Peringkat', 'Pelanggan', 'WhatsApp', 'Pesanan', 'Total Porsi', 'Total Belanja (Rp)', 'Sisa Tagihan (Rp)', 'Terakhir Pesan'],
      topCustomers.map((c, idx) => [
        idx + 1,
        c.name,
        c.whatsapp,
        c.orderCount,
        c.portions,
        c.spend,
        c.remaining,
        c.lastDate,
      ])
    );
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Print-only Report Title */}
      <div className="hidden print:block mb-4 border-b border-slate-300 pb-3">
        <h1 className="text-xl font-semibold text-navy-900">
          Laporan Usaha — {businessName || 'Manajemen Catering'}
        </h1>
        <p className="text-xs text-slate-600">
          Dicetak pada {formatDateShortId(today)} · Total {customers.length} pelanggan terdaftar
        </p>
      </div>

      {/* Period Filter & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={preset}
            onChange={(e) => setPreset(e.target.value as PeriodPreset)}
            aria-label="Pilih periode laporan"
            className="px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-navy-700"
          >
            <option value="this_month">Bulan Ini</option>
            <option value="last_30">30 Hari Terakhir</option>
            <option value="this_year">Tahun Ini</option>
            <option value="all">Semua Periode</option>
            <option value="custom">Rentang Kustom</option>
          </select>

          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums"
              />
              <span className="text-xs text-slate-400">s.d.</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan</span>
          </button>
          <button
            type="button"
            onClick={handleExportActiveTab}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Nilai Pesanan</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-1.5">
            {formatRupiah(summary.omzet)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.orderCount} pesanan aktif/selesai
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Selisih Kas Bersih</p>
          <p
            className={`text-2xl font-semibold font-mono tabular-nums mt-1.5 ${
              summary.netCash >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatRupiah(summary.netCash)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Masuk {formatRupiah(summary.cashIn)} · Keluar {formatRupiah(summary.expenses)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Porsi Terjual</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-1.5">
            {formatNumber(summary.portions)} porsi
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Rata-rata{' '}
            {summary.orderCount > 0 ? Math.round(summary.portions / summary.orderCount) : 0}{' '}
            porsi/pesanan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Piutang Periode Ini</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-orange-700 mt-1.5">
            {formatRupiah(summary.receivables)}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Total seluruh piutang: {receivablesList.length} pesanan
          </p>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg print:hidden">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'products' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Penjualan per Produk
        </button>
        <button
          type="button"
          onClick={() => setTab('receivables')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'receivables' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Daftar Piutang ({receivablesList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('customers')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
            tab === 'customers' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
          }`}
        >
          Pelanggan Paling Aktif ({topCustomers.length})
        </button>
      </div>

      {/* Tab Content */}
      {tab === 'products' && (
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
            <h2 className="text-sm font-semibold text-navy-900 mb-1">
              Grafik Omzet per Jenis Produk
            </h2>
            <p className="text-xs text-slate-500 mb-4">Perbandingan nilai pesanan berdasarkan kategori</p>
            <div className="flex-1 min-h-[240px]">
              <ResponsiveContainer width="100%" height={230}>
                <BarChart data={productReport} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={{ stroke: '#e2e8f0' }} tickLine={false} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={54}
                    tickFormatter={(v: number) =>
                      v >= 1_000_000
                        ? `${(v / 1_000_000).toFixed(1)}jt`
                        : v >= 1_000
                        ? `${Math.round(v / 1_000)}rb`
                        : String(v)
                    }
                  />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Omzet']}
                    contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#0f1f3d" radius={[4, 4, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="text-sm font-semibold text-navy-900">
                Rincian Penjualan per Produk
              </h2>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">Jenis Produk</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Pesanan</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Porsi</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Omzet</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Rata-rata</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Porsi %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {productReport.map((row) => (
                    <tr key={row.type} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-medium text-navy-900 whitespace-nowrap">
                        {row.label}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {row.count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {formatNumber(row.portions)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums text-navy-900 whitespace-nowrap">
                        {formatRupiah(row.revenue)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        {formatRupiah(row.avgOrder)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-emerald-700">
                        {row.sharePct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {tab === 'receivables' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {receivablesList.length === 0 ? (
            <div className="py-14 px-6 text-center text-sm font-medium text-emerald-700">
              Seluruh pesanan aktif sudah lunas. Tidak ada piutang tersisa.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">No. Pesanan</th>
                    <th className="py-3 px-4 whitespace-nowrap">Tanggal Kirim</th>
                    <th className="py-3 px-4 whitespace-nowrap">Pelanggan</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Dibayar</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Sisa Tagihan</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap print:hidden">Tindak Lanjut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receivablesList.map((order) => (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order)}
                      className="hover:bg-slate-50/90 cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs font-medium text-navy-900 whitespace-nowrap">
                        {order.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateShortId(order.deliveryDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{order.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-500">{order.whatsapp}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRupiah(order.totalPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-emerald-700 whitespace-nowrap">
                        {formatRupiah(order.dpAmount + order.settlementAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-orange-700 whitespace-nowrap">
                        {formatRupiah(order.remainingAmount)}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap print:hidden"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={buildWhatsAppUrl(
                            order.whatsapp,
                            buildOrderReminderMessage(order, waReminderTemplate)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Tagih WA</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'customers' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {topCustomers.length === 0 ? (
            <div className="py-14 px-6 text-center text-sm text-slate-500">
              Belum ada transaksi pelanggan pada periode ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4 whitespace-nowrap">#</th>
                    <th className="py-3 px-4 whitespace-nowrap">Nama Pelanggan</th>
                    <th className="py-3 px-4 whitespace-nowrap">WhatsApp</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Pesanan</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Total Porsi</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Total Belanja</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Sisa Tagihan</th>
                    <th className="py-3 px-4 whitespace-nowrap">Terakhir Pesan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topCustomers.map((c, idx) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-4 font-medium text-navy-900 whitespace-nowrap">
                        {c.name}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {c.whatsapp}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {c.orderCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700">
                        {formatNumber(c.portions)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-navy-900 whitespace-nowrap">
                        {formatRupiah(c.spend)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          c.remaining > 0 ? 'font-semibold text-orange-700' : 'text-emerald-700'
                        }`}
                      >
                        {formatRupiah(c.remaining)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDateShortId(c.lastDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
