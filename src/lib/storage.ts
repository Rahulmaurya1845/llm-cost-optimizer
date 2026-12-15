import { z } from 'zod';
import { baseLineShape } from './intake';
import type { WorkloadLine } from './types';

const KEY = 'llmco:v1:lines';
const stored = z.array(z.object({ ...baseLineShape, modelId: z.string(), id: z.string(), inferred: z.array(z.string()).default([]) }));

export function newLine(partial: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: crypto.randomUUID(),
    modelId: 'openai-gpt-6.3-astra',
    requests: 100000,
    inTok: 1000,
    outTok: 200,
    task: 'chat',
    quality: 'good_enough',
    prefixShare: 0.5,
    batchShare: 0,
    inferred: [],
    ...partial,
  };
}

/** Form state must survive reloads. Storage can be empty, blocked or corrupt, so never throw. */
export function loadLines(): WorkloadLine[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [newLine()];
    const parsed = stored.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.length > 0 ? parsed.data : [newLine()];
  } catch {
    return [newLine()];
  }
}

export function saveLines(lines: WorkloadLine[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    /* private mode or quota: the tool still works without persistence */
  }
}
