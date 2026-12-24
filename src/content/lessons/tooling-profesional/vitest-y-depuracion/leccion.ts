import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const vitestYDepuracion: LessonDef = {
  id: "tooling-profesional/vitest-y-depuracion",
  moduleId: "m09",
  slug: "vitest-y-depuracion",
  title: "Vitest y depuración",
  summary:
    "Un test intermitente en CI y un error de producción con un stack trace ilegible: escribir y ejecutar tests con Vitest (mocks, espías, fake timers, snapshots, cobertura, entornos) y depurar con método (console, debugger, breakpoints y logpoints, source maps, node --inspect, bisección).",
  concepts: ["tools.vitest", "tools.debugging"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "7f-71kYhK00",
      title: "Why Vitest Is Better Than Jest",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Por qué Vitest encaja con proyectos Vite; fíjate en la sintaxis de tests y en la comparación con Jest.",
    },
  ],
  sources: [
    { title: "Vitest: Guía de mocking", url: "https://vitest.dev/guide/mocking" },
    { title: "Vitest: API vi (fn, spyOn, fake timers)", url: "https://vitest.dev/api/vi" },
    { title: "Vitest: Snapshots", url: "https://vitest.dev/guide/snapshot" },
    { title: "Vitest: Cobertura", url: "https://vitest.dev/guide/coverage" },
    { title: "Vitest: Entornos de test", url: "https://vitest.dev/guide/environment" },
    { title: "Vitest: Interfaz de línea de comandos", url: "https://vitest.dev/guide/cli" },
    { title: "Node.js: timers (setTimeout)", url: "https://nodejs.org/api/timers.html" },
    { title: "MDN: Console", url: "https://developer.mozilla.org/en-US/docs/Web/API/console" },
    { title: "MDN: la sentencia debugger", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/debugger" },
    { title: "Chrome DevTools: breakpoints de JavaScript", url: "https://developer.chrome.com/docs/devtools/javascript/breakpoints" },
    { title: "Chrome DevTools: source maps", url: "https://developer.chrome.com/docs/devtools/javascript/source-maps" },
    { title: "Node.js: depurar Node.js (inspector)", url: "https://nodejs.org/en/learn/getting-started/debugging" },
    { title: "Node.js: opciones de la CLI (--enable-source-maps)", url: "https://nodejs.org/api/cli.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { Node: "22", Vitest: "5.0", TypeScript: "5.9.3" } },
};
