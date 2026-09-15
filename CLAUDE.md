# Project Instructions

AI-powered SEO Content Intelligence platform. Pipeline: keyword → SERP → scrape top 10 → classify content type → deterministic fit score → human decision gate → aggregate intelligence → brief → outline → draft → QA → final content.

## Stack

- Next.js 16 (App Router) + TypeScript, React 19
- Tailwind CSS v4 with a hand-rolled token layer in `src/app/globals.css`
- Two AI backends behind one interface (`src/lib/ai/providers/`): the Anthropic SDK, and any OpenAI-compatible chat-completions endpoint. Zod validates every AI response.
- cheerio + jsdom + @mozilla/readability for scraping
- Postgres for storage, behind one interface in `src/lib/db.ts`. `DATABASE_URL` selects the `pg` pool; without it the app runs `@electric-sql/pglite`, the same engine compiled to WebAssembly, against `data/pgdata`, so local development needs nothing installed. The SQL is identical either way.
- Multi-user: accounts, sessions and per-account encrypted API keys. Every query is scoped to an owner.
- Bilingual interface (English default, Indonesian) via a hand-rolled dictionary in `src/i18n/`
- Vitest for tests

## Hard rules

**The Content Fit Score formula is frozen.** Rank weights: 20, 17.5, 15, 12.5, 10, 7.5, 6.25, 5, 3.75, 2.5. A matching rank ADDS its weight, a non-matching rank SUBTRACTS it. Range −100..+100. Never normalise it, never rescale it to 0..100, never let an LLM compute it. `tests/scoring.test.ts` locks this — if a change breaks those tests, the change is wrong.

- Keep every external API call server-side. Never expose keys to the browser.

**Ownership belongs in the SQL, not in a branch after the read.** `readOwnedJob` and `deleteOwnedJob` in `src/lib/store.ts` carry `user_id = $2` inside the statement, so "not yours" and "does not exist" are indistinguishable from outside. `writeJob` refuses to reassign a job to another owner (`where jobs.user_id = excluded.user_id`). Never add a route that loads a job first and checks the owner afterwards.

**Anything cached per process must be keyed by user.** The settings cache in `src/lib/settings.ts` is a `Map` keyed by user id; it was once a single slot, which could hand one person's decrypted API keys to the next request. The OpenAI request queue is keyed by account as well as base URL, because a shared queue let one person's 429 backoff stall everybody.

**Secrets are encrypted with the owner's id as additional authenticated data** (`src/lib/crypto.ts`), so a ciphertext copied between rows fails to decrypt rather than quietly working. Use the async `scrypt` for passwords, never `scryptSync`, which would block the event loop for the length of a 40 minute job.
- Every AI response must be validated with Zod before it enters the job document. Never regex-parse AI output.
- Deterministic work (scoring, weighting, distribution) stays in plain TypeScript. AI analyses data; it does not calculate.
- Keep scraping, classification, scoring and generation in separate modules.
- No business logic inside React components — components render, `src/lib` decides.
- Prompts live in `prompts/*.md` and are loaded at runtime. Edit prompts there, not inline in code.
- The job document is written by concurrent steps: always persist through `writeJob` in `src/lib/store.ts`, which serialises writes per job id.

**Thinking tokens share `max_tokens` with the answer.** Current models (Sonnet 5, Opus 5, …) run adaptive thinking by default and bill it against the same output budget, so a budget sized only for the answer gets eaten by thinking and the response truncates mid-string — which surfaces as a JSON parse error, not as an obvious limit error. Two consequences, both already implemented in `src/lib/ai/client.ts` and to be preserved:
- Every JSON and text call checks `stop_reason === "max_tokens"` and retries with a doubled budget (ceiling 64k) instead of failing.
- Budgets are set generously (QA 24k, aggregate/brief 32k, draft 32k). Do not tune them down to "what the answer needs" — the longer the input, the more the model thinks.

**Provider differences are handled in the provider layer, never in the pipeline.** Anthropic uses `zodOutputFormat`; OpenAI-compatible endpoints use `response_format: json_schema` with a normalised schema (`strictifyJsonSchema` — Zod's raw JSON Schema leaves defaulted fields optional and omits `additionalProperties`, which makes strict mode stall instead of answering). Free endpoints allow one in-flight request and rate-limit per model, so the OpenAI provider serialises calls through a queue and backs off for minutes on 429 rather than seconds.

**Generated documents may omit the opening `---` of their front matter.** `splitFrontMatter` in `src/lib/frontMatter.ts` accepts both shapes and is locked by tests; do not tighten it back to a fenced-only regex.

**Claude 5 models reject `temperature`, `top_p`, `top_k` and assistant prefill** (400). `rejectsSamplingParams()` in `src/lib/ai/client.ts` gates this and is locked by tests; JSON comes back through structured outputs (`zodOutputFormat`), never through a prefill trick.

**The QA pass polishes whenever the audit lists an issue**, not only when the score is below 85 — a high score can still ship a leftover `[verify: ...]` placeholder.

**Generation depth is chosen by the user, not assumed.** `DEPTHS` in `src/lib/catalog.ts` lists which pipeline steps each level runs; `runGeneration` returns early once the chosen depth is satisfied and marks the remaining steps skipped. A job can be re-run at a deeper level later. Locked by `tests/depth.test.ts`.

**Generated artifacts are user-editable.** `PATCH /api/jobs/[id]` accepts brief, outline, draft and finalContent, validates the structured ones with the same Zod schemas the generator uses, and treats null as delete. Later steps read the saved version, so a hand-edited outline is what the draft is written from.

## Interface rules

Light mode only. One radius token, one spacing scale, Cal Sans for headings and a system stack for body text. No gradients, no icon library, no emoji, no decorative motion. Motion is only used to show a value changing, and every transition sits under a `prefers-reduced-motion` guard. No em dashes anywhere in the interface copy or in the prompts. Destructive actions confirm inline rather than in a dialog. Every empty state names the next action, every waiting state says what is happening, and every error offers a way forward.

## SEO rules

- Never recommend a keyword-density target — express keyword work as coverage of terms, entities and queries.
- Prioritise search intent and user intent over word count.
- Identify competitor gaps; never copy competitor wording.
- Generated content must be original and must mark unverified facts as `[verify: ...]`.

## Architecture map

```
src/lib/pipeline.ts        state machine; owns job status and step transitions
src/lib/serp/index.ts      SerpProvider facade: serper | serpapi | dataforseo | bing | duckduckgo | manual
src/lib/scrape/index.ts    fetch + Readability extraction + HTML→Markdown, Firecrawl rescue
src/lib/ai/client.ts       provider-agnostic orchestration: budget escalation, Zod retry loop, MOCK_AI
src/lib/ai/providers/      anthropic.ts | openai.ts (queue + 429 backoff + strict JSON schema)
src/lib/ai/classify.ts     heuristic classifier (no key needed) + AI classifier
src/lib/ai/analysis.ts     page analysis, intent, aggregate, brief, outline, writer, QA, refine
src/lib/scoring/contentFit.ts   the frozen formula
src/lib/db.ts              one query interface over pg and pglite
src/lib/store.ts           job persistence, scoped to an owner, serialised per job id
src/lib/settings.ts        per-account API keys, decrypted on read, cached per user
src/lib/auth/             signup, signin, sessions, password change
src/lib/artifactMarkdown.ts  brief/outline/bundle serialisers; React-free, labels passed in
src/i18n/                 dictionaries typed against English, so a missing key fails the build
src/content/tutorial/     the tutorial prose, one file per language
src/instrumentation.ts    boot checks: APP_SECRET, migrations, stale jobs, expired sessions
migrations/               plain SQL, applied at boot
proxy.ts                  Next 16's renamed middleware
```

Job statuses: pending → searching → scraping → classifying → analyzing → scoring → **awaiting_decision** → aggregating → briefing → outlining → writing → optimizing → completed (or failed).

The decision gate is mandatory: research always stops at `awaiting_decision` and waits for an explicit POST to `/api/jobs/[id]/continue`. Never auto-continue into generation.

## Failure handling

A single failed page must never fail the job. Failed scrapes are still classified from SERP metadata and still count in the score. The job only fails when zero pages could be scraped or a step raises.

**An AI failure must never be swallowed into a heuristic fallback silently.** The pipeline once fell back to heuristics while the interface reported "no AI key configured", which hid the real error for hours. Failures surface as job warnings carrying the actual message.

**The job document is stored as `text`, not `jsonb`.** Scraped pages can contain NUL bytes, which `JSON.stringify` escapes and Postgres then rejects inside `jsonb`. The denormalised columns beside it (keyword, country, content type, language, labels, score, depth) exist so `listJobs` never has to read the document at all, which is also what keeps the polling response small.

**Long jobs must survive a restart.** A step claims a job with a `WORKER_ID` and sends a heartbeat; `reclaimStaleJobs()` runs at boot and marks interrupted jobs stopped rather than restarting them, because an automatic restart would spend the user's API quota without being asked.

## Language

The interface ships English and Indonesian. Indonesian is an interpretation, not a translation: SEO terms stay in English (keyword, search intent, meta title, slug, outline, brief, draft, content type, SERP), because that is the vocabulary the audience already uses.

Dictionaries are typed as `typeof en`, so a key missing from Indonesian is a compile error. A sentence with several interpolated values is one message function, never concatenated fragments, because Indonesian reorders the clause. A sentence containing a link uses `src/i18n/Trans.tsx` so the link can move where the grammar wants it.

Dictionaries hold functions, and functions cannot cross the server to client boundary. The client provider imports the dictionaries itself and receives only the locale.

## Development workflow

Before implementing a feature:
1. Inspect the existing architecture and say which files will change.
2. Implement the smallest complete version.
3. Run `npx tsc --noEmit`, `npm run lint`, `npm test`.
4. Fix errors. Do not rewrite unrelated files.

`MOCK_AI=1 npm run dev` runs the whole pipeline with canned AI responses (`src/lib/ai/mock.ts`) — use it for UI work and offline verification. Never let mock behaviour leak into a normal run.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
