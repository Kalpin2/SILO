# AGENTS.md — Master Operating Manual for Antigravity (Agy)

This repository implements **SILO**, a flagship local-first digital wardrobe, 2D parametric avatar studio, Size Advisor, Runway showcase, and offline outfit recommender hosted on Cloudflare Pages at **$0 operating cost**.

Quality bar: ship software that looks, feels, and performs like a dedicated 10-engineer flagship product (Shopify / Linear / SSENSE craft). Take the time required on every task—never cut corners, never leave half-wired UI, and never trade structural cleanliness for speed.

Read `SPEC.md`, `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, `ENGINEERING_STANDARDS.md`, and `TESTING_AND_QA.md` before writing code. Execute `TODO.md` strictly in phase and task order.

---

## 1. Non-Negotiable $0 & Privacy Laws

1. **Zero Backend & Zero Paid Services:** Persist all user data in browser `IndexedDB` (`Dexie.js`). Never add a hosted database, auth service, analytics SaaS, or paid API.
2. **Zero Shared API Keys:** Never embed developer API keys in `.env` or source code. Optional AI Try-On calls public Hugging Face ZeroGPU Spaces directly from each visitor's browser (`@gradio/client`), so compute quota belongs to each visitor.
3. **Cloudflare Pages Static Cap:** Output in `dist/` must be pure static assets. Every single file in `dist/` must stay **under 20 MiB** (below Cloudflare Pages' 25 MiB hard limit).
4. **CDN-Only ML Weights:** `@imgly/background-removal` and `tesseract.js` must load model weights from public CDNs on demand. Never commit or emit `.onnx`, `.wasm`, or `.traineddata` blobs inside `public/`, `src/`, or `dist/`.
5. **Lazy-Loaded Heavy Dependencies:** `tesseract.js` and `@gradio/client` must be dynamically imported (`await import(...)`) inside user-triggered actions so they add **0 bytes** to initial page load.
6. **Offline-First PWA Core:** After initial load, every core feature—Onboarding, Closet, Marketplace Importer (once model cached), Size Advisor, Studio Layering, A/B Compare, Hair/Hijab Switcher, Runway Showcase, Offline Recommender, Save/Export PNG, and ZIP Backup—must work offline.

---

## 2. Playwright Chrome + Google AI Studio Brand Logo Protocol

In `T0.5`, generate the **SILO** emblem through **Google AI Studio (`https://aistudio.google.com`)** driven by **Playwright Chrome**:

1. **Reuse Authenticated Chrome Session:** Connect via CDP (`connectOverCDP`) or launch a persistent Chromium context pointing to the user's logged-in Chrome profile. Never store Google credentials or session tokens in the repository.
2. **Clean Human Handoff:** If Google prompts for sign-in, 2FA, or CAPTCHA, pause cleanly and ask the user to complete sign-in inside the open Chrome window. Never bypass authentication or security gates.
3. **Editorial Quality Gate:** Use the exact monogram prompt and criteria in `DESIGN_SYSTEM.md` Section 4 (classy sculptural `S` ribbon/silhouette monogram, `#0D0D0D` ink on `#FFFFFF`, zero gradients, zero coat-hanger clipart, zero 3D mockups). Generate up to 3 iterations if needed, inspect visually at `24px` and `128px`, strip `#FFFFFF` to clean alpha transparency, and save:
   - `public/brand/silo-mark.png` (`512x512`, `<= 80 KB`)
   - `public/brand/silo-favicon.png` (`192x192`, `<= 25 KB`)
   - `public/brand/silo-pwa-512.png` (`512x512` opaque `#FFFFFF` background with centered `#0D0D0D` mark for crisp PWA Home Screen icon, `<= 60 KB`)
4. Delete all temporary raw downloads before running `npm run verify`.

---

## 3. Mandatory Verification Gate (Every Single Task)

A task in `TODO.md` stays `[ ]` until all four checks pass with zero errors and zero warnings:

```bash
npm run lint        # oxlint with @cloudflare/oxlint-config
npm run typecheck   # tsc --noEmit (strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes)
npm run test        # vitest run (unit + fast-check property tests)
npm run build       # vite build + scripts/check-dist-size.mjs (< 20 MiB, zero ML blobs)
```

Shortcut: `npm run verify`.

---

## 4. Code Craft & No-Comments Weedkiller Rules

Full rules live in `ENGINEERING_STANDARDS.md`. Enforce them on every edit:

1. **Ban Almost All Comments:** Delete narration comments, step labels (`// Step 1`), type-echo JSDoc, commented-out code, and **every `// HACK`, `// TODO`, or `// workaround` comment**. Fix underlying bugs from first principles instead of documenting hacks.
2. **Only Two Permitted Comment Prefixes:**
   - `// QUIRK(<browser/engine>): <concrete symptom>` — unavoidable platform/browser/WASM behavior.
   - `// INVARIANT(<test-file>): <proven condition>` — guarantee backed by a `fast-check` property test in `src/engine/__tests__/`.
3. **Strict Type Safety:** Zero `any`, zero `@ts-ignore`, zero chained type laundering (`x as unknown as Y`). Narrow with explicit type guards.
4. **Bug -> Property Test Law:** Every bug fixed during development must add a permanent `fast-check` property test (or minimal counterexample regression test) in `src/engine/__tests__/`.
5. **Aggressive Simplicity:** One parameterized engine beats three near-duplicate components. Prune dead exports, redundant hooks, and unused CSS on sight.
6. **Schema Discipline:** Never alter `src/db/schema.ts` stores or indexes without updating `ARCHITECTURE.md` and bumping the Dexie schema version.

---

## 5. UI, Motion, Optical Glass & Copywriting Rules

1. **Performance-First Visual Parity:** Keep every signature visual (Runway depth, Hanger pendulum sway, Studio cast shadows, Selective Liquid Glass) at a locked 60fps. Use GPU-composited `transform`/`opacity`, windowed DOM mounting (`<= 5` Runway items), ref-driven drag/scroll mutations, and a dedicated Web Worker for heavy pixel math.
2. **Selective Monochrome Liquid Glass Budget:** Use Liquid Glass optical refraction exclusively on `GlassTabs` (1 active instance) and primary `RangeSlider` controls (max 2 active simultaneously), recolored to SILO monochrome ink (`#0D0D0D`, `#E2E2DD`, `#2B6B46`). Never exceed 2 active WebGL2 contexts globally; fall back cleanly to pure CSS optical refraction on `webglcontextlost`, low-end GPUs, or `prefers-reduced-motion: reduce`.
3. **Zero AI-Slop UI:** Banned: purple/cyan/rainbow gradients, neon `Sweep` ripples, oversized drop shadows (`shadow-lg/xl/2xl`), heavy frosted blur panels, bouncy springs, and emojis in UI labels/headings/buttons (`lucide-react` `1.5px` stroke only).
4. **Editorial Copywriting:**
   - Drop antithesis clichés ("bukan X, tapi Y", "it's not X, it's Y").
   - Use plain Indonesian/English verbs (*pakai, potong, simpan, bandingkan, cocokkan*) and concrete data (`172 CM · 64 KG`, `89% FIT MATCH`, `3 PIECES`, `14.2 MB`).

---

## 6. Execution Protocol & 3-Strike Anti-Stall Rule

1. Execute `TODO.md` strictly in phase order (`Phase 0` -> `Phase 6`), one atomic task at a time.
2. Keep edits scoped strictly to the active task's target files.
3. Run `npm run verify`. For UI tasks, verify desktop (`1280x800`) and mobile (`375x812`) with zero console errors.
4. Mark `[x]` in `TODO.md` only after all checks pass.
5. **3-Strike Anti-Stall Rule:** If the exact same lint, type, test, or build failure occurs 3 times in a row, stop retrying. Document the failing command, exact error output, and root cause under `## Blocked Notes` in `TODO.md`, apply the documented fallback from `ARCHITECTURE.md` if applicable, or stop and report cleanly.

---

## 7. Protokol Callout Bug, Anomali & Hal Belum Terkonfirmasi

### Kapan Wajib Callout
Tampilkan callout eksplisit begitu menemukan salah satu kondisi ini:
1. **Bug atau regresi nyata:** error runtime/console, crash, test gagal, leak WebGL2, memori bocor, atau cacat visual di screenshot Playwright (`1280x800` maupun `375x812`).
2. **Anomali metrik atau gate bolong:** `entry_js_gzip` naik lebih dari `+20 KB` dalam satu fase, kuota `MAX_WEBGL_LENSES = 2` habis oleh layout dasar, aset `dist/` mendekati `< 20 MiB`, atau task UI belum punya bukti `browser_take_screenshot` nyata.
3. **Detail kurang jelas atau belum dikonfirmasi:** spesifikasi produk/desain tidak tertulis di 7 file `.md`, ada dua interpretasi teknis berbeda, perlu mengubah skema `SiloDB`, menambah dependency baru, atau muncul ide refactor di luar scope task aktif.
4. **Celah audit dari fase sebelumnya:** hal yang belum diverifikasi penuh sebelum berpindah fase (contoh: siklus cleanup WebGL2 di `OpticalRangeSlider.tsx` atau penempatan *dynamic import*).

### Aturan Bertindak: Perbaiki Langsung vs Berhenti & Tanya
- **Bug jelas di dalam scope task aktif** (type error, test gagal, overflow mobile, leak `dispose()`, cacat layout di screenshot): tetap tulis callout-nya di laporan, tambahkan `fast-check`/unit regression test sesuai hukum repo, perbaiki akar masalahnya, jalankan ulang `npm run verify` beserta screenshot area terkait, lalu laporkan hasilnya.
- **Hal ambigu, belum dikonfirmasi, perubahan kontrak/skema, trade-off desain/performa, atau temuan di luar scope:** berhenti. Dilarang menebak asumsi diam-diam, menambal pakai workaround, atau lompat ke task/fase berikutnya sebelum user mengonfirmasi.

### Format Wajib Setiap Callout
Tulis dengan bukti eksak (nama file, baris kode, angka metrik, output error, atau hasil screenshot):

> **[BUG | ANOMALI | BELUM KONFIRMASI | BLOCKER]** — `<judul singkat masalah>`
> - **Temuan & Bukti:** `<file:baris / error log / angka metrik / screenshot>`
> - **Dampak:** `<efek nyata ke user, 60fps, budget bundle, atau integritas data>`
> - **Saran Tindakan:**
>   1. **(Direkomendasikan) Opsi A:** `<langkah konkret + alasan teknis + trade-off/estimasi>`
>   2. **Opsi B:** `<alternatif konkret jika ada + trade-off>`
> - **Status:** `<Sudah diperbaiki di commit X / Menunggu konfirmasi Anda>`

### Larangan
- Dilarang menyelipkan masalah ke catatan kecil di akhir laporan lalu langsung mencentang `[x]` atau lanjut ke fase berikutnya.
- Dilarang menulis komentar `// HACK`, `// TODO`, atau `// workaround` untuk menunda bug.
- Dilarang mengklaim task UI lolos hanya dari `browser_evaluate` tanpa screenshot Playwright.
