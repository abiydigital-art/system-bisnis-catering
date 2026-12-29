import { useState } from 'react';
import { Database, ShieldCheck, UtensilsCrossed } from 'lucide-react';

interface LoginScreenProps {
  onSignIn: () => Promise<void>;
  loading: boolean;
  error: string | null;
}

const LOGIN_HERO_IMAGE = '/src/assets/images/login_catering_spread_1798550185133.jpg';

export function LoginScreen({ onSignIn, loading, error }: LoginScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 lg:p-8">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-sm">
        {/* Left Auth Panel */}
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-10">
              <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <span className="text-base font-semibold text-navy-900 tracking-tight">
                Manajemen Catering
              </span>
            </div>

            <h1 className="text-2xl lg:text-3xl font-semibold text-navy-900 tracking-tight leading-snug mb-4 [text-wrap:balance]">
              Kelola pesanan dan pelanggan catering dalam satu tempat.
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed mb-8 max-w-md">
              Dirancang khusus untuk pemilik usaha kecil: catat pesanan nasi box, snack box, prasmanan, hingga catering harian lengkap dengan jadwal kirim, DP, pelunasan, dan database permanen.
            </p>

            {error && (
              <div className="mb-5 px-4 py-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => void onSignIn()}
              disabled={loading}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-navy-900 hover:bg-navy-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5.04c1.66 0 3.15.57 4.33 1.7l3.24-3.24C17.61 1.68 15.05.6 12 .6 7.42.6 3.48 3.24 1.56 7.08l3.77 2.93C6.22 7.21 8.87 5.04 12 5.04z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.72 2.89c2.17-2 3.7-4.95 3.7-8.71z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.33 14.01A6.97 6.97 0 0 1 4.96 12c0-.7.13-1.38.37-2.01L1.56 7.08A11.4 11.4 0 0 0 .6 12c0 1.84.44 3.58 1.22 5.12l3.51-3.11z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.4c3.05 0 5.61-1.01 7.48-2.74l-3.72-2.89c-1.01.68-2.3 1.09-3.76 1.09-3.13 0-5.78-2.17-6.67-4.97l-3.51 3.11C3.74 20.84 7.56 23.4 12 23.4z"
                />
              </svg>
              <span>{loading ? 'Menghubungkan...' : 'Masuk dengan Akun Google'}</span>
            </button>
          </div>

          <div className="pt-8 mt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <Database className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>Data pesanan &amp; pelanggan tersimpan permanen di database.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-navy-700 shrink-0 mt-0.5" />
              <span>Akses pribadi khusus pemilik usaha melalui login Google.</span>
            </div>
          </div>
        </div>

        {/* Right Visual Panel */}
        <div className="lg:col-span-6 relative min-h-[280px] lg:min-h-[500px] bg-navy-900 overflow-hidden">
          {!imgFailed ? (
            <img
              src={LOGIN_HERO_IMAGE}
              alt="Sajian nasi box dan snack box catering Indonesia"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-navy-900 text-slate-200">
              <UtensilsCrossed className="w-12 h-12 text-orange-400 mb-4" />
              <p className="text-sm text-center max-w-xs text-slate-300">
                Nasi Box, Snack Box, Prasmanan, dan Catering Harian
              </p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/85 via-navy-950/25 to-transparent flex items-end p-8">
            <div className="text-white">
              <p className="text-xs text-slate-200 mb-1">
                Nasi Box · Snack Box · Prasmanan · Catering Harian
              </p>
              <p className="text-base font-medium leading-snug max-w-sm">
                Catatan rapi untuk 1–5 pesanan harian hingga lonjakan acara besar.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
