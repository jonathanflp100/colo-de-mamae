import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Baby, Timer, Calendar, PackageCheck, FileHeart, Milk, Moon, Volume2, Heart, PartyPopper, Footprints } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { calculateWeeksPregnant, calculateBabyAge, formatFriendlyDate } from '../lib/dateUtils';
import { ContractionTimerSection } from '../components/ContractionTimerSection';
import { AppointmentsSection } from '../components/AppointmentsSection';
import { MaternityBagChecklist } from '../components/MaternityBagChecklist';
import { BirthPlanSection } from '../components/BirthPlanSection';
import { BabyTrackerSection } from '../components/BabyTrackerSection';
import { BabySoundsPlayer } from '../components/BabySoundsPlayer';
import { BabyBornModal } from '../components/BabyBornModal';
import { KickCounterSection } from '../components/KickCounterSection';

type PregnancyToolTab = 'kicks' | 'contractions' | 'appointments' | 'checklist' | 'birth_plan';
type BabyToolTab = 'tracker' | 'sounds' | 'pediatric_visits';

export const JourneyPage: React.FC = () => {
  const { profile } = useAuth();
  const { t, locale } = useI18n();

  const isMother = profile?.phase === 'mae';

  // Active sub-tab
  const weeksNow = calculateWeeksPregnant(profile?.due_date, profile?.last_period_date);
  // A partir de 28 semanas o contador de chutes abre primeiro
  // Atalho do ícone do app (?ferramenta=chutes) abre direto na ferramenta
  const [searchParams] = useSearchParams();
  const requested = searchParams.get('ferramenta');
  const [pregnancyTab, setPregnancyTab] = useState<PregnancyToolTab>(
    requested === 'chutes' ? 'kicks' : requested === 'contracoes' ? 'contractions' : weeksNow >= 28 ? 'kicks' : 'contractions',
  );
  const [babyTab, setBabyTab] = useState<BabyToolTab>('tracker');

  // Modal
  const [isBabyBornModalOpen, setIsBabyBornModalOpen] = useState(false);

  // Calculations
  const weeksPregnant = calculateWeeksPregnant(profile?.due_date, profile?.last_period_date);
  const babyAge = calculateBabyAge(profile?.baby_birth_date);
  const dueFormatted = profile?.due_date ? formatFriendlyDate(profile.due_date, locale) : 'A definir';

  return (
    <div className="p-4 space-y-4 animate-in fade-in duration-300">
      {/* If Gestante, show subtle top celebration banner */}
      {!isMother && (
        <div
          onClick={() => setIsBabyBornModalOpen(true)}
          className="p-3.5 rounded-2xl bg-gradient-to-r from-[#FFEFF5] to-[#FAD3E1]/60 dark:from-[#33223A] dark:to-[#251B29] border border-[#C93468]/30 flex items-center justify-between gap-3 shadow-xs cursor-pointer hover:border-[#C93468] transition active:scale-98"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#C93468] text-white flex items-center justify-center shrink-0 shadow-xs">
              <PartyPopper className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#C93468] dark:text-[#FAD3E1]">
                Seu bebê já nasceu?
              </p>
              <p className="text-[11px] text-[#3A2440]/75 dark:text-[#DCC9DD]">
                Clique aqui para comemorar e abrir o diário do recém-nascido
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-[#C93468] text-white text-[11px] font-bold shrink-0">
            Comemorar
          </span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-br from-[#C93468] to-[#D9578A] text-white shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            {isMother ? <Baby className="w-6 h-6 text-white" /> : <Sparkles className="w-6 h-6 text-white" />}
          </div>
          <div>
            <h2 className="font-serif text-2xl font-bold tracking-tight">
              {isMother ? `Cuidados com ${profile?.baby_name || 'meu bebê'}` : `Semana ${weeksPregnant} da Gestação`}
            </h2>
            <p className="text-xs text-white/85 mt-0.5">
              {isMother
                ? `${babyAge.label} • Rotina sincronizada com a família`
                : `Data provável do parto: ${dueFormatted}`}
            </p>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Navigation */}
      {!isMother ? (
        // Pregnancy Tabs
        <div className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
          <button
            onClick={() => setPregnancyTab('kicks')}
            className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
              pregnancyTab === 'kicks'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Footprints className="w-4 h-4" />
            <span className="truncate max-w-[70px]">Chutes</span>
          </button>
          <button
            onClick={() => setPregnancyTab('contractions')}
            className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
              pregnancyTab === 'contractions'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Timer className="w-4 h-4" />
            <span className="truncate max-w-[70px]">Contrações</span>
          </button>

          <button
            onClick={() => setPregnancyTab('appointments')}
            className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
              pregnancyTab === 'appointments'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span className="truncate max-w-[70px]">Consultas</span>
          </button>

          <button
            onClick={() => setPregnancyTab('checklist')}
            className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
              pregnancyTab === 'checklist'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span className="truncate max-w-[70px]">Mala</span>
          </button>

          <button
            onClick={() => setPregnancyTab('birth_plan')}
            className={`py-2 px-1 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition ${
              pregnancyTab === 'birth_plan'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <FileHeart className="w-4 h-4" />
            <span className="truncate max-w-[70px]">Plano</span>
          </button>
        </div>
      ) : (
        // Mother / Baby Tabs
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
          <button
            onClick={() => setBabyTab('tracker')}
            className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              babyTab === 'tracker'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Baby className="w-4 h-4" />
            <span>Diário do Bebê</span>
          </button>

          <button
            onClick={() => setBabyTab('sounds')}
            className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              babyTab === 'sounds'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            <span>Sons / Acalmar</span>
          </button>

          <button
            onClick={() => setBabyTab('pediatric_visits')}
            className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              babyTab === 'pediatric_visits'
                ? 'bg-[#C93468] text-white shadow-xs'
                : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Pediatra & Vacinas</span>
          </button>
        </div>
      )}

      {/* Render Active View */}
      {!isMother ? (
        <div>
          {pregnancyTab === 'kicks' && <KickCounterSection week={weeksPregnant} />}
          {pregnancyTab === 'contractions' && <ContractionTimerSection />}
          {pregnancyTab === 'appointments' && <AppointmentsSection />}
          {pregnancyTab === 'checklist' && <MaternityBagChecklist />}
          {pregnancyTab === 'birth_plan' && <BirthPlanSection />}
        </div>
      ) : (
        <div>
          {babyTab === 'tracker' && <BabyTrackerSection />}
          {babyTab === 'sounds' && <BabySoundsPlayer />}
          {babyTab === 'pediatric_visits' && <AppointmentsSection />}
        </div>
      )}

      {/* Transition Modal */}
      <BabyBornModal
        isOpen={isBabyBornModalOpen}
        onClose={() => setIsBabyBornModalOpen(false)}
      />
    </div>
  );
};
