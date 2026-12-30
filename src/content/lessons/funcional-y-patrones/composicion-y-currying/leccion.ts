import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const composicionYCurrying: LessonDef = {
  id: "funcional-y-patrones/composicion-y-currying",
  moduleId: "m06",
  slug: "composicion-y-currying",
  title: "Composición y currying",
  summary:
    "Un mismo nombre de producto que produce tres slugs distintos y doce handlers casi idénticos: la línea de montaje (pipe y compose), por qué el orden importa, funciones de un solo argumento, currying frente a aplicación parcial, bind y los límites de un curry automático.",
  concepts: ["fp.composicion", "fp.currying"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "-60lO2xVsFw",
      title: "Introduction to Currying and Partial Application - Functional Programming - Free Code Camp",
      channel: "Useful Programmer",
      lang: "en",
      focus: "Introducción al currying y la aplicación parcial; contrasta sus ejemplos con los de la lección.",
    },
  ],
  sources: [
    {
      title: "MDN: First-class Function",
      url: "https://developer.mozilla.org/en-US/docs/Glossary/First-class_Function",
    },
    {
      title: "MDN: Closures",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
    },
    {
      title: "MDN: Function.prototype.bind()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind",
    },
    {
      title: "MDN: Function: length",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/length",
    },
    {
      title: "MDN: Default parameters",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters",
    },
    {
      title: "MDN: Array.prototype.reduce()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce",
    },
    {
      title: "MDN: Array.prototype.map()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map",
    },
    {
      title: "react.dev: Responding to Events",
      url: "https://react.dev/learn/responding-to-events",
    },
    {
      title: "TypeScript Handbook: More on Functions",
      url: "https://www.typescriptlang.org/docs/handbook/2/functions.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", react: "19.3", typescript: "5" } },
};
