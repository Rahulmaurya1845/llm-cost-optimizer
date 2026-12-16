import { dbSelect } from './_lib/db.js';
import { ID_RE, escapeHtml, originOf } from './_lib/http.js';
import { isPublicReport, type PublicReport } from '../src/lib/report.js';
import { MODELS } from '../src/lib/pricing.js';
import { usd } from '../src/lib/format.js';

/**
 * /r/:id lands here (see vercel.json). Social crawlers do not run JavaScript, so the preview tags
 * must be in this server-rendered HTML. Real visitors are sent on to the app with a tiny script.
 */
export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const rows = ID_RE.test(id) ? await dbSelect<{ payload: unknown }>('reports', `id=eq.${id}&select=payload`) : null;
  const payload = rows?.[0]?.payload;
  if (!payload || !isPublicReport(payload, MODELS)) {
    return new Response('<!doctype html><title>Report not found</title><p>This report does not exist.</p><p><a href="/">Run your own</a></p>', {
      status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }
  const t = (payload as PublicReport).totals;
  const origin = originOf(request);
  const title = `Potential savings: ${usd(t.annualSavings)} a year on LLM costs`;
  const desc = `Spend ${usd(t.currentMonthly)}/mo today, about ${usd(t.optimisedMonthly)}/mo optimised. Free LLM cost report.`;
  const url = `${origin}/r/${id}`;
  const img = `${origin}/api/og?id=${id}`;
  const e = escapeHtml;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">
<meta property="og:type" content="website"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:url" content="${e(url)}"><meta property="og:image" content="${e(img)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}">
<meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${e(img)}">
<script>location.replace('/?report=${id}')</script></head>
<body><p>${e(title)}</p><noscript><p><a href="/?report=${id}">Open the report</a></p></noscript></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600' } });
}
