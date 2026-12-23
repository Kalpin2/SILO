# DESIGN_SYSTEM.md — SILO Swiss Editorial Visual System, Monochrome Optical Glass & Brand Logo

## 1. Visual Direction: Flagship Daylight Editorial + Optical Tactility

SILO pairs the architectural restraint of a luxury fashion archive (SSENSE / COS / Totême) with precision optical depth: daylight studio lighting, silhouette cast shadows, damped motion physics, and **selective monochrome Liquid Glass refraction** on key interactive controls. Garments carry the color; the interface stays quiet, sharp, and timeless.

---

## 2. Locked Color & Elevation Tokens (`src/styles/tokens.css`)

```css
:root {
  --bg-canvas: #FFFFFF;
  --bg-surface: #F7F7F5;
  --bg-subtle: #EFEFED;
  --bg-cyclorama: radial-gradient(
    ellipse 76% 70% at 50% 42%,
    #FFFFFF 0%,
    #F8F8F5 66%,
    #EFEFEA 100%
  );

  --border-hairline: #E2E2DD;
  --border-strong: #1A1A18;

  --text-primary: #0D0D0D;
  --text-secondary: #4A4A45;
  --text-muted: #767670;

  --accent-wishlist: #C83E2B;    /* WISHLIST tag, active pin highlight, destructive action */
  --accent-owned: #2B6B46;       /* OWNED tag, Ideal fit zone, 85%+ match */
  --accent-warn: #A86416;        /* Snug/Roomy caution, AI queue notice */

  /* Tactile Multi-Layer Ambient Elevation (Max 8% Opacity) */
  --shadow-level-1: 0 1px 2px rgba(13, 13, 13, 0.04), 0 4px 12px rgba(13, 13, 13, 0.03);
  --shadow-level-2: 0 2px 6px rgba(13, 13, 13, 0.06), 0 10px 24px rgba(13, 13, 13, 0.05);
  --shadow-level-3: 0 8px 18px rgba(13, 13, 13, 0.10), 0 18px 36px rgba(13, 13, 13, 0.06);

  /* Garment Layer Silhouette Drop Shadows */
  --shadow-garment-layer: drop-shadow(0 5px 7px rgba(13, 13, 13, 0.11));
  --shadow-garment-drag: drop-shadow(0 14px 18px rgba(13, 13, 13, 0.18));

  /* Monochrome Optical Glass Rim & Specular Tokens */
  --glass-fill: rgba(255, 255, 255, 0.56);
  --glass-border: rgba(13, 13, 13, 0.14);
  --glass-specular: linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.12) 48%, rgba(13, 13, 13, 0.05) 100%);
  --glass-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95), inset 0 -1px 0 rgba(13, 13, 13, 0.08), 0 4px 14px rgba(13, 13, 13, 0.09);

  --ease-editorial: cubic-bezier(0.22, 1, 0.36, 1);
  --radius-sharp: 2px;
  --radius-lens: 999px;          /* Exclusively for optical GlassTabs thumb & RangeSlider loupe */
}
```

---

## 3. Typography System (Google Fonts)

- **Display & Wordmark:** `Instrument Serif` (`28px–44px`, line-height `1.08`, tracking `-0.02em`) — onboarding headers, lookbook titles, Size Advisor recommendation (`Size L`), and `SILO` lockup.
- **UI & Body:** `Plus Jakarta Sans` (`13px–16px`, line-height `1.45`) — navigation, controls, fit explanations, recommendations.
- **Spec / Archive Data:** `IBM Plex Mono` (`10px–12px`, uppercase, tracking `0.08em`) — `172 CM · 64 KG`, `V-TAPER`, `89% FIT MATCH`, `IN THIS LOOK — 4 PIECES`, `OWNED`, `WISHLIST`, `CMD+K`.

---

## 4. Brand Logo Spec — Classy & Creative (Playwright Chrome + Google AI Studio)

### Creative Direction
- **Concept:** **SILO** = *silhouette* + *archive*. An iconic, timeless luxury fashion monogram resembling an independent Paris/Tokyo design house.
- **Motif:** Sculptural geometric-editorial letter `S` formed by two crisp intersecting tailored fabric ribbon arcs creating negative-space silhouette contours.
- **Constraints:** Flat 2D monochrome `#0D0D0D` ink on pure `#FFFFFF` background. Legible down to `24px x 24px`. Strictly banned: coat hangers, shirt clipart, shopping bags, gradients, 3D mockups, shadows, paper textures, or extra words.

### Exact Google AI Studio Prompt (Used in `T0.5`)
```text
Flat front-facing minimalist luxury fashion house emblem logo mark for a digital wardrobe archive named SILO. Create a classy, creative sculptural monogram of the letter S formed by two clean intersecting tailored fabric ribbon arcs creating subtle negative-space silhouette curves. Pure solid matte black (#0D0D0D) graphic centered on a completely flat pure white (#FFFFFF) background with generous margin. High-contrast Swiss editorial precision, bold balanced stroke weights, readable even at 24px icon size. Flat 2D vector graphic aesthetic only. No gradients, no shadows, no 3D mockup, no paper texture, no coat hanger clipart, no extra text or words.
```

### Asset Outputs & Quality Gate
- `public/brand/silo-mark.png`: `512x512` transparent alpha PNG, tightly cropped with `10%` optical padding, `<= 80 KB`.
- `public/brand/silo-favicon.png`: `192x192` high-contrast `#0D0D0D` mark on crisp `#FFFFFF` square (or inverted `#FFFFFF` on `#0D0D0D`), `<= 25 KB`.
- `public/brand/silo-pwa-512.png`: `512x512` opaque `#FFFFFF` icon with centered `#0D0D0D` mark (`18%` safe maskable padding), `<= 60 KB`.
- Rendered in UI via `<SiloLogo />` (`silo-mark.png` + `Instrument Serif` `SILO` tracked `0.06em`).

---

## 5. Selective Monochrome Liquid Glass Optical System

Inspired by tactile optical refraction controls, restricted strictly to **2 high-touch surfaces** so the Swiss editorial restraint stays intact and mobile WebGL2 context limits are never approached:

1. **`<OpticalGlassTabs />` (Max 1 Active per View):**
   - Used for primary top navigation switcher on desktop / `Runway | Grid` toggle / `ALL | OWNED | WISHLIST` bar.
   - Moving pill (`--radius-lens`) glides across sharp uppercase `IBM Plex Mono` / `Plus Jakarta Sans` labels with a subtle optical magnification lens (`scale` refraction along curved rim + hairline specular highlight).
   - **Recolored to SILO:** Pure frosted crystal over `#EFEFED` track with `#0D0D0D` active text—zero neon blues, zero green/orange glows.
2. **`<OpticalRangeSlider />` (Max 2 Active per View):**
   - Used exclusively for **Height & Weight** in Onboarding Step 2 and **Garment Scale** in Studio.
   - Crisp `3px` `--border-hairline` track filled with `#0D0D0D` active bar and a tactile clear optical loupe thumb (`40px x 24px`) that refracts the tick marks/track beneath as the user drags.
   - All secondary sliders (fine-tuning tweaks, rotation) stay ultra-clean hairline CSS sliders.
3. **Explicitly Excluded:** Neon `Sweep` full-screen ripples, bouncy toggle switches, and heavy blurred modal backgrounds.
4. **Progressive Optical Rendering:** Uses a single shared lightweight WebGL2/SVG displacement lens renderer (hard cap `<= 2` WebGL2 contexts globally) with automatic zero-error fallback to pure CSS specular-rim glass under `webglcontextlost`, low-tier GPUs, or `prefers-reduced-motion: reduce`.

---

## 6. Signature Component Visual Specs

- **The Runway Showcase (`RunwayShowcase.tsx`):** Cyclorama stage with `82%` floor horizon line, oval contact shadows, windowed 5-look depth (`translate3d + scale + rotateY + opacity`, zero animated `filter: blur()`), numbered `22px x 22px` sharp pins (`#0D0D0D` resting -> `#C83E2B` active) on center look only, and `300px` `"IN THIS LOOK — N PIECES"` panel.
- **Studio A/B Split-Curtain Compare:** Crisp `1px solid #0D0D0D` vertical divider with a centered `28px x 28px` hairline handle (`A | B`) draggable smoothly via DOM ref across the avatar stage.
- **Size Advisor (`SizeAdvisorPanel.tsx`):** `Instrument Serif` size headline (`Size L`), `IBM Plex Mono` confidence (`89% FIT MATCH`), `44px x 40px` sharp `XS–XXL` pills (`2px` top `--accent-owned` recommended indicator), and `4px` `Snug — Ideal — Roomy` zone tracks with centered `--accent-owned` band and smooth `translateX` ink marker.
- **Hanger Rack:** `2px` brushed-ink rail (`#262624`), ref-driven `--rack-sway` pendulum inertia (`±4deg`), `rotateY` forward turn, and static `2.5%` SVG paper micro-grain on `--bg-surface`.
- **Command Palette (`Cmd+K`):** Sharp `2px` centered modal (`520px` max width), `--shadow-level-3`, `1px solid var(--border-strong)`, instant keyboard navigation (`↑/↓/Enter/Esc`).

---

## 7. Responsive Layout & Anti-Slop Audit Gate

- **Desktop (`>= 1024px`):** `52px` top bar (`<SiloLogo />` | `<OpticalGlassTabs />` | `CMD+K` + `PROFILE`).
- **Mobile (`< 1024px`):** `48px` compact header + `56px` safe-area bottom nav; minimum `44px x 44px` tap targets on every control.
- **Zero Layout Shift (`CLS = 0`):** Every card, rack slot, and Runway stage reserves explicit aspect-ratio dimensions before blobs decode.
- **Audit Gate:** Zero neon/purple gradients, zero `shadow-lg/xl/2xl`, zero emojis in UI chrome, sharp `0px–2px` panel geometry, WCAG AA contrast (`>= 4.5:1`), `transform`/`opacity`-only frame motion, and clean `prefers-reduced-motion: reduce` support.
