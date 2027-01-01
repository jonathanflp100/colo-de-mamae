import React, { useEffect, useState } from 'react';
import { MoonStar, Info } from 'lucide-react';
import { Sleep } from '../data/types';
import { ageInDays, formatMinutes, predictNextNap } from '../lib/sleepWindow';

const fmt = (d?: Date) => (d ? d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '');

/** "Próxima soneca": previsão pela janela de sono da idade, a partir do último sono. */
export const NextNapCard: React.FC<{
  sleeps: Sleep[];
  birthDate?: string | null;
  babyName?: string | null;
  /** Sono em andamento no cronômetro (ainda não salvo). */
  activeSleepStart?: number | null;
}> = ({ sleeps, birthDate, babyName, activeSleepStart }) => {
  const [now, setNow] = useState(() => new Date());
  const [showInfo, setShowInfo] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const age = ageInDays(birthDate, now);
  const p = activeSleepStart
    ? { state: 'dormindo' as const, sleepingSince: new Date(activeSleepStart), wake: predictNextNap([], age, now).wake }
    : predictNextNap(sleeps, age, now);
  const name = babyName?.trim() || 'O bebê';

  let title = '';
  let subtitle = '';
  let tone: 'calmo' | 'agora' | 'passou' = 'calmo';

  if (p.state === 'sem_dados') {
    title = 'Registre o próximo sono';
    subtitle = `Com o primeiro sono anotado, o app calcula a melhor hora da próxima soneca de ${name === 'O bebê' ? 'seu bebê' : name}.`;
  } else if (p.state === 'dormindo') {
    const mins = Math.max(0, Math.round((now.getTime() - p.sleepingSince!.getTime()) / 60000));
    title = `${name} está dormindo há ${formatMinutes(mins)}`;
    subtitle = 'Quando acordar, toque em "Acordou! Salvar Soneca" e o app prevê a próxima.';
  } else {
    const awake = Math.round((now.getTime() - p.awakeSince!.getTime()) / 60000);
    if (p.timing === 'cedo') {
      title = `Próxima soneca entre ${fmt(p.windowStart)} e ${fmt(p.windowEnd)}`;
      subtitle = `Acordado há ${formatMinutes(awake)}. Para a idade, o ideal é ficar de ${formatMinutes(p.wake.min)} a ${formatMinutes(p.wake.max)} acordado.`;
    } else if (p.timing === 'agora') {
      tone = 'agora';
      title = 'Hora da soneca! 😴';
      subtitle = `Acordado há ${formatMinutes(awake)}. Olhe os sinais de sono: bocejo, esfregar os olhos, olhar parado. Até ${fmt(p.windowEnd)} é o melhor momento.`;
    } else {
      tone = 'passou';
      title = 'Já passou da janela de sono';
      subtitle = `Acordado há ${formatMinutes(awake)}. Bebê cansado demais pode chorar mais para dormir: luz baixa, colo e o som de "shhh" ajudam.`;
    }
  }

  const colors =
    tone === 'agora'
      ? 'from-[#7357E8] to-[#B9A4FF] text-white'
      : tone === 'passou'
        ? 'from-[#FFC49B] to-[#FF9EBE] text-[#3A2440]'
        : 'from-[#EDE7FF] to-[#FFEFF5] text-[#3A2440] dark:from-[#2B2147] dark:to-[#251B29] dark:text-[#FCEFF5]';

  return (
    <div className={`p-4 rounded-3xl bg-gradient-to-br ${colors} shadow-xs`}>
      <div className="flex items-start gap-3">
        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${tone === 'agora' ? 'bg-white/25' : 'bg-white/70 dark:bg-white/10'}`}>
          <MoonStar className={`w-5 h-5 ${tone === 'agora' ? 'text-white' : 'text-[#7357E8]'}`} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider opacity-75">Próxima soneca</p>
          <p className="font-serif font-bold text-base leading-snug">{title}</p>
          <p className="text-xs leading-relaxed mt-1 opacity-85">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          aria-label="Como funciona"
          className="p-1 opacity-70 cursor-pointer"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
      {showInfo && (
        <p className="mt-3 text-[11px] leading-relaxed opacity-80">
          É uma estimativa pela "janela de sono": o tempo que um bebê dessa idade costuma aguentar acordado sem ficar cansado
          demais. Cada bebê é único, então os sinais de sono dele valem mais que o relógio.
        </p>
      )}
    </div>
  );
};
