import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const compoundYHeadless: LessonDef = {
  id: "react-ts-y-patrones/compound-y-headless",
  moduleId: "m13",
  slug: "compound-y-headless",
  title: "Compound components y headless",
  summary:
    "Unas pestañas que no admiten un icono, un contador ni el teclado: de la API de arrays a piezas que cooperan por contexto (Tabs, Menu) y a un hook headless que separa estado, teclado y atributos ARIA del marcado y los estilos.",
  concepts: ["patrones.compound", "patrones.headless"],
  minutes: 85,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "N_WgBU3S9W8",
      title: "Compound Components in React (Design Patterns)",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "El patrón de compound components en React; fíjate en cómo los subcomponentes comparten estado.",
    },
  ],
  sources: [
    { title: "React: useContext (proveedor más cercano, valor por defecto, re-renders)", url: "https://react.dev/reference/react/useContext" },
    { title: "React: createContext", url: "https://react.dev/reference/react/createContext" },
    { title: "React: Passing Data Deeply with Context", url: "https://react.dev/learn/passing-data-deeply-with-context" },
    { title: "React: Children (por qué evitar Children.map y qué usar en su lugar)", url: "https://react.dev/reference/react/Children" },
    { title: "React: useId", url: "https://react.dev/reference/react/useId" },
    { title: "React: Reusing Logic with Custom Hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
    { title: "WAI-ARIA Authoring Practices: Tabs Pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" },
    { title: "WAI-ARIA Authoring Practices: Developing a Keyboard Interface (roving tabindex)", url: "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/" },
    { title: "Radix Primitives: Introduction", url: "https://www.radix-ui.com/primitives/docs/overview/introduction" },
    { title: "TanStack Table (headless por diseño)", url: "https://tanstack.com/table/latest" },
  ],
  reviewed: { date: "2026-12-24", versions: { React: "19.3", TypeScript: "5.9.3", "@types/react": "19.3", Node: "22" } },
};
