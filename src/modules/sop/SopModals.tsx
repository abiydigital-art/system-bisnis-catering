import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import {
  HELPER_SHIFT_LABELS,
  SOP_CATEGORY_LABELS,
  type HelperAssignment,
  type HelperAssignmentFormInput,
  type HelperShift,
  type Order,
  type SopCategory,
  type SopDocument,
  type SopFormInput,
} from '../../types/catering';
import { getTodayIsoLocal } from '../../utils/formatters';
import { validateHelperInput, validateSopInput } from '../../utils/validation';

interface SopFormModalProps {
  open: boolean;
  editingSop: SopDocument | null;
  onClose: () => void;
  onSubmit: (input: SopFormInput, editingId: string | null) => Promise<void>;
}

const DEFAULT_SOP: SopFormInput = {
  title: '',
  category: 'packing',
  targetRole: 'Tim Packing',
  steps: '',
  standardNotes: '',
};

export function SopFormModal({ open, editingSop, onClose, onSubmit }: SopFormModalProps) {
  const [form, setForm] = useState<SopFormInput>(DEFAULT_SOP);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingSop) {
      setForm({
        title: editingSop.title,
        category: editingSop.category,
        targetRole: editingSop.targetRole,
        steps: editingSop.steps,
        standardNotes: editingSop.standardNotes,
      });
    } else {
      setForm(DEFAULT_SOP);
    }
  }, [open, editingSop]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateSopInput(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form, editingSop?.id ?? null);
      onClose();
    } catch {
      // handled upstream
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field?: string) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:border-navy-700 ${
      field && errors[field] ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
    }`;

  return (
    <Modal
      open={open}
      title={editingSop ? 'Edit Dokumen SOP' : 'Tambah SOP Tenaga Bantuan'}
      subtitle="Tulis langkah kerja singkat dan jelas agar mudah diikuti tenaga sementara."
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Judul SOP *</label>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Contoh: SOP Pengemasan Nasi Box"
            className={inputClass('title')}
            maxLength={120}
          />
          {errors.title && <p className="text-xs text-red-700 mt-1">{errors.title}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Kategori *</label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value as SopCategory }))}
              className={inputClass()}
            >
              {(Object.keys(SOP_CATEGORY_LABELS) as SopCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {SOP_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Peran Petugas *</label>
            <input
              type="text"
              value={form.targetRole}
              onChange={(e) => setForm((p) => ({ ...p, targetRole: e.target.value }))}
              placeholder="Contoh: Tim Packing / Helper Dapur"
              className={inputClass('targetRole')}
              maxLength={80}
            />
            {errors.targetRole && <p className="text-xs text-red-700 mt-1">{errors.targetRole}</p>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Langkah-Langkah Kerja * (satu baris per langkah)
          </label>
          <textarea
            rows={7}
            value={form.steps}
            onChange={(e) => setForm((p) => ({ ...p, steps: e.target.value }))}
            placeholder={'1. Cuci tangan dengan sabun.\n2. Siapkan box bersih.\n3. Isi nasi dengan takaran standar.'}
            className={inputClass('steps')}
            maxLength={3000}
          />
          {errors.steps && <p className="text-xs text-red-700 mt-1">{errors.steps}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan Standar / Peringatan (Opsional)
          </label>
          <textarea
            rows={2}
            value={form.standardNotes}
            onChange={(e) => setForm((p) => ({ ...p, standardNotes: e.target.value }))}
            placeholder="Hal penting yang tidak boleh terlewat oleh tenaga bantuan"
            className={inputClass('standardNotes')}
            maxLength={600}
          />
          {errors.standardNotes && <p className="text-xs text-red-700 mt-1">{errors.standardNotes}</p>}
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
            {submitting ? 'Menyimpan...' : editingSop ? 'Simpan Perubahan' : 'Simpan SOP'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

interface HelperFormModalProps {
  open: boolean;
  editingHelper: HelperAssignment | null;
  orders: Order[];
  onClose: () => void;
  onSubmit: (input: HelperAssignmentFormInput, editingId: string | null) => Promise<void>;
}

const DEFAULT_HELPER: HelperAssignmentFormInput = {
  helperName: '',
  whatsapp: '',
  workDate: getTodayIsoLocal(),
  shift: 'pagi',
  role: 'Packing & Persiapan',
  orderId: '',
  orderNumber: '',
  wageAmount: 100000,
  paid: false,
  notes: '',
};

export function HelperFormModal({
  open,
  editingHelper,
  orders,
  onClose,
  onSubmit,
}: HelperFormModalProps) {
  const [form, setForm] = useState<HelperAssignmentFormInput>(DEFAULT_HELPER);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingHelper) {
      setForm({
        helperName: editingHelper.helperName,
        whatsapp: editingHelper.whatsapp,
        workDate: editingHelper.workDate,
        shift: editingHelper.shift,
        role: editingHelper.role,
        orderId: editingHelper.orderId,
        orderNumber: editingHelper.orderNumber,
        wageAmount: editingHelper.wageAmount,
        paid: editingHelper.paid,
        notes: editingHelper.notes,
      });
    } else {
      setForm({ ...DEFAULT_HELPER, workDate: getTodayIsoLocal() });
    }
  }, [open, editingHelper]);

  const handleOrderSelect = (orderId: string) => {
    const found = orders.find((o) => o.id === orderId);
    setForm((p) => ({
      ...p,
      orderId: found?.id ?? '',
      orderNumber: found?.orderNumber ?? '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateHelperInput(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form, editingHelper?.id ?? null);
      onClose();
    } catch {
      // handled upstream
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field?: string) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:border-navy-700 ${
      field && errors[field] ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
    }`;

  return (
    <Modal
      open={open}
      title={editingHelper ? 'Edit Jadwal Tenaga Bantuan' : 'Jadwalkan Tenaga Bantuan'}
      subtitle="Catat tugas, shift, dan upah harian tenaga kerja sementara."
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Nama Helper *</label>
            <input
              type="text"
              value={form.helperName}
              onChange={(e) => setForm((p) => ({ ...p, helperName: e.target.value }))}
              placeholder="Contoh: Mbak Siti"
              className={inputClass('helperName')}
              maxLength={120}
            />
            {errors.helperName && <p className="text-xs text-red-700 mt-1">{errors.helperName}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">WhatsApp *</label>
            <input
              type="tel"
              value={form.whatsapp}
              onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
              placeholder="081234567890"
              className={`${inputClass('whatsapp')} font-mono tabular-nums`}
              maxLength={24}
            />
            {errors.whatsapp && <p className="text-xs text-red-700 mt-1">{errors.whatsapp}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Tanggal Kerja *</label>
            <input
              type="date"
              value={form.workDate}
              onChange={(e) => setForm((p) => ({ ...p, workDate: e.target.value }))}
              className={`${inputClass('workDate')} tabular-nums`}
            />
            {errors.workDate && <p className="text-xs text-red-700 mt-1">{errors.workDate}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Shift *</label>
            <select
              value={form.shift}
              onChange={(e) => setForm((p) => ({ ...p, shift: e.target.value as HelperShift }))}
              className={inputClass()}
            >
              {(Object.keys(HELPER_SHIFT_LABELS) as HelperShift[]).map((s) => (
                <option key={s} value={s}>
                  {HELPER_SHIFT_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Tugas / Peran *</label>
            <input
              type="text"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              placeholder="Contoh: Packing Nasi Box"
              className={inputClass('role')}
              maxLength={100}
            />
            {errors.role && <p className="text-xs text-red-700 mt-1">{errors.role}</p>}
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Upah Harian (Rp)</label>
            <input
              type="number"
              min={0}
              step={5000}
              value={form.wageAmount}
              onChange={(e) =>
                setForm((p) => ({ ...p, wageAmount: parseInt(e.target.value, 10) || 0 }))
              }
              className={`${inputClass('wageAmount')} font-mono tabular-nums`}
            />
            {errors.wageAmount && <p className="text-xs text-red-700 mt-1">{errors.wageAmount}</p>}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Tautkan Pesanan (Opsional)
          </label>
          <select
            value={form.orderId}
            onChange={(e) => handleOrderSelect(e.target.value)}
            className={inputClass()}
          >
            <option value="">-- Tidak terikat pesanan tertentu --</option>
            {orders
              .filter((o) => o.status !== 'batal')
              .slice(0, 60)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.orderNumber} · {o.customerName} ({o.quantity} porsi)
                </option>
              ))}
          </select>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.paid}
            onChange={(e) => setForm((p) => ({ ...p, paid: e.target.checked }))}
            className="w-4 h-4 rounded border-slate-300 text-navy-900"
          />
          <span>Upah sudah dibayarkan</span>
        </label>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">Catatan (Opsional)</label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            placeholder="Catatan jam datang, konsumsi, atau arahan khusus"
            className={inputClass('notes')}
            maxLength={400}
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
            {submitting ? 'Menyimpan...' : editingHelper ? 'Simpan Perubahan' : 'Simpan Jadwal'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
