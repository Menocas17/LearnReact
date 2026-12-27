import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const streamingEnLaUiYStructuredOutputs: LessonDef = {
  id: "ia-y-agentes/streaming-en-la-ui-y-structured-outputs",
  moduleId: "m25",
  slug: "streaming-en-la-ui-y-structured-outputs",
  title: "Streaming en la UI y structured outputs",
  summary:
    "Una respuesta que tarda y un JSON que a veces llega roto: leer SSE por trozos, cancelar con AbortController de punta a punta (verificado con Next.js 16 y un servidor falso) y exigir siempre un esquema Zod a la salida del modelo.",
  concepts: ["ai.streaming-ui", "ai.structured-outputs"],
  minutes: 85,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "mojZpktAiYQ",
      title: "A Complete Guide To Vercel’s AI SDK // The ESSENTIAL Tool For Shipping AI Apps",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Guía del AI SDK de Vercel: streaming en la UI y salidas estructuradas.",
    },
  ],
  sources: [
    { title: "Claude: Streaming messages", url: "https://platform.claude.com/docs/en/build-with-claude/streaming" },
    { title: "Claude: Structured outputs", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs" },
    { title: "Claude: Handling stop reasons", url: "https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons" },
    { title: "Claude API: Errors", url: "https://platform.claude.com/docs/en/api/errors" },
    { title: "WHATWG HTML: Server-sent events", url: "https://html.spec.whatwg.org/multipage/server-sent-events.html" },
    { title: "MDN: Using server-sent events", url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events" },
    { title: "MDN: EventSource", url: "https://developer.mozilla.org/en-US/docs/Web/API/EventSource" },
    { title: "MDN: Using readable streams", url: "https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams" },
    { title: "MDN: TextDecoder.decode()", url: "https://developer.mozilla.org/en-US/docs/Web/API/TextDecoder/decode" },
    { title: "MDN: AbortController", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortController" },
    { title: "MDN: AbortSignal", url: "https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal" },
    { title: "React: StrictMode", url: "https://react.dev/reference/react/StrictMode" },
    { title: "React: useEffect", url: "https://react.dev/reference/react/useEffect" },
    { title: "Zod: Defining schemas", url: "https://zod.dev/api" },
    { title: "Anthropic TypeScript SDK", url: "https://github.com/anthropics/anthropic-sdk-typescript" },
    {
      title: "Next.js: Route Handlers (node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md)",
      url: "https://nextjs.org/docs/app/getting-started/route-handlers",
    },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3.0", next: "16.4.6", zod: "4.6.7", "@anthropic-ai/sdk": "1.25.0", typescript: "5.9.3", node: "22" },
  },
};
