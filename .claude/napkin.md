# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-11-19] Next.js 16.4 here differs from training data (cacheComponents on, proxy.ts, RouteContext/LayoutProps globals)**
   Do instead: read `node_modules/next/dist/docs/` before using a Next API; run `npx next typegen` before `tsc` so route types exist.
2. **[2026-11-19] Validation loop**
   Do instead: `npx vitest run` + `npx eslint src` + `npx tsc --noEmit` + `npm run build`; smoke test with `next start -p 3123` + curl.
3. **[2026-11-20] cacheComponents keeps visited pages mounted (React `<Activity>`); state survives navigation**
   Do instead: reset "new item" forms in a `useLayoutEffect` cleanup and after submit; key view state to its URL param. Give every `<button>` inside a `<form>` an explicit `type="button"` (the Header back button submitted the form).
4. **[2026-11-20] The "Dropped segment / instant navigation" dev insight comes from AuthGate rendering screens client-only**
   Do instead: add `export const instant = false` to each new `page.tsx`.
5. **[2026-11-19] Client hooks `useParams`/`useSearchParams` on dynamic routes need Suspense (cacheComponents)**
   Do instead: keep `page.tsx` as a server component wrapping the client screen in `<Suspense>`.

## Shell & Command Reliability
1. **[2026-11-19] `web-push` has no default export under Turbopack**
   Do instead: `import * as webpush from "web-push"`.
2. **[2026-11-19] vitest 5 peer-requires @types/node >= 22**
   Do instead: keep `@types/node@24`.
3. **[2026-11-19] `/tmp` in Git Bash is not the scratchpad; `gh` and the Vercel CLI are not installed**
   Do instead: use the scratchpad path; GitHub and Vercel setup goes through their web UIs (or the Vercel MCP).

## Domain Behavior Guardrails
1. **[2026-11-19] Personal-use PWA clone of Grit (GrittyApps); no App Store and no $99 dev account**
   Do instead: keep everything web-only (no widgets, HealthKit or Siri); the feature reference is `GRIT_FUNCIONALIDADES.md`.
2. **[2026-11-19] Domain logic lives in `src/lib/domain` as pure TS with tests; dates are "YYYY-MM-DD" keys**
   Do instead: add logic there plus a test; never use `Date` local math for day keys.
3. **[2026-11-19] Screens render only client-side behind AuthGate**
   Do instead: reading `navigator`/`window` in a `useState` initializer is fine; avoid setState inside effects (lint rule).
4. **[2026-11-19] Reminders = Supabase pg_cron every minute → `/api/cron/reminders` (Bearer CRON_SECRET); Vercel Hobby cron is daily only**
   Do instead: keep the scheduling in Supabase, with dedupe via the `reminder_sends` table.

## User Directives
1. **[2026-11-19] User writes in Spanish and wants deliverables as files in the repo**
   Do instead: answer in Spanish; UI copy is in Spanish.
2. **[2026-11-19] Free stack only (GitHub + Vercel + Supabase free tiers)**
   Do instead: don't propose paid services or native builds.
