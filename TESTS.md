# Tests

Run all: `npm test` (vitest). CI runs lint, type-check, tests and build on every push to main.

| File | Covers |
|---|---|
| `src/lib/engine.test.ts` | Current cost maths; downgrade picks cheapest model meeting the tier; frontier requirement blocks downgrade and routing; **levers are not double-counted** (savings sum to total, caching computed on the recommended model); zero caching/batch savings when share is 0; already-efficient setup has no downgrade savings; routing sends easy chat traffic to the small model; top-3 options are sorted and meet the quality bar |
| `src/lib/intake.test.ts` | LLM output validation: accepts JSON and fenced JSON; rejects prose; rejects unknown model id; rejects out-of-range numbers and bad task; rejects empty/oversized line lists; prompt fences user text and lists only known ids |
| `src/lib/pricing.test.ts` | Every price has an https source and check date; prices positive and cache read not dearer than input; unique model ids |
