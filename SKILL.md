---
name: store-screenshots
description: Turn raw mobile app and game screenshots into high-converting App Store and Google Play marketing galleries (portrait, landscape, iPad, and 1024x500 feature graphics) across 5 genre-native art direction systems — with studio-lit Apple squircle hardware, multi-device framing, aspect-exact 3D UI pop-outs, social-proof badges, RTL & multi-script typography, Apple Guideline 2.3.7 copy guardrails, and a real Light/Dark App Store Search QA simulator — while keeping original app UI 100% pixel-exact. Use when the user asks for App Store or Google Play screenshots, ASO gallery redesigns, store-assets screenshot sets, feature graphics, launch visuals, or framed device mockups.
license: MIT
---

# store-screenshots (v2 Studio Engine)

## Non-Negotiable Core Rules

1. **Preserve app UI 100% pixel-exact.** Never pass a screenshot through an image-generation model to "redraw" UI. Every device screen, full-bleed canvas, and UI pop-out renders the untouched raw `<img>` with mathematically exact aspect ratio. Image generation is ONLY for standalone decorative `stickers` or `background_image` art outside the UI.
2. **Match the product's genre — never ship monotonous clones.** Avoid both dull uniform templates *and* forcing every app into the same orange-cream-serif look. Pick one of the **5 Genre-Native Systems** below (detailed in [references/visual-directions.md](./references/visual-directions.md)).
3. **Design for the First-3-Slides Search Triptych.** ~80% of store visitors judge from Slides 1–3 at ~115pt width on `#FFFFFF` (Light) and `#000000` (OLED Dark) store chrome. Deliver hook, proof, and differentiation inside Slides 1–3, and always inspect the Light/Dark Search Triptych in the `--strip` QA sheet.

---

## Choose a Genre-Native Art Direction System

| System | Best For | Starter Preset | Visual Signature |
|---|---|---|---|
| **1. Editorial Color-Block** | Consumer, AI Creative, Social, Language, Lifestyle | [set.high-conversion.example.json](./assets/set.high-conversion.example.json) | Brand Primary ↔ Cream ↔ Obsidian rhythm, bold sans + `*italic serif*`, `**stat**`, anchored `backdrop_word`, zoomed tilted phones |
| **2. Obsidian Studio Pro** | Finance, Investing, Dev/AI Tools, Pro Utilities | [presets/obsidian-pro.json](./assets/presets/obsidian-pro.json) | `surface_style: "obsidian"` + colored `rim_color` backlight, single-family sans + `~muted~` contrast, `style: "glass"` popouts, titanium 3D tilt |
| **3. Apple-Native Minimal** | Productivity, Calendar, Notes, Weather, Native Apps | [presets/apple-minimal.json](./assets/presets/apple-minimal.json) | `surface_style: "minimal"`, clean kicker eyebrow, multi-device pairs (`devices: [...]`), Editor's Choice laurels, crisp soft shadows |
| **4. Full-Bleed Arcade / Game** | Mobile Games (Portrait & Landscape) | [presets/arcade-game-landscape.json](./assets/presets/arcade-game-landscape.json) | `layout: "full-bleed"` live gameplay + vignette scrims, or `split-left` + `frame: "frameless"`, stroked display type, action laurels & pills |
| **5. Atmospheric Organic Calm** | Wellness, Sleep, Mindfulness, Habit, Kids & Family | [presets/wellness-organic.json](./assets/presets/wellness-organic.json) | `surface_style: "mesh"` smooth tonal arc (morning → night), warm `desert-titanium` / `midnight` frames, rounded display + soft serif |
| **Google Play Feature Graphic** | `1024×500` Store Banner | [presets/feature-graphic.json](./assets/presets/feature-graphic.json) | `layout: "split-left"` (`split_header_w: "52%"`), crisp headline + angled Android hero phone |

Read [references/visual-directions.md](./references/visual-directions.md) for panorama fold traps, multi-script font pairings (Turkish, Cyrillic, Arabic RTL, CJK), and pop-out craft rules. Read [references/store-sizes.md](./references/store-sizes.md) for exact App Store Connect & Google Play slot sizes.

---

## Workflow

1. **Capture clean Retina raw screenshots (`9:41` status bar hygiene).**
   - Before capturing live builds, sanitize the status bar so screenshots never ship with random clocks, low red battery, or carrier clutter:
     - **iOS Simulator**:
       ```bash
       xcrun simctl status_bar booted override --time "9:41" --batteryState charged --batteryLevel 100 --wifiBars 3 --cellularBars 4 --operatorName ""
       ```
     - **Android Emulator / Device**:
       ```bash
       adb shell settings put global sysui_demo_allowed 1
       adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0941
       adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
       adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4 -e mobile show -e datatype none
       adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false
       ```
   - Match target canvas resolution cleanly (`screenshot_scale <= 1.05`).
2. **Pick the matching genre preset, locale (`lang`), and script-safe fonts.**
   - Always set `"lang"` (`"tr"`, `"de"`, `"ar"`, `"ja"`, `"ko"`, `"zh-Hans"`, etc.) — this fixes Turkish uppercase `i → İ`, auto-enables `dir="rtl"` for Arabic/Hebrew, and disables faux-italic slanting on CJK/Arabic.
   - Check [references/visual-directions.md](./references/visual-directions.md#5-multi-script--localization-font-matrix) before picking fonts; never request unsupported weights (e.g., `Plus Jakarta Sans` caps at `800`). Use `font_files` for deterministic offline WOFF2/TTF rendering.
3. **Compose depth: `popouts`, `device_dim`, `badges`, `annotations`, `devices`.**
   - Magnify 1–2 self-contained real UI strips with `popouts` + `"device_dim": 0.14–0.24` so popped UI jumps into crisp foreground.
   - Surface social proof or risk-reversal inside Slides 1–3 via `badges` (`laurel`, `rating`, `pill`, `stat`).
   - Only use cross-slide panoramas (`device_x: 1.0 → 0.0`, inverted `0.0 → 1.0` for RTL) when both slides stay on the **same side of a Search Fold** (never Slide 3→4 on iPhone or Slide 2→3 on iPad) and set `"cutout": false` on the split pair.
4. **Render & inspect the Store QA Simulator Sheet.**
   ```bash
   node <skill-dir>/scripts/render.mjs ./set-ios-en.json --strip ./scenes/qa-strip-en.png --concurrency 3
   ```
   - Inspect `warnings[]` in JSON stdout (zero warnings target) AND visually open `scenes/qa-strip-en.png` to verify both **Light `#FFFFFF` & OLED Dark `#000000` Search Triptychs** plus the **Full Gallery & Search Fold** sequence.

---

## Rendering & Config Quick Reference

```bash
node <skill-dir>/scripts/render.mjs set.json [--strip scenes/qa.png] [--strip-mode qa|simple] [--concurrency 3]
```

### Top-Level Keys
- `size`: `"1179x2556"` (default iPhone 6.1"/6.3"), `"1320x2868"` / `"1290x2796"` (iPhone 6.9"), `"2048x2732"` (iPad 13"), `"2556x1179"` (iPhone Landscape), `"1080x1920"` (Google Play Phone), `"1024x500"` (Play Feature Graphic). See [references/store-sizes.md](./references/store-sizes.md).
- `out_dir`, `strip_out`, `keep_html`, `theme`, `images`.

### Key Theme & Per-Image Properties
- **Locale & Layout**:
  - `lang` (`"en"`, `"tr"`, `"ar"`, `"ja"`, ...), `dir` (auto `"rtl"` for `ar`/`he`/`fa`/`ur`).
  - `layout`: `"auto"` (portrait → `"top"`, landscape → `"split-left"`), `"top"`, `"bottom"`, `"split-left"`, `"split-right"`, `"full-bleed"` (edge-to-edge gameplay with `scrim_top` / `scrim_bottom` / `full_bleed_position`). `split_header_w` (e.g. `"44%"`).
- **Surface & Lighting (`oklab` interpolated)**:
  - `surface_style`: `"studio"` (default), `"editorial"` (or `flat_surface: true`), `"mesh"` (`mesh_colors: [c1, c2, c3]`), `"obsidian"` (overhead spot + `rim_color` / `rim_opacity`), `"minimal"`.
  - `bg`, `bg2`, `accent`, `accent2`, `text`, `shadow_tint` (auto chromatically tinted from `bg`), `grain_opacity` (`0.02`–`0.04`).
- **Typography & Copy Markup**:
  - Inline markup in `headline`: `*italic/accent*`, `**giant tabular stat**`, `~muted secondary phrase~`, `` `inline pill` `` (`\*` for literal `*`).
  - `header_align`: `"left"` / `"start"` / `"center"` / `"end"`. `headline_wrap`: `"balance"` (default) or `"nowrap"`. `headline_stroke` (e.g. `"6px rgba(10,12,22,0.88)"` for games).
  - `eyebrow_style`: `"kicker"` (Apple clean), `"accent-dot"`, or `"pill"`.
  - `backdrop_word`: giant bleed word behind phone — use `backdrop_anchor: "device-top"`, `backdrop_overlap: 0.24`, `backdrop_max_h: 0.23` so short/long localized words (`"instant"`, `"offline"`, `"pure"`) always tuck consistently behind the top rim. Avoid `"free"` / `"ücretsiz"` / prices on iOS slides (Apple Guideline 2.3.7 — automatically flagged by `render.mjs`).
  - `font_links` (Google Fonts CSS URLs) and `font_files` (`[{ "family": "...", "src": "fonts/App.woff2", "weight": 700 }]`).
- **Hardware & Multi-Device**:
  - `platform`: `"ios"`, `"android"`, `"ipad"`. `frame`: `"black"`, `"titanium"`, `"desert-titanium"`, `"silver"`, `"midnight"`, `"frameless"`. `frame_style`: `"ultra"` (sharp Galaxy S Ultra). `cutout`: `true` / `false`.
  - `device_max_w`, `device_x`, `device_top`, `device_bleed`, `device_tilt`, `device_rotate_y` (`-14`..`14` subtle 3D), `device_rotate_x`, `device_dim` (`0`..`0.4`).
  - Multi-device: `"devices": [{ "screenshot": "...", "frame": "silver", "max_w": 0.62, "x": 0.34, "top": 0.31, "tilt": -5.5, "z": 10 }, ...]`.
- **Pop-Outs, Badges, Stickers & Annotations**:
  - `popouts`: `[{ "crop": [rx, ry, rw, rh], "x": 0.5, "y": 0.66, "w": 0.84, "tilt": -2, "style": "auto|editorial|glass|minimal|loupe", "z": 20 }]`.
  - `badges`: `[{ "type": "rating|laurel|pill|stat", "score": "4.9", "count": "12K+", "x": 0.32, "y": 0.23 }]`.
  - `annotations`: `[{ "from": [0.22, 0.28], "to": [0.46, 0.45], "curve": 0.22, "color": "#FACC15" }]`.
  - `stickers`: `[{ "src": "raw/stickers/mascot.png", "x": 0.14, "y": 0.85, "w": 0.26, "tilt": 8, "layer": "behind|front", "z": 18 }]`.

---

## Recommended `store-assets/` Project Folder Format

When organizing store assets inside `<project>/store-assets/`:
- `raw/<lang>/` & `raw-ipad/<lang>/`: untouched source app screenshots (`raw/stickers/` for helper stickers so scanners ignore them).
- `scenes/`: HTML scenes and `qa-strip-*.png` Store Simulator previews.
- `set-ios-<lang>.json` → `output/ios-<lang>/01-hero.png` ... (`1179×2556` or `1320×2868`).
- `set-android-<lang>.json` → `output/android-<lang>/01-hero.png` ... (`1080×1920`).
- `set-ipad-<lang>.json` → `output/ipad-<lang>/01-hero.png` ... (`2048×2732`).
- `feature-graphics/feature-graphic-<lang>.png` (`1024×500`).
- `ios-creative/header/header-<lang>.png` (`3840×1646`) & `ios-creative/search-result/search-<lang>.png` (`3840×2560`).
- **Filename rule**: Prefix slides with two digits (`01-hero.png`, `02-feature.png`, ...) and avoid standalone 2-letter language slugs (`-de`, `-tr`, `-ar`) inside slide filenames.

## Pre-Delivery QA Checklist

- `warnings` array from `render.mjs` is **empty** (opaque 24-bit sRGB RGB PNG, exact store slot, zero collisions, zero missing webfonts, WCAG contrast pass, zero Apple Guideline 2.3.7 pricing/`"free"` copy flags, no pop-out upscaling, valid panorama seams/folds).
- Both **Light (`#FFFFFF`)** and **OLED Dark (`#000000`)** Search Triptych panes in `qa-strip-*.png` read instantly at realistic search width with clean card edges.
- Every UI crop in `popouts` frames complete components without mid-letter slicing or overlapping headlines.
- Localized sets pass `"lang"`, preserve native casing (Turkish `İ`), use script-safe fonts, and invert panoramas for RTL (`ar`/`he`).
