import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const coreWebVitalsYRecursos: LessonDef = {
  id: "performance/core-web-vitals-y-recursos",
  moduleId: "m20",
  slug: "core-web-vitals-y-recursos",
  title: "Core Web Vitals, imágenes y fuentes",
  summary:
    "Una landing en verde en tu portátil y en rojo para los usuarios: LCP, INP y CLS (definición, umbrales de web.dev y qué los mueve), laboratorio frente a campo, y los recursos que los deciden: imágenes (formato, srcset, dimensiones, lazy, fetchpriority) y fuentes (font-display, preload).",
  concepts: ["perf.web-vitals", "perf.imagenes-fuentes"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "web.dev: Web Vitals", url: "https://web.dev/articles/vitals" },
    { title: "web.dev: Largest Contentful Paint (LCP)", url: "https://web.dev/articles/lcp" },
    { title: "web.dev: Optimize Largest Contentful Paint", url: "https://web.dev/articles/optimize-lcp" },
    { title: "web.dev: Interaction to Next Paint (INP)", url: "https://web.dev/articles/inp" },
    { title: "web.dev: Cumulative Layout Shift (CLS)", url: "https://web.dev/articles/cls" },
    { title: "web.dev: Evolving the CLS metric", url: "https://web.dev/articles/evolving-cls" },
    { title: "web.dev: Optimize Cumulative Layout Shift", url: "https://web.dev/articles/optimize-cls" },
    { title: "web.dev: Lab and field data differences", url: "https://web.dev/articles/lab-and-field-data-differences" },
    { title: "web.dev: Defining the Core Web Vitals metrics thresholds", url: "https://web.dev/articles/defining-core-web-vitals-thresholds" },
    { title: "web.dev: Optimize resource loading with the Fetch Priority API", url: "https://web.dev/articles/fetch-priority" },
    { title: "web.dev: Choose the right image format", url: "https://web.dev/articles/choose-the-right-image-format" },
    { title: "web.dev: Prevent layout shifts with Optional fonts", url: "https://web.dev/articles/preload-optional-fonts" },
    { title: "MDN: Lazy loading", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading" },
    { title: "MDN: Responsive images", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images" },
    { title: "MDN: rel=\"preload\"", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload" },
    { title: "MDN: size-adjust", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust" },
    { title: "react.dev: preload", url: "https://react.dev/reference/react-dom/preload" },
    { title: "Next.js: Image component", url: "https://nextjs.org/docs/app/api-reference/components/image" },
    { title: "Next.js: Font component", url: "https://nextjs.org/docs/app/api-reference/components/font" },
    { title: "GitHub: GoogleChrome/web-vitals", url: "https://github.com/GoogleChrome/web-vitals" },
    { title: "GitHub: GoogleChrome/lighthouse", url: "https://github.com/GoogleChrome/lighthouse" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { typescript: "5.9.3", node: "22", react: "19.3", next: "16.4", "web-vitals": "6.2.3", lighthouse: "13.9.1", chromium: "1243" },
  },
};
