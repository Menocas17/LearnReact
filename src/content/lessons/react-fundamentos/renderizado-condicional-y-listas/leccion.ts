import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const renderizadoCondicionalYListas: LessonDef = {
  id: "react-fundamentos/renderizado-condicional-y-listas",
  moduleId: "m10",
  slug: "renderizado-condicional-y-listas",
  title: "Renderizado condicional y listas",
  summary:
    "Un carrito vacío que pinta un 0 y notas de regalo que cambian de producto: qué valores deja React sin pintar, por qué `&&` con un número es una trampa y cómo las keys, como etiquetas de maleta, identifican a cada dato entre renders.",
  concepts: ["react.renderizado-condicional", "react.listas-keys"],
  minutes: 50,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "lRB-RAZeaHg",
      title: "React 19 Tutorial - 11 - Rendering Lists",
      channel: "Codevolution",
      lang: "en",
      focus: "Renderizar listas con map; fíjate en el papel de la prop key.",
    },
  ],
  sources: [
    { title: "react.dev: Conditional Rendering", url: "https://react.dev/learn/conditional-rendering" },
    { title: "react.dev: Rendering Lists", url: "https://react.dev/learn/rendering-lists" },
    { title: "react.dev: Fragment", url: "https://react.dev/reference/react/Fragment" },
    {
      title: "MDN: Logical AND (&&)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Logical_AND",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
