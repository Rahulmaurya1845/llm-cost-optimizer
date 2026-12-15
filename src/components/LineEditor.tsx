import { MODELS } from '../lib/pricing';
import { QUALITY_LABEL, TASK_LABEL } from '../lib/format';
import type { Quality, Task, WorkloadLine } from '../lib/types';

interface Props {
  index: number;
  line: WorkloadLine;
  canRemove: boolean;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}

const providers = [...new Set(MODELS.map((m) => m.provider))];
const input = 'mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm focus:outline-2 focus:outline-indigo-600';

export default function LineEditor({ index, line, canRemove, onChange, onRemove }: Props) {
  const set = (field: keyof WorkloadLine, value: WorkloadLine[keyof WorkloadLine]) =>
    onChange({ [field]: value, inferred: line.inferred.filter((f) => f !== field) } as Partial<WorkloadLine>);
  const flag = (field: string) => (line.inferred.includes(field) ? ' ring-2 ring-amber-400 bg-amber-50' : '');
  const num = (field: 'requests' | 'inTok' | 'outTok', min: number) => (
    <input
      type="number" min={min} inputMode="numeric" className={input + flag(field)} value={line[field]}
      onChange={(e) => set(field, Math.max(min, Math.floor(Number(e.target.value) || 0)))}
    />
  );
  const share = (field: 'prefixShare' | 'batchShare') => (
    <input
      type="number" min={0} max={100} inputMode="numeric" className={input + flag(field)}
      value={Math.round(line[field] * 100)}
      onChange={(e) => set(field, Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100)}
    />
  );
  const id = (f: string) => `${f}-${line.id}`;

  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <legend className="px-2 text-sm font-semibold text-slate-700">Workload line {index + 1}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label htmlFor={id('model')} className="text-sm">Current model
          <select id={id('model')} className={input + flag('modelId')} value={line.modelId} onChange={(e) => set('modelId', e.target.value)}>
            {providers.map((p) => (
              <optgroup key={p} label={p}>
                {MODELS.filter((m) => m.provider === p).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </optgroup>
            ))}
          </select>
        </label>
        <label htmlFor={id('task')} className="text-sm">Task type
          <select id={id('task')} className={input + flag('task')} value={line.task} onChange={(e) => set('task', e.target.value as Task)}>
            {Object.entries(TASK_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label htmlFor={id('req')} className="text-sm">Requests per month{num('requests', 0)}</label>
        <label htmlFor={id('q')} className="text-sm">Quality requirement
          <select id={id('q')} className={input + flag('quality')} value={line.quality} onChange={(e) => set('quality', e.target.value as Quality)}>
            {Object.entries(QUALITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="text-sm">Avg input tokens / request{num('inTok', 1)}</label>
        <label className="text-sm">Avg output tokens / request{num('outTok', 1)}</label>
        <label className="text-sm">Repeated prefix (% of input, e.g. system prompt){share('prefixShare')}</label>
        <label className="text-sm">Can wait 24h (% of requests){share('batchShare')}</label>
      </div>
      {line.inferred.length > 0 && (
        <p className="mt-3 text-xs text-amber-800">Highlighted fields were estimated by the AI. Please check them.</p>
      )}
      {canRemove && (
        <button type="button" onClick={onRemove} className="mt-3 text-sm text-red-700 underline">Remove this line</button>
      )}
    </fieldset>
  );
}
