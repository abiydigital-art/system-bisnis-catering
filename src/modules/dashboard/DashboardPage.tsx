import { useMemo } from 'react';
import {
  ArrowRight,
  MessageCircle,
  Plus,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { OrderStatusText } from '../../components/ui/StatusLabel';
import {
  PRODUCT_TYPE_LABELS,
  type Customer,
  type NavModuleId,
  type Order,
  type ProductType,
} from '../../types/catering';
import {
  addDaysIsoLocal,
  buildOrderReminderMessage,
  buildWhatsAppUrl,
  formatDateCompactDay,
  formatNumber,
  formatRelativeDateLabel,
  formatRupiah,
  getTodayIsoLocal,
} from '../../utils/formatters';

interface DashboardPageProps {
  orders: Order[];
  customers: Customer[];
  loading: boolean;
  waReminderTemplate?: string;
  onNavigate: (module: NavModuleId) => void;
  onSelectOrder: (order: Order) => void;
  onAddNewOrder: () => void;
  onLoadSampleData?: () => Promise<void>;
  loadingSample?: boolean;
}

const PRODUCT_BAR_COLORS: Record<ProductType, string> = {
  nasi_box: 'bg-navy-900',
  snack_box: 'bg-orange-600',
  prasmanan: 'bg-emerald-700',
  catering_harian: 'bg-slate-600',
};

export function DashboardPage({
  orders,
  customers,
  loading,
  waReminderTemplate,
  onNavigate,
  onSelectOrder,
  onAddNewOrder,
  onLoadSampleData,
  loadingSample = false,
}: DashboardPageProps) {
  const today = getTodayIsoLocal();
  const currentMonthPrefix = today.slice(0, 7);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'batal');
    const todayOrders = validOrders.filter((o) => o.deliveryDate === today);
    const todayPortions = todayOrders.reduce((s, o) => s + o.quantity, 0);
    const activeOrders = validOrders.filter((o) => o.status !== 'selesai');
    const monthOrders = validOrders.filter((o) => o.deliveryDate.startsWith(currentMonthPrefix));
    const monthRevenue = monthOrders.reduce((s, o) => s + o.totalPrice, 0);
    const unpaidOrders = validOrders.filter((o) => o.remainingAmount > 0);
    const totalRemaining = unpaidOrders.reduce((s, o) => s + o.remainingAmount, 0);

    return {
      todayCount: todayOrders.length,
      todayPortions,
      activeCount: activeOrders.length,
      monthOrderCount: monthOrders.length,
      monthRevenue,
      unpaidCount: unpaidOrders.length,
      totalRemaining,
    };
  }, [orders, today, currentMonthPrefix]);

  const upcomingOrders = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'batal' && o.status !== 'selesai' && o.deliveryDate >= today)
      .sort((a, b) => {
        const d = a.deliveryDate.localeCompare(b.deliveryDate);
        if (d !== 0) return d;
        return a.deliveryTime.localeCompare(b.deliveryTime);
      })
      .slice(0, 6);
  }, [orders, today]);

  const unpaidList = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'batal' && o.remainingAmount > 0)
      .sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate))
      .slice(0, 5);
  }, [orders]);

  const chartData = useMemo(() => {
    const days: { dateIso: string; label: string; omzet: number; pesanan: number }[] = [];
    for (let i = -3; i <= 3; i++) {
      const dateIso = addDaysIsoLocal(today, i);
      const matched = orders.filter((o) => o.status !== 'batal' && o.deliveryDate === dateIso);
      days.push({
        dateIso,
        label: i === 0 ? 'Hari ini' : formatDateCompactDay(dateIso),
        omzet: matched.reduce((s, o) => s + o.totalPrice, 0),
        pesanan: matched.length,
      });
    }
    return days;
  }, [orders, today]);

  const productMix = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'batal');
    const totalRevenue = valid.reduce((s, o) => s + o.totalPrice, 0);
    return (Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((type) => {
      const subset = valid.filter((o) => o.productType === type);
      const revenue = subset.reduce((s, o) => s + o.totalPrice, 0);
      const pct = totalRevenue > 0 ? Math.round((revenue / totalRevenue) * 100) : 0;
      return {
        type,
        label: PRODUCT_TYPE_LABELS[type],
        count: subset.length,
        revenue,
        pct,
      };
    });
  }, [orders]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7 h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="xl:col-span-5 h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Gentle onboarding banner ONLY when database is truly empty */}
      {orders.length === 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              Selamat datang di Dashboard Manajemen Catering
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Database Anda sudah siap dan kosong. Tambahkan pesanan pertama secara langsung, atau muat contoh data realistis untuk mencoba seluruh fitur pencarian, filter, edit, dan pembayaran.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {onLoadSampleData && (
              <button
                type="button"
                disabled={loadingSample}
                onClick={() => void onLoadSampleData()}
                className="px-4 py-2 text-sm font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {loadingSample ? 'Memuat contoh...' : 'Isi Contoh Data'}
              </button>
            )}
            <button
              type="button"
              onClick={onAddNewOrder}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Pesanan</span>
            </button>
          </div>
        </section>
      )}

      {/* 4-column KPI strip */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        aria-label="Ringkasan Usaha"
      >
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pengiriman Hari Ini</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-2">
            {stats.todayCount} pesanan
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Total {formatNumber(stats.todayPortions)} porsi dijadwalkan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pesanan Aktif</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-2">
            {stats.activeCount} pesanan
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {customers.length} pelanggan terdaftar
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Nilai Pesanan Bulan Ini</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-2">
            {formatRupiah(stats.monthRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            Dari {stats.monthOrderCount} pesanan bulan berjalan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Sisa Belum Dibayar</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-orange-700 mt-2">
            {formatRupiah(stats.totalRemaining)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
            {stats.unpaidCount} pesanan menunggu pelunasan
          </p>
        </div>
      </section>

      {/* Main row: Upcoming deliveries + 7-day chart */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Jadwal Pengiriman Terdekat
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pesanan aktif yang akan dikirim hari ini dan hari berikutnya
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-navy-900 hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>Buku Pesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingOrders.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 px-6 text-center">
              <p className="text-sm font-medium text-slate-700">
                Tidak ada jadwal pengiriman mendatang
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Pesanan baru dengan tanggal hari ini atau mendatang akan muncul di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {upcomingOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                      <span className="font-semibold text-navy-900">
                        {formatRelativeDateLabel(order.deliveryDate)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.deliveryTime} WIB</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.orderNumber}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {PRODUCT_TYPE_LABELS[order.productType]} · {formatNumber(order.quantity)} porsi · {order.menu}
                    </p>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div>
                      <OrderStatusText status={order.status} />
                    </div>
                    <p className="text-xs font-mono font-semibold tabular-nums text-navy-900">
                      {formatRupiah(order.totalPrice)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-navy-900">
              Nilai Pesanan Harian (7 Hari)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perbandingan 3 hari lalu, hari ini, dan 3 hari ke depan
            </p>
          </div>
          <div className="flex-1 p-5 min-h-[260px]">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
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
                  formatter={(value) => [formatRupiah(Number(value ?? 0)), 'Nilai Pesanan']}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #e2e8f0',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="omzet" fill="#0f1f3d" radius={[4, 4, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Secondary row: Unpaid reminders + Product composition */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-semibold text-navy-900">
                Menunggu Pelunasan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pesanan dengan sisa pembayaran yang perlu ditagih atau dilunasi
              </p>
            </div>
            <span className="text-xs font-mono font-semibold tabular-nums text-orange-700 whitespace-nowrap">
              {formatRupiah(stats.totalRemaining)}
            </span>
          </div>

          {unpaidList.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 px-6 text-center">
              <p className="text-sm text-emerald-700 font-medium">
                Semua pesanan aktif sudah lunas.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {unpaidList.map((order) => (
                <div
                  key={order.id}
                  onClick={() => onSelectOrder(order)}
                  className="px-5 py-3.5 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {order.customerName}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {order.orderNumber} · Kirim {formatRelativeDateLabel(order.deliveryDate)} · DP {formatRupiah(order.dpAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono font-semibold tabular-nums text-orange-700">
                      Sisa {formatRupiah(order.remainingAmount)}
                    </span>
                    <a
                      href={buildWhatsAppUrl(
                        order.whatsapp,
                        buildOrderReminderMessage(order, waReminderTemplate)
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md"
                      title="Kirim pengingat WhatsApp"
                      aria-label={`Kirim pengingat WhatsApp ke ${order.customerName}`}
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-navy-900">
              Komposisi Produk
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Porsi nilai penjualan berdasarkan jenis produk catering
            </p>
          </div>
          <div className="p-5 space-y-4 flex-1 flex flex-col justify-center">
            {productMix.map((item) => (
              <div key={item.type} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800">
                    {item.label}{' '}
                    <span className="text-slate-400 tabular-nums">({item.count})</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-navy-900">
                    {formatRupiah(item.revenue)}{' '}
                    <span className="text-slate-400 font-normal">· {item.pct}%</span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${PRODUCT_BAR_COLORS[item.type]}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
