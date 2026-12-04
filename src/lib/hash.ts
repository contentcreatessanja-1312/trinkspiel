/** Zufälliger, nicht erratbarer Schlüssel (128 Bit, Base64URL). */
export function randomSecret(bytes = 16): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** SHA-256 als Hex – mit Fallback, falls WebCrypto (nur über HTTPS) fehlt. */
export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  if (globalThis.crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback (nur unsicherer Kontext): einfacher FNV-Hash, besser als Klartext
  let h = 0x811c9dc5;
  for (const b of data) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return 'fnv' + h.toString(16);
}
