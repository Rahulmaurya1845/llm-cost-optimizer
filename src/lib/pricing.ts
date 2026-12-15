import type { Model } from './types';

export interface PricedModel extends Model {
  sourceUrl: string; // official pricing page
  checked: string; // YYYY-MM-DD you personally re-checked it
}

const t = (n: 1 | 2 | 3) => ({ chat: n, classification: n, summarisation: n, code: n, rag: n, agentic: n });

const OPENAI = 'https://developers.openai.com/api/docs/pricing';
const ANTHROPIC = 'https://platform.claude.com/docs/en/about-claude/pricing';
const CHECKED = '2026-12-12';

// Standard processing, short context. Batch = 50% off (both providers document this).
export const MODELS: PricedModel[] = [
  // ---- OpenAI (verified from official page) ----
  { id: 'openai-gpt-6.3-astra', provider: 'OpenAI', name: 'GPT-6.3 Astra', inPer1M: 8, outPer1M: 40, cacheReadPer1M: 0.4, batchDiscount: 0.5, tiers: t(3), sourceUrl: OPENAI, checked: CHECKED },
  { id: 'openai-gpt-6.1-terra', provider: 'OpenAI', name: 'GPT-6.1 Terra', inPer1M: 1, outPer1M: 5, cacheReadPer1M: 0.05, batchDiscount: 0.5, tiers: t(2), sourceUrl: OPENAI, checked: CHECKED },
  { id: 'openai-gpt-6-luna', provider: 'OpenAI', name: 'GPT-6 Luna', inPer1M: 0.1, outPer1M: 0.5, cacheReadPer1M: 0.01, batchDiscount: 0.5, tiers: t(1), sourceUrl: OPENAI, checked: CHECKED },
  // ---- Anthropic (verified from official page; Haiku 5.5 = prompts up to 100K tokens) ----
  { id: 'anthropic-fable-5.2', provider: 'Anthropic', name: 'Claude Fable 5.2', inPer1M: 8, outPer1M: 40, cacheReadPer1M: 0.2, batchDiscount: 0.5, tiers: t(3), sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: 'anthropic-sonnet-5.5', provider: 'Anthropic', name: 'Claude Sonnet 5.5', inPer1M: 2, outPer1M: 10, cacheReadPer1M: 0.1, batchDiscount: 0.5, tiers: t(2), sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: 'anthropic-haiku-5.5', provider: 'Anthropic', name: 'Claude Haiku 5.5', inPer1M: 0.1, outPer1M: 0.5, cacheReadPer1M: 0.01, batchDiscount: 0.5, tiers: t(1), sourceUrl: ANTHROPIC, checked: CHECKED },
  // TODO (you): Google Gemini, Mistral, DeepSeek, and one open-weight model on Groq/Together.
  // Copy numbers ONLY from the official page, then add a row like the ones above.
];
