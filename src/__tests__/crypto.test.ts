// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { decryptJson, deriveSharedKey, encryptJson, generateKeyPair } from '@/realtime/crypto';

describe('Ende-zu-Ende-Verschlüsselung geheimer Rollen', () => {
  it('Host und Gast leiten denselben Schlüssel ab, Dritte nicht', async () => {
    const host = await generateKeyPair();
    const guest = await generateKeyPair();
    const eve = await generateKeyPair();
    const kHost = await deriveSharedKey(host.privateKey, guest.publicJwk);
    const kGuest = await deriveSharedKey(guest.privateKey, host.publicJwk);
    const enc = await encryptJson(kHost, { role: 'Imposter' });
    expect(enc.data).not.toContain('Imposter');
    expect(await decryptJson(kGuest, enc.iv, enc.data)).toEqual({ role: 'Imposter' });
    const kEve = await deriveSharedKey(eve.privateKey, host.publicJwk);
    await expect(decryptJson(kEve, enc.iv, enc.data)).rejects.toBeTruthy();
  });
});
