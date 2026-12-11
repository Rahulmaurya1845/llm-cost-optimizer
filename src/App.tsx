import { useState } from 'react';
import { analyseLine } from './lib/engine';
import type { Line, Model } from './lib/types';

const t = (n: 1 | 2 | 3) => ({ chat: n, classification: n, summarisation: n, code: n, rag: n, agentic: n });
// DEMO PRICES ONLY - replaced with real, sourced prices on Day 2
const models: Model[] = [
  { id: 'big', provider: 'demo', name: 'Big model', inPer1M: 10, outPer1M: 30, cacheReadPer1M: 1, batchDiscount: 0.5, tiers: t(3) },
  { id: 'mid', provider: 'demo', name: 'Mid model', inPer1M: 2, outPer1M: 6, cacheReadPer1M: 0.2, batchDiscount: 0.5, tiers: t(2) },
  { id: 'small', provider: 'demo', name: 'Small model', inPer1M: 0.2, outPer1M: 0.6, cacheReadPer1M: 0.02, batchDiscount: 0.5, tiers: t(1) },
];

const usd = (n: number) => '$' + Math.round(n).toLocaleString();

export default function App() {
  const [requests, setRequests] = useState(100000);
  const line: Line = { modelId: 'big', requests, inTok: 1000, outTok: 200, task: 'chat',
    quality: 'good_enough', prefixShare: 0.5, batchShare: 0.3 };
  const r = analyseLine(models, line);

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-3xl font-bold">LLM Cost Optimizer (demo)</h1>
      <label className="mt-6 block">
        Requests per month
        <input type="number" value={requests} min={0}
          onChange={(e) => setRequests(Math.max(0, Number(e.target.value)))}
          className="mt-1 block w-full rounded border p-2" />
      </label>
      <div className="mt-6 grid grid-cols-3 gap-4 text-center">
        <div className="rounded bg-gray-100 p-4"><p>Current / month</p><p className="text-2xl font-bold">{usd(r.stages.current)}</p></div>
        <div className="rounded bg-green-100 p-4"><p>Optimised / month</p><p className="text-2xl font-bold">{usd(r.stages.committed)}</p></div>
        <div className="rounded bg-blue-100 p-4"><p>Annual savings</p><p className="text-2xl font-bold">{usd(r.totalSavings * 12)}</p></div>
      </div>
      <ul className="mt-6 space-y-1">
        {Object.entries(r.savings).map(([k, v]) => <li key={k}>{k}: {usd(v)} saved per month</li>)}
      </ul>
    </main>
  );
}