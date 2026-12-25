import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const noNecesitasUnEfectoYFetch: LessonDef = {
  id: "react-a-fondo/no-necesitas-un-efecto-y-fetch",
  moduleId: "m11",
  slug: "no-necesitas-un-efecto-y-fetch",
  title: "No necesitas un efecto, y cargar datos bien",
  summary:
    "Una ficha que parpadea y enseña datos del usuario anterior: calcular en el render en vez de copiar a estado, manejar en eventos lo que causa el usuario, reiniciar con key, y las condiciones de carrera al cargar datos en efectos (limpieza, AbortController) y por qué existen los mecanismos de datos con caché.",
  concepts: ["react.no-necesitas-efecto", "react.fetch-en-efectos"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "V1f8MOQiHRw",
      title: "You might not need useEffect() ...",
      channel: "Academind",
      lang: "en",
      focus: "Casos en que un efecto sobra; fíjate en qué se puede calcular durante el render o resolver en un manejador de eventos.",
    },
  ],
  sources: [
    { title: "React: You Might Not Need an Effect", url: "https://react.dev/learn/you-might-not-need-an-effect" },
    { title: "React: Synchronizing with Effects", url: "https://react.dev/learn/synchronizing-with-effects" },
    { title: "React: useEffect (referencia)", url: "https://react.dev/reference/react/useEffect" },
    { title: "React: Preserving and Resetting State", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { title: "MDN: AbortController", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController" },
    { title: "MDN: AbortSignal.reason", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/reason" },
    { title: "MDN: Window.fetch()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
