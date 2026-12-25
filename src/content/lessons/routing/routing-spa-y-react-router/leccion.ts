import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const routingSpaYReactRouter: LessonDef = {
  id: "routing/routing-spa-y-react-router",
  moduleId: "m15",
  slug: "routing-spa-y-react-router",
  title: "Routing en una SPA y React Router",
  summary:
    "Un enlace compartido que da 404 y un Atrás que te saca de la app: cómo la History API cambia la URL sin recargar, cómo un router intercepta clics y escucha popstate, y cómo React Router 8 declara rutas anidadas, layouts, params y navegación.",
  concepts: ["routing.spa", "routing.react-router"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "h7MTWLv3xvw",
      title: "React Router V7 Tutorial - Routing, Nested Routes, Data Loading, Layouts...",
      channel: "PedroTech",
      lang: "en",
      focus: "Rutas, rutas anidadas y layouts con React Router v7.",
    },
    {
      youtubeId: "NVuxUktUvxc",
      title: "React Router 7 is amazing - despite it's confusing docs!",
      channel: "Maximilian Schwarzmüller",
      lang: "en",
      focus: "Visión general de React Router 7.",
    },
  ],
  sources: [
    { title: "MDN: History API", url: "https://developer.mozilla.org/en-US/docs/Web/API/History_API" },
    { title: "MDN: History.pushState()", url: "https://developer.mozilla.org/en-US/docs/Web/API/History/pushState" },
    { title: "MDN: evento popstate", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/popstate_event" },
    { title: "React Router: Picking a Mode", url: "https://reactrouter.com/start/modes" },
    { title: "React Router: modo declarativo, instalación", url: "https://reactrouter.com/start/declarative/installation" },
    { title: "React Router: modo declarativo, routing", url: "https://reactrouter.com/start/declarative/routing" },
    { title: "React Router: modo declarativo, navegación", url: "https://reactrouter.com/start/declarative/navigating" },
    { title: "React Router: modo data, routing", url: "https://reactrouter.com/start/data/routing" },
    { title: "React Router: componente Link", url: "https://reactrouter.com/api/components/Link" },
    { title: "React Router: componente NavLink", url: "https://reactrouter.com/api/components/NavLink" },
    { title: "React Router: accesibilidad", url: "https://reactrouter.com/how-to/accessibility" },
    { title: "React Router: actualizar de v7 a v8", url: "https://reactrouter.com/upgrading/v7" },
  ],
  reviewed: { date: "2026-12-24", versions: { "react-router": "8.5.5", React: "19.3", TypeScript: "5.9.3", Node: "22" } },
};
