import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const variablesYFunciones: LessonDef = {
  id: "js-fundamentos/variables-y-funciones",
  moduleId: "m02",
  slug: "variables-y-funciones",
  title: "Variables y funciones",
  summary:
    "Un refactor a arrow functions deja una lista vacía y un botón que borra sin clic: etiquetas (const, let, var), funciones como máquinas que son valores, qué sale por la bandeja (return implícito), parámetros por defecto y rest, y la diferencia entre una función y llamarla.",
  concepts: ["js.variables", "js.funciones"],
  minutes: 40,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "ojrvxYcKeYg",
      title: "VAR vs LET vs CONST: TODAS LAS DIFERENCIAS | JS en ESPAÑOL",
      channel: "La Cocina del Código",
      lang: "es",
      focus: "var, let y const lado a lado: alcance, hoisting y reasignación.",
    },
    {
      youtubeId: "VGXASrfvYtc",
      title: "Curso Javascript Moderno (ES6) - #06. Arrow functions o funciones flecha",
      channel: "Ada Lovecode - Didacticode",
      lang: "es",
      focus: "Funciones flecha en español; repasa su sintaxis y compárala con la declaración de función.",
    },
    {
      youtubeId: "LcdaCTga4NQ",
      title: "Curso Javascript Moderno (ES6) - #07. Parámetros por defecto",
      channel: "Ada Lovecode - Didacticode",
      lang: "es",
      focus: "Parámetros por defecto: cuándo se aplica el valor por defecto y cuándo no.",
    },
    {
      youtubeId: "5VVBrfWQ2Wk",
      title: "Curso de Javascript - 1.17. Funciones. Parámetros y argumentos",
      channel: "Ada Lovecode - Didacticode",
      lang: "es",
      focus: "Diferencia entre parámetro y argumento, la base para entender rest y los valores por defecto.",
    },
  ],
  sources: [
    { title: "MDN: const", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/const" },
    { title: "MDN: let", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/let" },
    { title: "MDN: Funciones", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Guide/Functions" },
    {
      title: "MDN: Funciones flecha",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Functions/Arrow_functions",
    },
    {
      title: "MDN: Parámetros predeterminados",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Functions/Default_parameters",
    },
    {
      title: "MDN: Parámetros rest",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Functions/rest_parameters",
    },
    {
      title: "MDN: El objeto arguments",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Functions/arguments",
    },
    { title: "Wirfs-Brock y Eich: JavaScript: The First 20 Years (HOPL 2020), §2", url: "https://dl.acm.org/doi/10.1145/3386327" },
    { title: "react.dev: Responder a eventos", url: "https://es.react.dev/learn/responding-to-events" },
    { title: "react.dev: Renderizado de listas", url: "https://es.react.dev/learn/rendering-lists" },
  ],
  reviewed: { date: "2026-10-14", versions: { react: "19.3", node: "22" } },
};
