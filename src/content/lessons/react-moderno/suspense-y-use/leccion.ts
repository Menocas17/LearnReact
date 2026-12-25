import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const suspenseYUse: LessonDef = {
  id: "react-moderno/suspense-y-use",
  moduleId: "m12",
  slug: "suspense-y-use",
  title: "Suspense y use()",
  summary:
    "Una ficha que tapa toda la pantalla con un spinner y otra que no termina de cargar nunca: qué es suspender, qué límite muestra su fallback (una persiana con cartel), cómo leer promesas y contexto con `use`, por qué la promesa tiene que ser la misma entre renders y dónde se manejan los errores.",
  concepts: ["react.suspense", "react.use"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "t6MeFVF3V9I",
      title: "Warning: React 19's use Hook Can Impact App Performance",
      channel: "Jack Herrington",
      lang: "en",
      focus: "Sobre el hook use de React 19 y su efecto en el rendimiento; fíjate en las advertencias de uso con promesas.",
    },
    {
      youtubeId: "UUW4xS05Y6s",
      title: "New React 19 use hook–deep dive",
      channel: "Tom Dohnal",
      lang: "en",
      focus: "Análisis a fondo del hook use de React 19; relaciónalo con Suspense y la lectura de promesas.",
    },
  ],
  sources: [
    { title: "React: <Suspense>", url: "https://react.dev/reference/react/Suspense" },
    { title: "React: use", url: "https://react.dev/reference/react/use" },
    { title: "React: lazy", url: "https://react.dev/reference/react/lazy" },
    {
      title: "React: Component (capturar errores de render con un error boundary)",
      url: "https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary",
    },
    { title: "React v19 (use y Actions)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "React: CHANGELOG", url: "https://github.com/facebook/react/blob/main/CHANGELOG.md" },
    {
      title: "MDN: Promise.resolve()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/resolve",
    },
    {
      title: "TypeScript Handbook: Narrowing (discriminated unions)",
      url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
