# Store Sizes & App Store / Google Play Compliance

Use this reference when exporting App Store and Google Play marketing assets.

## Mandatory Format Rules (Apple & Google)

1. **Opaque 24-bit RGB PNG (No Alpha)**: Both App Store Connect and Google Play reject screenshots with an alpha channel (`colorType 4` or `6`).
2. **Embedded `sRGB` Color Profile & 72 DPI**: App Store Connect requires `sRGB` (`IEC 61966-2.1`) or `Display P3` color space metadata. `scripts/render.mjs` automatically injects `sRGB` and `pHYs` chunks and validates opacity & slot dimensions.

## Apple App Store Connect Display Slots

Match the exact dropzone slot shown in App Store Connect (swap width/height for landscape):

### iPhone 6.9" Displays (Primary High-Res Canonical Slot — Auto-Scales Down)
- **Portrait**: `1320 × 2868 px`, `1290 × 2796 px`, or `1260 × 2736 px`
- **Landscape**: `2868 × 1320 px`, `2796 × 1290 px`, or `2736 × 1260 px`

### iPhone 6.1" or 6.3" Displays (Recommended Default)
- **Portrait**: `1179 × 2556 px` (default) or `1206 × 2622 px`
- **Landscape**: `2556 × 1179 px` or `2622 × 1206 px`
- **Important**: Do **not** upload `1290 × 2796 px` into the 6.1"/6.3" dropzone — App Store Connect rejects it (it belongs to the **6.9"** slot above).

### iPhone 6.5" Displays (Legacy Large Fallback)
- **Portrait**: `1284 × 2778 px` or `1242 × 2688 px`
- **Landscape**: `2778 × 1284 px` or `2688 × 1242 px`

### iPad 12.9" or 13" Displays (Required if `supportsTablet: true`)
- **Portrait**: `2048 × 2732 px` (default) or `2064 × 2752 px`
- **Landscape**: `2732 × 2048 px` or `2752 × 2064 px`
- **Search Fold Note**: iPad App Store Search displays **2 portrait cards** side-by-side (vs. 3 on iPhone). Never split a panoramic phone across Slide 2→3 on iPad!

### iOS Creative / Promotional Slots
- **In-App Event / Header**: `3840 × 1646 px` (use `layout: "split-left"` or `"full-bleed"`).
- **Search Result Feature**: `3840 × 2560 px`.

## Google Play Store

- **Phone Portrait**: `1080 × 1920 px` or `1440 × 2560 px` (long side must NOT exceed `2×` short side — `9:19.5` iPhone ratios are rejected by Play Console).
- **Phone Landscape**: `1920 × 1080 px` or `2560 × 1440 px` (use `layout: "full-bleed"` or `"split-left"`).
- **Feature Graphic**: `1024 × 500 px` (24-bit PNG/JPEG, no alpha; use `assets/presets/feature-graphic.json`).
- **7" / 10" Tablet**: `1200 × 1920 px`, `1600 × 2560 px`, or `2048 × 2732 px` (portrait/landscape).
