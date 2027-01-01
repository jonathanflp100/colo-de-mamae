import React, { useEffect, useRef, useState } from 'react';
import { X, Share2, Download, Palette, Sparkles, Check, Heart } from 'lucide-react';
import { APP_NAME } from '../config/constants';
import { loadImage, BABY_3D_IMAGE } from '../lib/weekImages';

interface StoryCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  isMother: boolean;
  week: number;
  fruit?: string;
  emoji?: string;
  /** Fruta 3D (gestante) ou foto do bebê (mãe). Sem ela, usa o emoji. */
  imageUrl?: string;
  size?: string;
  daysRemaining?: number;
  babyName?: string;
  babyMilestone?: string;
}

type ColorTheme = 'rose' | 'sage' | 'night';

export const StoryCardModal: React.FC<StoryCardModalProps> = ({
  isOpen,
  onClose,
  isMother,
  week,
  fruit = 'uma maçã',
  emoji = '🍎',
  imageUrl,
  size = '10 cm',
  daysRemaining = 140,
  babyName = '',
  babyMilestone = 'Sorrisos e descobertas a cada olhar',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [theme, setTheme] = useState<ColorTheme>('rose');
  const [customName, setCustomName] = useState<string>(babyName || '');
  const [generatedDataUrl, setGeneratedDataUrl] = useState<string>('');
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [centerImage, setCenterImage] = useState<HTMLImageElement | null>(null);

  // Carrega a imagem do centro antes de desenhar (fruta 3D, foto do bebê ou bebê 3D)
  const centerSrc = imageUrl || (isMother ? BABY_3D_IMAGE : undefined);
  const isPhoto = Boolean(isMother && imageUrl);
  useEffect(() => {
    let alive = true;
    setCenterImage(null);
    if (!isOpen || !centerSrc) return;
    loadImage(centerSrc)
      .then((img) => alive && setCenterImage(img))
      .catch(() => alive && setCenterImage(null));
    return () => {
      alive = false;
    };
  }, [isOpen, centerSrc]);

  // Render to 1080x1920 canvas
  const renderCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = 1080;
    const height = 1920;
    canvas.width = width;
    canvas.height = height;

    // Palette themes
    let bgGradStart = '#FFF6F9';
    let bgGradEnd = '#FAD3E1';
    let circleBg = '#FFFFFF';
    let primaryText = '#C93468';
    let secondaryText = '#3A2440';
    let accentBadge = '#C93468';
    let badgeText = '#FFFFFF';
    let decorCircle1 = 'rgba(201, 52, 104, 0.08)';
    let decorCircle2 = 'rgba(250, 211, 225, 0.35)';

    if (theme === 'sage') {
      bgGradStart = '#F8FAF7';
      bgGradEnd = '#E3F7F2';
      circleBg = '#FFFFFF';
      primaryText = '#13806E';
      secondaryText = '#2C3527';
      accentBadge = '#13806E';
      badgeText = '#FFFFFF';
      decorCircle1 = 'rgba(19, 128, 110, 0.12)';
      decorCircle2 = 'rgba(227, 247, 242, 0.6)';
    } else if (theme === 'night') {
      bgGradStart = '#1C161D';
      bgGradEnd = '#2D202E';
      circleBg = '#352736';
      primaryText = '#FAD3E1';
      secondaryText = '#EADAE3';
      accentBadge = '#C93468';
      badgeText = '#FFFFFF';
      decorCircle1 = 'rgba(250, 211, 225, 0.06)';
      decorCircle2 = 'rgba(201, 52, 104, 0.15)';
    }

    // 1. Draw Background Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, bgGradStart);
    bgGrad.addColorStop(1, bgGradEnd);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Draw Organic Decorative Elements
    ctx.fillStyle = decorCircle2;
    ctx.beginPath();
    ctx.arc(150, 250, 420, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = decorCircle1;
    ctx.beginPath();
    ctx.arc(950, 1600, 520, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = decorCircle2;
    ctx.beginPath();
    ctx.arc(1000, 300, 300, 0, Math.PI * 2);
    ctx.fill();

    // 3. Top Decorative Tag
    const tagText = isMother ? 'NINHO DE AMOR' : 'A JORNADA DA VIDA';
    ctx.textAlign = 'center';
    ctx.font = '600 32px Inter, sans-serif';
    ctx.fillStyle = primaryText;
    ctx.letterSpacing = '6px';
    ctx.fillText(tagText, width / 2, 280);
    ctx.letterSpacing = '0px';

    // 4. Center Circle for Emoji
    const circleX = width / 2;
    const circleY = 620;
    const circleR = 210;

    // Outer soft ring
    ctx.strokeStyle = decorCircle1;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(circleX, circleY, circleR + 24, 0, Math.PI * 2);
    ctx.stroke();

    // Solid inner circle
    ctx.fillStyle = circleBg;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.06)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 15;
    ctx.beginPath();
    ctx.arc(circleX, circleY, circleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Centro: foto do bebê (recortada no círculo), fruta 3D ou emoji
    if (centerImage && isPhoto) {
      const inner = circleR - 12;
      const side = Math.min(centerImage.naturalWidth, centerImage.naturalHeight);
      ctx.save();
      ctx.beginPath();
      ctx.arc(circleX, circleY, inner, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        centerImage,
        (centerImage.naturalWidth - side) / 2,
        (centerImage.naturalHeight - side) / 2,
        side,
        side,
        circleX - inner,
        circleY - inner,
        inner * 2,
        inner * 2,
      );
      ctx.restore();
    } else if (centerImage) {
      const imgSize = 250;
      ctx.drawImage(centerImage, circleX - imgSize / 2, circleY - imgSize / 2, imgSize, imgSize);
    } else {
      ctx.font = "160px 'Apple Color Emoji', 'Noto Color Emoji', 'Segoe UI Emoji', sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isMother ? '👶' : emoji, circleX, circleY + 8);
      ctx.textBaseline = 'alphabetic';
    }

    // 5. Week Title in Big Fraunces Font
    ctx.font = 'bold 118px Fraunces, Georgia, serif';
    ctx.fillStyle = primaryText;
    const weekTitle = `Semana ${week}`;
    ctx.fillText(weekTitle, width / 2, 980);

    // 6. Subtitle / Details
    if (!isMother) {
      // Pregnancy Content
      const displayName = customName.trim() ? customName.trim() : 'Meu bebê';
      ctx.font = '500 48px Inter, sans-serif';
      ctx.fillStyle = secondaryText;
      ctx.fillText(`${displayName} está do tamanho de`, width / 2, 1070);

      ctx.font = 'bold 58px Fraunces, Georgia, serif';
      ctx.fillStyle = primaryText;
      ctx.fillText(`${fruit}`, width / 2, 1150);

      if (size) {
        ctx.font = '400 36px Inter, sans-serif';
        ctx.fillStyle = secondaryText;
        ctx.fillText(`(aprox. ${size})`, width / 2, 1215);
      }

      // Countdown Pill
      if (daysRemaining > 0) {
        const pillY = 1330;
        const pillW = 480;
        const pillH = 100;
        const pillX = (width - pillW) / 2;

        ctx.fillStyle = circleBg;
        ctx.shadowColor = 'rgba(0, 0, 0, 0.04)';
        ctx.shadowBlur = 20;
        roundRect(ctx, pillX, pillY, pillW, pillH, 50);
        ctx.fill();
        ctx.shadowColor = 'transparent';

        ctx.font = '600 40px Inter, sans-serif';
        ctx.fillStyle = primaryText;
        ctx.fillText(`⏳ Faltam ${daysRemaining} dias`, width / 2, pillY + 65);
      }
    } else {
      // Mother / Baby Content
      const displayName = customName.trim() ? customName.trim() : 'Meu pequeno amor';
      ctx.font = '500 52px Inter, sans-serif';
      ctx.fillStyle = secondaryText;
      ctx.fillText(`${displayName} tem`, width / 2, 1070);

      ctx.font = 'bold 70px Fraunces, Georgia, serif';
      ctx.fillStyle = primaryText;
      ctx.fillText(`${week} semanas`, width / 2, 1160);

      // Milestone Card
      const cardY = 1260;
      const cardW = 820;
      const cardH = 180;
      const cardX = (width - cardW) / 2;

      ctx.fillStyle = circleBg;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.04)';
      ctx.shadowBlur = 25;
      roundRect(ctx, cardX, cardY, cardW, cardH, 36);
      ctx.fill();
      ctx.shadowColor = 'transparent';

      ctx.font = '400 36px Inter, sans-serif';
      ctx.fillStyle = secondaryText;
      wrapText(ctx, `✨ ${babyMilestone}`, width / 2, cardY + 75, 740, 48);
    }

    // 7. Footer Branding
    const footerY = 1750;
    // Tiny brand icon
    ctx.fillStyle = accentBadge;
    ctx.beginPath();
    ctx.arc(width / 2 - 160, footerY - 14, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 44px Fraunces, Georgia, serif';
    ctx.fillStyle = primaryText;
    ctx.textAlign = 'left';
    ctx.fillText(APP_NAME, width / 2 - 120, footerY);

    ctx.textAlign = 'center';
    ctx.font = '400 28px Inter, sans-serif';
    ctx.fillStyle = secondaryText;
    ctx.fillText('Comunidade e Acolhimento Materno', width / 2, footerY + 50);

    // Save image to state
    setGeneratedDataUrl(canvas.toDataURL('image/png'));
  };

  function roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    lineHeight: number
  ) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), x, currentY);
  }

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        renderCard();
      }, 50);
    }
  }, [isOpen, theme, customName, week, fruit, emoji, size, daysRemaining, centerImage]);

  if (!isOpen) return null;

  // Actions
  const handleSaveImage = () => {
    if (!generatedDataUrl) return;
    const a = document.createElement('a');
    a.href = generatedDataUrl;
    a.download = `colo-de-mae-semana-${week}.png`;
    a.click();
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    setIsSharing(true);
    try {
      canvasRef.current.toBlob(async (blob) => {
        if (!blob) {
          handleSaveImage();
          setIsSharing(false);
          return;
        }

        const file = new File([blob], `semana-${week}.png`, { type: 'image/png' });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Semana ${week} — ${APP_NAME}`,
            text: isMother
              ? `Celebrando ${week} semanas de vida com amor!`
              : `Meu bebê está na semana ${week} do tamanho de uma ${fruit}!`,
            files: [file],
          });
        } else {
          // Fallback to downloading image
          handleSaveImage();
        }
        setIsSharing(false);
      }, 'image/png');
    } catch {
      handleSaveImage();
      setIsSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-sm rounded-3xl bg-[#FFF6F9] dark:bg-[#251B29] p-5 shadow-2xl border border-[#FAD3E1] dark:border-[#3B2A3F] flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C93468] dark:text-[#FAD3E1]" />
            <h3 className="font-serif font-bold text-base text-[#C93468] dark:text-[#FAD3E1]">
              Cartão da Semana (Stories)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#3A2440]/70 dark:text-[#DCC9DD] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hidden high-res canvas (1080x1920) */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Preview image */}
        <div className="relative mx-auto w-48 sm:w-56 aspect-[9/16] rounded-2xl overflow-hidden shadow-lg border-2 border-white dark:border-[#3B2A3F] mb-4 bg-neutral-100 flex items-center justify-center">
          {generatedDataUrl ? (
            <img
              src={generatedDataUrl}
              alt="Prévia do Cartão da Semana"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xs text-neutral-400">Gerando imagem...</span>
          )}
        </div>

        {/* Color Theme Selector (3 Styles: Rosé, Sálvia, Noite) */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-[#3A2440] dark:text-[#EBD8E6] mb-2 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[#C93468]" />
            <span>Escolha o estilo de cor:</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setTheme('rose')}
              className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border cursor-pointer ${
                theme === 'rose'
                  ? 'bg-[#FFEFF5] dark:bg-[#35233A] border-[#C93468] text-[#C93468] dark:text-[#FAD3E1]'
                  : 'bg-white dark:bg-[#1D1521] border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-[#3A2440]/75 dark:text-[#DCC9DD]'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-[#C93468]" />
              <span>Rosé</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('sage')}
              className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border cursor-pointer ${
                theme === 'sage'
                  ? 'bg-[#E3F7F2] dark:bg-[#10302A] border-[#13806E] text-[#116B5C] dark:text-[#B9EBDD]'
                  : 'bg-white dark:bg-[#1D1521] border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-[#3A2440]/75 dark:text-[#DCC9DD]'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-[#13806E]" />
              <span>Sálvia</span>
            </button>

            <button
              type="button"
              onClick={() => setTheme('night')}
              className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border cursor-pointer ${
                theme === 'night'
                  ? 'bg-[#251B29] border-[#FAD3E1] text-[#FAD3E1]'
                  : 'bg-white dark:bg-[#1D1521] border-[#FAD3E1]/60 dark:border-[#3B2A3F] text-[#3A2440]/75 dark:text-[#DCC9DD]'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-[#2D202E]" />
              <span>Noite</span>
            </button>
          </div>
        </div>

        {/* Optional Custom Name (defaulting to anonymous) */}
        <div className="mb-4">
          <label className="block text-[11px] font-semibold text-[#3A2440]/80 dark:text-[#EBD8E6] mb-1">
            Nome no cartão (opcional, padrão anônimo):
          </label>
          <input
            type="text"
            maxLength={25}
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder={isMother ? 'Ex: Theo, Alice...' : 'Ex: Meu bebê, Nosso pacotinho...'}
            className="w-full px-3.5 py-2 bg-white dark:bg-[#1D1521] border border-[#FAD3E1] dark:border-[#402B45] rounded-xl text-xs text-[#3A2440] dark:text-[#FCEFF5] focus:outline-none focus:ring-2 focus:ring-[#C93468]/40"
          />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleShare}
            disabled={isSharing}
            className="py-3 px-3 rounded-2xl bg-[#C93468] hover:bg-[#A2244F] text-white text-xs font-semibold shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Share2 className="w-4 h-4" />
            <span>Compartilhar</span>
          </button>

          <button
            type="button"
            onClick={handleSaveImage}
            className="py-3 px-3 rounded-2xl bg-white dark:bg-[#1D1521] hover:bg-[#FFEFF5] dark:hover:bg-[#2C212D] border border-[#FAD3E1] dark:border-[#452E4A] text-[#C93468] dark:text-[#FAD3E1] text-xs font-semibold shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Salvar imagem</span>
          </button>
        </div>
      </div>
    </div>
  );
};
