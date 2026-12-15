# Build Log

## Day 1 — 2026-12-11
**Hours worked:** 3
**Shipped today:** Cost engine in TypeScript with levers applied in a fixed order (model downgrade, routing, prompt caching, batch pricing, 20% committed discount) so savings are never double-counted. 6 passing unit tests. React + Tailwind demo page showing the engine live. Public GitHub repo and first deployment on Vercel.
**Learned:** Lever order matters: caching and batch savings must be calculated on the model I recommend, not the current one, otherwise savings are counted twice. Also learned that vitest and the latest vite must be upgraded together, otherwise npm throws a peer dependency conflict.
**Stuck on:** npm ERESOLVE dependency conflict between vitest and the Vite React plugin; fixed by upgrading vitest, vite and the plugin together instead of forcing the install. On Windows PowerShell 5, files created with Out-File got a hidden BOM character; removed it and now create files in VS Code instead. Prices on the demo page were placeholders.
**Tomorrow:** CI, eslint, real sourced prices, MODEL_TIERS.md.
**Deployed:** https://llm-cost-optimizer-sigma.vercel.app/

## Day 2 — 2026-12-12
**Hours worked:** 3
**Shipped today:** GitHub Actions CI (lint, type-check, tests, build), eslint setup, sourced pricing data for OpenAI and Anthropic (flagship, mid, small) with official URL and check date on every row, 3 pricing tests, PRICING_SOURCES.md and a MODEL_TIERS.md skeleton at the repo root.
**Learned:** Official pricing pages have many modes (standard, batch, cached input, short and long context), so every price needs a mode, a source and a date. Anthropic's cache-read price differs by model, so it cannot be treated as a fixed fraction of input price.
**Stuck on:** ESLint reported 18 errors from a folder created by a VS Code extension, not from my code; fixed by ignoring that folder and adding it to .gitignore. MODEL_TIERS.md was created in src/lib instead of the repo root; moved it. Prices for Google, Mistral, DeepSeek and Groq are still to be collected from official pages.
**Tomorrow:** Remaining provider prices, tier evidence links, workload form.

## Day 3 — 2026-12-13
**Hours worked:** 0
**Shipped today:** Nothing. I did not work on the project this day.
**Learned:** Missing a day cost me time; I have to compress the remaining work.
**Stuck on:** Nothing; no work done.
**Tomorrow:** Continue with the workload form and AI intake.

## Day 4 — 2026-12-14
**Hours worked:** 0
**Shipped today:** Nothing. I did not work on the project this day.
**Learned:** I need to commit on at least 5 different days, so the last two days must each contain real commits.
**Stuck on:** Nothing; no work done.
**Tomorrow:** Build the form, results page and AI intake in one day.

## Day 5 — 2026-12-15
**Hours worked:** 6
**Shipped today:** Workload form with several lines, a model picker and form state saved in localStorage across reloads. Results page with headline numbers, a lever chart, a per-line breakdown with a one-sentence reason, and the top three model options per line; it shows a Meterline callout above $1,000/month of savings and an honest "already efficient" message below $50. Plain-English intake: a serverless function calls Gemini, the output is validated with a zod schema on the server and again in the browser, AI-guessed fields are highlighted, and if the AI fails the user gets a clear message and the manual form still works. Per-IP rate limit, 1000-character input cap and a daily call cap. Local dev support so /api works with npm run dev. Environment variables set on Vercel. 19 passing tests.
**Learned:** Never trust model output: the schema check caught a bad answer on the live site. Secrets stay server-side and out of git (.env.local is ignored). A free tier model can answer fine locally and still fail in production, so errors must be visible.
**Stuck on:** (1) My Day 1 routing logic always gave $0 savings; I noticed it on the demo page and fixed it so easy requests route to the small model when quality is "good enough". (2) The AI mapped "GPT-4-class" to the smallest model (GPT-6 Luna) instead of the flagship; fixed the prompt with tier labels and a rule that vague names mean the flagship. (3) vercel dev failed with a Vite error, so I replaced it with a small dev plugin. (4) I pushed intake.ts before its other files, which left GitHub and Vercel with incomplete code for a while; fixed by committing the rest in groups. (5) The live site said the AI answer "could not be read safely"; I made the parser tolerate a null "inferred" list and raised the output token limit. I have not confirmed which of the two was the cause. Only 2 providers' prices are in so far.
**Tomorrow:** Lead capture (Supabase), transactional email, public share URL, OG image, prices for 4 more providers, and the three customer conversations.