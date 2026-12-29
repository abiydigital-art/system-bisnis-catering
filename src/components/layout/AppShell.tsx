import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import type { NavModuleId } from '../../types/catering';

interface AppShellProps {
  activeModule: NavModuleId;
  onSelectModule: (module: NavModuleId) => void;
  title: string;
  sectionLabel: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  userDisplayName: string;
  userEmail: string;
  businessName?: string;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeModule,
  onSelectModule,
  title,
  sectionLabel,
  primaryActionLabel,
  onPrimaryAction,
  userDisplayName,
  userEmail,
  businessName,
  onSignOut,
  children,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar
        activeModule={activeModule}
        onSelectModule={onSelectModule}
        userDisplayName={userDisplayName}
        userEmail={userEmail}
        businessName={businessName}
        onSignOut={onSignOut}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          title={title}
          sectionLabel={sectionLabel}
          onOpenMobileMenu={() => setMobileOpen(true)}
          primaryActionLabel={primaryActionLabel}
          onPrimaryAction={onPrimaryAction}
        />

        <main className="flex-1 px-4 py-6 lg:px-8 lg:py-7 max-w-[1380px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
