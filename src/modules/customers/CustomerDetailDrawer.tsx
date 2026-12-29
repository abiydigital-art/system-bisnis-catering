import { MapPin, MessageCircle, Pencil, Plus, Trash2 } from 'lucide-react';
import { Drawer } from '../../components/ui/Drawer';
import { OrderStatusText } from '../../components/ui/StatusLabel';
import {
  PRODUCT_TYPE_LABELS,
  type CustomerSummary,
  type Order,
} from '../../types/catering';
import {
  buildWhatsAppUrl,
  formatDateShortId,
  formatRupiah,
} from '../../utils/formatters';

interface CustomerDetailDrawerProps {
  customer: CustomerSummary | null;
  customerOrders: Order[];
  onClose: () => void;
  onEdit: (customer: CustomerSummary) => void;
  onDelete: (customer: CustomerSummary) => void;
  onNewOrderForCustomer: (customerId: string) => void;
  onSelectOrder: (order: Order) => void;
}

export function CustomerDetailDrawer({
  customer,
  customerOrders,
  onClose,
  onEdit,
  onDelete,
  onNewOrderForCustomer,
  onSelectOrder,
}: CustomerDetailDrawerProps) {
  if (!customer) return null;

  const waUrl = buildWhatsAppUrl(
    customer.whatsapp,
    `Halo ${customer.name}, terima kasih telah menjadi pelanggan kami.`
  );

  return (
    <Drawer
      open={Boolean(customer)}
      title={customer.name}
      subtitle={customer.whatsapp}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(customer)}
            disabled={customer.totalOrders > 0}
            title={
              customer.totalOrders > 0
                ? 'Pelanggan dengan riwayat pesanan tidak dapat dihapus'
                : 'Hapus pelanggan'
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onEdit(customer)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Summary stats */}
        <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div>
            <p className="text-xs text-slate-500">Total Pesanan</p>
            <p className="text-base font-semibold font-mono tabular-nums text-navy-900 mt-0.5">
              {customer.totalOrders}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Belanja</p>
            <p className="text-sm font-semibold font-mono tabular-nums text-emerald-700 mt-1">
              {formatRupiah(customer.totalSpend)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Sisa Tagihan</p>
            <p
              className={`text-sm font-semibold font-mono tabular-nums mt-1 ${
                customer.totalRemaining > 0 ? 'text-orange-700' : 'text-slate-700'
              }`}
            >
              {formatRupiah(customer.totalRemaining)}
            </p>
          </div>
        </div>

        {/* Contact details */}
        <div className="space-y-3 pt-2">
          <p className="text-xs font-semibold text-navy-900">Informasi Kontak</p>
          <div className="flex items-start gap-2 text-sm text-slate-700">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              {customer.defaultAddress || 'Alamat utama belum diisi.'}
            </span>
          </div>
          {customer.notes && (
            <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
              Catatan: {customer.notes}
            </p>
          )}
        </div>

        {/* Order History */}
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-navy-900">
              Riwayat Pesanan ({customerOrders.length})
            </p>
            <button
              type="button"
              onClick={() => onNewOrderForCustomer(customer.id)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat Pesanan</span>
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-lg">
              Belum ada pesanan dari pelanggan ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {customerOrders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-mono font-medium text-navy-900 tabular-nums">
                      {order.orderNumber}
                    </span>
                    <OrderStatusText status={order.status} />
                  </div>
                  <p className="text-xs text-slate-700 truncate">
                    {PRODUCT_TYPE_LABELS[order.productType]} · {order.menu}
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-slate-500">
                    <span className="tabular-nums">
                      {formatDateShortId(order.deliveryDate)} · {order.deliveryTime}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-navy-900">
                      {formatRupiah(order.totalPrice)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
