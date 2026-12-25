import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const prefetchSuspenseYSsr: LessonDef = {
  id: "estado-del-servidor/prefetch-suspense-y-ssr",
  moduleId: "m16",
  slug: "prefetch-suspense-y-ssr",
  title: "Prefetch, Suspense y SSR",
  summary:
    "Una ficha que llega vacía en el HTML y carga en cascada: precargar antes de que haga falta, useSuspenseQuery con Suspense y error boundaries, y el viaje de la caché del servidor al navegador (dehydrate, HydrationBoundary, staleTime) con la imagen de la cocina que envía el plato liofilizado.",
  concepts: ["query.prefetch-suspense"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "0YnABMEy6wY",
      title: "Build Next.js 14 Apps with Tanstack Query v5 - React Query Tutorial",
      channel: "Programming with Umair",
      lang: "en",
      focus: "Uso de TanStack Query v5 dentro de una app Next.js con App Router; fíjate en cómo se integra con el renderizado del servidor.",
    },
  ],
  sources: [
    { title: "TanStack Query: Prefetching & Router Integration", url: "https://tanstack.com/query/latest/docs/framework/react/guides/prefetching" },
    { title: "TanStack Query: Suspense", url: "https://tanstack.com/query/latest/docs/framework/react/guides/suspense" },
    { title: "TanStack Query: Server Rendering & Hydration", url: "https://tanstack.com/query/latest/docs/framework/react/guides/ssr" },
    { title: "TanStack Query: Advanced Server Rendering", url: "https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr" },
    { title: "TanStack Query: useSuspenseQuery (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/useSuspenseQuery" },
    { title: "TanStack Query: hydration (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/hydration" },
    { title: "react.dev: <Suspense>", url: "https://react.dev/reference/react/Suspense" },
    { title: "react.dev: startTransition", url: "https://react.dev/reference/react/startTransition" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { "@tanstack/react-query": "5.108.9", react: "19", typescript: "5.9.3", node: "22" },
  },
};
