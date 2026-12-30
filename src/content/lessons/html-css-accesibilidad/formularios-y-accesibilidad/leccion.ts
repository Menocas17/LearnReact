import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const formulariosYAccesibilidad: LessonDef = {
  id: "html-css-accesibilidad/formularios-y-accesibilidad",
  moduleId: "m01",
  slug: "formularios-y-accesibilidad",
  title: "Formularios nativos y accesibilidad",
  summary:
    "Un registro que un lector de pantalla no puede enviar: label y nombre accesible, tipos de input, validación nativa y Constraint Validation API, errores con aria-describedby, foco y tabulación, contraste WCAG con la fórmula oficial, la primera regla de ARIA y prefers-reduced-motion.",
  concepts: ["html.formularios", "a11y.fundamentos"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "fNcJuPIZ2WE",
      title: "Learn HTML Forms In 25 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Introducción a los formularios HTML (etiquetas, tipos de input, validación); contrasta con la parte de accesibilidad de la lección.",
    },
    {
      youtubeId: "hc_mWh4T2bE",
      title: "Structuring Accessible Forms - axe-con 2023",
      channel: "Deque Systems",
      lang: "en",
      focus: "Charla sobre cómo estructurar formularios accesibles; fíjate en el etiquetado de los controles.",
    },
  ],
  sources: [
    {
      title: "MDN: <label>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/label",
    },
    {
      title: "MDN: <input>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input",
    },
    {
      title: "MDN: Validación por restricciones (Constraint validation)",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation",
    },
    {
      title: "MDN: ValidityState",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/ValidityState",
    },
    {
      title: "MDN: setCustomValidity()",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/setCustomValidity",
    },
    {
      title: "MDN: Atributo autocomplete",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete",
    },
    {
      title: "MDN: <fieldset>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fieldset",
    },
    {
      title: "MDN: tabindex",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/tabindex",
    },
    {
      title: "MDN: aria-describedby",
      url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-describedby",
    },
    {
      title: "MDN: aria-invalid",
      url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid",
    },
    {
      title: "MDN: prefers-reduced-motion",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion",
    },
    {
      title: "HTML Standard: Email state (input type=email)",
      url: "https://html.spec.whatwg.org/multipage/input.html#email-state-(type=email)",
    },
    {
      title: "WCAG 2.2 (W3C Recommendation)",
      url: "https://www.w3.org/TR/WCAG22/",
    },
    {
      title: "Understanding SC 1.4.3: Contrast (Minimum)",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html",
    },
    {
      title: "Understanding SC 1.4.11: Non-text Contrast",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html",
    },
    {
      title: "Understanding SC 3.3.1: Error Identification",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html",
    },
    {
      title: "Understanding SC 1.3.5: Identify Input Purpose",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose.html",
    },
    {
      title: "Understanding SC 2.4.7: Focus Visible",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html",
    },
    {
      title: "Using ARIA (W3C): las cuatro reglas de uso de ARIA",
      url: "https://www.w3.org/TR/using-aria/",
    },
    {
      title: "WAI-ARIA APG: Read Me First",
      url: "https://www.w3.org/WAI/ARIA/apg/practices/read-me-first/",
    },
    {
      title: "web.dev Learn Accessibility: ARIA y HTML",
      url: "https://web.dev/learn/accessibility/aria-html",
    },
    {
      title: "react.dev: useId",
      url: "https://es.react.dev/reference/react/useId",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { wcag: "2.2", react: "19.3" } },
};
