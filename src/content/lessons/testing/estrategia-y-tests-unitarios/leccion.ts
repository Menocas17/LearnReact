import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const estrategiaYTestsUnitarios: LessonDef = {
  id: "testing/estrategia-y-tests-unitarios",
  moduleId: "m19",
  slug: "estrategia-y-tests-unitarios",
  title: "Estrategia de testing y tests unitarios",
  summary:
    "Un cupón del 50% que se aplica dos veces con la CI en verde y 100% de cobertura: qué merece un test y dónde (el trofeo de testing, tests atados a la implementación), qué mide de verdad la cobertura, y los dobles de prueba de Vitest: vi.fn, vi.spyOn, vi.mock, vi.hoisted, mockReset frente a restoreAllMocks, llamadas internas y relojes falsos.",
  concepts: ["test.estrategia", "test.unitarios"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "CxSL0knFxAs",
      title: "React Vite Testing Tutorial For Beginners - Vitest Testing Crash Course",
      channel: "PedroTech",
      lang: "en",
      focus: "Curso intensivo de testing con Vitest en un proyecto React con Vite; fíjate en la configuración y en cómo se escriben los primeros tests.",
    },
  ],
  sources: [
    { title: "Kent C. Dodds: The Testing Trophy and Testing Classifications", url: "https://kentcdodds.com/blog/the-testing-trophy-and-testing-classifications" },
    { title: "Vitest: Getting Started", url: "https://vitest.dev/guide/" },
    { title: "Vitest: vi (vi.fn, vi.spyOn, vi.mock, vi.hoisted, timers)", url: "https://vitest.dev/api/vi.html" },
    { title: "Vitest: Mock functions (mockClear, mockReset, mockRestore)", url: "https://vitest.dev/api/mock.html" },
    { title: "Vitest: Mocking (guía)", url: "https://vitest.dev/guide/mocking.html" },
    { title: "Vitest: Coverage", url: "https://vitest.dev/guide/coverage.html" },
    { title: "Vitest: expect y test.each", url: "https://vitest.dev/api/expect.html" },
    { title: "MDN: Object.is()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is" },
    { title: "MDN: let (zona muerta temporal)", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let#temporal_dead_zone_tdz" },
  ],
  reviewed: { date: "2026-12-24", versions: { Vitest: "5.1.2", TypeScript: "5.9.3", Node: "22" } },
};
