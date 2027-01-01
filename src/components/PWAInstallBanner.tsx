import React, { useState } from 'react';
import { Download, X, Share, PlusSquare, MoreVertical, Copy, Check, ShieldCheck, WifiOff, Smartphone } from 'lucide-react';
import { usePWAInstall, InstallPlatform } from '../hooks/usePWAInstall';
import { AppMark } from './AppLogo';

const DISMISS_KEY = 'colodemae_install_dismissed_at';
const DISMISS_DAYS = 3;

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return Date.now() - at < DISMISS_DAYS * 86400000;
  } catch {
    return false;
  }
}

const SCREENS = [1, 2, 3, 4, 5].map((n) => `/screenshots/tela-${n}.webp`);

/** Faixa "Instale o app" + ficha no estilo loja de aplicativos. */
export const PWAInstallBanner: React.FC = () => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(recentlyDismissed);
  const [sheetOpen, setSheetOpen] = useState(false);

  if (isInstalled || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // sem armazenamento
    }
  };

  return (
    <>
      <div className="mx-4 my-2 p-3 bg-white dark:bg-[#251B29] rounded-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] shadow-sm flex items-center justify-between gap-3 text-xs">
        <button type="button" onClick={() => setSheetOpen(true)} className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer">
          <AppMark className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <p className="font-bold text-[#3A2440] dark:text-[#FCEFF5] truncate">Colo de Mãe no seu celular</p>
            <p className="text-[11px] text-[#3A2440]/65 dark:text-[#C4B1C6] truncate">Ícone na tela inicial, abre como aplicativo</p>
          </div>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={async () => {
              // No Chrome do Android/computador abre direto a janela oficial de instalação (com os prints)
              if (isInstallable) await install();
              else setSheetOpen(true);
            }}
            className="px-3.5 py-2 bg-[#C93468] hover:bg-[#A2244F] text-white font-bold rounded-full text-xs flex items-center gap-1 transition active:scale-95 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Instalar
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Agora não"
            className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#3A2440]/50 dark:text-[#EBD8E6]/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {sheetOpen && (
        <InstallSheet
          platform={platform}
          canPrompt={isInstallable}
          onInstall={async () => {
            const ok = await install();
            if (ok) setSheetOpen(false);
          }}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </>
  );
};

const Step: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => (
  <div className="flex items-start gap-3 p-3 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D1521]">
    <span className="w-6 h-6 rounded-full bg-[#C93468] text-white flex items-center justify-center shrink-0 font-bold text-[11px]">{n}</span>
    <span className="text-[13px] leading-snug text-[#3A2440] dark:text-[#EBD8E6] pt-0.5">{children}</span>
  </div>
);

const Kbd: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md bg-white dark:bg-[#35233A] border border-[#FAD3E1] dark:border-[#48324A] font-semibold text-[12px] align-middle">
    {children}
  </span>
);

const InstallSheet: React.FC<{
  platform: InstallPlatform;
  canPrompt: boolean;
  onInstall: () => void;
  onClose: () => void;
}> = ({ platform, canPrompt, onInstall, onClose }) => {
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // sem permissão
    }
  };

  return (
    <div className="fixed inset-0 z-[65] bg-black/55 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" onClick={onClose}>
      <div
        className="w-full max-w-md max-h-[94vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#251B29] pb-[max(20px,env(safe-area-inset-bottom))] cdm-story-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-[#DCC9DD] dark:bg-[#48324A] mx-auto mt-2.5 sm:hidden" />

        {/* Cabeçalho estilo loja */}
        <div className="flex items-start gap-4 p-5 pb-3">
          <AppMark className="w-[76px] h-[76px] shrink-0 drop-shadow-[0_8px_16px_rgba(201,52,104,0.3)]" />
          <div className="flex-1 min-w-0">
            <p className="font-serif text-xl font-bold text-[#3A2440] dark:text-[#FCEFF5] leading-tight">Colo de Mãe</p>
            <p className="text-[12px] font-semibold text-[#13806E] dark:text-[#7FD6C2]">Saúde e bem-estar · Gestação e bebê</p>
            <p className="text-[11px] text-[#8E7A93] mt-0.5">Incluso no seu acesso · sem anúncios</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 -mr-1 cursor-pointer">
            <X className="w-5 h-5 text-[#8E7A93]" />
          </button>
        </div>

        <div className="grid grid-cols-3 text-center px-5 pb-3 text-[11px] text-[#3A2440]/75 dark:text-[#C4B1C6]">
          <div className="flex flex-col items-center gap-1">
            <WifiOff className="w-4 h-4 text-[#C93468]" /> Funciona offline
          </div>
          <div className="flex flex-col items-center gap-1 border-x border-[#FAD3E1]/70 dark:border-[#3B2A3F]">
            <ShieldCheck className="w-4 h-4 text-[#C93468]" /> 100% anônimo
          </div>
          <div className="flex flex-col items-center gap-1">
            <Smartphone className="w-4 h-4 text-[#C93468]" /> Leve: menos de 2 MB
          </div>
        </div>

        {/* Prints */}
        <div className="flex gap-2.5 overflow-x-auto px-5 pb-4 no-scrollbar snap-x">
          {SCREENS.map((src) => (
            <img
              key={src}
              src={src}
              alt=""
              loading="lazy"
              className="h-60 w-auto rounded-2xl shadow-md shrink-0 snap-start bg-[#FAD3E1]"
              draggable={false}
            />
          ))}
        </div>

        <div className="px-5 space-y-2.5">
          {canPrompt ? (
            <button
              type="button"
              onClick={onInstall}
              className="w-full py-3.5 rounded-full bg-[#C93468] hover:bg-[#A2244F] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition cursor-pointer"
            >
              <Download className="w-5 h-5" /> Instalar aplicativo
            </button>
          ) : (
            <Instructions platform={platform} copied={copied} onCopy={copyLink} />
          )}
          <p className="text-[11px] text-center text-[#8E7A93] pt-1">
            Depois de instalar, o Colo de Mãe abre direto pelo ícone, em tela cheia, como qualquer aplicativo.
          </p>
        </div>
      </div>
    </div>
  );
};

const Instructions: React.FC<{ platform: InstallPlatform; copied: boolean; onCopy: () => void }> = ({ platform, copied, onCopy }) => {
  if (platform === 'app-interno') {
    return (
      <div className="space-y-2">
        <p className="text-[13px] font-bold text-[#3A2440] dark:text-[#FCEFF5]">Você abriu pelo Instagram, Facebook ou WhatsApp</p>
        <p className="text-[12px] text-[#3A2440]/70 dark:text-[#C4B1C6]">Por aqui não dá para instalar. É rapidinho:</p>
        <Step n={1}>
          Toque nos <Kbd>⋯</Kbd> ou <Kbd><MoreVertical className="w-3 h-3" /></Kbd> no canto da tela e escolha <strong>"Abrir no navegador"</strong> (Chrome ou Safari).
        </Step>
        <Step n={2}>Lá, toque de novo em <strong>Instalar</strong>.</Step>
        <button
          type="button"
          onClick={onCopy}
          className="w-full py-3 rounded-full bg-[#FFEFF5] dark:bg-[#35233A] text-[#C93468] dark:text-[#FF8FB3] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Link copiado! Cole no navegador' : 'Copiar o link do app'}
        </button>
      </div>
    );
  }
  if (platform === 'ios-outro') {
    return (
      <div className="space-y-2">
        <p className="text-[13px] font-bold text-[#3A2440] dark:text-[#FCEFF5]">No iPhone, a instalação é pelo Safari</p>
        <Step n={1}>Copie o link abaixo e abra o <strong>Safari</strong> (a bússola azul).</Step>
        <Step n={2}>
          Cole o link, toque em <Kbd><Share className="w-3 h-3" /> Compartilhar</Kbd> e depois em <Kbd><PlusSquare className="w-3 h-3" /> Adicionar à Tela de Início</Kbd>.
        </Step>
        <button
          type="button"
          onClick={onCopy}
          className="w-full py-3 rounded-full bg-[#C93468] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Link copiado!' : 'Copiar o link do app'}
        </button>
      </div>
    );
  }
  if (platform === 'ios-safari') {
    return (
      <div className="space-y-2">
        <Step n={1}>
          Toque em <Kbd><Share className="w-3 h-3" /> Compartilhar</Kbd> na barra do Safari (o quadrado com a setinha para cima).
        </Step>
        <Step n={2}>
          Role e toque em <Kbd><PlusSquare className="w-3 h-3" /> Adicionar à Tela de Início</Kbd>.
        </Step>
        <Step n={3}>
          Toque em <strong>Adicionar</strong>. Pronto: o ícone do Colo de Mãe aparece junto dos seus apps.
        </Step>
      </div>
    );
  }
  if (platform === 'android-samsung') {
    return (
      <div className="space-y-2">
        <Step n={1}>
          Toque no menu <Kbd>☰</Kbd> embaixo, à direita.
        </Step>
        <Step n={2}>
          Escolha <strong>"Adicionar página a"</strong> → <strong>"Tela de início"</strong>.
        </Step>
        <p className="text-[11px] text-[#8E7A93]">Dica: pelo Google Chrome o ícone fica ainda mais bonito, sem nenhum selo.</p>
      </div>
    );
  }
  if (platform === 'android-chrome' || platform === 'android-outro') {
    return (
      <div className="space-y-2">
        <Step n={1}>
          Toque nos três pontinhos <Kbd><MoreVertical className="w-3 h-3" /></Kbd> no canto de cima do Chrome.
        </Step>
        <Step n={2}>
          Toque em <strong>"Instalar app"</strong> (ou <strong>"Adicionar à tela inicial"</strong> → <strong>"Instalar"</strong>).
        </Step>
        {platform === 'android-outro' && (
          <p className="text-[11px] text-[#8E7A93]">Se não aparecer essa opção, abra este link no Google Chrome.</p>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <Step n={1}>
        No Chrome ou Edge, clique no ícone de instalar <Kbd><Download className="w-3 h-3" /></Kbd> na barra de endereço.
      </Step>
      <Step n={2}>
        Clique em <strong>Instalar</strong>. O Colo de Mãe abre numa janela própria, como um programa.
      </Step>
    </div>
  );
};
