import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const estadoDelServidorYQueries: LessonDef = {
  id: "estado-del-servidor/estado-del-servidor-y-queries",
  moduleId: "m16",
  slug: "estado-del-servidor-y-queries",
  title: "Estado del servidor y queries",
  summary:
    "Un perfil que muestra al cliente anterior y repite tres peticiones iguales: por qué los datos remotos son una copia que necesita caché y no un useState con un efecto, qué hace useQuery, la query key como identidad y dependencia, los ejes status y fetchStatus y por qué un 500 no es un error para fetch.",
  concepts: ["query.por-que", "query.queries"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "_EuPZrr3faU",
      title: "TanStack React Query v5 - Full Guide (Setup, Mutations, Infinite Loading, Optimistic Updates)",
      channel: "Coding in Flow",
      lang: "en",
      focus: "Cómo se declara una query con useQuery en TanStack Query v5 y cómo se configura el cliente; el título anuncia el paso a paso de la configuración inicial.",
    },
  ],
  sources: [
    { title: "TanStack Query: Overview", url: "https://tanstack.com/query/latest/docs/framework/react/overview" },
    { title: "TanStack Query: Installation", url: "https://tanstack.com/query/latest/docs/framework/react/installation" },
    { title: "TanStack Query: Queries", url: "https://tanstack.com/query/latest/docs/framework/react/guides/queries" },
    { title: "TanStack Query: Query Keys", url: "https://tanstack.com/query/latest/docs/framework/react/guides/query-keys" },
    { title: "TanStack Query: Query Functions", url: "https://tanstack.com/query/latest/docs/framework/react/guides/query-functions" },
    { title: "TanStack Query: Important Defaults", url: "https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults" },
    { title: "TanStack Query: useQuery (referencia)", url: "https://tanstack.com/query/latest/docs/framework/react/reference/useQuery" },
    { title: "TanStack Query: Migrating to v5", url: "https://tanstack.com/query/latest/docs/framework/react/guides/migrating-to-v5" },
    { title: "React: You Might Not Need an Effect", url: "https://react.dev/learn/you-might-not-need-an-effect" },
    { title: "MDN: Window.fetch()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { "@tanstack/react-query": "5.108.9", react: "19.3.0", typescript: "5.9.3", node: "22" },
  },
};
