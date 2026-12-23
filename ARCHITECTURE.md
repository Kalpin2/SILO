# ARCHITECTURE.md — Staff-Engineer $0 Technical Blueprint for SILO

## 1. Locked Tech Stack ($0 Forever, 1,000+ Daily Visitors)

| Layer | Packages | Bundle / Runtime Strategy |
| :--- | :--- | :--- |
| Core SPA & PWA | `vite`, `react`, `react-dom`, `typescript`, `vite-plugin-pwa` | Pure static build on Cloudflare Pages + offline App Shell |
| Styling & Icons | `tailwindcss`, `lucide-react` | `1.5px` icons, CSS custom property tokens |
| Motion & Optical UI | `framer-motion` + custom shared `OpticalLensEngine` | GPU-composited motion; `<= 2` WebGL2 contexts max + CSS fallback |
| Local Database | `dexie`, `dexie-react-hooks` | Reactive `IndexedDB` (`silo_local_v1`) |
| Media & Cutout | `react-easy-crop`, `@imgly/background-removal`, `browser-image-compression`, Web Worker | CDN-only ML weights; pixel math offloaded to Web Worker |
| Optional OCR | `tesseract.js` | **Dynamic import only** (`0 B` initial load, `worker.terminate()` in `finally`) |
| Export & Backup | `fflate` (in Web Worker) + Offscreen/HTML5 Canvas | Zero-server `.zip` backup + `1080x1350` & `2x2` PNG export |
| Optional AI Try-On | `@gradio/client` | **Dynamic import only**, direct visitor browser -> public HF ZeroGPU |
| Brand Automation | Playwright Chrome (`aistudio.google.com`) | Dev-time logo pipeline into `public/brand/` (`0 B` runtime JS) |
| Quality & QA | `@cloudflare/oxlint-config`, `oxlint@^1.97.0`, `tsrs@^7.1.0`, `vitest`, `fast-check`, `@playwright/test` | Strict static lint, property tests, and E2E visual/perf verification |

---

## 2. Configs & Verification Pipeline

`oxlint.config.ts`:
```ts
import cloudflare from '@cloudflare/oxlint-config';
import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [cloudflare],
  env: {
    ...cloudflare.env,
    browser: true,
  },
  ignorePatterns: [...(cloudflare.ignorePatterns ?? []), 'dist/**'],
  overrides: [
    {
      files: ['**/*.tsx'],
      rules: {
        'typescript/no-misused-promises': [
          'error',
          { checksVoidReturn: { attributes: false } },
        ],
      },
    },
  ],
});
```

`package.json` scripts:
```json
{
  "scripts": {
    "dev": "vite",
    "lint": "oxlint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "build": "vite build && node scripts/check-dist-size.mjs",
    "verify": "npm run lint && npm run typecheck && npm run test && npm run build"
  }
}
```

`scripts/check-dist-size.mjs` walks `dist/` recursively and exits `1` if:
- Any single file exceeds `20 * 1024 * 1024` bytes (`20 MiB`).
- Any file ends with `.onnx`, `.wasm`, or `.traineddata`.
- Initial entry JS chunk exceeds `180 KB` gzipped.

---

## 3. Directory Structure

```text
.
├── index.html
├── oxlint.config.ts
├── tsconfig.json
├── vite.config.ts
├── scripts/
│   └── check-dist-size.mjs
├── public/
│   ├── _redirects
│   └── brand/
│       ├── silo-mark.png              # 512x512 transparent mark (<= 80 KB)
│       ├── silo-favicon.png           # 192x192 high-contrast favicon (<= 25 KB)
│       └── silo-pwa-512.png           # 512x512 maskable opaque PWA icon (<= 60 KB)
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── styles/
    │   ├── tokens.css
    │   └── global.css
    ├── db/
    │   ├── schema.ts
    │   └── seedStarter.ts
    ├── hooks/
    │   ├── useBlobUrl.ts              # WeakMap ref-counted ObjectURL cache (zero leaks)
    │   └── useGlobalShortcuts.ts      # Cmd+K, 1-4 tabs, Studio & Runway keyboard engine
    ├── workers/
    │   └── mediaWorker.ts             # Dedicated Web Worker: color quantization, skin sampler, edge-feather, fflate ZIP
    ├── data/
    │   ├── bodyPresets.ts             # 12 body shapes, 3-zone inference map, styling rules
    │   ├── hairCatalog.ts             # 16 2-layer SVG hair & hijab presets
    │   ├── sizeStandards.ts           # Standard Asia/Lokal & US/EU garment tables
    │   └── styleCatalog.ts            # Styles, color buckets, occasions
    ├── engine/
    │   ├── bodyGeometry.ts            # Parametric 2D avatar math & garment snap boxes
    │   ├── fitAdvisor.ts              # Anthropometric body cm estimator + zone fit scorer
    │   ├── sizeChartParser.ts         # Indonesian marketplace regex parser + lazy Tesseract OCR
    │   ├── runwayMath.ts              # Unified 5-slot windowed transform engine (3 modes)
    │   ├── studioHistory.ts           # Immutable 30-step Undo/Redo ring buffer + A/B snapshot state
    │   ├── closetAnalytics.ts         # Capsule palette distribution, IDR total, wardrobe gap detector
    │   ├── imageProcessor.ts          # Crop -> <=1024px -> @imgly CDN -> 1px edge-feather/harmonize -> WebP
    │   ├── recommender.ts             # <15ms offline scoring + memory weight updates
    │   ├── lookbookExporter.ts        # Offscreen Canvas thumbnail + 1080x1350 card + 2x2 Contact Sheet
    │   ├── tryOnClient.ts             # Lazy @gradio/client multi-space adapter + IndexedDB cache
    │   ├── ambientAudio.ts            # Zero-asset Web Audio Lo-Fi pad & completion chime
    │   ├── backupZip.ts               # Web Worker fflate full IndexedDB ZIP export/import
    │   └── __tests__/
    │       ├── bodyGeometry.test.ts
    │       ├── fitAdvisor.test.ts
    │       ├── sizeChartParser.test.ts
    │       ├── runwayMath.test.ts
    │       ├── studioHistory.test.ts
    │       ├── closetAnalytics.test.ts
    │       ├── recommender.test.ts
    │       └── backupZip.test.ts
    └── components/
        ├── brand/
        │   └── SiloLogo.tsx
        ├── optical/
        │   ├── opticalBudget.ts       # Global WebGL2 context counter (hard cap <= 2) + feature detection
        │   ├── OpticalGlassTabs.tsx   # Monochrome Liquid Glass tab switcher with CSS fallback
        │   └── OpticalRangeSlider.tsx # Monochrome Liquid Glass loupe slider with CSS fallback
        ├── layout/
        │   ├── AppShell.tsx
        │   ├── CommandPalette.tsx     # Cmd+K instant search & action launcher
        │   ├── TabErrorBoundary.tsx   # Per-tab fault isolation with clean recovery CTA
        │   └── ModalSheet.tsx
        ├── onboarding/
        │   ├── OnboardingWizard.tsx
        │   ├── StepGender.tsx
        │   ├── StepProportions.tsx    # Live CM ruler + OpticalRangeSlider + 3-zone picker
        │   ├── StepSelfieHair.tsx
        │   └── StepStyleInterests.tsx
        ├── avatar/
        │   ├── ParametricAvatar.tsx
        │   └── HairPickerPanel.tsx
        ├── closet/
        │   ├── ClosetView.tsx
        │   ├── CapsuleAnalyticsBar.tsx
        │   ├── HangerRack.tsx         # Ref-driven --rack-sway pendulum physics
        │   ├── GarmentImporter.tsx
        │   ├── GarmentDetailSheet.tsx
        │   └── SizeAdvisorPanel.tsx
        ├── runway/
        │   ├── RunwayShowcase.tsx     # Unified 3-mode windowed Runway + numbered pins
        │   └── InThisLookPanel.tsx
        ├── studio/
        │   ├── StudioView.tsx
        │   ├── OutfitCanvas.tsx       # Cyclorama stage, ref-driven drag, A/B Split-Curtain Compare
        │   ├── LayerStackPanel.tsx
        │   ├── SaveOutfitModal.tsx
        │   └── TryOnQueueBar.tsx
        ├── recommend/
        │   └── ForYouView.tsx
        ├── looks/
        │   ├── LooksView.tsx
        │   └── LookDetailModal.tsx
        └── profile/
            └── ProfileView.tsx
```

---

## 4. IndexedDB Schema (`src/db/schema.ts`)

```ts
import Dexie, { type EntityTable } from 'dexie';

export type Gender = 'male' | 'female';

export type BodyShape =
  | 'rectangle'
  | 'trapezoid'
  | 'v_taper'
  | 'y_taper'
  | 'triangle'
  | 'oval'
  | 'hourglass'
  | 'pear'
  | 'inverted_triangle'
  | 'apple'
  | 'diamond';

export type VerticalProportion =
  | 'short_torso_long_legs'
  | 'balanced'
  | 'long_torso_short_legs';

export type BodyBuild = 'slim' | 'average' | 'athletic' | 'broad_curvy';
export type ZoneLevel = 'slimmer' | 'average' | 'fuller';
export type FitPreference = 'close' | 'regular' | 'relaxed';
export type RunwayMode = '3d_ring' | 'catwalk_cinema' | 'classic_queue';
export type LayerSlot = 'inner' | 'mid' | 'outer' | 'bottom' | 'footwear' | 'accessory';
export type FitType = 'fitted' | 'regular' | 'oversized';
export type SizeLabel = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export type ColorBucket =
  | 'black' | 'white' | 'gray' | 'navy' | 'beige' | 'brown'
  | 'olive' | 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'pink';

export interface BodyZones {
  chest: ZoneLevel;
  stomach: ZoneLevel;
  hips: ZoneLevel;
}

export interface HairConfig {
  mode: 'selfie_original' | 'custom_overlay';
  styleId: string;
  colorHex: string;
  shoulderFall: 'front' | 'back';
  scaleOffset: number;
}

export interface SizeMeasurementRow {
  size: SizeLabel;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  lengthCm?: number;
}

export interface GarmentSizeChart {
  source: 'standard_asia' | 'standard_eu' | 'parsed_text' | 'ocr' | 'manual';
  rows: SizeMeasurementRow[];
}

export interface UserProfile {
  id: 'me';
  gender: Gender;
  heightCm: number;
  weightKg: number;
  bodyZones: BodyZones;
  bodyShape: BodyShape;
  verticalProportion: VerticalProportion;
  bodyBuild: BodyBuild;
  tweaks: {
    shoulderWidth: number;
    waistWidth: number;
    hipWidth: number;
    limbThickness: number;
    headScale: number;
  };
  selfieFaceBlobs: Blob[];
  activeSelfieIndex: number;
  skinToneHex: string;
  hairConfig: HairConfig;
  favoriteStyles: string[];
  favoritePalettes: string[];
  fitPreference: FitPreference;
  runwayModeDesktop: RunwayMode;
  runwayModeMobile: RunwayMode;
  styleWeights: Record<string, number>;
  colorPairWeights: Record<string, number>;
  onboardingCompleted: boolean;
  updatedAt: number;
}

export interface WardrobeItem {
  id: string;
  name: string;
  source: 'closet' | 'marketplace';
  marketplaceUrl?: string;
  priceIdr?: number;
  layerSlot: LayerSlot;
  styleTags: string[];
  fitType: FitType;
  dominantHex: string;
  colorBucket: ColorBucket;
  sizeChart?: GarmentSizeChart;
  imageBlob: Blob;
  isStarter: boolean;
  wearCount: number;
  createdAt: number;
}

export interface OutfitLayerPlacement {
  itemId: string;
  slot: LayerSlot;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipX: boolean;
  zIndex: number;
}

export interface SavedOutfit {
  id: string;
  name: string;
  occasion: string;
  styleTags: string[];
  layers: OutfitLayerPlacement[];
  hairSnapshot: HairConfig;
  compositePreviewBlob: Blob;
  tryOnResultBlob?: Blob;
  isFavorite: boolean;
  createdAt: number;
}

export interface RecommendationLog {
  id: string;
  signature: string;
  styleTags: string[];
  colorPairKey: string;
  action: 'saved' | 'accepted' | 'skipped';
  timestamp: number;
}

export interface TryOnCacheEntry {
  hash: string;
  resultBlob: Blob;
  spaceId: string;
  createdAt: number;
}

export class SiloDB extends Dexie {
  profile!: EntityTable<UserProfile, 'id'>;
  items!: EntityTable<WardrobeItem, 'id'>;
  outfits!: EntityTable<SavedOutfit, 'id'>;
  logs!: EntityTable<RecommendationLog, 'id'>;
  tryOnCache!: EntityTable<TryOnCacheEntry, 'hash'>;

  constructor() {
    super('silo_local_v1');
    this.version(1).stores({
      profile: 'id',
      items: 'id, source, layerSlot, colorBucket, createdAt',
      outfits: 'id, occasion, isFavorite, createdAt',
      logs: 'id, signature, action, timestamp',
      tryOnCache: 'hash, createdAt',
    });
  }
}

export const db = new SiloDB();
```

---

## 5. Core Technical Subsystems

### A. Shared Optical Liquid Glass Engine (`src/components/optical/`)
- `opticalBudget.ts` tracks active WebGL2 contexts with a **hard cap of 2** (`MAX_WEBGL_LENSES = 2`) and checks `prefers-reduced-motion: reduce`, software-renderer strings (`SwiftShader`), and `webglcontextlost`.
- When budget is available, `<OpticalGlassTabs />` and `<OpticalRangeSlider />` render a compact WebGL2 spherical/pill lens refraction shader over the underlying track texture (monochrome specular rim + subtle chromatic dispersion <= `0.4px`).
- When budget is exceeded, context is lost, or reduced-motion is enabled, components seamlessly render the pure CSS specular-rim glass thumb (`--glass-fill`, `--glass-specular`, `--glass-shadow`) with zero visual jump and zero runtime exceptions.

### B. Dedicated Media Web Worker (`src/workers/mediaWorker.ts`)
Offloads heavy synchronous pixel and compression loops off the UI thread via structured message passing (`Transferable` `ArrayBuffer`s):
1. **Alpha Edge-Feather & Studio Harmonization:** Erodes harsh 1px white fringe pixels around cutout silhouettes (alpha gradient smoothing) and softly compresses extreme specular highlights (`luminance > 246`) so marketplace screenshots match daylight closet items.
2. **Dominant Garment Color Quantization:** Samples non-transparent pixels (`alpha >= 200`) into quantized RGB buckets -> returns `dominantHex` + `ColorBucket`.
3. **Selfie Cheek Skin-Tone Sampler:** Samples the lower-mid oval cheek region to compute natural skin hex clamped to realistic tone bounds.
4. **ZIP Packaging / Extraction (`fflate`):** Compresses and decompresses full `silo-backup-YYYYMMDD.zip` archives without stalling UI animations.

### C. Studio Command History & A/B Compare (`src/engine/studioHistory.ts`)
- Immutable 30-step undo/redo ring buffer: `pushState`, `undo`, `redo`, `canUndo`, `canRedo`.
- Coalesces continuous drag/scale gestures so 1 drag = 1 history step (committed on `pointerup`).
- **A/B Split-Curtain State:** Holds optional `snapshotA: { layers, hairConfig }` alongside live editable `snapshotB`. `OutfitCanvas.tsx` clips Slot A via `clip-path: inset(0 ${100 - splitPct}% 0 0)` updated directly via DOM ref during divider drag at 60fps.

### D. Dev-Time Playwright Chrome + Google AI Studio Logo Pipeline (`T0.5`)
1. Connect Playwright Chrome to the user's authenticated profile/CDP (`http://127.0.0.1:9222`) and navigate to `https://aistudio.google.com/`.
2. Pause cleanly if Google requests login/2FA.
3. Submit the monogram prompt from `DESIGN_SYSTEM.md` Section 4 into AI Studio's image generation model, iterate up to 3 times if needed, visually inspect at `24px` and `128px`.
4. Strip `#FFFFFF` background to alpha transparency, export `public/brand/silo-mark.png` (`512x512 <= 80 KB`), `public/brand/silo-favicon.png` (`192x192 <= 25 KB`), and `public/brand/silo-pwa-512.png` (`512x512 <= 60 KB`), and delete raw temp files.

### E. Size Advisor, Marketplace Parser, Runway Math, Recommender & Avatar Math
- **`bodyGeometry.ts`:** Normalized `400x760` SVG viewBox, `inferBodyShapeFromZones`, Bézier torso/limbs, default garment snap boxes.
- **`fitAdvisor.ts`:** Anthropometric `chestCm`/`waistCm`/`hipCm` estimator + slot-specific ease (`inner/mid/outer/bottom`) + `close/regular/relaxed` preference -> `Snug`/`Ideal`/`Roomy` zone classification + `fitMatchPercent` (`0..100`).
- **`sizeChartParser.ts`:** Pure regex parser for Shopee/Tokopedia Indonesian/English copy (`LD`, `Lebar Dada`, `Lingkar Dada`, `PB`, `LP`, ranges `98-104`, strips `Rp 150.000` prices, normalizes half-width) + lazy dynamic `import('tesseract.js')` with guaranteed `worker.terminate()`.
- **`runwayMath.ts`:** Single pure function `computeRunwayWindow(total, activeIndex, mode, isMobile)` mounting at most 5 looks (`offset in [-2..2]`), `showPins: offset === 0`, zero animated blur.
- **`recommender.ts`:** `< 15ms` offline scorer (Body 30%, Style & Memory 35%, Color Harmony 25%, Freshness 10%) with weights clamped in `[0.4, 2.5]`.
- **`closetAnalytics.ts`:** Computes owned/wishlist counts, total wishlist IDR, top 5 color palette shares, and concrete Indonesian capsule gap insights (e.g., *"Atasan gelap dominan (70%), belum ada bawahan netral terang untuk keseimbangan"*).
- **Fault Isolation:** Every top-level tab (`CLOSET`, `STUDIO`, `FOR YOU`, `LOOKS`, `PROFILE`) is wrapped in `<TabErrorBoundary />` so a corrupted blob or browser quirk offers a clean 1-click recovery without blanking the whole app.
