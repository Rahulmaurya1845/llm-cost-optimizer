import { describe, expect, it } from 'vitest';
import { buildPublicReport, computeTotals } from './report';
import { MODELS } from './pricing';

const line = { modelId: MODELS[0].id, requests: 40000, inTok: 3000, outTok: 400, task: 'chat', quality: 'good_enough', prefixShare: 0.7, batchShare: 0.2 };

describe('public report', () => {
  it('keeps only public fields: email and company in the input never reach the stored report', () => {
    const r = buildPublicReport({ lines: [{ ...line, email: 'a@b.com', company: 'Acme' }], email: 'a@b.com' }, MODELS);
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.stringify(r.report)).not.toMatch(/a@b\.com|Acme/);
  });
  it('recomputes totals on the server, so a visitor cannot forge savings', () => {
    const r = buildPublicReport({ lines: [line], totals: { annualSavings: 999999 } }, MODELS);
    expect(r.ok && r.report.totals.annualSavings).not.toBe(999999);
  });
  it('rejects unknown models and out-of-range numbers', () => {
    expect(buildPublicReport({ lines: [{ ...line, modelId: 'nope' }] }, MODELS).ok).toBe(false);
    expect(buildPublicReport({ lines: [{ ...line, prefixShare: 2 }] }, MODELS).ok).toBe(false);
    expect(buildPublicReport({ lines: [] }, MODELS).ok).toBe(false);
  });
  it('annual savings equal 12x monthly, and lever savings add up to the monthly total', () => {
    const t = computeTotals([line as never], MODELS);
    expect(t.annualSavings).toBeCloseTo(t.monthlySavings * 12, 1);
    const sum = Object.values(t.levers).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(t.monthlySavings, 1);
  });
});
