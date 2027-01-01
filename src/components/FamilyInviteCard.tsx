import React, { useEffect, useState } from 'react';
import { Users, Share2, Copy, Check } from 'lucide-react';
import { dataService } from '../data/dataService';
import { useAuth } from '../hooks/useAuth';
import { APP_NAME } from '../config/constants';

/**
 * "Convidar quem me ajuda": mostra o código da família para o parceiro(a)
 * registrar mamadas, fraldas e sono junto com a mãe.
 */
export const FamilyInviteCard: React.FC = () => {
  const { profile } = useAuth();
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    if (profile?.family_id) {
      dataService.getFamily(profile.family_id).then((family) => {
        if (active) setCode(family?.invite_code || null);
      });
    }
    return () => {
      active = false;
    };
  }, [profile?.family_id]);

  if (!code || profile?.role === 'ajudante') return null;

  const message = `Entre no ${APP_NAME} para registrarmos juntos as mamadas, fraldas e o sono do bebê. Crie sua conta e use o código de convite: ${code}`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: APP_NAME, text: message });
        return;
      } catch {
        // cancelado: cai para copiar
      }
    }
    await handleCopy();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // sem permissão de área de transferência
    }
  };

  return (
    <div className="p-4 rounded-3xl bg-[#E3F7F2] dark:bg-[#1F2620] border border-[#13806E]/20 flex items-center gap-3">
      <div className="w-11 h-11 rounded-2xl bg-white dark:bg-[#2A3328] text-[#13806E] flex items-center justify-center shrink-0">
        <Users className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-serif font-bold text-sm text-[#3A2440] dark:text-[#FCEFF5]">Convidar quem me ajuda</p>
        <p className="text-[11px] text-[#3A2440]/70 dark:text-[#8E7A93] leading-snug">
          Código da família: <strong className="tracking-widest text-[#13806E]">{code}</strong>
        </p>
      </div>
      <button
        onClick={handleCopy}
        aria-label="Copiar código"
        className="w-10 h-10 rounded-xl bg-white dark:bg-[#2A3328] text-[#13806E] flex items-center justify-center active:scale-95 transition cursor-pointer"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </button>
      <button
        onClick={handleShare}
        aria-label="Compartilhar convite"
        className="w-10 h-10 rounded-xl bg-[#13806E] text-white flex items-center justify-center active:scale-95 transition cursor-pointer"
      >
        <Share2 className="w-4 h-4" />
      </button>
    </div>
  );
};
