import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const transicionesYActions: LessonDef = {
  id: "react-moderno/transiciones-y-actions",
  moduleId: "m12",
  slug: "transiciones-y-actions",
  title: "Transiciones y Actions",
  summary:
    "Un panel que desaparece al cambiar de pestaña, un buscador que tapa sus resultados y un guardado que hace parpadear la lista: actualizaciones urgentes y transiciones (una cocina con comandas), `useTransition` y `isPending`, `useDeferredValue`, Actions async con `await` y errores, y `<form action>`.",
  concepts: ["react.transiciones", "react.actions"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "1xjSQJWejZM",
      title: "Learn React Hooks: useTransition - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "Explicación de useTransition; fíjate en qué actualizaciones se marcan como no urgentes.",
    },
    {
      youtubeId: "KI4gjUrOfOs",
      title: "Master React 19.2 Async Everywhere — Boost Performance",
      channel: "Jack Herrington",
      lang: "en",
      focus: "Vista de las capacidades asíncronas de React 19.2; relaciónalo con transiciones y Actions.",
    },
  ],
  sources: [
    { title: "React: useTransition", url: "https://react.dev/reference/react/useTransition" },
    { title: "React: startTransition", url: "https://react.dev/reference/react/startTransition" },
    { title: "React: useDeferredValue", url: "https://react.dev/reference/react/useDeferredValue" },
    { title: "React: <form>", url: "https://react.dev/reference/react-dom/components/form" },
    { title: "React: useFormStatus", url: "https://react.dev/reference/react-dom/hooks/useFormStatus" },
    { title: "React: <Suspense> (transiciones y contenido ya revelado)", url: "https://react.dev/reference/react/Suspense" },
    { title: "React v19 (Actions)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "React: CHANGELOG", url: "https://github.com/facebook/react/blob/main/CHANGELOG.md" },
    {
      title: "TypeScript Handbook: Functions (tipos de retorno void y uniones)",
      url: "https://www.typescriptlang.org/docs/handbook/2/functions.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
