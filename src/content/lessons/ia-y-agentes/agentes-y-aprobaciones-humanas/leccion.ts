import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const agentesYAprobacionesHumanas: LessonDef = {
  id: "ia-y-agentes/agentes-y-aprobaciones-humanas",
  moduleId: "m25",
  slug: "agentes-y-aprobaciones-humanas",
  title: "Agentes y aprobaciones humanas",
  summary:
    "Un agente que archiva tareas sin preguntar y repite la misma búsqueda: el bucle agéntico y su historial creciente, límites de pasos, tokens y tiempo, errores y atascos, y la aprobación humana (solicitud, decisión, tarjeta en la UI) con la verificación en el servidor que impide falsificarla. Verificado con el AI SDK y modelos simulados.",
  concepts: ["ai.agentes", "ai.human-in-the-loop"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "uhJJgc-0iTQ",
      title: "Building more effective AI agents",
      channel: "Anthropic",
      lang: "en",
      focus: "Cómo plantea Anthropic construir agentes eficaces; no trata las aprobaciones humanas en detalle.",
    },
  ],
  sources: [
    {
      title: "Anthropic: Building effective agents",
      url: "https://www.anthropic.com/engineering/building-effective-agents",
    },
    {
      title: "Claude API Docs: Tutorial, build a tool-using agent",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/build-a-tool-using-agent",
    },
    {
      title: "Claude API Docs: Tool runner (SDK)",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-runner",
    },
    {
      title: "Claude API Docs: Handling stop reasons",
      url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons",
    },
    {
      title: "Claude API Docs: Handle tool calls",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls",
    },
    { title: "AI SDK: Agents overview", url: "https://ai-sdk.dev/docs/agents/overview" },
    { title: "AI SDK: Building agents", url: "https://ai-sdk.dev/docs/agents/building-agents" },
    { title: "AI SDK: Loop control", url: "https://ai-sdk.dev/docs/agents/loop-control" },
    { title: "AI SDK: Tool approvals", url: "https://ai-sdk.dev/docs/agents/tool-approvals" },
    {
      title: "AI SDK Core: Tool calling",
      url: "https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling",
    },
    {
      title: "AI SDK UI: Chatbot tool usage",
      url: "https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage",
    },
    { title: "AI SDK Core: Testing", url: "https://ai-sdk.dev/docs/ai-sdk-core/testing" },
    {
      title: "MDN: AbortSignal",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal",
    },
    {
      title: "MDN: ARIA status role",
      url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/status_role",
    },
    {
      title: "MDN: ARIA alert role",
      url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role",
    },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      typescript: "5.9.3",
      node: "22",
      react: "19",
      ai: "7.1.20",
      zod: "4.6.7",
    },
  },
};
