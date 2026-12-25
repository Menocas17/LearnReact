import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const errorBoundariesYPortals: LessonDef = {
  id: "react-a-fondo/error-boundaries-y-portals",
  moduleId: "m11",
  slug: "error-boundaries-y-portals",
  title: "Error boundaries y portals",
  summary:
    "Una pantalla en blanco por un campo vacío y un modal cortado que cierra su tarjeta: el árbol de React frente al del DOM, qué captura (y qué no) un error boundary, por qué es una clase, onCaughtError/onUncaughtError y cómo un portal cambia el DOM pero no los eventos ni el contexto.",
  concepts: ["react.error-boundaries", "react.portals"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "OQQAv8t3bfc",
      title: "Error Handling in React (Complete Tutorial)",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "Cómo capturar errores de render con error boundaries; fíjate en qué errores no capturan.",
    },
    {
      youtubeId: "LyLa7dU5tp8",
      title: "Learn React Portal In 12 Minutes By Building A Modal",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "createPortal con un modal; fíjate en que el árbol de React no cambia aunque el DOM sí.",
    },
  ],
  sources: [
    { title: "react.dev: Component (Error boundaries)", url: "https://react.dev/reference/react/Component" },
    { title: "react.dev: createPortal", url: "https://react.dev/reference/react-dom/createPortal" },
    { title: "react.dev: createRoot (onCaughtError, onUncaughtError, onRecoverableError)", url: "https://react.dev/reference/react-dom/client/createRoot" },
    { title: "react.dev: React v19 (Better error reporting)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "React blog: React v16.0 (error boundaries y portals)", url: "https://legacy.reactjs.org/blog/2017/09/26/react-v16.0.html" },
    { title: "React blog: React v16.6 (getDerivedStateFromError, memo)", url: "https://legacy.reactjs.org/blog/2018/10/23/react-v-16-6.html" },
    { title: "MDN: EventTarget.addEventListener()", url: "https://developer.mozilla.org/es/docs/Web/API/EventTarget/addEventListener" },
    { title: "WAI-ARIA Authoring Practices: Dialog (Modal) Pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
