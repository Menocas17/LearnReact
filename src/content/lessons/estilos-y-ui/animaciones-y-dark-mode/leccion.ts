import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const animacionesYDarkMode: LessonDef = {
  id: "estilos-y-ui/animaciones-y-dark-mode",
  moduleId: "m14",
  slug: "animaciones-y-dark-mode",
  title: "Animaciones y dark mode",
  summary:
    "Un panel que aparece de golpe, una animación que marea y un destello claro al recargar en modo oscuro: transiciones CSS (qué anima y qué no, el primer estilo y la salida del DOM), prefers-reduced-motion y Motion, y temas con variables, prefers-color-scheme, color-scheme y el script que evita el parpadeo inicial.",
  concepts: ["ui.animaciones", "ui.dark-mode"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "9-fO_2xTpgY",
      title: "React Animation Course with Motion - Become an Animations Pro in 1 Hour",
      channel: "PedroTech",
      lang: "en",
      focus: "Curso de animaciones en React con la librería Motion.",
    },
    {
      youtubeId: "drWn3MP9bmU",
      title: "Tailwind CSS v4 Dark Mode Toggle Tutorial in ReactJS",
      channel: "DoCodeWithHarsh",
      lang: "en",
      focus: "Cómo implementar un interruptor de modo oscuro con Tailwind CSS v4 en React.",
    },
  ],
  sources: [
    {
      title: "MDN: Using CSS transitions",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transitions/Using_CSS_transitions",
    },
    { title: "MDN: @starting-style", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style" },
    {
      title: "MDN: prefers-reduced-motion",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion",
    },
    { title: "Motion para React: animación", url: "https://motion.dev/docs/react-animation" },
    { title: "Motion para React: accesibilidad", url: "https://motion.dev/docs/react-accessibility" },
    {
      title: "MDN: prefers-color-scheme",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme",
    },
    { title: "MDN: color-scheme", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme" },
    {
      title: "MDN: light-dark()",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark",
    },
    { title: "MDN: Window.matchMedia()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/matchMedia" },
    { title: "Tailwind CSS: Dark mode", url: "https://tailwindcss.com/docs/dark-mode" },
    { title: "Tailwind CSS: Theme variables", url: "https://tailwindcss.com/docs/theme" },
    {
      title: "Next.js: How to prevent flash before hydration",
      url: "https://nextjs.org/docs/app/guides/preventing-flash-before-hydration",
    },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      react: "19.3",
      next: "16.4",
      tailwindcss: "4.3.3",
      motion: "15.0.3",
      typescript: "5.9.3",
      node: "22",
    },
  },
};
