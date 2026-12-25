import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const useactionstateYUseoptimistic: LessonDef = {
  id: "react-moderno/useactionstate-y-useoptimistic",
  moduleId: "m12",
  slug: "useactionstate-y-useoptimistic",
  title: "useActionState, useFormStatus y useOptimistic",
  summary:
    "Un formulario de comentarios que se envía dos veces, pierde lo escrito al fallar la validación y un «Me gusta» que tarda un segundo en reflejarse: useActionState (el estado que deja la última Action, la cola de envíos, errores devueltos frente a lanzados), useFormStatus (el estado pendiente del formulario padre) y useOptimistic (la capa que muestra el resultado esperado y desaparece sola al terminar la Action).",
  concepts: ["react.useactionstate", "react.useoptimistic"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "-aBKrvK5Vn8",
      title: "Learn useActionState In 8 Minutes - React Hooks Simplified",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Uso de useActionState para manejar el estado de una acción; fíjate en cómo se enlaza con un formulario.",
    },
    {
      youtubeId: "iNQbsdhOqGI",
      title: "React 19 Hooks - useTransition, useActionState, useFormStatus, useOptimistic in 20 mins",
      channel: "BoroByte",
      lang: "en",
      focus: "Recorrido por los hooks de React 19 de esta lección: useActionState, useFormStatus y useOptimistic.",
    },
  ],
  sources: [
    { title: "React: useActionState (referencia)", url: "https://react.dev/reference/react/useActionState" },
    { title: "React: useOptimistic (referencia)", url: "https://react.dev/reference/react/useOptimistic" },
    { title: "React DOM: useFormStatus (referencia)", url: "https://react.dev/reference/react-dom/hooks/useFormStatus" },
    { title: "React DOM: <form> (referencia)", url: "https://react.dev/reference/react-dom/components/form" },
    { title: "React: useTransition (referencia): Actions", url: "https://react.dev/reference/react/useTransition" },
    { title: "React v19 (blog): Actions, useActionState, useOptimistic", url: "https://react.dev/blog/2024/12/05/react-19" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
