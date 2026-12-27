import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const llmsYLlamarlosDesdeElServidor: LessonDef = {
  id: "ia-y-agentes/llms-y-llamarlos-desde-el-servidor",
  moduleId: "m25",
  slug: "llms-y-llamarlos-desde-el-servidor",
  title: "LLMs y cómo llamarlos desde el servidor",
  summary:
    "Un asistente que inventa tareas, una factura que se dispara y una API key en el bundle: tokens, ventana de contexto, coste, latencia y alucinaciones según la documentación oficial, y una ruta de servidor que protege la clave, limita y valida (verificada contra un servidor HTTP falso).",
  concepts: ["ai.llms", "ai.arquitectura"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "H7LZb20-fUY",
      title: "Claude API Crash Course #1 - Introduction & Setup",
      channel: "Net Ninja",
      lang: "en",
      focus: "Primer capítulo de un curso sobre la API de Claude: instalación y primera llamada.",
    },
  ],
  sources: [
    { title: "Claude: Context windows", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows" },
    { title: "Claude: Glossary (tokens, latency, temperature, TTFT)", url: "https://platform.claude.com/docs/en/about-claude/glossary" },
    { title: "Claude: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting" },
    { title: "Claude: Reduce hallucinations", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations" },
    { title: "Claude: Reducing latency", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency" },
    { title: "Claude API: Overview (headers, endpoints, request size)", url: "https://platform.claude.com/docs/en/api/overview" },
    { title: "Claude: Developer API keys", url: "https://platform.claude.com/docs/en/manage-claude/api-keys" },
    { title: "Claude API: Rate limits (RPM/ITPM/OTPM, spend limits, headers)", url: "https://platform.claude.com/docs/en/api/rate-limits" },
    { title: "Claude API: Errors", url: "https://platform.claude.com/docs/en/api/errors" },
    { title: "Anthropic TypeScript SDK", url: "https://github.com/anthropics/anthropic-sdk-typescript" },
    { title: "Claude: Handling stop reasons", url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons" },
    {
      title: "Next.js: Environment Variables (node_modules/next/dist/docs/01-app/02-guides/environment-variables.md)",
      url: "https://nextjs.org/docs/app/guides/environment-variables",
    },
    {
      title: "Next.js: Route Handlers (node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md)",
      url: "https://nextjs.org/docs/app/getting-started/route-handlers",
    },
    { title: "MDN: Request.signal", url: "https://developer.mozilla.org/en-US/docs/Web/API/Request/signal" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { next: "16.4.6", "@anthropic-ai/sdk": "1.25.0", typescript: "5.9.3", node: "22" },
  },
};
