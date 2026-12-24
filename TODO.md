# TODO.md — SILO Master Atomic Execution Plan (Phase 0 -> Phase 6)

Execute strictly in order, one task at a time.
Run `npm run verify` (`oxlint` + `tsc --noEmit` + `vitest run` + `vite build` + dist budget check) after every task before marking `[x]`.
Follow `AGENTS.md` and `ENGINEERING_STANDARDS.md`: zero useless comments, property tests for every pure engine, 60fps performance discipline, flagship Swiss editorial polish.

---

## Phase 0 — Bootstrap, Anti-Slop Gates, PWA, Brand Logo & Core Data

- [x] **T0.1 — Scaffold Vite + React + TS + Tailwind + PWA Shell**
  - **Target files:** `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `public/_redirects`, `scripts/check-dist-size.mjs`
  - **Implementation:** Initialize Vite React-TS app with `vite-plugin-pwa` (offline App Shell caching, `display: standalone`, theme `#FFFFFF`). Install runtime deps (`tailwindcss`, `lucide-react`, `framer-motion`, `dexie`, `dexie-react-hooks`, `react-easy-crop`, `@imgly/background-removal`, `browser-image-compression`, `fflate`, `@gradio/client`, `tesseract.js`). Enable `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`. Load Google Fonts (`Instrument Serif`, `Plus Jakarta Sans`, `IBM Plex Mono`) in `index.html`. Create `public/_redirects` (`/* /index.html 200`) and `scripts/check-dist-size.mjs` enforcing `< 20 MiB` per file, `< 180 KB` gzipped initial JS chunk, and zero `.onnx/.wasm/.traineddata` in `dist/`.
  - **Verify:** `npm run build` succeeds and passes `check-dist-size.mjs`.

- [x] **T0.2 — Configure `@cloudflare/oxlint-config`, `vitest` & `fast-check`**
  - **Target files:** `oxlint.config.ts`, `vite.config.ts`, `package.json`
  - **Implementation:** Install devDeps `@cloudflare/oxlint-config`, `oxlint@^1.97.0`, `tsrs@^7.1.0`, `vitest`, `fast-check`, `@playwright/test`. Write `oxlint.config.ts` per `ARCHITECTURE.md` and configure `lint`, `typecheck`, `test`, `build`, and `verify` scripts.
  - **Verify:** `npm run verify` exits `0`.

- [x] **T0.3 — Implement Editorial Tokens, Cyclorama, Micro-Grain & `useBlobUrl`**
  - **Target files:** `src/styles/tokens.css`, `src/styles/global.css`, `src/hooks/useBlobUrl.ts`, `src/main.tsx`
  - **Implementation:** Implement locked color, elevation, monochrome optical glass, cyclorama, single-render SVG micro-grain, sharp radius, and `prefers-reduced-motion` CSS from `DESIGN_SYSTEM.md`. Build ref-counted `WeakMap` `useBlobUrl(blob)` hook preventing ObjectURL leaks.
  - **Verify:** `npm run verify` passes.

- [x] **T0.4 — Build Selective Monochrome Liquid Glass Controls (`OpticalGlassTabs`, `OpticalRangeSlider`)**
  - **Target files:** `src/components/optical/opticalBudget.ts`, `src/components/optical/OpticalGlassTabs.tsx`, `src/components/optical/OpticalRangeSlider.tsx`
  - **Implementation:** Build global WebGL2 context budget manager (`MAX_WEBGL_LENSES = 2`) with `webglcontextlost`, software-renderer, and `prefers-reduced-motion` detection. Implement monochrome SILO-recolored `<OpticalGlassTabs />` (gliding optical magnification pill over crisp labels) and `<OpticalRangeSlider />` (tactile clear loupe thumb over `#0D0D0D`/`#E2E2DD` track) with seamless zero-error CSS specular-rim fallback.
  - **Verify:** `npm run verify` passes; simulating `webglcontextlost` falls back to CSS without console errors; live WebGL2 contexts never exceed `2`.

- [x] **T0.5 — Generate Classy-Creative SILO Logo via Playwright Chrome + Google AI Studio**
  - **Target files:** `public/brand/silo-mark.png`, `public/brand/silo-favicon.png`, `public/brand/silo-pwa-512.png`, `src/components/brand/SiloLogo.tsx`, `index.html`, `vite.config.ts`
  - **Implementation:** Launch Playwright Chrome via authenticated profile/CDP and open `https://aistudio.google.com/` (pause cleanly if Google sign-in/2FA appears). Generate the sculptural monochrome `S` ribbon/silhouette monogram using the exact prompt in `DESIGN_SYSTEM.md` Section 4 (iterate up to 3x until passing the Logo Quality Gate: zero clipart, zero gradients, legible at `24px`). Strip `#FFFFFF` to clean alpha transparency, save `silo-mark.png` (`512x512 <= 80 KB`), `silo-favicon.png` (`192x192 <= 25 KB`), and maskable `silo-pwa-512.png` (`512x512 <= 60 KB`), delete raw downloads, link favicon & PWA manifest icons, and create `<SiloLogo />`.
  - **Verify:** Visually inspect PNGs at `24px` and `128px`, confirm `public/brand/` total `<= 170 KB`, and confirm `npm run verify` passes.

- [x] **T0.6 — Create IndexedDB Schema (`SiloDB`), Master Presets & Media Web Worker**
  - **Target files:** `src/db/schema.ts`, `src/data/bodyPresets.ts`, `src/data/sizeStandards.ts`, `src/data/styleCatalog.ts`, `src/workers/mediaWorker.ts`
  - **Implementation:** Author `SiloDB` (`silo_local_v1`, 5 tables). Encode exhaustive `Record<BodyShape, ...>` presets for 6 Male + 6 Female shapes, 3-zone inference map, 3 vertical proportions, 4 builds, Asia/Lokal & US/EU garment size standards (`XS–XXL`), 8 styles, 5 palettes, and 13 color buckets. Build dedicated `mediaWorker.ts` handling off-thread dominant color quantization, cheek skin-tone sampling, 1px alpha edge-feather/studio harmonization, and `fflate` ZIP pack/unpack.
  - **Verify:** `npm run verify` passes with zero `any` or type assertions.

---

## Phase 1 — Unified Gender-First Onboarding, 2D Parametric Avatar & 2-Layer Hair

- [x] **T1.1 — Build Parametric Avatar Geometry Math + Property Tests**
  - **Target files:** `src/engine/bodyGeometry.ts`, `src/engine/__tests__/bodyGeometry.test.ts`
  - **Implementation:** Implement `inferBodyShapeFromZones` and `computeBodyGeometry(profile)` returning `400x760` landmarks, smooth Bézier body paths, and slot snap boxes. Prove all geometry invariants across extreme inputs with `fast-check`.
  - **Verify:** `npm run verify` passes with 100+ randomized `fast-check` runs.

- [x] **T1.2 — Author 16 2-Layer SVG Hair & Hijab Presets + `<ParametricAvatar />`**
  - **Target files:** `src/data/hairCatalog.ts`, `src/components/avatar/ParametricAvatar.tsx`
  - **Implementation:** Author clean 2-layer SVG paths (`backPath`, `frontPath`) for 6 Female, 3 Hijab (`pashmina`, `segi empat clean`, `sport`), and 7 Male styles. Build `<ParametricAvatar />` with cyclorama backdrop, oval contact shadow, `zIndex 0` back hair, skin-toned parametric body, garment slot children, selfie/neutral head, `zIndex 9` front hair (`front`/`back` shoulder fall), and `1%` idle breathing (`isExporting` disables animation).
  - **Verify:** `npm run verify` passes.

- [x] **T1.3 — Build Selfie Oval Face Cropper, Auto Skin-Tone & Reusable Hair Picker**
  - **Target files:** `src/components/avatar/HairPickerPanel.tsx`, `src/components/onboarding/StepSelfieHair.tsx`
  - **Implementation:** Build 1–3 selfie uploader with `Ganti Gaya Rambut` (oval face mask cropper) vs `Pakai Rambut Asli`, Web Worker cheek skin-tone auto-sampler + manual swatch/hex override, 16 hair/hijab presets, color swatches, and `Depan / Belakang Bahu` toggle.
  - **Verify:** `npm run verify` passes.

- [x] **T1.4 — Build 4-Step Gender-First Onboarding (Height Ruler + Optical Sliders + 3-Zone Picker)**
  - **Target files:** `src/components/onboarding/OnboardingWizard.tsx`, `src/components/onboarding/StepGender.tsx`, `src/components/onboarding/StepProportions.tsx`, `src/components/onboarding/StepStyleInterests.tsx`
  - **Implementation:** Build Step 1 (`Pria`/`Wanita` with `<SiloLogo />`), Step 2 (Height/Weight `<OpticalRangeSlider />` + vertical CM hairline ruler + 3-Zone visual picker auto-inferring shape + override cards + vertical ratio + fit preference + collapsible CSS detail sliders), Step 3 (Selfie & Hair), Step 4 (Styles & Palettes). Persist to `db.profile` and trigger starter closet seed.
  - **Verify:** `npm run verify` passes; onboarding feels instant and responsive on desktop and `375px` mobile.

- [x] **T1.5 — Build Flagship AppShell, Per-Tab Error Boundaries & `Cmd+K` Command Palette**
  - **Target files:** `src/components/layout/AppShell.tsx`, `src/components/layout/TabErrorBoundary.tsx`, `src/components/layout/CommandPalette.tsx`, `src/components/layout/ModalSheet.tsx`, `src/hooks/useGlobalShortcuts.ts`, `src/App.tsx`
  - **Implementation:** Wire `<SiloLogo />` + `<OpticalGlassTabs />` desktop topbar (`52px`), safe-area mobile bottom nav (`56px`), `<TabErrorBoundary />` isolating every tab, global keyboard navigation (`1–4` tabs, `Cmd+K`), and sharp-corner `<CommandPalette />` searching garments, saved looks, Size Advisor, and quick actions.
  - **Verify:** `npm run verify` passes; `Cmd+K` opens, filters, and jumps cleanly; throwing inside a tab renders isolated recovery UI without crashing navigation.

---

## Phase 2 — Closet, Studio-Harmonized Importer, Capsule Analytics & Maximized Size Advisor

- [x] **T2.1 — Build Gender-Specific Starter Closet Seeder**
  - **Target files:** `src/db/seedStarter.ts`
  - **Implementation:** Render 5 shaded editorial vector starter garments per gender to transparent WebP blobs and seed into `db.items` with `isStarter: true` and standard size charts so Layering, Size Advisor, Analytics, and Runway work immediately on minute 1.
  - **Verify:** `npm run verify` passes.

- [x] **T2.2 — Build Studio-Harmonized Client-Side Cutout Pipeline & Marketplace Importer**
  - **Target files:** `src/engine/imageProcessor.ts`, `src/components/closet/GarmentImporter.tsx`
  - **Implementation:** Implement crop -> pre-downscale `<= 1024px` -> `@imgly/background-removal` (CDN weights + progress + `Lewati Hapus BG`) -> Web Worker 1px alpha edge-feather & daylight highlight harmonization -> WebP `<= 120 KB` -> Web Worker color quantization. Support file upload, drag-drop, and `Ctrl+V` clipboard paste plus tagging form (`Owned`/`Wishlist`, slot, fit, styles, URL, price IDR, optional pasted size chart text).
  - **Verify:** `npm run verify` passes; `check-dist-size.mjs` confirms zero bundled ML weights.

- [x] **T2.3 — Build Fit Advisor, Marketplace Regex/OCR Parser & Closet Analytics + Property Tests**
  - **Target files:** `src/engine/fitAdvisor.ts`, `src/engine/sizeChartParser.ts`, `src/engine/closetAnalytics.ts`, `src/engine/__tests__/fitAdvisor.test.ts`, `src/engine/__tests__/sizeChartParser.test.ts`, `src/engine/__tests__/closetAnalytics.test.ts`
  - **Implementation:** Implement anthropometric body cm estimator, slot ease scoring (`Snug` / `Ideal` / `Roomy` + `fitMatchPercent`), Indonesian marketplace regex parser (strips prices/tolerance, normalizes half-width `LD`), lazy `scanSizeChartImage` via dynamic `import('tesseract.js')` with `worker.terminate()` in `finally`, and `computeClosetAnalytics` (owned/wishlist counts, wishlist IDR sum, palette share bar, capsule gap insights). Prove all invariants via `fast-check`.
  - **Verify:** `npm run verify` passes; `tesseract.js` emits as a lazy chunk.

- [x] **T2.4 — Build Hanger Rack, Capsule Analytics Bar, Detail Drawer & Size Advisor Panel**
  - **Target files:** `src/components/closet/HangerRack.tsx`, `src/components/closet/CapsuleAnalyticsBar.tsx`, `src/components/closet/ClosetView.tsx`, `src/components/closet/GarmentDetailSheet.tsx`, `src/components/closet/SizeAdvisorPanel.tsx`
  - **Implementation:** Build Hanger Rack with ref-driven `--rack-sway` pendulum inertia (0 React re-renders during scroll), `rotateY` hover turn, `<OpticalGlassTabs />` `ALL`/`OWNED`/`WISHLIST` switcher, slot filters, search, and collapsible `<CapsuleAnalyticsBar />`. Inside `GarmentDetailSheet`, build `Detail` + `Size Advisor` tabs: `Size L · XX% FIT MATCH` headline, clickable `XS–XXL` pills updating `Snug–Ideal–Roomy` meters in `< 2ms`, Asia/EU toggle, paste marketplace text box, optional `Scan Foto Size Chart` OCR button, and inline editable chart rows.
  - **Verify:** `npm run verify` passes; switching `XS–XXL` updates zone bars smoothly at 60fps.

---

## Phase 3 — Flagship Outfit Studio (Layering, Undo/Redo, A/B Compare & Editorial Exports)

- [x] **T3.1 — Build Studio Command History (30-Step Undo/Redo + A/B State) + Property Tests**
  - **Target files:** `src/engine/studioHistory.ts`, `src/engine/__tests__/studioHistory.test.ts`
  - **Implementation:** Implement immutable 30-step ring buffer (`pushState`, `undo`, `redo`) and A/B snapshot manager. Prove ring bound, undo/redo symmetry, redo-branch truncation on new push, and snapshot immutability via `fast-check`.
  - **Verify:** `npm run verify` passes.

- [x] **T3.2 — Build Cyclorama Stage, 6-Tier Layering, Ref-Driven Drag & A/B Split-Curtain Compare**
  - **Target files:** `src/components/studio/OutfitCanvas.tsx`, `src/components/studio/LayerStackPanel.tsx`, `src/components/studio/StudioView.tsx`
  - **Implementation:** Render `<ParametricAvatar />` with 6 garment tiers sandwiched between back/front hair, `220ms` fabric settle, per-layer PNG drop-shadow, ref-driven pointer drag with magnetic snap guides + optional `navigator.vibrate(8)`, `<OpticalRangeSlider />` for Scale, CSS rotate, flipX, `Naik/Turun Layer` (tuck-in), quick `HairPickerPanel`, `Cmd+Z`/`Cmd+Shift+Z` Undo/Redo, `[`/`]` keyboard z-index nudge, and draggable `1px` vertical **A/B Split-Curtain Compare** (`clip-path` ref-driven at 60fps). Responsive 3-column desktop and stage+expandable sheet `375px` mobile.
  - **Verify:** `npm run verify` passes; dragging A/B curtain and tuck-in layering hold 60fps on desktop and mobile.

- [ ] **T3.3 — Build Save Outfit Modal, `1080x1350` Lookbook Card & `2x2` Contact Sheet Exporter**
  - **Target files:** `src/components/studio/SaveOutfitModal.tsx`, `src/engine/lookbookExporter.ts`
  - **Implementation:** Build offscreen Canvas renderer producing WebP thumbnails (pausing avatar breathing), downloadable `1080x1350` editorial PNG Lookbook Cards stamped with `public/brand/silo-mark.png`, `SILO ARCHIVE`, and numbered `OWNED`/`WISHLIST` piece manifest, plus a `1440x1800` `2x2` Contact Sheet PNG exporter for multi-look sharing. Wire `SaveOutfitModal` to `db.outfits`, `wearCount`, and `db.logs`.
  - **Verify:** `npm run verify` passes; exported single card and `2x2` contact sheet render razor-sharp text and brand emblem.

---

## Phase 4 — Offline Recommender & The Runway Showcase (`FOR YOU` + `LOOKS`)

- [ ] **T4.1 — Build `< 15ms` Offline Recommender Engine + Property Tests**
  - **Target files:** `src/engine/recommender.ts`, `src/engine/__tests__/recommender.test.ts`
  - **Implementation:** Score up to 120 sampled valid closet combos (Body 30%, Style & Implicit Memory 35%, Color Harmony 25%, Freshness 10%). Update `styleWeights` & `colorPairWeights` clamped in `[0.4, 2.5]` on `saved`/`accepted`/`skipped`. Prove exclusivity, clamping, empty-closet safety, and `< 15ms` speed via `fast-check`.
  - **Verify:** `npm run verify` passes.

- [ ] **T4.2 — Build Windowed Runway Math (`3D Ring`, `Catwalk Cinema`, `Classic Queue`) + Property Tests**
  - **Target files:** `src/engine/runwayMath.ts`, `src/engine/__tests__/runwayMath.test.ts`
  - **Implementation:** Implement `computeRunwayWindow` computing GPU-safe transforms (`translate3d`, `scale`, `rotateY`, `opacity`, `zIndex`, `showPins`) for at most 5 mounted looks across all 3 modes with zero animated blur. Prove window size `<= 5`, unique indices, center `opacity === 1`, and `showPins` exclusivity via `fast-check`.
  - **Verify:** `npm run verify` passes.

- [ ] **T4.3 — Build `<RunwayShowcase />`, Numbered Pins & `"In this look"` Panel**
  - **Target files:** `src/components/runway/RunwayShowcase.tsx`, `src/components/runway/InThisLookPanel.tsx`
  - **Implementation:** Build single windowed Runway component supporting touch swipe, pointer drag, `←`/`→` keyboard arrows, `Space` pin toggle, separate Desktop/Mobile mode selector popover (`3D Ring`, `Catwalk Cinema`, `Classic Queue` persisted in `db.profile`), numbered pins (`1, 2, 3`) on active center look only, and `"IN THIS LOOK — N PIECES"` panel with synchronized pin highlight and direct `Cek Size` button opening `SizeAdvisorPanel`.
  - **Verify:** `npm run verify` passes; max 5 look nodes mounted even with 15+ outfits.

- [ ] **T4.4 — Wire `FOR YOU`, `LOOKS` (Runway + Grid + Contact Sheet) & `PROFILE` Views**
  - **Target files:** `src/components/recommend/ForYouView.tsx`, `src/components/looks/LooksView.tsx`, `src/components/looks/LookDetailModal.tsx`, `src/components/profile/ProfileView.tsx`
  - **Implementation:** Wire `FOR YOU` with Runway default + optical `Runway | Grid` toggle, occasion/layering/wishlist filters, `Acak Lagi` (`R`), `% MATCH`, concrete reasons, and `Edit di Studio`/`Simpan`/`Skip`. Wire `LOOKS` with Runway default + `Grid` toggle, occasion/favorite filters, multi-select `Export 2x2 Contact Sheet`, and `LookDetailModal` (`Edit`, `Download Card PNG`, `AI vs 2D`, `Hapus`). Wire `PROFILE` to edit gender/body zones/hair/styles/Runway modes, display live `navigator.storage.estimate()` usage bar, 1-click Try-On cache purge, and memory reset.
  - **Verify:** `npm run verify` passes.

---

## Phase 5 — Optional AI Try-On, Relaxed Waiting UX & Web Worker `.zip` Backup

- [ ] **T5.1 — Build Lazy Direct-Browser HF ZeroGPU Adapter, Floating Waiting Bar & Lo-Fi Audio**
  - **Target files:** `src/engine/tryOnClient.ts`, `src/engine/ambientAudio.ts`, `src/components/studio/TryOnQueueBar.tsx`
  - **Implementation:** Dynamically import `@gradio/client` on click, check `db.tryOnCache`, fall back across public VTON Spaces (`yisol/IDM-VTON`, `zhengchong/CatVTON`), and show calm Indonesian fallback notices when queues are busy. Build mute-by-default Web Audio Lo-Fi chord pad + completion chime and persistent non-blocking `TryOnQueueBar` with device-aware casual waiting copy (Desktop vs Mobile).
  - **Verify:** `npm run verify` passes; `@gradio/client` emits only as a lazy chunk; navigating across tabs preserves active queue bar state.

- [ ] **T5.2 — Implement Web Worker Full `.zip` Backup Export/Restore (`fflate`) + Property Test**
  - **Target files:** `src/engine/backupZip.ts`, `src/engine/__tests__/backupZip.test.ts`, `src/components/profile/ProfileView.tsx`
  - **Implementation:** Offload `fflate` serialization/deserialization to `mediaWorker.ts` producing `silo-backup-YYYYMMDD.zip` (`manifest.json` + `blobs/`) with schema validation and safe restore confirmation. Prove full round-trip fidelity via `fast-check`.
  - **Verify:** `npm run verify` passes.

---

## Phase 6 — Weedkiller Pass, Code Deletion & Multi-Persona Playwright QA Release Gate

- [ ] **T6.1 — No-Comments Weedkiller & Delete-Half-the-Codebase Sweep**
  - **Target files:** All `src/**/*.{ts,tsx}`
  - **Implementation:** Scan every comment in `src/`. Delete all comments except justified `// QUIRK(...)` and `// INVARIANT(...)`. Refactor any workaround from first principles with a permanent `fast-check` property test. Prune dead exports, redundant hooks, duplicate transforms, and unused CSS classes.
  - **Verify:** `npm run verify` passes; grep confirms zero `HACK`, `TODO`, or narration comments remain.

- [ ] **T6.2 — Full Multi-Persona Playwright QA & Cloudflare Pages Release Audit**
  - **Target files:** `TESTING_AND_QA.md` checklist, `dist/`
  - **Implementation:** Execute the full matrix in `TESTING_AND_QA.md` against `npm run build && npx vite preview`: `desktop_1280`, `mobile_375`, `zoom_200`, `reduced_motion` + simulated `webglcontextlost`, offline PWA reload, Marketplace Size Chart paste stress, Runway `<= 5` DOM node check, WebGL2 `<= 2` context check, and `scripts/check-dist-size.mjs` (`< 180 KB` gzipped initial JS, `< 20 MiB` per file, zero ML blobs). Fix any defect by adding a backing property test first.
  - **Verify:** `npm run verify` exits `0` and every box in `TESTING_AND_QA.md` passes cleanly.

---

## Blocked Notes

*(Leave empty unless a task hits the 3-strike stall rule in `AGENTS.md`.)*
