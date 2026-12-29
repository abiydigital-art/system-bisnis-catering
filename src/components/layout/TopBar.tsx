import { Menu, Plus } from 'lucide-react';
import { formatDateLongId, getTodayIsoLocal } from '../../utils/formatters';

interface TopBarProps {
  title: string;
  sectionLabel: string;
  onOpenMobileMenu: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
}

export function TopBar({
  title,
  sectionLabel,
  onOpenMobileMenu,
  primaryActionLabel,
  onPrimaryAction,
}: TopBarProps) {
  const todayLabel = formatDateLongId(getTodayIsoLocal());

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
          aria-label="Buka menu navigasi"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex items-center gap-2 text-sm">
          <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
            {sectionLabel}
          </span>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            /
          </span>
          <h1 className="font-semibold text-navy-900 truncate">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-5 shrink-0">
        <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap tabular-nums">
          {todayLabel}
        </span>

        {primaryActionLabel && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-orange-600 hover:bg-orange-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{primaryActionLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
}
