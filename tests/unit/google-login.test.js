import { describe, it, expect } from 'vitest';
import { SignJWT, generateKeyPair } from 'jose';
import { googleLoginEnabled, passwordLoginEnabled, safeNext, verifiedEmail } from '../../lib/google-login';

const G = { GOOGLE_CLIENT_ID: 'id', GOOGLE_CLIENT_SECRET: 'secret' };

describe('which sign-in is on', () => {
  it('keeps passwords until Google is fully set up', () => {
    expect(passwordLoginEnabled({})).toBe(true);
    expect(googleLoginEnabled({ GOOGLE_CLIENT_ID: 'id' })).toBe(false);
    expect(passwordLoginEnabled({ GOOGLE_CLIENT_ID: 'id' })).toBe(true);
    expect(passwordLoginEnabled(G)).toBe(false);
    expect(passwordLoginEnabled({ ...G, PASSWORD_LOGIN: 'on' })).toBe(true);
  });
});

describe('safeNext', () => {
  it.each(['//evil.test', '/\\evil.test', 'https://evil.test', '/\t/evil.test', undefined, ''])('refuses %j', (v) =>
    expect(safeNext(v)).toBe('/'),
  );
  it('keeps paths in the app', () => expect(safeNext('/oauth/authorize?a=1&b=2')).toBe('/oauth/authorize?a=1&b=2'));
});

describe('verifiedEmail', async () => {
  const { publicKey, privateKey } = await generateKeyPair('RS256');
  const other = await generateKeyPair('RS256');
  const good = { email: 'Sahil@Syncup.in', email_verified: true, nonce: 'n' };
  const token = (claims, { iss = 'https://accounts.google.com', aud = 'id', exp = '5m', key = privateKey } = {}) =>
    new SignJWT(claims).setProtectedHeader({ alg: 'RS256' }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key);
  const check = async (t) => verifiedEmail(await t, { nonce: 'n', audience: 'id', keys: publicKey });

  it('returns the lowercased email', async () => expect(await check(token(good))).toBe('sahil@syncup.in'));

  it.each([
    ['another app', () => token(good, { aud: 'someone-else' })],
    ['another issuer', () => token(good, { iss: 'https://evil.test' })],
    ['an expired token', () => token(good, { exp: '-1m' })],
    ['a forged signature', () => token(good, { key: other.privateKey })],
    ['a replayed token', () => token({ ...good, nonce: 'old' })],
    ['an unverified email', () => token({ ...good, email_verified: false })],
  ])('refuses %s', async (_, make) => {
    await expect(check(make())).rejects.toThrow();
  });
});
