import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MODELS } from './lib/pricing';
import { POST as reportPost, GET as reportGet } from '../api/report';
import { POST as leadPost } from '../api/lead';
import { GET as share } from '../api/share';
import { GET as og } from '../api/og';

const store: { reports: Record<string, unknown>[]; leads: Record<string, unknown>[]; emails: unknown[] } = { reports: [], leads: [], emails: [] };

function fakeFetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
  const url = String(input);
  const ok = (b: unknown) => Promise.resolve(new Response(JSON.stringify(b), { status: 200 }));
  if (url.startsWith('https://api.resend.com')) { store.emails.push(JSON.parse(String(init?.body))); return ok({ id: 'e1' }); }
  const table = /\/rest\/v1\/(\w+)/.exec(url)?.[1] ?? '';
  if (init?.method === 'POST') { (store as never as Record<string, unknown[]>)[table].push(JSON.parse(String(init.body))); return ok([]); }
  const id = /id=eq\.([a-z0-9]+)/.exec(url)?.[1];
  const rows = table === 'reports' && id ? store.reports.filter((r) => r.id === id).map((r) => ({ payload: r.payload })) : [];
  return ok(rows);
}

const goodBody = { lines: [{ modelId: MODELS[0].id, requests: 1000, inTok: 1000, outTok: 100, task: 'chat', quality: 'good_enough', prefixShare: 0.5, batchShare: 0 }] };
const post = (path: string, body: unknown) => new Request(`https://site.test${path}`, { method: 'POST', body: JSON.stringify(body) });

beforeEach(() => {
  store.reports = []; store.leads = []; store.emails = [];
  process.env.SUPABASE_URL = 'https://db.test'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  process.env.RESEND_API_KEY = 'resend-key'; process.env.SITE_URL = 'https://site.test';
  vi.stubGlobal('fetch', vi.fn(fakeFetch));
});
afterEach(() => vi.unstubAllGlobals());

describe('report + lead + share endpoints (mocked database and email)', () => {
  it('creates a report, then reads it back publicly without any personal data', async () => {
    const created = (await (await reportPost(post('/api/report', goodBody))).json()) as { id: string };
    expect(created.id).toMatch(/^[a-z0-9]{10}$/);
    const read = await reportGet(new Request(`https://site.test/api/report?id=${created.id}`));
    expect(read.status).toBe(200);
    expect(JSON.stringify(await read.json())).not.toMatch(/email|company/i);
    expect((await reportGet(new Request('https://site.test/api/report?id=../x'))).status).toBe(404);
  });
  it('stores a lead and sends an email with the report link; honeypot submissions store nothing', async () => {
    const id = ((await (await reportPost(post('/api/report', goodBody))).json()) as { id: string }).id;
    const res = await leadPost(post('/api/lead', { email: 'user@example.com', kind: 'report', reportId: id, company: 'Acme' }));
    expect(((await res.json()) as { emailed: boolean }).emailed).toBe(true);
    expect(store.leads).toHaveLength(1);
    expect(JSON.stringify(store.emails[0])).toContain(`https://site.test/r/${id}`);
    await leadPost(post('/api/lead', { email: 'bot@example.com', kind: 'report', website: 'http://spam' }));
    expect(store.leads).toHaveLength(1);
  });
  it('rejects an invalid lead', async () => {
    expect((await leadPost(post('/api/lead', { email: 'nope', kind: 'report' }))).status).toBe(400);
  });
  it('share page has Open Graph and Twitter card tags with the savings figure; unknown ids give 404', async () => {
    const id = ((await (await reportPost(post('/api/report', goodBody))).json()) as { id: string }).id;
    const html = await (await share(new Request(`https://site.test/api/share?id=${id}`))).text();
    expect(html).toContain('property="og:image"');
    expect(html).toContain('twitter:card" content="summary_large_image"');
    expect(html).toContain(`https://site.test/api/og?id=${id}`);
    expect(html).toMatch(/Potential savings: \$[\d.,]+ a year/);
    expect((await share(new Request('https://site.test/api/share?id=zzzzzzzzzz'))).status).toBe(404);
  });
  it('og endpoint returns a PNG image', async () => {
    const id = ((await (await reportPost(post('/api/report', goodBody))).json()) as { id: string }).id;
    const res = await og(new Request(`https://site.test/api/og?id=${id}`));
    expect(res.headers.get('content-type')).toContain('image/png');
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(2000);
  }, 30000);
});
