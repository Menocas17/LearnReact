import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const refsYLayoutEffect: LessonDef = {
  id: "react-a-fondo/refs-y-layout-effect",
  moduleId: "m11",
  slug: "refs-y-layout-effect",
  title: "Refs y useLayoutEffect",
  summary:
    "Un tooltip que parpadea y un cronómetro que no se detiene: useRef como caja mutable que React conserva sin volver a renderizar (valores y nodos del DOM, callbacks de ref), el orden exacto render, commit, efectos de layout y efectos normales, y cuándo medir antes de pintar con useLayoutEffect.",
  concepts: ["react.useref", "react.uselayouteffect"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "42BkpGe8oxg",
      title: "Learn React Hooks: useRef - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "useRef para valores mutables y nodos del DOM; fíjate en que cambiar ref.current no provoca un render.",
    },
    {
      youtubeId: "9GAt97z8Jc4",
      title: "Learn React Hooks: useLayoutEffect - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "Diferencia entre useLayoutEffect y useEffect; fíjate en el momento exacto respecto al pintado.",
    },
  ],
  sources: [
    { title: "React: useRef (referencia)", url: "https://react.dev/reference/react/useRef" },
    { title: "React: Referencing Values with Refs", url: "https://react.dev/learn/referencing-values-with-refs" },
    { title: "React: Manipulating the DOM with Refs", url: "https://react.dev/learn/manipulating-the-dom-with-refs" },
    { title: "React: useLayoutEffect (referencia)", url: "https://react.dev/reference/react/useLayoutEffect" },
    { title: "React: useEffect (referencia)", url: "https://react.dev/reference/react/useEffect" },
    { title: "React: Synchronizing with Effects", url: "https://react.dev/learn/synchronizing-with-effects" },
    { title: "React v19 (blog): ref como prop y limpieza en refs", url: "https://react.dev/blog/2024/12/05/react-19" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
