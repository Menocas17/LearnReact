import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const tiparPropsYEventos: LessonDef = {
  id: "react-ts-y-patrones/tipar-props-y-eventos",
  moduleId: "m13",
  slug: "tipar-props-y-eventos",
  title: "Tipar props, eventos y refs",
  summary:
    "Un botón con `variante=\"primray\"` en producción y un buscador que no compila: tipar props (uniones de literales, opcionales, children como ReactNode, valores por defecto con la desestructuración), tipar eventos (el tipo y el elemento, target frente a currentTarget, manejadores extraídos), refs (RefObject y su null) y formularios (FormEvent y FormData).",
  concepts: ["reactts.props", "reactts.eventos-refs"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "KpA6oEaCHtk",
      title: "React TypeScript Tutorial - 3 - Typing Props",
      channel: "Codevolution",
      lang: "en",
      focus: "Cómo tipar las props de un componente con TypeScript.",
    },
    {
      youtubeId: "xNSIHFi8o2M",
      title: "React TypeScript Tutorial - 6 - Event Props",
      channel: "Codevolution",
      lang: "en",
      focus: "Cómo tipar props que reciben manejadores de eventos.",
    },
  ],
  sources: [
    { title: "React: Using TypeScript", url: "https://react.dev/learn/typescript" },
    { title: "React 19 Upgrade Guide (cambios de tipos, defaultProps, useRef)", url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide" },
    { title: "React: useRef (referencia)", url: "https://react.dev/reference/react/useRef" },
    { title: "React: Responding to Events", url: "https://react.dev/learn/responding-to-events" },
    { title: "React: Manipulating the DOM with Refs", url: "https://react.dev/learn/manipulating-the-dom-with-refs" },
    { title: "TypeScript Handbook: Everyday Types (uniones y literales)", url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html" },
    { title: "TypeScript Handbook: Narrowing", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { title: "MDN: Event.target", url: "https://developer.mozilla.org/en-US/docs/Web/API/Event/target" },
    { title: "MDN: Event.currentTarget", url: "https://developer.mozilla.org/en-US/docs/Web/API/Event/currentTarget" },
    { title: "MDN: FormData.get()", url: "https://developer.mozilla.org/en-US/docs/Web/API/FormData/get" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", "@types/react": "19.3.0", typescript: "5.9.3", node: "22" } },
};
