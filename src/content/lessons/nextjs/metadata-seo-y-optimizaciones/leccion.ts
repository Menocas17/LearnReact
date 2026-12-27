import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const metadataSeoYOptimizaciones: LessonDef = {
  id: "nextjs/metadata-seo-y-optimizaciones",
  moduleId: "m21",
  slug: "metadata-seo-y-optimizaciones",
  title: "Metadata, SEO y optimizaciones",
  summary:
    "Un enlace que se comparte sin título ni imagen y un sitemap con borradores: la metadata de Next.js como ficha de catálogo (estática, generada, fusión superficial, plantillas, metadataBase), sitemap, robots e imágenes OG, y qué hacen por ti Image, Font, Script y Link (con prefetch) sin repetir la teoría de Core Web Vitals.",
  concepts: ["next.metadata-seo", "next.optimizaciones"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "cgq_HsDduSQ",
      title: "NextJS 16 SEO Crash Course - Metadata, Robots, Sitemap, OpenGraph...",
      channel: "PedroTech",
      lang: "en",
      focus: "Repaso de Metadata, robots, sitemap y OpenGraph en Next.js 16; no cubre las optimizaciones de imágenes y fuentes.",
    },
  ],
  sources: [
    { title: "Next.js: Metadata and OG images", url: "https://nextjs.org/docs/app/getting-started/metadata-and-og-images" },
    { title: "Next.js: generateMetadata", url: "https://nextjs.org/docs/app/api-reference/functions/generate-metadata" },
    { title: "Next.js: sitemap.xml", url: "https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap" },
    { title: "Next.js: robots.txt", url: "https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots" },
    { title: "Next.js: opengraph-image y twitter-image", url: "https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image" },
    { title: "Next.js: JSON-LD", url: "https://nextjs.org/docs/app/guides/json-ld" },
    { title: "Next.js: Image Optimization", url: "https://nextjs.org/docs/app/getting-started/images" },
    { title: "Next.js: Image component", url: "https://nextjs.org/docs/app/api-reference/components/image" },
    { title: "Next.js: Font Optimization", url: "https://nextjs.org/docs/app/getting-started/fonts" },
    { title: "Next.js: Script component", url: "https://nextjs.org/docs/app/api-reference/components/script" },
    { title: "Next.js: Scripts (guía)", url: "https://nextjs.org/docs/app/guides/scripts" },
    { title: "Next.js: Link component", url: "https://nextjs.org/docs/app/api-reference/components/link" },
    { title: "Next.js: Prefetching", url: "https://nextjs.org/docs/app/guides/prefetching" },
    { title: "sitemaps.org: Sitemap protocol", url: "https://www.sitemaps.org/protocol.html" },
    { title: "Google Search Central: Introduction to robots.txt", url: "https://developers.google.com/search/docs/crawling-indexing/robots/intro" },
    { title: "Google Search Central: Block Search indexing with noindex", url: "https://developers.google.com/search/docs/crawling-indexing/block-indexing" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
