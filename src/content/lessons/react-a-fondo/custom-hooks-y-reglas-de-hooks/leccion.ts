import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const customHooksYReglasDeHooks: LessonDef = {
  id: "react-a-fondo/custom-hooks-y-reglas-de-hooks",
  moduleId: "m11",
  slug: "custom-hooks-y-reglas-de-hooks",
  title: "Custom hooks y reglas de los hooks",
  summary:
    "Un perfil que revienta con \"Rendered more hooks…\" y lógica de conexión copiada en tres componentes: cómo extraer lógica con estado en un custom hook, y por qué React exige llamar a los hooks siempre en el mismo orden.",
  concepts: ["react.custom-hooks", "react.reglas-hooks"],
  minutes: 55,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "I2Bgi0Qcdvc",
      title: "Custom Hooks in React (Design Patterns)",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "Extraer lógica con estado a un custom hook; fíjate en qué se comparte (la lógica) y qué no (el estado).",
    },
    {
      youtubeId: "YdJPtx-ovWM",
      title: "React 19 Tutorial - 19 - Rules of Hooks",
      channel: "Codevolution",
      lang: "en",
      focus: "Las reglas de los hooks; fíjate en por qué importa el orden de las llamadas.",
    },
  ],
  sources: [
    { title: "react.dev: Reusing Logic with Custom Hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
    { title: "react.dev: Rules of Hooks", url: "https://react.dev/reference/rules/rules-of-hooks" },
    { title: "react.dev: eslint-plugin-react-hooks", url: "https://react.dev/reference/eslint-plugin-react-hooks" },
    { title: "react.dev: Components and Hooks must be pure", url: "https://react.dev/reference/rules/components-and-hooks-must-be-pure" },
    { title: "React Docs (archivo): Introducing Hooks, motivación", url: "https://legacy.reactjs.org/docs/hooks-intro.html" },
    { title: "react.dev: useEffect", url: "https://react.dev/reference/react/useEffect" },
    { title: "React Blog: React v16.8, the one with Hooks (archivo)", url: "https://legacy.reactjs.org/blog/2019/02/06/react-v16.8.0.html" },
    { title: "React Docs (archivo): Rules of Hooks, con la explicación del orden de llamada", url: "https://legacy.reactjs.org/docs/hooks-rules.html" },
    { title: "React Docs (archivo): Hooks FAQ, cómo asocia React las llamadas a hooks con componentes", url: "https://legacy.reactjs.org/docs/hooks-faq.html" },
    { title: "MDN: Object.is()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/is" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", "eslint-plugin-react-hooks": "7.1.1", typescript: "5.9.3", node: "22" } },
};
