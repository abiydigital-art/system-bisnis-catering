import { useMemo } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { FinanceEntry, Order, WeeklyEvaluation } from '../../types/catering';
import {
  addDaysIsoLocal,
  formatDateShortId,
  formatNumber,
  formatRupiah,
  getTodayIsoLocal,
  getWeekBoundsMondayIso,
} from '../../utils/formatters';

interface EvaluationPageProps {
  evaluations: WeeklyEvaluation[];
  orders: Order[];
  financeEntries: FinanceEntry[];
  loading: boolean;
  onAddNew: () => void;
  onEdit: (ev: WeeklyEvaluation) => void;
  onDelete: (ev: WeeklyEvaluation) => void;
}

function calcWeekMetrics(
  orders: Order[],
  financeEntries: FinanceEntry[],
  weekStart: string,
  weekEnd: string
) {
  const wOrders = orders.filter(
    (o) => o.deliveryDate >= weekStart && o.deliveryDate <= weekEnd
  );
  const valid = wOrders.filter((o) => o.status !== 'batal');
  const cancelledCount = wOrders.filter((o) => o.status === 'batal').length;
  const completedCount = valid.filter((o) => o.status === 'selesai').length;
  const revenue = valid.reduce((s, o) => s + o.totalPrice, 0);
  const portions = valid.reduce((s, o) => s + o.quantity, 0);
  const expenses = financeEntries
    .filter(
      (e) =>
        e.type === 'pengeluaran' &&
        e.entryDate >= weekStart &&
        e.entryDate <= weekEnd
    )
    .reduce((s, e) => s + e.amount, 0);

  return {
    orderCount: valid.length,
    completedCount,
    cancelledCount,
    portions,
    revenue,
    expenses,
  };
}

export function EvaluationPage({
  evaluations,
  orders,
  financeEntries,
  loading,
  onAddNew,
  onEdit,
  onDelete,
}: EvaluationPageProps) {
  const currentBounds = getWeekBoundsMondayIso(getTodayIsoLocal());
  const prevBounds = getWeekBoundsMondayIso(addDaysIsoLocal(currentBounds.weekStart, -7));

  const currentStats = useMemo(
    () => calcWeekMetrics(orders, financeEntries, currentBounds.weekStart, currentBounds.weekEnd),
    [orders, financeEntries, currentBounds.weekStart, currentBounds.weekEnd]
  );

  const prevStats = useMemo(
    () => calcWeekMetrics(orders, financeEntries, prevBounds.weekStart, prevBounds.weekEnd),
    [orders, financeEntries, prevBounds.weekStart, prevBounds.weekEnd]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Live Current Week Overview */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
          <div>
            <p className="text-xs text-slate-500">Rekap Otomatis Minggu Berjalan</p>
            <h2 className="text-base font-semibold text-navy-900 mt-0.5 tabular-nums">
              {formatDateShortId(currentBounds.weekStart)} – {formatDateShortId(currentBounds.weekEnd)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tulis Evaluasi Minggu Ini</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <div>
            <p className="text-xs text-slate-500">Jumlah Pesanan Aktif</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-navy-900 mt-1">
              {currentStats.orderCount} pesanan
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Minggu lalu: {prevStats.orderCount} pesanan
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Porsi Diproduksi</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-navy-900 mt-1">
              {formatNumber(currentStats.portions)} porsi
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Minggu lalu: {formatNumber(prevStats.portions)} porsi
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Nilai Pesanan Minggu Ini</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 mt-1">
              {formatRupiah(currentStats.revenue)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Minggu lalu: {formatRupiah(prevStats.revenue)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Pengeluaran Tercatat</p>
            <p className="text-xl font-semibold font-mono tabular-nums text-orange-700 mt-1">
              {formatRupiah(currentStats.expenses)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Minggu lalu: {formatRupiah(prevStats.expenses)}
            </p>
          </div>
        </div>
      </section>

      {/* Evaluation History */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-navy-900 px-1">
          Riwayat Evaluasi Mingguan ({evaluations.length})
        </h2>

        {evaluations.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl py-14 px-6 text-center">
            <h3 className="text-base font-semibold text-navy-900 mb-2">
              Belum ada catatan evaluasi mingguan
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
              Catat kendala dapur, masukan pelanggan, dan rencana perbaikan setiap akhir minggu untuk meningkatkan kualitas usaha secara bertahap.
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Evaluasi Pertama</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {evaluations.map((ev) => {
              const m = calcWeekMetrics(orders, financeEntries, ev.weekStart, ev.weekEnd);
              return (
                <article
                  key={ev.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-navy-900 tabular-nums">
                          {formatDateShortId(ev.weekStart)} – {formatDateShortId(ev.weekEnd)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-navy-900">
                          Penilaian {ev.rating}/5
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 tabular-nums">
                        {m.orderCount} pesanan · {formatNumber(m.portions)} porsi · Omzet{' '}
                        {formatRupiah(m.revenue)} · Pengeluaran {formatRupiah(m.expenses)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(ev)}
                        className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        aria-label="Edit evaluasi"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(ev)}
                        className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                        aria-label="Hapus evaluasi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
                    <div>
                      <p className="text-xs font-semibold text-emerald-800 mb-1">
                        Hal yang Berjalan Baik
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {ev.highlights || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-orange-800 mb-1">
                        Kendala &amp; Masalah
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {ev.issues || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-navy-900 mb-1">
                        Masukan Pelanggan
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {ev.customerFeedback || '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-navy-900 mb-1">
                        Rencana Perbaikan Minggu Depan
                      </p>
                      <p className="text-slate-700 whitespace-pre-line leading-relaxed">
                        {ev.nextWeekPlan || '-'}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
