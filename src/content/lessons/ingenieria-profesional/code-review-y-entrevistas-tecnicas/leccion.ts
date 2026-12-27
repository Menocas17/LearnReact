import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const codeReviewYEntrevistasTecnicas: LessonDef = {
  id: "ingenieria-profesional/code-review-y-entrevistas-tecnicas",
  moduleId: "m24",
  slug: "code-review-y-entrevistas-tecnicas",
  title: "Code review y entrevistas técnicas",
  summary:
    "Un PR de 41 archivos aprobado en diez minutos y una entrevista con live coding el viernes: el estándar de la revisión, PRs pequeños, comentarios etiquetados y con motivo, cómo recibirlos, y un orden de trabajo (criterio propio) para live coding, diseño de frontend y preguntas de comportamiento.",
  concepts: ["eng.code-review", "eng.entrevistas"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "Google Engineering Practices: The Standard of Code Review", url: "https://google.github.io/eng-practices/review/reviewer/standard.html" },
    { title: "Google Engineering Practices: What to look for in a code review", url: "https://google.github.io/eng-practices/review/reviewer/looking-for.html" },
    { title: "Google Engineering Practices: Navigating a CL in review", url: "https://google.github.io/eng-practices/review/reviewer/navigate.html" },
    { title: "Google Engineering Practices: How to write code review comments", url: "https://google.github.io/eng-practices/review/reviewer/comments.html" },
    { title: "Google Engineering Practices: Speed of Code Reviews", url: "https://google.github.io/eng-practices/review/reviewer/speed.html" },
    { title: "Google Engineering Practices: Small CLs", url: "https://google.github.io/eng-practices/review/developer/small-cls.html" },
    { title: "Google Engineering Practices: Writing good CL descriptions", url: "https://google.github.io/eng-practices/review/developer/cl-descriptions.html" },
    { title: "Google Engineering Practices: How to handle reviewer comments", url: "https://google.github.io/eng-practices/review/developer/handling-comments.html" },
    {
      title: "GitHub Docs: About pull request reviews",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews",
    },
    {
      title: "GitHub Docs: Helping others review your changes",
      url: "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/getting-started/helping-others-review-your-changes",
    },
    { title: "MDN: Array.prototype.sort()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort" },
    { title: "MDN: Array.prototype.reduce()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce" },
    { title: "React: Updating Arrays in State", url: "https://react.dev/learn/updating-arrays-in-state" },
  ],
  reviewed: { date: "2026-12-24", versions: { Node: "22", TypeScript: "5.9.3", React: "19.3.0" } },
};
