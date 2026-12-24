import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const responsiveYVariables: LessonDef = {
  id: "html-css-accesibilidad/responsive-y-variables",
  moduleId: "m01",
  slug: "responsive-y-variables",
  title: "Responsive y variables CSS",
  summary:
    "Una página que se corta en el móvil y un modo oscuro con texto ilegible: un piso con tabiques móviles y notas en las paredes. Mobile-first, media y container queries, clamp(), imágenes con srcset/sizes, dvh/svh, custom properties, theming con color-scheme y cómo las usa Tailwind v4.",
  concepts: ["css.responsive", "css.variables"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "j1AhSWFcZpg",
      title: "CSS Media Queries Tutorial for Responsive Design",
      channel: "Adrian Twarog",
      lang: "en",
      focus: "Media queries para diseño responsive; fíjate en cómo cambia el layout al variar el ancho.",
    },
    {
      youtubeId: "PHO6TBq_auI",
      title: "CSS Variables - An introduction to CSS custom properties",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Introducción a las variables CSS (custom properties); relaciónala con los temas de la lección.",
    },
  ],
  sources: [
    {
      title: "MDN: Viewport meta element",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Viewport_meta_element",
    },
    {
      title: "MDN: Using media queries",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using",
    },
    {
      title: "W3C: Media Queries Level 4 (unidades relativas en media queries)",
      url: "https://www.w3.org/TR/mediaqueries-4/#units",
    },
    {
      title: "MDN: Container queries",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_containment/Container_queries",
    },
    {
      title: "W3C: CSS Conditional Rules Level 5 (@container)",
      url: "https://www.w3.org/TR/css-conditional-5/#container-rule",
    },
    { title: "MDN: container-type", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/container-type" },
    { title: "MDN: clamp()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/clamp" },
    {
      title: "web.dev: The large, small, and dynamic viewport units",
      url: "https://web.dev/blog/viewport-units",
    },
    {
      title: "MDN: Responsive images",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Responsive_images",
    },
    {
      title: "HTML Standard: Images (srcset, sizes y selección de la fuente)",
      url: "https://html.spec.whatwg.org/multipage/images.html#sizes-attributes",
    },
    {
      title: "MDN: Custom properties (--*)",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/--*",
    },
    { title: "MDN: var()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/var" },
    {
      title: "MDN: @property",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@property",
    },
    { title: "MDN: color-scheme", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme" },
    {
      title: "MDN: prefers-color-scheme",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-color-scheme",
    },
    { title: "Tailwind CSS: Theme variables", url: "https://tailwindcss.com/docs/theme" },
    { title: "Tailwind CSS: Responsive design", url: "https://tailwindcss.com/docs/responsive-design" },
  ],
  reviewed: { date: "2026-12-24", versions: { tailwindcss: "4" } },
};
