import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reactRouterFrameworkYTanstackStart: LessonDef = {
  id: "otros-frameworks/react-router-framework-y-tanstack-start",
  moduleId: "m23",
  slug: "react-router-framework-y-tanstack-start",
  title: "React Router (framework) y TanStack Start",
  summary:
    "Un catálogo que llega vacío a buscadores y redes: React Router en modo framework (antes Remix: loaders y actions en el servidor, `.data`, prerender y SPA) y TanStack Start (loaders isomórficos y server functions), qué viaja al navegador en cada uno y dónde pones los secretos.",
  concepts: ["fw.react-router-framework", "fw.tanstack-start"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "pw8FAg07kdo",
      title: "React Router 7 Tutorial (framework mode)",
      channel: "Remix",
      lang: "en",
      focus: "Tutorial oficial de React Router 7 en modo framework.",
    },
    {
      youtubeId: "1fUBWAETmkk",
      title: "TanStack Start in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Resumen rápido de TanStack Start.",
    },
  ],
  sources: [
    { title: "React Router: Picking a Mode", url: "https://reactrouter.com/start/modes" },
    { title: "React Router: Data Loading (framework mode)", url: "https://reactrouter.com/start/framework/data-loading" },
    { title: "React Router: Actions (framework mode)", url: "https://reactrouter.com/start/framework/actions" },
    { title: "React Router: Rendering Strategies", url: "https://reactrouter.com/start/framework/rendering" },
    { title: "React Router: Single Page App (SPA) mode", url: "https://reactrouter.com/how-to/spa" },
    { title: "React Router: Middleware", url: "https://reactrouter.com/how-to/middleware" },
    { title: "React Router: Upgrading from Remix", url: "https://reactrouter.com/upgrading/remix" },
    { title: "React Router: Updating from v7", url: "https://reactrouter.com/upgrading/v7" },
    { title: "TanStack Start: Overview", url: "https://tanstack.com/start/latest/docs/framework/react/overview" },
    { title: "TanStack Start: Build from scratch", url: "https://tanstack.com/start/latest/docs/framework/react/build-from-scratch" },
    { title: "TanStack Start: Server Functions", url: "https://tanstack.com/start/latest/docs/framework/react/guide/server-functions" },
    { title: "TanStack Start: Execution Model", url: "https://tanstack.com/start/latest/docs/framework/react/guide/execution-model" },
    { title: "MDN: FormData.get()", url: "https://developer.mozilla.org/en-US/docs/Web/API/FormData/get" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      "react-router": "8.5.5",
      "@tanstack/react-start": "1.170.3",
      "@tanstack/react-router": "1.172.1",
      vite: "8.4.6",
      typescript: "5.9.3",
      node: "22",
    },
  },
};
