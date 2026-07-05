import { describe, it, expect } from 'vitest';
import { assertBulkLimit, MAX_BULK } from './guards.js';

describe('assertBulkLimit', () => {
  it('allows a single (non-array) value', () => {
    expect(() => assertBulkLimit('send_dm', 'user-1')).not.toThrow();
    expect(() => assertBulkLimit('send_dm', undefined)).not.toThrow();
  });

  it('allows an array at the limit', () => {
    const targets = Array.from({ length: MAX_BULK }, (_, i) => `u${i}`);
    expect(() => assertBulkLimit('send_dm', targets)).not.toThrow();
  });

  it('allows an empty array', () => {
    expect(() => assertBulkLimit('create_thread', [])).not.toThrow();
  });

  it('throws when an array exceeds the limit', () => {
    const targets = Array.from({ length: MAX_BULK + 1 }, (_, i) => `u${i}`);
    expect(() => assertBulkLimit('send_dm', targets)).toThrow(/exceeds the per-call limit/);
  });

  it('includes the offending count and limit in the message', () => {
    const targets = Array.from({ length: MAX_BULK + 5 }, (_, i) => `u${i}`);
    expect(() => assertBulkLimit('create_thread', targets)).toThrow(
      new RegExp(`${MAX_BULK + 5} targets exceeds the per-call limit of ${MAX_BULK}`),
    );
  });

  it('defaults to a sane positive limit', () => {
    expect(MAX_BULK).toBeGreaterThanOrEqual(1);
  });
});
