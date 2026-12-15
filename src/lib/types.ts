export type Task = 'chat' | 'classification' | 'summarisation' | 'code' | 'rag' | 'agentic';
export type Quality = 'frontier' | 'good_enough' | 'cheapest';
/** 1 = small, 2 = mid, 3 = frontier. Each placement must be sourced in MODEL_TIERS.md */
export type Tier = 1 | 2 | 3;

export interface Model {
  id: string;
  provider: string;
  name: string;
  inPer1M: number;
  outPer1M: number;
  cacheReadPer1M: number;
  /** fraction off for batch API (0 if provider has none) */
  batchDiscount: number;
  tiers: Record<Task, Tier>;
}

export interface Line {
  modelId: string;
  requests: number;
  inTok: number;
  outTok: number;
  task: Task;
  quality: Quality;
  prefixShare: number; // 0..1 repeated prefix share of input
  batchShare: number; // 0..1 share that can wait 24h
}

export interface LineResult {
  recommendedId: string;
  smallId: string;
  routeShare: number;
  /** running monthly cost after each lever, applied in this order */
  stages: { current: number; downgrade: number; routing: number; caching: number; batch: number; committed: number };
  savings: { downgrade: number; routing: number; caching: number; batch: number; committed: number };
  totalSavings: number;
}

/** A line as edited in the UI. `inferred` lists fields the AI guessed (shown highlighted until edited). */
export interface WorkloadLine extends Line {
  id: string;
  inferred: string[];
}
