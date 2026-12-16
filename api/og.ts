import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { dbSelect } from './_lib/db.js';
import { FONT_BASE64 } from './_lib/font.js';
import { ID_RE } from './_lib/http.js';
import { isPublicReport, type PublicReport } from '../src/lib/report.js';
import { MODELS } from '../src/lib/pricing.js';
import { usd } from '../src/lib/format.js';

type Style = Record<string, string | number>;
const el = (type: string, style: Style, children?: unknown) => ({ type, props: { style, children } });

const font = Buffer.from(FONT_BASE64, 'base64');
const fontData = font.buffer.slice(font.byteOffset, font.byteOffset + font.byteLength) as ArrayBuffer;

/** Dynamic 1200x630 preview image that shows the savings figure. Built only from stored, public numbers. */
export async function GET(request: Request): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id') ?? '';
  const rows = ID_RE.test(id) ? await dbSelect<{ payload: unknown }>('reports', `id=eq.${id}&select=payload`) : null;
  const payload = rows?.[0]?.payload;
  const t = payload && isPublicReport(payload, MODELS) ? (payload as PublicReport).totals : null;

  const tree = el('div', { width: 1200, height: 630, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 56, background: '#1e1b4b', color: 'white', fontFamily: 'Lato', fontWeight: 700 }, [
    el('div', { display: 'flex', fontSize: 34, color: '#c7d2fe' }, 'LLM Cost Optimizer'),
    el('div', { display: 'flex', flexDirection: 'column' }, [
      el('div', { display: 'flex', fontSize: 40, color: '#a5b4fc' }, t ? 'Potential savings per year' : 'Find out how much you can save'),
      el('div', { display: 'flex', fontSize: 150, color: '#34d399' }, t ? usd(t.annualSavings) : 'Free report'),
      el('div', { display: 'flex', fontSize: 38, color: '#e0e7ff' }, t ? `${usd(t.currentMonthly)}/mo today, ${usd(t.optimisedMonthly)}/mo optimised` : 'on your LLM API bill'),
    ]),
    el('div', { display: 'flex', fontSize: 28, color: '#a5b4fc' }, 'Free tool - prices from official provider pages'),
  ]);

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: [{ name: 'Lato', data: fontData, weight: 700, style: 'normal' }] });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' } });
}
