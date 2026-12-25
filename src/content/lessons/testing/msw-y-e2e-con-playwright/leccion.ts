import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const mswYE2eConPlaywright: LessonDef = {
  id: "testing/msw-y-e2e-con-playwright",
  moduleId: "m19",
  slug: "msw-y-e2e-con-playwright",
  title: "MSW y E2E con Playwright",
  summary:
    "Un E2E que falla uno de cada cinco y tests que dependen de staging: contestar a nivel de red con MSW (manejadores, resetHandlers, peticiones sin manejador, 500 frente a caída de red) y probar flujos completos en un navegador real con Playwright (auto-waiting, aserciones que reintentan, locators estrictos, flakiness).",
  concepts: ["test.msw", "test.e2e"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "MSW: Introducción", url: "https://mswjs.io/docs/" },
    { title: "MSW: Integración con Node.js", url: "https://mswjs.io/docs/integrations/node" },
    { title: "MSW: server.listen() (onUnhandledFrame)", url: "https://mswjs.io/docs/api/setup-server/listen" },
    { title: "MSW: server.use()", url: "https://mswjs.io/docs/api/setup-server/use" },
    { title: "MSW: migración de 2.x a 3.x", url: "https://mswjs.io/docs/migrations/2.x-to-3.x" },
    { title: "Playwright: Actionability (auto-waiting)", url: "https://playwright.dev/docs/actionability" },
    { title: "Playwright: Locators", url: "https://playwright.dev/docs/locators" },
    { title: "Playwright: Assertions", url: "https://playwright.dev/docs/test-assertions" },
    { title: "Playwright: Best Practices", url: "https://playwright.dev/docs/best-practices" },
    { title: "Playwright: Retries", url: "https://playwright.dev/docs/test-retries" },
    { title: "Playwright: Mock APIs", url: "https://playwright.dev/docs/mock" },
    { title: "jsdom (README: sin layout ni render)", url: "https://github.com/jsdom/jsdom" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      msw: "3.0.13",
      "@playwright/test": "1.66.1",
      vitest: "5.1.2",
      node: "22",
    },
  },
};
