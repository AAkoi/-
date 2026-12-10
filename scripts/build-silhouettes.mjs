import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import potrace from "potrace";

const RAW_DIR = "C:/Users/Administrator/.gemini/antigravity/brain/9da60d6a-788c-4c96-929f-d7dd2a440892/scratch/silhouettes_raw";
const OUT_DIR = path.resolve("src/assets/covers/silhouettes");
const PREVIEW_DIR = "C:/Users/Administrator/.gemini/antigravity/brain/9da60d6a-788c-4c96-929f-d7dd2a440892/scratch/silhouettes_preview";

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(PREVIEW_DIR, { recursive: true });

function traceBuffer(pngBuf, opts = {}) {
  return new Promise((resolve, reject) => {
    potrace.trace(
      pngBuf,
      {
        turdSize: opts.turdSize ?? 18,
        optCurve: true,
        optTolerance: opts.optTolerance ?? 0.55,
        alphaMax: 1.0,
        threshold: 128,
        color: "currentColor",
        background: "transparent",
      },
      (err, svg) => (err ? reject(err) : resolve(svg)),
    );
  });
}

// Flood-fill background from border pixels where isBg(r,g,b,a) is true
function floodFillMask(data, width, height, channels, isBgFn) {
  const bg = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const tryPush = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (bg[idx]) return;
    const o = idx * channels;
    if (isBgFn(data[o], data[o + 1], data[o + 2], channels === 4 ? data[o + 3] : 255)) {
      bg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    tryPush(x + 1, y);
    tryPush(x - 1, y);
    tryPush(x, y + 1);
    tryPush(x, y - 1);
  }

  // Output grayscale: black (0) = foreground silhouette, white (255) = background
  const out = Buffer.alloc(width * height);
  for (let i = 0; i < width * height; i++) {
    out[i] = bg[i] ? 255 : 0;
  }
  return out;
}

// Keep only largest connected foreground component(s) above minRatio to remove any stray text specks
function cleanMask(mask, width, height, minAreaRatio = 0.015) {
  const visited = new Uint8Array(width * height);
  const compId = new Int32Array(width * height);
  const areas = [0];
  const q = new Int32Array(width * height);
  let cid = 0;

  for (let i = 0; i < width * height; i++) {
    if (mask[i] === 0 && !visited[i]) {
      cid++;
      let h = 0;
      let t = 0;
      visited[i] = 1;
      compId[i] = cid;
      q[t++] = i;
      while (h < t) {
        const cur = q[h++];
        const x = cur % width;
        const y = (cur - x) / width;
        const neighbors = [
          x + 1 < width ? cur + 1 : -1,
          x - 1 >= 0 ? cur - 1 : -1,
          y + 1 < height ? cur + width : -1,
          y - 1 >= 0 ? cur - width : -1,
        ];
        for (const n of neighbors) {
          if (n >= 0 && mask[n] === 0 && !visited[n]) {
            visited[n] = 1;
            compId[n] = cid;
            q[t++] = n;
          }
        }
      }
      areas[cid] = t;
    }
  }

  let maxArea = 0;
  for (let k = 1; k <= cid; k++) if (areas[k] > maxArea) maxArea = areas[k];

  const out = Buffer.alloc(width * height, 255);
  for (let i = 0; i < width * height; i++) {
    const id = compId[i];
    if (id > 0 && areas[id] >= maxArea * minAreaRatio) {
      out[i] = 0;
    }
  }
  return out;
}

function cropMaskToBBox(mask, width, height, pad = 8) {
  let minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y * width + x] === 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);
  const nw = maxX - minX + 1;
  const nh = maxY - minY + 1;
  const out = Buffer.alloc(nw * nh, 255);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      out[y * nw + x] = mask[(minY + y) * width + (minX + x)];
    }
  }
  return { buf: out, width: nw, height: nh };
}

function normalizeSvg(rawSvg, name) {
  const wMatch = rawSvg.match(/width="([\d.]+)"/);
  const hMatch = rawSvg.match(/height="([\d.]+)"/);
  const pathMatch = rawSvg.match(/<path d="([^"]+)"/);
  if (!wMatch || !hMatch || !pathMatch) throw new Error(`Failed parsing potrace SVG for ${name}`);
  const w = Math.round(Number(wMatch[1]));
  const h = Math.round(Number(hMatch[1]));
  // Round decimal coordinates to 1 decimal place to shrink SVG size cleanly
  const compactPath = pathMatch[1].replace(/(\d+\.\d)\d+/g, "$1");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="currentColor" aria-hidden="true"><path d="${compactPath}"/></svg>\n`;
}

async function saveSilhouette(name, maskBuf, w, h, traceOpts = {}) {
  const cropped = cropMaskToBBox(maskBuf, w, h, 6);
  // Resize cleanly to height ~440px for smooth vector curves & tiny SVG size
  const scale = Math.min(1, 440 / cropped.height);
  const tw = Math.max(32, Math.round(cropped.width * scale));
  const th = Math.max(32, Math.round(cropped.height * scale));

  const pngBuf = await sharp(cropped.buf, { raw: { width: cropped.width, height: cropped.height, channels: 1 } })
    .resize(tw, th, { kernel: "cubic" })
    .blur(0.6)
    .threshold(140)
    .png()
    .toBuffer();

  fs.writeFileSync(path.join(PREVIEW_DIR, `${name}.png`), pngBuf);

  const rawSvg = await traceBuffer(pngBuf, traceOpts);
  const svg = normalizeSvg(rawSvg, name);
  const outPath = path.join(OUT_DIR, `${name}.svg`);
  fs.writeFileSync(outPath, svg, "utf8");
  const kb = (Buffer.byteLength(svg) / 1024).toFixed(2);
  console.log(`OK ${name}.svg -> ${kb} KB (${tw}x${th})`);
}

async function run() {
  // 1. Chitoge Kirisaki (Nisekoi) — transparent PNG alpha channel
  {
    const { data, info } = await sharp(path.join(RAW_DIR, "chitoge.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const mask = Buffer.alloc(info.width * info.height, 255);
    for (let i = 0; i < info.width * info.height; i++) {
      if (data[i * 4 + 3] > 28) mask[i] = 0;
    }
    const cleaned = cleanMask(mask, info.width, info.height, 0.02);
    await saveSilhouette("chitoge", cleaned, info.width, info.height, { optTolerance: 0.7 });
  }

  // 2. Kaori Miyazono (Your Lie in April) — extract her crisp full-body standee (x: 59%..87%, y: 6%..95%)
  //    Her official character art has crisp outlines & richer color while the faded photos behind her are washed-out pastel (>222 lum & low sat)
  {
    const { data, info } = await sharp(path.join(RAW_DIR, "kaori.png")).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const x0 = Math.round(width * 0.625);
    const x1 = Math.round(width * 0.865);
    const y0 = Math.round(height * 0.06);
    const y1 = Math.round(height * 0.95);
    const cw = x1 - x0;
    const ch = y1 - y0;
    const crop = Buffer.alloc(cw * ch * 4);
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const si = ((y + y0) * width + (x + x0)) * 4;
        const di = (y * cw + x) * 4;
        crop[di] = data[si];
        crop[di + 1] = data[si + 1];
        crop[di + 2] = data[si + 2];
        crop[di + 3] = data[si + 3];
      }
    }
    const mask = floodFillMask(crop, cw, ch, 4, (r, g, b, a) => {
      if (a < 30) return true;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      // Exclude faded background photo corners cleanly
      return (lum > 192 && sat < 52) || (lum > 218 && sat < 85);
    });
    const cleaned = cleanMask(mask, cw, ch, 0.12);
    await saveSilhouette("kaori", cleaned, cw, ch, { optTolerance: 0.7 });
  }

  // 3. Subaru Konoe (Mayo Chiki!) — right butler profile pose on pure white
  {
    const meta = await sharp(path.join(RAW_DIR, "mayochiki_01.jpg")).metadata();
    // Left pose: x=0..50%, Right pose: x=45%..100% — left pose has iconic hand-on-hip butler tailcoat!
    const x0 = 0;
    const cw = Math.round(meta.width * 0.52);
    const ch = meta.height;
    const { data, info } = await sharp(path.join(RAW_DIR, "mayochiki_01.jpg"))
      .extract({ left: x0, top: 0, width: cw, height: ch })
      .resize(cw * 2, ch * 2, { kernel: "cubic" })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const mask = floodFillMask(data, info.width, info.height, info.channels, (r, g, b) => r > 238 && g > 238 && b > 238);
    const cleaned = cleanMask(mask, info.width, info.height, 0.05);
    await saveSilhouette("subaru", cleaned, info.width, info.height, { optTolerance: 0.65 });
  }

  // 4. Hitagi Senjougahara (Monogatari) — left solo standee on white + subtle light-grey window stripes
  {
    const meta = await sharp(path.join(RAW_DIR, "hitagi.jpg")).metadata();
    const cw = Math.round(meta.width * 0.52);
    const ch = meta.height;
    const { data, info } = await sharp(path.join(RAW_DIR, "hitagi.jpg"))
      .extract({ left: 0, top: 0, width: cw, height: ch })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const mask = floodFillMask(data, info.width, info.height, info.channels, (r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return lum > 232 && (maxC - minC) < 18;
    });
    const cleaned = cleanMask(mask, info.width, info.height, 0.08);
    await saveSilhouette("hitagi", cleaned, info.width, info.height, { optTolerance: 0.7 });
  }

  // 5. Shinobu Oshino (Monogatari) — left seated solo standee (x: 0..64%, mask out top-right text)
  {
    const meta = await sharp(path.join(RAW_DIR, "shinobu.jpg")).metadata();
    const cw = Math.round(meta.width * 0.63);
    const ch = meta.height;
    const { data, info } = await sharp(path.join(RAW_DIR, "shinobu.jpg"))
      .extract({ left: 0, top: 0, width: cw, height: ch })
      .raw()
      .toBuffer({ resolveWithObject: true });
    // Blank out top-right text region inside the crop (x > 70% of crop, y < 52% of crop)
    for (let y = 0; y < Math.round(ch * 0.52); y++) {
      for (let x = Math.round(cw * 0.72); x < cw; x++) {
        const o = (y * cw + x) * info.channels;
        data[o] = 255; data[o + 1] = 255; data[o + 2] = 255;
      }
    }
    const mask = floodFillMask(data, info.width, info.height, info.channels, (r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return lum > 235 && (maxC - minC) < 16;
    });
    const cleaned = cleanMask(mask, info.width, info.height, 0.08);
    await saveSilhouette("shinobu", cleaned, info.width, info.height, { optTolerance: 0.75 });
  }

  // 6. Tsubasa Hanekawa (Monogatari) — left solo standee (x: 0..50%)
  {
    const meta = await sharp(path.join(RAW_DIR, "tsubasa.jpg")).metadata();
    const cw = Math.round(meta.width * 0.49);
    const ch = meta.height;
    const { data, info } = await sharp(path.join(RAW_DIR, "tsubasa.jpg"))
      .extract({ left: 0, top: 0, width: cw, height: ch })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const mask = floodFillMask(data, info.width, info.height, info.channels, (r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      return lum > 228 && (maxC - minC) < 18;
    });
    const cleaned = cleanMask(mask, info.width, info.height, 0.08);
    await saveSilhouette("tsubasa", cleaned, info.width, info.height, { optTolerance: 0.7 });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
