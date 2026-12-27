import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const productoProduccionYDefensa: LessonDef = {
  id: "capstone/producto-produccion-y-defensa",
  moduleId: "m26",
  slug: "producto-produccion-y-defensa",
  title: "Producto, producción y defensa",
  summary:
    "Un PR de 9.842 líneas que nadie sabe si está terminado: fijar el alcance con un apetito (Shape Up), pasar una puerta de producción en cinco áreas (tests, accesibilidad, performance, seguridad y observabilidad) y defender cada decisión con ADR y evidencia en una entrevista simulada.",
  concepts: ["capstone.alcance", "capstone.produccion", "capstone.defensa"],
  minutes: 90,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "Shape Up (Basecamp): apetito, tiempo fijo y alcance variable (capítulo 3 de la parte 1)", url: "https://basecamp.com/shapeup/1.2-chapter-03" },
    { title: "Shape Up (Basecamp): trabajo «shaped» y ciclos de seis semanas (capítulo 2)", url: "https://basecamp.com/shapeup/1.1-chapter-02" },
    { title: "Shape Up (Basecamp): mesa de apuestas y circuit breaker (capítulo 8)", url: "https://basecamp.com/shapeup/2.2-chapter-08" },
    { title: "Shape Up (Basecamp): glosario (scope hammering, circuit breaker)", url: "https://basecamp.com/shapeup/4.5-appendix-06" },
    { title: "Michael Nygard: Documenting Architecture Decisions", url: "https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions" },
    { title: "Next.js (doc de la versión instalada): Production checklist", url: "https://nextjs.org/docs/app/guides/production-checklist" },
    { title: "Next.js (doc de la versión instalada): Environment Variables", url: "https://nextjs.org/docs/app/guides/environment-variables" },
    { title: "Next.js (doc de la versión instalada): Instrumentation", url: "https://nextjs.org/docs/app/guides/instrumentation" },
    { title: "Next.js (doc de la versión instalada): OpenTelemetry", url: "https://nextjs.org/docs/app/guides/open-telemetry" },
    { title: "web.dev: Web Vitals", url: "https://web.dev/articles/vitals" },
    { title: "W3C WAI: Preliminary Checks for Web Accessibility", url: "https://www.w3.org/WAI/test-evaluate/preliminary/" },
    { title: "W3C WAI: Understanding SC 1.4.3 Contrast (Minimum)", url: "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html" },
    { title: "OWASP Top 10:2025 (aplicaciones web)", url: "https://top10.owasp.org/2025" },
    { title: "OWASP GenAI Security Project: Top 10 para aplicaciones LLM", url: "https://genai.owasp.org/llm-top-10/" },
    { title: "Google SRE Book: Monitoring Distributed Systems", url: "https://sre.google/sre-book/monitoring-distributed-systems/" },
    { title: "The Twelve-Factor App: Config", url: "https://12factor.net/config" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", next: "16.4.6" } },
};
