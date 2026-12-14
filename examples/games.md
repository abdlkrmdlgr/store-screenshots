# Mobile Games Examples (Landscape & Portrait)

Use the **Full-Bleed Arcade / World-First Game** preset ([assets/presets/arcade-game-landscape.json](../assets/presets/arcade-game-landscape.json)) and Feature Graphic preset ([assets/presets/feature-graphic.json](../assets/presets/feature-graphic.json)) for mobile games.

## Visual Direction
- **World-First, Not Sterile Bezels**: Let live gameplay breathe edge-to-edge with `layout: "full-bleed"` + `scrim_top`/`scrim_bottom` vignette overlays, or showcase framed boss/action moments with `layout: "split-left"` + `frame: "frameless"`.
- **Action Typography**: Bold condensed/geometric display (`Outfit 800`, `Fredoka 700`) with crisp `headline_stroke` + drop shadow so titles read instantly over colorful 3D/2D worlds at 115pt thumbnail width.
- **Zero-Clutter Badges**: Place `No Ads · Offline Play`, `4.9 ★` laurels, or `Game Center` pills cleanly in safe corners without covering core gameplay HUD or characters.
- **Landscape vs Portrait**:
  - Landscape games: render `2556×1179` (iPhone 6.1"/6.3"), `2868×1320` (iPhone 6.9"), `2732×2048` (iPad 13"), and `1920×1080` (Google Play).
  - Portrait arcade/puzzle games: use `layout: "full-bleed"` or zoomed `frame: "frameless"` (`device_max_w: 0.84`) with bold top action hook + sticker character breakouts.

## High-Converting Copy Patterns
- `"DRIFT EVERY *RIVER*!"`
- `"CHAIN \`5X\` COMBOS\nIN REAL TIME"`
- `"12 HANDCRAFTED *WORLDS*"`
- `"ZERO ADS.\n*PURE ARCADE.*"`
