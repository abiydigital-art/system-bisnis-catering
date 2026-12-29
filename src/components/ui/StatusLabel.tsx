import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATE_LABELS,
  type OrderStatus,
  type PaymentState,
} from '../../types/catering';

const ORDER_STATUS_TEXT_CLASSES: Record<OrderStatus, string> = {
  baru: 'text-orange-700',
  terkonfirmasi: 'text-navy-700',
  diproses: 'text-orange-800',
  dikirim: 'text-sky-700',
  selesai: 'text-emerald-700',
  batal: 'text-slate-500',
};

const PAYMENT_TEXT_CLASSES: Record<PaymentState, string> = {
  belum_bayar: 'text-orange-700',
  dp: 'text-amber-700',
  lunas: 'text-emerald-700',
};

export function OrderStatusText({ status }: { status: OrderStatus }) {
  return (
    <span className={`text-xs font-semibold whitespace-nowrap ${ORDER_STATUS_TEXT_CLASSES[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentStateText({ state }: { state: PaymentState }) {
  return (
    <span className={`text-xs font-medium whitespace-nowrap ${PAYMENT_TEXT_CLASSES[state]}`}>
      {PAYMENT_STATE_LABELS[state]}
    </span>
  );
}
