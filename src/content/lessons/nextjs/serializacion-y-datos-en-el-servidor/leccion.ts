import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const serializacionYDatosEnElServidor: LessonDef = {
  id: "nextjs/serializacion-y-datos-en-el-servidor",
  moduleId: "m21",
  slug: "serializacion-y-datos-en-el-servidor",
  title: "Qué cruza la frontera y datos en el servidor",
  summary:
    "Un componente que filtra un hash al navegador y una página lenta que pide los datos con useEffect: qué props pueden cruzar de servidor a cliente (y qué viaja entero), cómo pasar Server Components como children, y cómo obtener datos en un Server Component sin useEffect (await, peticiones en paralelo, memoización por render, Suspense).",
  concepts: ["next.serializacion", "next.data-fetching"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "VIwWgV3Lc6s",
      title: "React Server Components: A Comprehensive Breakdown",
      channel: "Theo - t3․gg",
      lang: "en",
      focus: "Desglose de React Server Components: fíjate en qué se serializa y envía al cliente; tiene tono de opinión, contrástalo con la lección.",
    },
  ],
  sources: [
    { title: "React: 'use client' (tipos serializables)", url: "https://react.dev/reference/rsc/use-client" },
    { title: "React: Server Components", url: "https://react.dev/reference/rsc/server-components" },
    { title: "React: use", url: "https://react.dev/reference/react/use" },
    { title: "React: cache", url: "https://react.dev/reference/react/cache" },
    { title: "Next.js: Fetching Data", url: "https://nextjs.org/docs/app/getting-started/fetching-data" },
    { title: "Next.js: Server and Client Components", url: "https://nextjs.org/docs/app/getting-started/server-and-client-components" },
    { title: "Next.js: The Server and Client Boundary", url: "https://nextjs.org/docs/app/guides/server-and-client-boundary" },
    { title: "Next.js: Data Security", url: "https://nextjs.org/docs/app/guides/data-security" },
    { title: "Next.js: fetch (memoization)", url: "https://nextjs.org/docs/app/api-reference/functions/fetch" },
    { title: "MDN: JSON.stringify()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify" },
    { title: "MDN: Promise.all()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
