/**
 * Previsão da próxima soneca pela "janela de sono" (tempo que o bebê aguenta
 * acordado sem ficar cansado demais), conforme a idade. É uma estimativa a
 * partir das faixas usadas por especialistas em sono infantil; os sinais de
 * sono do bebê (bocejo, esfregar os olhos, olhar parado) valem mais.
 */
import { Sleep } from '../data/types';

/** [até X dias de vida, mínimo e máximo acordado em minutos] */
const WAKE_WINDOWS: [number, number, number][] = [
  [28, 35, 60],
  [56, 45, 80],
  [84, 60, 90],
  [120, 75, 120],
  [180, 105, 150],
  [240, 120, 180],
  [300, 150, 210],
  [365, 180, 240],
  [540, 240, 330],
  [Infinity, 300, 360],
];

export function wakeWindowFor(ageDays: number): { min: number; max: number } {
  const row = WAKE_WINDOWS.find(([limit]) => ageDays < limit) ?? WAKE_WINDOWS[WAKE_WINDOWS.length - 1];
  return { min: row[1], max: row[2] };
}

export interface NapPrediction {
  state: 'sem_dados' | 'dormindo' | 'previsao';
  /** Quando está dormindo: desde quando. */
  sleepingSince?: Date;
  /** Quando está acordado: desde quando. */
  awakeSince?: Date;
  windowStart?: Date;
  windowEnd?: Date;
  /** 'cedo' = ainda não é hora; 'agora' = dentro da janela; 'passou' = já passou do ideal */
  timing?: 'cedo' | 'agora' | 'passou';
  wake: { min: number; max: number };
}

export function predictNextNap(sleeps: Sleep[], ageDays: number, now = new Date()): NapPrediction {
  const wake = wakeWindowFor(ageDays);
  const sorted = [...sleeps].sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime());
  const last = sorted[0];
  if (!last) return { state: 'sem_dados', wake };
  if (!last.ended_at) return { state: 'dormindo', sleepingSince: new Date(last.started_at), wake };

  const awakeSince = new Date(last.ended_at);
  // Registro muito antigo (mais de 12 h): não dá para prever com segurança
  if (now.getTime() - awakeSince.getTime() > 12 * 3600 * 1000) return { state: 'sem_dados', wake };

  const windowStart = new Date(awakeSince.getTime() + wake.min * 60000);
  const windowEnd = new Date(awakeSince.getTime() + wake.max * 60000);
  const timing = now < windowStart ? 'cedo' : now <= windowEnd ? 'agora' : 'passou';
  return { state: 'previsao', awakeSince, windowStart, windowEnd, timing, wake };
}

export function ageInDays(birthDate?: string | null, now = new Date()): number {
  if (!birthDate) return 30;
  const [y, m, d] = birthDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return 30;
  const birth = new Date(y, m - 1, d, 12);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  return Math.max(0, Math.round((today.getTime() - birth.getTime()) / 86400000));
}

export function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}
