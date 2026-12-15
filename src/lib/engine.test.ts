import { describe, expect, it } from 'vitest';
import { analyseLine, lineCost } from './engine';
import type { Line, Model } from './types';

// Fixture prices only: real prices live in pricing.ts and PRICING_SOURCES.md
const t = (n: 1 | 2 | 3) => ({ chat: n, classification: n, summarisation: n, code: n, rag: n, agentic: n });
const models: Model[] = [
  { id: 'big', provider: 'x', name: 'Big', inPer1M: 10, outPer1M: 30, cacheReadPer1M: 1, batchDiscount: 0.5, tiers: t(3) },
  { id: 'mid', provider: 'x', name: 'Mid', inPer1M: 2, outPer1M: 6, cacheReadPer1M: 0.2, batchDiscount: 0.5, tiers: t(2) },
  { id: 'small', provider: 'x', name: 'Small', inPer1M: 0.2, outPer1M: 0.6, cacheReadPer1M: 0.02, batchDiscount: 0.5, tiers: t(1) },
];
const base: Line = { modelId: 'big', requests: 1_000_000, inTok: 1000, outTok: 200, task: 'classification',
  quality: 'good_enough', prefixShare: 0.5, batchShare: 0.4 };

describe('cost engine', () => {
  it('computes current monthly cost from per-token prices', () => {
    expect(lineCost(models[0], base)).toBeCloseTo(10_000 + 6_000, 5);
  });
  it('downgrades to cheapest model meeting the tier', () => {
    expect(analyseLine(models, base).recommendedId).toBe('mid');
    expect(analyseLine(models, { ...base, quality: 'cheapest' }).recommendedId).toBe('small');
  });
  it('never downgrades when quality must stay frontier', () => {
    const r = analyseLine(models, { ...base, quality: 'frontier' });
    expect(r.recommendedId).toBe('big');
    expect(r.savings.downgrade).toBe(0);
    expect(r.savings.routing).toBe(0);
  });
  it('does not double count: lever savings sum to total and caching uses the recommended model', () => {
    const r = analyseLine(models, { ...base, task: 'chat' });
    const sum = Object.values(r.savings).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(r.totalSavings, 6);
    expect(r.stages.committed).toBeLessThan(r.stages.current);
    // caching saving must be far smaller than if computed on the big model
    const naive = lineCost(models[0], { ...base, task: 'chat' }) - lineCost(models[0], { ...base, task: 'chat' }, { cache: true, batch: false });
    expect(r.savings.caching).toBeLessThan(naive);
  });
  it('reports zero savings from caching/batch when no prefix or batch share', () => {
    const r = analyseLine(models, { ...base, prefixShare: 0, batchShare: 0 });
    expect(r.savings.caching).toBe(0);
    expect(r.savings.batch).toBe(0);
  });
  it('already-efficient setup has no downgrade savings', () => {
    const r = analyseLine(models, { ...base, modelId: 'small', quality: 'cheapest' });
    expect(r.savings.downgrade).toBe(0);
  });
});

import { topOptions } from './engine';
describe('engine: routing and options', () => {
  it('routes easy chat requests to the small model when quality is "good enough"', () => {
    const r = analyseLine(models, { ...base, task: 'chat', quality: 'good_enough', prefixShare: 0, batchShare: 0 });
    expect(r.routeShare).toBeGreaterThan(0);
    expect(r.savings.routing).toBeGreaterThan(0);
  });
  it('returns at most 3 options, cheapest first, all meeting the quality requirement', () => {
    const opts = topOptions(models, { ...base, quality: 'good_enough' });
    expect(opts.length).toBeLessThanOrEqual(3);
    expect(opts.every((o) => o.tier >= 2)).toBe(true);
    expect(opts[0].monthly).toBeLessThanOrEqual(opts[opts.length - 1].monthly);
  });
});
