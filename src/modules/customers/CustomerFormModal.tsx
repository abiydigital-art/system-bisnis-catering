import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import type { Customer, CustomerFormInput } from '../../types/catering';
import { validateCustomerInput } from '../../utils/validation';

interface CustomerFormModalProps {
  open: boolean;
  editingCustomer: Customer | null;
  onClose: () => void;
  onSubmit: (input: CustomerFormInput, editingId: string | null) => Promise<void>;
}

const EMPTY_FORM: CustomerFormInput = {
  name: '',
  whatsapp: '',
  defaultAddress: '',
  notes: '',
};

export function CustomerFormModal({
  open,
  editingCustomer,
  onClose,
  onSubmit,
}: CustomerFormModalProps) {
  const [form, setForm] = useState<CustomerFormInput>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingCustomer) {
      setForm({
        name: editingCustomer.name,
        whatsapp: editingCustomer.whatsapp,
        defaultAddress: editingCustomer.defaultAddress,
        notes: editingCustomer.notes,
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [open, editingCustomer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCustomerInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(form, editingCustomer?.id ?? null);
      onClose();
    } catch {
      // Surfacing via parent toast / ErrorBoundary
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field?: string) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-lg transition-colors focus:outline-none focus:border-navy-700 ${
      field && errors[field] ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
    }`;

  return (
    <Modal
      open={open}
      title={editingCustomer ? 'Edit Data Pelanggan' : 'Tambah Pelanggan Baru'}
      subtitle="Data pelanggan tersimpan permanen dan memudahkan pembuatan pesanan berikutnya."
      maxWidthClass="max-w-lg"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="px-6 py-5 space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nama Pelanggan / Instansi *
          </label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Contoh: Ibu Ratna Dewi / PT Sinar Karya"
            className={inputClass('name')}
            maxLength={120}
          />
          {errors.name && <p className="text-xs text-red-700 mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Nomor WhatsApp *
          </label>
          <input
            type="tel"
            value={form.whatsapp}
            onChange={(e) => setForm((prev) => ({ ...prev, whatsapp: e.target.value }))}
            placeholder="Contoh: 081234567890"
            className={`${inputClass('whatsapp')} font-mono tabular-nums`}
            maxLength={24}
          />
          {errors.whatsapp && <p className="text-xs text-red-700 mt-1">{errors.whatsapp}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Alamat Pengiriman Utama
          </label>
          <textarea
            rows={2}
            value={form.defaultAddress}
            onChange={(e) => setForm((prev) => ({ ...prev, defaultAddress: e.target.value }))}
            placeholder="Alamat lengkap yang sering digunakan untuk pengantaran"
            className={inputClass('defaultAddress')}
            maxLength={400}
          />
          {errors.defaultAddress && (
            <p className="text-xs text-red-700 mt-1">{errors.defaultAddress}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan Preferensi (Opsional)
          </label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Contoh: tidak suka pedas, sambal terpisah, selalu minta nota"
            className={inputClass('notes')}
            maxLength={500}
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
              : editingCustomer
              ? 'Simpan Perubahan'
              : 'Simpan Pelanggan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
