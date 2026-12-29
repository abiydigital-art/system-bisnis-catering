import { LogOut, UtensilsCrossed, X } from 'lucide-react';
import { NAV_ITEMS } from '../../app/navigation';
import type { NavModuleId } from '../../types/catering';

interface SidebarProps {
  activeModule: NavModuleId;
  onSelectModule: (module: NavModuleId) => void;
  userDisplayName: string;
  userEmail: string;
  businessName?: string;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeModule,
  onSelectModule,
  userDisplayName,
  userEmail,
  businessName,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const activeItems = NAV_ITEMS.filter((i) => i.group === 'active');
  const plannedItems = NAV_ITEMS.filter((i) => i.group === 'planned');

  const handleNavClick = (id: NavModuleId) => {
    onSelectModule(id);
    onCloseMobile();
  };

  const brandLabel = businessName && businessName.trim() ? businessName.trim() : 'Manajemen Catering';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-slate-200 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group min-w-0"
        >
          <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <span className="text-sm font-semibold text-white tracking-tight truncate">
            {brandLabel}
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg cursor-pointer"
          aria-label="Tutup menu navigasi"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Menu Utama">
        <div>
          <p className="px-3 mb-2 text-[11px] font-medium text-slate-400">
            Operasional Utama
          </p>
          <ul className="space-y-1">
            {activeItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-navy-700 text-white font-semibold'
                        : 'text-slate-300 font-medium hover:bg-navy-800 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-orange-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {plannedItems.length > 0 && (
          <div className="pt-4 border-t border-white/10">
            <p className="px-3 mb-2 text-[11px] font-medium text-slate-400">
              Modul Lanjutan
            </p>
            <ul className="space-y-1">
              {plannedItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeModule === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-navy-700 text-white font-medium'
                          : 'text-slate-400 font-normal hover:bg-navy-800 hover:text-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="w-4 h-4 shrink-0 opacity-80" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.stageNote && (
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {item.stageNote}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>

      {/* Owner footer */}
      <div className="p-4 border-t border-white/10 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {userDisplayName}
            </p>
            <p className="text-xs text-slate-400 truncate">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="p-2 text-slate-400 hover:text-white hover:bg-navy-800 rounded-lg transition-colors cursor-pointer shrink-0"
            title="Keluar dari akun"
            aria-label="Keluar dari akun"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed left sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 border-r border-navy-950">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex bg-navy-950/50"
          onClick={onCloseMobile}
        >
          <aside
            className="w-64 max-w-[82vw] h-full shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
