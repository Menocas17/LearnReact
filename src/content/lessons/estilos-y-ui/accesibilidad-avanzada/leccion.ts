import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const accesibilidadAvanzada: LessonDef = {
  id: "estilos-y-ui/accesibilidad-avanzada",
  moduleId: "m14",
  slug: "accesibilidad-avanzada",
  title: "Accesibilidad avanzada",
  summary:
    "Un modal que pasa axe en verde y no se puede usar con teclado: el foco como un único dedo (tabindex, desmontajes, flushSync), teclado y roving tabindex, ARIA como etiqueta que no añade comportamiento, y qué detecta y qué no axe-core en jsdom y en un navegador real.",
  concepts: ["a11y.avanzada"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "e2nkq3h1P68",
      title: "Learn Accessibility - Full a11y Tutorial",
      channel: "freeCodeCamp.org",
      lang: "en",
      focus: "Curso completo de accesibilidad web; úsalo como repaso general de los conceptos de a11y.",
    },
    {
      youtubeId: "Y7nhXvJ7yH8",
      title: "How to Handle Accessibility Like a Senior Dev",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Enfoque práctico de accesibilidad para desarrolladores.",
    },
  ],
  sources: [
    { title: "W3C WAI: Using ARIA (primera regla de ARIA)", url: "https://www.w3.org/TR/using-aria/" },
    { title: "W3C WAI-ARIA APG: Developing a Keyboard Interface", url: "https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/" },
    { title: "W3C WAI-ARIA APG: Modal Dialog Pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/" },
    { title: "W3C WAI-ARIA APG: Tabs Pattern", url: "https://www.w3.org/WAI/ARIA/apg/patterns/tabs/" },
    { title: "MDN: el elemento <dialog>", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog" },
    { title: "MDN: el atributo global inert", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/inert" },
    { title: "React: Manipulating the DOM with Refs (focus y flushSync)", url: "https://react.dev/learn/manipulating-the-dom-with-refs" },
    { title: "React: componentes comunes del DOM (tabIndex, aria-*, ref)", url: "https://react.dev/reference/react-dom/components/common" },
    { title: "Deque: documentación de la API de axe-core", url: "https://www.deque.com/axe/core-documentation/api-documentation/" },
    { title: "axe-core en GitHub (README: soporte limitado de jsdom)", url: "https://github.com/dequelabs/axe-core" },
  ],
  reviewed: { date: "2026-12-24", versions: { React: "19.3", "axe-core": "4.14.1", TypeScript: "5.9.3", Node: "22" } },
};
