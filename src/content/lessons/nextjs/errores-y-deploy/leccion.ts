import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const erroresYDeploy: LessonDef = {
  id: "nextjs/errores-y-deploy",
  moduleId: "m21",
  slug: "errores-y-deploy",
  title: "Errores, not-found y despliegue",
  summary:
    "Un post inexistente que enseña una pantalla genérica y una imagen promovida de staging que llama a la API equivocada: error.tsx y not-found como mamparos por segmento (qué envuelven y qué no, errores esperados frente a excepciones, digest y códigos de estado) y el despliegue de Next.js (Node, Docker, exportación estática, adaptadores como Vercel) con las variables de entorno de build y de ejecución.",
  concepts: ["next.errores", "next.deploy"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "fWV5WPSbgdg",
      title: "Next.js 15 Tutorial - 25 - Error Handling",
      channel: "Codevolution",
      lang: "en",
      focus: "Cubre solo la parte de manejo de errores (error.js); el despliegue no se trata en este video. Es de Next.js 15.",
    },
  ],
  sources: [
    { title: "Next.js: Error Handling", url: "https://nextjs.org/docs/app/getting-started/error-handling" },
    { title: "Next.js: error.js", url: "https://nextjs.org/docs/app/api-reference/file-conventions/error" },
    { title: "Next.js: not-found.js", url: "https://nextjs.org/docs/app/api-reference/file-conventions/not-found" },
    { title: "Next.js: notFound()", url: "https://nextjs.org/docs/app/api-reference/functions/not-found" },
    { title: "Next.js: catchError()", url: "https://nextjs.org/docs/app/api-reference/functions/catchError" },
    { title: "Next.js: loading.js (códigos de estado)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/loading" },
    { title: "Next.js: Deploying", url: "https://nextjs.org/docs/app/getting-started/deploying" },
    { title: "Next.js: Self-hosting", url: "https://nextjs.org/docs/app/guides/self-hosting" },
    { title: "Next.js: Static Exports", url: "https://nextjs.org/docs/app/guides/static-exports" },
    { title: "Next.js: output", url: "https://nextjs.org/docs/app/api-reference/config/next-config-js/output" },
    { title: "Next.js: Environment Variables", url: "https://nextjs.org/docs/app/guides/environment-variables" },
    { title: "React: Error boundaries (Component)", url: "https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary" },
    { title: "Vercel: Environment variables", url: "https://vercel.com/docs/environment-variables" },
    { title: "Vercel: Next.js on Vercel", url: "https://vercel.com/docs/frameworks/full-stack/nextjs" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", node: "22", vercel: "docs a diciembre de 2026" } },
};
