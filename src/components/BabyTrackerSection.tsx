import React, { useState, useEffect, useRef } from 'react';
import { Milk, Baby, Moon, Clock, Plus, Trash2, Check, AlertCircle, Heart, ShieldAlert, Sparkles } from 'lucide-react';
import { dataService } from '../data/dataService';
import { Feeding, Diaper, Sleep, FeedingSide, DiaperKind, DiaperColor } from '../data/types';
import { useAuth } from '../hooks/useAuth';
import { FamilyInviteCard } from './FamilyInviteCard';
import { NextNapCard } from './NextNapCard';
import { PediatricReportModal } from './PediatricReportModal';
import { showKindToast } from '../lib/kindMessages';
import { Stethoscope, ChevronRight } from 'lucide-react';

export const BabyTrackerSection: React.FC = () => {
  const { user, profile } = useAuth();
  const familyId = profile?.family_id || 'fam-demo';

  // Data
  const [feedings, setFeedings] = useState<Feeding[]>([]);
  const [diapers, setDiapers] = useState<Diaper[]>([]);
  const [sleeps, setSleeps] = useState<Sleep[]>([]);

  // Modals / active drawers
  const [activeModal, setActiveModal] = useState<'feeding' | 'diaper' | 'sleep' | null>(null);
  const [showReport, setShowReport] = useState(false);

  // Feeding State
  const [feedingMode, setFeedingMode] = useState<'breast' | 'bottle'>('breast');
  const [feedingSide, setFeedingSide] = useState<FeedingSide>('esquerdo');
  const [isFeedingTimerActive, setIsFeedingTimerActive] = useState(false);
  const [feedingElapsed, setFeedingElapsed] = useState(0);
  const [feedingStartTime, setFeedingStartTime] = useState<number | null>(null);
  const [bottleMl, setBottleMl] = useState<number>(90);

  // Diaper State
  const [diaperKind, setDiaperKind] = useState<DiaperKind>('xixi');
  const [diaperColor, setDiaperColor] = useState<DiaperColor | null>(null);

  // Sleep State
  const [isSleepTimerActive, setIsSleepTimerActive] = useState(false);
  const [sleepElapsed, setSleepElapsed] = useState(0);
  const [sleepStartTime, setSleepStartTime] = useState<number | null>(null);

  const feedingTimerRef = useRef<any>(null);
  const sleepTimerRef = useRef<any>(null);

  // Load 24h data
  const loadData = async () => {
    const [f, d, s] = await Promise.all([
      dataService.getFeedings(familyId),
      dataService.getDiapers(familyId),
      dataService.getSleeps(familyId),
    ]);
    setFeedings(f);
    setDiapers(d);
    setSleeps(s);
  };

  useEffect(() => {
    loadData();
  }, [familyId]);

  // Feeding timer effect
  useEffect(() => {
    if (isFeedingTimerActive && feedingStartTime) {
      feedingTimerRef.current = setInterval(() => {
        setFeedingElapsed(Math.floor((Date.now() - feedingStartTime) / 1000));
      }, 500);
    } else {
      if (feedingTimerRef.current) clearInterval(feedingTimerRef.current);
    }
    return () => {
      if (feedingTimerRef.current) clearInterval(feedingTimerRef.current);
    };
  }, [isFeedingTimerActive, feedingStartTime]);

  // Sleep timer effect
  useEffect(() => {
    if (isSleepTimerActive && sleepStartTime) {
      sleepTimerRef.current = setInterval(() => {
        setSleepElapsed(Math.floor((Date.now() - sleepStartTime) / 1000));
      }, 500);
    } else {
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
    }
    return () => {
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current);
    };
  }, [isSleepTimerActive, sleepStartTime]);

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // --- Handlers ---
  const handleSaveFeeding = async () => {
    if (!user) return;
    const now = new Date();
    const duration = feedingElapsed > 0 ? feedingElapsed * 1000 : 15 * 60 * 1000;
    const start = feedingStartTime ? new Date(feedingStartTime) : new Date(now.getTime() - duration);

    await dataService.saveFeeding({
      family_id: familyId,
      side: feedingMode === 'bottle' ? 'mamadeira' : feedingSide,
      started_at: start.toISOString(),
      ended_at: now.toISOString(),
      amount_ml: feedingMode === 'bottle' ? bottleMl : null,
      created_by: user.id,
    });

    setIsFeedingTimerActive(false);
    setFeedingElapsed(0);
    setFeedingStartTime(null);
    setActiveModal(null);
    await loadData();
    showKindToast(feedingMode === 'bottle' ? 'mamadeira' : 'mamada');
  };

  const handleSaveDiaper = async () => {
    if (!user) return;
    await dataService.saveDiaper({
      family_id: familyId,
      kind: diaperKind,
      color: diaperKind !== 'xixi' ? diaperColor : null,
      at: new Date().toISOString(),
      created_by: user.id,
    });
    setDiaperColor(null);
    setActiveModal(null);
    await loadData();
    showKindToast('fralda');
  };

  const handleToggleSleep = async () => {
    if (!user) return;
    if (!isSleepTimerActive) {
      setSleepStartTime(Date.now());
      setIsSleepTimerActive(true);
      showKindToast('sono_inicio');
    } else {
      const end = new Date();
      const start = sleepStartTime ? new Date(sleepStartTime) : new Date(end.getTime() - sleepElapsed * 1000);

      await dataService.saveSleep({
        family_id: familyId,
        started_at: start.toISOString(),
        ended_at: end.toISOString(),
        created_by: user.id,
      });

      setIsSleepTimerActive(false);
      setSleepElapsed(0);
      setSleepStartTime(null);
      setActiveModal(null);
      await loadData();
      showKindToast('sono_fim');
    }
  };

  // --- Metrics across last 24 hours ---
  const nowMs = Date.now();
  const last24hMs = nowMs - 24 * 3600 * 1000;

  const recentDiapers = diapers.filter((d) => new Date(d.at).getTime() >= last24hMs);
  const xixiCount = recentDiapers.filter((d) => d.kind === 'xixi' || d.kind === 'ambos').length;
  const cocoCount = recentDiapers.filter((d) => d.kind === 'coco' || d.kind === 'ambos').length;

  const recentFeedings = feedings.filter((f) => new Date(f.started_at).getTime() >= last24hMs);
  const totalFeedingDurationSecs = recentFeedings.reduce((acc, f) => {
    if (!f.ended_at) return acc + 15 * 60;
    return acc + (new Date(f.ended_at).getTime() - new Date(f.started_at).getTime()) / 1000;
  }, 0);
  const totalFeedingHours = (totalFeedingDurationSecs / 3600).toFixed(1);

  const recentSleeps = sleeps.filter((s) => new Date(s.started_at).getTime() >= last24hMs);
  const totalSleepSecs = recentSleeps.reduce((acc, s) => {
    if (!s.ended_at) return acc;
    return acc + (new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 1000;
  }, 0);
  const totalSleepHours = (totalSleepSecs / 3600).toFixed(1);

  // Consolidated timeline
  interface TimelineItem {
    id: string;
    type: 'feeding' | 'diaper' | 'sleep';
    time: string;
    dateObj: Date;
    title: string;
    subtitle: string;
  }

  const timelineItems: TimelineItem[] = [
    ...recentFeedings.map((f) => ({
      id: f.id,
      type: 'feeding' as const,
      time: new Date(f.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dateObj: new Date(f.started_at),
      title: f.side === 'mamadeira' ? `Mamadeira ${f.amount_ml || 90} ml` : `Mamada (${f.side})`,
      subtitle: f.ended_at
        ? `${Math.round((new Date(f.ended_at).getTime() - new Date(f.started_at).getTime()) / 60000)} min`
        : 'Em andamento',
    })),
    ...recentDiapers.map((d) => ({
      id: d.id,
      type: 'diaper' as const,
      time: new Date(d.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      dateObj: new Date(d.at),
      title: d.kind === 'xixi' ? 'Fralda de Xixi 💧' : d.kind === 'coco' ? 'Fralda de Cocô 💩' : 'Xixi e Cocô 💧💩',
      subtitle: d.color ? `Cor: ${d.color.replace('_', '/')}` : 'Limpa e sequinha',
    })),
    ...recentSleeps.map((s) => {
      const durMins = s.ended_at
        ? Math.round((new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()) / 60000)
        : 0;
      return {
        id: s.id,
        type: 'sleep' as const,
        time: new Date(s.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        dateObj: new Date(s.started_at),
        title: 'Soneca do bebê 🌙',
        subtitle: s.ended_at ? `${Math.floor(durMins / 60)}h ${durMins % 60}m de descanso` : 'Dormindo agora...',
      };
    }),
  ].sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());

  // Diaper alert condition
  const isDiaperWarning = diaperColor === 'branco_cinza' || diaperColor === 'com_sangue';

  return (
    <div className="space-y-4">
      <FamilyInviteCard />

      <NextNapCard
        sleeps={sleeps}
        birthDate={profile?.baby_birth_date}
        babyName={profile?.baby_name}
        activeSleepStart={isSleepTimerActive ? sleepStartTime : null}
      />

      {/* Three Big Action Buttons */}
      <div className="grid grid-cols-3 gap-2.5">
        {/* Feeding Button */}
        <button
          onClick={() => setActiveModal('feeding')}
          className="p-3.5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/80 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center shadow-xs hover:border-[#C93468] active:scale-95 transition"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] flex items-center justify-center mb-1.5 shadow-xs">
            <Milk className="w-6 h-6" />
          </div>
          <span className="font-serif font-bold text-xs text-[#3A2440] dark:text-[#FCEFF5]">
            Amamentar
          </span>
          <span className="text-[10px] text-[#3A2440]/60 dark:text-[#8E7A93]">
            Peito ou Frasco
          </span>
        </button>

        {/* Diaper Button */}
        <button
          onClick={() => setActiveModal('diaper')}
          className="p-3.5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/80 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center shadow-xs hover:border-[#C93468] active:scale-95 transition"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#116B5C] dark:text-[#B9EBDD] flex items-center justify-center mb-1.5 shadow-xs">
            <Baby className="w-6 h-6" />
          </div>
          <span className="font-serif font-bold text-xs text-[#3A2440] dark:text-[#FCEFF5]">
            Fralda
          </span>
          <span className="text-[10px] text-[#3A2440]/60 dark:text-[#8E7A93]">
            Xixi & Cocô
          </span>
        </button>

        {/* Sleep Button */}
        <button
          onClick={() => setActiveModal('sleep')}
          className="p-3.5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/80 dark:border-[#3B2A3F] flex flex-col items-center justify-center text-center shadow-xs hover:border-[#C93468] active:scale-95 transition"
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5 shadow-xs transition ${
              isSleepTimerActive
                ? 'bg-[#C93468] text-white animate-pulse'
                : 'bg-purple-100 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300'
            }`}
          >
            <Moon className="w-6 h-6" />
          </div>
          <span className="font-serif font-bold text-xs text-[#3A2440] dark:text-[#FCEFF5]">
            {isSleepTimerActive ? formatTimer(sleepElapsed) : 'Sono'}
          </span>
          <span className="text-[10px] text-[#3A2440]/60 dark:text-[#8E7A93]">
            {isSleepTimerActive ? 'Dormindo...' : 'Registrar'}
          </span>
        </button>
      </div>

      {/* 24-Hour Summary Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#FFF6F9] to-[#F5DFEC] dark:from-[#251B29] dark:to-[#1D1521] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs">
        <h4 className="font-serif font-bold text-xs uppercase tracking-wider text-[#C93468] dark:text-[#FAD3E1] mb-1.5">
          Resumo das Últimas 24h
        </h4>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
          <span>
            🍼 <strong>{recentFeedings.length}</strong> mamadas ({totalFeedingHours}h)
          </span>
          <span className="opacity-40">•</span>
          <span>
            👶 <strong>{recentDiapers.length}</strong> fraldas ({xixiCount} xixi, {cocoCount} cocô)
          </span>
          <span className="opacity-40">•</span>
          <span>
            🌙 <strong>{totalSleepHours}h</strong> de sono
          </span>
        </div>
      </div>

      {/* Relatório para o pediatra */}
      <button
        type="button"
        onClick={() => setShowReport(true)}
        className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/80 dark:border-[#3B2A3F] flex items-center gap-3 text-left shadow-xs hover:border-[#13806E] active:scale-[0.99] transition cursor-pointer"
      >
        <span className="w-10 h-10 rounded-xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#13806E] flex items-center justify-center shrink-0">
          <Stethoscope className="w-5 h-5" />
        </span>
        <span className="flex-1">
          <span className="block font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">Relatório para o pediatra</span>
          <span className="block text-[11px] text-[#3A2440]/60 dark:text-[#C4B1C6]">Mamadas, fraldas e sono em PDF ou WhatsApp</span>
        </span>
        <ChevronRight className="w-4 h-4 text-[#8E7A93]" />
      </button>

      <PediatricReportModal
        isOpen={showReport}
        onClose={() => setShowReport(false)}
        feedings={feedings}
        diapers={diapers}
        sleeps={sleeps}
        babyName={profile?.baby_name}
        birthDate={profile?.baby_birth_date}
      />

      {/* Timeline List */}
      <div className="p-4 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">
            Linha do Tempo de Hoje
          </h4>
          <span className="text-[11px] text-[#3A2440]/60 dark:text-[#8E7A93]">
            Sincronizado com a família
          </span>
        </div>

        {timelineItems.length === 0 ? (
          <p className="text-xs text-[#3A2440]/50 dark:text-[#8E7A93] text-center py-6 italic">
            Nenhum registro ainda hoje. Toque nos botões acima para registrar a rotina do seu bebê!
          </p>
        ) : (
          <div className="space-y-2">
            {timelineItems.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-2xl bg-[#FFF6F9]/50 dark:bg-[#1D1521] border border-[#FAD3E1]/40 dark:border-[#3B2A3F] flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === 'feeding'
                        ? 'bg-[#FFEFF5] text-[#C93468]'
                        : item.type === 'diaper'
                        ? 'bg-[#E3F7F2] text-[#116B5C]'
                        : 'bg-purple-100 text-purple-700'
                    }`}
                  >
                    {item.type === 'feeding' && <Milk className="w-4 h-4" />}
                    {item.type === 'diaper' && <Baby className="w-4 h-4" />}
                    {item.type === 'sleep' && <Moon className="w-4 h-4" />}
                  </div>
                  <div>
                    <h5 className="font-bold text-[#3A2440] dark:text-[#FCEFF5]">
                      {item.title}
                    </h5>
                    <p className="text-[11px] text-[#3A2440]/70 dark:text-[#8E7A93]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#C93468] dark:text-[#FAD3E1]">
                  {item.time}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- Feeding Drawer / Modal --- */}
      {activeModal === 'feeding' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#251B29] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] space-y-4">
            <h3 className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5] text-center">
              Registrar Alimentação
            </h3>

            {/* Toggle breast vs bottle */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521]">
              <button
                type="button"
                onClick={() => setFeedingMode('breast')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  feedingMode === 'breast'
                    ? 'bg-[#C93468] text-white shadow-xs'
                    : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
                }`}
              >
                Peito (Amamentação)
              </button>
              <button
                type="button"
                onClick={() => setFeedingMode('bottle')}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  feedingMode === 'bottle'
                    ? 'bg-[#C93468] text-white shadow-xs'
                    : 'text-[#3A2440]/70 dark:text-[#8E7A93]'
                }`}
              >
                Mamadeira
              </button>
            </div>

            {feedingMode === 'breast' ? (
              <div className="space-y-4 text-center">
                <div className="flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setFeedingSide('esquerdo')}
                    className={`flex-1 py-3 px-4 rounded-2xl border text-xs font-bold transition ${
                      feedingSide === 'esquerdo'
                        ? 'border-[#C93468] bg-[#C93468]/10 text-[#C93468] dark:text-[#FAD3E1]'
                        : 'border-[#FAD3E1] text-[#3A2440]/70'
                    }`}
                  >
                    Peito Esquerdo
                  </button>
                  <button
                    type="button"
                    onClick={() => setFeedingSide('direito')}
                    className={`flex-1 py-3 px-4 rounded-2xl border text-xs font-bold transition ${
                      feedingSide === 'direito'
                        ? 'border-[#C93468] bg-[#C93468]/10 text-[#C93468] dark:text-[#FAD3E1]'
                        : 'border-[#FAD3E1] text-[#3A2440]/70'
                    }`}
                  >
                    Peito Direito
                  </button>
                </div>

                {/* Stopwatch display */}
                <div className="py-2">
                  <span className="font-serif text-3xl font-bold text-[#C93468] dark:text-[#FAD3E1]">
                    {formatTimer(feedingElapsed)}
                  </span>
                  <div className="flex justify-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isFeedingTimerActive) {
                          setFeedingStartTime(Date.now() - feedingElapsed * 1000);
                          setIsFeedingTimerActive(true);
                        } else {
                          setIsFeedingTimerActive(false);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#C93468] text-white text-xs font-bold shadow-xs"
                    >
                      {isFeedingTimerActive ? 'Pausar' : 'Iniciar Cronômetro'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase text-[#3A2440]/70 dark:text-[#8E7A93]">
                  Quantidade em ML: {bottleMl} ml
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[30, 60, 90, 120, 150, 180, 210, 240].map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => setBottleMl(ml)}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        bottleMl === ml
                          ? 'border-[#C93468] bg-[#C93468] text-white'
                          : 'border-[#FAD3E1] text-[#3A2440]/70'
                      }`}
                    >
                      {ml} ml
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsFeedingTimerActive(false);
                  setActiveModal(null);
                }}
                className="flex-1 py-3 rounded-2xl border border-[#FAD3E1] text-xs font-bold text-[#3A2440]/70"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveFeeding}
                className="flex-1 py-3 rounded-2xl bg-[#C93468] text-white text-xs font-bold shadow-md"
              >
                Salvar Registro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Diaper Drawer / Modal --- */}
      {activeModal === 'diaper' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#251B29] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] space-y-4">
            <h3 className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5] text-center">
              Troca de Fralda
            </h3>

            {/* Type selector */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { kind: 'xixi' as DiaperKind, label: 'Xixi 💧' },
                { kind: 'coco' as DiaperKind, label: 'Cocô 💩' },
                { kind: 'ambos' as DiaperKind, label: 'Ambos 💧💩' },
              ].map((opt) => (
                <button
                  key={opt.kind}
                  type="button"
                  onClick={() => setDiaperKind(opt.kind)}
                  className={`py-3 rounded-2xl border text-xs font-bold transition ${
                    diaperKind === opt.kind
                      ? 'border-[#C93468] bg-[#C93468] text-white'
                      : 'border-[#FAD3E1] text-[#3A2440]/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Visual Color Picker for stool */}
            {diaperKind !== 'xixi' && (
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase text-[#3A2440]/70 dark:text-[#8E7A93]">
                  Cor do Cocô
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { color: 'amarelo' as DiaperColor, label: 'Amarelo Mostarda', bg: 'bg-amber-400' },
                    { color: 'verde' as DiaperColor, label: 'Esverdeado', bg: 'bg-emerald-600' },
                    { color: 'marrom' as DiaperColor, label: 'Acastanhado', bg: 'bg-amber-800' },
                    { color: 'preto' as DiaperColor, label: 'Preto (Mecônio)', bg: 'bg-stone-900' },
                    { color: 'branco_cinza' as DiaperColor, label: 'Branco / Cinza 🚨', bg: 'bg-stone-200' },
                    { color: 'com_sangue' as DiaperColor, label: 'Com Sangue 🚨', bg: 'bg-rose-600' },
                  ].map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setDiaperColor(c.color)}
                      className={`p-2.5 rounded-xl border text-[11px] font-bold text-left flex items-center gap-2 transition ${
                        diaperColor === c.color
                          ? 'border-[#C93468] bg-[#C93468]/10 text-[#C93468] dark:text-[#FAD3E1]'
                          : 'border-[#FAD3E1]/70 text-[#3A2440]/70'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full shrink-0 ${c.bg} border border-black/10`} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pediatric Health Warning */}
            {isDiaperWarning && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs leading-relaxed space-y-1">
                <div className="flex items-center gap-2 font-bold">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Atenção e carinho:</span>
                </div>
                <p>
                  Fezes esbranquiçadas, cinzas ou com traços de sangue merecem avaliação do pediatra. Recomendamos tirar uma foto da fralda e mostrar ao médico na próxima consulta ou pronto-socorro infantil.
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex-1 py-3 rounded-2xl border border-[#FAD3E1] text-xs font-bold text-[#3A2440]/70"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveDiaper}
                className="flex-1 py-3 rounded-2xl bg-[#C93468] text-white text-xs font-bold shadow-md"
              >
                Salvar Fralda
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- Sleep Modal --- */}
      {activeModal === 'sleep' && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-[#251B29] rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] space-y-4 text-center">
            <h3 className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5]">
              Controle do Sono do Bebê
            </h3>

            <div className="py-4">
              <span className="font-serif text-4xl font-bold text-[#C93468] dark:text-[#FAD3E1]">
                {formatTimer(sleepElapsed)}
              </span>
              <p className="text-xs text-[#3A2440]/60 dark:text-[#8E7A93] mt-1">
                {isSleepTimerActive ? 'Bebê descansando...' : 'Pronto para iniciar'}
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="flex-1 py-3 rounded-2xl border border-[#FAD3E1] text-xs font-bold text-[#3A2440]/70"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handleToggleSleep}
                className="flex-1 py-3 rounded-2xl bg-[#C93468] text-white text-xs font-bold shadow-md"
              >
                {isSleepTimerActive ? 'Acordou! Salvar Soneca' : 'Iniciar Soneca'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
