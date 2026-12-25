import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const testsDeAccesibilidadYTdd: LessonDef = {
  id: "testing/tests-de-accesibilidad-y-tdd",
  moduleId: "m19",
  slug: "tests-de-accesibilidad-y-tdd",
  title: "Tests de accesibilidad, visuales y TDD",
  summary:
    "Un botón mudo para el lector de pantalla que nadie detectó: axe-core como corrector ortográfico de accesibilidad (qué ve y qué no), Storybook (addon a11y y pruebas de interacción) y las pruebas visuales con sus falsos positivos, y TDD en la práctica con un ciclo rojo-verde-refactor real.",
  concepts: ["test.a11y-visual", "test.tdd"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "GpNAfvhadIo",
      title: "Steve Barnett - Getting the most out of jest-axe",
      channel: "A11y Bytes",
      lang: "en",
      focus: "Charla sobre jest-axe; fíjate en cómo se integran las comprobaciones de axe en los tests y qué detectan.",
    },
  ],
  sources: [
    { title: "axe-core: API (axe.run y objeto de resultados)", url: "https://github.com/dequelabs/axe-core/blob/develop/doc/API.md" },
    { title: "Playwright: Accessibility testing", url: "https://playwright.dev/docs/accessibility-testing" },
    { title: "Playwright: Visual comparisons (snapshots)", url: "https://playwright.dev/docs/test-snapshots" },
    { title: "Storybook: Accessibility tests", url: "https://storybook.js.org/docs/writing-tests/accessibility-testing" },
    { title: "Storybook: Interaction tests", url: "https://storybook.js.org/docs/writing-tests/interaction-testing" },
    { title: "Storybook: Visual tests", url: "https://storybook.js.org/docs/writing-tests/visual-testing" },
    { title: "Vitest: Guía", url: "https://vitest.dev/guide/" },
    { title: "Testing Library: Guiding Principles", url: "https://testing-library.com/docs/guiding-principles/" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      react: "19.3.0",
      typescript: "5.9.3",
      "axe-core": "4.14.1",
      playwright: "1.64.0",
      vitest: "5.x",
      storybook: "11.1.0 (documentación vigente)",
      node: "22",
    },
  },
};
