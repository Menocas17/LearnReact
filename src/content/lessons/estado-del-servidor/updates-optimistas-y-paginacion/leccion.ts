import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const updatesOptimistasYPaginacion: LessonDef = {
  id: "estado-del-servidor/updates-optimistas-y-paginacion",
  moduleId: "m16",
  slug: "updates-optimistas-y-paginacion",
  title: "Updates optimistas y paginación",
  summary:
    "Una casilla que tarda en marcarse y una lista que parpadea al cambiar de página: la caché como pizarra de la sala (snapshot, cancelQueries, rollback, invalidate) y las páginas como bandejas con cursor (useInfiniteQuery, hasNextPage, keepPreviousData).",
  concepts: ["query.optimistic", "query.paginacion-infinita"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "_EuPZrr3faU",
      title: "TanStack React Query v5 - Full Guide (Setup, Mutations, Infinite Loading, Optimistic Updates)",
      channel: "Coding in Flow",
      lang: "en",
      focus: "El título menciona updates optimistas y carga infinita con TanStack Query v5; fíjate en cómo se revierte el estado si la mutación falla.",
    },
    {
      youtubeId: "Ew7sjJs16Qw",
      title: "Pagination React Query | Tanstack Query v5",
      channel: "Do Some Coding",
      lang: "en",
      focus: "Paginación con TanStack Query v5 según el título; compara su enfoque con el de la lección.",
    },
  ],
  sources: [
    { title: "TanStack Query: Optimistic Updates", url: "https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates" },
    { title: "TanStack Query: Query Invalidation", url: "https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation" },
    { title: "TanStack Query: Infinite Queries", url: "https://tanstack.com/query/latest/docs/framework/react/guides/infinite-queries" },
    { title: "TanStack Query: Paginated / Lagged Queries", url: "https://tanstack.com/query/latest/docs/framework/react/guides/paginated-queries" },
    { title: "TanStack Query: useMutation (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/useMutation" },
    { title: "TanStack Query: useInfiniteQuery (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/useInfiniteQuery" },
    { title: "react.dev: useOptimistic", url: "https://react.dev/reference/react/useOptimistic" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { "@tanstack/react-query": "5.108.9", react: "19", typescript: "5.9.3", node: "22" },
  },
};
