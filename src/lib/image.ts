/** Bild laden, drehen (EXIF wird von modernen Browsern berücksichtigt) und verkleinern. */
export interface Compressed {
  blob: Blob;
  width: number;
  height: number;
}

async function loadBitmap(file: Blob): Promise<{ img: CanvasImageSource; w: number; h: number; close: () => void }> {
  if ('createImageBitmap' in window) {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      return { img: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
    } catch {
      /* Fallback unten */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  return { img, w: img.naturalWidth, h: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

export async function compressImage(file: Blob, maxSide: number, quality = 0.85): Promise<Compressed> {
  if (!file.type.startsWith('image/')) throw new Error('Bitte wähle ein Foto aus.');
  const { img, w, h, close } = await loadBitmap(file);
  try {
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const width = Math.max(1, Math.round(w * scale));
    const height = Math.max(1, Math.round(h * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Bild konnte nicht verarbeitet werden.');
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', quality));
    if (!blob) throw new Error('Bild konnte nicht verarbeitet werden.');
    return { blob, width, height };
  } finally {
    close();
  }
}

export function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

export async function dataUrlToBlob(url: string): Promise<Blob> {
  const res = await fetch(url);
  return res.blob();
}

/** Kleines quadratisches Profilbild als data-URL (≈ 5 KB). */
export async function avatarFromFile(file: Blob): Promise<string> {
  const { img, w, h, close } = await loadBitmap(file);
  try {
    const side = Math.min(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 96, 96);
    return canvas.toDataURL('image/jpeg', 0.7);
  } finally {
    close();
  }
}
