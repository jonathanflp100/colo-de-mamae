import React, { useEffect, useState } from 'react';
import { Gift, Sparkles } from 'lucide-react';
import { dataService } from '../data/dataService';
import { Profile } from '../data/types';
import { SALES_URL } from '../config/constants';
import { getMoodLog } from '../lib/localJournal';

const RENEW_WINDOW_DAYS = 30;

/**
 * Aparece nos últimos 30 dias de acesso: mostra tudo o que a mãe já guardou
 * no app (o que ela perderia) e o botão de renovar.
 */
export const RenewalCard: React.FC<{ profile: Profile | null }> = ({ profile }) => {
  const [stats, setStats] = useState<{ memories: number; logs: number; moods: number } | null>(null);

  const until = profile?.access_until ? new Date(profile.access_until) : null;
  const daysLeft = until ? Math.ceil((until.getTime() - Date.now()) / 86400000) : null;
  const show = Boolean(profile && !profile.is_admin && profile.role !== 'ajudante' && daysLeft !== null && daysLeft <= RENEW_WINDOW_DAYS && daysLeft >= 0);

  useEffect(() => {
    if (!show || !profile) return;
    let alive = true;
    (async () => {
      try {
        const familyId = profile.family_id || '';
        const [milestones, letters, feedings, diapers, sleeps] = await Promise.all([
          dataService.getMilestones(profile.id),
          dataService.getLetters(profile.id),
          familyId ? dataService.getFeedings(familyId) : Promise.resolve([]),
          familyId ? dataService.getDiapers(familyId) : Promise.resolve([]),
          familyId ? dataService.getSleeps(familyId) : Promise.resolve([]),
        ]);
        if (!alive) return;
        setStats({
          memories: milestones.length + letters.length,
          logs: feedings.length + diapers.length + sleeps.length,
          moods: Object.keys(getMoodLog(profile.id)).length,
        });
      } catch {
        if (alive) setStats({ memories: 0, logs: 0, moods: 0 });
      }
    })();
    return () => {
      alive = false;
    };
  }, [show, profile?.id, profile?.family_id]);

  if (!show) return null;

  const items = stats
    ? [
        stats.memories > 0 && `${stats.memories} ${stats.memories === 1 ? 'memória e carta guardada' : 'memórias e cartas guardadas'}`,
        stats.logs > 0 && `${stats.logs} registros de mamadas, fraldas e sono`,
        stats.moods > 0 && `${stats.moods} dias de diário do humor`,
      ].filter(Boolean)
    : [];

  return (
    <div className="p-5 rounded-3xl bg-gradient-to-br from-[#3A2440] to-[#7A1B40] text-white shadow-md space-y-3">
      <div className="flex items-center gap-2">
        <Gift className="w-5 h-5 text-[#FF9EBE]" />
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF9EBE]">
          {daysLeft === 0 ? 'Seu acesso termina hoje' : `Faltam ${daysLeft} ${daysLeft === 1 ? 'dia' : 'dias'} do seu acesso`}
        </p>
      </div>
      <p className="font-serif text-xl font-bold leading-snug">Continue com a sua turma por mais um ano 💗</p>
      {items.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs text-white/80">Tudo o que você já construiu aqui:</p>
          {items.map((t) => (
            <p key={t as string} className="text-sm flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#FF9EBE] shrink-0" /> {t}
            </p>
          ))}
        </div>
      )}
      <a
        href={SALES_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full py-3 rounded-2xl bg-white text-[#C93468] text-center font-bold text-sm active:scale-95 transition"
      >
        Renovar meu acesso
      </a>
      <p className="text-[10px] text-white/70 text-center">Use o mesmo e-mail da compra para tudo continuar no lugar.</p>
    </div>
  );
};
