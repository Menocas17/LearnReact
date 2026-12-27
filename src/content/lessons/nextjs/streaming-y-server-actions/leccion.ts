import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const streamingYServerActions: LessonDef = {
  id: "nextjs/streaming-y-server-actions",
  moduleId: "m21",
  slug: "streaming-y-server-actions",
  title: "Streaming y Server Actions",
  summary:
    "Un panel que tarda cuatro segundos en pintar algo y una acción que cualquiera puede invocar con curl: el servidor como una cocina que saca los platos según salen (static shell, `<Suspense>`, `loading.tsx`, empujar el `await` hacia abajo) y las Server Actions como una ventanilla que está en la calle (POST no confiable: autentica, valida y autoriza dentro; una sola ida y vuelta; redirect lanza; despacho secuencial).",
  concepts: ["next.streaming", "next.server-actions"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "2o5m1ovfl3c",
      title: "Loading UI with Next.js 13 and React Suspense",
      channel: "Vercel",
      lang: "en",
      focus: "Loading UI con Suspense y streaming; es de Next.js 13, así que fíjate en la idea y no en la sintaxis exacta. No cubre Server Actions.",
    },
  ],
  sources: [
    { title: "Next.js: guía de Streaming", url: "https://nextjs.org/docs/app/guides/streaming" },
    { title: "Next.js: loading.js", url: "https://nextjs.org/docs/app/api-reference/file-conventions/loading" },
    { title: "Next.js: Mutating Data (Server Functions y Server Actions)", url: "https://nextjs.org/docs/app/getting-started/mutating-data" },
    { title: "Next.js: Server Actions and Mutations", url: "https://nextjs.org/docs/app/guides/server-actions" },
    { title: "Next.js: Data Security", url: "https://nextjs.org/docs/app/guides/data-security" },
    { title: "Next.js: directiva 'use server'", url: "https://nextjs.org/docs/app/api-reference/directives/use-server" },
    { title: "Next.js: error blocking-prerender-dynamic", url: "https://nextjs.org/docs/messages/blocking-prerender-dynamic" },
    { title: "react.dev: <Suspense>", url: "https://react.dev/reference/react/Suspense" },
    { title: "react.dev: Server Functions", url: "https://react.dev/reference/rsc/server-functions" },
    { title: "react.dev: renderToReadableStream", url: "https://react.dev/reference/react-dom/server/renderToReadableStream" },
    { title: "MDN: FormData", url: "https://developer.mozilla.org/en-US/docs/Web/API/FormData" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
