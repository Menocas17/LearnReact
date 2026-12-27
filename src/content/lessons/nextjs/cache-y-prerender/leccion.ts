import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cacheYPrerender: LessonDef = {
  id: "nextjs/cache-y-prerender",
  moduleId: "m21",
  slug: "cache-y-prerender",
  title: "Caché y prerender",
  summary:
    "Un precio que no cambia durante una hora y un build que se rompe al activar Cache Components: una imprenta de formularios (static shell, casillas en blanco con `<Suspense>`, impresos con fecha de caducidad y etiquetas). `use cache` y su clave, `cacheLife` (stale, revalidate, expire, perfiles y cachés demasiado cortas), `cacheTag` y las cuatro formas de invalidar (`updateTag`, `revalidateTag`, `revalidatePath`, `refresh`), todo verificado con `next build` real.",
  concepts: ["next.cache", "next.prerender"],
  minutes: 90,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "Bk0ZAi2aV5w",
      title: "Hands On: How To Migrate To Next.js 16 and \"Use Cache”",
      channel: "Vercel",
      lang: "en",
      focus: "Demostración práctica de \"use cache\" y la migración a Next.js 16; relaciónalo con lo determinista que se cachea en esta lección.",
    },
  ],
  sources: [
    { title: "Next.js: Caching (Cache Components)", url: "https://nextjs.org/docs/app/getting-started/caching" },
    { title: "Next.js: directiva use cache", url: "https://nextjs.org/docs/app/api-reference/directives/use-cache" },
    { title: "Next.js: cacheLife", url: "https://nextjs.org/docs/app/api-reference/functions/cacheLife" },
    { title: "Next.js: cacheTag", url: "https://nextjs.org/docs/app/api-reference/functions/cacheTag" },
    { title: "Next.js: updateTag", url: "https://nextjs.org/docs/app/api-reference/functions/updateTag" },
    { title: "Next.js: revalidateTag", url: "https://nextjs.org/docs/app/api-reference/functions/revalidateTag" },
    { title: "Next.js: revalidatePath", url: "https://nextjs.org/docs/app/api-reference/functions/revalidatePath" },
    { title: "Next.js: refresh", url: "https://nextjs.org/docs/app/api-reference/functions/refresh" },
    { title: "Next.js: connection", url: "https://nextjs.org/docs/app/api-reference/functions/connection" },
    { title: "Next.js: Revalidating", url: "https://nextjs.org/docs/app/getting-started/revalidating" },
    { title: "Next.js: How revalidation works", url: "https://nextjs.org/docs/app/guides/how-revalidation-works" },
    { title: "Next.js: Optimizing the static shell", url: "https://nextjs.org/docs/app/guides/optimizing-the-static-shell" },
    { title: "Next.js: opción cacheComponents", url: "https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents" },
    { title: "Next.js: error blocking-prerender-dynamic", url: "https://nextjs.org/docs/messages/blocking-prerender-dynamic" },
    { title: "Next.js: error blocking-prerender-random", url: "https://nextjs.org/docs/messages/blocking-prerender-random" },
    { title: "Next.js: error next-request-in-use-cache", url: "https://nextjs.org/docs/messages/next-request-in-use-cache" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
