import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ArrowLeft, Loader2, Sparkles, Check } from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { dataService } from '../data/dataService';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';

const GOOGLE_LOGIN_ENABLED = import.meta.env.VITE_GOOGLE_LOGIN === 'true';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { refreshProfile, isDemoMode } = useAuth();
  const { t } = useI18n();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !confirmPassword) {
      setErrorMsg('Por favor, preencha todos os campos.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg(t('auth.password_min_length'));
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(t('auth.passwords_dont_match'));
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const { user, error } = await dataService.signUpWithEmail(email, password);
      if (error || !user) {
        setErrorMsg(error?.message || t('common.error'));
        setLoading(false);
        return;
      }

      await refreshProfile();
      // Directly head into onboarding
      navigate('/onboarding');
    } catch (err: any) {
      setErrorMsg(err?.message || t('common.error'));
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await dataService.signInWithGoogle();
      await refreshProfile();
      navigate('/onboarding');
    } catch (err: any) {
      setErrorMsg(err?.message || t('common.error'));
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7E7F0] dark:bg-[#0E0A10] flex justify-center selection:bg-[#FAD3E1] selection:text-[#C93468]">
      <div className="w-full max-w-md min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex flex-col p-6 shadow-2xl border-x border-[#FAD3E1]/30 dark:border-[#2D2131] relative overflow-y-auto">
        {/* Top bar with back button */}
        <div className="flex items-center justify-between mb-6 pt-2">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] flex items-center justify-center text-[#C93468] dark:text-[#FAD3E1] hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer shadow-xs"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <AppLogo size="sm" />
          <div className="w-10" />
        </div>

        {/* Title */}
        <div className="mb-6">
          <h2 className="font-serif text-2xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-1">
            {t('auth.sign_up')}
          </h2>
          <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD]">
            Crie sua conta para entrar na sua turma de acolhimento.
          </p>
        </div>

        {/* Purchase Email Warning Banner */}
        <div className="p-3.5 mb-6 rounded-2xl bg-[#FFEFF5] dark:bg-[#2C1F31] border border-[#FAD3E1] dark:border-[#452E4A] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-[#C93468] shrink-0 mt-0.5" />
          <p className="text-xs font-medium text-[#C93468] dark:text-[#FAD3E1] leading-relaxed">
            {t('auth.purchase_email_warning')}
          </p>
        </div>

        {/* Demo Mode Notice */}
        {isDemoMode && (
          <div className="mb-5 p-3 rounded-2xl bg-[#E3F7F2] dark:bg-[#0F2C27] border border-[#13806E]/20 text-xs text-[#116B5C] dark:text-[#B9EBDD] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#13806E] shrink-0" />
            <span>Modo Demonstração: Seu acesso será liberado por 365 dias automaticamente.</span>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-[#C62841]/10 border border-[#C62841]/30 text-[#C62841] text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
              {t('auth.email')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#3A2440]/40 dark:text-[#8E7A93]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.email_placeholder')}
                className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[48px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
              {t('auth.password')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#3A2440]/40 dark:text-[#8E7A93]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[48px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
              {t('auth.confirm_password')}
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#3A2440]/40 dark:text-[#8E7A93]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha criada"
                className="w-full pl-10 pr-4 py-3 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[48px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[50px] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span>{t('auth.sign_up')}</span>
            )}
          </button>
        </form>

        {GOOGLE_LOGIN_ENABLED && (
        <>
        {/* Divider */}
        <div className="relative my-6 flex items-center justify-center">
          <div className="border-t border-[#FAD3E1] dark:border-[#3B2A3F] w-full" />
          <span className="bg-[#FFF6F9] dark:bg-[#181220] px-3 text-xs text-[#3A2440]/50 dark:text-[#8E7A93] uppercase tracking-wider absolute">
            {t('auth.or')}
          </span>
        </div>

        {/* Google Signup Button */}
        <button
          type="button"
          onClick={handleGoogleSignup}
          disabled={loading}
          className="w-full py-3.5 px-4 rounded-2xl bg-white dark:bg-[#251B29] hover:bg-[#FFEFF5] dark:hover:bg-[#2E222F] text-[#3A2440] dark:text-[#FCEFF5] border border-[#FAD3E1] dark:border-[#402B45] font-medium text-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[48px]"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{t('auth.continue_with_google')}</span>
        </button>
        </>
        )}

        {/* Footer sign in link */}
        <div className="mt-auto pt-6 text-center text-xs text-[#3A2440]/75 dark:text-[#DCC9DD]">
          <span>{t('auth.already_have_account')} </span>
          <Link
            to="/login"
            className="font-semibold text-[#C93468] dark:text-[#FAD3E1] hover:underline cursor-pointer"
          >
            {t('auth.sign_in')}
          </Link>
        </div>
      </div>
    </div>
  );
};
