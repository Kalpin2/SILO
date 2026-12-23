# ENGINEERING_STANDARDS.md — Delusional Performance, Invariants & No-Comments Guide

Four non-negotiable engineering mandates for Antigravity (Agy):
1. **Make every hot path 100x faster while preserving flagship visual quality.**
2. **Delete half the codebase before adding abstractions.**
3. **Turn every bug into a `fast-check` property test and prove every implicit invariant.**
4. **Treat useless comments and workarounds as weeds—eradicate them.**

---

## 1. The 100x Performance Playbook (Keep the Craft, Kill the Jank)

| Hot Path | Naive Bottleneck | Mandatory High-Speed Architecture |
| :--- | :--- | :--- |
| **The Runway Showcase (`3D Ring`, `Catwalk Cinema`, `Classic Queue`)** | Animating `filter: blur()` on 8–15 transparent PNGs forces software repaints; mounting entire closet bloats GPU memory. | **Windowed 5-Item Virtualizer:** Mount at most 5 looks (`activeIndex - 2..+2`). Depth uses strictly `translate3d`, `scale`, `rotateY`, and `opacity` — zero animated `filter: blur()`. One pure math engine `computeRunwayWindow()`. |
| **Selective Liquid Glass (`OpticalGlassTabs`, `OpticalRangeSlider`)** | Spawning 6+ WebGL2 `<canvas>` contexts crashes mobile browsers (`webglcontextlost`). | Global `opticalBudget.ts` enforces hard cap `<= 2` active WebGL2 contexts. Unmount contexts cleanly on tab leave; auto-fallback to pure CSS specular-rim glass on low-end GPUs, context loss, or reduced motion. |
| **Hanger Rack Pendulum Physics** | Calling `setState` on scroll triggers 60 React re-renders/sec. | Track scroll velocity in `useRef` + single `requestAnimationFrame` loop writing directly to `--rack-sway` CSS var (`el.style.setProperty`). Zero React re-renders during scroll. |
| **Studio Drag, Scale & A/B Curtain** | Re-rendering Studio tree on every `pointermove` pixel stalls touch screens. | Mutate DOM refs (`transform`, `clip-path`) during pointer move; commit to React state, Undo ring buffer, and `IndexedDB` only on `pointerup`. |
| **Heavy Pixel Math & ZIP Backup** | Running color quantization, 1px alpha edge-feathering, skin sampling, or `fflate` ZIP on main thread freezes animations. | Execute all 4 operations inside `src/workers/mediaWorker.ts` using transferable `ArrayBuffer`s. Main thread stays free at 60fps. |
| **Blob Object URLs** | Calling `URL.createObjectURL` inside render leaks memory across tab switches. | Centralize single `useBlobUrl(blob)` hook backed by a ref-counted `WeakMap<Blob, { url: string; refs: number }>` revoking cleanly on unmount. |
| **OCR & AI Try-On Bundles** | Static imports of `tesseract.js` or `@gradio/client` add megabytes to first load. | Dynamic `await import(...)` strictly inside click handlers (`0 B` initial bundle). Always `await worker.terminate()` in `finally` for Tesseract. |
| **Offline Recommender (`For You`)** | Cartesian product across 6 slots explodes (`O(N^6)`). | Pre-index by `layerSlot`, deterministically sample max `120` valid combos, score via precomputed numeric lookup tables (`< 15ms` for 80 items). |
| **Cutout Pipeline (`@imgly/background-removal`)** | Passing 4000px screenshots to WASM OOMs mobile Safari/Chrome. | Downscale cropped canvas to `<= 1024px` long edge **before** `removeBackground()`, then output WebP `<= 120 KB`. |

### Enforced Performance Budgets
- Initial gzipped entry JS chunk: **`< 180 KB`** (verified by `scripts/check-dist-size.mjs`).
- Brand assets total (`public/brand/`): **`<= 170 KB`** across all 3 PNGs.
- Recommender scoring (`50` closet items): **`< 15ms`**.
- Size Advisor recalculation (`XS–XXL` tap): **`< 2ms`**.
- Mounted Runway DOM look nodes: **`<= 5`**.
- Active WebGL2 contexts globally: **`<= 2`**.
- Cold launch from PWA Service Worker cache: **`< 300ms`**.

---

## 2. Delete Half the Codebase Rule (Aggressive Simplicity)

1. **Single Source of Truth:**
   - One `<RunwayShowcase />` + `runwayMath.ts` serves both `FOR YOU` and `LOOKS` across all 3 motion modes.
   - One `bodyGeometry.ts` serves Onboarding Step 2, Height Ruler, Studio Avatar, and Runway previews.
   - One unified `UserProfile` serves both `<ParametricAvatar />` and `fitAdvisor.ts`.
   - One `mediaWorker.ts` handles all off-thread pixel and ZIP workloads.
2. **Ban Noise Abstractions:**
   - Delete pass-through hooks, empty interfaces, speculative config layers, and catch-all `utils.ts` dumps.
3. **Mandatory Pruning Pass (Phase 6 `T6.1`):**
   - Explicitly audit every file in `src/`, delete dead exports, redundant wrappers, and duplicate styles, and prove `npm run verify` remains green.

---

## 3. Property-Based Testing & Implicit Invariants (`vitest` + `fast-check`)

### Bug -> Property Test Law
Every bug discovered during development or QA requires:
1. A failing `fast-check` property (or minimal counterexample test) added to `src/engine/__tests__/`.
2. A first-principles root fix (never a symptom patch).
3. Permanent retention of the test in `npm run test`.

### 8 Mandatory Engine Invariant Suites (`src/engine/__tests__/`)

1. **`bodyGeometry.test.ts`:** Across all `heightCm in [140, 210]`, `weightKg in [35, 140]`, 12 shapes, 3 vertical ratios, 4 builds, and `tweaks in [-1, 1]`: all coordinates finite and inside `400x760`; strict vertical monotonicity (`head < neck < shoulder < chest < waist < hip < crotch < knee < ankle < 760`); non-collapsing arms; positive snap boxes.
2. **`fitAdvisor.test.ts`:** For ordered size charts (`XS < S < M < L < XL < XXL`): larger sizes never produce tighter zone deltas (`delta(L) >= delta(M)`); `fitMatchPercent` integer in `[0, 100]` with zero `NaN`; moving `fitPreference` `close -> regular -> relaxed` never recommends a smaller size.
3. **`sizeChartParser.test.ts`:** Arbitrary UTF-8 strings (Shopee/Tokopedia prices `Rp 150.000`, `1-2cm` tolerance, half-width `LD 52`, full `LD 104`, ranges `98-104`, emojis, gibberish) never throw, never emit `NaN`/negatives/prices-as-cm, and normalize half-width consistently.
4. **`runwayMath.test.ts`:** For all `total >= 1`, arbitrary `activeIndex`, and all 3 modes: mounted window `<= Math.min(5, total)`, zero duplicate indices, center slot has highest `zIndex` + `opacity === 1`, and `showPins === (offset === 0)`.
5. **`recommender.test.ts`:** For `0..80` closet items and arbitrary feedback logs: never throws on empty/partial closets; never duplicates exclusive slots (`inner`, `bottom`, `footwear`); dynamic weights clamped strictly in `[0.4, 2.5]`; scores in `[0, 100]`; non-empty reason array; executes in `< 15ms`.
6. **`studioHistory.test.ts`:** Arbitrary sequences of `push`, `undo`, `redo`: ring buffer never exceeds 30 entries; `undo` followed by `redo` restores identical state; `push` after `undo` clears forward redo branch cleanly; A/B snapshot stays immutable when Slot B mutates.
7. **`closetAnalytics.test.ts`:** For `0..100` items: palette share percentages sum within `[99, 101]` (or `0` when empty), wishlist IDR total equals exact sum of wishlist item prices, zero `NaN` on missing prices.
8. **`backupZip.test.ts`:** Full export -> clear -> import round-trip preserves identical JSON metadata, layer placements, hair config, and byte-identical blob payloads.

---

## 4. No-Comments Weedkiller Protocol

### Delete on Sight
- Workaround / hack comments (`// hack`, `// temp`, `// fixme`, `// workaround`). Refactor the root cause instead.
- Narration comments (`// render button`, `// loop items`).
- Type-echo JSDoc duplicating TypeScript parameter/return types.
- Commented-out dead code.

### Only 2 Legal Comment Prefixes in `src/`
```ts
// QUIRK(ios-safari): createImageBitmap ignores EXIF orientation on pre-17 WebKit; decode via HTMLImageElement.
// INVARIANT(fitAdvisor.test.ts): chart rows are monotonically non-decreasing after normalizeSizeChart.
```

In `T6.1`, run an automated comment scan over `src/**/*.{ts,tsx}`, delete every non-compliant comment, refactor any underlying workaround with a backing property test, and verify `npm run verify` passes.
