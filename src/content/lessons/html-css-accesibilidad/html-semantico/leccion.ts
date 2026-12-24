import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const htmlSemantico: LessonDef = {
  id: "html-css-accesibilidad/html-semantico",
  moduleId: "m01",
  slug: "html-semantico",
  title: "HTML semántico",
  summary:
    "Una tienda que un lector de pantalla no puede recorrer: landmarks, jerarquía de encabezados, button frente a enlace, tablas con th y caption, imágenes con alt, lang y viewport. El marcado como el plano que ven quienes no ven la pantalla.",
  concepts: ["html.semantica"],
  minutes: 50,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "kX3TfdUqpuU",
      title: "Semantic HTML Tags | HTML5 Semantic Elements Tutorial",
      channel: "Dave Gray",
      lang: "en",
      focus: "Introducción a las etiquetas semánticas de HTML; relaciónalas con los landmarks de la lección.",
    },
    {
      youtubeId: "cTTth6Tr7q0",
      title: "Creating accessible websites with semantic HTML",
      channel: "LogRocket",
      lang: "en",
      focus: "HTML semántico aplicado a la accesibilidad; fíjate en cómo se relaciona la estructura con los lectores de pantalla.",
    },
  ],
  sources: [
    {
      title: "MDN: Referencia de elementos HTML",
      url: "https://developer.mozilla.org/es/docs/Web/HTML/Reference/Elements",
    },
    {
      title: "MDN: <header>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/header",
    },
    {
      title: "MDN: <main>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/main",
    },
    {
      title: "MDN: <section>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/section",
    },
    {
      title: "MDN: <h1>–<h6> (elementos de encabezado)",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements",
    },
    {
      title: "MDN: <button>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
    },
    {
      title: "MDN: <a>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a",
    },
    {
      title: "MDN: <img> (atributo alt)",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img",
    },
    {
      title: "MDN: <table> y <th>",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/th",
    },
    {
      title: "MDN: <meta name=\"viewport\">",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport",
    },
    {
      title: "WAI-ARIA APG: Landmark Regions",
      url: "https://www.w3.org/WAI/ARIA/apg/practices/landmark-regions/",
    },
    {
      title: "WCAG 2.2 (W3C Recommendation)",
      url: "https://www.w3.org/TR/WCAG22/",
    },
    {
      title: "Understanding SC 1.1.1: Non-text Content",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html",
    },
    {
      title: "Understanding SC 1.3.1: Info and Relationships",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html",
    },
    {
      title: "Understanding SC 2.4.1: Bypass Blocks",
      url: "https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html",
    },
    {
      title: "Using ARIA (W3C): las reglas de uso de ARIA",
      url: "https://www.w3.org/TR/using-aria/",
    },
    {
      title: "web.dev Learn Accessibility: ARIA y HTML",
      url: "https://web.dev/learn/accessibility/aria-html",
    },
    {
      title: "HTML Standard",
      url: "https://html.spec.whatwg.org/multipage/",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { wcag: "2.2" } },
};
