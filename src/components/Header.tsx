import React from 'react';
import { Siren } from 'lucide-react';
import { AppLogo } from './AppLogo';
import { useI18n } from '../i18n';

interface HeaderProps {
  onOpenWarningSigns: () => void;
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ onOpenWarningSigns, title, subtitle }) => {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-30 bg-[#FFF6F9]/90 dark:bg-[#181220]/90 backdrop-blur-md border-b border-[#FAD3E1]/50 dark:border-[#3B2A3F] px-4 py-3 safe-top">
      <div className="flex items-center justify-between gap-3">
        {title ? (
          <div className="flex flex-col">
            <h1 className="font-serif font-bold text-lg text-[#C93468] dark:text-[#FAD3E1] leading-tight">
              {title}
            </h1>
            {subtitle && (
              <span className="text-xs text-[#3A2440]/70 dark:text-[#DCC9DD]">
                {subtitle}
              </span>
            )}
          </div>
        ) : (
          <AppLogo size="sm" />
        )}

        {/* Discreet fixed Warning Signs button */}
        <button
          onClick={onOpenWarningSigns}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#FFEFF5] dark:bg-[#33223A] text-[#C62841] dark:text-[#FF9EBE] border border-[#FAD3E1] dark:border-[#4B2F4E] text-xs font-semibold shadow-xs hover:bg-[#FAD3E1]/60 dark:hover:bg-[#452E4A] transition active:scale-95 cursor-pointer min-h-[38px]"
          title={t('warning_signs.btn_label')}
        >
          <Siren className="w-4 h-4 text-[#C62841] dark:text-[#FF9EBE] shrink-0" />
          <span className="text-[12px] whitespace-nowrap">{t('warning_signs.btn_label')}</span>
        </button>
      </div>
    </header>
  );
};
