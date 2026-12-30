import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cascadaYBoxModel: LessonDef = {
  id: "html-css-accesibilidad/cascada-y-box-model",
  moduleId: "m01",
  slug: "cascada-y-box-model",
  title: "La cascada y el box model",
  summary:
    "Un botón que se queda gris y un formulario que se sale en el móvil: el torneo de la cascada (origen, importancia, capas, especificidad, orden), la herencia y sus palabras clave, y la caja de envío: box-sizing, márgenes que colapsan, display y las unidades px, rem, em, %, vw y dvh.",
  concepts: ["css.cascada", "css.box-model"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "jhjVKZB9yc0",
      title: "These CSS features give us more control on the cascade and specificity",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Herramientas modernas de CSS para controlar la cascada y la especificidad.",
    },
    {
      youtubeId: "A6IpZ2GlMM4",
      title: "The reason why many people struggle with CSS",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Reflexión sobre por qué cuesta CSS; úsala para repasar fundamentos como la cascada y el box model.",
    },
  ],
  sources: [
    {
      title: "MDN: Specificity",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Specificity",
    },
    {
      title: "MDN: Introducción a la cascada (Cascade)",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Cascade",
    },
    { title: "MDN: @layer", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@layer" },
    {
      title: "MDN: Inheritance (herencia, inherit, initial, unset, revert)",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_cascade/Inheritance",
    },
    { title: "MDN: box-sizing", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/box-sizing" },
    {
      title: "MDN: Mastering margin collapsing",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_box_model/Mastering_margin_collapsing",
    },
    { title: "MDN: display", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/display" },
    { title: "MDN: Valores y unidades de longitud (length)", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/length" },
    { title: "web.dev: The large, small, and dynamic viewport units", url: "https://web.dev/blog/viewport-units" },
    { title: "web.dev Learn CSS: The cascade", url: "https://web.dev/learn/css/the-cascade" },
    { title: "web.dev Learn CSS: The box model", url: "https://web.dev/learn/css/box-model" },
    { title: "W3C: CSS Cascading and Inheritance Level 5", url: "https://www.w3.org/TR/css-cascade-5/" },
    { title: "W3C: CSS 2.2, modelo de formato visual (width, margin, inline)", url: "https://www.w3.org/TR/CSS22/visudet.html" },
  ],
  reviewed: { date: "2026-12-24" },
};
