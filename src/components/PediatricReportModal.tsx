import React, { useMemo, useState } from 'react';
import { X, Printer, Share2, Stethoscope, AlertTriangle } from 'lucide-react';
import { Diaper, Feeding, Sleep } from '../data/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  feedings: Feeding[];
  diapers: Diaper[];
  sleeps: Sleep[];
  babyName?: string | null;
  birthDate?: string | null;
}

interface DayRow {
  key: string;
  label: string;
  feeds: number;
  breastMin: number;
  bottles: number;
  bottleMl: number;
  xixi: number;
  coco: number;
  sleepMin: number;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const minutesBetween = (a: string, b?: string | null) =>
  b ? Math.max(0, (new Date(b).getTime() - new Date(a).getTime()) / 60000) : 0;
const hm = (mins: number) => `${Math.floor(mins / 60)}h${String(Math.round(mins % 60)).padStart(2, '0')}`;

const COLOR_LABEL: Record<string, string> = {
  amarelo: 'amarelo',
  verde: 'verde',
  marrom: 'marrom',
  preto: 'preto',
  branco_cinza: 'branco/cinza',
  com_sangue: 'com sangue',
};

/** Resumo dos últimos dias para levar (ou mandar) ao pediatra. */
export const PediatricReportModal: React.FC<Props> = ({ isOpen, onClose, feedings, diapers, sleeps, babyName, birthDate }) => {
  const [days, setDays] = useState<7 | 14>(7);
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const rows: DayRow[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      rows.push({
        key: dayKey(d),
        label: d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' }),
        feeds: 0,
        breastMin: 0,
        bottles: 0,
        bottleMl: 0,
        xixi: 0,
        coco: 0,
        sleepMin: 0,
      });
    }
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const since = new Date(today);
    since.setDate(since.getDate() - (days - 1));

    feedings.forEach((f) => {
      const d = new Date(f.started_at);
      const r = byKey.get(dayKey(d));
      if (!r) return;
      r.feeds++;
      if (f.side === 'mamadeira') {
        r.bottles++;
        r.bottleMl += f.amount_ml || 0;
      } else r.breastMin += minutesBetween(f.started_at, f.ended_at);
    });
    const alerts: string[] = [];
    diapers.forEach((dp) => {
      const d = new Date(dp.at);
      const r = byKey.get(dayKey(d));
      if (!r) return;
      if (dp.kind === 'xixi' || dp.kind === 'ambos') r.xixi++;
      if (dp.kind === 'coco' || dp.kind === 'ambos') r.coco++;
      if (dp.color === 'branco_cinza' || dp.color === 'com_sangue' || dp.color === 'preto') {
        alerts.push(`${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}: cocô ${COLOR_LABEL[dp.color]}`);
      }
    });
    sleeps.forEach((s) => {
      const r = byKey.get(dayKey(new Date(s.started_at)));
      if (r) r.sleepMin += minutesBetween(s.started_at, s.ended_at);
    });

    const filled = rows.filter((r) => r.feeds || r.xixi || r.coco || r.sleepMin);
    const n = Math.max(1, filled.length);
    const avg = {
      feeds: filled.reduce((a, r) => a + r.feeds, 0) / n,
      xixi: filled.reduce((a, r) => a + r.xixi, 0) / n,
      coco: filled.reduce((a, r) => a + r.coco, 0) / n,
      sleepMin: filled.reduce((a, r) => a + r.sleepMin, 0) / n,
    };
    return { rows, alerts, avg, daysWithData: filled.length, since };
  }, [feedings, diapers, sleeps, days]);

  if (!isOpen) return null;

  const name = babyName?.trim() || 'Bebê';
  const birth = birthDate ? new Date(birthDate.slice(0, 10) + 'T12:00:00').toLocaleDateString('pt-BR') : null;

  const shareText = () => {
    const lines = [
      `Resumo de ${name} — últimos ${days} dias`,
      birth ? `Nascimento: ${birth}` : '',
      `Média por dia: ${report.avg.feeds.toFixed(1)} mamadas, ${report.avg.xixi.toFixed(1)} fraldas de xixi, ${report.avg.coco.toFixed(1)} de cocô, ${hm(report.avg.sleepMin)} de sono.`,
      '',
      ...report.rows.map(
        (r) =>
          `${r.label}: ${r.feeds} mamadas${r.bottleMl ? ` (${r.bottleMl} ml na mamadeira)` : ''}, xixi ${r.xixi}, cocô ${r.coco}, sono ${hm(r.sleepMin)}`,
      ),
      report.alerts.length ? `\nAtenção: ${report.alerts.join('; ')}` : '',
      '\nGerado pelo app Colo de Mãe',
    ];
    return lines.filter((l) => l !== '').join('\n');
  };

  const handleShare = async () => {
    const text = shareText();
    try {
      if (navigator.share) await navigator.share({ title: `Resumo de ${name}`, text });
      else {
        await navigator.clipboard.writeText(text);
        alertCopied();
      }
    } catch {
      // a mãe cancelou o compartilhamento
    }
  };
  const alertCopied = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true">
      <div className="cdm-print-area w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#251B29] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 cdm-no-print">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#13806E] flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </span>
            <div>
              <p className="font-serif font-bold text-[#3A2440] dark:text-[#FCEFF5]">Relatório para o pediatra</p>
              <p className="text-[11px] text-[#3A2440]/60 dark:text-[#C4B1C6]">Leve na consulta ou mande pelo WhatsApp</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 cursor-pointer">
            <X className="w-5 h-5 text-[#3A2440]/60 dark:text-[#C4B1C6]" />
          </button>
        </div>

        <div className="flex gap-2 cdm-no-print">
          {[7, 14].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d as 7 | 14)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                days === d ? 'bg-[#C93468] text-white' : 'bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] dark:text-[#FF8FB3]'
              }`}
            >
              Últimos {d} dias
            </button>
          ))}
        </div>

        {/* Conteúdo que vai para o PDF */}
        <div className="space-y-3 text-[#3A2440] dark:text-[#FCEFF5]">
          <div>
            <p className="font-serif text-xl font-bold">{name}</p>
            <p className="text-xs opacity-70">
              {birth ? `Nascimento: ${birth} · ` : ''}Período: {report.since.toLocaleDateString('pt-BR')} a {new Date().toLocaleDateString('pt-BR')}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[
              ['Mamadas/dia', report.avg.feeds.toFixed(1)],
              ['Xixi/dia', report.avg.xixi.toFixed(1)],
              ['Cocô/dia', report.avg.coco.toFixed(1)],
              ['Sono/dia', hm(report.avg.sleepMin)],
            ].map(([label, value]) => (
              <div key={label} className="p-2 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521] border border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
                <p className="text-lg font-bold text-[#C93468] dark:text-[#FF8FB3]">{value}</p>
                <p className="text-[10px] opacity-70">{label}</p>
              </div>
            ))}
          </div>
          <p className="text-[11px] opacity-60">
            {report.daysWithData === 0
              ? 'Ainda não há registros neste período.'
              : report.daysWithData === 1
                ? 'Média do único dia com registros.'
                : `Médias dos ${report.daysWithData} dias com registros.`}
          </p>

          {report.alerts.length > 0 && (
            <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200">
              <p className="font-bold flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-4 h-4" /> Cores de cocô para mostrar ao pediatra
              </p>
              {report.alerts.map((a) => (
                <p key={a}>• {a}</p>
              ))}
            </div>
          )}

          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide opacity-60">
                <th className="py-1.5 pr-1">Dia</th>
                <th className="py-1.5 px-1 text-center">Mamadas</th>
                <th className="py-1.5 px-1 text-center">Peito</th>
                <th className="py-1.5 px-1 text-center">Mamad.</th>
                <th className="py-1.5 px-1 text-center">Xixi</th>
                <th className="py-1.5 px-1 text-center">Cocô</th>
                <th className="py-1.5 pl-1 text-right">Sono</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={r.key} className="border-t border-[#FAD3E1]/60 dark:border-[#3B2A3F]">
                  <td className="py-1.5 pr-1 capitalize">{r.label}</td>
                  <td className="py-1.5 px-1 text-center font-semibold">{r.feeds}</td>
                  <td className="py-1.5 px-1 text-center">{r.breastMin ? hm(r.breastMin) : '–'}</td>
                  <td className="py-1.5 px-1 text-center">{r.bottleMl ? `${r.bottleMl} ml` : '–'}</td>
                  <td className="py-1.5 px-1 text-center">{r.xixi}</td>
                  <td className="py-1.5 px-1 text-center">{r.coco}</td>
                  <td className="py-1.5 pl-1 text-right">{r.sleepMin ? hm(r.sleepMin) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[10px] opacity-60">
            Registrado pela família no app Colo de Mãe. Os dados dependem do que foi anotado e não substituem a avaliação médica.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 cdm-no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="py-3 rounded-2xl bg-[#C93468] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
          >
            <Printer className="w-4 h-4" /> Salvar PDF
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="py-3 rounded-2xl bg-[#E3F7F2] dark:bg-[#10302A] text-[#116B5C] dark:text-[#B9EBDD] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 transition"
          >
            <Share2 className="w-4 h-4" /> {copied ? 'Copiado!' : 'Enviar resumo'}
          </button>
        </div>
      </div>
    </div>
  );
};
