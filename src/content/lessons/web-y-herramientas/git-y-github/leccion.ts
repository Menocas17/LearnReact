import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const gitYGithub: LessonDef = {
  id: "web-y-herramientas/git-y-github",
  moduleId: "m00",
  slug: "git-y-github",
  title: "Git y GitHub",
  summary:
    "\"Rompí main\" y \"funciona en mi máquina\": Git como fotos encadenadas, las tres áreas (trabajo, index, repositorio), ramas como punteros, merge frente a rebase, reset frente a revert, detached HEAD, .gitignore, conflictos y el flujo con GitHub: remoto, fork, pull request, revisión y CI.",
  concepts: ["tools.git", "tools.github"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "3GymExBkKjE",
      title: "Curso COMPLETO de GIT y GITHUB desde CERO para PRINCIPIANTES",
      channel: "MoureDev by Brais Moure",
      lang: "es",
      focus: "Curso largo en español desde cero; no hace falta verlo entero, usa los capítulos que cubren lo que más te cueste.",
    },
    {
      youtubeId: "vA5TTz6BXhY",
      title: "Git & GitHub Crash Course 2025",
      channel: "Traversy Media",
      lang: "en",
      focus: "Curso intensivo de Git y GitHub; fíjate en el flujo de trabajo con ramas y repositorios remotos.",
    },
  ],
  sources: [
    { title: "Pro Git: ¿Qué es Git? (en inglés)", url: "https://git-scm.com/book/en/v2/Getting-Started-What-is-Git%3F" },
    { title: "Pro Git: Branches in a Nutshell (en inglés)", url: "https://git-scm.com/book/en/v2/Git-Branching-Branches-in-a-Nutshell" },
    { title: "Pro Git: Basic Branching and Merging (en inglés)", url: "https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging" },
    { title: "Pro Git: Rebasing (en inglés)", url: "https://git-scm.com/book/en/v2/Git-Branching-Rebasing" },
    { title: "Git: git-reset", url: "https://git-scm.com/docs/git-reset" },
    { title: "Git: git-revert", url: "https://git-scm.com/docs/git-revert" },
    { title: "Git: git-checkout (sección DETACHED HEAD)", url: "https://git-scm.com/docs/git-checkout" },
    { title: "Git: gitignore", url: "https://git-scm.com/docs/gitignore" },
    {
      title: "GitHub Docs: About pull requests",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/about-pull-requests",
    },
    {
      title: "GitHub Docs: About forks",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/working-with-forks/about-forks",
    },
    {
      title: "GitHub Docs: About pull request merges",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/incorporating-changes-from-a-pull-request/about-pull-request-merges",
    },
    {
      title: "GitHub Docs: About pull request reviews",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews",
    },
    {
      title: "GitHub Docs: About protected branches",
      url: "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches",
    },
    { title: "GitHub Docs: About workflows", url: "https://docs.github.com/en/actions/writing-workflows/about-workflows" },
  ],
  reviewed: { date: "2026-12-24", versions: { git: "2.43" } },
};
