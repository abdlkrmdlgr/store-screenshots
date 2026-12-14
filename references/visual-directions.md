# Visual Directions & High-Conversion ASO Playbook (v2)

Use this playbook to choose a **genre-authentic visual system** instead of forcing every product into one template.

---

## 1. Non-Negotiable UI Truth

- Never pass app screenshots through an image-generation model to redraw UI — every `#device`, `full-bleed`, and `popouts` crop renders the untouched raw `<img>` with pixel-exact aspect ratio.
- Decorative mascots, key art, or 3D icons generated via image models belong strictly in `stickers` or `background_image` outside the UI.

---

## 2. Five Genre-Native Art Direction Systems

Pick the archetype that matches the product's emotional promise — never ship the same coral-cream-serif look on every app:

| Archetype | Best For | Preset | Surface & Lighting | Typography Voice | Device & Depth Grammar |
|---|---|---|---|---|---|
| **1. Editorial Color-Block** | Consumer, AI Creative, Social, Language, Lifestyle | [set.high-conversion.example.json](../assets/set.high-conversion.example.json) | Alternating Brand Primary ↔ Warm Cream ↔ Obsidian Dark (`surface_style: "editorial"` + Slide 4 `"obsidian"`) | Bold Sans + Italic Serif (`*em*`), giant numeric stat (`**30s**`), anchored `backdrop_word` | Tilted zoomed phones (`0.80`), bottom bleed, `device_dim` + editorial/glass pop-outs, rating pill |
| **2. Obsidian Studio Pro** | Finance, Investing, Dev/AI Tools, Pro Utilities | [presets/obsidian-pro.json](../assets/presets/obsidian-pro.json) | Deep charcoal/obsidian (`surface_style: "obsidian"`) + colored `rim_color` backlight | Single-family geometric sans (`Inter`) + `~muted~` phrase contrast, `eyebrow_style: "kicker"`, zero serif italics | Titanium frame, subtle 3D `device_rotate_y: -10`, `style: "glass"` hairline pop-outs, tabular numbers |
| **3. Apple-Native Minimal** | Productivity, Calendar, Notes, Weather, Native Utilities | [presets/apple-minimal.json](../assets/presets/apple-minimal.json) | Soft alabaster/tinted studio (`surface_style: "minimal"`) with gentle top softbox | Crisp sans + `~muted~` or brand-accent keyword, clean kicker eyebrow, generous negative space | Silver/Black frames, multi-device pairs (`devices: [...]`), minimal shadows, Apple laurels |
| **4. Full-Bleed Arcade / Game** | Mobile Games (Action, Cozy, Puzzle, Racing, Strategy) | [presets/arcade-game-landscape.json](../assets/presets/arcade-game-landscape.json) | Edge-to-edge live gameplay (`layout: "full-bleed"`) + `scrim_top`/`scrim_bottom` vignettes, or `split-left` with `frame: "frameless"` | High-impact uppercase display (`Outfit 800`) + `headline_stroke` outline + `` `pill` `` badges | Frameless gameplay, landscape `2556×1179` / `1920×1080` native support, action laurels & trust pills |
| **5. Atmospheric Organic Calm** | Wellness, Sleep, Mindfulness, Habit, Kids & Family | [presets/wellness-organic.json](../assets/presets/wellness-organic.json) | Smooth `oklab` tonal mesh progression (`surface_style: "mesh"`, `mesh_colors`) morning → calm → night | Warm rounded sans (`Fredoka`/`Nunito`) + soft serif (`Fraunces`), gentle contrast & breathing room | Desert-titanium/midnight frames, warm chromatically tinted shadows, restrained `1.5°` pop-outs |

---

## 3. Real-World App Store & Play Conversion Rules

### The First-3-Slides Search Triptych Rule (~80% of Conversion)
In real iPhone App Store Search Results, users see **only Slides 1–3** side-by-side at **~115pt width** with a **~7% gap** and **~10% corner radius** on pure `#FFFFFF` (Light Mode) or `#000000` (OLED Dark Mode).
1. **Complete the value story in Slides 1–3**:
   - **Slide 1 (Hook + Proof)**: Outcome headline (2–5 words) + visual hero + subtle social proof (`rating` pill or `laurel` badge).
   - **Slide 2 (Core Magic)**: Strongest differentiator screen + crisp magnified UI pop-out.
   - **Slide 3 (Objection / Breadth)**: Speed, variety, or friction removal (`Zero Ads`, `Offline Play`, `1-Tap Setup`) — don't bury your strongest differentiator on Slide 6 alone, and avoid `"Free"` / pricing copy on iOS screenshots (Apple Review Guideline 2.3.7).
2. **Search-Thumbnail Legibility Floor**:
   - Keep Slide 1–3 headlines large (`>= 0.064 * UNIT`, minimum `0.052 * UNIT`).
   - Avoid tiny `sub` paragraphs on Slides 1–3 (at 115pt card width, `0.036 * W` renders at ~4pt blur). Save subtitles for wide landscape/split slides.
3. **Always audit in BOTH Light `#FFFFFF` and OLED Dark `#000000`**:
   - `--strip` now renders a realistic Search Triptych on both Light and Dark store chrome so cream-on-white edge fade and dark-on-black melting are caught immediately.

---

## 4. Panorama Rules — When to Use vs. Avoid

Connected panoramas (`device_x: 1.0` → `0.0`) pull thumbs sideways, **but misuse hurts conversion**:

- **Use Panorama ONLY when**:
  - Both slides sit **on the same side of a Search Fold** (e.g., Slide 2→3 on iPhone portrait; **NEVER Slide 3→4 on iPhone**, **NEVER Slide 2→3 on iPad** where Search shows 2 cards!).
  - The shared screen is visually rich (not centered text sliced mid-letter).
  - You set `"cutout": false` on the split pair so Dynamic Island is not severed across the 7% store gap — OR use an **asymmetric bridged composition** (a pop-out or ribbon bridging the seam while keeping the device intact on one card).
  - For **RTL locales (`ar`, `he`)**, invert the seam (`device_x: 0.0` on Slide N → `1.0` on Slide N+1).
- **Avoid Panorama on**: iPad 2-card folds, landscape sets, finance/data tables, or single-purpose utility screens where repeating one raw screenshot across 2 of 3 Search slots wastes high-value real estate.

---

## 5. Multi-Script & Localization Font Matrix

Never request nonexistent weights (e.g., `Plus Jakarta Sans` caps at `800`, `Fredoka` caps at `700`) and **never apply italic faux-slanting to CJK or Arabic** (automatically guarded by `script-cjk` / `script-rtl` in `template.html`).

| Locale / Script | Recommended Display Sans | Recommended Editorial Accent | Notes |
|---|---|---|---|
| **English / Western EU / Turkish (`tr`)** | `Plus Jakarta Sans` (600–800), `Inter` (500–800), `Outfit` (600–900), `Fredoka` (500–700) | `Instrument Serif` (400i), `Fraunces` (600i), `Playfair Display` (600i) | Always pass `"lang": "tr"` for Turkish so uppercase `i → İ` works. Use `headline_line_height >= 1.08` so `İ, Ğ, Ş, Ü, Ö` never clip. |
| **Cyrillic (`ru`, `uk`, `bg`)** | `Inter`, `Manrope`, `Rubik`, `Montserrat` | `Playfair Display` (600i), `Cormorant Garamond` (600i) | Do NOT use `Instrument Serif`, `Outfit`, or `Fredoka` (missing Cyrillic). |
| **Arabic (`ar`) / Hebrew (`he`)** | `IBM Plex Sans Arabic`, `Cairo`, `Tajawal` / `Heebo` | Same family in accent color (`em_style: "normal"`) | Set `"lang": "ar"` (`dir: "rtl"` auto-applied). Keep `headline_tracking: "0em"`. Invert panoramas (`0.0 → 1.0`). |
| **Japanese (`ja`)** | `Noto Sans JP` (700–900), `M PLUS Rounded 1c` | `Shippori Mincho` (700) — **no italic** | Pass `"lang": "ja"`. Use `backdrop_max_h: 0.22` so 2-kanji words (`瞬間`) don't explode. |
| **Korean (`ko`)** | `Noto Sans KR` (700–900), `Pretendard` (via `font_files`) | `Noto Serif KR` (700) — **no italic** | Pass `"lang": "ko"`. |
| **Chinese (`zh-Hans` / `zh-Hant`)** | `Noto Sans SC` / `Noto Sans TC` (700–900) | `Noto Serif SC` / `TC` (700) — **no italic** | Always specify `zh-Hans` vs `zh-Hant` in `lang` for accurate Han glyph forms. |

---

## 6. Pop-Out & Depth Craft Rules

- **Surface-Aware Borders**: Leave `style: "auto"` (or set explicitly: `"editorial"` on light, `"glass"` on dark, `"minimal"` for Apple-clean, `"loupe"` for circular detail zoom). Never put thick white `#ffffff` frames on dark mode slides.
- **Depth Separation (`device_dim`)**: Pair pop-outs with `"device_dim": 0.14`–`0.24` so the underlying phone dims slightly and the magnified real UI snaps unmistakably into 3D foreground.
- **Crop Hygiene**: Frame complete buttons/cards cleanly, keep `w` around `0.78–0.86`, and check `render.mjs` warnings to keep pop-out upscale `<= 1.45×`.
- **Contrast Floor**: Keep primary headlines `>= 4.5:1` and `*em*` accents `>= 3.0:1` (e.g., `#C43E06` on `#F6F0E6` hits `4.7:1`, far crisper in Search than raw `#EE5A1A` at `3.03:1`).
