import React, { useState } from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { WarningSignsModal } from './WarningSignsModal';
import { PWAInstallBanner } from './PWAInstallBanner';
import { useAuth } from '../hooks/useAuth';
import { KindToastHost } from './KindToastHost';

interface LayoutProps {
  children: React.ReactNode;
  withNav?: boolean;
  withHeader?: boolean;
  title?: string;
  subtitle?: string;
  showPwaBanner?: boolean;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  withNav = true,
  withHeader = true,
  title,
  subtitle,
  showPwaBanner = true,
}) => {
  const { profile } = useAuth();
  const [warningSignsOpen, setWarningSignsOpen] = useState(false);

  const defaultTab = profile?.phase === 'mae' ? 'bebe' : 'gestante';

  return (
    <div className="min-h-screen bg-[#F7E7F0] dark:bg-[#0E0A10] flex justify-center selection:bg-[#FAD3E1] selection:text-[#C93468]">
      {/* Mobile-first frame */}
      <div className="w-full max-w-md min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex flex-col relative shadow-2xl border-x border-[#FAD3E1]/30 dark:border-[#2D2131]">
        {withHeader && (
          <Header
            title={title}
            subtitle={subtitle}
            onOpenWarningSigns={() => setWarningSignsOpen(true)}
          />
        )}

        {showPwaBanner && <PWAInstallBanner />}

        <main className={`flex-1 flex flex-col ${withNav ? 'pb-20' : ''}`}>
          {children}
        </main>

        {withNav && <BottomNav />}

        <KindToastHost />

        <WarningSignsModal
          isOpen={warningSignsOpen}
          onClose={() => setWarningSignsOpen(false)}
          defaultTab={defaultTab}
        />
      </div>
    </div>
  );
};
