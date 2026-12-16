import { describe, expect, it } from 'vitest';
import { leadSchema } from './lead';

describe('lead validation', () => {
  it('accepts an email and normalises it to lowercase', () => {
    const r = leadSchema.safeParse({ email: '  Rahul@Example.COM ', kind: 'report', reportId: 'abc123def4' });
    expect(r.success && r.data.email).toBe('rahul@example.com');
  });
  it('rejects bad emails, unknown kinds and malformed report ids', () => {
    expect(leadSchema.safeParse({ email: 'not-an-email', kind: 'report' }).success).toBe(false);
    expect(leadSchema.safeParse({ email: 'a@b.co', kind: 'spam' }).success).toBe(false);
    expect(leadSchema.safeParse({ email: 'a@b.co', kind: 'report', reportId: '../../etc' }).success).toBe(false);
  });
  it('limits optional text length', () => {
    expect(leadSchema.safeParse({ email: 'a@b.co', kind: 'report', company: 'x'.repeat(101) }).success).toBe(false);
  });
});
