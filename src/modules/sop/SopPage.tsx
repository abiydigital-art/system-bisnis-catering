import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Pencil,
  Plus,
  Printer,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  HELPER_SHIFT_LABELS,
  SOP_CATEGORY_LABELS,
  type HelperAssignment,
  type SopCategory,
  type SopDocument,
} from '../../types/catering';
import {
  buildWhatsAppUrl,
  formatDateShortId,
  formatRupiah,
} from '../../utils/formatters';

interface SopPageProps {
  sops: SopDocument[];
  helpers: HelperAssignment[];
  loading: boolean;
  onAddSop: () => void;
  onEditSop: (sop: SopDocument) => void;
  onDeleteSop: (sop: SopDocument) => void;
  onLoadSampleSops: () => Promise<void>;
  loadingSampleSops: boolean;
  onAddHelper: () => void;
  onEditHelper: (helper: HelperAssignment) => void;
  onDeleteHelper: (helper: HelperAssignment) => void;
  onToggleHelperPaid: (helper: HelperAssignment) => Promise<void>;
  onRecordWageToFinance: (helper: HelperAssignment) => Promise<void>;
}

export function SopPage({
  sops,
  helpers,
  loading,
  onAddSop,
  onEditSop,
  onDeleteSop,
  onLoadSampleSops,
  loadingSampleSops,
  onAddHelper,
  onEditHelper,
  onDeleteHelper,
  onToggleHelperPaid,
  onRecordWageToFinance,
}: SopPageProps) {
  const [tab, setTab] = useState<'sop' | 'helpers'>('sop');
  const [catFilter, setCatFilter] = useState<'all' | SopCategory>('all');

  const filteredSops = useMemo(() => {
    if (catFilter === 'all') return sops;
    return sops.filter((s) => s.category === catFilter);
  }, [sops, catFilter]);

  const helperStats = useMemo(() => {
    const unpaid = helpers.filter((h) => !h.paid).reduce((s, h) => s + h.wageAmount, 0);
    const totalWage = helpers.reduce((s, h) => s + h.wageAmount, 0);
    return {
      count: helpers.length,
      unpaid,
      totalWage,
    };
  }, [helpers]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Tabs + Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('sop')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === 'sop' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Panduan SOP ({sops.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('helpers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              tab === 'helpers' ? 'bg-white text-navy-900 shadow-xs' : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Penugasan Helper ({helpers.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'sop' ? (
            <>
              <button
                type="button"
                onClick={() => window.print()}
                disabled={sops.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak SOP</span>
              </button>
              <button
                type="button"
                onClick={onAddSop}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah SOP</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onAddHelper}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Jadwalkan Helper</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'sop' ? (
        <div className="space-y-4">
          {sops.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                  catFilter === 'all'
                    ? 'bg-navy-900 border-navy-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Semua
              </button>
              {(Object.keys(SOP_CATEGORY_LABELS) as SopCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                    catFilter === cat
                      ? 'bg-navy-900 border-navy-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {SOP_CATEGORY_LABELS[cat]}
                </button>
              ))}
            </div>
          )}

          {sops.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center">
              <h3 className="text-base font-semibold text-navy-900 mb-2">
                Belum ada panduan SOP tersimpan
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                Buat SOP singkat untuk memudahkan briefing tenaga bantuan sementara saat pesanan sedang padat, atau muat 4 contoh SOP catering siap pakai.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={loadingSampleSops}
                  onClick={() => void onLoadSampleSops()}
                  className="px-4 py-2 text-sm font-medium text-navy-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {loadingSampleSops ? 'Memuat SOP...' : 'Muat Contoh SOP Catering'}
                </button>
                <button
                  type="button"
                  onClick={onAddSop}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat SOP Baru</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
              {filteredSops.map((sop) => (
                <article
                  key={sop.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-500 mb-1">
                          {SOP_CATEGORY_LABELS[sop.category]} · {sop.targetRole}
                        </p>
                        <h3 className="text-base font-semibold text-navy-900">{sop.title}</h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 print:hidden">
                        <button
                          type="button"
                          onClick={() => onEditSop(sop)}
                          className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                          aria-label={`Edit ${sop.title}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSop(sop)}
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                          aria-label={`Hapus ${sop.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line border-t border-slate-100 pt-3">
                      {sop.steps}
                    </div>
                  </div>

                  {sop.standardNotes && (
                    <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-orange-800 bg-orange-50/70 border border-orange-100 rounded-lg px-3 py-2">
                      <strong>Catatan standar:</strong> {sop.standardNotes}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {/* Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Penugasan</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-1.5">
                {helperStats.count} jadwal
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Total Upah Tercatat</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-navy-900 mt-1.5">
                {formatRupiah(helperStats.totalWage)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500">Upah Belum Dibayar</p>
              <p className="text-2xl font-semibold font-mono tabular-nums text-orange-700 mt-1.5">
                {formatRupiah(helperStats.unpaid)}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {helpers.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <h3 className="text-base font-semibold text-navy-900 mb-2">
                  Belum ada jadwal tenaga bantuan
                </h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                  Catat tenaga kerja sementara saat pesanan sedang ramai lengkap dengan shift, tugas, nomor WhatsApp, dan upah harian.
                </p>
                <button
                  type="button"
                  onClick={onAddHelper}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Jadwalkan Helper Pertama</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4 whitespace-nowrap">Tanggal &amp; Shift</th>
                      <th className="py-3 px-4 whitespace-nowrap">Nama Helper</th>
                      <th className="py-3 px-4 whitespace-nowrap">Tugas</th>
                      <th className="py-3 px-4 whitespace-nowrap">Pesanan</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Upah</th>
                      <th className="py-3 px-4 whitespace-nowrap">Status Bayar</th>
                      <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {helpers.map((h) => {
                      const briefMsg = `Halo ${h.helperName}, pengingat jadwal bantuan catering:\nTanggal: ${formatDateShortId(h.workDate)}\nShift: ${HELPER_SHIFT_LABELS[h.shift]}\nTugas: ${h.role}${h.orderNumber ? `\nPesanan: ${h.orderNumber}` : ''}\nUpah: ${formatRupiah(h.wageAmount)}\n\nTerima kasih!`;
                      return (
                        <tr key={h.id} className="hover:bg-slate-50/90 transition-colors">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="text-xs font-medium text-navy-900 tabular-nums">
                              {formatDateShortId(h.workDate)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {HELPER_SHIFT_LABELS[h.shift]}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{h.helperName}</div>
                            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {h.whatsapp}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">{h.role}</td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                            {h.orderNumber || '-'}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-xs font-semibold tabular-nums text-navy-900 whitespace-nowrap">
                            {formatRupiah(h.wageAmount)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => void onToggleHelperPaid(h)}
                              className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                                h.paid ? 'text-emerald-700' : 'text-orange-700 hover:underline'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{h.paid ? 'Lunas' : 'Belum Dibayar'}</span>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {h.wageAmount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => void onRecordWageToFinance(h)}
                                  className="p-1.5 text-slate-500 hover:text-orange-700 hover:bg-orange-50 rounded-md cursor-pointer"
                                  title="Catat upah ke Keuangan"
                                  aria-label="Catat upah ke Keuangan"
                                >
                                  <Wallet className="w-4 h-4" />
                                </button>
                              )}
                              <a
                                href={buildWhatsAppUrl(h.whatsapp, briefMsg)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md"
                                title="Kirim briefing WhatsApp"
                                aria-label="Kirim briefing WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onEditHelper(h)}
                                className="p-1.5 text-slate-500 hover:text-navy-900 hover:bg-slate-100 rounded-md cursor-pointer"
                                aria-label="Edit jadwal helper"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteHelper(h)}
                                className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                                aria-label="Hapus jadwal helper"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
