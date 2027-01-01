/**
 * Imagens 3D das frutas/legumes de cada semana e foto do bebê.
 *
 * As imagens 3D são do Fluent Emoji (Microsoft, licença MIT) e ficam em
 * public/fruits/<código-do-emoji>.webp. Se um emoji não tiver imagem, o app
 * mostra o próprio emoji, então nada quebra.
 */

const AVAILABLE = new Set([
  '1f330', '1f331', '1f33d', '1f33e', '1f346', '1f348', '1f349', '1f34a',
  '1f34b', '1f34c', '1f34d', '1f34e', '1f350', '1f351', '1f353', '1f35a',
  '1f360', '1f383', '1f951', '1f952', '1f955', '1f965', '1f966', '1f96c',
  '1f96d', '1f9c2', '1fad0', '1fad1', '1fad2', '1fad8', '1fadb',
]);

export const BABY_3D_IMAGE = '/fruits/baby.webp';

/** Endereço da imagem 3D de um emoji, ou null se não houver. */
export function fruitImageFor(emoji: string | undefined | null): string | null {
  if (!emoji) return null;
  const code = [...emoji]
    .map((ch) => ch.codePointAt(0)!.toString(16))
    .filter((cp) => cp !== 'fe0f')
    .join('-');
  return AVAILABLE.has(code) ? `/fruits/${code}.webp` : null;
}

// ---------------------------------------------------------------------------
// Foto do bebê: fica só no aparelho da mãe (não vai para o servidor).
// ---------------------------------------------------------------------------

const PHOTO_KEY_PREFIX = 'colodemae_baby_photo_';
const PHOTO_EVENT = 'colodemae:baby-photo';

function photoKey(userId: string | undefined | null) {
  return PHOTO_KEY_PREFIX + (userId || 'local');
}

export function getBabyPhoto(userId: string | undefined | null): string | null {
  try {
    return localStorage.getItem(photoKey(userId));
  } catch {
    return null;
  }
}

export function removeBabyPhoto(userId: string | undefined | null) {
  try {
    localStorage.removeItem(photoKey(userId));
  } catch {
    // sem armazenamento disponível
  }
  window.dispatchEvent(new Event(PHOTO_EVENT));
}

/** Avisa quando a foto muda (para a tela se atualizar). */
export function onBabyPhotoChange(listener: () => void): () => void {
  window.addEventListener(PHOTO_EVENT, listener);
  return () => window.removeEventListener(PHOTO_EVENT, listener);
}

/**
 * Recorta a foto num quadrado centralizado, reduz para 640 px e salva
 * como JPEG leve (uns 60–120 KB), para caber no armazenamento do celular.
 */
export async function saveBabyPhoto(userId: string | undefined | null, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Escolha uma imagem (foto).');
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;
    const size = Math.min(640, side);

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Não foi possível processar a foto.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    try {
      localStorage.setItem(photoKey(userId), dataUrl);
    } catch {
      throw new Error('Sem espaço para salvar a foto neste aparelho.');
    }
    window.dispatchEvent(new Event(PHOTO_EVENT));
    return dataUrl;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const imageCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  if (!src.startsWith('blob:') && imageCache.has(src)) return imageCache.get(src)!;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Imagem não carregou'));
    img.src = src;
  });
  if (!src.startsWith('blob:') && !src.startsWith('data:')) {
    imageCache.set(src, promise);
    promise.catch(() => imageCache.delete(src));
  }
  return promise;
}
