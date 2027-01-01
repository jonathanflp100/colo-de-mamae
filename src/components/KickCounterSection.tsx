import React, { useEffect, useRef, useState } from 'react';
import { Footprints, RotateCcw, Square, Trash2, AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { deleteKickSession, getKickSessions, KickSession, saveKickSession } from '../lib/localJournal';
import { showKindToast } from '../lib/kindMessages';

const GOAL = 10;
const LIMIT_MIN = 120;

const fmtClock = (secs: number) => {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

/**
 * Contador de movimentos do bebê: a mãe toca a cada movimento e vê quanto
 * tempo leva para sentir 10. Orientação comum a partir de 28 semanas.
 */
export const KickCounterSection: React.FC<{ week?: number }> = ({ week }) => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<KickSession[]>(() => getKickSessions(user?.id));
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const [reached10At, setReached10At] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [bump, setBump] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSessions(getKickSessions(user?.id));
  }, [user?.id]);

  useEffect(() => {
    if (startedAt) {
      timerRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startedAt]);

  const tap = () => {
    const now = Date.now();
    if (!startedAt) setStartedAt(now);
    const next = count + 1;
    setCount(next);
    setBump((b) => b + 1);
    if (next === GOAL && !reached10At) setReached10At(now);
    if ('vibrate' in navigator) navigator.vibrate?.(30);
  };

  const finish = () => {
    if (!startedAt) return;
    const end = Date.now();
    const session: KickSession = {
      id: String(end),
      startedAt: new Date(startedAt).toISOString(),
      endedAt: new Date(end).toISOString(),
      count,
      minutesTo10: reached10At ? Math.max(1, Math.round((reached10At - startedAt) / 60000)) : undefined,
    };
    setSessions(saveKickSession(user?.id, session));
    reset();
    showKindToast('chutes');
  };

  const reset = () => {
    setStartedAt(null);
    setCount(0);
    setReached10At(null);
    setElapsed(0);
  };

  const elapsedMin = elapsed / 60;
  const overLimit = startedAt !== null && count < GOAL && elapsedMin >= LIMIT_MIN;
  const progress = Math.min(1, count / GOAL);
  const r = 74;
  const circ = 2 * Math.PI * r;

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] shadow-xs text-center space-y-4">
        <div>
          <p className="font-serif font-bold text-lg text-[#3A2440] dark:text-[#FCEFF5]">Contador de chutes</p>
          <p className="text-xs text-[#3A2440]/65 dark:text-[#C4B1C6]">
            Deite de lado, num momento em que o bebê costuma se mexer, e toque a cada movimento.
          </p>
        </div>

        <button
          type="button"
          onClick={tap}
          className="relative mx-auto w-48 h-48 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition select-none"
          aria-label="Senti um movimento"
        >
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 170 170" aria-hidden="true">
            <circle cx="85" cy="85" r={r} fill="none" stroke="#FAD3E1" strokeWidth="10" />
            <circle
              cx="85"
              cy="85"
              r={r}
              fill="none"
              stroke="url(#kickGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ - progress * circ}
              style={{ transition: 'stroke-dashoffset 0.35s ease' }}
            />
            <defs>
              <linearGradient id="kickGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FF7AA2" />
                <stop offset="100%" stopColor="#C93468" />
              </linearGradient>
            </defs>
          </svg>
          <span className="w-36 h-36 rounded-full bg-gradient-to-br from-[#FF7AA2] to-[#C93468] text-white flex flex-col items-center justify-center shadow-lg">
            <Footprints key={bump} className={`w-7 h-7 mb-1 ${bump ? 'cdm-pop' : ''}`} />
            <span className="text-4xl font-bold leading-none">{count}</span>
            <span className="text-[10.5px] font-semibold mt-1 opacity-90 px-5 leading-tight text-center">{startedAt ? 'Toque a cada movimento' : 'Toque para começar'}</span>
          </span>
        </button>

        <div className="flex items-center justify-center gap-4 text-sm">
          <span className="font-mono font-bold text-[#3A2440] dark:text-[#FCEFF5]">{fmtClock(elapsed)}</span>
          <span className="text-[#8E7A93]">meta: {GOAL} movimentos</span>
        </div>

        {reached10At && startedAt && (
          <p className="text-sm font-semibold text-[#13806E] dark:text-[#7FD6C2] cdm-story-in">
            🎉 10 movimentos em {Math.max(1, Math.round((reached10At - startedAt) / 60000))} min! Pode encerrar a sessão.
          </p>
        )}

        {overLimit && (
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-left text-xs text-red-800 dark:text-red-200 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              Já se passaram 2 horas e você sentiu menos de 10 movimentos. <strong>Procure atendimento hoje</strong> (maternidade ou
              pronto-atendimento obstétrico) para avaliar o bebê. Não espere até amanhã.
            </p>
          </div>
        )}

        {startedAt && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={reset}
              className="py-2.5 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] text-[#3A2440] dark:text-[#EBD8E6] text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Recomeçar
            </button>
            <button
              type="button"
              onClick={finish}
              className="py-2.5 rounded-2xl bg-[#C93468] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Square className="w-4 h-4" /> Encerrar e salvar
            </button>
          </div>
        )}
      </div>

      <div className="p-4 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] text-xs text-[#116B5C] dark:text-[#B9EBDD] flex gap-2 leading-relaxed">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          {week !== undefined && week < 28 ? `Você está na semana ${week}. ` : ''}A partir de 28 semanas, é comum sentir 10 movimentos em
          até 2 horas. Mais importante que o número é o padrão do seu bebê:{' '}
          <strong>se ele estiver se mexendo menos que o normal, procure atendimento no mesmo dia.</strong>
        </p>
      </div>

      {sessions.length > 0 && (
        <div className="p-4 rounded-3xl bg-white dark:bg-[#251B29] border border-[#FAD3E1]/70 dark:border-[#3B2A3F] space-y-2">
          <p className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">Sessões anteriores</p>
          {sessions.slice(0, 10).map((s) => {
            const d = new Date(s.startedAt);
            const dur = Math.max(1, Math.round((new Date(s.endedAt).getTime() - d.getTime()) / 60000));
            return (
              <div key={s.id} className="flex items-center justify-between py-1.5 border-t border-[#FAD3E1]/50 dark:border-[#3B2A3F] first:border-0 text-xs">
                <div>
                  <p className="font-semibold text-[#3A2440] dark:text-[#FCEFF5]">
                    {d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })} às{' '}
                    {d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="text-[#8E7A93]">
                    {s.count} movimentos em {dur} min{s.minutesTo10 ? ` · 10 em ${s.minutesTo10} min` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSessions(deleteKickSession(user?.id, s.id))}
                  aria-label="Apagar sessão"
                  className="p-1.5 text-[#8E7A93] hover:text-[#C62841] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
