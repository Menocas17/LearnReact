import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const formulariosControlados: LessonDef = {
  id: "react-fundamentos/formularios-controlados",
  moduleId: "m10",
  slug: "formularios-controlados",
  title: "Formularios: inputs controlados y no controlados",
  summary:
    "Un editor de tareas con un campo que no deja escribir, otro que no se refresca y una página que se recarga: quién es el dueño del valor de un input (value y onChange frente a defaultValue), checkbox, select, textarea, file, key para reiniciar y onSubmit.",
  concepts: ["react.formularios-controlados"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React: <input>", url: "https://react.dev/reference/react-dom/components/input" },
    { title: "React: <textarea>", url: "https://react.dev/reference/react-dom/components/textarea" },
    { title: "React: <select>", url: "https://react.dev/reference/react-dom/components/select" },
    { title: "React: <form>", url: "https://react.dev/reference/react-dom/components/form" },
    { title: "React: Preserving and Resetting State", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { title: "React: Sharing State Between Components (controlled y uncontrolled)", url: "https://react.dev/learn/sharing-state-between-components" },
    { title: "React (documentación archivada): Uncontrolled Components", url: "https://legacy.reactjs.org/docs/uncontrolled-components.html" },
    { title: "MDN: <input type=\"file\">", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file" },
    { title: "MDN: <input type=\"checkbox\">", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/checkbox" },
    { title: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
