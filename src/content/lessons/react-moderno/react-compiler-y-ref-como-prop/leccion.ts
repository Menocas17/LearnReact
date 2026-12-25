import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reactCompilerYRefComoProp: LessonDef = {
  id: "react-moderno/react-compiler-y-ref-como-prop",
  moduleId: "m12",
  slug: "react-compiler-y-ref-como-prop",
  title: "React Compiler y ref como prop",
  summary:
    "Una lista lenta cuyo equipo quiere borrar todos los useMemo, y un Campo que usa forwardRef: qué memoiza el React Compiler (y la libreta de resultados con entradas que genera), qué código no puede optimizar y cómo te enteras, y cómo se escriben los componentes con ref como prop normal y callbacks de ref con limpieza en React 19.",
  concepts: ["react.compiler", "react.ref-como-prop"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "40osg7LoShc",
      title: "React Compiler Explained in 3 Minutes (Goodbye, re-renders)",
      channel: "Better Stack",
      lang: "en",
      focus: "Resumen breve de qué hace el React Compiler; compáralo con la memoización manual que explica la lección.",
    },
    {
      youtubeId: "n7JQ1FHzimI",
      title: "React 19 Improvement: Ref as a Prop Explained!",
      channel: "Code with Ashish",
      lang: "en",
      focus: "Cómo pasar ref como una prop normal en React 19; relaciónalo con la desaparición de forwardRef.",
    },
  ],
  sources: [
    { title: "React Compiler: introducción", url: "https://react.dev/learn/react-compiler/introduction" },
    { title: "React Compiler: instalación", url: "https://react.dev/learn/react-compiler/installation" },
    { title: "React Compiler: adopción incremental", url: "https://react.dev/learn/react-compiler/incremental-adoption" },
    { title: "React Compiler: depuración", url: "https://react.dev/learn/react-compiler/debugging" },
    { title: "React Compiler: directiva \"use no memo\"", url: "https://react.dev/reference/react-compiler/directives/use-no-memo" },
    { title: "Reglas de React", url: "https://react.dev/reference/rules" },
    { title: "eslint-plugin-react-hooks (referencia)", url: "https://react.dev/reference/eslint-plugin-react-hooks" },
    { title: "React v19 (blog): ref como prop y limpieza en callbacks de ref", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "React: forwardRef (referencia)", url: "https://react.dev/reference/react/forwardRef" },
    { title: "React: StrictMode (referencia)", url: "https://react.dev/reference/react/StrictMode" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
