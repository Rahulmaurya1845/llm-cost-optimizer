import { z } from 'zod';
import { baseLineShape } from './intake.js';
import { analyseLine } from './engine.js';
import type { Line, LineResult, Model } from './types';

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Only these fields can ever be stored in a public report. Anything else in the input is dropped. */
export const reportInputSchema = z.object({
  lines: z.array(z.object({ modelId: z.string(), ...baseLineShape })).min(1).max(8),
});

export interface Totals {
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  levers: Record<keyof LineResult['savings'], number>;
}
export interface PublicReport {
  lines: Line[];
  totals: Totals;
}

export function computeTotals(lines: Line[], models: Model[]): Totals {
  const results = lines.map((l) => analyseLine(models, l));
  const sum = (f: (r: LineResult) => number) => round2(results.reduce((s, r) => s + f(r), 0));
  const currentMonthly = sum((r) => r.stages.current);
  const optimisedMonthly = sum((r) => r.stages.committed);
  const monthlySavings = round2(currentMonthly - optimisedMonthly);
  return {
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: round2(monthlySavings * 12),
    levers: {
      downgrade: sum((r) => r.savings.downgrade),
      routing: sum((r) => r.savings.routing),
      caching: sum((r) => r.savings.caching),
      batch: sum((r) => r.savings.batch),
      committed: sum((r) => r.savings.committed),
    },
  };
}

/** Totals are always recomputed on the server from the inputs, so a visitor cannot forge a savings number. */
export function buildPublicReport(input: unknown, models: Model[]): { ok: true; report: PublicReport } | { ok: false } {
  const parsed = reportInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const lines = parsed.data.lines;
  if (!lines.every((l) => models.some((m) => m.id === l.modelId))) return { ok: false };
  return { ok: true, report: { lines, totals: computeTotals(lines, models) } };
}

export function isPublicReport(x: unknown, models: Model[]): x is PublicReport {
  const o = x as { lines?: unknown } | null;
  return !!o && buildPublicReport({ lines: o.lines }, models).ok;
}