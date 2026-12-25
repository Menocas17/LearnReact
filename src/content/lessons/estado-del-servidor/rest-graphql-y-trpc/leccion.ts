import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const restGraphqlYTrpc: LessonDef = {
  id: "estado-del-servidor/rest-graphql-y-trpc",
  moduleId: "m16",
  slug: "rest-graphql-y-trpc",
  title: "REST, GraphQL y tRPC",
  summary:
    "Una pantalla de perfil con tres peticiones en cascada, campos que sobran y un fullName que no existe: qué problema resuelve cada estilo (recursos HTTP, consultas con selección de campos, procedimientos tipados), qué trampas tiene cada uno (fetch y los 404, GraphQL y el 200 con errors, tipos que se borran) y cuándo elegir cada uno.",
  concepts: ["api.rest-graphql-trpc"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "veAb1fSp1Lk",
      title: "tRPC, gRPC, GraphQL or REST: when to use what?",
      channel: "Software Developer Diaries",
      lang: "en",
      focus: "Comparación anunciada en el título entre tRPC, gRPC, GraphQL y REST; úsala para contrastar cuándo conviene cada estilo de API.",
    },
  ],
  sources: [
    { title: "MDN: fetch()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch" },
    { title: "MDN: HTTP request methods", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods" },
    { title: "MDN: Idempotent", url: "https://developer.mozilla.org/en-US/docs/Glossary/Idempotent" },
    { title: "GraphQL: Introduction to GraphQL", url: "https://graphql.org/learn/" },
    { title: "GraphQL: Queries", url: "https://graphql.org/learn/queries/" },
    { title: "GraphQL: Serving over HTTP", url: "https://graphql.org/learn/serving-over-http/" },
    { title: "tRPC: Concepts", url: "https://trpc.io/docs/concepts" },
    { title: "tRPC: Quickstart", url: "https://trpc.io/docs/quickstart" },
    { title: "TypeScript: Mapped types", url: "https://www.typescriptlang.org/docs/handbook/2/mapped-types.html" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { typescript: "5.9.3", node: "22", "@trpc/server": "11.37.2", graphql: "17.1.0", zod: "4.6.7" },
  },
};
