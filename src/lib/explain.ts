import type { Line, LineResult, Model } from './types';

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** One deterministic sentence naming the biggest lever for a line. No AI involved. */
export function reasonFor(r: LineResult, l: Line, current: Model, rec: Model, small: Model): string {
  const entries = Object.entries(r.savings) as [keyof LineResult['savings'], number][];
  const [lever, amount] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  if (r.totalSavings < 0.5 || amount < 0.5) return 'Already efficient: there is no meaningful saving on this line.';
  switch (lever) {
    case 'downgrade':
      return `Switch ${current.name} to ${rec.name}: it meets your quality bar for this task at a lower price.`;
    case 'routing':
      return `Keep ${rec.name} for hard requests and send about ${pct(r.routeShare)} of easy ones to ${small.name}.`;
    case 'caching':
      return `${pct(l.prefixShare)} of your input is a repeated prefix, and cached reads on ${rec.name} cost far less.`;
    case 'batch':
      return `${pct(l.batchShare)} of traffic can wait 24 hours, so batch pricing cuts the cost of that share.`;
    default:
      return `Little else to optimise on this line; the committed-capacity discount is the main saving.`;
  }
}
