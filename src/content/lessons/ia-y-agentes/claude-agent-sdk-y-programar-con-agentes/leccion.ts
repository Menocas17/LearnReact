import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const claudeAgentSdkYProgramarConAgentes: LessonDef = {
  id: "ia-y-agentes/claude-agent-sdk-y-programar-con-agentes",
  moduleId: "m25",
  slug: "claude-agent-sdk-y-programar-con-agentes",
  title: "Claude Agent SDK y programar con agentes",
  summary:
    "Un agente nocturno que \"arregla\" los tests debilitándolos: el contratista con llavero. Cómo entrega el Agent SDK las llaves (query, herramientas, permisos y hooks, leídos de la doc oficial y comprobados con el compilador) y cómo trabajar con agentes que programan: especificación, plan, implementación y revisión con una comprobación que el agente no puede saltarse.",
  concepts: ["ai.agent-sdk", "ai.programar-con-agentes"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "TqC1qOfiVcQ",
      title: "Claude Agent SDK [Full Workshop] — Thariq Shihipar, Anthropic",
      channel: "AI Engineer",
      lang: "en",
      focus: "Taller sobre Claude Agent SDK impartido por una persona de Anthropic; es largo, úsalo como referencia.",
    },
  ],
  sources: [
    { title: "Claude Agent SDK: overview", url: "https://code.claude.com/docs/en/agent-sdk/overview" },
    { title: "Claude Agent SDK: quickstart", url: "https://code.claude.com/docs/en/agent-sdk/quickstart" },
    { title: "Claude Agent SDK: how the agent loop works", url: "https://code.claude.com/docs/en/agent-sdk/agent-loop" },
    { title: "Claude Agent SDK: configure permissions", url: "https://code.claude.com/docs/en/agent-sdk/permissions" },
    { title: "Claude Agent SDK: hooks", url: "https://code.claude.com/docs/en/agent-sdk/hooks" },
    { title: "Claude Agent SDK: custom tools", url: "https://code.claude.com/docs/en/agent-sdk/custom-tools" },
    { title: "Claude Agent SDK: TypeScript reference", url: "https://code.claude.com/docs/en/agent-sdk/typescript" },
    { title: "Claude Code: best practices", url: "https://code.claude.com/docs/en/best-practices" },
    { title: "Claude Code: permission modes (plan mode)", url: "https://code.claude.com/docs/en/permission-modes" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      Node: "22",
      TypeScript: "5.9.3",
      "@anthropic-ai/claude-agent-sdk": "0.3.358",
      "Claude Code": "2.1.358",
    },
  },
};
