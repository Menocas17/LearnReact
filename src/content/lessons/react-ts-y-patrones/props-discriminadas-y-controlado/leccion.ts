import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const propsDiscriminadasYControlado: LessonDef = {
  id: "react-ts-y-patrones/props-discriminadas-y-controlado",
  moduleId: "m13",
  slug: "props-discriminadas-y-controlado",
  title: "Props discriminadas y controlado / no controlado",
  summary:
    "Un campo de cantidad que no deja escribir y un toast de éxito con botón «Reintentar»: componentes con dos modos. Uniones discriminadas, `?: never` y `Omit` distributivo para que las combinaciones inválidas no compilen, y el patrón value / defaultValue / onChange con un `useControllableState` propio.",
  concepts: ["reactts.props-discriminadas", "patrones.controlado-no-controlado"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "TRZ6K7hzBzo",
      title: "Controlled vs Uncontrolled Components in React | Explained Clearly",
      channel: "Code Ryan",
      lang: "en",
      focus: "Diferencia entre componentes controlados y no controlados.",
    },
  ],
  sources: [
    { title: "React: <input> (controlado y no controlado, avisos de value sin onChange)", url: "https://react.dev/reference/react-dom/components/input" },
    { title: "React: Sharing State Between Components (componentes controlados y no controlados)", url: "https://react.dev/learn/sharing-state-between-components" },
    { title: "React: Preserving and Resetting State (reiniciar con key)", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { title: "React: useState (initialState se ignora tras el primer render)", url: "https://react.dev/reference/react/useState" },
    { title: "TypeScript Handbook: Narrowing (uniones discriminadas y never)", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html" },
    { title: "TypeScript Handbook: Conditional Types (tipos condicionales distributivos)", url: "https://www.typescriptlang.org/docs/handbook/2/conditional-types.html" },
    { title: "TypeScript Handbook: Utility Types (Omit)", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html#omittype-keys" },
    { title: "TypeScript 4.6: análisis de flujo para uniones discriminadas desestructuradas", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-6.html" },
    { title: "TypeScript 3.5: comprobación más inteligente de uniones", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-5.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { React: "19.3", TypeScript: "5.9.3", "@types/react": "19.3", Node: "22" } },
};
