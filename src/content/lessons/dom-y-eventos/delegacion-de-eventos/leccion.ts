import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const delegacionDeEventos: LessonDef = {
  id: "dom-y-eventos/delegacion-de-eventos",
  moduleId: "m04",
  slug: "delegacion-de-eventos",
  title: "Delegación de eventos",
  summary:
    "Una tabla de 500 filas que va lenta y cuyas filas nuevas no responden: un solo escucha en el padre, event.target frente a closest, límites con contains, atributos data-* y por qué React ya delega por ti.",
  concepts: ["dom.delegacion"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "aZ3JWv0ofuA",
      title: "Event Delegation in JavaScript, Simplified",
      channel: "Deeecode",
      lang: "en",
      focus: "La idea de un único escucha en el padre.",
    },
    {
      youtubeId: "mXTEVCg60zM",
      title: "Event Delegation in JavaScript Explained in 5 Minutes",
      channel: "5-Minute Web Dev",
      lang: "en",
      focus: "Repaso corto de la delegación; fíjate en cómo identifica el elemento y compáralo con closest.",
    },
  ],
  sources: [
    {
      title: "MDN: Flujo de eventos (captura y burbujeo)",
      url: "https://developer.mozilla.org/es/docs/Learn_web_development/Core/Scripting/Event_bubbling",
    },
    {
      title: "MDN: Element.closest()",
      url: "https://developer.mozilla.org/es/docs/Web/API/Element/closest",
    },
    {
      title: "MDN: Usar atributos de datos",
      url: "https://developer.mozilla.org/es/docs/Web/HTML/How_to/Use_data_attributes",
    },
    {
      title: "MDN: Node.contains()",
      url: "https://developer.mozilla.org/es/docs/Web/API/Node/contains",
    },
    {
      title: "MDN: Evento focusin",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Element/focusin_event",
    },
    {
      title: "react.dev: Responder a eventos",
      url: "https://es.react.dev/learn/responding-to-events",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
