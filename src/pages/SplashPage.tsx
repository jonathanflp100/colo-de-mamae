import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, HeartHandshake, ShieldCheck, ArrowRight } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { APP_NAME, APP_TAGLINE } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';

export const SplashPage: React.FC = () => {
  const navigate = useNavigate();
  const { isDemoMode } = useAuth();
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-[#F7E7F0] dark:bg-[#0E0A10] flex justify-center selection:bg-[#FAD3E1] selection:text-[#C93468]">
      <div className="w-full max-w-md min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex flex-col justify-between p-6 relative overflow-hidden shadow-2xl border-x border-[#FAD3E1]/30 dark:border-[#2D2131]">
        {/* Decorative soft organic background circles */}
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#FAD3E1]/40 dark:bg-[#33223A]/30 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#E3F7F2]/70 dark:bg-[#10302A]/30 blur-3xl pointer-events-none" />

        {/* Demo Mode Notice Badge */}
        {isDemoMode && (
          <div className="relative z-10 self-center px-3 py-1 rounded-full bg-[#E3F7F2] dark:bg-[#10302A] border border-[#13806E]/20 text-[#116B5C] dark:text-[#B9EBDD] text-[11px] font-medium flex items-center gap-1.5 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-[#13806E] animate-pulse" />
            <span>{t('app.demo_mode')}</span>
          </div>
        )}

        {/* Center Hero */}
        <div className="relative z-10 my-auto flex flex-col items-center text-center px-2 py-8">
          <div className="mb-6 scale-110">
            <AppLogo size="lg" showText={false} />
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#C93468] dark:text-[#FAD3E1] tracking-tight mb-3">
            {APP_NAME}
          </h1>

          <p className="text-base sm:text-lg text-[#3A2440]/85 dark:text-[#EBD8E6] max-w-xs font-normal leading-relaxed mb-8">
            {APP_TAGLINE}
          </p>

          {/* Core Values Pills */}
          <div className="flex flex-wrap justify-center gap-2 mb-4">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-xs font-medium text-[#3A2440] dark:text-[#FAD3E1] shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#13806E]" />
              <span>100% Anônimo</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-xs font-medium text-[#3A2440] dark:text-[#FAD3E1] shadow-xs">
              <HeartHandshake className="w-3.5 h-3.5 text-[#C93468]" />
              <span>Sem Julgamentos</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-xs font-medium text-[#3A2440] dark:text-[#FAD3E1] shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#C93468]" />
              <span>Mães do Mesmo Mês</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="relative z-10 flex flex-col gap-3 pb-4">
          <button
            onClick={() => navigate('/login')}
            className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-md shadow-[#C93468]/20 transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
          >
            <span>{t('auth.sign_in')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => navigate('/register')}
            className="w-full py-4 px-6 rounded-2xl bg-white dark:bg-[#251B29] hover:bg-[#FFEFF5] dark:hover:bg-[#2C212D] text-[#C93468] dark:text-[#FAD3E1] border border-[#FAD3E1] dark:border-[#48324A] font-medium text-base shadow-xs transition active:scale-[0.98] cursor-pointer min-h-[52px]"
          >
            {t('auth.sign_up')}
          </button>

          <p className="text-center text-[12px] text-[#3A2440]/60 dark:text-[#8E7A93] pt-2">
            Um refúgio para gestantes e mães puérperas
          </p>
        </div>
      </div>
    </div>
  );
};
