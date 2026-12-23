# TESTING_AND_QA.md — Multi-Persona QA, Visual Audit & Release Readiness Gate

Execute this full QA checklist in Phase 6 (`T6.2`) using **Playwright** against the production preview (`npm run build && npx vite preview`) before declaring SILO ready for Cloudflare Pages deployment.

---

## 1. Automated Unit & Property-Test Gate (`vitest run`)

Confirm all 8 `fast-check` suites pass with `>= 100` randomized iterations each and zero skipped tests:
- [ ] `bodyGeometry.test.ts`
- [ ] `fitAdvisor.test.ts`
- [ ] `sizeChartParser.test.ts`
- [ ] `runwayMath.test.ts`
- [ ] `recommender.test.ts`
- [ ] `studioHistory.test.ts`
- [ ] `closetAnalytics.test.ts`
- [ ] `backupZip.test.ts`

---

## 2. Multi-Persona Playwright E2E Matrix

Test against production build with zero uncaught `pageerror` or `console.error` events across 4 viewports/profiles:

| Persona | Viewport & Context | Required Pass Checks |
| :--- | :--- | :--- |
| **`desktop_1280`** | `1280x800`, mouse + keyboard | Complete 4-step Onboarding (`Pria` + `Wanita` flow); verify `Cmd+K` Command Palette; drag & tuck-in layers in Studio; test `Cmd+Z` / `Cmd+Shift+Z`; drag A/B split curtain; step `3D Ring` Runway with arrow keys; click numbered pin -> jump to Size Advisor -> click `S/M/L/XL` -> download `1080x1350` PNG & `2x2` Contact Sheet. |
| **`mobile_375`** | `375x812`, touch enabled | Zero horizontal page overflow (`scrollWidth <= clientWidth`); every interactive button/pill meets `>= 44px x 44px` tap target; `Catwalk Cinema` swipe transitions smoothly; Studio bottom drawer expands/collapses cleanly; Hanger Rack sways without frame stalls. |
| **`zoom_200`** | `1280x800` at `200%` text/layout zoom | No overlapping labels in topbar, Size Advisor pills, or Runway `"In this look"` panel; all primary buttons remain clickable. |
| **`reduced_motion`** | `reducedMotion: 'reduce'` + simulated `webglcontextlost` | Avatar idle breathing, Hanger Rack sway, and 3D tilt stop cleanly; `OpticalGlassTabs` and `OpticalRangeSlider` fall back to CSS optical styling with zero errors and full usability. |

---

## 3. Specialized Stress & Resilience Checks

1. **Marketplace Paste & Size-Chart Stress:**
   - Paste messy real-world Indonesian Shopee descriptions (including prices `Rp 189.000`, `toleransi 1-2cm`, `LD 54` half-width, `LD 108` full-width) into `SizeAdvisorPanel` and verify accurate parsed `S/M/L/XL` table and `< 2ms` recalculation.
2. **WebGL2 Context Budget Check:**
   - Inspect live `<canvas>` elements across every screen and confirm active WebGL2 contexts never exceed `2`.
3. **Runway Windowed DOM Check:**
   - Seed 15 saved outfits and assert the Runway DOM mounts strictly `<= 5` look elements at any scroll/step position.
4. **Offline PWA & Backup Fidelity:**
   - Export `silo-backup-YYYYMMDD.zip`, wipe `IndexedDB` (`silo_local_v1`), re-import ZIP, and verify identical profile, selfies, wardrobe items, and saved looks.
   - Toggle Playwright network `offline: true` and verify `CLOSET`, `STUDIO`, `FOR YOU`, `LOOKS`, and `Size Advisor` operate with zero broken screens.
5. **Cloudflare Pages Static Bundle Audit (`scripts/check-dist-size.mjs`):**
   - Initial gzipped entry JS `< 180 KB`.
   - `tesseract.js` and `@gradio/client` exist only as lazy async chunks.
   - Every file in `dist/` is `< 20 MiB`.
   - Zero `.onnx`, `.wasm`, or `.traineddata` files in `dist/`.
   - `dist/_redirects` and `dist/brand/silo-*.png` present and within budget (`<= 170 KB` total).
