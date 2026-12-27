import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const seguridadConLlmsYEvals: LessonDef = {
  id: "ia-y-agentes/seguridad-con-llms-y-evals",
  moduleId: "m25",
  slug: "seguridad-con-llms-y-evals",
  title: "Seguridad con LLMs y evals",
  summary:
    "Un asistente que cierra 14 tareas por una frase escondida en una descripción, y un cambio de prompt que nadie sabe medir: inyección directa e indirecta, mínimo privilegio, salida no confiable y límites (OWASP LLM Top 10), y evals con casos, calificadores, trazas, costos y percentiles, todo con modelos simulados.",
  concepts: ["ai.seguridad", "ai.evals"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "jrHRe9lSqqA",
      title: "What Is a Prompt Injection Attack?",
      channel: "IBM Technology",
      lang: "en",
      focus: "Qué es un ataque de prompt injection.",
    },
    {
      youtubeId: "3rlYBCDK0K4",
      title: "AI Eval Concepts Explained in 15 Minutes",
      channel: "Hamel Husain",
      lang: "en",
      focus: "Conceptos básicos de evals de IA.",
    },
  ],
  sources: [
    { title: "OWASP GenAI Security Project: Top 10 para aplicaciones LLM (edición 2025)", url: "https://genai.owasp.org/llm-top-10/" },
    { title: "OWASP: LLM01:2025 Prompt Injection", url: "https://genai.owasp.org/llmrisk/llm01-prompt-injection/" },
    { title: "OWASP: LLM05:2025 Improper Output Handling", url: "https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/" },
    { title: "OWASP: LLM06:2025 Excessive Agency", url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/" },
    { title: "OWASP: LLM07:2025 System Prompt Leakage", url: "https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/" },
    { title: "OWASP: LLM10:2025 Unbounded Consumption", url: "https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/" },
    { title: "OWASP GenAI: página «Top 10 para LLM 2026»", url: "https://genai.owasp.org/top-10-for-llm-applications-2026/" },
    {
      title: "Anthropic: Mitigate jailbreaks and prompt injections",
      url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks",
    },
    {
      title: "Anthropic: Define success criteria and build evaluations",
      url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests",
    },
    { title: "AI SDK: Testing (MockLanguageModelV4 y ai/test)", url: "https://ai-sdk.dev/docs/ai-sdk-core/testing" },
    { title: "AI SDK: Telemetry", url: "https://ai-sdk.dev/docs/ai-sdk-core/telemetry" },
    {
      title: "react.dev: Common components (dangerouslySetInnerHTML)",
      url: "https://react.dev/reference/react-dom/components/common",
    },
    { title: "MDN: Object.hasOwn()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", node: "22", react: "19.3", ai: "7.1.20" } },
};
