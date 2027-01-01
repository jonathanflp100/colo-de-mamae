/**
 * Diário guardado no próprio aparelho: humor do dia (com a sequência de dias
 * seguidos) e sessões do contador de chutes. Fica separado por usuária.
 */
import { todayKey } from './dailyStories';

export type MoodValue = 'otima' | 'bem' | 'mais_ou_menos' | 'cansada' | 'dificil';

export const MOODS: { value: MoodValue; emoji: string; label: string }[] = [
  { value: 'otima', emoji: '😄', label: 'Ótima' },
  { value: 'bem', emoji: '🙂', label: 'Bem' },
  { value: 'mais_ou_menos', emoji: '😐', label: 'Mais ou menos' },
  { value: 'cansada', emoji: '😴', label: 'Cansada' },
  { value: 'dificil', emoji: '😢', label: 'Difícil' },
];

const moodKey = (userId?: string | null) => `colodemae_mood_${userId || 'local'}`;
const kicksKey = (userId?: string | null) => `colodemae_kicks_${userId || 'local'}`;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // sem espaço
  }
}

// ---------------- Humor ----------------

export type MoodLog = Record<string, MoodValue>; // 'AAAA-MM-DD' -> humor

export function getMoodLog(userId?: string | null): MoodLog {
  return read<MoodLog>(moodKey(userId), {});
}

export function saveMood(userId: string | null | undefined, mood: MoodValue): MoodLog {
  const log = getMoodLog(userId);
  log[todayKey()] = mood;
  // guarda só os últimos 400 dias
  const keys = Object.keys(log).sort();
  while (keys.length > 400) delete log[keys.shift()!];
  write(moodKey(userId), log);
  return log;
}

/** Dias seguidos com check-in (conta até hoje, ou até ontem se hoje ainda não fez). */
export function moodStreak(log: MoodLog, now = new Date()): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!log[todayKey(d)]) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (log[todayKey(d)]) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function lastDays(log: MoodLog, count = 7, now = new Date()): { key: string; label: string; mood?: MoodValue }[] {
  const out = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    out.push({
      key: todayKey(d),
      label: d.toLocaleDateString('pt-BR', { weekday: 'narrow' }).toUpperCase(),
      mood: log[todayKey(d)],
    });
  }
  return out;
}

// ---------------- Chutes ----------------

export interface KickSession {
  id: string;
  startedAt: string;
  endedAt: string;
  count: number;
  /** minutos até chegar a 10 movimentos (se chegou) */
  minutesTo10?: number;
}

export function getKickSessions(userId?: string | null): KickSession[] {
  return read<KickSession[]>(kicksKey(userId), []);
}

export function saveKickSession(userId: string | null | undefined, session: KickSession): KickSession[] {
  const list = [session, ...getKickSessions(userId)].slice(0, 60);
  write(kicksKey(userId), list);
  return list;
}

export function deleteKickSession(userId: string | null | undefined, id: string): KickSession[] {
  const list = getKickSessions(userId).filter((s) => s.id !== id);
  write(kicksKey(userId), list);
  return list;
}
