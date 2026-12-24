import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const modeloMentalYJsx: LessonDef = {
  id: "react-fundamentos/modelo-mental-y-jsx",
  moduleId: "m10",
  slug: "modelo-mental-y-jsx",
  title: "El modelo mental de React y JSX",
  summary:
    "Una cabecera migrada a React que no compila, avisa, se rompe y no se actualiza: planos y obra, JSX como llamadas a funciones que devuelven objetos, las reglas de JSX con su porqué y la interfaz como función de los datos.",
  concepts: ["react.modelo-mental", "react.jsx"],
  minutes: 45,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "react.dev: Writing Markup with JSX", url: "https://react.dev/learn/writing-markup-with-jsx" },
    {
      title: "react.dev: JavaScript in JSX with Curly Braces",
      url: "https://react.dev/learn/javascript-in-jsx-with-curly-braces",
    },
    { title: "react.dev: Reacting to Input with State", url: "https://react.dev/learn/reacting-to-input-with-state" },
    { title: "react.dev: Render and Commit", url: "https://react.dev/learn/render-and-commit" },
    { title: "react.dev: Keeping Components Pure", url: "https://react.dev/learn/keeping-components-pure" },
    { title: "react.dev: createElement", url: "https://react.dev/reference/react/createElement" },
    { title: "react.dev: Fragment", url: "https://react.dev/reference/react/Fragment" },
    { title: "react.dev: StrictMode", url: "https://react.dev/reference/react/StrictMode" },
    {
      title: "React 19 Upgrade Guide (nuevo JSX transform obligatorio)",
      url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide",
    },
    {
      title: "Introducing the New JSX Transform",
      url: "https://legacy.reactjs.org/blog/2020/09/22/introducing-the-new-jsx-transform.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", react: "19.3" } },
};
