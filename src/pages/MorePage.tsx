import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Globe,
  Moon,
  Sun,
  Shield,
  FileText,
  LogOut,
  Trash2,
  Edit3,
  Calendar,
  Users,
  Check,
  AlertTriangle,
  Loader2,
  X,
  Sparkles,
  Baby,
  BookOpen,
  PartyPopper,
  ShieldAlert,
  LayoutDashboard,
} from 'lucide-react';
import { dataService } from '../data/dataService';
import { LocaleType, PhaseType } from '../data/types';
import { useAuth } from '../hooks/useAuth';
import { useDarkMode } from '../hooks/useDarkMode';
import { useI18n } from '../i18n';
import { formatFriendlyDate } from '../lib/dateUtils';
import { validateNickname } from '../lib/nicknameUtils';
import { TERMS_OF_USE, PRIVACY_POLICY } from '../content/legalContent';
import { EbookReaderModal, EbookItem } from '../components/EbookReaderModal';
import { BabyBornModal } from '../components/BabyBornModal';

export const MorePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, turma, signOut, deleteAccount, refreshProfile } = useAuth();
  const { locale, setLocale, t } = useI18n();
  const { isDark, toggle: toggleDark } = useDarkMode();

  // Modals state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showBabyBornModal, setShowBabyBornModal] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);

  // Delete account double-confirmation state
  // Step 0: none, Step 1: first warning modal, Step 2: typing 'EXCLUIR' final modal
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedEbook, setSelectedEbook] = useState<EbookItem | null>(null);

  const ebooks: EbookItem[] = [
    {
      id: 'ebook1',
      title: 'Gestação Semana a Semana',
      subtitle: 'Guia ilustrado de cada fase',
      pages: 36,
      pdfUrl: '/ebooks/ebook1.pdf',
      gradient: 'bg-gradient-to-br from-[#C93468] to-[#D9578A]',
      accent: '#C93468',
    },
    {
      id: 'ebook2',
      title: 'Os Primeiros 90 Dias',
      subtitle: 'Manual acolhedor do puerpério',
      pages: 32,
      pdfUrl: '/ebooks/ebook2.pdf',
      gradient: 'bg-gradient-to-br from-[#13806E] to-[#13806E]',
      accent: '#13806E',
    },
    {
      id: 'ebook3',
      title: 'Amamentação Sem Drama',
      subtitle: 'Dicas práticas de pega e conforto',
      pages: 28,
      pdfUrl: '/ebooks/ebook3.pdf',
      gradient: 'bg-gradient-to-br from-[#A2244F] to-[#522156]',
      accent: '#A2244F',
    },
  ];

  // Edit profile form state
  const [editNickname, setEditNickname] = useState(profile?.nickname || '');
  const [editPhase, setEditPhase] = useState<PhaseType>(profile?.phase || 'gestante');
  const [editDueDate, setEditDueDate] = useState(profile?.due_date || '');
  const [editBabyBirthDate, setEditBabyBirthDate] = useState(profile?.baby_birth_date || '');
  const [editBabyName, setEditBabyName] = useState(profile?.baby_name || '');
  const [editError, setEditError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Open edit modal
  const handleOpenEdit = () => {
    setEditNickname(profile?.nickname || '');
    setEditPhase(profile?.phase || 'gestante');
    setEditDueDate(profile?.due_date || '');
    setEditBabyBirthDate(profile?.baby_birth_date || '');
    setEditBabyName(profile?.baby_name || '');
    setEditError('');
    setShowEditModal(true);
  };

  // Save edited profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const valResult = validateNickname(editNickname);
    if (!valResult.isValid) {
      setEditError(t(valResult.errorKey || 'onboarding.nickname_invalid'));
      return;
    }

    setIsSavingProfile(true);
    setEditError('');

    try {
      // Check availability if changed
      if (editNickname.trim().toLowerCase() !== profile?.nickname.toLowerCase()) {
        const available = await dataService.checkNicknameAvailable(editNickname, user.id);
        if (!available) {
          setEditError(t('onboarding.nickname_taken'));
          setIsSavingProfile(false);
          return;
        }
      }

      // Check if dates require changing Turma
      const targetDate = editPhase === 'gestante' ? editDueDate : editBabyBirthDate;
      let newTurmaId = profile?.turma_id;
      if (targetDate) {
        const newTurma = await dataService.getOrCreateTurmaForDate(targetDate, locale);
        newTurmaId = newTurma.id;
      }

      await dataService.updateProfile(user.id, {
        nickname: editNickname.trim(),
        phase: editPhase,
        due_date: editPhase === 'gestante' ? editDueDate : null,
        baby_birth_date: editPhase === 'mae' ? editBabyBirthDate : null,
        baby_name: editPhase === 'mae' ? editBabyName.trim() : null,
        turma_id: newTurmaId,
      });

      await refreshProfile();
      setShowEditModal(false);
    } catch (err: any) {
      setEditError(err?.message || t('common.error'));
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Execute account deletion after step 2 confirmation
  const handleFinalDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteAccount();
      navigate('/');
    } catch (err) {
      console.error('Failed to delete account:', err);
      setIsDeleting(false);
    }
  };

  const isMother = profile?.phase === 'mae';
  const displayDate = isMother
    ? formatFriendlyDate(profile?.baby_birth_date || '', locale)
    : formatFriendlyDate(profile?.due_date || '', locale);

  return (
    <div className="p-4 space-y-5 animate-in fade-in duration-300">
      {/* Profile Card */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#C93468] to-[#A2244F] text-white flex items-center justify-center font-serif text-lg font-bold shadow-xs">
              {profile?.nickname ? profile.nickname.charAt(0).toUpperCase() : 'M'}
            </div>
            <div>
              <h2 className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5]">
                {profile?.nickname || 'Mamãe'}
              </h2>
              <span className="text-xs text-[#13806E] dark:text-[#7FD6C2] font-medium flex items-center gap-1">
                {isMother ? <Baby className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                {isMother ? 'Mãe com bebê no ninho' : 'Gestante em espera'}
              </span>
            </div>
          </div>

          <button
            onClick={handleOpenEdit}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FFEFF5] dark:bg-[#33223A] text-[#C93468] dark:text-[#FAD3E1] border border-[#FAD3E1] dark:border-[#452E4A] text-xs font-semibold hover:bg-[#FAD3E1]/60 transition cursor-pointer min-h-[38px]"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{t('more.edit_profile')}</span>
          </button>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#FAD3E1]/40 dark:border-[#3B2A3F] text-xs">
          <div className="flex items-center justify-between text-[#3A2440]/80 dark:text-[#DCC9DD]">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#C93468]" />
              <span>{isMother ? t('more.birth_date') : t('more.due_date')}</span>
            </span>
            <span className="font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
              {displayDate || 'Não definida'}
            </span>
          </div>

          {isMother && profile?.baby_name && (
            <div className="flex items-center justify-between text-[#3A2440]/80 dark:text-[#DCC9DD]">
              <span className="flex items-center gap-1.5">
                <Baby className="w-4 h-4 text-[#C93468]" />
                <span>{t('more.baby_name')}</span>
              </span>
              <span className="font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
                {profile.baby_name}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[#3A2440]/80 dark:text-[#DCC9DD]">
            <span className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#13806E]" />
              <span>{t('more.turma')}</span>
            </span>
            <span className="font-semibold text-[#C93468] dark:text-[#FAD3E1]">
              {turma?.label || 'Aguardando alocação'}
            </span>
          </div>

          {!isMother && (
            <div className="pt-2 border-t border-[#FAD3E1]/40 dark:border-[#3B2A3F]">
              <button
                onClick={() => setShowBabyBornModal(true)}
                className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-[#FFEFF5] to-[#FAD3E1]/60 dark:from-[#33223A] dark:to-[#251B29] border border-[#C93468]/30 text-[#C93468] dark:text-[#FAD3E1] text-xs font-bold flex items-center justify-center gap-2 hover:border-[#C93468] transition shadow-xs active:scale-98"
              >
                <PartyPopper className="w-4 h-4 text-[#C93468]" />
                <span>Meu bebê já nasceu! Clique aqui para atualizar</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Admin Panel Entry (visible only for admin or demo mode) */}
      {(profile?.is_admin || dataService.isDemoMode) && (
        <div className="p-5 rounded-3xl bg-gradient-to-br from-[#C93468]/10 via-[#FAD3E1]/40 to-[#13806E]/10 dark:from-[#362238] dark:via-[#291A2A] dark:to-[#222B1F] border-2 border-[#C93468]/40 dark:border-[#C93468]/60 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#C93468] text-white flex items-center justify-center shadow-xs shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif font-bold text-sm sm:text-base text-[#3A2440] dark:text-[#FCEFF5]">
                    Painel
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-[#C93468] text-white text-[10px] font-bold uppercase tracking-wider">
                    Admin
                  </span>
                </div>
                <p className="text-[11px] text-[#3A2440]/70 dark:text-[#DCC9DD]">
                  Moderação da comunidade, acolhimento de risco e suporte a mães
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={() => navigate('/admin')}
            className="w-full py-3 px-4 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Acessar Painel de Administração</span>
          </button>
        </div>
      )}

      {/* App Preferences */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-4">
        <h3 className="font-serif font-bold text-sm text-[#C93468] dark:text-[#FAD3E1] uppercase tracking-wider">
          {t('more.preferences_section')}
        </h3>

        {/* Language selector */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#C93468] dark:text-[#FAD3E1]" />
            <div>
              <p className="text-sm font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
                {t('more.language')}
              </p>
              <p className="text-[11px] text-[#3A2440]/60 dark:text-[#8E7A93]">
                {locale === 'pt' ? 'Português' : locale === 'es' ? 'Español' : 'English'}
              </p>
            </div>
          </div>

          <div className="flex gap-1 bg-[#FFF6F9] dark:bg-[#181220] p-1 rounded-2xl border border-[#FAD3E1] dark:border-[#3B2A3F]">
            {(['pt', 'es', 'en'] as LocaleType[]).map((loc) => (
              <button
                key={loc}
                onClick={() => setLocale(loc)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase transition cursor-pointer ${
                  locale === loc
                    ? 'bg-[#C93468] text-white shadow-xs'
                    : 'text-[#3A2440]/70 dark:text-[#DCC9DD] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {loc}
              </button>
            ))}
          </div>
        </div>

        {/* Dark mode toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-[#FAD3E1]/40 dark:border-[#3B2A3F]">
          <div className="flex items-center gap-2.5">
            {isDark ? (
              <Moon className="w-5 h-5 text-[#FAD3E1]" />
            ) : (
              <Sun className="w-5 h-5 text-[#C93468]" />
            )}
            <div>
              <p className="text-sm font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
                {t('more.dark_mode')}
              </p>
              <p className="text-[11px] text-[#3A2440]/60 dark:text-[#8E7A93]">
                {t('more.dark_mode_desc')}
              </p>
            </div>
          </div>

          <button
            onClick={toggleDark}
            aria-label={t('more.dark_mode')}
            className={`w-12 h-7 rounded-full p-1 transition-colors duration-200 cursor-pointer ${
              isDark ? 'bg-[#C93468]' : 'bg-[#FAD3E1]'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform duration-200 ${
                isDark ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Meus Guias & E-books Section */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#C93468] dark:text-[#FAD3E1]" />
            <h3 className="font-serif font-bold text-sm text-[#C93468] dark:text-[#FAD3E1] uppercase tracking-wider">
              Meus Guias & E-books
            </h3>
          </div>
          <span className="text-[10px] text-[#13806E] dark:text-[#7FD6C2] font-bold uppercase">
            Inclusos
          </span>
        </div>

        <div className="space-y-2">
          {ebooks.map((ebook) => (
            <div
              key={ebook.id}
              onClick={() => setSelectedEbook(ebook)}
              className="p-3 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-[#FAD3E1]/50 dark:border-[#3B2A3F] flex items-center justify-between hover:border-[#C93468]/40 transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className={`w-9 h-11 rounded-lg ${ebook.gradient} flex items-center justify-center text-white text-[9px] font-bold shadow-xs shrink-0`}>
                  PDF
                </div>
                <div>
                  <h4 className="font-bold text-xs text-[#3A2440] dark:text-[#FCEFF5]">
                    {ebook.title}
                  </h4>
                  <p className="text-[10px] text-[#3A2440]/65 dark:text-[#DCC9DD]">
                    {ebook.subtitle} • {ebook.pages} págs
                  </p>
                </div>
              </div>
              <span className="text-xs text-[#C93468] dark:text-[#FAD3E1] font-semibold underline underline-offset-2">
                Abrir
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Security & Legal */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
        <h3 className="font-serif font-bold text-sm text-[#C93468] dark:text-[#FAD3E1] uppercase tracking-wider mb-2">
          {t('more.security_section')}
        </h3>

        <button
          onClick={() => setLegalModalType('terms')}
          className="w-full flex items-center justify-between py-2 text-left cursor-pointer hover:opacity-80 transition"
        >
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-[#C93468]" />
            <span className="text-xs sm:text-sm font-medium text-[#3A2440] dark:text-[#FCEFF5]">
              {t('more.terms_of_use')}
            </span>
          </div>
          <span className="text-xs text-[#C93468] dark:text-[#FAD3E1] font-semibold">Visualizar</span>
        </button>

        <button
          onClick={() => setLegalModalType('privacy')}
          className="w-full flex items-center justify-between py-2 text-left cursor-pointer hover:opacity-80 transition border-t border-[#FAD3E1]/30 dark:border-[#3B2A3F]"
        >
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[#13806E]" />
            <span className="text-xs sm:text-sm font-medium text-[#3A2440] dark:text-[#FCEFF5]">
              {t('more.privacy_policy')}
            </span>
          </div>
          <span className="text-xs text-[#C93468] dark:text-[#FAD3E1] font-semibold">Visualizar</span>
        </button>
      </div>

      {/* Account Actions */}
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
        <button
          onClick={() => signOut().then(() => navigate('/'))}
          className="w-full py-3 px-4 rounded-2xl bg-[#FFEFF5] dark:bg-[#302136] text-[#C93468] dark:text-[#FAD3E1] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-[#FAD3E1]/60 transition active:scale-[0.98] cursor-pointer min-h-[46px]"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('more.sign_out')}</span>
        </button>

        <button
          onClick={() => setDeleteStep(1)}
          className="w-full py-3 px-4 rounded-2xl bg-[#C62841]/10 dark:bg-[#371A3A] text-[#C62841] dark:text-[#FF9EBE] font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-[#C62841]/20 transition active:scale-[0.98] cursor-pointer min-h-[46px]"
        >
          <Trash2 className="w-4 h-4" />
          <span>{t('more.delete_account')}</span>
        </button>
      </div>

      {/* EDIT PROFILE MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-lg text-[#C93468] dark:text-[#FAD3E1]">
                {t('more.edit_profile')}
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#3A2440]/70 dark:text-[#DCC9DD] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {editError && (
                <div className="p-3 rounded-xl bg-[#C62841]/10 border border-[#C62841]/30 text-[#C62841] text-xs">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1">
                  {t('more.anonymous_name')}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-sm text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1">
                  {t('more.current_phase')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEditPhase('gestante')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      editPhase === 'gestante'
                        ? 'bg-[#C93468] text-white border-[#C93468]'
                        : 'bg-white dark:bg-[#1D1521] border-[#FAD3E1] dark:border-[#3B2A3F] text-[#3A2440] dark:text-[#DCC9DD]'
                    }`}
                  >
                    Estou Grávida
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditPhase('mae')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      editPhase === 'mae'
                        ? 'bg-[#C93468] text-white border-[#C93468]'
                        : 'bg-white dark:bg-[#1D1521] border-[#FAD3E1] dark:border-[#3B2A3F] text-[#3A2440] dark:text-[#DCC9DD]'
                    }`}
                  >
                    Meu Bebê Já Nasceu
                  </button>
                </div>
              </div>

              {editPhase === 'gestante' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1">
                    {t('more.due_date')}
                  </label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-sm text-[#3A2440] dark:text-[#FCEFF5]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1">
                      {t('more.birth_date')}
                    </label>
                    <input
                      type="date"
                      value={editBabyBirthDate}
                      onChange={(e) => setEditBabyBirthDate(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-sm text-[#3A2440] dark:text-[#FCEFF5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-1">
                      {t('more.baby_name')}
                    </label>
                    <input
                      type="text"
                      value={editBabyName}
                      onChange={(e) => setEditBabyName(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-sm text-[#3A2440] dark:text-[#FCEFF5]"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#FAD3E1] dark:border-[#402B45] text-xs font-semibold text-[#3A2440] dark:text-[#DCC9DD] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="flex-1 py-2.5 rounded-xl bg-[#C93468] hover:bg-[#A2244F] text-white text-xs font-semibold cursor-pointer shadow-xs"
                >
                  {isSavingProfile ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LEGAL MODAL */}
      {legalModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[85vh] rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] flex flex-col overflow-hidden">
            <h3 className="text-lg font-serif font-bold text-[#C93468] dark:text-[#FAD3E1] mb-3">
              {legalModalType === 'terms' ? TERMS_OF_USE.title : PRIVACY_POLICY.title}
            </h3>
            <div className="overflow-y-auto space-y-4 pr-1 text-xs text-[#3A2440] dark:text-[#EBD8E6] flex-1">
              {(legalModalType === 'terms' ? TERMS_OF_USE.sections : PRIVACY_POLICY.sections).map((sec, idx) => (
                <div key={idx} className="p-3 bg-white dark:bg-[#1D1521] rounded-xl border border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
                  <h4 className="font-semibold text-[#C93468] dark:text-[#FAD3E1] mb-1">{sec.title}</h4>
                  <p className="leading-relaxed">{sec.content}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => setLegalModalType(null)}
              className="mt-4 w-full py-3 rounded-2xl bg-[#C93468] text-white text-xs font-semibold hover:bg-[#A2244F] transition cursor-pointer min-h-[44px]"
            >
              {t('common.close')}
            </button>
          </div>
        </div>
      )}

      {/* DOUBLE CONFIRMATION MODAL - STEP 1 */}
      {deleteStep === 1 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F]">
            <div className="w-12 h-12 rounded-2xl bg-[#C62841]/15 text-[#C62841] flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-serif font-bold text-center text-[#C62841] mb-2">
              {t('more.delete_confirm_title')} (1/2)
            </h3>
            <p className="text-xs text-[#3A2440]/80 dark:text-[#DCC9DD] text-center leading-relaxed mb-6">
              {t('more.delete_confirm_desc')}
            </p>

            <div className="space-y-2">
              <button
                onClick={() => setDeleteStep(2)}
                className="w-full py-3 rounded-2xl bg-[#C62841] hover:bg-[#A01E33] text-white text-xs font-semibold transition cursor-pointer min-h-[44px]"
              >
                Prosseguir para confirmação definitiva
              </button>
              <button
                onClick={() => setDeleteStep(0)}
                className="w-full py-3 rounded-2xl bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#3B2A3F] text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] hover:bg-black/5 cursor-pointer min-h-[44px]"
              >
                {t('more.delete_cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DOUBLE CONFIRMATION MODAL - STEP 2 */}
      {deleteStep === 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-sm rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-6 shadow-2xl border border-[#C62841]/30">
            <div className="w-12 h-12 rounded-2xl bg-[#C62841] text-white flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-serif font-bold text-center text-[#C62841] mb-2">
              Confirmação Final (2/2)
            </h3>
            <p className="text-xs text-[#3A2440]/80 dark:text-[#DCC9DD] text-center mb-4">
              Para confirmar a exclusão irreversível, digite a palavra <strong>EXCLUIR</strong> abaixo:
            </p>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value.toUpperCase())}
              placeholder="EXCLUIR"
              className="w-full px-4 py-3 bg-white dark:bg-[#1D1521] border border-[#C62841]/40 rounded-xl text-center text-sm font-bold tracking-widest text-[#C62841] mb-4 focus:outline-none focus:ring-2 focus:ring-[#C62841]"
            />

            <div className="space-y-2">
              <button
                disabled={deleteConfirmText !== 'EXCLUIR' || isDeleting}
                onClick={handleFinalDelete}
                className="w-full py-3 rounded-2xl bg-[#C62841] hover:bg-[#A01E33] text-white text-xs font-semibold transition cursor-pointer min-h-[44px] disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>{t('more.delete_confirm_btn')}</span>
                )}
              </button>
              <button
                disabled={isDeleting}
                onClick={() => {
                  setDeleteStep(0);
                  setDeleteConfirmText('');
                }}
                className="w-full py-3 rounded-2xl bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#3B2A3F] text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] hover:bg-black/5 cursor-pointer min-h-[44px]"
              >
                {t('more.delete_cancel')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EBOOK READER MODAL */}
      <EbookReaderModal
        ebook={selectedEbook}
        onClose={() => setSelectedEbook(null)}
      />

      {/* BABY BORN MODAL */}
      <BabyBornModal
        isOpen={showBabyBornModal}
        onClose={() => setShowBabyBornModal(false)}
        onSuccess={() => navigate('/jornada')}
      />
    </div>
  );
};
