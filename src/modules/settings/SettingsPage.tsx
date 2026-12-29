import React, { useEffect, useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { DEFAULT_WA_REMINDER_TEMPLATE } from '../../services/settingsService';
import {
  PRODUCT_TYPE_LABELS,
  type BusinessSettingsInput,
  type MenuTemplate,
  type MenuTemplateFormInput,
  type ProductType,
  type UserProfile,
} from '../../types/catering';
import { formatRupiah } from '../../utils/formatters';
import { validateBusinessSettings, validateMenuTemplate } from '../../utils/validation';

interface SettingsPageProps {
  profile: UserProfile | null;
  menuTemplates: MenuTemplate[];
  loading: boolean;
  onSaveProfile: (input: BusinessSettingsInput) => Promise<void>;
  onSaveTemplate: (input: MenuTemplateFormInput, editingId: string | null) => Promise<void>;
  onDeleteTemplate: (template: MenuTemplate) => void;
  onExportFullBackup: () => void;
  onExportOrdersCsv: () => void;
}

export function SettingsPage({
  profile,
  menuTemplates,
  loading,
  onSaveProfile,
  onSaveTemplate,
  onDeleteTemplate,
  onExportFullBackup,
  onExportOrdersCsv,
}: SettingsPageProps) {
  const [form, setForm] = useState<BusinessSettingsInput>({
    displayName: '',
    businessName: 'Usaha Catering Saya',
    businessPhone: '',
    businessAddress: '',
    invoiceNote: '',
    waReminderTemplate: DEFAULT_WA_REMINDER_TEMPLATE,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Template modal state
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<MenuTemplate | null>(null);
  const [tplForm, setTplForm] = useState<MenuTemplateFormInput>({
    name: '',
    productType: 'nasi_box',
    menuDescription: '',
    defaultUnitPrice: 25000,
  });
  const [tplErrors, setTplErrors] = useState<Record<string, string>>({});
  const [savingTpl, setSavingTpl] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      displayName: profile.displayName || '',
      businessName: profile.businessName || 'Usaha Catering Saya',
      businessPhone: profile.businessPhone || '',
      businessAddress: profile.businessAddress || '',
      invoiceNote: profile.invoiceNote || '',
      waReminderTemplate: profile.waReminderTemplate || DEFAULT_WA_REMINDER_TEMPLATE,
    });
  }, [profile]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateBusinessSettings(form);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      await onSaveProfile(form);
    } finally {
      setSaving(false);
    }
  };

  const openNewTemplate = () => {
    setEditingTpl(null);
    setTplErrors({});
    setTplForm({
      name: '',
      productType: 'nasi_box',
      menuDescription: '',
      defaultUnitPrice: 25000,
    });
    setTplModalOpen(true);
  };

  const openEditTemplate = (tpl: MenuTemplate) => {
    setEditingTpl(tpl);
    setTplErrors({});
    setTplForm({
      name: tpl.name,
      productType: tpl.productType,
      menuDescription: tpl.menuDescription,
      defaultUnitPrice: tpl.defaultUnitPrice,
    });
    setTplModalOpen(true);
  };

  const handleSubmitTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateMenuTemplate(tplForm);
    if (Object.keys(errs).length > 0) {
      setTplErrors(errs);
      return;
    }
    setSavingTpl(true);
    try {
      await onSaveTemplate(tplForm, editingTpl?.id ?? null);
      setTplModalOpen(false);
    } catch {
      // handled upstream
    } finally {
      setSavingTpl(false);
    }
  };

  const inputClass = (err?: string) =>
    `w-full px-3 py-2 text-sm bg-white border rounded-lg focus:outline-none focus:border-navy-700 ${
      err ? 'border-red-400 bg-red-50/30' : 'border-slate-300'
    }`;

  if (loading) {
    return (
      <div className="space-y-5 max-w-4xl">
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* 1. Business Profile & WhatsApp Template */}
      <form
        onSubmit={(e) => void handleSaveSettings(e)}
        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-navy-900">
            Profil Usaha &amp; Template WhatsApp
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nama usaha tampil di sidebar dan laporan cetak. Template pesan digunakan saat mengirim pengingat pembayaran.
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Usaha Catering *
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
                className={inputClass(errors.businessName)}
                maxLength={120}
              />
              {errors.businessName && (
                <p className="text-xs text-red-700 mt-1">{errors.businessName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Pemilik Usaha *
              </label>
              <input
                type="text"
                value={form.displayName}
                onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))}
                className={inputClass(errors.displayName)}
                maxLength={120}
              />
              {errors.displayName && (
                <p className="text-xs text-red-700 mt-1">{errors.displayName}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nomor WhatsApp Resmi Usaha
              </label>
              <input
                type="tel"
                value={form.businessPhone}
                onChange={(e) => setForm((p) => ({ ...p, businessPhone: e.target.value }))}
                placeholder="081234567890"
                className={`${inputClass(errors.businessPhone)} font-mono tabular-nums`}
                maxLength={24}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Alamat Dapur / Usaha
              </label>
              <input
                type="text"
                value={form.businessAddress}
                onChange={(e) => setForm((p) => ({ ...p, businessAddress: e.target.value }))}
                placeholder="Jl. Contoh No. 12, Jakarta"
                className={inputClass(errors.businessAddress)}
                maxLength={400}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Catatan Tambahan / Rekening Pembayaran
            </label>
            <textarea
              rows={2}
              value={form.invoiceNote}
              onChange={(e) => setForm((p) => ({ ...p, invoiceNote: e.target.value }))}
              placeholder="Contoh: Transfer ke BCA 1234567890 a.n. Nama Pemilik"
              className={inputClass(errors.invoiceNote)}
              maxLength={400}
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-medium text-slate-700">
                Template Pesan WhatsApp Pengingat Pembayaran
              </label>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({ ...p, waReminderTemplate: DEFAULT_WA_REMINDER_TEMPLATE }))
                }
                className="text-xs text-navy-700 hover:underline font-medium cursor-pointer"
              >
                Gunakan Template Bawaan
              </button>
            </div>
            <textarea
              rows={5}
              value={form.waReminderTemplate}
              onChange={(e) => setForm((p) => ({ ...p, waReminderTemplate: e.target.value }))}
              className={`${inputClass(errors.waReminderTemplate)} font-mono text-xs`}
              maxLength={1000}
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Kode otomatis: {'{nama}'}, {'{no_pesanan}'}, {'{menu}'}, {'{tanggal}'}, {'{jam}'},{' '}
              {'{total}'}, {'{dibayar}'}, {'{sisa}'}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>
        </div>
      </form>

      {/* 2. Quick Menu Templates */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-navy-900">
              Paket Menu Cepat ({menuTemplates.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Simpan paket menu langganan agar pengisian pesanan baru di Buku Pesanan lebih cepat.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Paket Menu</span>
          </button>
        </div>

        {menuTemplates.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            Belum ada paket menu tersimpan. Tambahkan paket seperti Nasi Box Ayam Bakar atau Snack Box Rapat untuk mempermudah pencatatan pesanan.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {menuTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                    <span className="font-semibold text-navy-900">{tpl.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{PRODUCT_TYPE_LABELS[tpl.productType]}</span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">{tpl.menuDescription}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs font-semibold tabular-nums text-navy-900">
                    {formatRupiah(tpl.defaultUnitPrice)}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditTemplate(tpl)}
                    className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                    aria-label={`Edit ${tpl.name}`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(tpl)}
                    className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                    aria-label={`Hapus ${tpl.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Data Backup */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-navy-900 mb-1">
          Cadangan &amp; Ekspor Data
        </h2>
        <p className="text-xs text-slate-500 mb-5">
          Unduh salinan lengkap seluruh data usaha Anda ke komputer Windows sebagai arsip cadangan.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportFullBackup}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Cadangan Lengkap (JSON)</span>
          </button>
          <button
            type="button"
            onClick={onExportOrdersCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor Buku Pesanan (CSV)</span>
          </button>
        </div>
      </section>

      {/* Menu Template Modal */}
      <Modal
        open={tplModalOpen}
        title={editingTpl ? 'Edit Paket Menu' : 'Tambah Paket Menu Cepat'}
        maxWidthClass="max-w-lg"
        onClose={() => setTplModalOpen(false)}
      >
        <form onSubmit={(e) => void handleSubmitTemplate(e)} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Nama Paket *
            </label>
            <input
              type="text"
              value={tplForm.name}
              onChange={(e) => setTplForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Contoh: Nasi Box Ayam Bakar Madu"
              className={inputClass(tplErrors.name)}
              maxLength={120}
            />
            {tplErrors.name && <p className="text-xs text-red-700 mt-1">{tplErrors.name}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Jenis Produk *
              </label>
              <select
                value={tplForm.productType}
                onChange={(e) =>
                  setTplForm((p) => ({ ...p, productType: e.target.value as ProductType }))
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
                Harga Satuan Default (Rp) *
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={tplForm.defaultUnitPrice}
                onChange={(e) =>
                  setTplForm((p) => ({
                    ...p,
                    defaultUnitPrice: parseInt(e.target.value, 10) || 0,
                  }))
                }
                className={`${inputClass(tplErrors.defaultUnitPrice)} font-mono tabular-nums`}
              />
              {tplErrors.defaultUnitPrice && (
                <p className="text-xs text-red-700 mt-1">{tplErrors.defaultUnitPrice}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Rincian Isi Menu *
            </label>
            <textarea
              rows={3}
              value={tplForm.menuDescription}
              onChange={(e) => setTplForm((p) => ({ ...p, menuDescription: e.target.value }))}
              placeholder="Contoh: Nasi putih, Ayam Bakar Madu, Tahu Tempe Bacem, Lalapan, Sambal"
              className={inputClass(tplErrors.menuDescription)}
              maxLength={500}
            />
            {tplErrors.menuDescription && (
              <p className="text-xs text-red-700 mt-1">{tplErrors.menuDescription}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setTplModalOpen(false)}
              disabled={savingTpl}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingTpl}
              className="px-5 py-2 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer disabled:opacity-50"
            >
              {savingTpl ? 'Menyimpan...' : 'Simpan Paket'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
