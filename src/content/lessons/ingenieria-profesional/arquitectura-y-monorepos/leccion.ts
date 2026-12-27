import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const arquitecturaYMonorepos: LessonDef = {
  id: "ingenieria-profesional/arquitectura-y-monorepos",
  moduleId: "m24",
  slug: "arquitectura-y-monorepos",
  title: "Arquitectura frontend y monorepos",
  summary:
    "Un renombrado que rompe otra carpeta y un botón copiado entre dos apps: un barrio de edificios con portería. Organización por features, API pública y dirección de dependencias, límites comprobados con ESLint (no-restricted-imports y su letra pequeña) y con un script que resuelve rutas; después pnpm workspaces (workspace:, lockfile único, dependencias no declaradas) y Turborepo (dependsOn con ^, huellas, outputs) probados en un monorepo real.",
  concepts: ["eng.arquitectura", "eng.monorepos"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "9iU_IE6vnJ8",
      title: "Monorepos - How the Pros Scale Huge Software Projects // Turborepo vs Nx",
      channel: "Fireship",
      lang: "en",
      focus: "Monorepos y herramientas como Turborepo y Nx; no cubre arquitectura frontend interna.",
    },
  ],
  sources: [
    {
      title: "Next.js: Project structure y organización (estrategias de colocación; doc local de la versión instalada)",
      url: "https://nextjs.org/docs/app/getting-started/project-structure#organizing-your-project",
    },
    { title: "ESLint: regla no-restricted-imports", url: "https://eslint.org/docs/latest/rules/no-restricted-imports" },
    {
      title: "ESLint: archivos de configuración (objetos de config y sobrescritura)",
      url: "https://eslint.org/docs/latest/use/configure/configuration-files",
    },
    { title: "pnpm: Workspace", url: "https://pnpm.io/workspaces" },
    {
      title: "Turborepo: Estructurar un repositorio",
      url: "https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository",
    },
    { title: "Turborepo: Ejecutar tareas", url: "https://turborepo.dev/docs/crafting-your-repository/running-tasks" },
    { title: "Turborepo: Caché", url: "https://turborepo.dev/docs/crafting-your-repository/caching" },
    { title: "Turborepo: Referencia de turbo.json", url: "https://turborepo.dev/docs/reference/configuration" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { TypeScript: "5.9.3", Node: "22", ESLint: "9.39", pnpm: "10.28", Turborepo: "2.11", Next: "16.4.6" },
  },
};
