import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const loadersActionsYRutasProtegidas: LessonDef = {
  id: "routing/loaders-actions-y-rutas-protegidas",
  moduleId: "m15",
  slug: "loaders-actions-y-rutas-protegidas",
  title: "Loaders, actions y rutas protegidas",
  summary:
    "Un panel que parpadea, una lista que no se actualiza y una API abierta: React Router en modo datos (loaders en paralelo, actions, revalidación, fetchers), redirecciones y middleware, y por qué la protección real de una ruta está en el servidor y la del cliente es solo experiencia de usuario.",
  concepts: ["routing.loaders-actions", "routing.proteccion"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "waI5CDisiuM",
      title: "React Router V7 FullStack CRUD Tutorial | Learn Routing, Loaders, Actions...",
      channel: "PedroTech",
      lang: "en",
      focus: "Tutorial de React Router v7 que incluye loaders y actions.",
    },
    {
      youtubeId: "pw8FAg07kdo",
      title: "React Router 7 Tutorial (framework mode)",
      channel: "Remix",
      lang: "en",
      focus: "Tutorial de React Router 7 en modo framework, del equipo de Remix.",
    },
  ],
  sources: [
    { title: "React Router: modos (declarativo, datos y framework)", url: "https://reactrouter.com/start/modes" },
    { title: "React Router: Data Loading (modo datos)", url: "https://reactrouter.com/start/data/data-loading" },
    { title: "React Router: Actions (modo datos)", url: "https://reactrouter.com/start/data/actions" },
    { title: "React Router: Route Object", url: "https://reactrouter.com/start/data/route-object" },
    { title: "React Router: Middleware", url: "https://reactrouter.com/how-to/middleware" },
    { title: "React Router: redirect", url: "https://reactrouter.com/api/utils/redirect" },
    { title: "React Router: Form Validation", url: "https://reactrouter.com/how-to/form-validation" },
    { title: "React Router: Race Conditions", url: "https://reactrouter.com/explanation/race-conditions" },
    { title: "React Router: State Management", url: "https://reactrouter.com/explanation/state-management" },
    { title: "TanStack Router: Authenticated Routes", url: "https://tanstack.com/router/latest/docs/framework/react/guide/authenticated-routes" },
    { title: "MDN: Request.formData()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Request/formData" },
    { title: "MDN: 401 Unauthorized", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401" },
    { title: "MDN: 403 Forbidden", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403" },
    { title: "OWASP: Unvalidated Redirects and Forwards Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { "react-router": "8.5.5", react: "19.3", node: "22" } },
};
