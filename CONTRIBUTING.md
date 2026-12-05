# Contributing to Convertly

Thanks for helping! Convertly is free, MIT-licensed and privacy-first.

## Ground rules

1. **Privacy first.** User files must never leave the device. No uploads, analytics, third-party scripts or remote fonts. The CSP enforces `connect-src 'self'`; don't loosen it.
2. **Be honest.** Never claim a conversion works if it doesn't. Document limitations in the tool's `limitations` list.
3. **Free for everyone.** No accounts, paywalls, ads or tracking in core tools.
4. **Accessible.** Keyboard operable, labelled controls, visible focus, sufficient contrast, `prefers-reduced-motion` respected.

## Setup

Requires Node.js 22+.

```bash
git clone <your-fork-url> convertly
cd convertly
npm install
npm run dev          # http://localhost:3000
```

Copy `.env.example` to `.env.local` if you want to change the public URL.

## Checks

```bash
npm run lint
npm run typecheck
npm test             # unit + component tests (Vitest)
npm run build
npm run test:e2e     # Playwright; first run: npx playwright install chromium
```

CI runs the same commands on every pull request.

## Project layout

```
src/app/            routes (App Router): landing, tools, settings, FAQ, legal, SEO files
src/components/     UI (ui/ = shadcn-style primitives) and the tool workspace
src/hooks/          useProcessor: queue state, cancel, retry
src/lib/            pure, typed logic
  image/            decode/encode, convert, compress, resize
  pdf/              merge, split, to/from images, text
  tools/            meta.ts (registry), runners.ts (implementations), types.ts
  engine.ts         concurrency-limited job runner with cancel + progress
public/sw.js        service worker (app shell + static assets only)
tests/              unit/, components/, e2e/
```

## Adding a tool

1. Write the processing function in `src/lib/…` as a pure, typed function taking `File`s and returning `OutputFile`s. Accept an `AbortSignal` and report progress. Throw `UserError` with a helpful message for expected failures.
2. Register an entry in `src/lib/tools/meta.ts` (accepted types, size limit, option fields, defaults, how-to, **limitations**, FAQ).
3. Add a runner in `src/lib/tools/runners.ts` (import heavy dependencies dynamically).
4. Add unit tests, and an e2e test in `tests/e2e/tools.spec.ts` that uploads, converts and checks the downloaded file's bytes.

The tool page, directory listing and sitemap are generated from the registry.

## Pull requests

- Keep PRs focused; describe what and why.
- Add or update tests. Don't commit private sample files.
- Use clear commit messages (e.g. `feat: add …`, `fix: …`).

By contributing you agree your work is licensed under the MIT License.
