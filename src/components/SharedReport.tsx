import { useEffect, useState } from 'react';
import Results from './Results';
import { MODELS } from '../lib/pricing';
import { isPublicReport } from '../lib/report';
import type { WorkloadLine } from '../lib/types';

export default function SharedReport({ id }: { id: string }) {
  const [lines, setLines] = useState<WorkloadLine[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/report?id=${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('not found'))))
      .then((data: unknown) => {
        if (!alive) return;
        if (!isPublicReport(data, MODELS)) throw new Error('bad data');
        setLines(data.lines.map((l) => ({ ...l, id: crypto.randomUUID(), inferred: [] })));
      })
      .catch(() => alive && setError(true));
    return () => { alive = false; };
  }, [id]);

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <header>
        <h1 className="text-3xl font-extrabold">LLM Cost Optimizer</h1>
        <p className="text-slate-700">A shared report. It shows models, volumes and savings only.</p>
      </header>
      {error && <p role="alert" className="rounded-md bg-red-50 p-4 text-red-800">This report could not be found.</p>}
      {!error && !lines && <p role="status">Loading report…</p>}
      {lines && <Results lines={lines} />}
      <p><a href="/" className="inline-block rounded-md bg-indigo-700 px-5 py-2 font-semibold text-white">Run your own free report</a></p>
    </main>
  );
}
