import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import {
  FINANCE_CATEGORY_LABELS,
  type FinanceCategory,
  type FinanceEntry,
  type FinanceEntryFormInput,
  type FinanceEntryType,
  type Order,
} from '../../types/catering';
import { getTodayIsoLocal } from '../../utils/formatters';
import { validateFinanceInput } from '../../utils/validation';

interface FinanceFormModalProps {
  open: boolean;
  editingEntry: FinanceEntry | null;
  orders: Order[];
  onClose: () => void;
  onSubmit: (input: FinanceEntryFormInput, editingId: string | null) => Promise<void>;
}

const EXPENSE_CATEGORIES: FinanceCategory[] = [
  'bahan_baku',
  'kemasan',
  'tenaga_bantuan',
  'transportasi',
  'operasional',
];

const DEFAULT_FORM: FinanceEntryFormInput = {
  entryDate: getTodayIsoLocal(),
  type: 'pengeluaran',
  category: 'bahan_baku',
  description: '',
  amount: 0,
  orderId: '',
  orderNumber: '',
  notes: '',
};

export function FinanceFormModal({
  open,
  editingEntry,
  orders,
  onClose,
  onSubmit,
}: FinanceFormModalProps) {
  const [form, setForm] = useState<FinanceEntryFormInput>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingEntry) {
      setForm({
        entryDate: editingEntry.entryDate,
        type: editingEntry.type,
        category: editingEntry.category,
        description: editingEntry.description,
        amount: editingEntry.amount,
        orderId: editingEntry.orderId,
        orderNumber: editingEntry.orderNumber,
        notes: editingEntry.notes,
      });
    } else {
      setForm({ ...DEFAULT_FORM, entryDate: getTodayIsoLocal() });
    }
  }, [open, editingEntry]);

  const handleTypeChange = (type: FinanceEntryType) => {
    setForm((prev) => ({
      ...prev,
      type,
      category: type === 'pemasukan' ? 'pemasukan_lain' : 'bahan_baku',
    }));
  };

  const handleOrderSelect = (orderId: string) => {
    const found = orders.find((o) => o.id === orderId);
    setForm((prev) => ({
      ...prev,
      orderId: found?.id ?? '',
      orderNumber: found?.orderNumber ?? '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateFinanceInput(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(form, editingEntry?.id ?? null);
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

  const availableCategories =
    form.type === 'pemasukan' ? (['pemasukan_lain'] as FinanceCategory[]) : EXPENSE_CATEGORIES;

  return (
    <Modal
      open={open}
      title={editingEntry ? 'Edit Catatan Keuangan' : 'Catat Transaksi Keuangan'}
      subtitle="Pemasukan DP dan pelunasan dari Buku Pesanan dihitung otomatis."
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 space-y-4">
        {/* Segmented Type Selector */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Jenis Transaksi
          </label>
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('pengeluaran')}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                form.type === 'pengeluaran'
                  ? 'bg-white text-orange-700 shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('pemasukan')}
              className={`py-2 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                form.type === 'pemasukan'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-navy-900'
              }`}
            >
              Pemasukan Tambahan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Tanggal *
            </label>
            <input
              type="date"
              value={form.entryDate}
              onChange={(e) => setForm((prev) => ({ ...prev, entryDate: e.target.value }))}
              className={`${inputClass('entryDate')} tabular-nums`}
            />
            {errors.entryDate && <p className="text-xs text-red-700 mt-1">{errors.entryDate}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Kategori *
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, category: e.target.value as FinanceCategory }))
              }
              className={inputClass()}
            >
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {FINANCE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Deskripsi Transaksi *
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            placeholder={
              form.type === 'pengeluaran'
                ? 'Contoh: Belanja ayam 15 kg & bumbu pasar'
                : 'Contoh: Sewa peralatan prasmanan tambahan'
            }
            className={inputClass('description')}
            maxLength={200}
          />
          {errors.description && <p className="text-xs text-red-700 mt-1">{errors.description}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nominal (Rp) *
            </label>
            <input
              type="number"
              min={1}
              step={1000}
              value={form.amount || ''}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, amount: parseInt(e.target.value, 10) || 0 }))
              }
              placeholder="0"
              className={`${inputClass('amount')} font-mono tabular-nums`}
            />
            {errors.amount && <p className="text-xs text-red-700 mt-1">{errors.amount}</p>}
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
              <option value="">-- Umum / Bukan per pesanan --</option>
              {orders
                .filter((o) => o.status !== 'batal')
                .slice(0, 60)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} · {o.customerName}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan (Opsional)
          </label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Nomor nota toko, metode pembayaran, atau rincian tambahan"
            className={inputClass('notes')}
            maxLength={400}
          />
          {errors.notes && <p className="text-xs text-red-700 mt-1">{errors.notes}</p>}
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
              : editingEntry
              ? 'Simpan Perubahan'
              : 'Simpan Transaksi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
