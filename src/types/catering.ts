import type { Timestamp } from 'firebase/firestore';

export type NavModuleId =
  | 'dashboard'
  | 'orders'
  | 'customers'
  | 'finance'
  | 'checklist'
  | 'sop'
  | 'evaluation'
  | 'reports'
  | 'settings';

export type ProductType = 'nasi_box' | 'snack_box' | 'prasmanan' | 'catering_harian';

export type OrderStatus =
  | 'baru'
  | 'terkonfirmasi'
  | 'diproses'
  | 'dikirim'
  | 'selesai'
  | 'batal';

export type PaymentState = 'belum_bayar' | 'dp' | 'lunas';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  businessName: string;
  businessPhone?: string;
  businessAddress?: string;
  invoiceNote?: string;
  waReminderTemplate?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BusinessSettingsInput {
  displayName: string;
  businessName: string;
  businessPhone: string;
  businessAddress: string;
  invoiceNote: string;
  waReminderTemplate: string;
}

export interface MenuTemplate {
  id: string;
  ownerId: string;
  name: string;
  productType: ProductType;
  menuDescription: string;
  defaultUnitPrice: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface MenuTemplateFormInput {
  name: string;
  productType: ProductType;
  menuDescription: string;
  defaultUnitPrice: number;
}

export interface Customer {
  id: string;
  ownerId: string;
  name: string;
  whatsapp: string;
  defaultAddress: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Order {
  id: string;
  ownerId: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  whatsapp: string;
  productType: ProductType;
  menu: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  deliveryDate: string; // YYYY-MM-DD
  deliveryTime: string; // HH:mm
  address: string;
  dpAmount: number;
  settlementAmount: number;
  remainingAmount: number;
  status: OrderStatus;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CustomerFormInput {
  name: string;
  whatsapp: string;
  defaultAddress: string;
  notes: string;
}

export interface OrderFormInput {
  customerMode: 'existing' | 'new';
  customerId: string;
  customerName: string;
  whatsapp: string;
  productType: ProductType;
  menu: string;
  quantity: number;
  unitPrice: number;
  deliveryDate: string;
  deliveryTime: string;
  address: string;
  dpAmount: number;
  settlementAmount: number;
  status: OrderStatus;
  notes: string;
}

export interface CustomerSummary extends Customer {
  totalOrders: number;
  activeOrders: number;
  totalSpend: number;
  totalRemaining: number;
  lastOrderDate: string | null;
}

/**
 * Kontrak modul masa depan agar Keuangan, Checklist Operasional,
 * SOP Tenaga Bantuan, dan Evaluasi Mingguan dapat ditambahkan tanpa
 * mengubah skema pesanan maupun pelanggan yang sudah berjalan.
 */
export interface FutureModuleDescriptor {
  id: Exclude<NavModuleId, 'dashboard' | 'orders' | 'customers'>;
  title: string;
  stage: 'Tahap 2' | 'Tahap 3';
  summary: string;
  plannedEntities: string[];
  linkedCollections: string[];
}

export const PRODUCT_TYPE_LABELS: Record<ProductType, string> = {
  nasi_box: 'Nasi Box',
  snack_box: 'Snack Box',
  prasmanan: 'Prasmanan',
  catering_harian: 'Catering Harian',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  baru: 'Baru',
  terkonfirmasi: 'Terkonfirmasi',
  diproses: 'Diproses',
  dikirim: 'Dikirim',
  selesai: 'Selesai',
  batal: 'Batal',
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  'baru',
  'terkonfirmasi',
  'diproses',
  'dikirim',
  'selesai',
];

export const PAYMENT_STATE_LABELS: Record<PaymentState, string> = {
  belum_bayar: 'Belum Bayar',
  dp: 'DP Sebagian',
  lunas: 'Lunas',
};

// --- Stage 2: Keuangan ---
export type FinanceEntryType = 'pengeluaran' | 'pemasukan';

export type FinanceCategory =
  | 'bahan_baku'
  | 'kemasan'
  | 'tenaga_bantuan'
  | 'transportasi'
  | 'operasional'
  | 'pemasukan_lain';

export interface FinanceEntry {
  id: string;
  ownerId: string;
  entryDate: string; // YYYY-MM-DD
  type: FinanceEntryType;
  category: FinanceCategory;
  description: string;
  amount: number;
  orderId: string;
  orderNumber: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface FinanceEntryFormInput {
  entryDate: string;
  type: FinanceEntryType;
  category: FinanceCategory;
  description: string;
  amount: number;
  orderId: string;
  orderNumber: string;
  notes: string;
}

export const FINANCE_CATEGORY_LABELS: Record<FinanceCategory, string> = {
  bahan_baku: 'Bahan Baku',
  kemasan: 'Kemasan & Box',
  tenaga_bantuan: 'Tenaga Bantuan',
  transportasi: 'Transportasi / Kirim',
  operasional: 'Operasional Lainnya',
  pemasukan_lain: 'Pemasukan Tambahan',
};

export const FINANCE_TYPE_LABELS: Record<FinanceEntryType, string> = {
  pengeluaran: 'Pengeluaran',
  pemasukan: 'Pemasukan',
};

// --- Stage 2: Checklist Operasional ---
export type ChecklistStepKey =
  | 'belanjaBahan'
  | 'persiapanBumbu'
  | 'produksiMasak'
  | 'packingPorsi'
  | 'cekSambalAlat'
  | 'cekAlamatNota'
  | 'serahKirim'
  | 'konfirmasiTiba';

export interface OrderChecklist {
  orderId: string;
  ownerId: string;
  belanjaBahan: boolean;
  persiapanBumbu: boolean;
  produksiMasak: boolean;
  packingPorsi: boolean;
  cekSambalAlat: boolean;
  cekAlamatNota: boolean;
  serahKirim: boolean;
  konfirmasiTiba: boolean;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export const CHECKLIST_STEPS: { key: ChecklistStepKey; label: string; phase: string }[] = [
  { key: 'belanjaBahan', label: 'Belanja & cek bahan baku', phase: 'H-1' },
  { key: 'persiapanBumbu', label: 'Siapkan bumbu & marinasi', phase: 'H-1' },
  { key: 'produksiMasak', label: 'Proses masak sesuai porsi', phase: 'Dapur' },
  { key: 'packingPorsi', label: 'Kemas & hitung jumlah box', phase: 'Packing' },
  { key: 'cekSambalAlat', label: 'Cek sambal, lauk & alat makan', phase: 'Packing' },
  { key: 'cekAlamatNota', label: 'Cek alamat, jam & nota cetak', phase: 'Kirim' },
  { key: 'serahKirim', label: 'Serahkan ke kurir / berangkat', phase: 'Kirim' },
  { key: 'konfirmasiTiba', label: 'Konfirmasi pesanan diterima', phase: 'Selesai' },
];

// --- Stage 2: SOP Tenaga Bantuan ---
export type SopCategory = 'persiapan' | 'produksi' | 'packing' | 'kebersihan' | 'pengiriman';

export interface SopDocument {
  id: string;
  ownerId: string;
  title: string;
  category: SopCategory;
  targetRole: string;
  steps: string;
  standardNotes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SopFormInput {
  title: string;
  category: SopCategory;
  targetRole: string;
  steps: string;
  standardNotes: string;
}

export const SOP_CATEGORY_LABELS: Record<SopCategory, string> = {
  persiapan: 'Persiapan Bahan',
  produksi: 'Produksi Dapur',
  packing: 'Pengemasan',
  kebersihan: 'Kebersihan & Higiene',
  pengiriman: 'Pengiriman',
};

export type HelperShift = 'pagi' | 'siang' | 'penuh';

export interface HelperAssignment {
  id: string;
  ownerId: string;
  helperName: string;
  whatsapp: string;
  workDate: string; // YYYY-MM-DD
  shift: HelperShift;
  role: string;
  orderId: string;
  orderNumber: string;
  wageAmount: number;
  paid: boolean;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface HelperAssignmentFormInput {
  helperName: string;
  whatsapp: string;
  workDate: string;
  shift: HelperShift;
  role: string;
  orderId: string;
  orderNumber: string;
  wageAmount: number;
  paid: boolean;
  notes: string;
}

export const HELPER_SHIFT_LABELS: Record<HelperShift, string> = {
  pagi: 'Shift Pagi (05.00–11.00)',
  siang: 'Shift Siang (10.00–16.00)',
  penuh: 'Seharian Penuh',
};

// --- Stage 2: Evaluasi Mingguan ---
export interface WeeklyEvaluation {
  id: string;
  ownerId: string;
  weekStart: string; // Senin YYYY-MM-DD
  weekEnd: string; // Minggu YYYY-MM-DD
  rating: number; // 1–5
  highlights: string;
  issues: string;
  customerFeedback: string;
  nextWeekPlan: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface WeeklyEvaluationFormInput {
  weekStart: string;
  weekEnd: string;
  rating: number;
  highlights: string;
  issues: string;
  customerFeedback: string;
  nextWeekPlan: string;
}

