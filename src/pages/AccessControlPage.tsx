import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, RefreshCw, ShoppingBag, AlertCircle, LogOut, HeartHandshake } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { SALES_URL } from '../config/constants';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { dataService } from '../data/dataService';

export const AccessControlPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, isAccessExpired, refreshProfile, signOut, isDemoMode } = useAuth();
  const { t } = useI18n();
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inviteCode.trim().length < 6) return;
    setJoining(true);
    setFeedback('');
    try {
      await dataService.joinFamily(inviteCode);
      await refreshProfile();
      navigate('/');
    } catch (err: any) {
      setFeedback(err?.message || 'Código de convite não encontrado.');
    } finally {
      setJoining(false);
    }
  };

  const handleCheckAgain = async () => {
    setChecking(true);
    setFeedback('');
    try {
      // Lê o perfil atualizado direto do servidor (o estado local ainda é o antigo)
      const fresh = user ? await dataService.getProfile(user.id) : null;
      const now = new Date().getTime();
      const accessTime = fresh?.access_until ? new Date(fresh.access_until).getTime() : 0;
      await refreshProfile();
      if (fresh?.has_access ?? accessTime > now) {
        navigate('/');
      } else {
        setFeedback('Seu pagamento ainda está sendo processado. Aguarde mais alguns minutinhos ou entre em contato.');
      }
    } catch {
      setFeedback('Não foi possível verificar no momento. Tente novamente em instantes.');
    } finally {
      setChecking(false);
    }
  };

  const handleOpenSales = () => {
    window.location.href = SALES_URL;
  };

  const title = isAccessExpired ? t('access.title_expired') : t('access.title_pending');

  return (
    <div className="min-h-screen bg-[#F7E7F0] dark:bg-[#0E0A10] flex justify-center selection:bg-[#FAD3E1] selection:text-[#C93468]">
      <div className="w-full max-w-md min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex flex-col justify-between p-6 shadow-2xl border-x border-[#FAD3E1]/30 dark:border-[#2D2131] relative overflow-y-auto">
        {/* Top header */}
        <div className="flex items-center justify-between pt-2">
          <AppLogo size="sm" />
          <button
            onClick={() => signOut().then(() => navigate('/'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#FAD3E1] dark:border-[#3B2A3F] text-xs text-[#3A2440]/70 dark:text-[#8E7A93] hover:bg-black/5 dark:hover:bg-white/5 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>

        {/* Center illustration & copy */}
        <div className="my-auto py-8 text-center flex flex-col items-center">
          <div className="w-20 h-20 rounded-3xl bg-[#FFEFF5] dark:bg-[#291B2A] border border-[#FAD3E1] dark:border-[#452E4A] text-[#C93468] dark:text-[#FAD3E1] flex items-center justify-center mb-6 shadow-inner">
            <Clock className="w-10 h-10 animate-pulse text-[#C93468]" />
          </div>

          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-3">
            {title}
          </h1>

          <div className="p-4 mb-4 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] text-xs text-[#3A2440]/80 dark:text-[#DCC9DD] text-left space-y-2">
            <p className="font-medium text-[#3A2440] dark:text-[#FCEFF5]">
              E-mail conectado: <strong className="text-[#C93468] dark:text-[#FAD3E1]">{user?.email}</strong>
            </p>
            <p className="leading-relaxed">
              {t('access.desc')}
            </p>
          </div>

          {feedback && (
            <div className="mb-4 p-3 rounded-xl bg-[#FFEFF5] dark:bg-[#302136] border border-[#FAD3E1] text-[#C93468] dark:text-[#FAD3E1] text-xs flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {isDemoMode && (
            <p className="text-[11px] text-[#13806E] dark:text-[#7FD6C2] font-medium">
              💡 {t('access.demo_unlock_notice')}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pb-4">
          <button
            onClick={handleCheckAgain}
            disabled={checking}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-sm shadow-md transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[50px] disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? t('access.checking') : t('access.check_again_btn')}</span>
          </button>

          <button
            onClick={handleOpenSales}
            className="w-full py-3.5 px-4 rounded-2xl bg-white dark:bg-[#251B29] hover:bg-[#FFEFF5] dark:hover:bg-[#2E202F] text-[#C93468] dark:text-[#FAD3E1] border border-[#FAD3E1] dark:border-[#452E4A] font-medium text-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[50px]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{t('access.get_access_btn')}</span>
          </button>

          <form
            onSubmit={handleJoinFamily}
            className="p-3.5 rounded-2xl bg-[#E3F7F2] dark:bg-[#1F2620] border border-[#13806E]/20 text-left"
          >
            <p className="text-xs font-semibold text-[#3A2440] dark:text-[#FCEFF5] mb-2">
              Recebeu um código de convite da família?
            </p>
            <div className="flex gap-2">
              <input
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="Ex.: A1B2C3"
                aria-label="Código de convite"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-white dark:bg-[#251B29] border border-[#13806E]/30 text-sm tracking-widest uppercase text-[#3A2440] dark:text-[#FCEFF5] outline-none focus:border-[#13806E]"
              />
              <button
                type="submit"
                disabled={joining || inviteCode.trim().length < 6}
                className="px-4 rounded-xl bg-[#13806E] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
              >
                {joining ? '...' : 'Entrar'}
              </button>
            </div>
          </form>

          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-[#3A2440]/60 dark:text-[#8E7A93]">
            <HeartHandshake className="w-3.5 h-3.5 text-[#13806E]" />
            <span>{t('access.support_contact')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
