import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const prototiposYClases: LessonDef = {
  id: "js-profundo/prototipos-y-clases",
  moduleId: "m03",
  slug: "prototipos-y-clases",
  title: "Prototipos y clases",
  summary:
    "Por qué JavaScript no tiene clases como Java: la cadena de prototipos heredada de Self, qué hace new, dónde vive cada miembro de una clase y cómo arreglar un error boundary que no reconoce sus propios errores.",
  concepts: ["js.prototipos", "js.clases"],
  minutes: 90,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "nS5FmAx4u_0",
      title: "Prototipos: la base de la POO en JavaScript | Curso JavaScript (22/164)",
      channel: "jonmircha",
      lang: "es",
      focus: "Cómo se escribían las \"clases\" antes de class con funciones constructoras y .prototype; compáralo con lo que hace class por debajo.",
    },
    {
      youtubeId: "GhJTy5-X3kA",
      title: "Understanding the JavaScript Prototype Chain",
      channel: "Steve Griffith - Prof3ssorSt3v3",
      lang: "en",
      focus: "Recorrido de la cadena en la consola del navegador: fíjate en cómo se sube eslabón a eslabón hasta Object.prototype y null.",
    },
    {
      youtubeId: "vFKso8a038Q",
      title: "Prototypes and Prototypal Inheritance - Javascript In Depth",
      channel: "Tech with Nader",
      lang: "en",
      focus: "Prototipos y herencia prototípica explicados en profundidad.",
    },
    {
      youtubeId: "xI0yBzTsqsI",
      title: "Why JavaScript Classes Are Actually Functions | Prototypal Inheritance Explained",
      channel: "Conner Ardman",
      lang: "en",
      focus: "Por qué una class es en el fondo una función y cómo se relaciona con los prototipos; conecta con la sección de azúcar sintáctico.",
    },
  ],
  sources: [
    {
      title: "Wirfs-Brock y Eich: JavaScript: The First 20 Years (HOPL 2020)",
      url: "https://doi.org/10.1145/3386327",
    },
    {
      title: "Chrome for Developers: #SmooshGate (por qué flatten se llama flat)",
      url: "https://developer.chrome.com/blog/smooshgate",
    },
    {
      title: "MDN: Herencia y la cadena de prototipos",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain",
    },
    {
      title: "MDN: Object.create()",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/create",
    },
    {
      title: "MDN: Object.getPrototypeOf()",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/getPrototypeOf",
    },
    {
      title: "MDN: Object.hasOwn()",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn",
    },
    { title: "MDN: Clases", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Classes" },
    {
      title: "MDN: Elementos privados",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Classes/Private_elements",
    },
    {
      title: "MDN: Error (tipos de error personalizados)",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Error",
    },
    {
      title: "react.dev: Capturar errores de renderizado con un Error Boundary",
      url: "https://es.react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary",
    },
  ],
  reviewed: { date: "2026-12-17", versions: { react: "19.3", node: "22" } },
};
