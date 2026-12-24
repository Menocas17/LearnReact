import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const viteEslintYPrettier: LessonDef = {
  id: "tooling-profesional/vite-eslint-y-prettier",
  moduleId: "m09",
  slug: "vite-eslint-y-prettier",
  title: "Vite, ESLint y Prettier",
  summary:
    "Un bundle que crece y un CI en rojo: qué hace un bundler (resolver, transformar, empaquetar, dividir, tree shaking), por qué Vite sirve ESM nativo en desarrollo y empaqueta en producción, cómo encaja Next.js con Turbopack, y cómo se reparten el trabajo ESLint (flat config) y Prettier.",
  concepts: ["tools.vite", "tools.eslint-prettier"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "KCrXgy8qtjM",
      title: "Vite in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Qué es Vite y por qué es rápido; fíjate en el servidor de desarrollo con módulos ES nativos frente al bundling.",
    },
  ],
  sources: [
    { title: "Vite: ¿Por qué Vite?", url: "https://vite.dev/guide/why" },
    { title: "Vite: Características (HMR, TypeScript, code splitting)", url: "https://vite.dev/guide/features" },
    { title: "Vite: Compilar para producción", url: "https://vite.dev/guide/build" },
    { title: "Rollup: opciones de configuración (treeshake.moduleSideEffects)", url: "https://rollupjs.org/configuration-options/" },
    { title: "MDN: Tree shaking", url: "https://developer.mozilla.org/en-US/docs/Glossary/Tree_shaking" },
    { title: "Next.js: Turbopack (documentación incluida en la versión instalada)", url: "https://nextjs.org/docs/app/api-reference/turbopack" },
    { title: "ESLint: archivos de configuración (flat config)", url: "https://eslint.org/docs/latest/use/configure/configuration-files" },
    { title: "ESLint: configurar reglas y severidades", url: "https://eslint.org/docs/latest/use/configure/rules" },
    { title: "Prettier: Rationale", url: "https://prettier.io/docs/rationale" },
    { title: "Prettier: Integración con linters", url: "https://prettier.io/docs/integrating-with-linters" },
    { title: "Prettier: CLI (--check, --write y códigos de salida)", url: "https://prettier.io/docs/cli" },
    { title: "Prettier: Opciones", url: "https://prettier.io/docs/options" },
    { title: "Prettier: Pre-commit hooks", url: "https://prettier.io/docs/precommit" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { Node: "22", Vite: "8.3 (guía vigente; Rolldown en producción)", Prettier: "3.x (documentación vigente)", ESLint: "9.39", "eslint-config-next": "16.4", Next: "16", Vitest: "5.0", TypeScript: "5.9.3" },
  },
};
