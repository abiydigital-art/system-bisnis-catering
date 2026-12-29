import {
  BarChart3,
  BookOpenCheck,
  ClipboardCheck,
  ClipboardList,
  LayoutDashboard,
  Settings,
  TrendingUp,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { FutureModuleDescriptor, NavModuleId } from '../types/catering';

export interface NavItemConfig {
  id: NavModuleId;
  label: string;
  icon: LucideIcon;
  group: 'active' | 'planned';
  stageNote?: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'active' },
  { id: 'orders', label: 'Buku Pesanan', icon: BookOpenCheck, group: 'active' },
  { id: 'customers', label: 'Pelanggan', icon: Users, group: 'active' },
  { id: 'finance', label: 'Keuangan', icon: Wallet, group: 'active' },
  { id: 'checklist', label: 'Checklist Operasional', icon: ClipboardCheck, group: 'active' },
  { id: 'sop', label: 'SOP Tenaga Bantuan', icon: ClipboardList, group: 'active' },
  { id: 'evaluation', label: 'Evaluasi Mingguan', icon: TrendingUp, group: 'active' },
  { id: 'reports', label: 'Laporan', icon: BarChart3, group: 'active' },
  { id: 'settings', label: 'Pengaturan', icon: Settings, group: 'active' },
];

export const FUTURE_MODULE_DESCRIPTORS: Record<
  Exclude<NavModuleId, 'dashboard' | 'orders' | 'customers'>,
  FutureModuleDescriptor
> = {
  finance: {
    id: 'finance',
    title: 'Keuangan',
    stage: 'Tahap 2',
    summary:
      'Mencatat arus kas masuk dari DP dan pelunasan, pengeluaran belanja bahan baku, upah tenaga bantuan, serta perhitungan laba bersih per pesanan maupun bulanan.',
    plannedEntities: [
      'Pencatatan belanja bahan baku dan kemasan per pesanan',
      'Rekap otomatis DP dan pelunasan dari Buku Pesanan',
      'Pencatatan biaya operasional rutin dan tenaga harian',
      'Ringkasan arus kas masuk, keluar, dan margin usaha',
    ],
    linkedCollections: ['orders', 'customers', 'financeEntries'],
  },
  checklist: {
    id: 'checklist',
    title: 'Checklist Operasional',
    stage: 'Tahap 2',
    summary:
      'Daftar periksa produksi harian dari H-1 hingga pengiriman agar pesanan nasi box, snack box, prasmanan, dan catering harian terkontrol tanpa terlewat.',
    plannedEntities: [
      'Checklist belanja dan persiapan bahan H-1',
      'Verifikasi jumlah porsi, lauk, sambal, dan alat makan',
      'Konfirmasi jadwal kirim dan alamat penerima',
      'Penanda tugas selesai per nomor pesanan aktif',
    ],
    linkedCollections: ['orders', 'checklists'],
  },
  sop: {
    id: 'sop',
    title: 'SOP Tenaga Bantuan',
    stage: 'Tahap 2',
    summary:
      'Panduan kerja singkat dan pembagian tugas untuk tenaga kerja sementara saat pesanan sedang padat sehingga kualitas rasa dan kebersihan tetap konsisten.',
    plannedEntities: [
      'Panduan singkat pengemasan nasi box dan snack box',
      'Standar kebersihan dapur dan penyimpanan makanan',
      'Pembagian shift dan tugas helper harian per pesanan',
      'Catatan upah dan evaluasi kerja tenaga bantuan',
    ],
    linkedCollections: ['orders', 'sopDocuments', 'helperAssignments'],
  },
  evaluation: {
    id: 'evaluation',
    title: 'Evaluasi Mingguan',
    stage: 'Tahap 2',
    summary:
      'Catatan evaluasi operasional setiap akhir minggu untuk meninjau ketepatan waktu, kendala bahan baku, masukan pelanggan, serta rencana perbaikan minggu berikutnya.',
    plannedEntities: [
      'Rekap jumlah pesanan, porsi, dan omzet mingguan otomatis',
      'Catatan kendala dapur atau pengiriman',
      'Daftar masukan dan keluhan pelanggan',
      'Rencana tindak lanjut untuk minggu berikutnya',
    ],
    linkedCollections: ['orders', 'weeklyEvaluations'],
  },
  reports: {
    id: 'reports',
    title: 'Laporan',
    stage: 'Tahap 3',
    summary:
      'Laporan berkala usaha catering dalam format ringkas yang siap dicetak atau diekspor untuk keperluan pembukuan dan analisis produk paling diminati.',
    plannedEntities: [
      'Laporan penjualan berdasarkan jenis produk dan periode',
      'Daftar piutang dan pelunasan jatuh tempo',
      'Daftar pelanggan paling aktif dan nilai belanja tertinggi',
      'Ekspor laporan CSV dan cetak ringkasan PDF',
    ],
    linkedCollections: ['orders', 'customers', 'financeEntries'],
  },
  settings: {
    id: 'settings',
    title: 'Pengaturan',
    stage: 'Tahap 3',
    summary:
      'Pengaturan profil usaha catering, format nomor pesanan otomatis, daftar menu standar, dan preferensi pengingat pembayaran WhatsApp.',
    plannedEntities: [
      'Profil usaha, alamat dapur, dan kontak WhatsApp resmi',
      'Template pesan WhatsApp konfirmasi dan pengingat pelunasan',
      'Daftar paket menu cepat untuk pengisian pesanan lebih cepat',
      'Cadangan ekspor data pesanan dan pelanggan',
    ],
    linkedCollections: ['users', 'menuTemplates'],
  },
};
