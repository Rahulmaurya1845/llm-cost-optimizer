import { useEffect, useState } from 'react';
import { SPEND_BANDS, SPEND_LABEL } from '../lib/lead';
import type { WorkloadLine } from '../lib/types';

const input = 'mt-1 w-full rounded-md border border-slate-300 bg-white p-2 text-sm focus:outline-2 focus:outline-indigo-600';
const publicFields = ({ modelId, requests, inTok, outTok, task, quality, prefixShare, batchShare }: WorkloadLine) =>
  ({ modelId, requests, inTok, outTok, task, quality, prefixShare, batchShare });

const ERRORS: Record<string, string> = {
  rate_limited: 'Too many requests from your network. Please try again later.',
  storage_unavailable: 'Saving is not available right now. You can still use the results above.',
  invalid: 'Please check the email address and try again.',
  storage_error: 'Saving failed on the server. Please try again in a minute.',
};
const withCode = (text: string, status?: number) => (status === undefined ? text : `${text} (code ${status})`);

export default function ShareSave({ lines, monthlySavings }: { lines: WorkloadLine[]; monthlySavings: number }) {
  const key = JSON.stringify(lines.map(publicFields));
  const [reportId, setReportId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: 'info' | 'error' | 'ok'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [wantsCall, setWantsCall] = useState(false);
  const [wantsAlert, setWantsAlert] = useState(false);

  // If the user edits the workload after saving, the old link would be stale.
  useEffect(() => setReportId(null), [key]);

  async function ensureReport(): Promise<string | null> {
    if (reportId) return reportId;
    try {
      const res = await fetch('/api/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lines: lines.map(publicFields) }), signal: AbortSignal.timeout(15000),
      });
      const data = (await res.json().catch(() => null)) as { id?: string; error?: string; status?: number } | null;
      if (!res.ok || !data?.id) {
        setMsg({ kind: 'error', text: withCode(ERRORS[data?.error ?? ''] ?? 'Could not create the link. Please try again.', data?.status) });
        return null;
      }
      setReportId(data.id);
      return data.id;
    } catch {
      setMsg({ kind: 'error', text: 'Could not reach the server. Please try again.' });
      return null;
    }
  }

  const shareUrl = reportId ? `${location.origin}/r/${reportId}` : '';

  async function makeLink() {
    setBusy(true); setMsg(null);
    const id = await ensureReport();
    if (id) setMsg({ kind: 'ok', text: 'Public link created. It shows models, volumes and savings only: never your email or company.' });
    setBusy(false);
  }

  async function copy() {
    try { await navigator.clipboard.writeText(shareUrl); setMsg({ kind: 'ok', text: 'Link copied.' }); }
    catch { setMsg({ kind: 'info', text: 'Select the link and copy it manually.' }); }
  }

  async function submit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setMsg(null);
    const id = await ensureReport();
    if (!id) { setBusy(false); return; }
    const kind = wantsCall && monthlySavings > 1000 ? 'call' : wantsAlert && monthlySavings < 50 ? 'price_alert' : 'report';
    const clean = (k: string) => String(f.get(k) ?? '').trim() || undefined;
    try {
      const res = await fetch('/api/lead', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ email: clean('email'), company: clean('company'), role: clean('role'), spendBand: clean('spendBand'), kind, reportId: id, website: clean('website') }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; emailed?: boolean; error?: string; status?: number } | null;
      if (!res.ok || !data?.ok) setMsg({ kind: 'error', text: withCode(ERRORS[data?.error ?? ''] ?? 'Could not save. Please try again.', data?.status) });
      else setMsg({ kind: 'ok', text: data.emailed ? 'Saved. Check your inbox for the report link.' : 'Saved. The email could not be sent right now, but your link is above.' });
    } catch {
      setMsg({ kind: 'error', text: 'Could not reach the server. Please try again.' });
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="save-h" className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 id="save-h" className="text-lg font-semibold">Save and share this report</h2>

      <div className="mt-3">
        <button type="button" onClick={makeLink} disabled={busy} className="rounded-md border border-slate-400 px-4 py-2 text-sm disabled:opacity-50">
          {reportId ? 'Link ready' : 'Get a shareable link'}
        </button>
        {reportId && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <input readOnly aria-label="Public report link" value={shareUrl} className="min-w-0 flex-1 rounded-md border border-slate-300 bg-slate-50 p-2" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" onClick={copy} className="rounded-md bg-slate-800 px-3 py-2 text-white">Copy</button>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-2">
        <p className="text-sm text-slate-700 sm:col-span-2">Want it in your inbox? Enter your email. Only the email is required.</p>
        <label className="text-sm sm:col-span-2">Email
          <input name="email" type="email" required autoComplete="email" maxLength={254} className={input} />
        </label>
        <label className="text-sm">Company (optional)<input name="company" maxLength={100} autoComplete="organization" className={input} /></label>
        <label className="text-sm">Your role (optional)<input name="role" maxLength={100} className={input} /></label>
        <label className="text-sm sm:col-span-2">Monthly LLM spend (optional)
          <select name="spendBand" defaultValue="" className={input}>
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((b) => <option key={b} value={b}>{SPEND_LABEL[b]}</option>)}
          </select>
        </label>
        {/* Honeypot: hidden from people and screen readers; bots fill it. */}
        <div aria-hidden="true" className="absolute left-[-9999px]">
          <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        {monthlySavings > 1000 && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={wantsCall} onChange={(e) => setWantsCall(e.target.checked)} /> I'd like a call with Meterline
          </label>
        )}
        {monthlySavings < 50 && (
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" checked={wantsAlert} onChange={(e) => setWantsAlert(e.target.checked)} /> Tell me when prices drop for my stack
          </label>
        )}
        <div className="sm:col-span-2">
          <button type="submit" disabled={busy} className="rounded-md bg-indigo-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">Email me this report</button>
          <p className="mt-2 text-xs text-slate-600">We store your email and optional details to send this report and, if you asked, to follow up. No spam. The public link never shows them.</p>
        </div>
      </form>
      <p role="status" aria-live="polite" className={`mt-3 text-sm ${msg?.kind === 'error' ? 'text-red-700' : 'text-slate-800'}`}>{msg?.text}</p>
    </section>
  );
}