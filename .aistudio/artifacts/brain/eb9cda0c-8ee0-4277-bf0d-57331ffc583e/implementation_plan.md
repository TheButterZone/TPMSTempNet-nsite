# Deep Thermal Infrared Spectrum Favicon

Transform the de facto TPMSTempNet logo—the 5-bar Deep Thermal Infrared Spectrum—into a dedicated, high-resolution SVG favicon so pinned and active browser tabs display the signature thermal branding.

## User Review & Critical Decisions

> [!IMPORTANT]
> The favicon will be implemented as a scalable vector graphic (SVG) ensuring pixel-perfect clarity on high-DPI displays and pinned nsite browser tabs across both light and dark operating system themes.

- **Confirmed Decision 1 (Obsidian Framing Tile)**: Enclosed within a rounded obsidian tile (`#090b14` with a subtle `#1c2236` border) so the vivid thermal spectrum pops distinctly regardless of whether the user's browser tab bar is dark, light, or translucent.
- **Confirmed Decision 2 (Thermal Spectrum Fidelity)**: Faithfully reproduces the 5-bar temperature gradient:
  - Cyan (`#06b6d4`, cool cold)
  - Emerald (`#10b981`, temperate)
  - Molten Amber (`#f59e0b`, core warmth with radial ember glow)
  - Vivid Orange (`#f97316`, high heat)
  - Crimson Rose (`#ef4444`, extreme thermal)
- **Confirmed Decision 3 (Standard & Pinned Tab Linking)**: Linked via `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />` in `index.html` alongside an Apple Touch Icon reference for mobile bookmarking.

---

## 1. Overview & Core Concept

Currently, TPMSTempNet does not declare a custom favicon in `index.html`, leaving browser tabs with the default generic globe or blank document icon. The header features an established, distinctive visual identity: the 5-capsule Deep Thermal Infrared Spectrum.

This plan turns that exact component into a production-grade SVG favicon placed in `public/favicon.svg` and declared in `index.html`, giving the pinned nsite tab its recognizable brand mark.

---

## 2. User Experience & Visual Design

- **Pinned Tab Identity**: When pinned in Firefox, Brave, Chrome, or Safari, the tab displays the radiant 5-bar thermal spectrum, making it immediately distinguishable among other pinned tabs.
- **Light & Dark Tab Bar Contrast**: The rounded volcanic obsidian tile background ensures high contrast and legibility regardless of browser theme.
- **Radiant Heat Glow**: The center amber bar features a subtle SVG radial filter glow matching the UI's amber accent glow.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: SVG Vector Favicon vs. Raster ICO/PNG**
  - *Chosen Approach*: Pure SVG favicon (`type="image/svg+xml"`).
  - *Why*: Infinite resolution scalability from 16x16 up to 180x180, small footprint (<1KB), and crisp sub-pixel rendering on Retina/4K displays.
  - *Alternatives Considered*: Multi-resolution ICO (larger file size, pixelation when scaled down).

- **Decision 2: Tile Framing vs. Floating Bars**
  - *Chosen Approach*: Obsidian rounded tile framing.
  - *Why*: Floating transparent bars with yellow/white/cyan can become invisible on white/light browser themes. The dark obsidian tile guarantees vivid visibility in all environments.

---

## 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                         index.html <head>                              │
│       <link rel="icon" type="image/svg+xml" href="/favicon.svg" />     │
│       <link rel="apple-touch-icon" href="/favicon.svg" />              │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        public/favicon.svg                              │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  #090b14 Obsidian Squircle (rx=7)                                │  │
│  │                                                                  │  │
│  │    │ Cyan    │ Emerald   │ Amber Glow   │ Orange   │ Rose        │  │
│  │    │ h=12    │ h=16      │ h=22         │ h=16     │ h=12        │  │
│  │    └─────────┴───────────┴──────────────┴──────────┴─────────    │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

### Key Implementation Steps
1. **Create `public/favicon.svg`**:
   - 32x32 SVG canvas with viewBox `0 0 32 32`.
   - Dark obsidian background `<rect>` with rounded corners.
   - 5 capsule bars using exact thermal spectrum hex values with vertical alignment centered at y=16.
   - Radial glow filter on the central amber bar.
2. **Update `index.html`**:
   - Add `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`.
   - Add `<link rel="apple-touch-icon" href="/favicon.svg" />`.
3. **Verification**:
   - Run `compile_applet` and `lint_applet` to confirm zero build regressions.
