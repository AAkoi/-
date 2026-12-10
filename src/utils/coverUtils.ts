import chitogeSvg from "../assets/covers/silhouettes/chitoge.svg?raw";
import kaoriSvg from "../assets/covers/silhouettes/kaori.svg?raw";
import subaruSvg from "../assets/covers/silhouettes/subaru.svg?raw";
import hitagiSvg from "../assets/covers/silhouettes/hitagi.svg?raw";
import shinobuSvg from "../assets/covers/silhouettes/shinobu.svg?raw";
import tsubasaSvg from "../assets/covers/silhouettes/tsubasa.svg?raw";

export interface SilhouetteItem {
  id: string;
  label: string;
  series: string;
  svg: string;
}

// Alternating non-Monogatari & Monogatari order so round-robin / neighbor avoidance never places two Monogatari characters adjacent
export const SILHOUETTE_POOL: SilhouetteItem[] = [
  { id: "hitagi", label: "HITAGI", series: "monogatari", svg: hitagiSvg },
  { id: "chitoge", label: "CHITOGE", series: "nisekoi", svg: chitogeSvg },
  { id: "shinobu", label: "SHINOBU", series: "monogatari", svg: shinobuSvg },
  { id: "kaori", label: "KAORI", series: "kimiuso", svg: kaoriSvg },
  { id: "tsubasa", label: "TSUBASA", series: "monogatari", svg: tsubasaSvg },
  { id: "subaru", label: "SUBARU", series: "mayochiki", svg: subaruSvg },
];

export type BlueCoverVariant = "cerulean" | "indigo" | "sky" | "navy" | "azure";

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getCoverVariant(categories: string[] = []): BlueCoverVariant {
  const joined = categories.join(" ").toLowerCase();
  if (joined.includes("ucosiii") || joined.includes("rtos")) return "indigo";
  if (joined.includes("stm32") || joined.includes("嵌入式")) return "cerulean";
  if (joined.includes("zynq") || joined.includes("fpga") || joined.includes("项目")) return "navy";
  if (joined.includes("随笔")) return "sky";
  return "azure";
}

export function pickSilhouetteBySeed(seed: string, excludeIds: string[] = [], excludeSeries?: string): SilhouetteItem {
  const h = hashString(seed || "blueaoi");
  const start = h % SILHOUETTE_POOL.length;

  for (let offset = 0; offset < SILHOUETTE_POOL.length; offset++) {
    const candidate = SILHOUETTE_POOL[(start + offset) % SILHOUETTE_POOL.length];
    if (!excludeIds.includes(candidate.id) && (!excludeSeries || candidate.series !== excludeSeries)) {
      return candidate;
    }
  }
  for (let offset = 0; offset < SILHOUETTE_POOL.length; offset++) {
    const candidate = SILHOUETTE_POOL[(start + offset) % SILHOUETTE_POOL.length];
    if (!excludeIds.includes(candidate.id)) return candidate;
  }
  return SILHOUETTE_POOL[start];
}

// Pre-assign silhouettes for a list of posts so adjacent items never repeat a character or the same anime series
export function assignSilhouettesForList(seeds: string[]): SilhouetteItem[] {
  const result: SilhouetteItem[] = [];
  for (let i = 0; i < seeds.length; i++) {
    const prev = result[i - 1];
    const prev2 = result[i - 2];
    const excludeIds = [prev?.id, prev2?.id].filter(Boolean) as string[];
    const picked = pickSilhouetteBySeed(seeds[i], excludeIds, prev?.series);
    result.push(picked);
  }
  return result;
}
