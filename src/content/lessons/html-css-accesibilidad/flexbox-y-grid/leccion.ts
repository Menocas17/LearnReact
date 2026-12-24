import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const flexboxYGrid: LessonDef = {
  id: "html-css-accesibilidad/flexbox-y-grid",
  moduleId: "m01",
  slug: "flexbox-y-grid",
  title: "Flexbox y Grid",
  summary:
    "Tres tarjetas que se aplastan en el móvil y botones que no se alinean: flexbox como muelles en una barra (eje principal y cruzado, basis, grow, shrink, wrap, gap), grid como rejilla de carriles (fr, minmax, auto-fit, áreas) y cuándo elegir cada uno.",
  concepts: ["css.flexbox", "css.grid"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "u044iM9xsWU",
      title: "Learn flexbox the easy way",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Introducción visual a flexbox; mira cómo cambia el layout al variar cada propiedad.",
    },
    {
      youtubeId: "_lEkD8IGkwo",
      title: "The EASIEST way to get started with CSS GRID",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Primeros pasos con CSS Grid; fíjate en cómo se colocan los elementos en la rejilla.",
    },
    {
      youtubeId: "aKFB5Bjk6KM",
      title: "Flexbox or Grid challenge // which would you use to solve these?",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Retos para decidir entre flexbox y grid; intenta decidir antes de ver la respuesta.",
    },
  ],
  sources: [
    {
      title: "MDN: Basic concepts of flexbox",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Basic_concepts_of_flexbox",
    },
    {
      title: "MDN: Controlling ratios of flex items along the main axis",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout/Controlling_ratios_of_flex_items_along_the_main_ax",
    },
    { title: "MDN: flex", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/flex" },
    { title: "MDN: gap", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/gap" },
    { title: "MDN: repeat()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/repeat" },
    { title: "MDN: minmax()", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/minmax" },
    { title: "MDN: grid-template-areas", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/grid-template-areas" },
    { title: "MDN: Subgrid", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Subgrid" },
    {
      title: "MDN: Relationship of grid layout with other layout methods",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_grid_layout/Relationship_of_grid_layout_with_other_layout_methods",
    },
    {
      title: "W3C: CSS Flexible Box Layout Module Level 1 (9.7 Resolving Flexible Lengths)",
      url: "https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths",
    },
    {
      title: "W3C: CSS Grid Layout Module Level 2 (7.2.4 la unidad fr y 12.7 Expand Flexible Tracks)",
      url: "https://www.w3.org/TR/css-grid-2/#algo-flex-tracks",
    },
    { title: "web.dev Learn CSS: Flexbox", url: "https://web.dev/learn/css/flexbox" },
    { title: "web.dev Learn CSS: Grid", url: "https://web.dev/learn/css/grid" },
  ],
  reviewed: { date: "2026-12-24" },
};
