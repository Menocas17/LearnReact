import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const toolUseYGenerativeUi: LessonDef = {
  id: "ia-y-agentes/tool-use-y-generative-ui",
  moduleId: "m25",
  slug: "tool-use-y-generative-ui",
  title: "Tool use y Generative UI",
  summary:
    "Un asistente que dice «tarea movida» sin mover nada y pinta JSON en el chat: el modelo pide, tu código ejecuta (el ciclo tool_use / tool_result de la API, con sus reglas de formato y de errores, verificado con un servidor falso), el AI SDK con modelos simulados y cómo convertir cada herramienta en un componente de React mientras el stream aún llega.",
  concepts: ["ai.tool-use", "ai.generative-ui"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    {
      title: "Claude API Docs: How tool use works",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works",
    },
    {
      title: "Claude API Docs: Define tools",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools",
    },
    {
      title: "Claude API Docs: Handle tool calls",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls",
    },
    {
      title: "Claude API Docs: Parallel tool use",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/parallel-tool-use",
    },
    {
      title: "Claude API Docs: Handling stop reasons",
      url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons",
    },
    {
      title: "Claude API Docs: Streaming messages",
      url: "https://platform.claude.com/docs/en/build-with-claude/streaming",
    },
    { title: "AI SDK: Tools", url: "https://ai-sdk.dev/docs/foundations/tools" },
    {
      title: "AI SDK Core: Tool calling",
      url: "https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling",
    },
    {
      title: "AI SDK UI: Chatbot tool usage",
      url: "https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage",
    },
    {
      title: "AI SDK UI: Generative user interfaces",
      url: "https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces",
    },
    { title: "AI SDK Core: Testing", url: "https://ai-sdk.dev/docs/ai-sdk-core/testing" },
    { title: "React: Rendering lists (keys)", url: "https://react.dev/learn/rendering-lists" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      typescript: "5.9.3",
      node: "22",
      react: "19",
      ai: "7.1.20",
      zod: "4.6.7",
      "@anthropic-ai/sdk": "1.25.0",
    },
  },
};
