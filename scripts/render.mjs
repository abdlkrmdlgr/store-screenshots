#!/usr/bin/env node
/**
 * App Store & Google Play Screenshot Studio Renderer (v2 CDP Engine)
 *
 * Launches a single persistent headless Chromium process over Chrome DevTools
 * Protocol (CDP) via Node's native WebSocket (zero npm dependencies), shares
 * browser/font caches across all slides and the Store QA Simulator sheet, and
 * embeds App Store Connect-compliant sRGB + 72 DPI metadata into 24-bit PNGs.
 *
 * Requirements: Node 22+ (native WebSocket) and a Chromium-based browser.
 * Override binary discovery via CHROME_PATH.
 *
 * Usage:
 *   node render.mjs <config.json> [--strip <out.png>] [--strip-mode qa|simple] [--concurrency 4]
 */

import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, extname, isAbsolute, join, resolve, basename } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const MAC_LINUX_WIN_PATHS = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const PATH_EXECUTABLES = [
  'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  'brave-browser', 'microsoft-edge',
];

const RTL_CODES = new Set(['ar', 'he', 'iw', 'fa', 'ur', 'ps', 'yi']);
const CJK_CODES = new Set(['ja', 'ko', 'zh', 'zh-hans', 'zh-hant', 'zh-cn', 'zh-tw', 'zh-hk']);

const STORE_CANVAS_SLOTS = new Set([
  '1179x2556', '2556x1179', '1206x2622', '2622x1206',
  '1320x2868', '2868x1320', '1290x2796', '2796x1290', '1260x2736', '2736x1260',
  '1284x2778', '2778x1284', '1242x2688', '2688x1242',
  '2048x2732', '2732x2048', '2064x2752', '2752x2064',
  '3840x1646', '3840x2560',
  '1080x1920', '1920x1080', '1440x2560', '2560x1440',
  '1200x1920', '1920x1200', '1600x2560', '2560x1600',
  '1024x500',
]);

const DEFAULT_THEME = {
  lang: 'en',
  dir: null,
  layout: 'auto',
  split_header_w: '44%',

  bg: '#15151c',
  bg2: null,
  accent: '#6d5efc',
  accent2: null,
  text: null,
  line: null,
  flat_surface: false,
  surface_style: null,
  mesh_colors: null,
  shadow_tint: null,
  rim_light: null,
  rim_color: null,
  rim_opacity: 0.42,
  grain_opacity: 0.035,

  header_align: 'center',
  header_top: 5.2,
  header_bottom: 5.2,
  header_pad_x: 0.078,
  eyebrow_style: 'pill',
  eyebrow_color: null,
  headline_font: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  headline_weight: 700,
  headline_scale: 0.084,
  headline_line_height: 1.08,
  headline_tracking: '-0.022em',
  headline_shadow: null,
  headline_stroke: '0px transparent',
  headline_wrap: 'balance',
  headline_lines: 2,
  headline_max_lines: 3,
  sub_scale: 0.038,
  sub_lines: 0,

  em_font: null,
  em_weight: null,
  em_style: 'normal',
  em_color: null,
  em_scale: 1,
  em_line_height: 1.05,
  em_tracking: '-0.01em',
  em_display: 'inline',

  hero_font: null,
  hero_weight: 800,
  hero_color: null,
  hero_scale: 0.25,

  muted_color: null,
  muted_opacity: 0.56,
  muted_weight: 600,
  pill_bg: null,
  pill_color: null,

  backdrop_word: '',
  backdrop_font: null,
  backdrop_weight: 400,
  backdrop_style: 'italic',
  backdrop_color: '#ffffff',
  backdrop_opacity: 1,
  backdrop_y: 0.21,
  backdrop_x: 0.5,
  backdrop_target_w: 0.98,
  backdrop_max_h: 0.24,
  backdrop_anchor: 'top',
  backdrop_overlap: 0.24,

  platform: 'ios',
  allow_pricing_copy: false,
  cutout: true,
  frame: 'black',
  frame_style: null,
  frameless: false,
  device_max_w: null,
  device_x: null,
  device_top: null,
  device_bleed: false,
  device_tilt: 0,
  device_rotate_x: 0,
  device_rotate_y: 0,
  device_dim: 0,

  full_bleed_position: 'center center',
  scrim_top: 0.58,
  scrim_bottom: 0.36,
  font_links: [],
  font_files: [],
  scrim: 0.35,
  background_image: null,
  background_position: 'center',
  scene: null,
  foreground: null,
  pattern: 'none',
  scene_vars: null,
};

const VALID_THEME_KEYS = new Set(Object.keys(DEFAULT_THEME));
const VALID_SLIDE_KEYS = new Set([
  ...VALID_THEME_KEYS,
  'screenshot', 'out', 'headline', 'eyebrow', 'sub',
  'devices', 'popouts', 'stickers', 'badges', 'annotations',
]);

const CSS_KEYWORDS = {
  white: [255, 255, 255], black: [0, 0, 0], ivory: [255, 255, 240],
  beige: [245, 245, 220], cream: [255, 253, 240], navy: [0, 0, 128],
  slate: [112, 128, 144], gray: [128, 128, 128], grey: [128, 128, 128],
  red: [255, 0, 0], orange: [255, 165, 0], gold: [255, 215, 0],
  green: [0, 128, 0], blue: [0, 0, 255], purple: [128, 0, 128],
};

function abort(msg) {
  process.stderr.write(`Error: ${msg}\n`);
  process.exit(1);
}

function expandPath(raw, baseDir) {
  const expanded = raw.startsWith('~') ? join(homedir(), raw.slice(1)) : raw;
  return isAbsolute(expanded) ? expanded : join(baseDir, expanded);
}

function locateChromium() {
  if (process.env.CHROME_PATH) {
    if (!existsSync(process.env.CHROME_PATH)) abort(`CHROME_PATH does not exist: ${process.env.CHROME_PATH}`);
    return process.env.CHROME_PATH;
  }
  for (const bin of MAC_LINUX_WIN_PATHS) {
    if (existsSync(bin)) return bin;
  }
  for (const folder of (process.env.PATH || '').split(delimiter)) {
    for (const exe of PATH_EXECUTABLES) {
      const full = join(folder, exe);
      if (existsSync(full)) return full;
    }
  }
  abort('Chromium browser binary not found. Install Chrome/Chromium or export CHROME_PATH.');
}

const htmlEscape = val =>
  String(val ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const jsonForScript = obj => JSON.stringify(obj).replaceAll('</', '<\\/');

// --- WCAG 2.1 Color Parsing & Luminance Math ---
function parseCssColor(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  if (CSS_KEYWORDS[s]) return [...CSS_KEYWORDS[s], 1];

  const m3 = /^#([0-9a-f]{3})$/i.exec(s);
  if (m3) return [0, 1, 2].map(i => parseInt(m3[1][i] + m3[1][i], 16)).concat(1);

  const m6 = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s);
  if (m6) {
    const a = m6[2] ? parseInt(m6[2], 16) / 255 : 1;
    return [parseInt(m6[1].slice(0, 2), 16), parseInt(m6[1].slice(2, 4), 16), parseInt(m6[1].slice(4, 6), 16), a];
  }

  const mRgb = /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (mRgb) {
    const rawA = mRgb[4];
    const a = rawA === undefined ? 1 : rawA.endsWith('%') ? parseFloat(rawA) / 100 : parseFloat(rawA);
    return [Number(mRgb[1]), Number(mRgb[2]), Number(mRgb[3]), Math.max(0, Math.min(1, a))];
  }

  const mHsl = /^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (mHsl) {
    const h = ((Number(mHsl[1]) % 360) + 360) % 360;
    const sat = Number(mHsl[2]) / 100;
    const lig = Number(mHsl[3]) / 100;
    const c = (1 - Math.abs(2 * lig - 1)) * sat;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = lig - c / 2;
    const [r, g, b] =
      h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] :
      h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    const rawA = mHsl[4];
    const a = rawA === undefined ? 1 : rawA.endsWith('%') ? parseFloat(rawA) / 100 : parseFloat(rawA);
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255), a];
  }
  return null;
}

function wcagLuminance(rgb) {
  const ch = v => {
    const n = Math.max(0, Math.min(255, v)) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2]);
}

function wcagContrast(fgStr, bgStr, alphaMult = 1) {
  const bg = parseCssColor(bgStr);
  const fg = parseCssColor(fgStr);
  if (!bg || !fg) return null;
  const a = (fg[3] ?? 1) * alphaMult;
  const flat = a >= 0.999 ? fg : [
    fg[0] * a + bg[0] * (1 - a),
    fg[1] * a + bg[1] * (1 - a),
    fg[2] * a + bg[2] * (1 - a),
  ];
  const l1 = wcagLuminance(flat);
  const l2 = wcagLuminance(bg);
  return +((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}

function prefersLightInk(bgStr) {
  const bg = parseCssColor(bgStr);
  if (!bg) return true;
  const lum = wcagLuminance(bg);
  const ratioWhite = (1.0 + 0.05) / (lum + 0.05);
  const ratioInk = (lum + 0.05) / (wcagLuminance([20, 18, 16]) + 0.05);
  return ratioWhite > ratioInk;
}

function chromaticShadow(bgStr, darkMode) {
  if (darkMode) return '#000000';
  const rgb = parseCssColor(bgStr);
  if (!rgb) return '#1c1410';
  return `rgb(${Math.round(rgb[0] * 0.18)}, ${Math.round(rgb[1] * 0.16)}, ${Math.round(rgb[2] * 0.18)})`;
}

// --- Editorial Inline Markup Parser ---
function formatTitleMarkup(rawText, blockEm = false) {
  const LITERAL_STAR = '\uE001';
  let out = htmlEscape(String(rawText || '').replaceAll('\\n', '\n')).replaceAll('\\*', LITERAL_STAR);
  out = out
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong class="metric-hero">$1</strong>')
    .replace(/\*([\s\S]+?)\*/g, '<em>$1</em>')
    .replace(/~([^~]+)~/g, '<span class="copy-muted">$1</span>')
    .replace(/`([^`]+)`/g, '<span class="copy-chip">$1</span>');
  out = out.replace(/\n+(<strong class="metric-hero">)/g, '$1').replace(/(<\/strong>)\n+/g, '$1');
  if (blockEm) out = out.replace(/\n+(<em>)/g, '$1').replace(/(<\/em>)\n+/g, '$1');
  return out.replaceAll('\n', '<br>').replaceAll(LITERAL_STAR, '*');
}

function listRequestedFonts(links, localFiles) {
  const fams = new Set();
  for (const href of (links || [])) {
    for (const m of String(href).matchAll(/[?&]family=([^&:]+)/g)) {
      fams.add(decodeURIComponent(m[1]).replaceAll('+', ' ').trim());
    }
  }
  for (const f of (localFiles || [])) {
    if (f?.family) fams.add(String(f.family).trim());
  }
  return [...fams];
}

function buildFontFaceRules(localFiles, baseDir) {
  if (!Array.isArray(localFiles) || !localFiles.length) return '';
  return localFiles.map(item => {
    const abs = expandPath(item.src, baseDir);
    if (!existsSync(abs)) abort(`Font file missing: ${abs}`);
    const ext = extname(abs).toLowerCase();
    const fmt = ext === '.woff2' ? 'woff2' : ext === '.woff' ? 'woff' : ext === '.otf' ? 'opentype' : 'truetype';
    return `@font-face { font-family: "${htmlEscape(item.family)}"; src: url("${pathToFileURL(abs).href}") format("${fmt}"); font-weight: ${item.weight || 400}; font-style: ${item.style || 'normal'}; font-display: block; }`;
  }).join('\n');
}

function prepareDevices(slide, cfg, baseDir, layout) {
  if (Array.isArray(slide.devices) && slide.devices.length) {
    return slide.devices.map((item, i) => {
      const abs = expandPath(item.screenshot || slide.screenshot, baseDir);
      if (!existsSync(abs)) abort(`devices[${i}].screenshot not found: ${abs}`);
      return {
        platform: item.platform ?? cfg.platform,
        frame: item.frame ?? cfg.frame,
        frame_style: item.frame_style ?? cfg.frame_style,
        frameless: item.frameless ?? cfg.frameless,
        cutout: item.cutout ?? cfg.cutout,
        max_w: item.max_w ?? item.device_max_w ?? cfg.device_max_w,
        x: item.x ?? item.device_x ?? null,
        top: item.top ?? item.device_top ?? null,
        bleed: item.bleed ?? item.device_bleed ?? cfg.device_bleed,
        tilt: item.tilt ?? item.device_tilt ?? 0,
        rotate_x: item.rotate_x ?? item.device_rotate_x ?? 0,
        rotate_y: item.rotate_y ?? item.device_rotate_y ?? 0,
        dim: item.dim ?? item.device_dim ?? 0,
        rim_light: item.rim_light ?? cfg.rim_light,
        rim_color: item.rim_color ?? null,
        rim_opacity: item.rim_opacity ?? null,
        z: item.z ?? (10 + i),
        src: pathToFileURL(abs).href,
      };
    });
  }
  if (layout === 'full-bleed') return [];
  if (!slide.screenshot) abort('Slide entry requires "screenshot" or "devices".');
  const abs = expandPath(slide.screenshot, baseDir);
  if (!existsSync(abs)) abort(`Screenshot not found: ${abs}`);
  return [{
    platform: cfg.platform,
    frame: cfg.frame,
    frame_style: cfg.frame_style,
    frameless: cfg.frameless,
    cutout: cfg.cutout,
    max_w: cfg.device_max_w,
    x: cfg.device_x,
    top: cfg.device_top,
    bleed: cfg.device_bleed,
    tilt: cfg.device_tilt,
    rotate_x: cfg.device_rotate_x,
    rotate_y: cfg.device_rotate_y,
    dim: cfg.device_dim,
    rim_light: cfg.rim_light,
    rim_color: null,
    rim_opacity: null,
    z: 10,
    src: pathToFileURL(abs).href,
  }];
}

function preparePopouts(list, fallbackShot, baseDir) {
  if (!Array.isArray(list) || !list.length) return [];
  return list.map(item => {
    const abs = item.screenshot ? expandPath(item.screenshot, baseDir) : fallbackShot;
    if (!abs || !existsSync(abs)) abort(`Pop-out screenshot not found: ${abs}`);
    return { ...item, src: pathToFileURL(abs).href };
  });
}

function prepareStickers(list, baseDir) {
  if (!Array.isArray(list) || !list.length) return [];
  return list.map(item => {
    if (!item.src) return item;
    const abs = expandPath(item.src, baseDir);
    if (!existsSync(abs)) abort(`Sticker asset not found: ${abs}`);
    return { ...item, src: pathToFileURL(abs).href };
  });
}

function escapeBadges(list) {
  if (!Array.isArray(list) || !list.length) return [];
  return list.map(b => ({
    ...b,
    title: b.title != null ? htmlEscape(b.title) : undefined,
    subtitle: b.subtitle != null ? htmlEscape(b.subtitle) : undefined,
    score: b.score != null ? htmlEscape(b.score) : undefined,
    count: b.count != null ? htmlEscape(b.count) : undefined,
    value: b.value != null ? htmlEscape(b.value) : undefined,
    label: b.label != null ? htmlEscape(b.label) : undefined,
    text: b.text != null ? htmlEscape(b.text) : undefined,
    icon: b.icon != null ? htmlEscape(b.icon) : undefined,
  }));
}

function composeMeshCss(palette, bg, accent, accent2) {
  const c = Array.isArray(palette) && palette.length >= 2 ? palette : [accent, accent2 || bg, bg];
  return [
    `radial-gradient(72% 48% at 18% 12%, color-mix(in oklab, ${c[0]} 62%, transparent), transparent 72%)`,
    `radial-gradient(66% 44% at 86% 24%, color-mix(in oklab, ${c[1]} 54%, transparent), transparent 70%)`,
    `radial-gradient(76% 52% at 50% 88%, color-mix(in oklab, ${c[2] || c[0]} 58%, transparent), transparent 76%)`,
  ].join(', ');
}

function checkUnknownProps(obj, allowSet, scope) {
  const notes = [];
  if (!obj || typeof obj !== 'object') return notes;
  for (const key of Object.keys(obj)) {
    if (!allowSet.has(key)) notes.push(`unknown ${scope} key "${key}" (ignored — check spelling)`);
  }
  return notes;
}

function compileSlideHtml(template, baseTheme, slide, baseDir, canvas) {
  const configWarnings = [
    ...checkUnknownProps(baseTheme, VALID_THEME_KEYS, 'theme'),
    ...checkUnknownProps(slide, VALID_SLIDE_KEYS, 'image'),
  ];

  const cfg = { ...DEFAULT_THEME, ...baseTheme };
  for (const key of Object.keys(DEFAULT_THEME)) {
    if (key in slide) cfg[key] = slide[key];
  }

  const [W, H] = canvas;
  const wideCanvas = W > H;
  const layout = cfg.layout === 'auto' ? (wideCanvas ? 'split-left' : 'top') : cfg.layout;
  const unit = wideCanvas ? Math.round(Math.min(W, H)) : Math.round(Math.min(W, H * 0.56));

  const lang = String(cfg.lang || 'en');
  const langRoot = lang.toLowerCase().split('-')[0];
  const dir = cfg.dir || (RTL_CODES.has(langRoot) ? 'rtl' : 'ltr');
  const writing = dir === 'rtl' ? 'rtl' : (CJK_CODES.has(lang.toLowerCase()) || CJK_CODES.has(langRoot) ? 'cjk' : 'latin');

  const dark = prefersLightInk(cfg.bg);
  const surface = cfg.surface_style || (cfg.flat_surface ? 'editorial' : 'studio');
  const editorial = cfg.flat_surface || surface === 'editorial';

  cfg.bg2 ??= editorial ? cfg.bg : `color-mix(in oklab, ${cfg.bg} 76%, ${dark ? '#000' : '#fff'})`;
  cfg.accent2 ??= cfg.accent;
  cfg.text ??= dark ? '#ffffff' : '#181512';
  cfg.line ??= dark ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.10)';
  cfg.shadow_tint ??= chromaticShadow(cfg.bg, dark);
  cfg.rim_color ??= cfg.accent;
  cfg.eyebrow_color ??= dark ? cfg.accent2 : cfg.accent;
  cfg.em_font ??= cfg.headline_font;
  cfg.em_weight ??= cfg.headline_weight;
  cfg.em_color ??= cfg.accent2;
  cfg.hero_font ??= cfg.headline_font;
  cfg.hero_color ??= cfg.accent2;
  cfg.muted_color ??= cfg.text;
  cfg.pill_bg ??= cfg.accent;
  cfg.pill_color ??= prefersLightInk(cfg.pill_bg) ? '#ffffff' : '#141210';
  cfg.backdrop_font ??= cfg.em_font || cfg.headline_font;
  cfg.headline_shadow ??= layout === 'full-bleed'
    ? '0 6px 28px rgba(0, 0, 0, 0.55), 0 2px 8px rgba(0, 0, 0, 0.45)'
    : editorial
      ? 'none'
      : `0 2px 36px color-mix(in oklab, ${cfg.bg2} 50%, transparent)`;

  const leadShotPath = slide.screenshot ? expandPath(slide.screenshot, baseDir) : null;
  if (layout === 'full-bleed' && (!leadShotPath || !existsSync(leadShotPath))) {
    abort(`Full-bleed screenshot missing: ${leadShotPath}`);
  }
  const devices = prepareDevices(slide, cfg, baseDir, layout);
  const fallbackShot = leadShotPath || (devices[0] ? fileURLToPath(devices[0].src) : null);
  const popouts = preparePopouts(slide.popouts, fallbackShot, baseDir);
  const stickers = prepareStickers(slide.stickers, baseDir);
  const badges = escapeBadges(slide.badges);
  const annotations = Array.isArray(slide.annotations) ? slide.annotations : [];

  let photoCss = 'none';
  if (cfg.background_image) {
    const abs = expandPath(cfg.background_image, baseDir);
    if (!existsSync(abs)) abort(`Background image missing: ${abs}`);
    photoCss = `url("${pathToFileURL(abs).href}")`;
  }

  const sceneVars = { ...(baseTheme.scene_vars || {}), ...(slide.scene_vars || {}) };
  let backSceneHtml = `<script>window.SCENE = ${jsonForScript(sceneVars)};</script>`;
  if (cfg.scene) {
    const abs = expandPath(cfg.scene, baseDir);
    if (!existsSync(abs)) abort(`Scene fragment missing: ${abs}`);
    backSceneHtml += `\n${readFileSync(abs, 'utf8')}`;
  }

  let frontSceneHtml = '';
  if (cfg.foreground) {
    const abs = expandPath(cfg.foreground, baseDir);
    if (!existsSync(abs)) abort(`Foreground fragment missing: ${abs}`);
    frontSceneHtml = readFileSync(abs, 'utf8');
  }

  const stageClasses = [
    cfg.background_image ? 'with-photo' : '',
    cfg.scene ? 'with-scene' : '',
    `just-${cfg.header_align}`,
    `view-${layout}`,
    `writing-${writing}`,
    `mode-${editorial ? 'editorial' : surface}`,
    dark ? 'tone-dark' : 'tone-light',
  ].filter(Boolean).join(' ');

  const payload = {
    width: W,
    height: H,
    unit,
    layout,
    dir,
    isDark: dark,
    headlineMaxLines: Number(cfg.headline_max_lines),
    headlineLineHeight: Number(cfg.headline_line_height),
    emScale: Number(cfg.em_scale),
    backdropY: Number(cfg.backdrop_y),
    backdropX: Number(cfg.backdrop_x),
    backdropTargetW: Number(cfg.backdrop_target_w),
    backdropMaxH: Number(cfg.backdrop_max_h),
    backdropAnchor: cfg.backdrop_anchor,
    backdropOverlap: Number(cfg.backdrop_overlap),
    devices,
    popouts,
    stickers,
    badges,
    annotations,
    requestedFonts: listRequestedFonts(cfg.font_links, cfg.font_files),
  };

  const tokens = {
    LOCALE_LANG: htmlEscape(lang),
    LOCALE_DIR: dir,
    STAGE_CLASSES: stageClasses,
    WEBFONT_TAGS: (cfg.font_links || []).map(u => `<link rel="stylesheet" href="${htmlEscape(u)}" />`).join('\n'),
    EMBEDDED_FONTS_CSS: buildFontFaceRules(cfg.font_files, baseDir),

    STAGE_W: W,
    STAGE_H: H,
    STAGE_UNIT: unit,
    SURFACE_1: cfg.bg,
    SURFACE_2: cfg.bg2,
    BRAND_1: cfg.accent,
    BRAND_2: cfg.accent2,
    INK: cfg.text,
    HAIRLINE: cfg.line,
    SHADOW_RGB: cfg.shadow_tint,
    RIM_TINT: cfg.rim_color,
    RIM_ALPHA: cfg.rim_opacity,
    MESH_BG_CSS: composeMeshCss(cfg.mesh_colors, cfg.bg, cfg.accent, cfg.accent2),
    GRAIN_ALPHA: cfg.grain_opacity,

    TITLE_SCALE: cfg.headline_scale,
    SUBTITLE_SCALE: cfg.sub_scale,
    COPY_TOP: cfg.header_top,
    COPY_BOTTOM: cfg.header_bottom,
    COPY_PAD_X: cfg.header_pad_x,
    SPLIT_COL_W: cfg.split_header_w,
    KICKER_VARIANT: cfg.eyebrow_style,
    KICKER_COLOR: cfg.eyebrow_color,
    KICKER_TEXT: htmlEscape(slide.eyebrow || ''),

    TITLE_FONT: cfg.headline_font,
    TITLE_WEIGHT: cfg.headline_weight,
    TITLE_LH: cfg.headline_line_height,
    TITLE_TRACKING: cfg.headline_tracking,
    TITLE_SHADOW: cfg.headline_shadow,
    TITLE_STROKE: cfg.headline_stroke,
    TITLE_WS: cfg.headline_wrap === 'nowrap' ? 'nowrap' : 'normal',
    TITLE_WRAP: cfg.headline_wrap === 'nowrap' ? 'normal' : 'balance',
    TITLE_MARKUP: formatTitleMarkup(slide.headline || '', cfg.em_display === 'block'),
    SUBTITLE_TEXT: htmlEscape(slide.sub || ''),

    ACCENT_EM_COLOR: cfg.em_color,
    ACCENT_EM_FONT: cfg.em_font,
    ACCENT_EM_WEIGHT: cfg.em_weight,
    ACCENT_EM_STYLE: cfg.em_style,
    ACCENT_EM_SCALE: cfg.em_scale,
    ACCENT_EM_LH: cfg.em_line_height,
    ACCENT_EM_TRACKING: cfg.em_tracking,
    ACCENT_EM_DISPLAY: cfg.em_display,

    METRIC_COLOR: cfg.hero_color,
    METRIC_FONT: cfg.hero_font,
    METRIC_WEIGHT: cfg.hero_weight,
    METRIC_SCALE: cfg.hero_scale,
    MUTED_INK: cfg.muted_color,
    MUTED_ALPHA: cfg.muted_opacity,
    MUTED_WEIGHT: cfg.muted_weight,
    CHIP_BG: cfg.pill_bg,
    CHIP_INK: cfg.pill_color,

    WATERMARK_TEXT: htmlEscape(cfg.backdrop_word || ''),
    WATERMARK_FONT: cfg.backdrop_font,
    WATERMARK_WEIGHT: cfg.backdrop_weight,
    WATERMARK_STYLE: cfg.backdrop_style,
    WATERMARK_COLOR: cfg.backdrop_color,
    WATERMARK_OPACITY: cfg.backdrop_opacity,

    PATTERN_NAME: cfg.pattern || 'none',
    PHOTO_URL_CSS: photoCss,
    PHOTO_POS: cfg.background_position,
    PHOTO_SCRIM: cfg.scrim,
    BLEED_SRC: layout === 'full-bleed' && leadShotPath ? pathToFileURL(leadShotPath).href : '',
    BLEED_POS: cfg.full_bleed_position,
    VIGNETTE_TOP: Number(cfg.scrim_top),
    VIGNETTE_BOTTOM: Number(cfg.scrim_bottom),
    CUSTOM_BACK_HTML: backSceneHtml,
    CUSTOM_FRONT_HTML: frontSceneHtml,
    STAGE_PAYLOAD_JSON: jsonForScript(payload),
  };

  const html = template.replace(/\{\{([A-Z0-9_]+)\}\}/g, (match, key) =>
    Object.prototype.hasOwnProperty.call(tokens, key) ? String(tokens[key]) : match
  );

  return { html, theme: cfg, layout, dir, unit, dark, configWarnings };
}

// --- Isolated Native-Viewport Headless Chromium Driver (Zero Dependencies) ---
// Uses native `--window-size=W,H --screenshot --dump-dom` per task to avoid
// Chrome 158+ CDP `Emulation.setDeviceMetricsOverride` tile-buffer corruption
// and `Page.captureScreenshot` deadlocks on large 2048x2732 canvases.
const waitMs = ms => new Promise(res => setTimeout(res, ms));

class ChromiumCdpHost {
  constructor(binaryPath, profileDir) {
    this.binaryPath = binaryPath;
    this.profileDir = profileDir;
    this.seq = 0;
  }

  async start() {
    mkdirSync(this.profileDir, { recursive: true });
  }

  async renderUrl({ url, width, height, timeoutMs = 90000 }) {
    const tag = `t${++this.seq}-${Math.random().toString(36).slice(2, 6)}`;
    const runDir = join(this.profileDir, tag);
    const subProfile = join(runDir, 'profile');
    const outPng = join(runDir, 'shot.png');
    const domPath = join(runDir, 'stdout.html');
    const errPath = join(runDir, 'stderr.txt');
    mkdirSync(subProfile, { recursive: true });

    const stdoutFd = openSync(domPath, 'w');
    const stderrFd = openSync(errPath, 'w');
    const proc = spawn(this.binaryPath, [
      '--headless=new',
      '--disable-gpu',
      '--force-color-profile=srgb',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--allow-file-access-from-files',
      '--enable-logging=stderr',
      `--user-data-dir=${subProfile}`,
      '--force-device-scale-factor=1',
      `--window-size=${width},${height}`,
      '--virtual-time-budget=12000',
      `--screenshot=${outPng}`,
      '--dump-dom',
      url,
    ], { stdio: ['ignore', stdoutFd, stderrFd] });

    let exited = false;
    let spawnErr = null;
    proc.on('exit', () => { exited = true; });
    proc.on('error', err => { spawnErr = err; exited = true; });

    const sizes = [];
    const deadline = Date.now() + timeoutMs;
    while (!exited && Date.now() < deadline) {
      await waitMs(220);
      sizes.push(existsSync(outPng) ? statSync(outPng).size : 0);
      const settled = sizes.length >= 3 && sizes.at(-1) > 0 && sizes.at(-1) === sizes.at(-2) && sizes.at(-1) === sizes.at(-3);
      if (settled && readFileSync(domPath, 'utf8').includes('</html>')) break;
    }

    if (!exited) {
      try { proc.kill('SIGTERM'); } catch {}
      for (let i = 0; i < 20 && !exited; i++) await waitMs(150);
      if (!exited) { try { proc.kill('SIGKILL'); } catch {} }
    }
    closeSync(stdoutFd);
    closeSync(stderrFd);

    if (spawnErr) throw new Error(`Could not start Chromium: ${spawnErr.message}`);
    if (!existsSync(outPng)) {
      const errTail = readFileSync(errPath, 'utf8').slice(-800);
      throw new Error(`Chromium produced no screenshot for ${url}\n${errTail}`);
    }

    const pngBuffer = readFileSync(outPng);
    const dom = readFileSync(domPath, 'utf8');
    const errLog = readFileSync(errPath, 'utf8');
    const runtimeErrors = [...errLog.matchAll(/CONSOLE[:(]\d+\)?\] "((?:Uncaught|Error)[^"]*)"/g)].map(m => m[1]);
    const metaMatch = /data-stage-meta="([^"]+)"/.exec(dom);
    const meta = metaMatch
      ? JSON.parse(metaMatch[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>'))
      : {};

    rmSync(runDir, { recursive: true, force: true });
    return { pngBuffer, meta, runtimeErrors };
  }

  async shutdown() {}
}

// --- PNG Metadata Injection (sRGB + 72 DPI pHYs) & Integrity Verification ---
const PNG_CRC_LUT = (() => {
  const lut = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i;
    for (let b = 0; b < 8; b++) v = (v & 1) ? (0xedb88320 ^ (v >>> 1)) : (v >>> 1);
    lut[i] = v >>> 0;
  }
  return lut;
})();

function pngChunk(tag, payload) {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(payload.length, 0);
  header.write(tag, 4, 4, 'ascii');
  const body = Buffer.concat([header.subarray(4), payload]);
  let crc = 0xffffffff;
  for (let i = 0; i < body.length; i++) crc = PNG_CRC_LUT[(crc ^ body[i]) & 0xff] ^ (crc >>> 8);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
  return Buffer.concat([header, payload, tail]);
}

function finalizeStorePng(rawBuf, expectedSize) {
  const warnings = [];
  if (rawBuf.length < 33 || rawBuf[0] !== 0x89 || rawBuf[1] !== 0x50) {
    return { buffer: rawBuf, warnings: ['output is not a valid PNG binary'] };
  }
  const actualW = rawBuf.readUInt32BE(16);
  const actualH = rawBuf.readUInt32BE(20);
  const colorType = rawBuf[25];
  if (actualW !== expectedSize[0] || actualH !== expectedSize[1]) {
    warnings.push(`PNG dimensions ${actualW}x${actualH} do not match expected ${expectedSize[0]}x${expectedSize[1]}`);
  }
  if (colorType === 4 || colorType === 6) {
    warnings.push('PNG contains an alpha channel (App Store Connect & Play require opaque 24-bit RGB)');
  }

  let cursor = 8;
  let afterIhdr = 33;
  let foundColor = false;
  let foundDpi = false;
  while (cursor + 8 <= rawBuf.length) {
    const chunkLen = rawBuf.readUInt32BE(cursor);
    const chunkTag = rawBuf.subarray(cursor + 4, cursor + 8).toString('ascii');
    const nextPos = cursor + 12 + chunkLen;
    if (chunkTag === 'IHDR') afterIhdr = nextPos;
    if (chunkTag === 'sRGB' || chunkTag === 'iCCP') foundColor = true;
    if (chunkTag === 'pHYs') foundDpi = true;
    if (chunkTag === 'IDAT' || chunkTag === 'IEND') break;
    cursor = nextPos;
  }

  const additions = [];
  if (!foundColor) additions.push(pngChunk('sRGB', Buffer.from([0])));
  if (!foundDpi) {
    const dpi = Buffer.alloc(9);
    dpi.writeUInt32BE(2835, 0);
    dpi.writeUInt32BE(2835, 4);
    dpi[8] = 1;
    additions.push(pngChunk('pHYs', dpi));
  }
  const buffer = additions.length
    ? Buffer.concat([rawBuf.subarray(0, afterIhdr), ...additions, rawBuf.subarray(afterIhdr)])
    : rawBuf;

  return { buffer, warnings };
}

// --- Automated Slide & Gallery QA Guardrails ---
const rectsCollide = (a, b, inset = 0) =>
  Boolean(a && b && a[0] < b[2] - inset && a[2] > b[0] + inset && a[1] < b[3] - inset && a[3] > b[1] + inset);

function auditSlide(meta, ctx, slide, index, canvas) {
  const [W, H] = canvas;
  const { theme, layout, unit } = ctx;
  const warnings = [...ctx.configWarnings];
  const slotKey = `${W}x${H}`;

  if (!STORE_CANVAS_SLOTS.has(slotKey)) {
    warnings.push(`canvas ${slotKey} is not a standard App Store / Google Play slot (see references/store-sizes.md)`);
  }
  if (theme.platform === 'android' && slotKey !== '1024x500' && Math.max(W, H) > 2 * Math.min(W, H)) {
    warnings.push('Google Play rejects aspect ratios taller than 2:1; use 1080x1920');
  }
  if ((meta.screenshot_scale || 0) > 1.05) {
    warnings.push(`screenshot upscaled (${meta.screenshot_scale}x); use a higher-res raw capture or lower device_max_w`);
  }
  if (Array.isArray(meta.fonts_missing) && meta.fonts_missing.length) {
    warnings.push(`requested webfont(s) did not load (fell back to system font): ${meta.fonts_missing.join(', ')}`);
  }

  if (meta.device_box && meta.header_box && slide.headline) {
    if (layout === 'top' && meta.device_box[1] < meta.header_box[3] - 4) {
      warnings.push(`header overlaps top of device by ${meta.header_box[3] - meta.device_box[1]}px; raise device_top or reduce headline_scale`);
    }
    if (layout === 'bottom' && meta.device_box[3] > meta.header_box[1] + 4) {
      warnings.push(`device overlaps bottom header by ${meta.device_box[3] - meta.header_box[1]}px; move device up or shrink device_max_w`);
    }
  }

  if (slide.headline && meta.headline_px) {
    if (meta.headline_shrink_ratio && meta.headline_shrink_ratio < 0.72) {
      warnings.push(`headline shrunk to ${Math.round(meta.headline_shrink_ratio * 100)}% of target (${meta.headline_px}px vs ${meta.headline_target_px}px); shorten copy`);
    }
    if (index < 3 && W <= H && meta.headline_px < Math.round(unit * 0.052)) {
      warnings.push(`Slide ${index + 1} headline (${meta.headline_px}px) is below 115pt App Store Search legibility floor (~${Math.round(unit * 0.052)}px)`);
    }
  }

  if (layout === 'top' && (meta.bleed_pct || 0) > 0.42) {
    warnings.push(`${Math.round(meta.bleed_pct * 100)}% of the screen is clipped off bottom edge; adjust device_top or device_max_w`);
  }

  for (const [i, pm] of (meta.popout_metrics || []).entries()) {
    const [cx, cy, cw, ch] = pm.crop;
    if (cx < 0 || cy < 0 || cw <= 0 || ch <= 0 || cx + cw > 1.001 || cy + ch > 1.001) {
      warnings.push(`popout[${i}] crop [${pm.crop.join(', ')}] exceeds [0..1] bounds`);
    }
    if (pm.scale > 1.45) {
      warnings.push(`popout[${i}] upscaled ${pm.scale}x (may soften UI); widen crop or capture higher-res source`);
    }
    if (meta.header_box && slide.headline && rectsCollide(pm.box, meta.header_box, 6)) {
      warnings.push(`popout[${i}] overlaps the headline area`);
    }
    if (pm.box[0] < -W * 0.12 || pm.box[2] > W * 1.12 || pm.box[1] < -H * 0.05 || pm.box[3] > H * 1.05) {
      warnings.push(`popout[${i}] clips significantly outside the canvas`);
    }
  }

  const dynamicBg = Boolean(theme.background_image) || layout === 'full-bleed';
  const cText = dynamicBg ? null : wcagContrast(theme.text, theme.bg);
  const cEm = dynamicBg || !String(slide.headline || '').includes('*') ? null : wcagContrast(theme.em_color, theme.bg);
  if (cText !== null && cText < 4.5) {
    warnings.push(`headline contrast ${cText}:1 (${theme.text} on ${theme.bg}) ${cText < 3.0 ? 'FAILS WCAG AA Large (3.0:1)' : 'is below WCAG AA (4.5:1)'}`);
  }
  if (cEm !== null && cEm < 3.0) {
    warnings.push(`accent *em* contrast ${cEm}:1 (${theme.em_color} on ${theme.bg}) is below 3.0:1`);
  }

  // Apple App Store Review Guideline 2.3.7: avoid "free" / pricing terms in iOS/iPad marketing overlays
  const isAppleSlot = theme.platform === 'ios' || theme.platform === 'ipad';
  if (isAppleSlot && !theme.allow_pricing_copy) {
    const copyParts = [
      slide.headline,
      slide.eyebrow,
      slide.sub,
      theme.backdrop_word,
      ...(slide.badges || []).flatMap(b => [b.title, b.subtitle, b.text, b.label]),
    ].filter(Boolean).join(' ');
    const cleaned = copyParts.replace(/\b(?:ad|ads|hands|stress|clutter|distraction|noise|worry)-free\b/gi, '').replaceAll('İ', 'i');
    const hits = [];
    const freeWord = cleaned.match(/(?<![\p{L}\p{N}_-])(?:free|ücretsiz|bedava|gratis|kostenlos|gratuit|gratuito|бесплатно)(?![\p{L}\p{N}_])|無料|무료|免费|免費|مجاني/iu);
    if (freeWord) hits.push(`"${freeWord[0]}"`);
    const priceTerm = cleaned.match(/(?:[$€£¥₺]\s?\d|\d+(?:[.,]\d+)?\s?(?:USD|EUR|GBP|TRY)\b)/i);
    if (priceTerm) hits.push(`"${priceTerm[0]}"`);
    if (hits.length) {
      warnings.push(`Apple Guideline 2.3.7 risk: marketing copy contains pricing/promo term ${hits.join(', ')} (App Review may reject "free" or prices in screenshots; swap for "Zero Ads", "Offline", "Instant", or set allow_pricing_copy: true)`);
    }
  }

  return { warnings, contrast: { text: cText, em: cEm } };
}

function auditGallerySeams(results, contexts, canvas) {
  const [W, H] = canvas;
  const tabletCanvas = Math.min(W, H) / Math.max(W, H) > 0.62;
  for (let i = 0; i < results.length - 1; i++) {
    const a = results[i], b = results[i + 1];
    const ca = contexts[i], cb = contexts[i + 1];
    const ltr = a.device_x === 1 && b.device_x === 0;
    const rtl = a.device_x === 0 && b.device_x === 1;
    if (!ltr && !rtl) continue;

    if (ca.dir === 'rtl' && ltr) {
      a.warnings.push(`RTL locale "${ca.theme.lang}" uses LTR panorama (1.0 -> 0.0); invert to 0.0 -> 1.0 for RTL stores`);
    }
    if (ca.dir === 'ltr' && rtl) {
      a.warnings.push(`LTR panorama has inverted device_x (0.0 -> 1.0); use 1.0 on slide ${i + 1} and 0.0 on slide ${i + 2}`);
    }
    if (ca.theme.bg !== cb.theme.bg) {
      b.warnings.push(`panorama seam mismatch: slide ${i + 1} bg (${ca.theme.bg}) !== slide ${i + 2} bg (${cb.theme.bg})`);
    }
    if (ca.theme.device_top !== cb.theme.device_top || ca.theme.device_max_w !== cb.theme.device_max_w) {
      b.warnings.push(`panorama geometry mismatch between slide ${i + 1} and ${i + 2}`);
    }
    if (a.device_tilt !== 0 || b.device_tilt !== 0) {
      b.warnings.push(`panorama pair (${i + 1}->${i + 2}) requires device_tilt: 0`);
    }
    if (ca.theme.cutout !== false && !a.is_tablet) {
      a.warnings.push('panorama split at 1.0/0.0 bisects Dynamic Island/punch-hole across the store gap; set cutout: false or offset asymmetrically');
    }
    if (!tabletCanvas && i === 2) {
      a.warnings.push('panorama spans iPhone App Store Search Fold (Slide 3 -> 4), leaving a severed phone in Search Results');
    }
    if (tabletCanvas && i === 1) {
      a.warnings.push('panorama spans iPad App Store Search Fold (Slide 2 -> 3), leaving a severed device in iPad Search Results');
    }
  }
}

// --- Real App Store & Google Play Light/Dark QA Simulator Sheet ---
async function renderQaSheet(cdp, workDir, results, canvas, outFile, { mode = 'qa', dir = 'ltr' } = {}) {
  const total = results.length;
  if (!total) return;
  const [sw, sh] = canvas;
  const ratio = sw / sh;
  const wide = sw > sh;
  const tablet = Math.min(sw, sh) / Math.max(sw, sh) > 0.62;
  const rtl = dir === 'rtl';

  let sheetHtml, sheetW, sheetH;

  if (mode === 'simple') {
    const gap = 14, pad = 28;
    const cardW = Math.min(360, Math.floor((2600 - pad * 2 - gap * (total - 1)) / total));
    const cardH = Math.round(cardW / ratio);
    sheetW = pad * 2 + total * cardW + (total - 1) * gap;
    sheetH = pad * 2 + cardH;
    const slidesMarkup = results.map(r => `<div class="tile"><img src="${pathToFileURL(r.out).href}" alt="" /></div>`).join('');
    sheetHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box;margin:0;padding:0}html,body{width:${sheetW}px;height:${sheetH}px;overflow:hidden;background:#0d0d0f}
      .row{width:${sheetW}px;height:${sheetH}px;padding:${pad}px;display:flex;flex-direction:${rtl ? 'row-reverse' : 'row'};gap:${gap}px;align-items:center;justify-content:center}
      .tile{width:${cardW}px;height:${cardH}px;border-radius:${Math.round(cardW * 0.085)}px;overflow:hidden;flex-shrink:0}
      .tile img{width:100%;height:100%;display:block}
    </style></head><body><div class="row">${slidesMarkup}</div></body></html>`;
  } else {
    const searchCount = wide ? 1 : (tablet ? 2 : Math.min(3, total));
    const sW = wide ? 520 : (tablet ? 290 : 210);
    const sH = Math.round(sW / ratio);
    const sGap = Math.round(sW * 0.072);
    const sRad = Math.round(sW * 0.105);

    const gGap = 14;
    const gW = Math.min(wide ? 540 : 310, Math.floor((2240 - gGap * Math.max(0, total - 1)) / total));
    const gH = Math.round(gW / ratio);
    const gRad = Math.round(gW * 0.09);

    const paneW = searchCount * sW + Math.max(0, searchCount - 1) * sGap + 48;
    const contentW = Math.max(paneW * 2 + 28, total * gW + Math.max(0, total - 1) * gGap + 24, 1120);
    const pad = 36;
    sheetW = contentW + pad * 2;
    sheetH = pad + 42 + (sH + 84) + 34 + 38 + (gH + 46) + pad;

    const searchMarkup = results.slice(0, searchCount)
      .map(r => `<div class="scard"><img src="${pathToFileURL(r.out).href}" alt="" /></div>`).join('');
    const foldIdx = wide ? 1 : (tablet ? 2 : 3);
    const galMarkup = results.map((r, i) => {
      const wTag = r.warnings.length ? `<span class="wtag">${r.warnings.length}w</span>` : '';
      const item = `<div class="gcol"><div class="gcard"><img src="${pathToFileURL(r.out).href}" alt="" /></div><div class="gcap">${String(i + 1).padStart(2, '0')} · ${htmlEscape(basename(r.out, '.png'))} ${wTag}</div></div>`;
      return item + (i + 1 === foldIdx && total > foldIdx ? `<div class="fold"><span>SEARCH FOLD</span></div>` : '');
    }).join('');

    sheetHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      *{box-sizing:border-box;margin:0;padding:0}
      html,body{width:${sheetW}px;height:${sheetH}px;overflow:hidden;background:#141519;color:#eceef4;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",sans-serif}
      .wrap{padding:${pad}px;display:flex;flex-direction:column;gap:28px}
      .heading{font-size:13px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#9ba3b4;margin-bottom:10px}
      .panes{display:flex;gap:28px;align-items:stretch}
      .pane{flex:1;padding:20px 24px 24px;border-radius:20px;display:flex;flex-direction:column;align-items:center;gap:14px}
      .pane.light{background:#fff;color:#1c1c1e;border:1px solid #e2e5ec}
      .pane.dark{background:#000;color:#f2f2f7;border:1px solid #26262c}
      .plabel{font-size:12px;font-weight:600;opacity:.65;letter-spacing:.04em;align-self:flex-start}
      .srow{display:flex;flex-direction:${rtl ? 'row-reverse' : 'row'};gap:${sGap}px;align-items:center;justify-content:center}
      .scard{width:${sW}px;height:${sH}px;border-radius:${sRad}px;overflow:hidden;flex-shrink:0}
      .pane.light .scard{border:1px solid rgba(0,0,0,.08)}
      .pane.dark .scard{border:1px solid rgba(255,255,255,.12)}
      .scard img,.gcard img{width:100%;height:100%;display:block}
      .grow{display:flex;flex-direction:${rtl ? 'row-reverse' : 'row'};gap:${gGap}px;align-items:flex-start;justify-content:center}
      .gcol{display:flex;flex-direction:column;align-items:center;gap:8px}
      .gcard{width:${gW}px;height:${gH}px;border-radius:${gRad}px;overflow:hidden;border:1px solid rgba(255,255,255,.12)}
      .gcap{font-size:12px;color:#9ba3b4;font-weight:500;display:flex;align-items:center;gap:6px}
      .wtag{background:#e11d48;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:99px}
      .fold{width:2px;height:${gH}px;background:repeating-linear-gradient(180deg,#f59e0b 0 8px,transparent 8px 16px);position:relative;flex-shrink:0;margin:0 2px}
      .fold span{position:absolute;top:8px;left:50%;transform:translateX(-50%);background:#f59e0b;color:#141210;font-size:9px;font-weight:800;padding:2px 6px;border-radius:99px;white-space:nowrap;letter-spacing:.06em}
    </style></head><body><div class="wrap">
      <div>
        <div class="heading">Store Search Triptych QA · Realistic Scale &amp; 7% Card Gap (${sw}×${sh}${rtl ? ' · RTL' : ''})</div>
        <div class="panes">
          <div class="pane light"><div class="plabel">App Store / Play · Light Mode (#FFFFFF)</div><div class="srow">${searchMarkup}</div></div>
          <div class="pane dark"><div class="plabel">App Store / Play · OLED Dark Mode (#000000)</div><div class="srow">${searchMarkup}</div></div>
        </div>
      </div>
      <div>
        <div class="heading">Full Gallery Sequence &amp; Fold Check (${total} slides)</div>
        <div class="grow">${galMarkup}</div>
      </div>
    </div></body></html>`;
  }

  const stripHtmlPath = join(workDir, 'qa-sheet.html');
  writeFileSync(stripHtmlPath, sheetHtml);
  mkdirSync(dirname(outFile), { recursive: true });
  const { pngBuffer } = await cdp.renderUrl({ url: pathToFileURL(stripHtmlPath).href, width: sheetW, height: sheetH });
  writeFileSync(outFile, pngBuffer);
}

async function mapConcurrent(list, limit, worker) {
  const out = new Array(list.length);
  let idx = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, list.length) }, async () => {
      while (idx < list.length) {
        const cur = idx++;
        out[cur] = await worker(list[cur], cur);
      }
    })
  );
  return out;
}

async function runCli() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === '-h' || argv[0] === '--help') {
    const src = readFileSync(fileURLToPath(import.meta.url), 'utf8');
    const doc = src.slice(src.indexOf('/**') + 3, src.indexOf('*/')).replace(/^\s*\*\s?/gm, '').trim();
    console.log(doc);
    process.exit(argv.length ? 0 : 1);
  }

  let cliStrip = null;
  let stripMode = 'qa';
  let concurrency = 4;
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--strip' && argv[i + 1]) cliStrip = argv[++i];
    else if (argv[i] === '--strip-mode' && argv[i + 1]) stripMode = argv[++i];
    else if (argv[i] === '--concurrency' && argv[i + 1]) concurrency = Math.max(1, Math.min(8, Number(argv[++i]) || 4));
  }

  const configFile = resolve(expandPath(argv[0], process.cwd()));
  const spec = JSON.parse(readFileSync(configFile, 'utf8'));
  const baseDir = dirname(configFile);
  const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));

  const tplFile = spec.template ? expandPath(spec.template, baseDir) : join(rootDir, 'assets', 'template.html');
  const templateHtml = readFileSync(tplFile, 'utf8');
  const canvas = (spec.size || '1179x2556').toLowerCase().split('x').map(Number);
  const outDir = expandPath(spec.out_dir || 'stores', baseDir);
  mkdirSync(outDir, { recursive: true });

  const workDir = mkdtempSync(join(tmpdir(), 'appstore-cdp-'));
  const profileDir = join(workDir, 'chromium-profile');
  const cdp = new ChromiumCdpHost(locateChromium(), profileDir);
  const contexts = new Array(spec.images.length);

  try {
    await cdp.start();

    const results = await mapConcurrent(spec.images, concurrency, async (slide, i) => {
      const ctx = compileSlideHtml(templateHtml, spec.theme || {}, slide, baseDir, canvas);
      contexts[i] = ctx;

      const htmlFile = join(workDir, `slide-${i + 1}.html`);
      writeFileSync(htmlFile, ctx.html);
      const outPath = join(outDir, slide.out || `${String(i + 1).padStart(2, '0')}.png`);

      const { pngBuffer, meta, runtimeErrors } = await cdp.renderUrl({
        url: pathToFileURL(htmlFile).href,
        width: canvas[0],
        height: canvas[1],
        readyExpr: 'window.__STAGE_READY__',
      });

      const finalized = finalizeStorePng(pngBuffer, canvas);
      writeFileSync(outPath, finalized.buffer);
      if (spec.keep_html) writeFileSync(outPath.replace(/\.png$/i, '.html'), ctx.html);

      const qa = auditSlide(meta, ctx, slide, i, canvas);
      const warnings = [
        ...finalized.warnings,
        ...runtimeErrors.map(err => `page script error: ${err}`),
        ...(Object.keys(meta).length ? [] : ['stage did not return layout metadata; inspect script errors']),
        ...qa.warnings,
      ];
      return { out: outPath, canvas, ...meta, contrast: qa.contrast, warnings };
    });

    auditGallerySeams(results, contexts, canvas);

    const stripPath = cliStrip
      ? resolve(cliStrip)
      : spec.strip_out
        ? expandPath(spec.strip_out, baseDir)
        : null;
    if (stripPath) {
      await renderQaSheet(cdp, workDir, results, canvas, stripPath, {
        mode: stripMode,
        dir: contexts[0]?.dir || 'ltr',
      });
    }

    process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
  } finally {
    await cdp.shutdown();
    rmSync(workDir, { recursive: true, force: true });
  }
}

runCli().catch(err => abort(err.stack || err.message || String(err)));
