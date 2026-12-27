import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const routeHandlersYProxy: LessonDef = {
  id: "nextjs/route-handlers-y-proxy",
  moduleId: "m21",
  slug: "route-handlers-y-proxy",
  title: "Route Handlers y Proxy",
  summary:
    "Un CSV de facturas que se descarga sin sesión aunque hay un proxy: los Route Handlers como ventanillas HTTP sobre Request y Response (métodos, params como promesa, caché con Cache Components), el proxy como recepción que solo vigila las puertas de su matcher, y por qué la autorización real vive junto a los datos.",
  concepts: ["next.route-handlers", "next.proxy"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "27Uj6BeIDV0",
      title: "Next.js 15 Tutorial - 35 - Route Handlers",
      channel: "Codevolution",
      lang: "en",
      focus: "Route Handlers en el App Router (Next.js 15); no cubre proxy.",
    },
  ],
  sources: [
    { title: "Next.js: Route Handlers (guía)", url: "https://nextjs.org/docs/app/getting-started/route-handlers" },
    { title: "Next.js: route.js (referencia)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/route" },
    { title: "Next.js: Proxy (guía)", url: "https://nextjs.org/docs/app/getting-started/proxy" },
    { title: "Next.js: proxy.js (referencia)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/proxy" },
    { title: "Next.js: Backend for Frontend", url: "https://nextjs.org/docs/app/guides/backend-for-frontend" },
    { title: "Next.js: Authentication", url: "https://nextjs.org/docs/app/guides/authentication" },
    { title: "Next.js: Data Security", url: "https://nextjs.org/docs/app/guides/data-security" },
    { title: "Vercel: Postmortem on Next.js Middleware bypass", url: "https://vercel.com/blog/postmortem-on-next-js-middleware-bypass" },
    { title: "MDN: Request", url: "https://developer.mozilla.org/en-US/docs/Web/API/Request" },
    { title: "MDN: Response", url: "https://developer.mozilla.org/en-US/docs/Web/API/Response" },
    { title: "MDN: Headers", url: "https://developer.mozilla.org/en-US/docs/Web/API/Headers" },
    { title: "MDN: URLSearchParams", url: "https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
