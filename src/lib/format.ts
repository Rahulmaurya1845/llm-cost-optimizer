import type { Quality, Task, Tier } from './types';

export const usd = (n: number): string =>
  n >= 100 ? '$' + Math.round(n).toLocaleString('en-US') : '$' + n.toFixed(2);

export const TIER_LABEL: Record<Tier, string> = { 1: 'Small', 2: 'Mid', 3: 'Frontier' };

export const TASK_LABEL: Record<Task, string> = {
  chat: 'Chat assistant',
  classification: 'Classification / extraction',
  summarisation: 'Summarisation',
  code: 'Code generation',
  rag: 'RAG / Q&A',
  agentic: 'Agentic / multi-step',
};

export const QUALITY_LABEL: Record<Quality, string> = {
  frontier: 'Must stay frontier',
  good_enough: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};
