# Convertly

Free, open-source, **privacy-first** file converter and compressor. Everything runs in your browser — your files are never uploaded.

- **No account, no subscription, no paywall, no ads, no tracking.**
- **Mobile-first PWA**: installable, works offline after the first visit.
- **Open source** under the MIT license.

Built with Next.js (App Router), TypeScript, Tailwind CSS v4, and shadcn/ui-style components.

## Tools

| Category | Tool | Library |
| --- | --- | --- |
| Images | Convert PNG / JPG / WebP / AVIF (+ PNG→JPG, JPG→PNG, →WebP, →AVIF presets) | Canvas API, `@jsquash` (WASM fallback for AVIF/WebP) |
| Images | Compress JPG / PNG / WebP | `browser-image-compression` |
| Images | Resize (percent, fit, exact) | Canvas API |
| PDF | Merge, split / extract pages | `pdf-lib` |
| PDF | PDF → PNG / JPG / WebP | PDF.js (`pdfjs-dist`) |
| PDF | Images → PDF | `pdf-lib` |
| Documents | Text (.txt/.md) → PDF, PDF → text | `pdf-lib`, PDF.js |

Every tool supports drag & drop, file picker, clipboard paste, batch processing, progress, cancel, per-file errors with retry, before/after sizes, individual downloads and "Download all as ZIP" (`fflate`).

### Not supported (and not claimed)

Word/Excel/PowerPoint conversion, HEIC/RAW/SVG, OCR, audio/video, PDF password removal. These can't be done reliably in a private, browser-only app. Animated GIF input is converted from its first frame. See each tool's "Good to know" section.

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Development / production build / serve build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Unit + component tests (Vitest) |
| `npm run test:e2e` | Playwright end-to-end tests against a production build (`npx playwright install chromium` once) |
| `npm run icons` | Regenerate PWA icons |

> The scripts use `--webpack` for `dev` and `build`. Turbopack production builds did not complete with the WebAssembly encoders and the PDF.js worker in Next 16.5.0 during development of this project.

Environment variables (all optional, see `.env.example`): `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REPO_URL`.

## Privacy & security model

- All processing is client-side JavaScript/WebAssembly. There is **no API route and no server-side file handling**.
- `sharp` is intentionally **not used**: nothing needs server-side processing, so files never need to be sent anywhere.
- CSP restricts `connect-src` to `'self'`, so scripts on the page can't send data to other hosts. Also sets `X-Frame-Options`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Inputs are validated by extension/MIME **and** magic bytes; output names are sanitized (no path traversal, reserved names, control/bidi characters); ZIP entry names are sanitized and de-duplicated.
- Image decoding is capped at 120 megapixels; batches at 50 files; per-file limits per tool.
- Service worker (`public/sw.js`) caches only same-origin GET navigations and static assets. User files exist only in memory and never pass through `fetch`, so they can't be cached.

## Architecture

```
tools/meta.ts   serializable tool descriptions (options, limits, docs)  ──► pages, sitemap, forms
tools/runners.ts  lazy-loaded implementations                           ──► image/*, pdf/*
engine.ts       concurrency-limited job runner (cancel, progress, isolation of failures)
use-processor   React state for queue, validation, retry, ordering
tool-workspace  generic UI driven by the tool description
```

## Deploying to Vercel

1. Push this repository to GitHub.
2. In Vercel: **Add New → Project**, import the repo. Framework is auto-detected (Next.js); `vercel.json` pins the install/build commands.
3. (Optional) set `NEXT_PUBLIC_SITE_URL` to your production URL (otherwise `VERCEL_PROJECT_PRODUCTION_URL` is used) and `NEXT_PUBLIC_REPO_URL`.
4. Deploy. Or with the CLI: `npx vercel` then `npx vercel --prod`.

Server-side limitations: none are needed — the deployment serves only static pages, assets and generated metadata routes (manifest, robots, sitemap, OG image). There are no serverless functions handling files, so Vercel's request body (4.5 MB) and function time limits don't apply. Real limits are client-side: device memory and browser support (e.g. AVIF encoding uses a slower WASM encoder where the browser lacks it).

## Browser support

Current Chrome, Edge, Firefox and Safari (16+). Features used: `createImageBitmap`, Canvas, Web Workers, WebAssembly, service workers.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
