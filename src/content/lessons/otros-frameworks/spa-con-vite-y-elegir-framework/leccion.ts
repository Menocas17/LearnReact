import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const spaConViteYElegirFramework: LessonDef = {
  id: "otros-frameworks/spa-con-vite-y-elegir-framework",
  moduleId: "m23",
  slug: "spa-con-vite-y-elegir-framework",
  title: "SPA con Vite y cómo elegir framework",
  summary:
    "Un panel interno y una web pública con las mismas dudas: qué te da y qué te deja por decidir una SPA con Vite (variables VITE_, fallback de rutas, HTML inicial vacío) y cuatro criterios para elegir, sin bandos: renderizado, datos, despliegue y equipo, con lo que dicen las documentaciones oficiales de Next.js, React Router y TanStack Start.",
  concepts: ["fw.vite-spa", "fw.elegir"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "KCrXgy8qtjM",
      title: "Vite in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Qué hace Vite y por qué es rápido; no cubre cómo elegir framework.",
    },
  ],
  sources: [
    { title: "Vite: Getting Started", url: "https://vite.dev/guide/" },
    { title: "Vite: Env Variables and Modes", url: "https://vite.dev/guide/env-and-mode" },
    { title: "Vite: Deploying a Static Site", url: "https://vite.dev/guide/static-deploy" },
    { title: "React: Creating a React App", url: "https://react.dev/learn/creating-a-react-app" },
    { title: "React: Build a React app from Scratch", url: "https://react.dev/learn/build-a-react-app-from-scratch" },
    { title: "React Router: Modes", url: "https://reactrouter.com/start/modes" },
    { title: "React Router: Single Page App (SPA)", url: "https://reactrouter.com/how-to/spa" },
    { title: "Next.js: How to build single-page applications", url: "https://nextjs.org/docs/app/guides/single-page-applications" },
    { title: "Next.js: Static Exports", url: "https://nextjs.org/docs/app/guides/static-exports" },
    { title: "Next.js: Deploying", url: "https://nextjs.org/docs/app/getting-started/deploying" },
    { title: "TanStack Start: Overview", url: "https://tanstack.com/start/latest/docs/framework/react/overview" },
  ],
  reviewed: { date: "2026-12-24", versions: { vite: "8.4.6", react: "19.3.0", next: "16.4.6", node: "22" } },
};
