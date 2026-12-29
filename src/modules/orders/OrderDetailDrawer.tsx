import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Drawer } from '../../components/ui/Drawer';
import { OrderStatusText, PaymentStateText } from '../../components/ui/StatusLabel';
import {
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  PRODUCT_TYPE_LABELS,
  type Order,
  type OrderStatus,
} from '../../types/catering';
import {
  buildOrderReminderMessage,
  buildWhatsAppUrl,
  formatDateLongId,
  formatNumber,
  formatRupiah,
  getPaymentState,
} from '../../utils/formatters';

interface OrderDetailDrawerProps {
  order: Order | null;
  waReminderTemplate?: string;
  onClose: () => void;
  onEdit: (order: Order) => void;
  onDelete: (order: Order) => void;
  onStatusChange: (order: Order, nextStatus: OrderStatus) => Promise<void>;
  onRecordPayment: (
    order: Order,
    dpAmount: number,
    settlementAmount: number
  ) => Promise<void>;
}

export function OrderDetailDrawer({
  order,
  waReminderTemplate,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onRecordPayment,
}: OrderDetailDrawerProps) {
  const [dpDraft, setDpDraft] = useState(0);
  const [settlementDraft, setSettlementDraft] = useState(0);
  const [savingPayment, setSavingPayment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    if (!order) return;
    setDpDraft(order.dpAmount);
    setSettlementDraft(order.settlementAmount);
  }, [order]);

  if (!order) return null;

  const isLocked = order.status === 'batal';
  const paymentState = getPaymentState(order);
  const paymentDiff =
    dpDraft !== order.dpAmount || settlementDraft !== order.settlementAmount;
  const draftRemaining = order.totalPrice - dpDraft - settlementDraft;
  const waUrl = buildWhatsAppUrl(
    order.whatsapp,
    buildOrderReminderMessage(order, waReminderTemplate)
  );

  const handleStatusClick = async (nextStatus: OrderStatus) => {
    if (isLocked || nextStatus === order.status) return;
    setUpdatingStatus(true);
    try {
      await onStatusChange(order, nextStatus);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSavePayment = async () => {
    if (isLocked || draftRemaining < 0) return;
    setSavingPayment(true);
    try {
      await onRecordPayment(order, dpDraft, settlementDraft);
    } finally {
      setSavingPayment(false);
    }
  };

  const handleSettleAll = async () => {
    if (isLocked) return;
    const fullSettlement = Math.max(0, order.totalPrice - order.dpAmount);
    setDpDraft(order.dpAmount);
    setSettlementDraft(fullSettlement);
    setSavingPayment(true);
    try {
      await onRecordPayment(order, order.dpAmount, fullSettlement);
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <Drawer
      open={Boolean(order)}
      title={order.customerName}
      subtitle={order.orderNumber}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(order)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hapus</span>
          </button>

          <div className="flex items-center gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
            {!isLocked && (
              <button
                type="button"
                onClick={() => onEdit(order)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit</span>
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Summary status line */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{PRODUCT_TYPE_LABELS[order.productType]}</span>
            <span aria-hidden="true">·</span>
            <OrderStatusText status={order.status} />
            <span aria-hidden="true">·</span>
            <PaymentStateText state={paymentState} />
          </div>
          <span className="text-sm font-semibold font-mono tabular-nums text-navy-900">
            {formatRupiah(order.totalPrice)}
          </span>
        </div>

        {/* Status Stepper */}
        <div>
          <p className="text-xs font-semibold text-navy-900 mb-2.5">
            Perbarui Status Pesanan
          </p>
          {isLocked ? (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5">
              Pesanan ini berstatus batal dan terkunci. Buat pesanan baru jika pelanggan memesan kembali.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {ORDER_STATUS_FLOW.map((st) => {
                const active = order.status === st;
                return (
                  <button
                    key={st}
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleStatusClick(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                      active
                        ? st === 'selesai'
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-navy-900 border-navy-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[st]}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => void handleStatusClick('batal')}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
            </div>
          )}
        </div>

        {/* Schedule & Contact */}
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <p className="text-xs font-semibold text-navy-900">Jadwal &amp; Pengiriman</p>
          <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Tanggal Kirim</dt>
              <dd className="font-medium text-slate-900 mt-0.5">
                {formatDateLongId(order.deliveryDate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Jam</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 mt-0.5">
                {order.deliveryTime} WIB
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">WhatsApp</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 mt-0.5">
                {order.whatsapp}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Jumlah &amp; Harga Satuan</dt>
              <dd className="font-medium font-mono tabular-nums text-slate-900 mt-0.5">
                {formatNumber(order.quantity)} × {formatRupiah(order.unitPrice)}
              </dd>
            </div>
          </dl>

          <div className="flex items-start gap-2 pt-1 text-sm text-slate-700">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{order.address}</span>
          </div>
        </div>

        {/* Menu details */}
        <div className="space-y-2 pt-4 border-t border-slate-200">
          <p className="text-xs font-semibold text-navy-900">Rincian Menu</p>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {order.menu}
          </p>
          {order.notes && (
            <p className="text-xs text-slate-500 pt-2">
              Catatan: {order.notes}
            </p>
          )}
        </div>

        {/* Payment Panel */}
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-navy-900">Rincian Pembayaran</p>
            {!isLocked && order.remainingAmount > 0 && (
              <button
                type="button"
                disabled={savingPayment}
                onClick={() => void handleSettleAll()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tandai Lunas</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 text-sm bg-slate-50 border border-slate-200 rounded-lg p-3.5">
            <div>
              <p className="text-xs text-slate-500">Total</p>
              <p className="font-semibold font-mono tabular-nums text-navy-900 mt-0.5">
                {formatRupiah(order.totalPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Dibayar</p>
              <p className="font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                {formatRupiah(order.dpAmount + order.settlementAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Sisa</p>
              <p
                className={`font-semibold font-mono tabular-nums mt-0.5 ${
                  order.remainingAmount > 0 ? 'text-orange-700' : 'text-emerald-700'
                }`}
              >
                {formatRupiah(order.remainingAmount)}
              </p>
            </div>
          </div>

          {!isLocked && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">DP (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    max={order.totalPrice}
                    step={1000}
                    value={dpDraft}
                    onChange={(e) => setDpDraft(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-navy-700"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Pelunasan (Rp)</label>
                  <input
                    type="number"
                    min={0}
                    max={order.totalPrice}
                    step={1000}
                    value={settlementDraft}
                    onChange={(e) => setSettlementDraft(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-navy-700"
                  />
                </div>
              </div>

              {draftRemaining < 0 && (
                <p className="text-xs text-red-700">
                  Total DP dan pelunasan tidak boleh melebihi total harga pesanan.
                </p>
              )}

              {paymentDiff && (
                <button
                  type="button"
                  disabled={savingPayment || draftRemaining < 0}
                  onClick={() => void handleSavePayment()}
                  className="w-full px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {savingPayment ? 'Menyimpan...' : 'Simpan Perubahan Pembayaran'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
}
