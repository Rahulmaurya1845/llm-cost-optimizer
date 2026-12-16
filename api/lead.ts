import { leadSchema } from '../src/lib/lead.js';
import { dbConfig, dbInsert, dbSelect } from './_lib/db.js';
import { clientIp, escapeHtml, hashIp, json, originOf } from './_lib/http.js';

const PER_HOUR = 5; // lead submissions per IP per hour

async function sendEmail(to: string, link: string, kind: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const from = process.env.EMAIL_FROM ?? 'LLM Cost Optimizer <onboarding@resend.dev>';
  const extra =
    kind === 'call' ? '<p>Thanks for asking for a call. The Meterline team will reach out.</p>'
    : kind === 'price_alert' ? '<p>We will email you when prices change for your stack.</p>' : '';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [to], subject: 'Your LLM cost report',
        html: `<p>Here is your report:</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>${extra}<p style="color:#666;font-size:12px">The link is public but contains no email or company name.</p>`,
      }),
      signal: AbortSignal.timeout(8000),
    });
    return r.ok;
  } catch { return false; }
}

export async function POST(request: Request): Promise<Response> {
  if (!dbConfig()) return json({ error: 'storage_unavailable' }, 503);
  const body: unknown = await request.json().catch(() => null);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) return json({ error: 'invalid' }, 400);
  const lead = parsed.data;

  // Honeypot: bots fill the hidden field. Pretend success, store nothing.
  if (lead.website && lead.website.length > 0) return json({ ok: true, emailed: false });

  const ipHash = await hashIp(clientIp(request));
  const since = encodeURIComponent(new Date(Date.now() - 3_600_000).toISOString());
  const recent = await dbSelect<{ id: string }>('leads', `ip_hash=eq.${ipHash}&created_at=gte.${since}&select=id`);
  if (recent && recent.length >= PER_HOUR) return json({ error: 'rate_limited' }, 429);

  const saved = await dbInsert('leads', {
    email: lead.email, company: lead.company ?? null, role: lead.role ?? null, spend_band: lead.spendBand ?? null,
    kind: lead.kind, report_id: lead.reportId ?? null, ip_hash: ipHash,
  });
  if (!saved.ok) return json({ error: 'storage_error', status: saved.status }, 502);

  // A failed email never loses the lead: it is already stored.
  const emailed = lead.reportId ? await sendEmail(lead.email, `${originOf(request)}/r/${lead.reportId}`, lead.kind) : false;
  return json({ ok: true, emailed });
}