import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const nodeYNpm: LessonDef = {
  id: "web-y-herramientas/node-y-npm",
  moduleId: "m00",
  slug: "node-y-npm",
  title: "Node.js, npm y package.json",
  summary:
    "\"Ayer compilaba y hoy no\": qué es Node, módulos CommonJS y ESM, package.json y sus scripts, dependencies frente a devDependencies, versiones semánticas y rangos ^ y ~, lockfiles y npm ci, node_modules, npx, pnpm y yarn, y lo básico de la seguridad de la cadena de suministro.",
  concepts: ["tools.node-npm"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "UYz-9UaUp2E",
      title: "npm for absolute beginners",
      channel: "Kevin Powell",
      lang: "en",
      focus: "Introducción a npm para principiantes; fíjate en cómo se instalan y declaran las dependencias.",
    },
    {
      youtubeId: "_eRwjuIDJ2Y",
      title: "Node JS Tutorial for Beginners #21 - The package.json File",
      channel: "Net Ninja",
      lang: "en",
      focus: "El archivo package.json explicado en un capítulo de una serie de Node.js.",
    },
  ],
  sources: [
    { title: "Node.js: Acerca de Node.js (en inglés)", url: "https://nodejs.org/en/about" },
    { title: "Node.js v22: Módulos ECMAScript (en inglés)", url: "https://nodejs.org/docs/latest-v22.x/api/esm.html" },
    { title: "npm Docs: package.json", url: "https://docs.npmjs.com/cli/v10/configuring-npm/package-json" },
    { title: "npm Docs: package-lock.json", url: "https://docs.npmjs.com/cli/v10/configuring-npm/package-lock-json" },
    { title: "npm Docs: npm install", url: "https://docs.npmjs.com/cli/v10/commands/npm-install" },
    { title: "npm Docs: npm ci", url: "https://docs.npmjs.com/cli/v10/commands/npm-ci" },
    { title: "npm Docs: npm run-script", url: "https://docs.npmjs.com/cli/v10/commands/npm-run-script" },
    { title: "npm Docs: scripts", url: "https://docs.npmjs.com/cli/v10/using-npm/scripts" },
    { title: "npm Docs: npx", url: "https://docs.npmjs.com/cli/v10/commands/npx" },
    { title: "npm Docs: npm audit", url: "https://docs.npmjs.com/cli/v10/commands/npm-audit" },
    { title: "npm Docs: carpetas (node_modules)", url: "https://docs.npmjs.com/cli/v10/configuring-npm/folders" },
    { title: "node-semver: rangos y prereleases", url: "https://github.com/npm/node-semver" },
    { title: "Versionado Semántico 2.0.0", url: "https://semver.org/lang/es/" },
    { title: "pnpm: Motivación", url: "https://pnpm.io/motivation" },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", npm: "10" } },
};
