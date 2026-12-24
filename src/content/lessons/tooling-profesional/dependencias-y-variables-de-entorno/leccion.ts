import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const dependenciasYVariablesDeEntorno: LessonDef = {
  id: "tooling-profesional/dependencias-y-variables-de-entorno",
  moduleId: "m09",
  slug: "dependencias-y-variables-de-entorno",
  title: "Dependencias y variables de entorno",
  summary:
    "Tres síntomas tras un despliegue (staging llamando a producción, un aviso de seguridad en un paquete desconocido y una clave en el bundle): el árbol de dependencias y sus duplicados, overrides, triaje de audit, actualizaciones y cadena de suministro; y la configuración como cocina y carta: process.env, orden de los .env en Next.js, NEXT_PUBLIC_ incrustado en el build, secretos y validación del entorno.",
  concepts: ["tools.semver", "tools.env"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "NaIIqJaF4hM",
      title: "package-lock.json file explained",
      channel: "Traversy Media",
      lang: "en",
      focus: "Qué es package-lock.json y por qué se versiona; fíjate en su relación con los rangos de versión de package.json.",
    },
  ],
  sources: [
    {
      title: "Next.js: Environment Variables (versión instalada, node_modules/next/dist/docs)",
      url: "https://nextjs.org/docs/app/guides/environment-variables",
    },
    {
      title: "Next.js: Server and Client Components (variables de entorno y server-only)",
      url: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    },
    { title: "Node.js: opciones de línea de comandos (--env-file)", url: "https://nodejs.org/docs/latest-v22.x/api/cli.html" },
    { title: "Node.js: process.env", url: "https://nodejs.org/docs/latest-v22.x/api/process.html" },
    { title: "pnpm: ajustes de resolución de dependencias (overrides)", url: "https://pnpm.io/settings/dependency-resolution" },
    { title: "pnpm 10: ajustes (onlyBuiltDependencies, ignoredBuiltDependencies)", url: "https://pnpm.io/10.x/settings" },
    { title: "pnpm: seguridad de la cadena de suministro", url: "https://pnpm.io/supply-chain-security" },
    { title: "pnpm audit", url: "https://pnpm.io/cli/audit" },
    { title: "pnpm why", url: "https://pnpm.io/cli/why" },
    { title: "pnpm install (--frozen-lockfile)", url: "https://pnpm.io/cli/install" },
    { title: "npm: package.json (peerDependencies, overrides)", url: "https://docs.npmjs.com/cli/v10/configuring-npm/package-json" },
    { title: "npm audit", url: "https://docs.npmjs.com/cli/v10/commands/npm-audit" },
    { title: "React: Invalid Hook Call Warning", url: "https://react.dev/warnings/invalid-hook-call-warning" },
    {
      title: "GitHub Docs: Opciones de configuración de Dependabot",
      url: "https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference",
    },
    {
      title: "GitHub Docs: Removing sensitive data from a repository",
      url: "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository",
    },
    { title: "Zod: documentación", url: "https://zod.dev" },
  ],
  reviewed: { date: "2026-12-24", versions: { Node: "22", pnpm: "10.28", npm: "11 (documentación vigente)", Next: "16", Zod: "4", TypeScript: "5.9.3" } },
};
