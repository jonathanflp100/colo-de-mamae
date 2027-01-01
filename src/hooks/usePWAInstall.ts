import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/** Onde a mãe está abrindo o app: muda as instruções de instalação. */
export type InstallPlatform =
  | 'ios-safari' // iPhone no Safari: Compartilhar → Adicionar à Tela de Início
  | 'ios-outro' // iPhone em outro navegador (Chrome, Instagram...): precisa abrir no Safari
  | 'android-chrome'
  | 'android-samsung'
  | 'android-outro'
  | 'app-interno' // dentro do Instagram/Facebook/WhatsApp/TikTok: não instala
  | 'desktop';

// O evento pode chegar antes do React montar: guardamos aqui
let earlyPrompt: BeforeInstallPromptEvent | null = null;
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    earlyPrompt = e as BeforeInstallPromptEvent;
  });
}

export function detectInstallPlatform(ua = typeof navigator !== 'undefined' ? navigator.userAgent : ''): InstallPlatform {
  const u = ua.toLowerCase();
  const inApp = /instagram|fban|fbav|fb_iab|messenger|line\/|tiktok|musical_ly|bytedance|snapchat|pinterest|twitter|linkedinapp|wv\)/.test(u);
  const isIOS = /iphone|ipad|ipod/.test(u) || (u.includes('macintosh') && typeof document !== 'undefined' && 'ontouchend' in document);
  if (inApp) return 'app-interno';
  if (isIOS) {
    const otherBrowser = /crios|fxios|edgios|opios|gsa\//.test(u);
    return otherBrowser ? 'ios-outro' : 'ios-safari';
  }
  if (u.includes('android')) {
    if (u.includes('samsungbrowser')) return 'android-samsung';
    if (u.includes('chrome') && !/edg|opr|firefox|miui|yabrowser/.test(u)) return 'android-chrome';
    return 'android-outro';
  }
  return 'desktop';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(earlyPrompt);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform] = useState<InstallPlatform>(() => detectInstallPlatform());

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      earlyPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(earlyPrompt);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      earlyPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    earlyPrompt = null;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS: platform === 'ios-safari' || platform === 'ios-outro',
    platform,
    install,
  };
}
