import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const componentesYProps: LessonDef = {
  id: "react-fundamentos/componentes-y-props",
  moduleId: "m10",
  slug: "componentes-y-props",
  title: "Componentes, props y composición",
  summary:
    "Un panel copiado tres veces y un TypeError de solo lectura: componentes como funciones con nombre en mayúscula, props inmutables, children y huecos, composición frente a herencia y por qué un componente nunca se declara dentro de otro.",
  concepts: ["react.componentes-props", "react.composicion"],
  minutes: 50,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "JQBaytmgmGo",
      title: "React 19 Tutorial - 8 - Props",
      channel: "Codevolution",
      lang: "en",
      focus: "Cómo se pasan datos de padre a hijo mediante props; fíjate en que las props son de solo lectura.",
    },
  ],
  sources: [
    { title: "react.dev: Your First Component", url: "https://react.dev/learn/your-first-component" },
    { title: "react.dev: Passing Props to a Component", url: "https://react.dev/learn/passing-props-to-a-component" },
    { title: "react.dev: Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    {
      title: "react.dev: Preserving and Resetting State",
      url: "https://react.dev/learn/preserving-and-resetting-state",
    },
    { title: "react.dev: createElement", url: "https://react.dev/reference/react/createElement" },
    { title: "react.dev: Children", url: "https://react.dev/reference/react/Children" },
    { title: "react.dev: React 19", url: "https://react.dev/blog/2024/12/05/react-19" },
    {
      title: "React 19 Upgrade Guide (propTypes y defaultProps)",
      url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide",
    },
    {
      title: "React (documentación histórica): Composition vs Inheritance",
      url: "https://legacy.reactjs.org/docs/composition-vs-inheritance.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", react: "19.3" } },
};
