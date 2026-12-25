import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reducersYContext: LessonDef = {
  id: "react-a-fondo/reducers-y-context",
  moduleId: "m11",
  slug: "reducers-y-context",
  title: "Reducers y context",
  summary:
    "Un carrito que no se vacía del todo y un buscador que hace lento el catálogo: reducers puros para centralizar las transiciones, y context para llevar estado y dispatch por el árbol sin renderizar de más.",
  concepts: ["react.usereducer", "react.context"],
  minutes: 55,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "rgp_iCVS8ys",
      title: "Learn React Hooks: useReducer - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "useReducer: acciones y función reducer; fíjate en cómo se centraliza la lógica de las transiciones de estado.",
    },
    {
      youtubeId: "HYKDUF8X3qI",
      title: "Learn React Hooks: useContext - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "useContext para evitar el prop drilling; fíjate en qué componentes se vuelven a renderizar.",
    },
  ],
  sources: [
    { title: "react.dev: useReducer", url: "https://react.dev/reference/react/useReducer" },
    { title: "react.dev: Extracting State Logic into a Reducer", url: "https://react.dev/learn/extracting-state-logic-into-a-reducer" },
    { title: "react.dev: useContext", url: "https://react.dev/reference/react/useContext" },
    { title: "react.dev: createContext", url: "https://react.dev/reference/react/createContext" },
    { title: "react.dev: Passing Data Deeply with Context", url: "https://react.dev/learn/passing-data-deeply-with-context" },
    { title: "react.dev: Scaling Up with Reducer and Context", url: "https://react.dev/learn/scaling-up-with-reducer-and-context" },
    { title: "react.dev: React v19 (Context como provider)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "React Blog: React v16.8, the one with Hooks (archivo)", url: "https://legacy.reactjs.org/blog/2019/02/06/react-v16.8.0.html" },
    { title: "React Blog: React v16.3 (API oficial de context, archivo)", url: "https://legacy.reactjs.org/blog/2018/03/29/react-v-16-3.html" },
    { title: "MDN: Array.prototype.reduce()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce" },
    { title: "MDN: Object.is()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/is" },
    { title: "TypeScript Handbook: Narrowing (exhaustividad con never)", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#exhaustiveness-checking" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
