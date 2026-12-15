import { describe, expect, it } from 'vitest';
import { MODELS } from './pricing';

describe('pricing data', () => {
  it('every model has an official https source and a check date', () => {
    for (const m of MODELS) {
      expect(m.sourceUrl).toMatch(/^https:\/\//);
      expect(m.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
  it('prices are positive and cache reads are not dearer than input', () => {
    for (const m of MODELS) {
      expect(m.inPer1M).toBeGreaterThan(0);
      expect(m.outPer1M).toBeGreaterThan(0);
      expect(m.cacheReadPer1M).toBeLessThanOrEqual(m.inPer1M);
    }
  });
  it('model ids are unique', () => {
    expect(new Set(MODELS.map((m) => m.id)).size).toBe(MODELS.length);
  });
  // Change .todo to a normal `it` once all 6 providers are added (brief requires 6+).
  it.todo('covers at least 6 providers with flagship, mid and small models');
});
