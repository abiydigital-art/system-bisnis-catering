import { useMemo, useState } from 'react';
import { Check, CheckCheck, ExternalLink } from 'lucide-react';
import { OrderStatusText } from '../../components/ui/StatusLabel';
import {
  CHECKLIST_STEPS,
  PRODUCT_TYPE_LABELS,
  type ChecklistStepKey,
  type Order,
  type OrderChecklist,
} from '../../types/catering';
import {
  addDaysIsoLocal,
  formatNumber,
  formatRelativeDateLabel,
  getTodayIsoLocal,
} from '../../utils/formatters';

interface ChecklistPageProps {
  orders: Order[];
  checklists: Record<string, OrderChecklist>;
  loading: boolean;
  onToggleStep: (
    orderId: string,
    existing: OrderChecklist | undefined,
    stepKey: ChecklistStepKey,
    nextValue: boolean
  ) => Promise<void>;
  onMarkAll: (
    orderId: string,
    existing: OrderChecklist | undefined,
    completed: boolean
  ) => Promise<void>;
  onSaveNotes: (
    orderId: string,
    existing: OrderChecklist | undefined,
    notes: string
  ) => Promise<void>;
  onSelectOrder: (order: Order) => void;
}

type ChecklistFilter = 'active' | 'today' | 'tomorrow' | 'all';

function countCompleted(checklist: OrderChecklist | undefined): number {
  if (!checklist) return 0;
  return CHECKLIST_STEPS.filter((step) => Boolean(checklist[step.key])).length;
}

export function ChecklistPage({
  orders,
  checklists,
  loading,
  onToggleStep,
  onMarkAll,
  onSaveNotes,
  onSelectOrder,
}: ChecklistPageProps) {
  const today = getTodayIsoLocal();
  const tomorrow = addDaysIsoLocal(today, 1);
  const [filter, setFilter] = useState<ChecklistFilter>('active');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        if (o.status === 'batal') return false;
        if (filter === 'active') return o.status !== 'selesai';
        if (filter === 'today') return o.deliveryDate === today;
        if (filter === 'tomorrow') return o.deliveryDate === tomorrow;
        return true;
      })
      .sort((a, b) => {
        const d = a.deliveryDate.localeCompare(b.deliveryDate);
        if (d !== 0) return d;
        return a.deliveryTime.localeCompare(b.deliveryTime);
      });
  }, [orders, filter, today, tomorrow]);

  const summary = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'batal' && o.status !== 'selesai');
    const totalTasks = activeOrders.length * CHECKLIST_STEPS.length;
    const doneTasks = activeOrders.reduce((s, o) => s + countCompleted(checklists[o.id]), 0);
    const readyCount = activeOrders.filter(
      (o) => countCompleted(checklists[o.id]) === CHECKLIST_STEPS.length
    ).length;
    return {
      activeCount: activeOrders.length,
      doneTasks,
      totalTasks,
      readyCount,
      pct: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
    };
  }, [orders, checklists]);

  const handleSaveNote = async (order: Order) => {
    const existing = checklists[order.id];
    const draft = noteDrafts[order.id] ?? existing?.notes ?? '';
    setSavingId(order.id);
    try {
      await onSaveNotes(order.id, existing, draft);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact Overview Bar */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pesanan Aktif Dipantau</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-1.5">
            {summary.activeCount} pesanan
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Kemajuan Persiapan</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-orange-700 mt-1.5">
            {summary.pct}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {summary.doneTasks} dari {summary.totalTasks} langkah selesai
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Checklist Lengkap (8/8)</p>
          <p className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 mt-1.5">
            {summary.readyCount} pesanan
          </p>
        </div>
      </section>

      {/* Filter Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(
            [
              { id: 'active', label: 'Pesanan Aktif' },
              { id: 'today', label: 'Hari Ini' },
              { id: 'tomorrow', label: 'Besok' },
              { id: 'all', label: 'Semua' },
            ] as { id: ChecklistFilter; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                filter === item.id
                  ? 'bg-white text-navy-900 shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500 tabular-nums">
          {filteredOrders.length} jadwal ditampilkan
        </span>
      </div>

      {/* Checklist Cards */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center">
          <h3 className="text-base font-semibold text-navy-900 mb-1.5">
            Tidak ada pesanan untuk daftar periksa ini
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Setiap pesanan aktif dari Buku Pesanan akan otomatis tampil di sini lengkap dengan 8 tahap kontrol dari belanja hingga konfirmasi tiba.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const checklist = checklists[order.id];
            const done = countCompleted(checklist);
            const pct = Math.round((done / CHECKLIST_STEPS.length) * 100);
            const allDone = done === CHECKLIST_STEPS.length;
            const noteVal = noteDrafts[order.id] ?? checklist?.notes ?? '';
            const noteChanged = noteVal !== (checklist?.notes ?? '');

            return (
              <article
                key={order.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-semibold text-navy-900">
                        {formatRelativeDateLabel(order.deliveryDate)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.deliveryTime} WIB</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{order.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <OrderStatusText status={order.status} />
                    </div>
                    <h3 className="text-sm font-semibold text-navy-900 truncate">
                      {order.customerName}{' '}
                      <span className="font-normal text-slate-500">
                        — {PRODUCT_TYPE_LABELS[order.productType]} · {formatNumber(order.quantity)} porsi
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{order.menu}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-xs font-mono font-semibold tabular-nums ${
                          allDone ? 'text-emerald-700' : 'text-navy-900'
                        }`}
                      >
                        {done}/{CHECKLIST_STEPS.length} selesai ({pct}%)
                      </p>
                      <div className="w-28 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full rounded-full transition-all ${
                            allDone ? 'bg-emerald-600' : 'bg-orange-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onMarkAll(order.id, checklist, !allDone)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>{allDone ? 'Reset' : 'Semua Selesai'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="p-2 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-lg cursor-pointer"
                      title="Buka detail pesanan"
                      aria-label="Buka detail pesanan"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 8 Checkboxes Grid */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {CHECKLIST_STEPS.map((step) => {
                    const checked = Boolean(checklist?.[step.key]);
                    return (
                      <button
                        key={step.key}
                        type="button"
                        onClick={() => void onToggleStep(order.id, checklist, step.key, !checked)}
                        className={`flex items-start gap-2.5 p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                            : 'bg-slate-50/60 border-slate-200 text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 mt-0.5 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[11px] font-medium text-slate-500 leading-none mb-1">
                            {step.phase}
                          </span>
                          <span
                            className={`block text-xs font-medium leading-snug ${
                              checked ? 'line-through text-emerald-800/80' : 'text-slate-900'
                            }`}
                          >
                            {step.label}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Operational Note per Order */}
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    value={noteVal}
                    onChange={(e) =>
                      setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))
                    }
                    placeholder="Catatan persiapan dapur (misal: tunggu kurir jam 10.30, sambal pisah)..."
                    maxLength={400}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-navy-700"
                  />
                  {noteChanged && (
                    <button
                      type="button"
                      disabled={savingId === order.id}
                      onClick={() => void handleSaveNote(order)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {savingId === order.id ? 'Menyimpan...' : 'Simpan Catatan'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
