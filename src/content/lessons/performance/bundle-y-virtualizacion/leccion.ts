import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const bundleYVirtualizacion: LessonDef = {
  id: "performance/bundle-y-virtualizacion",
  moduleId: "m20",
  slug: "bundle-y-virtualizacion",
  title: "Bundle, code splitting y virtualización",
  summary:
    "Un panel que tarda en arrancar y una lista de 10 000 pedidos que se arrastra: cómo leer el bundle (qué pesa, tree shaking, qué dividir con import()) y cómo montar solo las filas visibles con TanStack Virtual, con los nodos de DOM contados en Chromium.",
  concepts: ["perf.code-splitting", "perf.virtualizacion"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "web.dev: Reduce JavaScript payloads with code splitting", url: "https://web.dev/articles/reduce-javascript-payloads-with-code-splitting" },
    { title: "web.dev: Virtualize large lists with react-window", url: "https://web.dev/articles/virtualize-long-lists-react-window" },
    { title: "Vite: Build options (chunkSizeWarningLimit, modulePreload)", url: "https://vite.dev/config/build-options" },
    { title: "Vite: Features (dynamic import, async chunk loading optimization)", url: "https://vite.dev/guide/features.html#dynamic-import" },
    { title: "Vite: Performance (barrel files)", url: "https://vite.dev/guide/performance" },
    { title: "Rollup: Tree-shaking", url: "https://rollupjs.org/introduction/#tree-shaking" },
    { title: "MDN: import()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import" },
    { title: "Chrome for Developers: Avoid an excessive DOM size (Lighthouse)", url: "https://developer.chrome.com/docs/lighthouse/performance/dom-size" },
    { title: "TanStack Virtual: Virtualizer API", url: "https://tanstack.com/virtual/latest/docs/api/virtualizer" },
    { title: "TanStack Virtual: React adapter", url: "https://tanstack.com/virtual/latest/docs/framework/react/react-virtual" },
    { title: "MDN: aria-setsize", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-setsize" },
    { title: "MDN: aria-posinset", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-posinset" },
    { title: "react.dev: lazy", url: "https://react.dev/reference/react/lazy" },
    { title: "GitHub: btd/rollup-plugin-visualizer", url: "https://github.com/btd/rollup-plugin-visualizer" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { typescript: "5.9.3", node: "22", react: "19.3", vite: "8.4.6", "@tanstack/react-virtual": "3.15.4", "@tanstack/virtual-core": "3.22.2", "rollup-plugin-visualizer": "7.3.0", chromium: "1243" },
  },
};
