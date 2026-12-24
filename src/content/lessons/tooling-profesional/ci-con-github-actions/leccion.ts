import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const ciConGithubActions: LessonDef = {
  id: "tooling-profesional/ci-con-github-actions",
  moduleId: "m09",
  slug: "ci-con-github-actions",
  title: "CI con GitHub Actions",
  summary:
    "Un viernes con la rama principal rota: la cinta de control de calidad de un repositorio. Anatomía de un workflow (on, jobs, steps), el ci.yml real del proyecto comentado, needs e if, matrices con include y exclude, caché y artefactos, permisos mínimos, forks, pull_request_target, inyección en run, acciones fijadas a SHA, concurrencia y protección de rama con checks obligatorios.",
  concepts: ["tools.ci"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "BQrohJ3PT7I",
      title: "How to use GitHub Actions | GitHub for Beginners",
      channel: "GitHub",
      lang: "en",
      focus: "Introducción oficial a GitHub Actions; fíjate en la estructura de un workflow (on, jobs, steps).",
    },
  ],
  sources: [
    {
      title: "GitHub Docs: Entender GitHub Actions",
      url: "https://docs.github.com/en/actions/get-started/understand-github-actions",
    },
    {
      title: "GitHub Docs: Sintaxis de workflows (on, jobs, needs, if, strategy, concurrency, permissions)",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax",
    },
    {
      title: "GitHub Docs: Ejecutar variaciones de jobs (matrices, include, exclude)",
      url: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations",
    },
    {
      title: "GitHub Docs: Expresiones (success, always, failure, cancelled)",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/expressions",
    },
    {
      title: "GitHub Docs: Eventos que disparan workflows (pull_request, pull_request_target)",
      url: "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows",
    },
    {
      title: "GitHub Docs: Uso seguro de GitHub Actions",
      url: "https://docs.github.com/en/actions/reference/security/secure-use",
    },
    {
      title: "GitHub Docs: Almacenar y compartir datos con artefactos",
      url: "https://docs.github.com/en/actions/tutorials/store-and-share-data",
    },
    {
      title: "GitHub Docs: Caché de dependencias",
      url: "https://docs.github.com/en/actions/concepts/workflows-and-actions/dependency-caching",
    },
    {
      title: "GitHub Docs: Acerca de las ramas protegidas",
      url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches",
    },
    {
      title: "GitHub Docs: Mantener actualizadas las acciones con Dependabot",
      url: "https://docs.github.com/en/code-security/dependabot/working-with-dependabot/keeping-your-actions-up-to-date-with-dependabot",
    },
    { title: "actions/setup-node (cache)", url: "https://github.com/actions/setup-node" },
    { title: "pnpm/action-setup", url: "https://github.com/pnpm/action-setup" },
    { title: "Playwright: CI en GitHub Actions", url: "https://playwright.dev/docs/ci-intro" },
    { title: "Playwright: TestConfig (outputDir)", url: "https://playwright.dev/docs/api/class-testconfig" },
  ],
  reviewed: { date: "2026-12-24", versions: { Node: "22", pnpm: "10.28", "GitHub Actions": "documentación vigente a 2026-12", TypeScript: "5.9.3" } },
};
