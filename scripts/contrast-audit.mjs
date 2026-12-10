import { clampChroma, formatHex, oklch, wcagContrast } from "culori";

// Brand anchor: Aoi Blue #3366FF
const brand = oklch("#3366FF");
const H = brand.h; // ~263.7 deg

// Helper: clamp OKLCH color cleanly into sRGB gamut and return hex
function makeHex(l, c, h = H) {
  const clamped = clampChroma({ mode: "oklch", l, c, h }, "oklch");
  return formatHex(clamped);
}

// 11-step Aoi Blue ramp (fine light-end stepping 0.04-0.05 L, constant hue H, chroma peaking mid-ramp)
const blueRamp = {
  50: makeHex(0.97, 0.018),
  100: makeHex(0.93, 0.038),
  200: makeHex(0.87, 0.072),
  300: makeHex(0.79, 0.118),
  400: makeHex(0.68, 0.178),
  500: "#3366FF", // exact pinned brand anchor (L ~0.569, C ~0.233)
  600: makeHex(0.49, 0.215), // solid fill passing >= 4.5:1 with white text
  700: makeHex(0.42, 0.190), // solid fill hover / strong link
  800: makeHex(0.35, 0.145),
  900: makeHex(0.27, 0.095),
  950: makeHex(0.19, 0.055),
};

// 11-step Cool Blue-Tinted Neutral ramp (C 0.008-0.020, constant blue hue H)
const neutralRamp = {
  50: makeHex(0.985, 0.008),
  100: makeHex(0.962, 0.014),
  200: makeHex(0.922, 0.018),
  300: makeHex(0.855, 0.020),
  400: makeHex(0.735, 0.020),
  500: makeHex(0.585, 0.022),
  600: makeHex(0.475, 0.024),
  700: makeHex(0.375, 0.026),
  800: makeHex(0.275, 0.028),
  900: makeHex(0.205, 0.026),
  950: makeHex(0.155, 0.022),
};

// Restrained secondary accents (<=10% usage, hue >15 deg away from H ~263.7)
const skyRamp = {
  100: makeHex(0.94, 0.035, 222),
  400: makeHex(0.77, 0.125, 222),
  500: makeHex(0.68, 0.135, 222),
  700: makeHex(0.46, 0.110, 222),
};

const sakuraRamp = {
  100: makeHex(0.94, 0.038, 355),
  400: makeHex(0.74, 0.150, 355),
  500: makeHex(0.65, 0.175, 355),
  700: makeHex(0.47, 0.165, 355),
};

const dangerRamp = {
  100: makeHex(0.94, 0.032, 22),
  500: makeHex(0.58, 0.200, 22),
  700: makeHex(0.45, 0.175, 22),
};

// Dark mode tuned blues (lower chroma on dark surfaces per better-colors)
const darkBlue = {
  subtle: makeHex(0.25, 0.060),
  border: makeHex(0.44, 0.115),
  solid: makeHex(0.68, 0.148), // bright legible accent on dark, dark text on top
  solidHover: makeHex(0.75, 0.135),
  text: makeHex(0.79, 0.115),
  textHover: makeHex(0.86, 0.088),
};

// Semantic token definitions (Tier 2)
const themes = {
  light: {
    "bg-page": neutralRamp[100],
    "bg-surface": "#FFFFFF",
    "bg-raised": "#FFFFFF",
    "bg-sunken": neutralRamp[50],
    "bg-code": "#0E1A3A",
    "text-primary": neutralRamp[950],
    "text-secondary": neutralRamp[700],
    "text-muted": neutralRamp[600],
    "text-on-accent": "#FFFFFF",
    "text-on-code": "#EAF1FF",
    "border-subtle": neutralRamp[200],
    "border-default": neutralRamp[300],
    "border-strong": blueRamp[300],
    "accent-brand": blueRamp[500],
    "accent-subtle": blueRamp[50],
    "accent-subtle-hover": blueRamp[100],
    "accent-border": blueRamp[200],
    "accent-solid": blueRamp[600],
    "accent-solid-hover": blueRamp[700],
    "accent-text": blueRamp[600],
    "accent-text-hover": blueRamp[700],
    "sky-subtle": skyRamp[100],
    "sky-text": skyRamp[700],
    "sakura-subtle": sakuraRamp[100],
    "sakura-text": sakuraRamp[700],
  },
  dark: {
    "bg-page": neutralRamp[950],
    "bg-surface": neutralRamp[900],
    "bg-raised": neutralRamp[800],
    "bg-sunken": makeHex(0.135, 0.020),
    "bg-code": "#0A132B",
    "text-primary": neutralRamp[50],
    "text-secondary": neutralRamp[200],
    "text-muted": neutralRamp[400],
    "text-on-accent": neutralRamp[950],
    "text-on-code": "#EAF1FF",
    "border-subtle": makeHex(0.28, 0.030),
    "border-default": makeHex(0.35, 0.036),
    "border-strong": darkBlue.border,
    "accent-brand": blueRamp[400],
    "accent-subtle": darkBlue.subtle,
    "accent-subtle-hover": makeHex(0.30, 0.075),
    "accent-border": darkBlue.border,
    "accent-solid": darkBlue.solid,
    "accent-solid-hover": darkBlue.solidHover,
    "accent-text": darkBlue.text,
    "accent-text-hover": darkBlue.textHover,
    "sky-subtle": makeHex(0.25, 0.045, 222),
    "sky-text": makeHex(0.81, 0.105, 222),
    "sakura-subtle": makeHex(0.25, 0.055, 355),
    "sakura-text": makeHex(0.80, 0.125, 355),
  },
};

const checks = [
  ["Body text on surface", "text-primary", "bg-surface", 7.0],
  ["Body text on page", "text-primary", "bg-page", 7.0],
  ["Body text on sunken", "text-primary", "bg-sunken", 7.0],
  ["Secondary text on surface", "text-secondary", "bg-surface", 4.5],
  ["Muted metadata on surface", "text-muted", "bg-surface", 4.5],
  ["Muted metadata on sunken", "text-muted", "bg-sunken", 4.5],
  ["Accent link on surface", "accent-text", "bg-surface", 4.5],
  ["Accent link on accent-subtle", "accent-text", "accent-subtle", 4.5],
  ["Button label on accent-solid", "text-on-accent", "accent-solid", 4.5],
  ["Button label on accent-solid-hover", "text-on-accent", "accent-solid-hover", 4.5],
  ["Code text on code bg", "text-on-code", "bg-code", 7.0],
  ["Sky badge text on sky-subtle", "sky-text", "sky-subtle", 4.5],
  ["Sakura badge text on sakura-subtle", "sakura-text", "sakura-subtle", 4.5],
];

console.log("=== AOI BLUE OKLCH RAMP (brand #3366FF, H=" + H.toFixed(1) + ") ===");
console.log("White on #3366FF (brand 500):", wcagContrast("#FFFFFF", "#3366FF").toFixed(2) + ":1 (confirms better-colors rule: use 600 for white-text fills)");
console.log("\n--blue-*:", JSON.stringify(blueRamp, null, 2));
console.log("\n--neutral-*:", JSON.stringify(neutralRamp, null, 2));
console.log("\n--darkBlue:", JSON.stringify(darkBlue, null, 2));

let failed = 0;
for (const [mode, t] of Object.entries(themes)) {
  console.log(`\n=== WCAG 2 CONTRAST AUDIT: ${mode.toUpperCase()} ===`);
  for (const [label, fgKey, bgKey, minRatio] of checks) {
    const fg = t[fgKey];
    const bg = t[bgKey];
    const ratio = wcagContrast(fg, bg);
    const pass = ratio >= minRatio;
    if (!pass) failed++;
    console.log(
      `${pass ? "PASS" : "FAIL"} | ${ratio.toFixed(2).padStart(5)}:1 (min ${minRatio}:1) | ${label} (${fg} on ${bg})`,
    );
  }
}

console.log(`\nTotal failures: ${failed}`);
if (failed > 0) process.exit(1);
