import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const observers: LessonDef = {
  id: "dom-y-eventos/observers",
  moduleId: "m04",
  slug: "observers",
  title: "Observers",
  summary:
    "Un listado con scroll infinito que se traba: en lugar de preguntar al navegador en cada scroll, te suscribes con IntersectionObserver, ResizeObserver y MutationObserver, recibes avisos por lotes y los cancelas con disconnect, igual que el cleanup de un efecto de React.",
  concepts: ["dom.observadores"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "2IbRtjez6ag",
      title: "Learn Intersection Observer In 15 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "IntersectionObserver con ejemplos de visibilidad y scroll infinito.",
    },
    {
      youtubeId: "M2c37drnnOA",
      title: "Learn Resize Observer In 5 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "ResizeObserver en un recorrido corto.",
    },
    {
      youtubeId: "Vn4gqGXACFE",
      title: "JavaScript - Detecting DOM Changes with MutationObserver",
      channel: "Azul Coding",
      lang: "en",
      focus: "Detectar cambios del DOM con MutationObserver.",
    },
  ],
  sources: [
    {
      title: "MDN: Intersection Observer API",
      url: "https://developer.mozilla.org/es/docs/Web/API/Intersection_Observer_API",
    },
    {
      title: "MDN: IntersectionObserver",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver",
    },
    {
      title: "MDN: ResizeObserver",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver",
    },
    {
      title: "MDN: MutationObserver",
      url: "https://developer.mozilla.org/es/docs/Web/API/MutationObserver",
    },
    {
      title: "MDN: Carga diferida (lazy loading)",
      url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/Lazy_loading",
    },
    {
      title: "react.dev: Sincronizar con efectos",
      url: "https://es.react.dev/learn/synchronizing-with-effects",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
