import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Trash2, X } from 'lucide-react';
import {
  BABY_3D_IMAGE,
  fruitImageFor,
  getBabyPhoto,
  onBabyPhotoChange,
  removeBabyPhoto,
  saveBabyPhoto,
} from '../lib/weekImages';

/** Fruta/legume 3D da semana, flutuando de leve. Cai para o emoji se faltar imagem. */
export const FruitEmblem: React.FC<{ emoji: string; label: string; size?: number }> = ({
  emoji,
  label,
  size = 60,
}) => {
  const src = fruitImageFor(emoji);
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return <span className="text-4xl" aria-label={label}>{emoji}</span>;
  }
  return (
    <img
      key={src}
      src={src}
      alt={label}
      width={size}
      height={size}
      draggable={false}
      onError={() => setFailed(true)}
      className="select-none drop-shadow-[0_6px_8px_rgba(201,52,104,0.18)] cdm-pop"
      style={{ width: size, height: size }}
    />
  );
};

/** Lê a foto do bebê salva neste aparelho e acompanha as mudanças. */
export function useBabyPhoto(userId: string | undefined | null) {
  const [photo, setPhoto] = useState<string | null>(() => getBabyPhoto(userId));
  useEffect(() => {
    setPhoto(getBabyPhoto(userId));
    return onBabyPhotoChange(() => setPhoto(getBabyPhoto(userId)));
  }, [userId]);
  return photo;
}

/**
 * Círculo do bebê (fase "mãe"): mostra a foto que a mãe escolheu.
 * Sem foto, mostra o bebê 3D e um convite para adicionar.
 */
export const BabyPhotoEmblem: React.FC<{ userId: string | undefined | null; babyName?: string | null }> = ({
  userId,
  babyName,
}) => {
  const photo = useBabyPhoto(userId);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickPhoto = () => {
    setMenuOpen(false);
    setError(null);
    inputRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await saveBabyPhoto(userId, file);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar a foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleTap = () => {
    if (photo) setMenuOpen(true);
    else pickPhoto();
  };

  const who = babyName ? `de ${babyName}` : 'do seu bebê';

  return (
    <div className="flex flex-col items-center my-2">
      <button
        type="button"
        onClick={handleTap}
        disabled={busy}
        aria-label={photo ? `Trocar a foto ${who}` : `Adicionar uma foto ${who}`}
        className="relative w-28 h-28 rounded-full bg-white dark:bg-[#251B29] flex items-center justify-center shadow-md border-4 border-white dark:border-[#3B2A3F] ring-2 ring-[#FAD3E1] dark:ring-[#48364A] cursor-pointer active:scale-95 transition"
      >
        {photo ? (
          <img src={photo} alt={`Foto ${who}`} className="w-full h-full rounded-full object-cover" draggable={false} />
        ) : (
          <img src={BABY_3D_IMAGE} alt="" width={68} height={68} className="cdm-float w-[68px] h-[68px]" draggable={false} />
        )}
        <span className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#C93468] text-white flex items-center justify-center shadow-md border-2 border-white dark:border-[#251B29]">
          {busy ? (
            <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          ) : (
            <Camera className="w-4 h-4" />
          )}
        </span>
      </button>

      {!photo && !busy && (
        <button
          type="button"
          onClick={pickPhoto}
          className="mt-2 text-xs font-semibold text-[#C93468] dark:text-[#FF8FB3] underline underline-offset-2 cursor-pointer"
        >
          Adicionar uma foto {who}
        </button>
      )}
      {error && <p className="mt-2 text-xs text-red-700 dark:text-red-300 max-w-[16rem]">{error}</p>}

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />

      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-4"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#251B29] p-4 space-y-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-1">
              <p className="font-serif font-bold text-[#3A2440] dark:text-[#FCEFF5]">Foto {who}</p>
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Fechar" className="p-1 cursor-pointer">
                <X className="w-5 h-5 text-[#3A2440]/60 dark:text-[#C4B1C6]" />
              </button>
            </div>
            <button
              type="button"
              onClick={pickPhoto}
              className="w-full flex items-center gap-3 p-3 rounded-2xl bg-[#FFF6F9] dark:bg-[#1D161E] text-sm font-semibold text-[#3A2440] dark:text-[#FCEFF5] cursor-pointer"
            >
              <ImagePlus className="w-5 h-5 text-[#C93468]" />
              Trocar foto
            </button>
            <button
              type="button"
              onClick={() => {
                removeBabyPhoto(userId);
                setMenuOpen(false);
              }}
              className="w-full flex items-center gap-3 p-3 rounded-2xl text-sm font-semibold text-red-700 dark:text-red-300 cursor-pointer"
            >
              <Trash2 className="w-5 h-5" />
              Remover foto
            </button>
            <p className="text-[11px] leading-relaxed text-[#3A2440]/60 dark:text-[#C4B1C6] pt-1">
              A foto fica guardada só neste celular. Ela não é enviada para a comunidade nem para o servidor.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
