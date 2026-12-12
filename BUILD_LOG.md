## Day 1 — 2026-12-11
**Hours worked:** 3
**Shipped today:** Cost engine in TypeScript (downgrade, routing, caching, batch, committed discount applied in a fixed order so savings are not double-counted), 6 passing tests, and a React + Tailwind demo page showing the engine live in the browser. Pushed the repo to GitHub.
**Learned:** Lever order matters. Caching and batch savings must be calculated on the model I recommend, not the current one, otherwise savings get counted twice. Also learned that vitest and the newest vite must be upgraded together, or npm throws a peer dependency conflict.
**Stuck on:** npm ERESOLVE dependency conflict between vitest and the vite plugins. Fixed by upgrading vitest, vite and the React plugin together instead of forcing the install. Demo prices in the page are placeholders, not real.
**Tomorrow:** Collect real prices from the official pricing pages for 6 providers, write PRICING_SOURCES.md and MODEL_TIERS.md, and book 3 customer calls.
"Deployed to Vercel: https://llm-cost-optimizer-sigma.vercel.app/"  

## Day 2 — 2026-12-12
**Hours worked:** 3
**Shipped today:** GitHub Actions CI that runs lint, type-check, tests and build on every push. ESLint setup. Sourced pricing data for OpenAI and Anthropic (flagship, mid and small models) with the official URL and check date on every row. 3 new pricing tests (sources present, prices valid, unique ids), so 9 tests pass in total. PRICING_SOURCES.md and a MODEL_TIERS.md skeleton at the repo root.
**Learned:** Official pricing pages have many modes (standard, batch, fast, cached input, short and long context), so every price needs a mode, a source and a date. Anthropic's cache-read price differs by model, so it cannot be treated as a fixed fraction of input price. Google's page has promotional prices that change on fixed dates, so I need to record which one I use.
**Stuck on:** ESLint reported 18 errors from a folder created by a VS Code extension, not from my code; fixed by ignoring that folder and adding it to .gitignore. MODEL_TIERS.md was created inside src/lib instead of the repo root; moved it. Prices for Google, Mistral, DeepSeek and Groq are still to be collected from the official pages.
**Tomorrow:** Add the remaining four providers' prices, fill in tier evidence links, and build the workload input form with saved state.