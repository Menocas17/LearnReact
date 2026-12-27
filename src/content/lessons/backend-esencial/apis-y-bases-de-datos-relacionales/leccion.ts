import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const apisYBasesDeDatosRelacionales: LessonDef = {
  id: "backend-esencial/apis-y-bases-de-datos-relacionales",
  moduleId: "m22",
  slug: "apis-y-bases-de-datos-relacionales",
  title: "APIs y bases de datos relacionales",
  summary:
    "Proyectos duplicados, errores que parecen éxitos y una lista lenta: la API como ventanilla (recursos, verbos idempotentes, códigos de estado, validación en el servidor) y Postgres como archivo estricto (tablas, claves foráneas, JOIN, parámetros e índices comprobados con EXPLAIN en PGlite).",
  concepts: ["back.http-api", "back.postgres"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "-MTSQjw5DrM",
      title: "RESTful APIs in 100 Seconds // Build an API from Scratch with Node.js Express",
      channel: "Fireship",
      lang: "en",
      focus: "Introducción rápida a APIs REST con una API desde cero; úsalo para repasar verbos y recursos.",
    },
    {
      youtubeId: "zsjvFFKOm3c",
      title: "SQL Explained in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Resumen de SQL y del modelo relacional en pocos minutos.",
    },
  ],
  sources: [
    { title: "MDN: Idempotent", url: "https://developer.mozilla.org/en-US/docs/Glossary/Idempotent" },
    { title: "MDN: PATCH", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods/PATCH" },
    { title: "MDN: Códigos de estado HTTP", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status" },
    { title: "MDN: 201 Created", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/201" },
    { title: "MDN: 401 Unauthorized", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/401" },
    { title: "MDN: 403 Forbidden", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403" },
    { title: "MDN: 405 Method Not Allowed", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/405" },
    { title: "MDN: 409 Conflict", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/409" },
    { title: "MDN: 422 Unprocessable Content", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/422" },
    { title: "MDN: Response.ok", url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/ok" },
    { title: "Next.js (docs locales 16.4): route.js", url: "https://nextjs.org/docs/app/api-reference/file-conventions/route" },
    { title: "Zod: documentación", url: "https://zod.dev" },
    { title: "Stripe: Idempotent requests", url: "https://docs.stripe.com/api/idempotent_requests" },
    { title: "PostgreSQL: Introduction to indexes", url: "https://www.postgresql.org/docs/current/indexes-intro.html" },
    { title: "PostgreSQL: Using EXPLAIN", url: "https://www.postgresql.org/docs/current/using-explain.html" },
    { title: "PostgreSQL: Constraints", url: "https://www.postgresql.org/docs/current/ddl-constraints.html" },
    { title: "PGlite", url: "https://pglite.dev" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", zod: "4", postgres: "18 (PGlite 0.5.9)" } },
};
