import { describe, it, expect } from 'vitest';
import { isPublicPath } from '../auth.js';

/**
 * Tests for the unauthenticated allowlist.
 *
 * PII-exposing endpoints (followers search, gate repliers) must require auth.
 * Only the end-user verify flow and infra endpoints stay public.
 */
describe('isPublicPath', () => {
  it('allows infra + end-user endpoints without auth', () => {
    expect(isPublicPath('/api/health')).toBe(true);
    expect(isPublicPath('/webhook/xaa')).toBe(true);
    expect(isPublicPath('/api/users/search')).toBe(true);
    expect(isPublicPath('/setup')).toBe(true);
    expect(isPublicPath('/api/tokens/refresh')).toBe(true);
    expect(isPublicPath('/api/engagement-gates/abc-123/verify')).toBe(true);
  });

  it('requires auth for follower PII search', () => {
    expect(isPublicPath('/api/followers/search')).toBe(false);
  });

  it('requires auth for gate repliers roster', () => {
    expect(isPublicPath('/api/engagement-gates/abc-123/repliers')).toBe(false);
  });

  it('does not allow arbitrary gate subpaths', () => {
    expect(isPublicPath('/api/engagement-gates/abc-123/deliveries')).toBe(false);
    expect(isPublicPath('/api/engagement-gates')).toBe(false);
  });
});
