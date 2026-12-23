import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cortocircuitoYControl: LessonDef = {
  id: "js-fundamentos/cortocircuito-y-control",
  moduleId: "m02",
  slug: "cortocircuito-y-control",
  title: "Cortocircuito y control de flujo",
  summary:
    "Por qué {items.length && <List />} pinta un 0 y config.timeout || 3000 ignora un 0 legítimo: && y || como agujas que eligen un operando, ?? y ?. desde ES2020, y el control de flujo sin sorpresas.",
  concepts: ["js.cortocircuito", "js.control-flujo"],
  minutes: 45,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "OWLpfeusKQA",
      title: "JavaScript Logical Operators: &&, ||, ?? & Short-Circuiting Explained",
      channel: "Coding With JS",
      lang: "en",
      focus: "Cómo && y || devuelven uno de sus operandos (no un booleano), el cortocircuito y el paso a ??; compáralo con la traza de la lección.",
    },
    {
      youtubeId: "xzlQDXH4jSU",
      title: "Diferencia entre el operador OR Logico y Nullish coalescing",
      channel: "Cristian Cabrera",
      lang: "es",
      focus: "La diferencia entre || y ?? al poner valores por defecto: qué pasa con 0, \"\" y false.",
    },
    {
      youtubeId: "UYjZ0MDUkn0",
      title: "Nullish Coalescing Operator (??) 🆕 ¡NUEVO operador lógico de JavaScript!",
      channel: "midulive",
      lang: "es",
      focus: "Presentación del operador ?? en español; encaja con la sección de valores por defecto.",
    },
    {
      youtubeId: "As9a4qx-OTM",
      title: "NO uses IF anidados. Haz esto",
      channel: "diegoveloper",
      lang: "es",
      focus: "Cláusulas de guarda: evitar if anidados devolviendo antes; es el patrón de la sección de control de flujo.",
    },
  ],
  sources: [
    { title: "MDN: AND lógico (&&)", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Logical_AND" },
    { title: "MDN: OR lógico (||)", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Logical_OR" },
    { title: "MDN: Operador de coalescencia nula (??)", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing" },
    { title: "MDN: Encadenamiento opcional (?.)", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Optional_chaining" },
    { title: "MDN: Nullish coalescing assignment (??=)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing_assignment" },
    { title: "MDN: Operador condicional (ternario)", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Operators/Conditional_operator" },
    { title: "MDN: switch", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/switch" },
    { title: "MDN: for...of", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/for...of" },
    { title: "MDN: for...in", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/for...in" },
    { title: "MDN: label", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/label" },
    { title: "TC39: propuesta Optional Chaining (sintaxis ?. y por qué no ?[ )", url: "https://github.com/tc39/proposal-optional-chaining" },
    { title: "Wirfs-Brock y Eich: JavaScript: The First 20 Years (HOPL 2020), §9", url: "https://dl.acm.org/doi/10.1145/3386327" },
    { title: "react.dev: Renderizado condicional", url: "https://es.react.dev/learn/conditional-rendering" },
  ],
  reviewed: { date: "2026-10-14", versions: { node: "22", react: "19.3" } },
};
