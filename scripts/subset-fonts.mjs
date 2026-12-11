import fs from "node:fs";
import path from "node:path";
import subsetFont from "subset-font";

const SOURCE_FONT = process.env.CHILL_ROUND_FONT
  || "C:/Users/Administrator/.gemini/antigravity/brain/9da60d6a-788c-4c96-929f-d7dd2a440892/scratch/chill/ChillRoundGothic/ChillRoundGothic_Bold.otf";
const LICENSE_SRC = "C:/Users/Administrator/.gemini/antigravity/brain/9da60d6a-788c-4c96-929f-d7dd2a440892/scratch/chill/ChillRoundGothic/License.txt";
const OUT_DIR = path.resolve("public/fonts");
const OUT_FILE = path.join(OUT_DIR, "chill-round-bold.woff2");

function walkFiles(dir, exts, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git" || entry.name === "dist") continue;
      walkFiles(full, exts, acc);
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      acc.push(full);
    }
  }
  return acc;
}

function collectChars() {
  const chars = new Set();

  // Base ASCII printable + Japanese Hiragana/Katakana punctuation + common symbols
  for (let cp = 0x20; cp <= 0x7e; cp++) chars.add(String.fromCharCode(cp));
  for (const ch of "·—–…「」『』【】（）《》〈〉、。，．！？：；～・→←↑↓↗✦❖◇○●★☆の領域蒼観測点探索文章查看全部最新博客归档分类标签搜索关于项目友链联系目录返回顶部上一篇下一篇相关推荐阅读分钟字第篇专栏硬件嵌入式系统随笔笔记") {
    chars.add(ch);
  }

  // Scan frosti.config.yaml, i18n, astro pages & components (only CJK/Japanese/headline text, not JS syntax)
  const uiFiles = [
    path.resolve("frosti.config.yaml"),
    path.resolve("src/data/diary.yaml"),
    ...walkFiles(path.resolve("src/pages"), [".astro"]),
    ...walkFiles(path.resolve("src/components"), [".astro"]),
    ...walkFiles(path.resolve("src/i18n"), [".yaml"]),
  ];

  for (const file of uiFiles) {
    if (!fs.existsSync(file)) continue;
    // Strip frontmatter JS code fences in .astro to avoid scanning unrelated code comments
    const raw = fs.readFileSync(file, "utf8");
    const stripped = file.endsWith(".astro") ? raw.replace(/^---[\s\S]*?---/, "") : raw;
    for (const ch of stripped) {
      const cp = ch.codePointAt(0);
      if ((cp >= 0x20 && cp <= 0x7e) || cp >= 0x3000) chars.add(ch);
    }
  }

  // Scan ALL blog posts' frontmatter title/categories/tags/badge + H1-H3 Markdown headings
  const blogFiles = walkFiles(path.resolve("src/content/blog"), [".md", ".mdx"]);
  for (const file of blogFiles) {
    const text = fs.readFileSync(file, "utf8");
    const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fmMatch) {
      for (const line of fmMatch[1].split(/\r?\n/)) {
        if (/^\s*(title|categories|tags|badge|-)\b/.test(line)) {
          for (const ch of line) chars.add(ch);
        }
      }
    }
    for (const line of text.split(/\r?\n/)) {
      if (/^\s*#{1,3}\s+/.test(line)) {
        for (const ch of line) chars.add(ch);
      }
    }
  }

  // Filter out control chars
  return Array.from(chars)
    .filter((ch) => ch.codePointAt(0) >= 0x20)
    .sort()
    .join("");
}

async function main() {
  if (!fs.existsSync(SOURCE_FONT)) {
    // Try finding ChillRoundGothic_Bold.otf anywhere under scratch/chill
    const alt = walkFiles("C:/Users/Administrator/.gemini/antigravity/brain/9da60d6a-788c-4c96-929f-d7dd2a440892/scratch/chill", ["_Bold.otf"])[0];
    if (!alt) throw new Error(`ChillRoundGothic_Bold.otf not found at ${SOURCE_FONT}`);
    return subsetFrom(alt);
  }
  return subsetFrom(SOURCE_FONT);
}

async function subsetFrom(fontPath) {
  const text = collectChars();
  console.log(`Collected ${text.length} unique characters from site UI + all blog titles/headings/metadata.`);
  const rawBuf = fs.readFileSync(fontPath);
  const woff2Buf = await subsetFont(rawBuf, text, { targetFormat: "woff2" });

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(OUT_FILE, woff2Buf);
  if (fs.existsSync(LICENSE_SRC)) {
    fs.copyFileSync(LICENSE_SRC, path.join(OUT_DIR, "OFL-ChillRoundGothic.txt"));
  }
  const kb = (woff2Buf.length / 1024).toFixed(1);
  console.log(`Generated ${OUT_FILE} (${kb} KB) from ${(rawBuf.length / 1024 / 1024).toFixed(2)} MB source.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
