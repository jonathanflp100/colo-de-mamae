/**
 * Histórias do dia (formato Stories).
 *
 * Monta de 4 a 5 cards por dia, iguais o dia inteiro e diferentes a cada dia,
 * a partir do conteúdo que o app já tem (semanas da gestação, semanas do bebê,
 * carinho do dia) mais o "Mito ou verdade?". Não usa servidor nem internet.
 */
import weeksPt from '../content/weeks.pt.json';
import babyWeeksPt from '../content/babyWeeks.pt.json';
import dailyCarePt from '../content/dailyCare.pt.json';
import myths from '../content/mythsOrTruth.pt.json';
import { fruitImageFor, BABY_3D_IMAGE } from './weekImages';

export type StoryKind = 'bebe' | 'corpo' | 'dica' | 'mito' | 'carinho';

export interface DailyStory {
  id: string;
  kind: StoryKind;
  label: string; // título curto da bolinha
  eyebrow: string; // texto pequeno em cima
  title: string;
  body: string;
  image?: string | null;
  emoji?: string;
  myth?: { claim: string; truth: boolean; explain: string };
  theme: 'rosa' | 'menta' | 'lilas' | 'pessego' | 'noite';
}

interface Myth {
  claim: string;
  truth: boolean;
  explain: string;
}

/** Número do dia (muda à meia-noite, igual para todas as mães). */
export function dayNumber(date = new Date()): number {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date.getTime() - start.getTime()) / 86400000) + date.getFullYear() * 400;
}

export function todayKey(date = new Date()): string {
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${m}-${d}`;
}

function pick<T>(list: T[], seed: number): T {
  return list[Math.abs(seed) % list.length];
}

export function buildDailyStories(opts: {
  isMother: boolean;
  pregnancyWeek: number;
  babyWeek: number;
  babyName?: string | null;
  date?: Date;
}): DailyStory[] {
  const day = dayNumber(opts.date);
  const affirmation = pick(dailyCarePt as string[], day);

  if (!opts.isMother) {
    const week = Math.max(1, Math.min(40, opts.pregnancyWeek));
    const w = (weeksPt as any[]).find((x) => x.week === week) ?? (weeksPt as any[])[0];
    const myth = pick(myths.gestante as Myth[], day);
    return [
      {
        id: 'bebe',
        kind: 'bebe',
        label: 'Bebê',
        eyebrow: `Semana ${week}`,
        title: `Seu bebê está do tamanho de ${w.fruit}`,
        body: `${w.baby}${w.size ? ` Ele tem cerca de ${w.size}.` : ''}`,
        image: fruitImageFor(w.emoji),
        emoji: w.emoji,
        theme: 'rosa',
      },
      {
        id: 'corpo',
        kind: 'corpo',
        label: 'Você',
        eyebrow: 'Seu corpo esta semana',
        title: 'O que pode acontecer com você',
        body: w.mother,
        emoji: '🤰',
        theme: 'pessego',
      },
      {
        id: 'dica',
        kind: 'dica',
        label: 'Dica',
        eyebrow: 'Dica da semana',
        title: 'Para facilitar sua semana',
        body: w.tip,
        emoji: '💡',
        theme: 'menta',
      },
      {
        id: 'mito',
        kind: 'mito',
        label: 'Mito?',
        eyebrow: 'Mito ou verdade?',
        title: myth.claim,
        body: myth.explain,
        myth,
        emoji: '🤔',
        theme: 'lilas',
      },
      {
        id: 'carinho',
        kind: 'carinho',
        label: 'Carinho',
        eyebrow: 'Carinho do dia',
        title: affirmation,
        body: 'Guarde esta frase com você hoje. 💛',
        emoji: '💗',
        theme: 'noite',
      },
    ];
  }

  // Fase mãe: usa a semana de vida mais próxima que tiver conteúdo
  const week = Math.max(0, Math.min(52, opts.babyWeek));
  const list = (babyWeeksPt as any[]).slice().sort((a, b) => a.week - b.week);
  const bw = list.filter((x) => x.week <= week).pop() ?? list[0];
  const myth = pick(myths.mae as Myth[], day);
  const name = opts.babyName?.trim() || 'seu bebê';
  return [
    {
      id: 'bebe',
      kind: 'bebe',
      label: 'Bebê',
      eyebrow: week === 0 ? 'Primeiros dias' : `${week} ${week === 1 ? 'semana' : 'semanas'} de vida`,
      title: bw.title,
      body: bw.development,
      image: BABY_3D_IMAGE,
      emoji: '👶',
      theme: 'rosa',
    },
    {
      id: 'dica',
      kind: 'dica',
      label: 'Dica',
      eyebrow: `Para cuidar de ${name}`,
      title: 'Dica da fase',
      body: bw.tip,
      emoji: '💡',
      theme: 'menta',
    },
    {
      id: 'mito',
      kind: 'mito',
      label: 'Mito?',
      eyebrow: 'Mito ou verdade?',
      title: myth.claim,
      body: myth.explain,
      myth,
      emoji: '🤔',
      theme: 'lilas',
    },
    {
      id: 'carinho',
      kind: 'carinho',
      label: 'Carinho',
      eyebrow: 'Carinho do dia',
      title: affirmation,
      body: 'Cuidar de você também é cuidar do bebê. 💛',
      emoji: '💗',
      theme: 'noite',
    },
  ];
}

// ---------------------------------------------------------------------------
// Quais histórias de hoje ela já viu (só no aparelho)
// ---------------------------------------------------------------------------

const SEEN_KEY = 'colodemae_stories_seen';

export function getSeenStories(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) || '{}');
    return raw.day === todayKey() && Array.isArray(raw.ids) ? raw.ids : [];
  } catch {
    return [];
  }
}

export function markStorySeen(id: string) {
  const ids = new Set(getSeenStories());
  ids.add(id);
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ day: todayKey(), ids: [...ids] }));
  } catch {
    // sem armazenamento
  }
}
