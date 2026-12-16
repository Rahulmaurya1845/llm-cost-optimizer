import { MODELS } from '../lib/pricing';
import { analyseLine, topOptions } from '../lib/engine';
import { reasonFor } from '../lib/explain';
import { TASK_LABEL, TIER_LABEL, usd } from '../lib/format';
import type { LineResult, WorkloadLine } from '../lib/types';

const LEVERS: { key: keyof LineResult['savings']; label: string }[] = [
  { key: 'downgrade', label: 'Model downgrade' },
  { key: 'routing', label: 'Routing' },
  { key: 'caching', label: 'Prompt caching' },
  { key: 'batch', label: 'Batch pricing' },
  { key: 'committed', label: 'Committed capacity (20%)' },
];
const byId = (id: string) => MODELS.find((m) => m.id === id)!;

export default function Results({ lines }: { lines: WorkloadLine[] }) {
  const rows = lines.map((l) => ({ l, r: analyseLine(MODELS, l), opts: topOptions(MODELS, l) }));
  const current = rows.reduce((s, x) => s + x.r.stages.current, 0);
  const optimised = rows.reduce((s, x) => s + x.r.stages.committed, 0);
  const monthly = current - optimised;
  const lever = LEVERS.map((v) => ({ ...v, value: rows.reduce((s, x) => s + x.r.savings[v.key], 0) }));
  const max = Math.max(...lever.map((v) => v.value), 0.01);

  return (
    <section aria-labelledby="res-h" className="space-y-6">
      <h2 id="res-h" className="text-2xl font-bold">Your results</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-100 p-5 text-center"><p className="text-sm text-slate-700">Current monthly spend</p><p className="text-3xl font-extrabold">{usd(current)}</p></div>
        <div className="rounded-xl bg-emerald-100 p-5 text-center"><p className="text-sm text-emerald-900">Optimised monthly spend</p><p className="text-3xl font-extrabold text-emerald-900">{usd(optimised)}</p></div>
        <div className="rounded-xl bg-indigo-700 p-5 text-center text-white"><p className="text-sm">Annual savings</p><p className="text-3xl font-extrabold">{usd(monthly * 12)}</p></div>
      </div>

      {monthly > 1000 && (
        <aside className="rounded-xl border-2 border-indigo-600 bg-indigo-50 p-5">
          <p className="text-lg font-bold text-indigo-900">You could save about {usd(monthly)} a month.</p>
          <p className="text-sm text-indigo-900">Meterline's committed capacity and routing gateway can capture more of this. Book a 20-minute call with the team.</p>
          <p className="mt-2 text-sm font-medium text-indigo-900">Tick "I'd like a call with Meterline" in the save form below.</p>
        </aside>
      )}
      {monthly < 50 && (
        <aside className="rounded-xl border border-slate-300 bg-white p-5">
          <p className="font-semibold">Honest answer: your setup is already efficient.</p>
          <p className="text-sm text-slate-700">We found about {usd(Math.max(monthly, 0))} a month of possible savings, which is not worth the effort of changing anything. We'd rather say so than invent savings. Prices drop often, so tick "Tell me when prices drop for my stack" in the save form below.</p>
        </aside>
      )}

      <div>
        <h3 className="font-semibold">Where the savings come from</h3>
        <p className="text-xs text-slate-600">Levers are applied in this order so nothing is counted twice: downgrade, routing, caching, batch, then the committed discount on what is left.</p>
        <ul className="mt-2 space-y-2">
          {lever.map((v) => (
            <li key={v.key} className="text-sm">
              <div className="flex justify-between"><span>{v.label}</span><span className="font-medium">{usd(v.value)}/mo</span></div>
              <div className="h-3 rounded bg-slate-200" role="presentation"><div className="h-3 rounded bg-indigo-600" style={{ width: `${(v.value / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <h3 className="font-semibold">Line by line</h3>
        {rows.map(({ l, r, opts }, i) => {
          const cur = byId(l.modelId), rec = byId(r.recommendedId), small = byId(r.smallId);
          return (
            <article key={l.id} className="rounded-xl border border-slate-200 bg-white p-4">
              <h4 className="font-semibold">Line {i + 1}: {TASK_LABEL[l.task]}</h4>
              <p className="mt-1 text-sm">{cur.name} <span className="text-slate-500">({usd(r.stages.current)}/mo)</span> → <strong>{rec.name}{r.routeShare > 0 ? ` + ${small.name} routing` : ''}</strong> <span className="text-slate-500">({usd(r.stages.committed)}/mo)</span> · saves <strong>{usd(r.totalSavings)}/mo</strong></p>
              <p className="mt-1 text-sm text-slate-700">{reasonFor(r, l, cur, rec, small)}</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Top three model options for line {i + 1}</caption>
                  <thead><tr className="text-slate-600"><th className="pr-3">Model</th><th className="pr-3">Monthly (list)</th><th className="pr-3">Quality tier</th><th>Trade-off</th></tr></thead>
                  <tbody>
                    {opts.map((o, k) => (
                      <tr key={o.model.id} className="border-t border-slate-100">
                        <td className="py-1 pr-3">{o.model.name}</td>
                        <td className="pr-3">{usd(o.monthly)}</td>
                        <td className="pr-3">{TIER_LABEL[o.tier]}</td>
                        <td>{k === 0 ? 'Cheapest that meets your bar' : `${usd(o.monthly - opts[0].monthly)} more per month than the cheapest`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </div>
      <p className="text-xs text-slate-600">Prices are list prices from each provider's official page (see PRICING_SOURCES.md). Savings are estimates: test a cheaper model on your own data before switching.</p>
    </section>
  );
}
