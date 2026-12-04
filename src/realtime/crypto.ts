/**
 * Ende-zu-Ende-Verschlüsselung für private Informationen im Mehrgeräte-Modus.
 * Jedes Gerät erzeugt ein ECDH-Schlüsselpaar; Gastgeber und Gast leiten daraus einen
 * gemeinsamen AES-GCM-Schlüssel ab. Geheime Rollen und Stimmen laufen nur verschlüsselt
 * über den (öffentlichen) Realtime-Kanal.
 */
export interface KeyPair {
  privateKey: CryptoKey;
  publicJwk: JsonWebKey;
}

export function cryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && !!crypto.subtle;
}

export async function generateKeyPair(): Promise<KeyPair> {
  const kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  const publicJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  return { privateKey: kp.privateKey, publicJwk };
}

export async function deriveSharedKey(privateKey: CryptoKey, otherPublicJwk: JsonWebKey): Promise<CryptoKey> {
  const pub = await crypto.subtle.importKey('jwk', otherPublicJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  return crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, privateKey, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);
}

function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encryptJson(key: CryptoKey, data: unknown): Promise<{ iv: string; data: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder().encode(JSON.stringify(data));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc);
  return { iv: toB64(iv), data: toB64(ct) };
}

export async function decryptJson<T>(key: CryptoKey, iv: string, data: string): Promise<T> {
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(data));
  return JSON.parse(new TextDecoder().decode(pt)) as T;
}
