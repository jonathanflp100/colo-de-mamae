import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, MessageCircleHeart, LifeBuoy } from 'lucide-react';
import { getMoodLog, lastDays, MOODS, moodStreak, MoodValue, saveMood } from '../lib/localJournal';
import { todayKey } from '../lib/dailyStories';
import { showKindToast } from '../lib/kindMessages';
import { CrisisSupportModal } from './CrisisSupportModal';

/** "Como você está hoje?" com 5 carinhas, sequência de dias e a semana em bolinhas. */
export const MoodCheckin: React.FC<{ userId?: string | null }> = ({ userId }) => {
  const navigate = useNavigate();
  const [log, setLog] = useState(() => getMoodLog(userId));
  const [showCrisis, setShowCrisis] = useState(false);
  const today = log[todayKey()];
  const streak = moodStreak(log);
  const week = useMemo(() => lastDays(log, 7), [log]);

  const choose = (mood: MoodValue) => {
    const updated = saveMood(userId, mood);
    setLog({ ...updated });
    showKindToast(mood === 'otima' || mood === 'bem' ? 'humor_bom' : mood === 'mais_ou_menos' ? 'humor_neutro' : 'humor_dificil');
  };

  const emojiOf = (m?: MoodValue) => MOODS.find((x) => x.value === m)?.emoji;

  return (
    <div className="p-4 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-serif font-bold text-[#3A2440] dark:text-[#FCEFF5]">
            {today ? 'Seu dia está registrado 💛' : 'Como você está hoje, mamãe?'}
          </p>
          <p className="text-[11px] text-[#3A2440]/60 dark:text-[#C4B1C6]">
            {today ? 'Pode mudar se o dia mudar.' : 'Leva 1 segundo e ajuda você a se entender.'}
          </p>
        </div>
        {streak > 0 && (
          <span className="px-2.5 py-1 rounded-full bg-gradient-to-r from-[#FF9A62] to-[#FF5E8A] text-white text-xs font-bold flex items-center gap-1 shadow-xs shrink-0">
            <Flame className="w-3.5 h-3.5" /> {streak} {streak === 1 ? 'dia' : 'dias'}
          </span>
        )}
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {MOODS.map((m) => {
          const active = today === m.value;
          return (
            <button
              key={m.value}
              type="button"
              onClick={() => choose(m.value)}
              aria-pressed={active}
              className={`py-2 rounded-2xl flex flex-col items-center gap-0.5 transition active:scale-90 cursor-pointer border-2 ${
                active
                  ? 'border-[#C93468] bg-[#FFEFF5] dark:bg-[#35233A]'
                  : 'border-transparent bg-[#FFF6F9] dark:bg-[#1D1521] hover:border-[#FAD3E1]'
              }`}
            >
              <span className={`text-2xl ${active ? 'cdm-pop' : ''}`}>{m.emoji}</span>
              <span className="text-[9.5px] font-semibold text-[#3A2440]/80 dark:text-[#EBD8E6] leading-tight text-center">{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between pt-1">
        {week.map((d) => (
          <div key={d.key} className="flex flex-col items-center gap-0.5 w-8">
            <span
              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm ${
                d.mood ? 'bg-[#FFEFF5] dark:bg-[#35233A]' : 'border-2 border-dashed border-[#DCC9DD] dark:border-[#3B2A3F]'
              }`}
            >
              {emojiOf(d.mood) || ''}
            </span>
            <span className={`text-[9px] font-bold ${d.key === todayKey() ? 'text-[#C93468]' : 'text-[#8E7A93]'}`}>{d.label}</span>
          </div>
        ))}
      </div>

      {(today === 'dificil' || today === 'cansada') && (
        <div className="p-3 rounded-2xl bg-[#F3EEFF] dark:bg-[#2B2147] space-y-2 cdm-story-in">
          <p className="text-xs text-[#3A2440] dark:text-[#EBD8E6] leading-relaxed">
            Dias assim acontecem com muitas mães. Conversar ajuda, e você pode fazer isso sem se identificar.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => navigate('/turma')}
              className="py-2 rounded-xl bg-[#7357E8] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircleHeart className="w-4 h-4" /> Falar com a turma
            </button>
            <button
              type="button"
              onClick={() => setShowCrisis(true)}
              className="py-2 rounded-xl bg-white dark:bg-[#251B29] text-[#7357E8] dark:text-[#B9A4FF] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LifeBuoy className="w-4 h-4" /> Preciso de ajuda
            </button>
          </div>
        </div>
      )}

      <CrisisSupportModal isOpen={showCrisis} onClose={() => setShowCrisis(false)} onProceed={() => setShowCrisis(false)} />
    </div>
  );
};
