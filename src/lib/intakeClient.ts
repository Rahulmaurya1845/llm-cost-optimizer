import { validateIntake, type IntakeLine } from './intake';

export type IntakeResult = { ok: true; lines: IntakeLine[] } | { ok: false; message: string };

const MESSAGES: Record<string, string> = {
  rate_limited: 'Too many AI requests from your network. Please fill the form manually or try again in a few minutes.',
  daily_cap: 'The AI helper has reached its daily limit. Please use the manual form below, it works the same.',
  ai_disabled: 'The AI helper is switched off right now. Please use the manual form below.',
  too_long: 'That description is too long. Shorten it, or use the manual form.',
  invalid_output: 'The AI answer could not be read safely, so nothing was filled in. Please use the manual form.',
};

/** Calls the serverless endpoint. Any failure becomes a clear message; the manual form always still works. */
export async function requestIntake(text: string, modelIds: readonly string[]): Promise<IntakeResult> {
  try {
    const res = await fetch('/api/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(15000),
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const code = typeof data === 'object' && data && 'error' in data ? String((data as { error: unknown }).error) : '';
      return { ok: false, message: MESSAGES[code] ?? 'The AI helper is unavailable. Please use the manual form below.' };
    }
    const checked = validateIntake(data, modelIds); // validate again on the client: never trust the network
    return checked.ok ? checked : { ok: false, message: MESSAGES.invalid_output };
  } catch {
    return { ok: false, message: 'The AI helper timed out or is offline. Please use the manual form below.' };
  }
}
