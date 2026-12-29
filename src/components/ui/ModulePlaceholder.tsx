import { ArrowLeft, CalendarClock, Database, Layers } from 'lucide-react';
import type { FutureModuleDescriptor, NavModuleId } from '../../types/catering';

interface ModulePlaceholderProps {
  descriptor: FutureModuleDescriptor;
  onNavigate: (module: NavModuleId) => void;
}

export function ModulePlaceholder({ descriptor, onNavigate }: ModulePlaceholderProps) {
  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="bg-white border border-slate-200 rounded-xl p-8">
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
          <span>{descriptor.stage}</span>
          <span aria-hidden="true">·</span>
          <span>Arsitektur Modul Sudah Siap</span>
        </div>

        <h2 className="text-2xl font-semibold text-navy-900 tracking-tight mb-3">
          {descriptor.title}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed max-w-2xl mb-8">
          {descriptor.summary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-6 border-t border-b border-slate-200 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-navy-900 mb-3">
              <Layers className="w-4 h-4 text-orange-600" />
              <span>Rencana Fitur Utama</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-600">
              {descriptor.plannedEntities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-slate-400 select-none">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-navy-900 mb-3">
              <Database className="w-4 h-4 text-emerald-700" />
              <span>Integrasi Database Permanen</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-3">
              Modul ini akan langsung terhubung ke koleksi Firestore yang sudah berjalan tanpa mengubah struktur data tahap pertama:
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-700">
              {descriptor.linkedCollections.map((col, idx) => (
                <span key={col} className="inline-flex items-center gap-2">
                  <span>/{col}</span>
                  {idx < descriptor.linkedCollections.length - 1 && (
                    <span className="text-slate-300" aria-hidden="true">·</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer"
          >
            <CalendarClock className="w-4 h-4" />
            <span>Kembali ke Buku Pesanan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Dashboard Utama</span>
          </button>
        </div>
      </div>
    </div>
  );
}
