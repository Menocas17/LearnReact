import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const funcionesPurasYOrdenSuperior: LessonDef = {
  id: "funcional-y-patrones/funciones-puras-y-orden-superior",
  moduleId: "m06",
  slug: "funciones-puras-y-orden-superior",
  title: "Funciones puras y de orden superior",
  summary:
    "Un carrito que añade cada artículo dos veces solo en desarrollo y un botón \"Ordenar\" que no hace nada: la receta pura, la mutación escondida en sort y en el spread, reducers y Strict Mode, y las funciones que reciben y devuelven funciones (map, filter, reduce, cierres).",
  concepts: ["fp.funciones-puras", "fp.orden-superior"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "vNKxWqMbNpY",
      title: "Pure and Higher Order Functions",
      channel: "Steve Griffith - Prof3ssorSt3v3",
      lang: "en",
      focus: "Introducción en inglés a funciones puras y de orden superior; compáralo con los ejemplos de la lección.",
    },
    {
      youtubeId: "8EW_AZRPxXM",
      title: "JavaScript HIGHER ORDER FUNCTIONS Simplified",
      channel: "Deeecode",
      lang: "en",
      focus: "Funciones de orden superior en JavaScript; fíjate en cómo se pasan funciones como argumentos.",
    },
  ],
  sources: [
    {
      title: "react.dev: Mantener los componentes puros",
      url: "https://es.react.dev/learn/keeping-components-pure",
    },
    { title: "react.dev: useReducer", url: "https://react.dev/reference/react/useReducer" },
    {
      title: "react.dev: Updating Arrays in State",
      url: "https://react.dev/learn/updating-arrays-in-state",
    },
    {
      title: "react.dev: Updating Objects in State",
      url: "https://react.dev/learn/updating-objects-in-state",
    },
    {
      title: "MDN: First-class Function",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/First-class_Function",
    },
    {
      title: "MDN: Array.prototype.sort()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort",
    },
    {
      title: "MDN: Array.prototype.toSorted()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted",
    },
    {
      title: "MDN: Array.prototype.map()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map",
    },
    {
      title: "MDN: Array.prototype.filter()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter",
    },
    {
      title: "MDN: parseInt()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/parseInt",
    },
    {
      title: "MDN: Array.prototype.reduce()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce",
    },
    {
      title: "MDN: Object.freeze()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze",
    },
    {
      title: "MDN: Strict mode",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode",
    },
    {
      title: "MDN: Closures",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", react: "19.3" } },
};
