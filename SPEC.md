# SPEC.md — Complete Product Specification for SILO

## 1. Product Identity & Craft Standard

- **App Name:** **SILO** (*silhouette* + *wardrobe archive*)
- **Brand System:** Sculptural monochrome `S` ribbon/silhouette monogram (`public/brand/silo-mark.png`) paired with `Instrument Serif` wordmark (`<SiloLogo />`) across navigation, onboarding, PWA icon, and exported Lookbook Cards (`SILO ARCHIVE`).
- **Mission:** Deliver a studio-grade digital wardrobe, 2D parametric avatar & layering workspace, marketplace Size Advisor, Runway showcase, wardrobe analytics, offline style recommender, and optional zero-cost AI try-on—built to the polish of a multi-million-dollar fashion-tech flagship while running at **$0/month** on Cloudflare Pages for 1,000+ daily visitors.
- **Language:** Direct, natural Indonesian for controls, explanations, and guidance; crisp uppercase editorial English micro-labels (`CLOSET`, `STUDIO`, `FOR YOU`, `LOOKS`, `OWNED`, `WISHLIST`, `FIT MATCH`, `IN THIS LOOK`, `COMPARE A/B`).

---

## 2. Application Architecture & Shell

- **First-Visit Gate:** Empty `profile` table in `IndexedDB` opens straight into the **4-Step Gender-First Onboarding Wizard**. Zero marketing hero fluff.
- **Installable Offline PWA:** Ships with Web App Manifest + Service Worker app-shell caching (`display: standalone`) so friends can add SILO to their iOS/Android Home Screen and launch cold in `< 300ms`.
- **Main Shell (4 Primary Tabs + Profile + Command Palette):**
  1. **`CLOSET`** — Interactive Hanger Rack (`ALL` / `OWNED` / `WISHLIST`), `+ Tambah Baju` multi-source importer, Garment Detail Drawer with **Maximized Size Advisor**, and **Closet Capsule Analytics** (color distribution, owned vs wishlist budget summary in IDR, wardrobe gaps).
  2. **`STUDIO`** — Cyclorama 2D Parametric Avatar workspace with 6-tier layering, tuck-in reordering, **30-step Undo/Redo**, **Side-by-Side Split-Curtain A/B Compare**, quick 2-layer Hair/Hijab switcher, Save Outfit, and optional AI Try-On.
  3. **`FOR YOU`** — **The Runway Showcase** (default, with optical `Runway | Grid` toggle) presenting top offline-recommended outfits with numbered pins, `"IN THIS LOOK"` breakdown, `% MATCH`, and concrete styling reasons.
  4. **`LOOKS`** — **The Runway Showcase** + `Grid` toggle for saved looks, numbered pins, Edit in Studio, `1080x1350` PNG Lookbook Card export, and `2x2` Contact Sheet PNG export.
  5. **`PROFILE`** — Edit gender, body measurements/zones, selfie & hair, style interests, Desktop/Mobile Runway motion modes, local storage quota meter (`navigator.storage.estimate()`), Try-On cache cleanup, and full `.zip` backup/restore.
  6. **Command Palette (`Cmd/Ctrl + K` on Desktop):** Instant jump to any garment, saved look, Size Advisor, tab, or action (`Tambah Baju`, `Acak Outfit`, `Export Backup`).

---

## 3. Feature Specifications

### Feature 0: Gender-First Onboarding Wizard (4 Steps — Unified with Size Advisor)

1. **Step 1 — Pilih Gender (`Pria` / `Wanita`):**
   - Branded with `<SiloLogo />`. Sets `gender` (`male` | `female`), matching silhouette presets, starter hair catalog, and seeds 5 studio-grade starter garments upon completion.
2. **Step 2 — Ukuran & Proporsi Tubuh (Live CM Ruler + Optical RangeSliders + 3-Zone Picker):**
   - **Height & Weight Optical RangeSliders:** Monochrome Liquid Glass `RangeSlider` controls for Height (`140–210 cm`) and Weight (`35–140 kg`) paired with a live `<ParametricAvatar />` standing beside a hairline `CM` ruler.
   - **3-Zone Visual Body Picker (Size Advisor Flow — Zero Jargon Friction):**
     - `Chest / Bust`: `Slimmer` | `Average` | `Broader`
     - `Stomach / Waist`: `Flatter` | `Average` | `Rounder`
     - `Hips`: `Narrower` | `Average` | `Fuller`
     - Automatically infers the matching **Body Shape** (`Pria`: `rectangle`, `trapezoid`, `v_taper`, `y_taper`, `triangle`, `oval`; `Wanita`: `hourglass`, `pear`, `inverted_triangle`, `rectangle`, `apple`, `diamond`). All 6 shape cards remain tappable to override manually.
   - **Vertical Proportion & Build:**
     - `Vertical`: `Kaki Jenjang (Short Torso)` | `Seimbang (Balanced)` | `Torso Panjang (Long Torso)`
     - `Build`: `Slim` | `Average` | `Athletic` | `Broad / Curvy`
   - **Fit Preference (Shared across Recommender & Size Advisor):**
     - `Close (Pas Badan)` | `Regular (As Designed)` | `Relaxed (Longgar)`
   - **Collapsible `Atur Detail` CSS Sliders (`-1.0` to `+1.0`):** `shoulderWidth`, `waistWidth`, `hipWidth`, `limbThickness`, `headScale`.
3. **Step 3 — Selfie & 2-Layer Hairstyle / Hijab:**
   - Upload 1–3 front-facing selfies (or continue with clean neutral studio silhouette).
   - Two head modes: `Ganti Gaya Rambut` (oval forehead-to-chin mask cropper + 2-layer SVG hair/hijab) or `Pakai Rambut Asli` (in-browser cutout).
   - **Auto Skin Tone:** Web Worker samples average cheek/jaw luminance & hue from cropped selfie to color the 2D parametric body seamlessly, with manual swatch/hex override.
   - **16 Starter Presets (2-Layer SVG: `backPath` + `frontPath`):**
     - **Wanita (6):** `f_long_straight`, `f_long_wavy`, `f_wolf_cut`, `f_clean_bob`, `f_ponytail_bun`, `f_curtain_halfup`.
     - **Hijab (3):** `f_hijab_pashmina`, `f_hijab_clean`, `f_hijab_sport`.
     - **Pria (7):** `m_buzz_cut`, `m_two_block`, `m_middle_part`, `m_messy_fringe`, `m_mullet_wolf`, `m_curly_fade`, `m_slick_back`.
   - Controls: curated color swatches + custom hex + `Depan / Belakang Bahu` shoulder-fall toggle.
4. **Step 4 — Style & Interest Picker:**
   - Pick 2–4 styles (`streetwear`, `minimalist`, `dark_grunge`, `vintage`, `smart_casual`, `y2k`, `gorpcore`, `clean_chic`) + favorite palette families (`monochrome`, `earth_tone`, `neutral_warm`, `pastel`, `bold_accent`).

---

### Feature 1: Closet, Studio-Harmonized Marketplace Importer & Maximized Size Advisor

- **Multi-Source Importer (`+ Tambah Baju`):**
  - Supports camera/gallery (`Owned`), marketplace screenshots from Shopee/Tokopedia/TikTok Shop (`Wishlist`), drag-and-drop, and **`Ctrl+V` / `Cmd+V` clipboard paste**.
  - **Studio-Grade Client-Side Cutout Pipeline (Offloaded to Web Worker where possible):**
    1. `react-easy-crop` to strip marketplace UI clutter (price badges, carts, icons).
    2. Pre-downscale `<= 1024px` long edge before ML inference to prevent mobile OOM.
    3. `@imgly/background-removal` (CDN weights + progress bar + `Lewati Hapus BG` skip).
    4. **1px Alpha Edge-Feather & Studio Daylight Normalization Pass:** Eliminates harsh 1px white cutout halos and normalizes extreme overexposure so Shopee screenshots blend cohesively with closet photos.
    5. Alpha-preserving WebP compression (`<= 120 KB`) + Web Worker dominant color quantization (`dominantHex`, `colorBucket`).
  - Metadata: Name, `Owned`/`Wishlist`, `LayerSlot`, `FitType`, `StyleTags`, optional Marketplace URL, Price (IDR), and optional pasted Size Chart text.
- **Interactive Hanger Rack (`CLOSET` Tab):**
  - Horizontal brushed-ink rail with scroll-velocity pendulum inertia (`±4deg`, ref-driven `--rack-sway`, zero React re-renders), `rotateY` hover turn, optical `GlassTabs` filter (`ALL` / `OWNED` / `WISHLIST`) + slot pills, search input, and collapsible **Capsule Analytics Bar** (total owned/wishlist items, total wishlist IDR estimate, dominant color palette bar, and concrete wardrobe gap callout).
- **Maximized Size Advisor (Inside `GarmentDetailSheet` & Runway Pin Jump):**
  - Computes estimated user `chestCm`, `waistCm`, `hipCm` from unified `UserProfile`.
  - **3 Zero-Cost Size Chart Input Paths:**
    1. **Estimasi Standar Otomatis (0 clicks):** Built-in `Standar Lokal / Asia` and `Standar US / EU` charts per garment slot (`inner`, `mid`, `outer`, `bottom`), clearly badged `Estimasi Umum`.
    2. **Paste Teks Deskripsi Marketplace (`< 2ms` Regex Parser):** Handles messy Shopee/Tokopedia copy (`M: LD 104 PB 70`, `Lebar Dada 54cm`, `LP 76-82`, ignores `Rp 150.000` prices and `toleransi 1-2cm`), normalizes half-width to full circumference, and fills an editable `XS–XXL` grid.
    3. **Scan Foto Size Chart (Optional Lazy-Loaded OCR):** Dynamically imports `tesseract.js` (`0 B` initial bundle), runs high-contrast OCR, terminates worker in `finally`, pipes output through the regex parser, and lets users edit any cell inline.
  - **Interactive Fit Inspector:**
    - Headline callout: e.g., **`Size L · 89% FIT MATCH`** + concrete Indonesian fit note.
    - Interactive `XS` `S` `M` `L` `XL` `XXL` selector pills updating **3-Zone Fit Meters (`Snug — Ideal — Roomy`)** for **Chest/Bust**, **Waist**, and **Hips** in `< 2ms`.
    - Live `Close / Regular / Relaxed` preference toggle.

---

### Feature 2: The Runway Showcase (3 Motion Modes + Numbered Pins)

Default showcase mode in **`FOR YOU`** and **`LOOKS`** (with optical `Runway | Grid` switcher and separate Desktop/Mobile mode persistence):

- **3 Motion Modes (One Windowed Math Engine, Max 5 Mounted Looks):**
  1. **`3D Ring`** (Desktop default): Elliptical 3D carousel (`translate3d`, `scale`, `rotateY`, `opacity` — zero animated `filter: blur()`).
  2. **`Catwalk Cinema`** (Mobile default): Foreground hero with symmetrical receding lineup that morphs smoothly forward on swipe/step.
  3. **`Classic Queue`**: Diagonal back-to-front depth queue.
- **Controls:** Touch swipe, pointer drag, desktop keyboard arrows (`←`/`→`), and compact `Mode` selector popover.
- **Numbered Outfit Pins & `"IN THIS LOOK"` Panel:**
  - Active center look renders numbered editorial pins (`1`, `2`, `3`...) over garment anchors (strictly hidden on background looks; toggleable via `Space` or pin button).
  - Adjacent panel (`300px` right dock on desktop; collapsible bottom bar on mobile): **`IN THIS LOOK — N PIECES`** showing thumbnail, garment name, `OWNED`/`WISHLIST` tag, price IDR, synchronized hover/click pin highlight, external marketplace link, and direct **`Cek Size`** button launching `SizeAdvisorPanel`.

---

### Feature 3: Flagship Outfit Studio (6-Tier Layering, Undo/Redo, A/B Compare)

- **Cyclorama Stage:** Radial daylight backdrop (`#FFFFFF` -> `#EFEFEA`), floor contact shadow, `1%` idle breathing (paused during export).
- **Sandwich Layering (`zIndex 0..9`):**
  - `0`: Back Hair / Back Hijab
  - `1`: Parametric 2D Body
  - `2`: Footwear -> `3`: Bottom -> `4`: Inner -> `5`: Mid -> `6`: Outer -> `7`: Accessories
  - `8`: Selfie Face Cutout
  - `9`: Front Hair / Front Hijab Layer (drops behind outer when `shoulderFall === 'back'`)
- **Precision Direct Manipulation:**
  - Auto-snap on add (`220ms` fabric settle) with per-layer PNG alpha drop-shadow.
  - Ref-driven pointer drag (zero React re-renders during drag), magnetic centerline/shoulder/waist snap guides, optional `navigator.vibrate(8)`.
  - Optical `RangeSlider` for garment Scale (`0.6x–1.6x`), CSS slider for Rotate (`-15°..+15°`), FlipX, `Naik / Turun Layer` (enables **tuck-in**), quick in-Studio `HairPickerPanel`.
- **Pro Design-Tool Power Features:**
  - **30-Step Undo / Redo (`Cmd+Z` / `Cmd+Shift+Z`):** Immutable ring buffer tracking every layer add, move, scale, tuck-in, remove, and hair swap.
  - **Real-Time A/B Split-Curtain Compare (`Compare A/B`):** Snap current outfit to **Slot A**, swap an outer jacket, pants, or wishlist item in **Slot B**, and drag a razor-sharp `1px` vertical curtain divider across the avatar to compare both fits side-by-side before saving or checking out.
  - **Keyboard Shortcuts (Desktop):** `[` / `]` reorder layer, `Delete` remove active layer, `Cmd+Z` undo, `Cmd+S` open Save modal.

---

### Feature 4: Save Outfit, Contact Sheets & Editorial PNG Cards

- Saves `layers`, `hairSnapshot`, WebP thumbnail, optional `tryOnResultBlob`, name, occasion, style tags, and favorite flag into `db.outfits`.
- **Two Editorial Exports (100% Offscreen Canvas, $0):**
  1. **Single Lookbook Card (`1080x1350` PNG):** Studio look, `<SiloLogo />` mark, numbered `OWNED`/`WISHLIST` spec list with prices, and `SILO ARCHIVE` mono stamp.
  2. **2x2 Lookbook Contact Sheet (`1440x1800` PNG):** Select up to 4 saved looks in `LOOKS` to export a single magazine-style archive sheet for sharing with friends.

---

### Feature 5: `< 15ms` Offline Style & Body Memory Recommender (`FOR YOU`)

- Scores up to 120 sampled valid closet combos in `< 15ms`:
  - **Body Proportion Rules (30%)** — enforces all 12 body shapes + 3 vertical ratios + fit preference.
  - **Style Interest & Implicit Memory (35%)** — `favoriteStyles` multiplied by dynamic `styleWeights` (`[0.4, 2.5]`).
  - **Color Harmony (25%)** — monochrome, neutral + 1 accent, earth-tone, complementary + `colorPairWeights`.
  - **Freshness & Diversity (10%)** — rewards under-worn items and suppresses recently skipped signatures.
- Feeds directly into **The Runway Showcase** with filters (`Semua`, `Ngampus`, `Nongkrong`, `Formal`, `Layering Outer`, `Campur Wishlist`), `Acak Lagi` (`R`), `% MATCH`, 2–3 concrete Indonesian reason tags, and `Edit di Studio` / `Simpan` / `Skip` actions.

---

### Feature 6: Optional Direct-Browser AI Try-On, Relaxed Waiting UX & Backup

- **Lazy HF ZeroGPU Adapter (`@gradio/client`):** Direct visitor browser -> public VTON Spaces (`yisol/IDM-VTON`, `zhengchong/CatVTON`) with deterministic `db.tryOnCache` lookup and calm fallback messaging if public queues are busy.
- **Persistent Non-Blocking Floating Waiting Bar:** Survives tab switches so users browse `CLOSET`, `FOR YOU`, or `LOOKS` while rendering.
  - Desktop copy: `"Lagi render AI (~1–2 menit). Santai, buka tab TikTok atau Reels dulu—nanti bunyi pas beres."`
  - Mobile copy: `"Lagi proses AI (~1–2 menit). Nyalakan musik atau lanjut mix & match di sini ya, biarkan tab tetap terbuka supaya antrean tidak terputus."`
  - Includes mute-by-default Web Audio Lo-Fi ambient chord pad + soft completion chime.
- **Full `.zip` Backup/Restore (`fflate` in Web Worker) & Storage Quota Guard:** Profile shows exact local storage consumption via `navigator.storage.estimate()`, 1-click Try-On cache purge, and full `silo-backup-YYYYMMDD.zip` export/import.
