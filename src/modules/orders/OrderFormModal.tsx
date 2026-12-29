import React, { useEffect, useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import {
  ORDER_STATUS_LABELS,
  PRODUCT_TYPE_LABELS,
  type Customer,
  type MenuTemplate,
  type Order,
  type OrderFormInput,
  type OrderStatus,
  type ProductType,
} from '../../types/catering';
import { formatRupiah, getTodayIsoLocal } from '../../utils/formatters';
import { validateOrderInput } from '../../utils/validation';

interface OrderFormModalProps {
  open: boolean;
  editingOrder: Order | null;
  customers: Customer[];
  menuTemplates?: MenuTemplate[];
  initialCustomerId?: string;
  onClose: () => void;
  onSubmit: (input: OrderFormInput, editingId: string | null) => Promise<void>;
}

const DEFAULT_FORM = (customers: Customer[], initialCustomerId?: string): OrderFormInput => {
  const picked = initialCustomerId
    ? customers.find((c) => c.id === initialCustomerId)
    : undefined;

  return {
    customerMode: customers.length > 0 ? 'existing' : 'new',
    customerId: picked?.id || '',
    customerName: picked?.name || '',
    whatsapp: picked?.whatsapp || '',
    productType: 'nasi_box',
    menu: '',
    quantity: 30,
    unitPrice: 25000,
    deliveryDate: getTodayIsoLocal(),
    deliveryTime: '11:00',
    address: picked?.defaultAddress || '',
    dpAmount: 0,
    settlementAmount: 0,
    status: 'baru',
    notes: '',
  };
};

export function OrderFormModal({
  open,
  editingOrder,
  customers,
  menuTemplates = [],
  initialCustomerId,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [form, setForm] = useState<OrderFormInput>(() => DEFAULT_FORM(customers, initialCustomerId));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingOrder) {
      setForm({
        customerMode: 'existing',
        customerId: editingOrder.customerId,
        customerName: editingOrder.customerName,
        whatsapp: editingOrder.whatsapp,
        productType: editingOrder.productType,
        menu: editingOrder.menu,
        quantity: editingOrder.quantity,
        unitPrice: editingOrder.unitPrice,
        deliveryDate: editingOrder.deliveryDate,
        deliveryTime: editingOrder.deliveryTime,
        address: editingOrder.address,
        dpAmount: editingOrder.dpAmount,
        settlementAmount: editingOrder.settlementAmount,
        status: editingOrder.status,
        notes: editingOrder.notes,
      });
    } else {
      setForm(DEFAULT_FORM(customers, initialCustomerId));
    }
  }, [open, editingOrder, customers, initialCustomerId]);

  const totalPrice = Math.max(0, Math.round(form.quantity || 0) * Math.round(form.unitPrice || 0));
  const totalPaid = Math.max(0, Math.round(form.dpAmount || 0) + Math.round(form.settlementAmount || 0));
  const remainingAmount = totalPrice - totalPaid;

  const handleSelectCustomer = (customerId: string) => {
    const found = customers.find((c) => c.id === customerId);
    setForm((prev) => ({
      ...prev,
      customerId,
      customerName: found?.name ?? '',
      whatsapp: found?.whatsapp ?? '',
      address: found?.defaultAddress || prev.address,
    }));
    if (errors.customerId) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.customerId;
        return next;
      });
    }
  };

  const handleQuickFullSettlement = () => {
    const nextSettlement = Math.max(0, totalPrice - Math.round(form.dpAmount || 0));
    setForm((prev) => ({ ...prev, settlementAmount: nextSettlement }));
  };

  const handleQuickHalfDp = () => {
    const half = Math.round(totalPrice / 2 / 1000) * 1000;
    const clamped = Math.min(totalPrice, Math.max(0, half));
    setForm((prev) => ({
      ...prev,
      dpAmount: clamped,
      settlementAmount: Math.min(prev.settlementAmount, Math.max(0, totalPrice - clamped)),
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateOrderInput(form, Boolean(editingOrder));
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(form, editingOrder?.id ?? null);
      onClose();
    } catch {
      // Error surfaced via toast & ErrorBoundary handler upstream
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
      title={editingOrder ? 'Edit Pesanan Catering' : 'Tambah Pesanan Baru'}
      subtitle={
        editingOrder
          ? `Nomor pesanan: ${editingOrder.orderNumber}`
          : 'Nomor pesanan dibuat otomatis berdasarkan tanggal pengiriman.'
      }
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <form onSubmit={(e) => void handleFormSubmit(e)} className="px-6 py-5 space-y-6">
        {/* Section 1: Pelanggan */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-2">
            <h3 className="text-sm font-semibold text-navy-900">Informasi Pelanggan</h3>
            {!editingOrder && customers.length > 0 && (
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      customerMode: 'existing',
                      customerId: '',
                      customerName: '',
                      whatsapp: '',
                    }))
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    form.customerMode === 'existing'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Pilih Terdaftar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      customerMode: 'new',
                      customerId: '',
                    }))
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    form.customerMode === 'new'
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-navy-900'
                  }`}
                >
                  Pelanggan Baru
                </button>
              </div>
            )}
          </div>

          {!editingOrder && form.customerMode === 'existing' && customers.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pelanggan Terdaftar *
              </label>
              <select
                value={form.customerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className={inputClass('customerId')}
              >
                <option value="">-- Pilih pelanggan --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.whatsapp})
                  </option>
                ))}
              </select>
              {errors.customerId && (
                <p className="text-xs text-red-700 mt-1">{errors.customerId}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Pelanggan *
              </label>
              <input
                type="text"
                value={form.customerName}
                onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
                placeholder="Contoh: Ibu Ratna Dewi / PT Maju Jaya"
                className={inputClass('customerName')}
                maxLength={120}
              />
              {errors.customerName && (
                <p className="text-xs text-red-700 mt-1">{errors.customerName}</p>
              )}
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
              {errors.whatsapp && (
                <p className="text-xs text-red-700 mt-1">{errors.whatsapp}</p>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Produk & Jadwal */}
        <section className="space-y-4">
          <div className="border-b border-slate-100 pb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-navy-900">Rincian Produk &amp; Pengiriman</h3>
            {menuTemplates.length > 0 && (
              <select
                defaultValue=""
                aria-label="Pilih paket menu cepat"
                onChange={(e) => {
                  const picked = menuTemplates.find((t) => t.id === e.target.value);
                  if (!picked) return;
                  setForm((prev) => ({
                    ...prev,
                    productType: picked.productType,
                    menu: picked.menuDescription,
                    unitPrice: picked.defaultUnitPrice,
                  }));
                  e.target.value = '';
                }}
                className="text-xs font-medium text-navy-900 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-navy-700"
              >
                <option value="">Isi dari Paket Menu Cepat...</option>
                {menuTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({formatRupiah(tpl.defaultUnitPrice)})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Produk *
              </label>
              <select
                value={form.productType}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, productType: e.target.value as ProductType }))
                }
                className={inputClass()}
              >
                {(Object.keys(PRODUCT_TYPE_LABELS) as ProductType[]).map((key) => (
                  <option key={key} value={key}>
                    {PRODUCT_TYPE_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Tanggal Pengiriman *
              </label>
              <input
                type="date"
                value={form.deliveryDate}
                onChange={(e) => setForm((prev) => ({ ...prev, deliveryDate: e.target.value }))}
                className={`${inputClass('deliveryDate')} tabular-nums`}
              />
              {errors.deliveryDate && (
                <p className="text-xs text-red-700 mt-1">{errors.deliveryDate}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jam Pengiriman *
              </label>
              <input
                type="time"
                value={form.deliveryTime}
                onChange={(e) => setForm((prev) => ({ ...prev, deliveryTime: e.target.value }))}
                className={`${inputClass('deliveryTime')} tabular-nums`}
              />
              {errors.deliveryTime && (
                <p className="text-xs text-red-700 mt-1">{errors.deliveryTime}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Detail Menu *
            </label>
            <textarea
              rows={2}
              value={form.menu}
              onChange={(e) => setForm((prev) => ({ ...prev, menu: e.target.value }))}
              placeholder="Contoh: Nasi Ayam Bakar, Tahu Tempe Bacem, Lalapan, Sambal"
              className={inputClass('menu')}
              maxLength={500}
            />
            {errors.menu && <p className="text-xs text-red-700 mt-1">{errors.menu}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Alamat Pengiriman *
            </label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="Jalan, nomor rumah/gedung, patokan penerima"
              className={inputClass('address')}
              maxLength={400}
            />
            {errors.address && <p className="text-xs text-red-700 mt-1">{errors.address}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jumlah (Porsi/Box) *
              </label>
              <input
                type="number"
                min={1}
                max={100000}
                value={form.quantity}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, quantity: parseInt(e.target.value, 10) || 0 }))
                }
                className={`${inputClass('quantity')} font-mono tabular-nums`}
              />
              {errors.quantity && <p className="text-xs text-red-700 mt-1">{errors.quantity}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Harga Satuan (Rp) *
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={form.unitPrice}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, unitPrice: parseInt(e.target.value, 10) || 0 }))
                }
                className={`${inputClass('unitPrice')} font-mono tabular-nums`}
              />
              {errors.unitPrice && <p className="text-xs text-red-700 mt-1">{errors.unitPrice}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Status Pesanan
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, status: e.target.value as OrderStatus }))
                }
                className={inputClass()}
              >
                {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map((key) => (
                  <option key={key} value={key}>
                    {ORDER_STATUS_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Section 3: Pembayaran */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
            <h3 className="text-sm font-semibold text-navy-900">Pembayaran</h3>
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={handleQuickHalfDp}
                className="text-navy-700 hover:underline font-medium cursor-pointer"
              >
                Isi DP 50%
              </button>
              <span className="text-slate-300" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleQuickFullSettlement}
                className="text-emerald-700 hover:underline font-medium cursor-pointer"
              >
                Lunasi Sisa
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                DP / Uang Muka (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.dpAmount}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, dpAmount: parseInt(e.target.value, 10) || 0 }))
                }
                className={`${inputClass('dpAmount')} font-mono tabular-nums`}
              />
              {errors.dpAmount && <p className="text-xs text-red-700 mt-1">{errors.dpAmount}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Pelunasan (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={form.settlementAmount}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    settlementAmount: parseInt(e.target.value, 10) || 0,
                  }))
                }
                className={`${inputClass('settlementAmount')} font-mono tabular-nums`}
              />
              {errors.settlementAmount && (
                <p className="text-xs text-red-700 mt-1">{errors.settlementAmount}</p>
              )}
            </div>
          </div>

          {/* Live Payment Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3.5 grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Total Harga</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-navy-900 mt-0.5">
                {formatRupiah(totalPrice)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Dibayar</p>
              <p className="text-sm font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                {formatRupiah(totalPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Sisa Pembayaran</p>
              <p
                className={`text-sm font-semibold font-mono tabular-nums mt-0.5 ${
                  remainingAmount < 0
                    ? 'text-red-700'
                    : remainingAmount > 0
                    ? 'text-orange-700'
                    : 'text-emerald-700'
                }`}
              >
                {formatRupiah(remainingAmount)}
              </p>
            </div>
          </div>
          {errors.totalPrice && <p className="text-xs text-red-700">{errors.totalPrice}</p>}
        </section>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Catatan rasa, sambal terpisah, permintaan nota cetak, dll."
            className={inputClass('notes')}
            maxLength={500}
          />
          {errors.notes && <p className="text-xs text-red-700 mt-1">{errors.notes}</p>}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Menyimpan...'
              : editingOrder
              ? 'Simpan Perubahan'
              : 'Simpan Pesanan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
