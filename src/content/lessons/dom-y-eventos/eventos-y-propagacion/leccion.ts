import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const eventosYPropagacion: LessonDef = {
  id: "dom-y-eventos/eventos-y-propagacion",
  moduleId: "m04",
  slug: "eventos-y-propagacion",
  title: "Eventos y propagación",
  summary:
    "Un modal que se cierra solo: la portería de un edificio por la que baja y sube cada clic (captura, objetivo, burbujeo), target frente a currentTarget y la diferencia entre preventDefault y stopPropagation.",
  concepts: ["dom.eventos", "dom.propagacion"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "SZhifL_Gi1E",
      title: "JavaScript Event Bubbling and Capturing MADE SIMPLE!",
      channel: "The Code Creative",
      lang: "en",
      focus: "Burbujeo y captura en ejemplos; contrasta lo que ves con las tres fases de la lección.",
    },
  ],
  sources: [
    {
      title: "MDN: Introducción a eventos",
      url: "https://developer.mozilla.org/es/docs/Learn_web_development/Core/Scripting/Events",
    },
    {
      title: "MDN: EventTarget.addEventListener()",
      url: "https://developer.mozilla.org/es/docs/Web/API/EventTarget/addEventListener",
    },
    { title: "MDN: Event.preventDefault()", url: "https://developer.mozilla.org/es/docs/Web/API/Event/preventDefault" },
    {
      title: "MDN: Event.stopPropagation()",
      url: "https://developer.mozilla.org/es/docs/Web/API/Event/stopPropagation",
    },
    {
      title: "MDN: Flujo de eventos (captura y burbujeo)",
      url: "https://developer.mozilla.org/es/docs/Learn_web_development/Core/Scripting/Event_bubbling",
    },
    {
      title: "DOM Standard: Dispatching events",
      url: "https://dom.spec.whatwg.org/#dispatching-events",
    },
    {
      title: "react.dev: Responder a eventos",
      url: "https://es.react.dev/learn/responding-to-events",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
