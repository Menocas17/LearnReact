import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const searchParamsYTanstackRouter: LessonDef = {
  id: "routing/search-params-y-tanstack-router",
  moduleId: "m15",
  slug: "search-params-y-tanstack-router",
  title: "Search params y TanStack Router",
  summary:
    "Filtros que no sobreviven a una recarga: el estado compartible en la URL, las trampas de URLSearchParams y de setSearchParams en React Router, y TanStack Router con rutas y search params tipados y validados (validateSearch, loaderDeps) que distinguen lo que garantiza el compilador de lo que garantiza el código en ejecución.",
  concepts: ["routing.search-params", "routing.tanstack-router"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "s5VUDw7aOOQ",
      title: "Search Params in TanStack Router | Full Guide",
      channel: "Amin Mousavi",
      lang: "en",
      focus: "Guía completa de search params en TanStack Router.",
    },
    {
      youtubeId: "KcKkwF55Pes",
      title: "Tanstack Router in React (Complete Tutorial)",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "Tutorial completo de TanStack Router.",
    },
  ],
  sources: [
    { title: "React Router: useSearchParams", url: "https://reactrouter.com/api/hooks/useSearchParams" },
    { title: "React Router: State Management (URL Search Params)", url: "https://reactrouter.com/explanation/state-management" },
    { title: "React Router: Route Object (shouldRevalidate)", url: "https://reactrouter.com/start/data/route-object" },
    { title: "TanStack Router: Search Params", url: "https://tanstack.com/router/latest/docs/framework/react/guide/search-params" },
    { title: "TanStack Router: Data Loading (loaderDeps)", url: "https://tanstack.com/router/latest/docs/framework/react/guide/data-loading" },
    { title: "TanStack Router: Type Safety", url: "https://tanstack.com/router/latest/docs/framework/react/guide/type-safety" },
    { title: "TanStack Router: Overview", url: "https://tanstack.com/router/latest/docs/framework/react/overview" },
    { title: "MDN: URLSearchParams", url: "https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams" },
    { title: "MDN: URL", url: "https://developer.mozilla.org/en-US/docs/Web/API/URL" },
  ],
  reviewed: { date: "2026-12-24", versions: { "react-router": "8.5.5", "@tanstack/react-router": "1.172.1", zod: "4.6", typescript: "5.9.3", node: "22" } },
};
