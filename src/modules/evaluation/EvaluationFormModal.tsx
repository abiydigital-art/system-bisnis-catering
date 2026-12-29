import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import type {
  WeeklyEvaluation,
  WeeklyEvaluationFormInput,
} from '../../types/catering';
import {
  formatDateShortId,
  getTodayIsoLocal,
  getWeekBoundsMondayIso,
} from '../../utils/formatters';
import { validateEvaluationInput } from '../../utils/validation';

interface EvaluationFormModalProps {
  open: boolean;
  editingEvaluation: WeeklyEvaluation | null;
  onClose: () => void;
  onSubmit: (input: WeeklyEvaluationFormInput, editingId: string | null) => Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: '1 — Perlu Perbaikan Besar',
  2: '2 — Kurang Lancar',
  3: '3 — Cukup Baik',
  4: '4 — Lancar',
  5: '5 — Sangat Lancar',
};

export function EvaluationFormModal({
  open,
  editingEvaluation,
  onClose,
  onSubmit,
}: EvaluationFormModalProps) {
  const [form, setForm] = useState<WeeklyEvaluationFormInput>(() => {
    const bounds = getWeekBoundsMondayIso(getTodayIsoLocal());
    return {
      weekStart: bounds.weekStart,
      weekEnd: bounds.weekEnd,
      rating: 4,
      highlights: '',
      issues: '',
      customerFeedback: '',
      nextWeekPlan: '',
    };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingEvaluation) {
      setForm({
        weekStart: editingEvaluation.weekStart,
        weekEnd: editingEvaluation.weekEnd,
        rating: editingEvaluation.rating,
        highlights: editingEvaluation.highlights,
        issues: editingEvaluation.issues,
        customerFeedback: editingEvaluation.customerFeedback,
        nextWeekPlan: editingEvaluation.nextWeekPlan,
      });
    } else {
      const bounds = getWeekBoundsMondayIso(getTodayIsoLocal());
      setForm({
        weekStart: bounds.weekStart,
        weekEnd: bounds.weekEnd,
        rating: 4,
        highlights: '',
        issues: '',
        customerFeedback: '',
        nextWeekPlan: '',
      });
    }
  }, [open, editingEvaluation]);

  const handlePickAnyDateInWeek = (dateIso: string) => {
    if (!dateIso) return;
    const bounds = getWeekBoundsMondayIso(dateIso);
    setForm((p) => ({ ...p, weekStart: bounds.weekStart, weekEnd: bounds.weekEnd }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateEvaluationInput(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form, editingEvaluation?.id ?? null);
      onClose();
    } catch {
      // handled upstream
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-navy-700';

  return (
    <Modal
      open={open}
      title={editingEvaluation ? 'Edit Evaluasi Mingguan' : 'Tulis Evaluasi Mingguan'}
      subtitle={`Periode: ${formatDateShortId(form.weekStart)} – ${formatDateShortId(form.weekEnd)}`}
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 space-y-4">
        {!editingEvaluation && (
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Pilih Minggu (pilih tanggal apa saja dalam minggu tersebut)
            </label>
            <input
              type="date"
              value={form.weekStart}
              onChange={(e) => handlePickAnyDateInWeek(e.target.value)}
              className={`${inputClass} tabular-nums`}
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Otomatis dihitung Senin–Minggu: {formatDateShortId(form.weekStart)} s.d.{' '}
              {formatDateShortId(form.weekEnd)}
            </p>
            {errors.weekStart && <p className="text-xs text-red-700 mt-1">{errors.weekStart}</p>}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Penilaian Operasional Pribadi (1–5)
          </label>
          <select
            value={form.rating}
            onChange={(e) => setForm((p) => ({ ...p, rating: Number(e.target.value) }))}
            className={inputClass}
          >
            {[5, 4, 3, 2, 1].map((num) => (
              <option key={num} value={num}>
                {RATING_LABELS[num]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Hal yang Berjalan Baik
          </label>
          <textarea
            rows={2}
            value={form.highlights}
            onChange={(e) => setForm((p) => ({ ...p, highlights: e.target.value }))}
            placeholder="Contoh: Semua pengiriman tepat waktu, pesanan nasi box kantor lancar."
            className={inputClass}
            maxLength={1000}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Kendala Dapur / Bahan / Pengiriman
          </label>
          <textarea
            rows={2}
            value={form.issues}
            onChange={(e) => setForm((p) => ({ ...p, issues: e.target.value }))}
            placeholder="Contoh: Harga cabai naik, perlu tambahan 1 helper saat pesanan >60 box."
            className={inputClass}
            maxLength={1000}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Masukan &amp; Catatan Pelanggan
          </label>
          <textarea
            rows={2}
            value={form.customerFeedback}
            onChange={(e) => setForm((p) => ({ ...p, customerFeedback: e.target.value }))}
            placeholder="Contoh: Porsi ayam bakar disukai, ada permintaan sambal lebih pedas."
            className={inputClass}
            maxLength={1000}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Rencana Perbaikan Minggu Depan
          </label>
          <textarea
            rows={2}
            value={form.nextWeekPlan}
            onChange={(e) => setForm((p) => ({ ...p, nextWeekPlan: e.target.value }))}
            placeholder="Contoh: Belanja bahan kering lebih awal, siapkan stok box cadangan."
            className={inputClass}
            maxLength={1000}
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Menyimpan...'
              : editingEvaluation
              ? 'Simpan Perubahan'
              : 'Simpan Evaluasi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
