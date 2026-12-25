import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const uxYAccesibilidadDeFormularios: LessonDef = {
  id: "formularios/ux-y-accesibilidad-de-formularios",
  moduleId: "m18",
  slug: "ux-y-accesibilidad-de-formularios",
  title: "UX y accesibilidad de formularios",
  summary:
    "Un registro que falla en silencio: noValidate y por qué el navegador ya no te ayuda, el foco al primer error (y el bug del resumen oculto), anunciar con regiones vivas, resumen de errores con enlaces, estados de envío sin doble clic, aria-disabled frente a disabled, no perder lo escrito con las Actions de React 19, y qué comprueba axe y qué no.",
  concepts: ["forms.a11y-ux"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "WCAG 2.2: Understanding 3.3.1 Error Identification", url: "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html" },
    { title: "WCAG 2.2: Understanding 3.3.3 Error Suggestion", url: "https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html" },
    { title: "WCAG 2.2: Understanding 4.1.3 Status Messages", url: "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html" },
    { title: "GOV.UK Design System: Error summary", url: "https://design-system.service.gov.uk/components/error-summary/" },
    { title: "MDN: el rol alert", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role" },
    { title: "MDN: aria-disabled", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-disabled" },
    { title: "MDN: aria-errormessage", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-errormessage" },
    { title: "MDN: aria-invalid", url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid" },
    { title: "MDN: <form> (atributo novalidate)", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form" },
    { title: "react.dev: <form> (Actions y reinicio del formulario)", url: "https://react.dev/reference/react-dom/components/form" },
    { title: "react.dev: useFormStatus", url: "https://react.dev/reference/react-dom/hooks/useFormStatus" },
    { title: "react.dev: Manipulating the DOM with Refs (focus y flushSync)", url: "https://react.dev/learn/manipulating-the-dom-with-refs" },
    { title: "Deque: documentación de la API de axe-core", url: "https://www.deque.com/axe/core-documentation/api-documentation/" },
  ],
  reviewed: { date: "2026-12-24", versions: { React: "19.3", "axe-core": "4.14.1", TypeScript: "5.9.3", Node: "22", Chromium: "158" } },
};
