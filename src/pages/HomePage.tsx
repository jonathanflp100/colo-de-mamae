import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Baby,
  Share2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Clock,
  BookOpen,
  Calendar,
  Layers,
  ArrowRight,
  HeartHandshake,
  Sun,
  Moon,
  CloudSun,
  Utensils,
  MoonStar,
  Activity,
  Briefcase,
  Music,
} from 'lucide-react';
import { parseISO, isValid } from 'date-fns';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { parseDateParts } from '../lib/dateUtils';
import { StoryCardModal } from '../components/StoryCardModal';
import { EbookReaderModal, EbookItem } from '../components/EbookReaderModal';
import { QuickActionModal, QuickActionData } from '../components/QuickActionModal';
import { FruitEmblem, BabyPhotoEmblem, useBabyPhoto } from '../components/WeekEmblem';
import { fruitImageFor } from '../lib/weekImages';
import { DailyStories } from '../components/DailyStories';
import { MoodCheckin } from '../components/MoodCheckin';
import { RenewalCard } from '../components/RenewalCard';
import { TurmaPreview } from '../components/TurmaPreview';

// Content imports
import weeksDataPt from '../content/weeks.pt.json';
import babyWeeksDataPt from '../content/babyWeeks.pt.json';
import dailyCarePt from '../content/dailyCare.pt.json';

const FAVORITES_STORAGE = 'colodemae_favorite_affirmations';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { profile, turma } = useAuth();
  const { t, locale } = useI18n();

  const isMother = profile?.phase === 'mae';
  const babyPhoto = useBabyPhoto(profile?.id);

  const today = useMemo(() => new Date(), []);

  // 1. Calculate dynamic current week and days (timezone-safe via manual parse)
  const { calculatedWeek, daysRemaining, isOverdueAndPast40, babyAgeDays, babyAgeWeeks, babyAgeExtraDays } = useMemo(() => {
    if (!isMother) {
      if (profile?.due_date) {
        const parts = parseDateParts(profile.due_date);
        if (parts) {
          const now = new Date();
          const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
          const dueMid = new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0);
          const diffDays = Math.round((dueMid.getTime() - todayMid.getTime()) / (1000 * 60 * 60 * 24));
          const passedDays = 280 - diffDays;
          // Semanas completas (mesma conta do restante do app: 31 semanas e 0 dias = semana 31)
          const rawWeek = Math.floor(passedDays / 7);
          const isPast40 = rawWeek > 40 || diffDays <= 0;
          const week = Math.max(1, Math.min(40, rawWeek));
          return {
            calculatedWeek: week,
            daysRemaining: Math.max(0, diffDays),
            isOverdueAndPast40: isPast40,
            babyAgeDays: 0,
            babyAgeWeeks: 0,
            babyAgeExtraDays: 0,
          };
        }
      }
      return {
        calculatedWeek: 20, // default mid-pregnancy demo
        daysRemaining: 140,
        isOverdueAndPast40: false,
        babyAgeDays: 0,
        babyAgeWeeks: 0,
        babyAgeExtraDays: 0,
      };
    } else {
      if (profile?.baby_birth_date) {
        const parts = parseDateParts(profile.baby_birth_date);
        if (parts) {
          const now = new Date();
          const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
          const birthMid = new Date(parts.year, parts.month - 1, parts.day, 12, 0, 0);
          const diffDays = Math.max(0, Math.round((todayMid.getTime() - birthMid.getTime()) / (1000 * 60 * 60 * 24)));
          const weeks = Math.min(52, Math.floor(diffDays / 7));
          const extra = diffDays % 7;
          return {
            calculatedWeek: weeks,
            daysRemaining: 0,
            isOverdueAndPast40: false,
            babyAgeDays: diffDays,
            babyAgeWeeks: weeks,
            babyAgeExtraDays: extra,
          };
        }
      }
      return {
        calculatedWeek: 4, // default 1 month demo
        daysRemaining: 0,
        isOverdueAndPast40: false,
        babyAgeDays: 28,
        babyAgeWeeks: 4,
        babyAgeExtraDays: 0,
      };
    }
  }, [isMother, profile?.due_date, profile?.baby_birth_date]);

  // Selected week for browsing (< and > arrows)
  const [selectedWeek, setSelectedWeek] = useState<number>(calculatedWeek);

  // Expandable sections state
  const [isBabySectionOpen, setIsBabySectionOpen] = useState(true);
  const [isMotherSectionOpen, setIsMotherSectionOpen] = useState(true);

  // Modals state
  const [showStoryModal, setShowStoryModal] = useState(false);
  const [selectedEbook, setSelectedEbook] = useState<EbookItem | null>(null);
  const [selectedQuickAction, setSelectedQuickAction] = useState<QuickActionData | null>(null);

  // Favorites state for Daily Care
  const [favoriteMessages, setFavoriteMessages] = useState<string[]>(() => {
    const raw = localStorage.getItem(FAVORITES_STORAGE);
    return raw ? JSON.parse(raw) : [];
  });

  // Greeting by hour of day (bom dia / boa tarde / boa noite)
  const greeting = useMemo(() => {
    const hour = today.getHours();
    if (hour >= 5 && hour < 12) return 'Bom dia';
    if (hour >= 12 && hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }, [today]);

  // Greeting icon
  const GreetingIcon = useMemo(() => {
    const hour = today.getHours();
    if (hour >= 5 && hour < 12) return Sun;
    if (hour >= 12 && hour < 18) return CloudSun;
    return Moon;
  }, [today]);

  // Deterministic daily care message (same all day)
  const dailyAffirmation = useMemo(() => {
    const dayOfYear = Math.floor(
      (today.getTime() - new Date(today.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
    );
    const index = Math.abs(dayOfYear) % dailyCarePt.length;
    return dailyCarePt[index] || 'Você é forte, acolhedora e está fazendo um trabalho admirável.';
  }, [today]);

  const isFavorite = favoriteMessages.includes(dailyAffirmation);

  const toggleFavorite = () => {
    let updated: string[];
    if (isFavorite) {
      updated = favoriteMessages.filter((m) => m !== dailyAffirmation);
    } else {
      updated = [...favoriteMessages, dailyAffirmation];
    }
    setFavoriteMessages(updated);
    localStorage.setItem(FAVORITES_STORAGE, JSON.stringify(updated));
  };

  // Get active week data from JSON
  const currentWeekPregnancy = useMemo(() => {
    const found = weeksDataPt.find((w) => w.week === selectedWeek);
    const item = found || {
      week: selectedWeek,
      fruit: 'Fruta Nutritiva',
      emoji: '🌱',
      size: '12 cm',
      baby: 'Seu bebê segue desenvolvendo seus sentidos e crescendo em harmonia.',
      mother: 'Seu corpo se adapta suavemente a cada nova semana de gestação.',
      tip: 'Descanse e mantenha a hidratação em dia.',
    };
    const emoji = (!item.emoji || item.emoji === '✨') ? '🌱' : item.emoji;
    return {
      ...item,
      emoji,
    };
  }, [selectedWeek]);

  const currentWeekBaby = useMemo(() => {
    const found = babyWeeksDataPt.find((w) => w.week === selectedWeek);
    return (
      found || {
        week: selectedWeek,
        title: `Semana ${selectedWeek} de Vida`,
        development: 'O bebê interage com os olhares e descobre sons e sensações com serenidade.',
        tip: 'Aproveite os momentos de vigília calma para conversar de pertinho.',
      }
    );
  }, [selectedWeek]);

  // Circular progress ring calculation (0 to 40 weeks)
  const progressRatio = Math.min(Math.max(selectedWeek / 40, 0.05), 1);
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - progressRatio * ringCircumference;

  // Ebooks list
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
      gradient: 'bg-gradient-to-br from-[#13806E] to-[#18A38B]',
      accent: '#13806E',
    },
    {
      id: 'ebook3',
      title: 'Amamentação Sem Drama',
      subtitle: 'Dicas práticas de pega e conforto',
      pages: 28,
      pdfUrl: '/ebooks/ebook3.pdf',
      gradient: 'bg-gradient-to-br from-[#A2244F] to-[#7A1B40]',
      accent: '#A2244F',
    },
  ];

  return (
    <div className="p-4 space-y-5 animate-in fade-in duration-300">
      {/* 1. Header greeting & Turma chip */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-2xl bg-[#FFEFF5] dark:bg-[#2B1D2C] text-[#C93468] dark:text-[#FAD3E1] flex items-center justify-center shrink-0 shadow-xs">
            <GreetingIcon className="w-5 h-5 text-[#C93468]" />
          </div>
          <div className="truncate">
            <p className="text-xs text-[#3A2440]/70 dark:text-[#DCC9DD] font-medium leading-none mb-1">
              {greeting},
            </p>
            <h2 className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5] leading-none truncate">
              {profile?.nickname || 'Mamãe'}
            </h2>
          </div>
        </div>

        {/* Turma Chip */}
        <button
          onClick={() => navigate('/turma')}
          className="px-3 py-1.5 rounded-full bg-white dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] text-[11px] font-semibold text-[#C93468] dark:text-[#FAD3E1] shadow-xs flex items-center gap-1.5 shrink-0 hover:bg-[#FFEFF5] transition cursor-pointer"
        >
          <span className="w-2 h-2 rounded-full bg-[#13806E]" />
          <span className="truncate max-w-[130px]">{turma?.label || 'Turma Ativa'}</span>
        </button>
      </div>

      <RenewalCard profile={profile} />

      <DailyStories
        isMother={isMother}
        pregnancyWeek={isMother ? 1 : calculatedWeek}
        babyWeek={isMother ? calculatedWeek : 0}
        babyName={profile?.baby_name}
      />

      {/* Week Navigator Bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-[#251B29] rounded-2xl border border-[#FAD3E1]/60 dark:border-[#3B2A3F] shadow-xs text-xs">
        <button
          onClick={() => setSelectedWeek((prev) => Math.max(isMother ? 0 : 1, prev - 1))}
          disabled={selectedWeek <= (isMother ? 0 : 1)}
          className="w-8 h-8 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#C93468] dark:text-[#FAD3E1] disabled:opacity-30 cursor-pointer"
          aria-label="Semana anterior"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="text-center">
          <span className="font-serif font-bold text-sm text-[#C93468] dark:text-[#FAD3E1]">
            Semana {selectedWeek}
          </span>
          {selectedWeek !== calculatedWeek && (
            <button
              onClick={() => setSelectedWeek(calculatedWeek)}
              className="block mx-auto text-[10px] text-[#13806E] dark:text-[#7FD6C2] underline font-semibold mt-0.5 cursor-pointer"
            >
              Voltar para minha semana ({calculatedWeek})
            </button>
          )}
        </div>

        <button
          onClick={() => setSelectedWeek((prev) => Math.min(isMother ? 52 : 40, prev + 1))}
          disabled={selectedWeek >= (isMother ? 52 : 40)}
          className="w-8 h-8 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#C93468] dark:text-[#FAD3E1] disabled:opacity-30 cursor-pointer"
          aria-label="Próxima semana"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* 2. Main Hero Card */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-[#FAD3E1] via-[#FCE4EE] to-[#FFEFF5] dark:from-[#2B1F2C] dark:via-[#251A26] dark:to-[#1E1622] border border-[#FAD3E1] dark:border-[#3C293E] text-[#3A2440] dark:text-[#FCEFF5] shadow-sm relative overflow-hidden">
        {/* Soft decorative glow */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-white/40 dark:bg-white/5 rounded-full blur-2xl pointer-events-none" />

        {!isMother ? (
          // Pregnancy Main Card
          <div className="flex flex-col items-center text-center">
            {/* Chip Gestação em curso em sálvia clara #E3F7F2 com texto sálvia #13806E */}
            <span className="px-3 py-1 rounded-full bg-[#E3F7F2] dark:bg-[#0F2C27] text-[#13806E] dark:text-[#7FD6C2] font-semibold text-xs tracking-wider uppercase mb-3 shadow-2xs">
              Gestação em curso
            </span>

            {/* Circular fruit illustration with countdown progress ring: terracota sobre trilho rosé */}
            <div className="relative w-28 h-28 flex items-center justify-center my-2">
              <svg className="w-full h-full transform -rotate-90">
                {/* Trilho rosé */}
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  stroke="#FAD3E1"
                  strokeWidth="6"
                  fill="transparent"
                />
                {/* Animated progress em terracota */}
                <circle
                  cx="56"
                  cy="56"
                  r={ringRadius}
                  stroke="#C93468"
                  strokeWidth="6"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>

              {/* Center Fruit Emblem - Círculo branco com emoji da fruta grande */}
              <div className="absolute w-20 h-20 rounded-full bg-white dark:bg-[#251B29] flex items-center justify-center shadow-md text-4xl border border-[#FAD3E1]/40 dark:border-[#3B2A3F]">
                <FruitEmblem emoji={currentWeekPregnancy.emoji} label={currentWeekPregnancy.fruit} />
              </div>
            </div>

            {/* Texto: Semana 40 (ou 40+) em terracota #C93468 */}
            <h3 className="font-serif text-3xl font-bold tracking-tight text-[#C93468] dark:text-[#FF8FB3] mt-2">
              {isOverdueAndPast40 ? 'Semana 40+' : `Semana ${currentWeekPregnancy.week}`}
            </h3>

            {/* Demais textos em #3A2440 */}
            <p className="text-sm font-medium text-[#3A2440] dark:text-[#E6D5DF] mt-1 mb-1">
              Seu bebê está do tamanho de <strong className="text-[#3A2440] dark:text-white font-bold">{currentWeekPregnancy.fruit}</strong>
            </p>

            {currentWeekPregnancy.size && (
              <span className="text-xs text-[#3A2440]/75 dark:text-[#C4B1C6] font-normal">
                Aproximadamente {currentWeekPregnancy.size}
              </span>
            )}

            {/* Countdown pill: se passar de 40, mensagem acolhedora */}
            {isOverdueAndPast40 ? (
              <div className="mt-4 px-4 py-2 rounded-2xl bg-white/90 dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] text-xs font-semibold text-[#C93468] dark:text-[#FF8FB3] flex items-center gap-1.5 shadow-2xs">
                <Sparkles className="w-4 h-4 text-[#C93468] dark:text-[#FF8FB3]" />
                <span>Seu bebê pode chegar a qualquer momento</span>
              </div>
            ) : (
              <div className="mt-4 px-4 py-2 rounded-2xl bg-white/90 dark:bg-[#251B29] border border-[#FAD3E1] dark:border-[#3B2A3F] text-xs font-semibold text-[#3A2440] dark:text-[#FCEFF5] flex items-center gap-1.5 shadow-2xs">
                <Clock className="w-4 h-4 text-[#C93468]" />
                <span>Faltam {daysRemaining} dias para a DPP</span>
              </div>
            )}
          </div>
        ) : (
          // Mother Main Card
          <div className="flex flex-col items-center text-center">
            <span className="px-3 py-1 rounded-full bg-[#E3F7F2] dark:bg-[#0F2C27] text-[#13806E] dark:text-[#7FD6C2] font-semibold text-xs tracking-wider uppercase mb-3 shadow-2xs">
              Mãe com bebê no ninho
            </span>

            {/* Baby Emblem */}
            <BabyPhotoEmblem userId={profile?.id} babyName={profile?.baby_name} />

            <h3 className="font-serif text-2xl font-bold tracking-tight text-[#C93468] dark:text-[#FF8FB3] mt-2">
              {profile?.baby_name ? `${profile.baby_name} tem` : 'Seu pequeno tem'}
            </h3>

            <p className="text-base font-serif font-bold text-[#3A2440] dark:text-[#FCEFF5] mt-1 mb-2">
              {babyAgeWeeks} semanas e {babyAgeExtraDays} dias
            </p>

            <p className="text-xs text-[#3A2440]/80 dark:text-[#DCC9DD] leading-relaxed max-w-xs">
              {currentWeekBaby.title}: {currentWeekBaby.development}
            </p>
          </div>
        )}

        {/* 3. Compartilhar minha semana button - Terracota sólido com texto branco (único elemento escuro) */}
        <div className="mt-5 pt-4 border-t border-[#FAD3E1] dark:border-[#3B2A3F] flex justify-center">
          <button
            onClick={() => setShowStoryModal(true)}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white font-semibold text-xs sm:text-sm shadow-sm transition active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4 text-white" />
            <span>Compartilhar minha semana</span>
          </button>
        </div>
      </div>

      {/* 4. Expandable Cards: "O bebê esta semana" & "Você esta semana" */}
      <div className="space-y-3">
        {/* Baby Details Card */}
        <div className="rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setIsBabySectionOpen(!isBabySectionOpen)}
            className="w-full p-4 flex items-center justify-between text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#13806E] flex items-center justify-center">
                {isMother ? <Baby className="w-5 h-5 text-[#13806E]" /> : <Sparkles className="w-5 h-5 text-[#13806E]" />}
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">
                  {isMother ? 'Desenvolvimento do bebê' : 'O bebê esta semana'}
                </h4>
                <p className="text-[11px] text-[#3A2440]/65 dark:text-[#DCC9DD]">
                  {isMother ? currentWeekBaby.title : `Descobertas da Semana ${selectedWeek}`}
                </p>
              </div>
            </div>
            {isBabySectionOpen ? (
              <ChevronUp className="w-5 h-5 text-[#3A2440]/50" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#3A2440]/50" />
            )}
          </button>

          {isBabySectionOpen && (
            <div className="px-4 pb-4 pt-1 text-xs text-[#3A2440]/85 dark:text-[#EBD8E6] leading-relaxed border-t border-[#FAD3E1]/30 dark:border-[#3B2A3F]">
              <p>{isMother ? currentWeekBaby.development : currentWeekPregnancy.baby}</p>
            </div>
          )}
        </div>

        {/* Mother Details Card */}
        <div className="rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => setIsMotherSectionOpen(!isMotherSectionOpen)}
            className="w-full p-4 flex items-center justify-between text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-2xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] dark:text-[#FAD3E1] flex items-center justify-center">
                <Heart className="w-5 h-5 text-[#C93468]" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">
                  {isMother ? 'Dica de cuidado e mãe' : 'Você esta semana'}
                </h4>
                <p className="text-[11px] text-[#3A2440]/65 dark:text-[#DCC9DD]">
                  {isMother ? 'Conforto para o puerpério' : 'Transformações no seu corpo'}
                </p>
              </div>
            </div>
            {isMotherSectionOpen ? (
              <ChevronUp className="w-5 h-5 text-[#3A2440]/50" />
            ) : (
              <ChevronDown className="w-5 h-5 text-[#3A2440]/50" />
            )}
          </button>

          {isMotherSectionOpen && (
            <div className="px-4 pb-4 pt-1 text-xs text-[#3A2440]/85 dark:text-[#EBD8E6] leading-relaxed border-t border-[#FAD3E1]/30 dark:border-[#3B2A3F] space-y-2">
              <p>{isMother ? currentWeekBaby.tip : currentWeekPregnancy.mother}</p>
              {!isMother && currentWeekPregnancy.tip && (
                <div className="p-3 rounded-xl bg-[#E3F7F2] dark:bg-[#0F2C27] text-[#116B5C] dark:text-[#B9EBDD] font-medium text-[11px]">
                  💡 <strong>Dica da semana:</strong> {currentWeekPregnancy.tip}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <MoodCheckin userId={profile?.id} />

      {/* 5. Carinho do dia (Daily message with heart button) */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-[#FFEFF5] to-[#FAD3E1]/40 dark:from-[#2C1F31] dark:to-[#362538] border border-[#FAD3E1] dark:border-[#452E4A] shadow-xs relative">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C93468] dark:text-[#FAD3E1] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Carinho do Dia
          </span>

          {/* Heart button for favorites */}
          <button
            type="button"
            onClick={toggleFavorite}
            aria-label="Salvar nos favoritos"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition active:scale-95 cursor-pointer ${
              isFavorite
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'bg-white dark:bg-[#251B29] text-[#C93468] dark:text-[#FAD3E1] hover:bg-[#FAD3E1]/40'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-white text-white' : ''}`} />
          </button>
        </div>

        <p className="font-serif italic text-sm sm:text-base text-[#3A2440] dark:text-[#FCEFF5] leading-relaxed pr-6">
          "{dailyAffirmation}"
        </p>

        {isFavorite && (
          <span className="inline-block mt-2 text-[10px] text-[#C93468] dark:text-[#FAD3E1] font-semibold">
            ❤️ Guardado nas suas mensagens favoritas
          </span>
        )}
      </div>

      {/* 6. Agora na sua turma (conversas reais da turma) */}
      <TurmaPreview turmaId={profile?.turma_id || turma?.id} userId={profile?.id} />

      {/* 7. Quick shortcuts grid (Large touch-friendly icons) */}
      <div className="space-y-2">
        <h4 className="font-serif font-bold text-sm text-[#C93468] dark:text-[#FAD3E1] uppercase tracking-wider px-1">
          Atalhos Rápidos
        </h4>

        <div className="grid grid-cols-4 gap-2">
          {!isMother ? (
            // Pregnant Shortcuts
            <>
              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center mb-1">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Contrações
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#13806E] flex items-center justify-center mb-1">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Consultas
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center mb-1">
                  <Briefcase className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Mala
                </span>
              </button>
            </>
          ) : (
            // Mother Shortcuts
            <>
              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center mb-1">
                  <Utensils className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Mamada
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#13806E] flex items-center justify-center mb-1">
                  <Layers className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Fralda
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/jornada')}
                className="p-3 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/60 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center hover:bg-[#FFEFF5] transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center mb-1">
                  <MoonStar className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-semibold text-[#3A2440] dark:text-[#EBD8E6] leading-tight">
                  Sono
                </span>
              </button>
            </>
          )}

          {/* 4th Shortcut: "Acalmar o bebê" (both phases) */}
          <button
            type="button"
            onClick={() => navigate('/jornada')}
            className="p-3 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] border border-[#13806E]/40 flex flex-col items-center justify-center text-center hover:bg-[#13806E]/20 transition active:scale-95 cursor-pointer min-h-[76px] shadow-xs"
          >
            <div className="w-10 h-10 rounded-xl bg-[#13806E] text-white flex items-center justify-center mb-1 shadow-xs">
              <Music className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold text-[#116B5C] dark:text-[#B9EBDD] leading-tight">
              Acalmar
            </span>
          </button>
        </div>
      </div>

      {/* 8. Biblioteca / Meus Guias (CSS-drawn covers + PDF viewer) */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#C93468] dark:text-[#FAD3E1]" />
            <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">
              Meus Guias & E-books
            </h4>
          </div>
          <span className="text-[11px] text-[#13806E] dark:text-[#7FD6C2] font-semibold">
            Inclusos no acesso
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {ebooks.map((ebook) => (
            <div
              key={ebook.id}
              onClick={() => setSelectedEbook(ebook)}
              className="group rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] p-2.5 flex flex-col justify-between shadow-xs hover:border-[#C93468]/50 hover:shadow-sm transition cursor-pointer"
            >
              {/* CSS Book Cover Mockup */}
              <div
                className={`w-full aspect-[3/4] rounded-xl ${ebook.gradient} p-2 text-white flex flex-col justify-between shadow-sm relative overflow-hidden group-hover:scale-[1.02] transition`}
              >
                <div className="absolute top-0 right-0 w-12 h-12 bg-white/10 rounded-full blur-md" />
                <span className="text-[8px] font-bold uppercase tracking-widest text-white/80">
                  COLO DE MÃE
                </span>
                <p className="font-serif text-[11px] font-bold leading-tight">
                  {ebook.title}
                </p>
                <span className="text-[9px] text-white/70">
                  {ebook.pages} págs
                </span>
              </div>

              <div className="mt-2 text-center">
                <p className="text-[11px] font-bold text-[#3A2440] dark:text-[#FCEFF5] leading-tight truncate">
                  {ebook.title}
                </p>
                <span className="text-[10px] text-[#C93468] dark:text-[#FAD3E1] font-semibold">
                  Ler agora
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modals */}
      <StoryCardModal
        isOpen={showStoryModal}
        onClose={() => setShowStoryModal(false)}
        isMother={isMother}
        week={selectedWeek}
        fruit={currentWeekPregnancy.fruit}
        emoji={currentWeekPregnancy.emoji}
        imageUrl={isMother ? babyPhoto || undefined : fruitImageFor(currentWeekPregnancy.emoji) || undefined}
        size={currentWeekPregnancy.size}
        daysRemaining={daysRemaining}
        babyName={profile?.baby_name || ''}
        babyMilestone={currentWeekBaby.title}
      />

      <EbookReaderModal
        ebook={selectedEbook}
        onClose={() => setSelectedEbook(null)}
      />

      <QuickActionModal
        action={selectedQuickAction}
        onClose={() => setSelectedQuickAction(null)}
      />
    </div>
  );
};
