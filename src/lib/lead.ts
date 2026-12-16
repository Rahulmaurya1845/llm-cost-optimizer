import { z } from 'zod';

export const SPEND_BANDS = ['under_100', '100_1k', '1k_10k', 'over_10k'] as const;
export const SPEND_LABEL: Record<(typeof SPEND_BANDS)[number], string> = {
  under_100: 'Under $100 / month',
  '100_1k': '$100 to $1,000 / month',
  '1k_10k': '$1,000 to $10,000 / month',
  over_10k: 'Over $10,000 / month',
};

const optionalText = z.string().trim().max(100).optional();

export const leadSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalText,
  role: optionalText,
  spendBand: z.enum(SPEND_BANDS).optional(),
  kind: z.enum(['report', 'call', 'price_alert']),
  reportId: z.string().regex(/^[a-z0-9]{8,16}$/).optional(),
  website: z.string().optional(), // honeypot: real users never fill it
});
export type LeadInput = z.infer<typeof leadSchema>;
