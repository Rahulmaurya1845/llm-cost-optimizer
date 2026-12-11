import type { Line, LineResult, Model, Quality, Task, Tier } from './types';

export const COMMITTED_DISCOUNT = 0.2; // Meterline flat 20% off list (stated assumption)

/** Assumed share of easy requests a small model can take. Judgment call: documented in README Decisions. */
export const ROUTE_SPLIT: Record<Task, number> = {
  chat: 0.3, classification: 0.0, summarisation: 0.2, code: 0.0, rag: 0.25, agentic: 0.0,
};

const REQUIRED: Record<Quality, Tier> = { frontier: 3, good_enough: 2, cheapest: 1 };

interface Opts { cache: boolean; batch: boolean }

export function lineCost(m: Model, l: Line, o: Opts = { cache: false, batch: false }): number {
  const inT = l.requests * l.inTok;
  const outT = l.requests * l.outTok;
  const c = o.cache ? l.prefixShare : 0;
  const input = (inT * (1 - c) * m.inPer1M + inT * c * m.cacheReadPer1M) / 1e6;
  const output = (outT * m.outPer1M) / 1e6;
  const batchOff = o.batch ? l.batchShare * m.batchDiscount : 0;
  return (input + output) * (1 - batchOff);
}

export function cheapestMeeting(models: Model[], l: Line, current: Model): Model {
  const need = REQUIRED[l.quality];
  const ok = models.filter((m) => m.tiers[l.task] >= need);
  const best = ok.reduce((a, b) => (lineCost(b, l) < lineCost(a, l) ? b : a), current);
  // never "downgrade" to something dearer, or below the requirement
  return lineCost(best, l) < lineCost(current, l) && best.tiers[l.task] >= need ? best : current;
}

export function analyseLine(models: Model[], l: Line): LineResult {
  const current = models.find((m) => m.id === l.modelId);
  if (!current) throw new Error(`Unknown model ${l.modelId}`);
  const rec = cheapestMeeting(models, l, current);
  const need = REQUIRED[l.quality];
  const smalls = models.filter((m) => m.tiers[l.task] >= Math.max(need, 1) && m.tiers[l.task] <= 1 + (need - 1));
  const small = smalls.length ? smalls.reduce((a, b) => (lineCost(b, l) < lineCost(a, l) ? b : a)) : rec;
  // routing only when user allows lower-than-frontier quality
  const s = l.quality === 'frontier' ? 0 : ROUTE_SPLIT[l.task];
  const blend = (o: Opts) => (1 - s) * lineCost(rec, l, o) + s * lineCost(small, l, o);

  const none = { cache: false, batch: false };
  const current0 = lineCost(current, l);
  const downgrade = lineCost(rec, l);
  const routing = Math.min(blend(none), downgrade);
  // caching and batch are evaluated on the FINAL (recommended/routed) models only,
  // so no savings are counted on a model we have already replaced.
  const caching = Math.min(blend({ cache: true, batch: false }), routing);
  const batch = Math.min(blend({ cache: true, batch: true }), caching);
  const committed = batch * (1 - COMMITTED_DISCOUNT);

  const stages = { current: current0, downgrade, routing, caching, batch, committed };
  const savings = {
    downgrade: current0 - downgrade, routing: downgrade - routing,
    caching: routing - caching, batch: caching - batch, committed: batch - committed,
  };
  return { recommendedId: rec.id, smallId: small.id, routeShare: s, stages, savings, totalSavings: current0 - committed };
}
