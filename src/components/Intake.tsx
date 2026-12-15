import { useState } from 'react';
import { MODELS } from '../lib/pricing';
import { MAX_INPUT_CHARS, toWorkloadLine } from '../lib/intake';
import { requestIntake } from '../lib/intakeClient';
import type { WorkloadLine } from '../lib/types';

const EXAMPLE =
  'We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.';

export default function Intake({ onLines }: { onLines: (lines: WorkloadLine[]) => void }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<{ kind: 'idle' | 'loading' | 'ok' | 'error'; msg: string }>({ kind: 'idle', msg: '' });

  async function run() {
    setState({ kind: 'loading', msg: 'Reading your description…' });
    const res = await requestIntake(text, MODELS.map((m) => m.id));
    if (res.ok) {
      onLines(res.lines.map(toWorkloadLine));
      setState({ kind: 'ok', msg: 'Done. Review the highlighted values below, edit anything, then press Calculate.' });
    } else {
      setState({ kind: 'error', msg: res.message });
    }
  }

  return (
    <section aria-labelledby="intake-h" className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
      <h2 id="intake-h" className="font-semibold text-indigo-900">Describe your workload in plain English (optional)</h2>
      <label htmlFor="intake" className="sr-only">Workload description</label>
      <textarea
        id="intake" rows={3} maxLength={MAX_INPUT_CHARS} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={EXAMPLE} className="mt-2 w-full rounded-md border border-indigo-300 bg-white p-2 text-sm"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button" onClick={run} disabled={state.kind === 'loading' || text.trim().length < 10}
          className="rounded-md bg-indigo-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >Fill the form with AI</button>
        <button type="button" onClick={() => setText(EXAMPLE)} className="text-sm text-indigo-800 underline">Use example</button>
        <span className="text-xs text-slate-600">{text.length}/{MAX_INPUT_CHARS}. Don't paste secrets or customer data.</span>
      </div>
      <p role="status" aria-live="polite" className={`mt-2 text-sm ${state.kind === 'error' ? 'text-red-700' : 'text-slate-700'}`}>
        {state.msg}
      </p>
    </section>
  );
}
