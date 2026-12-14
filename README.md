# store-screenshots

**Turn raw mobile app & game screenshots into high-converting Apple App Store and Google Play marketing galleries — while keeping your original app UI 100% pixel-exact.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-0ea5e9)](#requirements)
[![Platforms](https://img.shields.io/badge/Stores-App%20Store%20%C2%B7%20Google%20Play-111827)](#supported-store-sizes)

Built both as an **AI Agent Skill** ([`SKILL.md`](./SKILL.md) for Antigravity, Claude Code, Codex, and `.agents/skills/`) and as a **standalone zero-dependency Node.js CLI** powered by a single-process **Chrome DevTools Protocol (CDP)** studio engine. Supports **iPhone, iPad, Android, Landscape Games, and `1024×500` Google Play Feature Graphics**.

<p align="center">
  <img src="./docs/preview-systems.png" alt="store-screenshots 5 Genre-Native Art Direction Systems and Google Play Feature Graphic" width="100%" />
</p>

---

## Why `store-screenshots`?

- **100% Pixel-Exact App UI — Zero AI Hallucinations:** Never passes app screenshots through image-generation models that distort icons, typography, numbers, or layouts. Every device screen, full-bleed canvas, and magnified 3D UI pop-out renders your untouched raw PNG with mathematically exact aspect ratio.
- **5 Genre-Native Art Direction Systems:** Avoids generic one-size-fits-all templates with dedicated design systems for **Editorial Color-Block**, **Obsidian Studio Pro**, **Apple-Native Minimal**, **Full-Bleed Arcade Games**, and **Atmospheric Organic Calm** — plus `1024×500` **Google Play Feature Graphics**.
- **Real Light & OLED Dark Store Search QA Simulator (`--strip`):** Automatically renders a realistic side-by-side **Light Mode (`#FFFFFF`)** and **OLED Dark Mode (`#000000`)** Search Triptych (`7%` card gap, `10%` corner radius) alongside the full gallery sequence and **Search Fold** marker.
- **Automated Store Compliance & Conversion Guardrails:** Embeds App Store Connect–compliant `sRGB` (`IEC 61966-2.1`) and `72 DPI` (`pHYs`) metadata into 24-bit opaque RGB PNGs, and flags header/device overlaps, pop-out upscaling, WCAG contrast issues, missing webfonts, Apple Review Guideline 2.3.7 `"free"`/pricing copy risks, broken panorama seams, RTL mismatches, and Search Fold splits.
- **Fast & Zero Dependencies:** Uses Node 22+ built-in `WebSocket` to drive one persistent headless Chromium instance (sharing font and image caches across slides) with bounded concurrent tabs — **no `npm install`, no Puppeteer, no Playwright**.

---

## Real Store Search QA Simulator (`--strip`)

~80% of App Store and Google Play visitors evaluate an app from the **First-3-Slides Search Triptych** at ~115pt width on pure white (`#FFFFFF`) or OLED black (`#000000`). Passing `--strip` generates a complete QA sheet automatically after every render:

<p align="center">
  <img src="./docs/preview-qa-strip.png" alt="App Store and Google Play Light/Dark Search Triptych and Full Gallery Fold QA Sheet" width="100%" />
</p>

---

## Requirements

- **Node.js 22+** (uses native `WebSocket`)
- Any Chromium-based browser installed locally: **Google Chrome**, **Chromium**, **Brave**, or **Microsoft Edge**
  - Custom binary path? Set `CHROME_PATH=/path/to/chrome`.

---

## Installation

### Option 1 — As an AI Agent Skill (Antigravity / Claude Code / Codex)

Clone directly into your global or workspace skills directory:

```bash
# Antigravity (global)
git clone https://github.com/abdlkrmdlgr/store-screenshots.git ~/.gemini/config/skills/store-screenshots

# Claude Code (global)
git clone https://github.com/abdlkrmdlgr/store-screenshots.git ~/.claude/skills/store-screenshots

# Workspace-local (.agents/skills/)
git clone https://github.com/abdlkrmdlgr/store-screenshots.git ./.agents/skills/store-screenshots
```

Then prompt your agent naturally:

> *"Use the `store-screenshots` skill to turn my raw captures in `store-assets/raw/en/` into App Store (iPhone + iPad) and Google Play screenshots with a Light/Dark QA strip."*

### Option 2 — Standalone CLI

```bash
git clone https://github.com/abdlkrmdlgr/store-screenshots.git
cd store-screenshots

node scripts/render.mjs path/to/set.json --strip path/to/qa-strip.png
```

**CLI Flags:**

| Flag | Default | Description |
|---|---|---|
| `--strip <path>` | `strip_out` from JSON | Output path for the QA Simulator sheet PNG |
| `--strip-mode <mode>` | `qa` | `qa` (Light/Dark Search Triptych + Full Gallery & Fold) or `simple` (clean showcase row) |
| `--concurrency <1-8>` | `4` | Number of parallel tabs inside the single Chromium session |

---

## Quick Start

Create a `set.json` referencing your raw Retina app captures (or copy any preset from [`assets/presets/`](./assets/presets/)):

```json
{
  "size": "1179x2556",
  "out_dir": "output/ios-en",
  "strip_out": "scenes/qa-strip-en.png",
  "theme": {
    "lang": "en",
    "surface_style": "obsidian",
    "bg": "#0C0E13",
    "bg2": "#050608",
    "rim_color": "#3B82F6",
    "text": "#F4F6FA",
    "eyebrow_style": "kicker",
    "eyebrow_color": "#60A5FA",
    "headline_font": "\"Inter\", -apple-system, sans-serif",
    "headline_weight": 700,
    "font_links": [
      "https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&display=swap"
    ],
    "platform": "ios",
    "frame": "titanium",
    "cutout": true
  },
  "images": [
    {
      "screenshot": "raw/en/01-overview.png",
      "out": "01-hero.png",
      "eyebrow": "REAL-TIME PORTFOLIO",
      "headline": "Every dollar,\n~accounted for.~",
      "device_top": 0.30,
      "device_rotate_y": -10,
      "device_tilt": -2.5,
      "badges": [
        { "type": "rating", "score": "4.9", "count": "App Store", "x": 0.29, "y": 0.235 }
      ]
    }
  ]
}
```

Render the set and inspect structured JSON diagnostics on stdout:

```bash
node scripts/render.mjs set.json --concurrency 3
```

```json
[
  {
    "out": "/path/to/output/ios-en/01-hero.png",
    "canvas": [1179, 2556],
    "contrast": { "text": 17.85, "em": null },
    "warnings": []
  }
]
```

> **Tip:** Before capturing raw screenshots from iOS Simulator or Android Emulator, sanitize the status bar to **`9:41` + 100% battery** using the `simctl` / `adb` one-liners in [`SKILL.md`](./SKILL.md#workflow).

---

## 5 Genre-Native Art Direction Systems

Pick the visual system that fits your product instead of shipping repetitive clones:

| # | System | Best For | Starter Preset | Playbook |
|---|---|---|---|---|
| 1 | **Editorial Color-Block** | Consumer, AI Creative, Social, Language, Lifestyle | [`assets/set.high-conversion.example.json`](./assets/set.high-conversion.example.json) | [`visual-directions.md`](./references/visual-directions.md) |
| 2 | **Obsidian Studio Pro** | Finance, Investing, Dev/AI Tools, Dark Utilities | [`assets/presets/obsidian-pro.json`](./assets/presets/obsidian-pro.json) | [`examples/dark-mode.md`](./examples/dark-mode.md) · [`examples/finance.md`](./examples/finance.md) |
| 3 | **Apple-Native Minimal** | Productivity, Calendar, Notes, Weather, Native Apps | [`assets/presets/apple-minimal.json`](./assets/presets/apple-minimal.json) | [`visual-directions.md`](./references/visual-directions.md) |
| 4 | **Full-Bleed Arcade / Game** | Mobile Games (Landscape `2556×1179` & Portrait) | [`assets/presets/arcade-game-landscape.json`](./assets/presets/arcade-game-landscape.json) | [`examples/games.md`](./examples/games.md) |
| 5 | **Atmospheric Organic Calm** | Wellness, Sleep, Mindfulness, Habit, Kids & Family | [`assets/presets/wellness-organic.json`](./assets/presets/wellness-organic.json) | [`examples/wellness.md`](./examples/wellness.md) |
| + | **Google Play Feature Graphic** | `1024×500` Store Promo Banner | [`assets/presets/feature-graphic.json`](./assets/presets/feature-graphic.json) | [`store-sizes.md`](./references/store-sizes.md) |

---

## Studio Capabilities

### Layouts & Surfaces
- **Layouts (`layout`):** `auto` (portrait → `top`, landscape → `split-left`), `top`, `bottom`, `split-left`, `split-right`, and `full-bleed` edge-to-edge gameplay with `scrim_top` / `scrim_bottom` vignettes.
- **`oklab` Studio Surfaces (`surface_style`):** `studio`, `editorial` (flat color-block), `mesh` (multi-stop organic gradients via `mesh_colors`), `obsidian` (overhead spotlight + colored `rim_color` backlight), and `minimal`.

### Studio Hardware & 3D Depth
- **Continuous Apple Squircle Corners** (`corner-shape: superellipse(1.5)` with curvature-compensated iPhone/iPad radii), realistic Dynamic Island & punch-hole optics, and landscape orientation support.
- **Hardware Finishes (`frame`):** `black`, `titanium`, `desert-titanium`, `silver`, `midnight`, `frameless`, plus `frame_style: "ultra"` (sharp Galaxy S Ultra corners).
- **Multi-Device & 3D Framing:** Stack multiple angled devices with `devices: [...]`, apply subtle 3D yaw/pitch (`device_rotate_y`, `device_rotate_x`), chromatically tinted gravity-aligned shadows, and `device_dim` depth separation.

### Copy Markup & Global Localization
- **Inline Headline Markup:**
  - `*accent / italic*` — secondary serif or accent-colored emphasis
  - `**30s**` — giant tabular hero stat
  - `~muted phrase~` — clean Apple/Stripe two-tone contrast
  - `` `5X` `` — inline highlighted pill badge
- **True Multi-Script & RTL Support:** Passing `"lang"` (`tr`, `de`, `ru`, `ar`, `he`, `ja`, `ko`, `zh-Hans`, `zh-Hant`, etc.) fixes locale casing (e.g., Turkish `i → İ`), auto-enables `dir="rtl"` for Arabic/Hebrew, guards against CJK/Arabic faux-italics, and supports local offline WOFF2/TTF via `font_files`.
- **Anchored `backdrop_word`:** Giant typography behind the phone anchored via `backdrop_anchor: "device-top"` so localized words of any length tuck cleanly behind the top bezel.

### Conversion Primitives
- **Aspect-Exact 3D UI `popouts`:** Crop and magnify real UI cards (`[rx, ry, rw, rh]`) with surface-aware styles (`auto`, `editorial`, `glass`, `minimal`, circular `loupe`).
- **Social-Proof `badges`:** Built-in `rating` pills, Apple-style `laurel` awards, `pill` trust badges, and `stat` callouts.
- **Vector `annotations` & Die-Cut `stickers`:** Curved pointer arrows and layered foreground/background mascots or badges.

---

## Automated QA & Store Compliance Checks

Every render prints a `warnings[]` array per slide. Aim for **zero warnings**:

| Category | What `render.mjs` Automatically Enforces / Flags |
|---|---|
| **PNG & Color Profile** | Injects `sRGB` (`IEC 61966-2.1`) and `72 DPI` (`pHYs`); flags alpha channels (App Store & Play require opaque 24-bit RGB) and dimension mismatches |
| **Store Slot Compliance** | Validates against official App Store Connect & Google Play slot dimensions; enforces Play's max `2:1` aspect ratio |
| **Layout & Collisions** | Detects header/device overlap, pop-out/headline overlap, out-of-bounds pop-outs, excessive bottom bleed (`>42%`), and raw/pop-out upscaling |
| **Search Legibility & WCAG** | Enforces 115pt Search Thumbnail headline floor on Slides 1–3, headline shrink threshold, and WCAG 2.1 AA contrast (`4.5:1` text, `3.0:1` accent) |
| **Apple Guideline 2.3.7** | Flags `"free"` (multilingual: `free`, `ücretsiz`, `gratis`, `kostenlos`, `無料`, `무료`, `مجاني`, etc.) and price terms on iOS/iPad slides |
| **Panorama & RTL Integrity** | Catches broken panorama seams (`bg`/geometry/tilt mismatch), Dynamic Island bisection, Search Fold splits (Slide 3→4 iPhone, Slide 2→3 iPad), and uninverted RTL panoramas |
| **Font Integrity** | Verifies requested Google Fonts / local `font_files` actually loaded instead of silently falling back to system fonts |

---

## Supported Store Sizes

Quick overview — see [`references/store-sizes.md`](./references/store-sizes.md) for the complete matrix:

- **iPhone 6.9":** `1320×2868`, `1290×2796`, `1260×2736` (and landscape swaps)
- **iPhone 6.1" / 6.3" (default):** `1179×2556`, `1206×2622` (and landscape `2556×1179`)
- **iPad 12.9" / 13":** `2048×2732`, `2064×2752` (and landscape swaps)
- **iOS Promotional / In-App Events:** `3840×1646`, `3840×2560`
- **Google Play Phone & Tablet:** `1080×1920`, `1440×2560`, `1920×1080`, `1200×1920`, `1600×2560`
- **Google Play Feature Graphic:** `1024×500`

---

## Repository Structure

```text
store-screenshots/
├── SKILL.md                             # AI Agent workflow, capture runbooks & config reference
├── scripts/
│   └── render.mjs                       # Zero-dependency Single-Chrome CDP renderer & QA engine
├── assets/
│   ├── template.html                    # Studio stage (squircle, oklab, layouts, popouts, badges)
│   ├── set.high-conversion.example.json # Editorial Color-Block starter config
│   └── presets/                         # 5 genre-native + Feature Graphic JSON presets
│       ├── apple-minimal.json
│       ├── arcade-game-landscape.json
│       ├── feature-graphic.json
│       ├── obsidian-pro.json
│       └── wellness-organic.json
├── references/
│   ├── visual-directions.md             # 5 design systems, panorama rules & multi-script font matrix
│   └── store-sizes.md                   # Exact App Store Connect & Google Play slot compliance
├── examples/
│   ├── dark-mode.md                     # Dark mode & pro utilities copy/style patterns
│   ├── finance.md                       # Finance & trust-first patterns
│   ├── games.md                         # Portrait & landscape mobile game patterns
│   └── wellness.md                      # Wellness, habit & family patterns
└── docs/
    ├── preview-systems.png              # Rendered showcase of all 5 systems + Feature Graphic
    └── preview-qa-strip.png             # Rendered Light/Dark Search Triptych QA Simulator sheet
```

---

## License

MIT — see [`LICENSE`](./LICENSE).
