import type { LessonDef } from "@/content/types";
import { contador, debounce, handlersBucle, memoize, miniStore, once } from "./ejercicios";
import { preguntas } from "./preguntas";

export const closures: LessonDef = {
  id: "js-profundo/closures",
  moduleId: "m03",
  slug: "closures",
  title: "Closures",
  summary:
    "Un contador que se queda en 1 te lleva al scope léxico y a los closures: funciones que guardan la llave del entorno donde nacieron, y por qué cada render de React tiene el suyo.",
  concepts: ["js.closures", "react.stale-closures"],
  minutes: 70,
  questions: preguntas,
  exercises: [once, handlersBucle, memoize, debounce, contador, miniStore],
  videos: [
    {
      youtubeId: "xa8lhVwQBw4",
      title: "CLOSURES en JavaScript: Qué son y cómo funcionan",
      channel: "Carlos Azaustre - AprendiendoDEV",
      lang: "es",
      focus: "Cómo la función interna conserva acceso a las variables de la externa cuando esta ya terminó.",
    },
    {
      youtubeId: "3a0I8ICR1Vg",
      title: "Learn Closures In 7 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Repaso rápido con ejemplos; fíjate en cómo cada llamada crea un entorno nuevo.",
    },
    {
      youtubeId: "wCZkmeEsRmI",
      title: "Curso de  JavaScript - Closures (Funciones Closure)",
      channel: "ProCode Tv",
      lang: "es",
      focus: "Un curso en español dedicado a closures; úsalo como segunda explicación y compárala con la imagen de las habitaciones.",
    },
    {
      youtubeId: "ubS-ejTrSRc",
      title: "3 Ejemplos REALES de Closures en JavaScript",
      channel: "hdeleon.net",
      lang: "es",
      focus: "Ejemplos de uso real de closures; busca en ellos el estado privado y las funciones fábrica de la lección.",
    },
  ],
  sources: [
    { title: "MDN: Closures", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Guide/Closures" },
    { title: "react.dev: El estado como una instantánea", url: "https://es.react.dev/learn/state-as-a-snapshot" },
    { title: "Brendan Eich: Popularity (2008)", url: "https://brendaneich.com/2008/04/popularity/" },
    { title: "Wirfs-Brock y Eich: JavaScript: The First 20 Years (HOPL 2020)", url: "https://dl.acm.org/doi/10.1145/3386327" },
    { title: "react.dev: Actualizar el estado basándote en el anterior", url: "https://es.react.dev/reference/react/useState#updating-state-based-on-the-previous-state" },
  ],
  reviewed: { date: "2026-12-17", versions: { react: "19.3", node: "22" } },
};
