import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";
import playformCompress from "@playform/compress";
import terser from "@rollup/plugin-terser";
import expressiveCode from "astro-expressive-code";
import icon from "astro-icon";
import { defineConfig } from "astro/config";
import rehypeExternalLinks from "rehype-external-links";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";

import { remarkCodeLangAlias } from "./src/plugins/remark-code-lang-alias";
import { remarkInlineHighlight } from "./src/plugins/remark-inline-highlight";
import { CODE_THEME, USER_SITE } from "./src/config.ts";

import updateConfig from "./src/integration/updateConfig.ts";

import { remarkReadingTime } from "./src/plugins/remark-reading-time";

// https://astro.build/config
export default defineConfig({
  site: USER_SITE,
  output: "static",
  style: {
    scss: {
      includePaths: ["./src/styles"],
    },
  },
  integrations: [updateConfig(), expressiveCode({
    themes: [CODE_THEME],
    useDarkModeMediaQuery: false,
    minSyntaxHighlightingColorContrast: 7,
    styleOverrides: {
      borderRadius: "1.25rem",
      codeBackground: "#0E1A3A",
      borderColor: "#243666",
      frames: {
        editorBackground: "#0E1A3A",
        terminalBackground: "#0E1A3A",
        editorTabBarBackground: "#14234D",
        terminalTitlebarBackground: "#14234D",
        frameBoxShadowCssValue: "0 16px 36px -12px rgb(8 18 44 / 0.38)",
      },
    },
  }), mdx(), icon(), terser({
    compress: true,
    mangle: true,
  }), sitemap(), tailwind({
    configFile: "./tailwind.config.mjs",
  }), playformCompress()],
  markdown: {
    remarkPlugins: [remarkMath, remarkCodeLangAlias, remarkInlineHighlight, remarkReadingTime],
    rehypePlugins: [rehypeKatex, [
      rehypeExternalLinks,
      {
        content: { type: "text", value: "↗" },
      },
    ]],
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: "modern-compiler",
        },
      },
    },
  },
});
