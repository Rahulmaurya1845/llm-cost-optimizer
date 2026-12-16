import { MODELS } from '../src/lib/pricing.js';
import { buildPublicReport } from '../src/lib/report.js';
import { dbConfig, dbInsert, dbSelect } from './_lib/db.js';
import { ID_RE, clientIp, hashIp, json, newId } from './_lib/http.js';

const MAX_BODY = 20_000; // bytes of JSON accepted
const PER_HOUR = 20; // reports per IP per hour

export async function POST(request: Request): Promise<Response> {
  if (!dbConfig()) return json({ error: 'storage_unavailable' }, 503);
  const text = await request.text().catch(() => '');
  if (text.length === 0 || text.length > MAX_BODY) return json({ error: 'bad_request' }, 400);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ error: 'bad_request' }, 400); }

  const built = buildPublicReport(body, MODELS);
  if (!built.ok) return json({ error: 'invalid' }, 400);

  const ipHash = await hashIp(clientIp(request));
  const since = encodeURIComponent(new Date(Date.now() - 3_600_000).toISOString());
  const recent = await dbSelect<{ id: string }>('reports', `ip_hash=eq.${ipHash}&created_at=gte.${since}&select=id`);
  if (recent && recent.length >= PER_HOUR) return json({ error: 'rate_limited' }, 429);

  const id = newId(10);
  const saved = await dbInsert('reports', { id, payload: built.report, ip_hash: ipHash });
  return saved.ok ? json({ id }) : json({ error: 'storage_error', status: saved.status }, 502);
}

export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!ID_RE.test(id)) return json({ error: 'not_found' }, 404);
  const rows = await dbSelect<{ payload: unknown }>('reports', `id=eq.${id}&select=payload`);
  if (!rows || rows.length === 0) return json({ error: 'not_found' }, 404);
  return json(rows[0].payload, 200, { 'Cache-Control': 'public, s-maxage=3600' });
}