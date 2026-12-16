// Tiny Supabase REST client (server only). Uses the service role key, which never reaches the browser.
interface Cfg { url: string; key: string }
export interface DbResult { ok: boolean; status: number }

export function dbConfig(): Cfg | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ''), key } : null;
}

// New-style keys (sb_secret_...) must be sent in the apikey header only.
// Older service_role keys (long text starting with eyJ) also need the Authorization header.
const hdr = (c: Cfg) => ({
  apikey: c.key,
  ...(c.key.startsWith('sb_') ? {} : { Authorization: `Bearer ${c.key}` }),
  'Content-Type': 'application/json',
});

// Failures are logged (status + start of Supabase's message, never the key) so they show up in Vercel Logs.
async function logFailure(what: string, r: Response): Promise<void> {
  console.error(what, r.status, (await r.text().catch(() => '')).slice(0, 200));
}

export async function dbInsert(table: string, row: Record<string, unknown>): Promise<DbResult> {
  const c = dbConfig();
  if (!c) return { ok: false, status: 0 };
  try {
    const r = await fetch(`${c.url}/rest/v1/${table}`, {
      method: 'POST', headers: { ...hdr(c), Prefer: 'return=minimal' }, body: JSON.stringify(row), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) await logFailure(`db insert ${table} failed`, r);
    return { ok: r.ok, status: r.status };
  } catch (e) {
    console.error(`db insert ${table} error`, String(e));
    return { ok: false, status: 0 };
  }
}

export async function dbSelect<T>(table: string, query: string): Promise<T[] | null> {
  const c = dbConfig();
  if (!c) return null;
  try {
    const r = await fetch(`${c.url}/rest/v1/${table}?${query}`, { headers: hdr(c), signal: AbortSignal.timeout(8000) });
    if (!r.ok) {
      await logFailure(`db select ${table} failed`, r);
      return null;
    }
    return (await r.json()) as T[];
  } catch (e) {
    console.error(`db select ${table} error`, String(e));
    return null;
  }
}

export async function dbRpc(fn: string, args: Record<string, unknown>): Promise<number | null> {
  const c = dbConfig();
  if (!c) return null;
  try {
    const r = await fetch(`${c.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: hdr(c), body: JSON.stringify(args), signal: AbortSignal.timeout(8000) });
    if (!r.ok) {
      await logFailure(`db rpc ${fn} failed`, r);
      return null;
    }
    const v: unknown = await r.json();
    return typeof v === 'number' ? v : null;
  } catch (e) {
    console.error(`db rpc ${fn} error`, String(e));
    return null;
  }
}