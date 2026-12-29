import { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  RotateCcw,
} from 'lucide-react';
import { OrderStatusText, PaymentStateText } from '../../components/ui/StatusLabel';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATE_LABELS,
  PRODUCT_TYPE_LABELS,
  type Order,
  type OrderStatus,
  type PaymentState,
  type ProductType,
} from '../../types/catering';
import {
  exportOrdersToCsv,
  formatDateShortId,
  formatNumber,
  formatRupiah,
  getPaymentState,
} from '../../utils/formatters';

interface OrdersPageProps {
  orders: Order[];
  loading: boolean;
  onAddNew: () => void;
  onEdit: (order: Order) => void;
  onSelectOrder: (order: Order) => void;
  onQuickStatusChange: (order: Order, nextStatus: OrderStatus) => Promise<void>;
  onLoadSampleData?: () => Promise<void>;
  loadingSample?: boolean;
}

export function OrdersPage({
  orders,
  loading,
  onAddNew,
  onEdit,
  onSelectOrder,
  onQuickStatusChange,
  onLoadSampleData,
  loadingSample = false,
}: OrdersPageProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [productFilter, setProductFilter] = useState<'all' | ProductType>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentState>('all');
  const [dateFilter, setDateFilter] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (productFilter !== 'all' && order.productType !== productFilter) return false;
      if (paymentFilter !== 'all' && getPaymentState(order) !== paymentFilter) return false;
      if (dateFilter && order.deliveryDate !== dateFilter) return false;

      if (q) {
        const hay = [
          order.orderNumber,
          order.customerName,
          order.whatsapp,
          order.menu,
          order.address,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, search, statusFilter, productFilter, paymentFilter, dateFilter]);

  const hasFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'all' ||
    productFilter !== 'all' ||
    paymentFilter !== 'all' ||
    Boolean(dateFilter);

  const summary = useMemo(() => {
    const active = filteredOrders.filter((o) => o.status !== 'batal');
    return {
      count: filteredOrders.length,
      totalValue: active.reduce((sum, o) => sum + o.totalPrice, 0),
      totalRemaining: active.reduce((sum, o) => sum + o.remainingAmount, 0),
    };
  }, [filteredOrders]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setProductFilter('all');
    setPaymentFilter('all');
    setDateFilter('');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar: Search & Filters */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor pesanan, nama pelanggan, WhatsApp, menu, atau alamat..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-navy-700"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filter</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => exportOrdersToCsv(filteredOrders)}
              disabled={filteredOrders.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            aria-label="Filter status pesanan"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700"
          >
            <option value="all">Semua Status</option>
            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((key) => (
              <option key={key} value={key}>
                {ORDER_STATUS_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value as 'all' | ProductType)}
            aria-label="Filter jenis produk"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700"
          >
            <option value="all">Semua Produk</option>
            {(Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((key) => (
              <option key={key} value={key}>
                {PRODUCT_TYPE_LABELS[key]}
              </option>
            ))}
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentState)}
            aria-label="Filter status pembayaran"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700"
          >
            <option value="all">Semua Pembayaran</option>
            {(Object.keys(PAYMENT_STATE_LABELS) as PaymentState[]).map((key) => (
              <option key={key} value={key}>
                {PAYMENT_STATE_LABELS[key]}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter tanggal pengiriman"
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700 tabular-nums"
          />
        </div>
      </section>

      {/* Summary line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span>
            Menampilkan <strong className="text-navy-900 tabular-nums">{summary.count}</strong> pesanan
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Nilai aktif:{' '}
            <strong className="font-mono tabular-nums text-navy-900">
              {formatRupiah(summary.totalValue)}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Sisa belum dibayar:{' '}
            <strong className="font-mono tabular-nums text-orange-700">
              {formatRupiah(summary.totalRemaining)}
            </strong>
          </span>
        </div>
      </div>

      {/* Table container */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="h-11 bg-slate-100 rounded-md animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <h3 className="text-base font-semibold text-navy-900 mb-2">
              Belum ada pesanan di Buku Pesanan
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              Catat pesanan nasi box, snack box, prasmanan, atau catering harian pertama Anda. Semua data langsung tersimpan permanen di database.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onAddNew}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Pesanan Pertama</span>
              </button>
              {onLoadSampleData && (
                <button
                  type="button"
                  disabled={loadingSample}
                  onClick={() => void onLoadSampleData()}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {loadingSample ? 'Memuat contoh...' : 'Isi Contoh Data'}
                </button>
              )}
            </div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <h3 className="text-sm font-semibold text-navy-900 mb-1.5">
              Tidak ada pesanan yang cocok dengan filter
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Coba ubah kata kunci pencarian atau reset filter untuk melihat semua pesanan.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">No. Pesanan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Jadwal Kirim</th>
                  <th className="py-3 px-4 whitespace-nowrap">Pelanggan</th>
                  <th className="py-3 px-4 whitespace-nowrap">Produk &amp; Menu</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Qty</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Sisa</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.map((order) => {
                  const paymentState = getPaymentState(order);
                  const locked = order.status === 'batal';
                  return (
                    <tr
                      key={order.id}
                      onClick={() => onSelectOrder(order)}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-mono text-xs font-medium text-navy-900 tabular-nums">
                          {order.orderNumber}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="text-xs font-medium text-slate-900 tabular-nums">
                          {formatDateShortId(order.deliveryDate)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {order.deliveryTime} WIB
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm font-medium text-slate-900 whitespace-nowrap max-w-[180px] truncate">
                          {order.customerName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {order.whatsapp}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-xs font-medium text-slate-700 whitespace-nowrap">
                          {PRODUCT_TYPE_LABELS[order.productType]}
                        </div>
                        <div className="text-xs text-slate-500 max-w-[240px] truncate">
                          {order.menu}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {formatNumber(order.quantity)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-navy-900 whitespace-nowrap">
                        <div>{formatRupiah(order.totalPrice)}</div>
                        <div className="font-sans font-normal">
                          <PaymentStateText state={paymentState} />
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            order.remainingAmount > 0
                              ? 'font-semibold text-orange-700'
                              : 'text-emerald-700'
                          }
                        >
                          {formatRupiah(order.remainingAmount)}
                        </span>
                      </td>
                      <td
                        className="py-3 px-4 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {locked ? (
                          <OrderStatusText status={order.status} />
                        ) : (
                          <select
                            value={order.status}
                            aria-label={`Ubah status pesanan ${order.orderNumber}`}
                            onChange={(e) =>
                              void onQuickStatusChange(order, e.target.value as OrderStatus)
                            }
                            className="text-xs font-semibold bg-transparent border border-slate-200 rounded-md px-2 py-1 text-slate-800 hover:border-slate-400 focus:outline-none focus:border-navy-700 cursor-pointer"
                          >
                            {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectOrder(order)}
                            className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                            title="Lihat detail"
                            aria-label="Lihat detail pesanan"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {!locked && (
                            <button
                              type="button"
                              onClick={() => onEdit(order)}
                              className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                              title="Edit pesanan"
                              aria-label="Edit pesanan"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
