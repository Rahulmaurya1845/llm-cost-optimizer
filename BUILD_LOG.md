## Day 1 — 2026-12-11
**Hours worked:** 3
**Shipped today:** Cost engine in TypeScript (downgrade, routing, caching, batch, committed discount applied in a fixed order so savings are not double-counted), 6 passing tests, and a React + Tailwind demo page showing the engine live in the browser. Pushed the repo to GitHub.
**Learned:** Lever order matters. Caching and batch savings must be calculated on the model I recommend, not the current one, otherwise savings get counted twice. Also learned that vitest and the newest vite must be upgraded together, or npm throws a peer dependency conflict.
**Stuck on:** npm ERESOLVE dependency conflict between vitest and the vite plugins. Fixed by upgrading vitest, vite and the React plugin together instead of forcing the install. Demo prices in the page are placeholders, not real.
**Tomorrow:** Collect real prices from the official pricing pages for 6 providers, write PRICING_SOURCES.md and MODEL_TIERS.md, and book 3 customer calls.
"Deployed to Vercel: https://llm-cost-optimizer-sigma.vercel.app/"  