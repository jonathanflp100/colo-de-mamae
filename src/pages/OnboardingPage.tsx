import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Baby,
  Sparkles,
  Calendar,
  UserCheck,
  Check,
  ArrowRight,
  ArrowLeft,
  Wand2,
  AlertCircle,
  Loader2,
  Users,
  Heart,
  FileText,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { AppLogo } from '../components/AppLogo';
import { dataService } from '../data/dataService';
import { PhaseType, Turma } from '../data/types';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import {
  calculateDueDateFromLMP,
  formatFriendlyDate,
  getTurmaDetailsFromDate,
  validateDueDate,
  validateBabyBirthDate,
} from '../lib/dateUtils';
import { generateSuggestedNickname, validateNickname } from '../lib/nicknameUtils';
import { TERMS_OF_USE, PRIVACY_POLICY } from '../content/legalContent';

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, isDemoMode } = useAuth();
  const { t, locale } = useI18n();

  // Wizard Steps: 1 -> 2 -> 3 -> 4 -> 5 (Celebration)
  const [step, setStep] = useState<number>(1);

  // Form State
  const [phase, setPhase] = useState<PhaseType>('gestante');

  // Step 2 (Dates)
  const [dueDate, setDueDate] = useState<string>('');
  const [useLMP, setUseLMP] = useState<boolean>(false);
  const [lmpDate, setLmpDate] = useState<string>('');
  const [babyBirthDate, setBabyBirthDate] = useState<string>('');
  const [babyName, setBabyName] = useState<string>('');
  const [dateError, setDateError] = useState<string>('');

  // Step 3 (Nickname)
  const [nickname, setNickname] = useState<string>('');
  const [nicknameError, setNicknameError] = useState<string>('');
  const [isCheckingNickname, setIsCheckingNickname] = useState<boolean>(false);

  // Step 4 (Terms checkboxes)
  const [adultChecked, setAdultChecked] = useState<boolean>(false);
  const [termsChecked, setTermsChecked] = useState<boolean>(false);
  const [healthChecked, setHealthChecked] = useState<boolean>(false);

  // Modals for Terms & Privacy
  const [activeLegalModal, setActiveLegalModal] = useState<'terms' | 'privacy' | null>(null);

  // Step 5 (Final Turma info)
  const [assignedTurma, setAssignedTurma] = useState<Turma | null>(null);
  const [mothersCount, setMothersCount] = useState<number>(0);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Handle LMP auto calculation of DPP
  const handleLmpChange = (val: string) => {
    setLmpDate(val);
    const calculated = calculateDueDateFromLMP(val);
    if (calculated) {
      setDueDate(calculated);
    }
  };

  // Step 2 Proceed with friendly validation
  const handleProceedFromDates = () => {
    setDateError('');
    if (phase === 'gestante') {
      if (!dueDate) {
        setDateError('Por favor, informe a data provável do parto.');
        return;
      }
      const val = validateDueDate(dueDate);
      if (!val.isValid) {
        setDateError(val.error || 'Data provável do parto fora do período permitido.');
        return;
      }
    } else {
      if (!babyBirthDate) {
        setDateError('Por favor, informe a data de nascimento do bebê.');
        return;
      }
      const val = validateBabyBirthDate(babyBirthDate);
      if (!val.isValid) {
        setDateError(val.error || 'Data de nascimento fora do período permitido.');
        return;
      }
    }
    setStep(3);
  };

  // Suggest nickname button
  const handleSuggestNickname = () => {
    const suggested = generateSuggestedNickname();
    setNickname(suggested);
    setNicknameError('');
  };

  // Step 3 Next validation
  const validateAndProceedFromNickname = async () => {
    const valResult = validateNickname(nickname);
    if (!valResult.isValid) {
      setNicknameError(t(valResult.errorKey || 'onboarding.nickname_invalid'));
      return;
    }

    setIsCheckingNickname(true);
    setNicknameError('');
    try {
      const isAvailable = await dataService.checkNicknameAvailable(nickname, user?.id);
      if (!isAvailable) {
        setNicknameError(t('onboarding.nickname_taken'));
        setIsCheckingNickname(false);
        return;
      }
      setIsCheckingNickname(false);
      setStep(4);
    } catch {
      setNicknameError('Erro ao verificar apelido. Tente novamente.');
      setIsCheckingNickname(false);
    }
  };

  // Submit and create profile + find/create turma
  const handleCompleteOnboarding = async () => {
    if (!adultChecked || !termsChecked || !healthChecked) {
      return;
    }

    if (!user) {
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      const targetDate = phase === 'gestante' ? (dueDate || new Date().toISOString().split('T')[0]) : (babyBirthDate || new Date().toISOString().split('T')[0]);
      const turma = await dataService.getOrCreateTurmaForDate(targetDate, locale);
      const count = await dataService.getTurmaMemberCount(turma.id);

      const nowIso = new Date().toISOString();
      const updatedProfile = await dataService.createProfile({
        id: user.id,
        email: user.email,
        nickname: nickname.trim(),
        phase,
        due_date: phase === 'gestante' ? dueDate : null,
        last_period_date: phase === 'gestante' && useLMP ? lmpDate : null,
        baby_birth_date: phase === 'mae' ? babyBirthDate : null,
        baby_name: phase === 'mae' ? babyName.trim() : null,
        turma_id: turma.id,
        locale,
        is_admin: false,
        is_adult_confirmed: true,
        accepted_terms_at: nowIso,
        health_consent_at: nowIso,
        created_at: profile?.created_at || nowIso,
      });

      setAssignedTurma(turma);
      setMothersCount(count);
      await refreshProfile();
      setStep(5);
    } catch (err: any) {
      console.error('Failed to complete onboarding:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const progressPercent = Math.min((step / 4) * 100, 100);

  return (
    <div className="min-h-screen bg-[#F7E7F0] dark:bg-[#0E0A10] flex justify-center selection:bg-[#FAD3E1] selection:text-[#C93468]">
      <div className="w-full max-w-md min-h-screen bg-[#FFF6F9] dark:bg-[#181220] flex flex-col justify-between p-6 shadow-2xl border-x border-[#FAD3E1]/30 dark:border-[#2D2131] relative overflow-y-auto">
        {/* Top Header & Progress Bar */}
        {step < 5 && (
          <div className="pt-2 mb-6">
            <div className="flex items-center justify-between mb-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] flex items-center justify-center text-[#C93468] dark:text-[#FAD3E1] hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer shadow-xs"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <div className="w-9 h-9" />
              )}
              <AppLogo size="sm" showText={false} />
              <span className="text-xs font-semibold text-[#C93468] dark:text-[#FAD3E1]">
                {t('onboarding.step_progress', { current: step, total: 4 })}
              </span>
            </div>

            {/* Progress Track */}
            <div className="w-full h-1.5 bg-[#FAD3E1]/40 dark:bg-[#35233A] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C93468] dark:bg-[#FAD3E1] transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* STEP 1: Phase selection */}
        {step === 1 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="my-auto py-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-2 leading-tight">
                {t('onboarding.step1_title')}
              </h2>
              <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD] mb-6">
                {t('onboarding.step1_desc')}
              </p>

              <div className="space-y-4">
                {/* Option Pregnant */}
                <button
                  type="button"
                  onClick={() => setPhase('gestante')}
                  className={`w-full p-5 rounded-3xl border-2 text-left transition-all duration-200 cursor-pointer shadow-xs flex items-center gap-4 ${
                    phase === 'gestante'
                      ? 'border-[#C93468] bg-white dark:bg-[#251C26] ring-2 ring-[#C93468]/20'
                      : 'border-[#FAD3E1]/70 dark:border-[#3B2A3F] bg-white/60 dark:bg-[#1D1521] hover:border-[#C93468]/50'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      phase === 'gestante'
                        ? 'bg-[#C93468] text-white shadow-sm'
                        : 'bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] dark:text-[#FAD3E1]'
                    }`}
                  >
                    <Sparkles className="w-7 h-7" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-serif font-bold text-base text-[#3A2440] dark:text-[#FCEFF5]">
                        {t('onboarding.option_pregnant')}
                      </h3>
                      {phase === 'gestante' && (
                        <div className="w-6 h-6 rounded-full bg-[#C93468] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#3A2440]/70 dark:text-[#C4B1C6] leading-relaxed">
                      {t('onboarding.option_pregnant_sub')}
                    </p>
                  </div>
                </button>

                {/* Option Mother */}
                <button
                  type="button"
                  onClick={() => setPhase('mae')}
                  className={`w-full p-5 rounded-3xl border-2 text-left transition-all duration-200 cursor-pointer shadow-xs flex items-center gap-4 ${
                    phase === 'mae'
                      ? 'border-[#C93468] bg-white dark:bg-[#251C26] ring-2 ring-[#C93468]/20'
                      : 'border-[#FAD3E1]/70 dark:border-[#3B2A3F] bg-white/60 dark:bg-[#1D1521] hover:border-[#C93468]/50'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      phase === 'mae'
                        ? 'bg-[#C93468] text-white shadow-sm'
                        : 'bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] dark:text-[#FAD3E1]'
                    }`}
                  >
                    <Baby className="w-7 h-7" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-serif font-bold text-base text-[#3A2440] dark:text-[#FCEFF5]">
                        {t('onboarding.option_mother')}
                      </h3>
                      {phase === 'mae' && (
                        <div className="w-6 h-6 rounded-full bg-[#C93468] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-[#3A2440]/70 dark:text-[#C4B1C6] leading-relaxed">
                      {t('onboarding.option_mother_sub')}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
              >
                <span>{t('onboarding.next_btn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Dates (DPP or Birth date) */}
        {step === 2 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="my-auto py-4">
              {phase === 'gestante' ? (
                <>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-2 leading-tight">
                    {t('onboarding.step2_due_title')}
                  </h2>
                  <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD] mb-6">
                    {t('onboarding.step2_due_desc')}
                  </p>

                  <div className="space-y-4">
                    {!useLMP ? (
                      <div>
                        <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
                          Data provável do parto (DPP)
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#C93468]">
                            <Calendar className="w-5 h-5" />
                          </div>
                          <input
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-base text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[50px]"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] space-y-3">
                        <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6]">
                          {t('onboarding.step2_dum_label')}
                        </label>
                        <input
                          type="date"
                          value={lmpDate}
                          onChange={(e) => handleLmpChange(e.target.value)}
                          className="w-full px-4 py-3 bg-[#FFF6F9] dark:bg-[#181220] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-base text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[48px]"
                        />
                        {dueDate && (
                          <div className="p-2.5 rounded-xl bg-[#E3F7F2] dark:bg-[#0F2C27] text-[#116B5C] dark:text-[#B9EBDD] text-xs font-medium flex items-center gap-1.5">
                            <Check className="w-4 h-4 text-[#13806E]" />
                            <span>
                              {t('onboarding.step2_calculated_dpp', {
                                date: formatFriendlyDate(dueDate, locale),
                              })}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Toggle between DPP and LMP */}
                    <button
                      type="button"
                      onClick={() => setUseLMP(!useLMP)}
                      className="text-xs text-[#C93468] dark:text-[#FAD3E1] font-semibold underline underline-offset-2 hover:opacity-80 transition cursor-pointer"
                    >
                      {useLMP
                        ? 'Já sei a DPP, quero informar a data prevista direto'
                        : t('onboarding.step2_dum_toggle')}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-2 leading-tight">
                    {t('onboarding.step2_baby_title')}
                  </h2>
                  <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD] mb-6">
                    Para conectarmos você à turma que compartilha este mesmo mês.
                  </p>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
                        {t('onboarding.step2_baby_date_label')}
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#C93468]">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <input
                          type="date"
                          value={babyBirthDate}
                          onChange={(e) => setBabyBirthDate(e.target.value)}
                          className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-base text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[50px]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1.5">
                        {t('onboarding.step2_baby_name_label')}
                      </label>
                      <input
                        type="text"
                        value={babyName}
                        onChange={(e) => setBabyName(e.target.value)}
                        placeholder={t('onboarding.step2_baby_name_placeholder')}
                        className="w-full px-4 py-3.5 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[50px]"
                      />
                    </div>
                  </div>
                </>
              )}

              {dateError && (
                <div className="mt-4 p-3 rounded-2xl bg-[#C62841]/10 border border-[#C62841]/30 text-[#C62841] text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{dateError}</span>
                </div>
              )}
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={handleProceedFromDates}
                className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
              >
                <span>{t('onboarding.next_btn')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Anonymous Nickname */}
        {step === 3 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="my-auto py-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-2 leading-tight">
                {t('onboarding.step3_nickname_title')}
              </h2>
              <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD] mb-6">
                {t('onboarding.step3_nickname_desc')}
              </p>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6]">
                  {t('onboarding.nickname_label')}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#C93468]">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    maxLength={20}
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      setNicknameError('');
                    }}
                    placeholder={t('onboarding.nickname_placeholder')}
                    className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#402B45] rounded-2xl text-base text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40 min-h-[50px]"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleSuggestNickname}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FFEFF5] dark:bg-[#2B1D2C] text-[#C93468] dark:text-[#FAD3E1] border border-[#FAD3E1] dark:border-[#452E4A] text-xs font-semibold hover:bg-[#FAD3E1]/60 transition cursor-pointer min-h-[40px]"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>{t('onboarding.suggest_btn')}</span>
                  </button>

                  <span className="text-[11px] text-[#3A2440]/50 dark:text-[#8E7A93]">
                    {nickname.length}/20
                  </span>
                </div>

                <p className="text-[11px] text-[#3A2440]/65 dark:text-[#8E7A93] leading-relaxed">
                  💡 {t('onboarding.nickname_rules')}
                </p>

                {nicknameError && (
                  <div className="p-3 rounded-xl bg-[#C62841]/10 border border-[#C62841]/30 text-[#C62841] text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{nicknameError}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4">
              <button
                type="button"
                disabled={isCheckingNickname || !nickname.trim()}
                onClick={validateAndProceedFromNickname}
                className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50"
              >
                {isCheckingNickname ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>{t('onboarding.next_btn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Terms & Health Consent */}
        {step === 4 && (
          <div className="flex-1 flex flex-col justify-between">
            <div className="my-auto py-4">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-2 leading-tight">
                {t('onboarding.step4_terms_title')}
              </h2>
              <p className="text-sm text-[#3A2440]/75 dark:text-[#DCC9DD] mb-6">
                {t('onboarding.step4_terms_desc')}
              </p>

              <div className="space-y-4">
                {/* Box 1: 18+ */}
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] cursor-pointer hover:border-[#C93468]/40 transition">
                  <input
                    type="checkbox"
                    checked={adultChecked}
                    onChange={(e) => setAdultChecked(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded-md accent-[#C93468] cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-medium text-[#3A2440] dark:text-[#FCEFF5] leading-relaxed">
                    {t('onboarding.term_adult')}
                  </span>
                </label>

                {/* Box 2: Terms of Use & Privacy */}
                <div className="p-4 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F]">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={termsChecked}
                      onChange={(e) => setTermsChecked(e.target.checked)}
                      className="mt-0.5 w-5 h-5 rounded-md accent-[#C93468] cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm font-medium text-[#3A2440] dark:text-[#FCEFF5] leading-relaxed">
                      {t('onboarding.term_rules')}
                    </span>
                  </label>
                  <div className="flex items-center gap-3 mt-2 pl-8 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveLegalModal('terms')}
                      className="text-[#C93468] dark:text-[#FAD3E1] font-semibold underline underline-offset-2 flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>{t('onboarding.view_terms')}</span>
                    </button>
                    <span className="text-[#3A2440]/30 dark:text-[#8E7A93]">•</span>
                    <button
                      type="button"
                      onClick={() => setActiveLegalModal('privacy')}
                      className="text-[#C93468] dark:text-[#FAD3E1] font-semibold underline underline-offset-2 flex items-center gap-1 cursor-pointer"
                    >
                      <Shield className="w-3 h-3" />
                      <span>{t('onboarding.view_privacy')}</span>
                    </button>
                  </div>
                </div>

                {/* Box 3: Health Data Consent (LGPD) */}
                <label className="flex items-start gap-3 p-4 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] cursor-pointer hover:border-[#C93468]/40 transition">
                  <input
                    type="checkbox"
                    checked={healthChecked}
                    onChange={(e) => setHealthChecked(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded-md accent-[#C93468] cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-medium text-[#3A2440] dark:text-[#FCEFF5] leading-relaxed">
                    {t('onboarding.term_health')}
                  </span>
                </label>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="button"
                disabled={submitting || !adultChecked || !termsChecked || !healthChecked}
                onClick={handleCompleteOnboarding}
                className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <span>{t('onboarding.finish_btn')}</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 5: Final Animated Celebration Screen */}
        {step === 5 && assignedTurma && (
          <div className="flex-1 flex flex-col justify-between py-6 animate-in fade-in duration-500">
            {/* Soft celebratory floating graphics */}
            <div className="my-auto flex flex-col items-center text-center">
              <div className="relative mb-6">
                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#C93468] to-[#FAD3E1] flex items-center justify-center text-white shadow-xl animate-bounce">
                  <Heart className="w-12 h-12 fill-white/90 text-white" />
                </div>
                {/* Floating sparkles */}
                <Sparkles className="w-6 h-6 text-[#C93468] dark:text-[#FAD3E1] absolute -top-1 -right-2 animate-pulse" />
                <Sparkles className="w-5 h-5 text-[#13806E] absolute -bottom-1 -left-2 animate-pulse" />
              </div>

              <h2 className="font-serif text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1] mb-3">
                {t('onboarding.step5_welcome')}
              </h2>

              {/* Turma badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#FFEFF5] dark:bg-[#2D1E2E] border border-[#FAD3E1] dark:border-[#452E4A] text-base font-serif font-bold text-[#C93468] dark:text-[#FAD3E1] shadow-sm mb-4">
                <Users className="w-5 h-5 text-[#C93468] dark:text-[#FAD3E1]" />
                <span>{assignedTurma.label}</span>
              </div>

              {/* Mothers count notice */}
              <div className="p-4 mb-6 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] max-w-xs shadow-xs">
                <p className="text-sm font-semibold text-[#3A2440] dark:text-[#FCEFF5] mb-1">
                  {t('onboarding.step5_mothers_count', { count: mothersCount })}
                </p>
                <p className="text-xs text-[#3A2440]/70 dark:text-[#C4B1C6] leading-relaxed">
                  {t('onboarding.step5_ready_text')}
                </p>
              </div>

              <div className="text-xs text-[#13806E] dark:text-[#7FD6C2] font-medium">
                Seu apelido anônimo: <strong>{nickname}</strong>
              </div>
            </div>

            <div className="pt-4">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full py-4 px-6 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-medium text-base shadow-md shadow-[#C93468]/20 transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 min-h-[52px]"
              >
                <span>{t('onboarding.step5_enter_app')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Legal Modal (Terms or Privacy) */}
        {activeLegalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="w-full max-w-md max-h-[85vh] rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] flex flex-col overflow-hidden">
              <h3 className="text-lg font-serif font-bold text-[#C93468] dark:text-[#FAD3E1] mb-3">
                {activeLegalModal === 'terms' ? TERMS_OF_USE.title : PRIVACY_POLICY.title}
              </h3>
              <div className="overflow-y-auto space-y-4 pr-1 text-xs text-[#3A2440] dark:text-[#EBD8E6] flex-1">
                {(activeLegalModal === 'terms' ? TERMS_OF_USE.sections : PRIVACY_POLICY.sections).map((sec, idx) => (
                  <div key={idx} className="p-3 bg-white dark:bg-[#1D1521] rounded-xl border border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
                    <h4 className="font-semibold text-[#C93468] dark:text-[#FAD3E1] mb-1">{sec.title}</h4>
                    <p className="leading-relaxed">{sec.content}</p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="mt-4 w-full py-3 rounded-2xl bg-[#C93468] text-white text-xs font-semibold hover:bg-[#A2244F] transition cursor-pointer min-h-[44px]"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
