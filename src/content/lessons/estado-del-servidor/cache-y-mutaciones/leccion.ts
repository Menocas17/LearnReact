import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cacheYMutaciones: LessonDef = {
  id: "estado-del-servidor/cache-y-mutaciones",
  moduleId: "m16",
  slug: "cache-y-mutaciones",
  title: "Caché y mutaciones",
  summary:
    "Una lista que no se actualiza tras crear una tarea porque alguien puso staleTime infinito: los dos relojes de la caché (staleTime y gcTime), qué dispara una revalidación, la deduplicación de peticiones en vuelo, useMutation y cómo invalidar con invalidateQueries.",
  concepts: ["query.cache", "query.mutations"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "_EuPZrr3faU",
      title: "TanStack React Query v5 - Full Guide (Setup, Mutations, Infinite Loading, Optimistic Updates)",
      channel: "Coding in Flow",
      lang: "en",
      focus: "Según su título cubre mutaciones y actualización de caché con TanStack Query v5; fíjate en cómo se invalidan o actualizan las queries tras mutar.",
    },
  ],
  sources: [
    { title: "TanStack Query: Important Defaults", url: "https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults" },
    { title: "TanStack Query: Caching Examples", url: "https://tanstack.com/query/latest/docs/framework/react/guides/caching" },
    { title: "TanStack Query: useQuery (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/useQuery" },
    { title: "TanStack Query: Query Invalidation", url: "https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation" },
    { title: "TanStack Query: Mutations", url: "https://tanstack.com/query/latest/docs/framework/react/guides/mutations" },
    { title: "TanStack Query: Invalidations from Mutations", url: "https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations" },
    { title: "TanStack Query: Migrating to v5", url: "https://tanstack.com/query/latest/docs/framework/react/guides/migrating-to-v5" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { "@tanstack/react-query": "5.108.9", react: "19.3.0", typescript: "5.9.3", node: "22" },
  },
};
