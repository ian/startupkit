#!/usr/bin/env bun
// Regenerates the brand-kit assets in apps/web/public/brandkit/:
//
//   logo.svg                 favicon mark scaled onto a 512 viewBox
//   logo-512.png             transparent square render of logo.svg
//   logo-1024.png            same at 1024
//   og-1200x630.png          dark social card: mark + wordmark, headline + one-liner
//   x-banner-1500x500.png    same template inside each platform's safe zone
//   linkedin-banner-1584x396.png, linkedin-company-1128x191.png,
//   facebook-cover-820x312.png, youtube-banner-2560x1440.png
//   screenshot-{surface}.png 1440×900 @2× of each SITE.surfaces entry
//
// Usage:
//   bun run brandkit:assets                       # everything (screenshots need a running server)
//   bun run brandkit:assets --only=logos,og       # subset: logos | og | screenshots
//   bun run brandkit:assets --skip-screenshots
//
// Env:
//   BRANDKIT_BASE_URL   origin to screenshot (default http://localhost:3000; use prod once deployed)
//   CHROME_BIN     path to a Chrome/Chromium binary (auto-detected otherwise)
//
// Rendering is done with Chrome headless — not ImageMagick, whose built-in SVG
// renderer drops strokes and paths. The OG/banner HTML template lives in this
// file so it is versioned with the copy it renders.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SITE } from "../apps/web/lib/site.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "apps", "web");
const PUBLIC = path.join(WEB, "public");
const OUT = path.join(PUBLIC, "brandkit");
const FAVICON = path.join(PUBLIC, "favicon.svg");

const BASE_URL = (process.env.BRANDKIT_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const SIZE_BUDGET = 2_000_000; // bytes — keep the committed kit under ~2MB

// ---------------------------------------------------------------------------
// CLI args
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const only = new Set(onlyArg ? onlyArg.slice("--only=".length).split(",") : ["logos", "og", "screenshots"]);
if (args.includes("--skip-screenshots")) only.delete("screenshots");
for (const step of only) {
  if (!["logos", "og", "screenshots"].includes(step)) fail(`Unknown --only step "${step}"`);
}

// ---------------------------------------------------------------------------
// Chrome
// ---------------------------------------------------------------------------

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ].filter(Boolean);
  for (const c of candidates) if (existsSync(c)) return c;
  for (const name of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome"]) {
    const r = spawnSync("which", [name], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim()) return r.stdout.trim();
  }
  fail("Chrome not found. Install Google Chrome or set CHROME_BIN=/path/to/chrome.");
}

const CHROME = findChrome();

/**
 * Screenshot `url` at `width`×`height` CSS px into `out`.
 * `scale` sets --force-device-scale-factor (2 → 2× pixel output).
 * `transparent` renders onto a transparent canvas instead of white.
 */
function shoot({ url, out, width, height, scale = 1, transparent = false, budgetMs = 4000 }) {
  // Note: no --user-data-dir. Pointing Chrome at a fresh profile dir makes the
  // process hang after writing the screenshot (macOS, Chrome 128+).
  const flags = [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    `--window-size=${width},${height}`,
    `--force-device-scale-factor=${scale}`,
    `--virtual-time-budget=${budgetMs}`,
    `--screenshot=${out}`,
  ];
  if (transparent) flags.push("--default-background-color=00000000");
  const r = spawnSync(CHROME, [...flags, url], { encoding: "utf8" });
  if (r.status !== 0 || !existsSync(out)) {
    fail(`Chrome failed rendering ${url}\n${r.stderr || r.stdout}`);
  }
}

// ---------------------------------------------------------------------------
// Logo
// ---------------------------------------------------------------------------

/** Wrap the favicon's contents in a 512×512 viewBox, scaled and centered. */
function buildLogoSvg(favicon) {
  const open = favicon.match(/<svg\b[^>]*>/i);
  const close = favicon.lastIndexOf("</svg>");
  if (!open || close === -1) fail("public/favicon.svg is not a parseable <svg> document");

  const attrs = open[0];
  const inner = favicon.slice(open.index + open[0].length, close).trim();

  let [x, y, w, h] = [0, 0, 0, 0];
  const vb = attrs.match(/viewBox\s*=\s*["']\s*([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)[\s,]+([-\d.]+)\s*["']/i);
  if (vb) {
    [x, y, w, h] = vb.slice(1, 5).map(Number);
  } else {
    w = Number(attrs.match(/\bwidth\s*=\s*["']([\d.]+)/i)?.[1] ?? 0);
    h = Number(attrs.match(/\bheight\s*=\s*["']([\d.]+)/i)?.[1] ?? 0);
  }
  if (!w || !h) fail("public/favicon.svg needs a viewBox or width/height");

  const scale = 512 / Math.max(w, h);
  const tx = (512 - w * scale) / 2;
  const ty = (512 - h * scale) / 2;
  const transform = `translate(${round(tx)} ${round(ty)}) scale(${round(scale)}) translate(${round(-x)} ${round(-y)})`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">` +
    `<g transform="${transform}">${inner}</g></svg>`
  );
}

function svgDataUri(svg) {
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

async function renderLogos(tmp) {
  const favicon = await readFile(FAVICON, "utf8");
  const logoSvg = buildLogoSvg(favicon);
  await writeFile(path.join(OUT, "logo.svg"), logoSvg);
  log("logo.svg");

  const uri = svgDataUri(logoSvg);
  for (const size of [512, 1024]) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{margin:0;padding:0;background:transparent;width:${size}px;height:${size}px;overflow:hidden}
      img{display:block;width:${size}px;height:${size}px}
    </style></head><body><img src="${uri}" alt=""></body></html>`;
    const file = path.join(tmp, `logo-${size}.html`);
    await writeFile(file, html);
    const out = path.join(OUT, `logo-${size}.png`);
    shoot({ url: `file://${file}`, out, width: size, height: size, transparent: true, budgetMs: 1000 });
    log(`logo-${size}.png`);
  }
  return uri;
}

// ---------------------------------------------------------------------------
// OG image + X banner
// ---------------------------------------------------------------------------

function hexToRgb(hex) {
  const m = hex.replace("#", "").match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return "15, 111, 226";
  return m.slice(1).map((c) => parseInt(c, 16)).join(", ");
}

/**
 * Social card template — dark background, subtle grid, brand-colour glow,
 * mark + wordmark, headline (+ one-liner), URL.
 *
 * All foreground content is confined to `box` (left/top/right/bottom in px).
 * Each platform's box is its SAFE ZONE: the area that is neither cropped on
 * any device nor covered by the profile avatar. Background art may fill the
 * whole canvas; text and logo may not leave the box.
 *
 * `align`: "bottom" pins brand top-left and text bottom-left of the box (OG);
 *          "center" stacks brand + text vertically centered in the box.
 * `center`: also center horizontally (YouTube).
 */
function socialCardHtml({ width, height, markUri, box, align, center = false, markSize, wordmarkSize, headlineSize, subSize, showSub = true, showUrl = true }) {
  const rgb = hexToRgb(SITE.brandColor);
  const url = SITE.url.replace(/^https?:\/\//, "");
  const urlSize = Math.round(subSize * 0.85);
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box}
    html,body{margin:0;padding:0;width:${width}px;height:${height}px;overflow:hidden}
    body{
      position:relative;color:#f5f7fa;background:#0b0f17;
      font-family:-apple-system,BlinkMacSystemFont,"Inter","Segoe UI",Roboto,Helvetica,Arial,sans-serif;
      -webkit-font-smoothing:antialiased;
    }
    .grid{
      position:absolute;inset:0;
      background-image:
        linear-gradient(rgba(255,255,255,.045) 1px,transparent 1px),
        linear-gradient(90deg,rgba(255,255,255,.045) 1px,transparent 1px);
      background-size:48px 48px;
      mask-image:radial-gradient(ellipse at 70% 30%,#000 30%,transparent 80%);
      -webkit-mask-image:radial-gradient(ellipse at 70% 30%,#000 30%,transparent 80%);
    }
    .glow{
      position:absolute;right:-${Math.round(height * 0.25)}px;top:-${Math.round(height * 0.35)}px;
      width:${Math.round(height * 1.1)}px;height:${Math.round(height * 1.1)}px;border-radius:50%;
      background:radial-gradient(circle,rgba(${rgb},.55) 0%,rgba(${rgb},.18) 40%,transparent 70%);
      filter:blur(${Math.round(height * 0.08)}px);
    }
    .glow2{
      position:absolute;left:-${Math.round(height * 0.3)}px;bottom:-${Math.round(height * 0.5)}px;
      width:${Math.round(height * 0.9)}px;height:${Math.round(height * 0.9)}px;border-radius:50%;
      background:radial-gradient(circle,rgba(${rgb},.25) 0%,transparent 70%);
      filter:blur(${Math.round(height * 0.1)}px);
    }
    .box{
      position:absolute;left:${box.left}px;top:${box.top}px;
      width:${box.right - box.left}px;height:${box.bottom - box.top}px;
      display:flex;flex-direction:column;
      justify-content:${align === "bottom" ? "space-between" : "center"};
      align-items:${center ? "center" : "flex-start"};
      text-align:${center ? "center" : "left"};
      gap:${Math.round(headlineSize * 0.6)}px;
    }
    .brand{display:flex;align-items:center;gap:${Math.round(markSize * 0.25)}px}
    .brand img{width:${markSize}px;height:${markSize}px;display:block}
    .brand span{font-size:${wordmarkSize}px;font-weight:600;letter-spacing:-.01em}
    .text{max-width:${align === "bottom" ? 84 : 100}%}
    h1{margin:0;font-size:${headlineSize}px;line-height:1.05;font-weight:700;letter-spacing:-.025em}
    h1 .accent{color:rgba(245,247,250,.5);font-weight:600}
    p{margin:${Math.round(headlineSize * 0.35)}px 0 0;font-size:${subSize}px;line-height:1.35;color:rgba(245,247,250,.72)}
    .url{position:absolute;right:${width - box.right}px;bottom:${height - box.bottom}px;font-size:${urlSize}px;color:rgba(245,247,250,.55);font-weight:500}
    .url.inline{position:static;margin-top:${Math.round(subSize * 0.6)}px}
  </style></head><body>
    <div class="grid"></div><div class="glow"></div><div class="glow2"></div>
    <div class="box">
      <div class="brand"><img src="${markUri}" alt=""><span>${esc(SITE.name)}</span></div>
      <div class="text">
        <h1>${esc(SITE.headline)}${SITE.headlineAccent ? ` <span class="accent">${esc(SITE.headlineAccent)}</span>` : ""}</h1>
        ${showSub ? `<p>${esc(SITE.oneLiner)}</p>` : ""}
        ${showUrl && align !== "bottom" ? `<div class="url inline">${esc(url)}</div>` : ""}
      </div>
    </div>
    ${showUrl && align === "bottom" ? `<div class="url">${esc(url)}</div>` : ""}
  </body></html>`;
}

/**
 * Safe zones per platform (banner px). Sources: each platform's published
 * header/cover specs plus how the avatar overlays the image on desktop + mobile.
 * Rule: nothing but background in the avatar corner; keep type inside the box.
 *
 *   X header 1500×500        avatar covers bottom-left ≈ 420×250 → box starts x=440
 *   LinkedIn personal 1584×396 photo covers bottom-left ≈ 480×220 → box starts x=500
 *   LinkedIn company 1128×191  logo covers bottom-left ≈ 300×110 → box starts x=320
 *   Facebook cover 820×312    mobile shows center 640 (x 90–730); avatar bottom-left → box x 280–730
 *   YouTube 2560×1440         only the centered 1546×423 is visible everywhere → box = that rect
 */
const SOCIAL_CARDS = [
  {
    name: "og-1200x630.png", width: 1200, height: 630, align: "bottom",
    box: { left: 64, top: 64, right: 1136, bottom: 566 },
    markSize: 80, wordmarkSize: 34, headlineSize: 64, subSize: 26,
  },
  {
    name: "x-banner-1500x500.png", width: 1500, height: 500, align: "center",
    box: { left: 440, top: 60, right: 1440, bottom: 440 },
    markSize: 60, wordmarkSize: 28, headlineSize: 52, subSize: 22,
  },
  {
    name: "linkedin-banner-1584x396.png", width: 1584, height: 396, align: "center",
    box: { left: 500, top: 48, right: 1520, bottom: 348 },
    markSize: 52, wordmarkSize: 26, headlineSize: 46, subSize: 20,
  },
  {
    name: "linkedin-company-1128x191.png", width: 1128, height: 191, align: "center",
    box: { left: 320, top: 24, right: 1090, bottom: 167 },
    markSize: 36, wordmarkSize: 20, headlineSize: 30, subSize: 14, showSub: false,
  },
  {
    name: "facebook-cover-820x312.png", width: 820, height: 312, align: "center",
    box: { left: 280, top: 32, right: 730, bottom: 280 },
    markSize: 40, wordmarkSize: 20, headlineSize: 30, subSize: 14,
  },
  {
    name: "youtube-banner-2560x1440.png", width: 2560, height: 1440, align: "center", center: true,
    box: { left: 507, top: 508, right: 2053, bottom: 931 },
    markSize: 64, wordmarkSize: 30, headlineSize: 60, subSize: 24,
  },
];

async function renderSocial(tmp, markUri) {
  for (const card of SOCIAL_CARDS) {
    const file = path.join(tmp, `${card.name}.html`);
    await writeFile(file, socialCardHtml({ ...card, markUri }));
    shoot({ url: `file://${file}`, out: path.join(OUT, card.name), width: card.width, height: card.height, budgetMs: 1500 });
    log(card.name);
  }
}

// ---------------------------------------------------------------------------
// Screenshots
// ---------------------------------------------------------------------------

async function serverReachable(url) {
  try {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    return res.status < 500;
  } catch {
    return false;
  }
}

async function renderScreenshots() {
  if (!(await serverReachable(BASE_URL))) {
    fail(
      `Nothing answering at ${BASE_URL}.\n` +
        `Start the app (bun run dev) or point BRANDKIT_BASE_URL at production, ` +
        `or pass --skip-screenshots to regenerate only logos + social cards.`,
    );
  }
  for (const surface of SITE.surfaces) {
    const out = path.join(OUT, `screenshot-${surface.name}.png`);
    shoot({ url: `${BASE_URL}${surface.path}`, out, width: 1440, height: 900, scale: 2, budgetMs: 8000 });
    log(`screenshot-${surface.name}.png  ←  ${BASE_URL}${surface.path}`);
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  await mkdir(OUT, { recursive: true });
  const tmp = await mkdtemp(path.join(os.tmpdir(), "brandkit-assets-"));

  try {
    let markUri;
    if (only.has("logos") || only.has("og")) {
      // The social cards embed the mark, so build the logo SVG even when only
      // rendering OG; only write the logo files when "logos" was requested.
      const favicon = await readFile(FAVICON, "utf8");
      markUri = svgDataUri(buildLogoSvg(favicon));
    }
    if (only.has("logos")) markUri = await renderLogos(tmp);
    if (only.has("og")) await renderSocial(tmp, markUri);
    if (only.has("screenshots")) await renderScreenshots();
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }

  await reportSizes();
}

async function reportSizes() {
  const files = [
    "logo.svg",
    "logo-512.png",
    "logo-1024.png",
    ...SOCIAL_CARDS.map((c) => c.name),
    ...SITE.surfaces.map((s) => `screenshot-${s.name}.png`),
  ];
  let total = 0;
  const rows = [];
  for (const f of files) {
    const p = path.join(OUT, f);
    if (!existsSync(p)) {
      rows.push(`  ${f.padEnd(28)} (missing)`);
      continue;
    }
    const { size } = await stat(p);
    total += size;
    rows.push(`  ${f.padEnd(28)} ${kb(size)}`);
  }
  console.log(`\napps/web/public/brandkit/\n${rows.join("\n")}\n  ${"total".padEnd(28)} ${kb(total)}`);
  if (total > SIZE_BUDGET) {
    console.warn(
      `\nwarning: kit is over the ~2MB budget. Trim SITE.surfaces or run the PNGs through pngquant/oxipng before committing.`,
    );
  }
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function round(n) {
  return Math.round(n * 10000) / 10000;
}
function kb(bytes) {
  return `${(bytes / 1024).toFixed(0).padStart(5)} KB`;
}
function log(msg) {
  console.log(`✓ ${msg}`);
}
function fail(msg) {
  console.error(`brandkit-assets: ${msg}`);
  process.exit(1);
}

await main();
