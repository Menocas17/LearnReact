import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const observerYFactory: LessonDef = {
  id: "funcional-y-patrones/observer-y-factory",
  moduleId: "m06",
  slug: "observer-y-factory",
  title: "Observer y factory: la base de los stores",
  summary:
    "Un contador del carrito que no se entera de nada y un oyente que se acumula en cada visita: suscripciones y desuscripción, EventTarget, fugas, módulos y factories con closures frente a clases, y cómo todo eso es lo que hay dentro de Redux, Zustand y useSyncExternalStore.",
  concepts: ["patrones.observer", "patrones.modulo-factory"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "3PUVr8jFMGg",
      title: "Observer Design Pattern - Beau teaches JavaScript",
      channel: "freeCodeCamp.org",
      lang: "en",
      focus: "Introducción al patrón Observer; relaciónalo con la suscripción a eventos de la lección.",
    },
    {
      youtubeId: "T-xfEbDORng",
      title: "Observer Design Pattern in Javascript | Design Patterns Tutorial",
      channel: "dcode",
      lang: "en",
      focus: "Otra explicación del patrón Observer; compara cómo se suscriben y notifican los observadores.",
    },
  ],
  sources: [
    {
      title: "MDN: EventTarget.addEventListener() (once, signal, duplicados)",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener",
    },
    {
      title: "MDN: EventTarget",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/EventTarget",
    },
    {
      title: "Node.js: events (EventEmitter, EventTarget y límite de oyentes)",
      url: "https://nodejs.org/docs/latest-v22.x/api/events.html",
    },
    {
      title: "MDN: Set.prototype.forEach()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/forEach",
    },
    {
      title: "MDN: Closures (módulo y estado privado)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Closures",
    },
    {
      title: "MDN: Private elements (#privado)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Private_elements",
    },
    {
      title: "MDN: Módulos de JavaScript",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules",
    },
    {
      title: "react.dev: useSyncExternalStore",
      url: "https://es.react.dev/reference/react/useSyncExternalStore",
    },
    {
      title: "react.dev: Sincronizar con Efectos (limpieza)",
      url: "https://es.react.dev/learn/synchronizing-with-effects",
    },
    { title: "Redux: API de la store (subscribe)", url: "https://redux.js.org/api/store" },
    { title: "Zustand (repositorio oficial)", url: "https://github.com/pmndrs/zustand" },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", react: "19.3" } },
};
