import { describe, it, expect } from 'vitest';
import { hmacSha256, timingSafeEqual } from '../xaa.js';

/**
 * Tests for XAA webhook signature verification.
 *
 * POST /webhook/xaa must reject payloads whose x-twitter-webhooks-signature
 * does not match HMAC-SHA256(consumer_secret, rawBody). These tests exercise
 * the two primitives the route relies on.
 */
describe('xaa webhook signature', () => {
  const secret = 'test-consumer-secret';

  describe('hmacSha256', () => {
    it('produces a sha256= prefixed base64 digest', async () => {
      const sig = await hmacSha256(secret, '{"event_type":"dm"}');
      expect(sig).toMatch(/^sha256=[A-Za-z0-9+/]+=*$/);
    });

    it('is deterministic for the same key + body', async () => {
      const body = '{"a":1}';
      expect(await hmacSha256(secret, body)).toBe(await hmacSha256(secret, body));
    });

    it('differs when the body differs', async () => {
      const a = await hmacSha256(secret, '{"a":1}');
      const b = await hmacSha256(secret, '{"a":2}');
      expect(a).not.toBe(b);
    });

    it('differs when the secret differs', async () => {
      const body = '{"a":1}';
      const a = await hmacSha256(secret, body);
      const b = await hmacSha256('other-secret', body);
      expect(a).not.toBe(b);
    });

    it('matches a signature computed over the exact raw body', async () => {
      // Simulates the route: sign the raw text, then compare.
      const rawBody = '{"event_type":"dm.create","for_user_id":"123"}';
      const expected = await hmacSha256(secret, rawBody);
      const incoming = await hmacSha256(secret, rawBody);
      expect(timingSafeEqual(incoming, expected)).toBe(true);
    });
  });

  describe('timingSafeEqual', () => {
    it('returns true for identical strings', () => {
      expect(timingSafeEqual('sha256=abc', 'sha256=abc')).toBe(true);
    });

    it('returns false for different strings of equal length', () => {
      expect(timingSafeEqual('sha256=abc', 'sha256=abd')).toBe(false);
    });

    it('returns false for strings of different length', () => {
      expect(timingSafeEqual('sha256=abc', 'sha256=abcd')).toBe(false);
    });

    it('returns false for empty vs non-empty', () => {
      expect(timingSafeEqual('', 'sha256=abc')).toBe(false);
    });
  });
});
