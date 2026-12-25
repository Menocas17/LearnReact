import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const tailwindYCssModules: LessonDef = {
  id: "estilos-y-ui/tailwind-y-css-modules",
  moduleId: "m14",
  slug: "tailwind-y-css-modules",
  title: "Tailwind y CSS Modules",
  summary:
    "Un aviso que pierde el color en producción y un título de modal que estiliza media web: cómo Tailwind v4 decide qué CSS genera (texto plano, variantes, tema con `@theme`), cómo los CSS Modules acotan los nombres a cada archivo y qué papel queda para el CSS-in-JS.",
  concepts: ["ui.tailwind", "ui.css-modules"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "R5EXap3vNDA",
      title: "Curso Tailwind CSS 4 desde cero",
      channel: "midudev",
      lang: "es",
      focus: "Curso en español de Tailwind CSS 4 desde cero.",
    },
  ],
  sources: [
    { title: "Tailwind CSS: Styling with utility classes", url: "https://tailwindcss.com/docs/styling-with-utility-classes" },
    { title: "Tailwind CSS: Detecting classes in source files", url: "https://tailwindcss.com/docs/detecting-classes-in-source-files" },
    { title: "Tailwind CSS: Theme variables (@theme)", url: "https://tailwindcss.com/docs/theme" },
    { title: "Tailwind CSS: Upgrade guide (v4)", url: "https://tailwindcss.com/docs/upgrade-guide" },
    { title: "Tailwind CSS: Responsive design", url: "https://tailwindcss.com/docs/responsive-design" },
    { title: "Next.js: CSS (CSS Modules, Tailwind, ordering)", url: "https://nextjs.org/docs/app/getting-started/css" },
    { title: "Next.js: CSS-in-JS", url: "https://nextjs.org/docs/app/guides/css-in-js" },
    { title: "CSS Modules (repositorio de la especificación)", url: "https://github.com/css-modules/css-modules" },
  ],
  reviewed: { date: "2026-12-24", versions: { Tailwind: "4.3.3", Next: "16.4", React: "19.3", TypeScript: "5.9.3" } },
};
