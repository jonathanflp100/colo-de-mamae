import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, Check, XCircle } from 'lucide-react';
import { buildDailyStories, DailyStory, getSeenStories, markStorySeen } from '../lib/dailyStories';

const STORY_MS = 7000;

const THEMES: Record<DailyStory['theme'], { bg: string; text: string; sub: string; ring: string }> = {
  rosa: { bg: 'linear-gradient(160deg,#FF7AA2 0%,#C93468 100%)', text: '#FFFFFF', sub: 'rgba(255,255,255,0.88)', ring: '#C93468' },
  pessego: { bg: 'linear-gradient(160deg,#FFC49B 0%,#FF7E8A 100%)', text: '#3A2440', sub: 'rgba(58,36,64,0.85)', ring: '#FF7E8A' },
  menta: { bg: 'linear-gradient(160deg,#5ED6BD 0%,#13806E 100%)', text: '#FFFFFF', sub: 'rgba(255,255,255,0.9)', ring: '#13806E' },
  lilas: { bg: 'linear-gradient(160deg,#B9A4FF 0%,#7357E8 100%)', text: '#FFFFFF', sub: 'rgba(255,255,255,0.9)', ring: '#7357E8' },
  noite: { bg: 'linear-gradient(160deg,#4A2C5E 0%,#1D1521 100%)', text: '#FFFFFF', sub: 'rgba(255,255,255,0.85)', ring: '#4A2C5E' },
};

interface Props {
  isMother: boolean;
  pregnancyWeek: number;
  babyWeek: number;
  babyName?: string | null;
}

/** Fileira de bolinhas "Histórias de hoje" + visualizador em tela cheia. */
export const DailyStories: React.FC<Props> = ({ isMother, pregnancyWeek, babyWeek, babyName }) => {
  const stories = useMemo(
    () => buildDailyStories({ isMother, pregnancyWeek, babyWeek, babyName }),
    [isMother, pregnancyWeek, babyWeek, babyName],
  );
  const [seen, setSeen] = useState<string[]>(() => getSeenStories());
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const allSeen = stories.every((s) => seen.includes(s.id));

  const open = (i: number) => setOpenIndex(i);
  const close = () => {
    setOpenIndex(null);
    setSeen(getSeenStories());
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h4 className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">Histórias de hoje</h4>
        {allSeen ? (
          <span className="text-[11px] font-semibold text-[#13806E] dark:text-[#7FD6C2]">Você viu tudo ✓ Amanhã tem mais</span>
        ) : (
          <span className="text-[11px] font-semibold text-[#C93468] dark:text-[#FF8FB3]">Novas hoje</span>
        )}
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 no-scrollbar">
        {stories.map((s, i) => {
          const isSeen = seen.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => open(i)}
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition"
              aria-label={`Abrir história: ${s.eyebrow}`}
            >
              <span
                className="p-[3px] rounded-full"
                style={{
                  background: isSeen ? '#DCC9DD' : 'conic-gradient(#FF7AA2,#C93468,#7357E8,#5ED6BD,#FF7AA2)',
                }}
              >
                <span className="block p-[2px] rounded-full bg-[#FFF6F9] dark:bg-[#150F18]">
                  <span
                    className="w-14 h-14 rounded-full flex items-center justify-center overflow-hidden"
                    style={{ background: THEMES[s.theme].bg }}
                  >
                    {s.image ? (
                      <img src={s.image} alt="" className="w-10 h-10" draggable={false} />
                    ) : (
                      <span className="text-2xl">{s.emoji}</span>
                    )}
                  </span>
                </span>
              </span>
              <span className={`text-[11px] font-semibold ${isSeen ? 'text-[#8E7A93]' : 'text-[#3A2440] dark:text-[#FCEFF5]'}`}>
                {s.label}
              </span>
            </button>
          );
        })}
      </div>

      {openIndex !== null && (
        <StoryViewer stories={stories} startIndex={openIndex} onClose={close} />
      )}
    </div>
  );
};

const StoryViewer: React.FC<{ stories: DailyStory[]; startIndex: number; onClose: () => void }> = ({
  stories,
  startIndex,
  onClose,
}) => {
  const [index, setIndex] = useState(startIndex);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [answer, setAnswer] = useState<boolean | null>(null);
  const startRef = useRef<number>(performance.now());
  const elapsedRef = useRef(0);

  const story = stories[index];
  const theme = THEMES[story.theme];
  // No "Mito ou verdade?" a história espera a resposta antes de correr
  const waitingAnswer = story.kind === 'mito' && answer === null;

  const next = useCallback(() => {
    if (index < stories.length - 1) setIndex((i) => i + 1);
    else onClose();
  }, [index, stories.length, onClose]);

  const prev = () => {
    if (index > 0) setIndex((i) => i - 1);
    else {
      elapsedRef.current = 0;
      setProgress(0);
    }
  };

  useEffect(() => {
    markStorySeen(story.id);
    setAnswer(null);
    elapsedRef.current = 0;
    startRef.current = performance.now();
    setProgress(0);
  }, [story.id]);

  useEffect(() => {
    if (paused || waitingAnswer) return;
    startRef.current = performance.now() - elapsedRef.current;
    let raf = 0;
    const tick = (now: number) => {
      elapsedRef.current = now - startRef.current;
      const p = Math.min(1, elapsedRef.current / STORY_MS);
      setProgress(p);
      if (p >= 1) next();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, waitingAnswer, next, story.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev();
    else next();
  };

  const correct = story.myth && answer !== null ? answer === story.myth.truth : null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center" role="dialog" aria-modal="true">
      <div
        className="relative w-full h-full sm:h-[92vh] sm:max-w-sm sm:rounded-3xl overflow-hidden select-none"
        style={{ background: theme.bg, color: theme.text }}
      >
        {/* Barrinhas de progresso */}
        <div className="absolute top-0 inset-x-0 p-3 pt-[max(12px,env(safe-area-inset-top))] flex gap-1 z-20">
          {stories.map((s, i) => (
            <div key={s.id} className="h-[3px] flex-1 rounded-full bg-white/35 overflow-hidden">
              <div
                className="h-full bg-white"
                style={{ width: `${i < index ? 100 : i === index ? progress * 100 : 0}%` }}
              />
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-7 right-3 z-30 w-10 h-10 rounded-full flex items-center justify-center bg-black/15 cursor-pointer"
          style={{ marginTop: 'env(safe-area-inset-top)' }}
        >
          <X className="w-5 h-5" style={{ color: theme.text }} />
        </button>

        {/* Área de toque: esquerda volta, direita avança; segurar pausa */}
        <div
          className="absolute inset-0 z-10"
          onClick={waitingAnswer ? undefined : handleTap}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        />

        <div key={story.id} className="relative z-[15] h-full flex flex-col justify-center px-7 pb-16 pt-20 cdm-story-in pointer-events-none">
          <p className="text-xs font-bold uppercase tracking-[0.18em] mb-4" style={{ color: theme.sub }}>
            {story.eyebrow}
          </p>

          {story.image ? (
            <img src={story.image} alt="" className="w-36 h-36 mb-6 cdm-float drop-shadow-[0_12px_18px_rgba(0,0,0,0.18)]" draggable={false} />
          ) : (
            <div className="text-6xl mb-6">{story.emoji}</div>
          )}

          <h2 className={`font-serif font-bold leading-tight mb-4 ${story.kind === 'carinho' ? 'text-3xl italic' : 'text-[28px]'}`}>
            {story.kind === 'carinho' ? `“${story.title}”` : story.title}
          </h2>

          {story.kind === 'mito' && story.myth ? (
            answer === null ? (
              <div className="grid grid-cols-2 gap-3 mt-2 pointer-events-auto relative z-20">
                <button
                  type="button"
                  onClick={() => setAnswer(false)}
                  className="py-4 rounded-2xl bg-white/20 border-2 border-white/60 font-bold text-lg cursor-pointer active:scale-95 transition"
                >
                  Mito
                </button>
                <button
                  type="button"
                  onClick={() => setAnswer(true)}
                  className="py-4 rounded-2xl bg-white text-[#7357E8] font-bold text-lg cursor-pointer active:scale-95 transition"
                >
                  Verdade
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/95 text-[#3A2440] p-4 shadow-lg cdm-pop">
                <p className="flex items-center gap-2 font-bold mb-1.5">
                  {correct ? (
                    <Check className="w-5 h-5 text-[#13806E]" />
                  ) : (
                    <XCircle className="w-5 h-5 text-[#C62841]" />
                  )}
                  {correct ? 'Acertou!' : 'Quase!'} É {story.myth.truth ? 'verdade' : 'mito'}.
                </p>
                <p className="text-sm leading-relaxed">{story.myth.explain}</p>
              </div>
            )
          ) : (
            <p className="text-lg leading-relaxed" style={{ color: theme.sub }}>
              {story.body}
            </p>
          )}
        </div>

        <p className="absolute bottom-0 inset-x-0 z-20 text-center text-[11px] pb-[max(16px,env(safe-area-inset-bottom))]" style={{ color: theme.sub }}>
          Colo de Mãe · conteúdo informativo, não substitui a consulta
        </p>
      </div>
    </div>
  );
};
