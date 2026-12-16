import { MODELS } from '../src/lib/pricing.js';
import { buildPrompt, parseIntakeOutput, MAX_INPUT_CHARS } from '../src/lib/intake.js';
import { dbRpc } from './_lib/db.js';

// Abuse protection (best effort on serverless: memory is per instance; Day 5 moves counters to the database).
const RATE_LIMIT = 5; // requests per IP per window
const WINDOW_MS = 10 * 60 * 1000;
const DAILY_CAP = Number(process.env.DAILY_CAP ?? 150); // hard cap on LLM calls per UTC day
const hits = new Map<string, number[]>();
let capDay = '';
let capUsed = 0;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: 'ai_disabled' }, 503);

  const ip = (request.headers.get('x-forwarded-for') ?? 'unknown').split(',')[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= RATE_LIMIT) return json({ error: 'rate_limited' }, 429);

  const body = (await request.json().catch(() => null)) as { text?: unknown } | null;
  if (!body) return json({ error: 'bad_request' }, 400);
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (text.length === 0 || text.length > MAX_INPUT_CHARS) return json({ error: 'too_long' }, 400);

  const today = new Date().toISOString().slice(0, 10);
  // Hard daily cap. With a database configured the counter is atomic and shared by every serverless
  // instance; without one it falls back to per-instance memory (best effort).
  const dbCount = await dbRpc('increment_llm_calls', { d: today });
  if (dbCount !== null) {
    if (dbCount > DAILY_CAP) return json({ error: 'daily_cap' }, 503);
  } else {
    if (capDay !== today) { capDay = today; capUsed = 0; }
    if (capUsed >= DAILY_CAP) return json({ error: 'daily_cap' }, 503);
    capUsed += 1;
  }
  hits.set(ip, [...recent, now]);

  const { system, user } = buildPrompt(text, MODELS);
  const model = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0, maxOutputTokens: 3000 },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return json({ error: 'upstream' }, 502);
    const data = (await res.json()) as {
      candidates?: { finishReason?: string; content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const candidate = data.candidates?.[0];
    // Join every non-"thought" text part: some models put the JSON in more than one part.
    const raw = (candidate?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
    const parsed = parseIntakeOutput(raw, MODELS.map((m) => m.id));
    if (!parsed.ok) {
      // Debug info only (no user text, no key): why it failed and whether the model was cut off.
      const detail = { reason: parsed.reason, issues: parsed.reason === 'schema' ? parsed.issues : undefined, finish: candidate?.finishReason ?? 'none', length: raw.length };
      console.error('intake invalid output', JSON.stringify(detail));
      return json({ error: 'invalid_output', detail }, 502);
    }
    return json({ lines: parsed.lines });
  } catch {
    return json({ error: 'upstream' }, 502);
  }
}