import { useEffect, useState } from 'react';
import Intake from './components/Intake';
import LineEditor from './components/LineEditor';
import Results from './components/Results';
import ShareSave from './components/ShareSave';
import SharedReport from './components/SharedReport';
import { computeTotals } from './lib/report';
import { loadLines, newLine, saveLines } from './lib/storage';
import { MODELS } from './lib/pricing';
import type { WorkloadLine } from './lib/types';

function Calculator() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => loadLines().filter((l) => MODELS.some((m) => m.id === l.modelId)));
  const [calculated, setCalculated] = useState(false);

  useEffect(() => saveLines(lines), [lines]);

  const update = (id: string, patch: Partial<WorkloadLine>) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-3xl font-extrabold">LLM Cost Optimizer</h1>
        <p className="text-slate-700">Find out how much of your LLM API bill you can cut. Free, no login.</p>
      </header>

      <Intake onLines={(ls) => { setLines(ls); setCalculated(false); }} />

      <section aria-labelledby="form-h" className="space-y-4">
        <h2 id="form-h" className="text-lg font-semibold">Your workload</h2>
        {lines.map((l, i) => (
          <LineEditor
            key={l.id} index={i} line={l} canRemove={lines.length > 1}
            onChange={(p) => update(l.id, p)} onRemove={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
          />
        ))}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => setLines((ls) => [...ls, newLine()])} disabled={lines.length >= 8}
            className="rounded-md border border-slate-400 px-4 py-2 text-sm">+ Add another workload line</button>
          <button type="button" onClick={() => setCalculated(true)}
            className="rounded-md bg-indigo-700 px-5 py-2 text-sm font-semibold text-white">Calculate savings</button>
        </div>
      </section>

      {calculated && (
        <>
          <Results lines={lines} />
          <ShareSave lines={lines} monthlySavings={computeTotals(lines, MODELS).monthlySavings} />
        </>
      )}
    </main>
  );
}

const REPORT_ID = /^[a-z0-9]{8,16}$/;

export default function App() {
  const shared = new URLSearchParams(location.search).get('report') ?? '';
  return REPORT_ID.test(shared) ? <SharedReport id={shared} /> : <Calculator />;
}
