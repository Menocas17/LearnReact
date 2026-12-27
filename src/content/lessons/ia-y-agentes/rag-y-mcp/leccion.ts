import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const ragYMcp: LessonDef = {
  id: "ia-y-agentes/rag-y-mcp",
  moduleId: "m25",
  slug: "rag-y-mcp",
  title: "RAG y MCP",
  summary:
    "Un asistente de ayuda que cita una política de reembolsos que ya no existe: RAG como una biblioteca con bibliotecario (embeddings, similitud coseno, chunking, pgvector y citas) y MCP como el enchufe estándar para exponer esa búsqueda a cualquier agente (servidor y cliente reales por stdio).",
  concepts: ["ai.rag", "ai.mcp"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "T-D1OfcDW1M",
      title: "What is Retrieval-Augmented Generation (RAG)?",
      channel: "IBM Technology",
      lang: "en",
      focus: "Explicación de RAG (recuperación aumentada).",
    },
    {
      youtubeId: "CQywdSdi5iA",
      title: "The Model Context Protocol (MCP)",
      channel: "Anthropic",
      lang: "en",
      focus: "Presentación del Model Context Protocol por Anthropic.",
    },
  ],
  sources: [
    { title: "Anthropic: Embeddings", url: "https://platform.claude.com/docs/en/build-with-claude/embeddings" },
    { title: "Anthropic: Search results (citas para RAG)", url: "https://platform.claude.com/docs/en/build-with-claude/search-results" },
    { title: "Anthropic: Introducing Contextual Retrieval", url: "https://www.anthropic.com/news/contextual-retrieval" },
    { title: "pgvector: README (operadores, índices HNSW e IVFFlat, filtrado)", url: "https://github.com/pgvector/pgvector" },
    { title: "PGlite: extensiones (pgvector)", url: "https://pglite.dev/extensions/" },
    { title: "MCP: What is the Model Context Protocol?", url: "https://modelcontextprotocol.io/docs/getting-started/intro" },
    { title: "MCP: Architecture overview", url: "https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture" },
    { title: "MCP: Build an MCP server", url: "https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server" },
    { title: "MCP: Build an MCP client", url: "https://modelcontextprotocol.io/docs/2026-07-28/develop/build-client" },
    { title: "MCP specification: Transports (stdio)", url: "https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/stdio" },
    { title: "MCP specification: Tools (formato de resultados y manejo de errores)", url: "https://modelcontextprotocol.io/specification/2026-07-28/server/tools" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      Node: "22",
      TypeScript: "5.9.3",
      "@modelcontextprotocol/server": "2.6.0",
      "@modelcontextprotocol/client": "2.6.0",
      "protocolo MCP": "2026-07-28",
      "@electric-sql/pglite": "0.6.4",
      "@electric-sql/pglite-pgvector": "0.2.0",
    },
  },
};
