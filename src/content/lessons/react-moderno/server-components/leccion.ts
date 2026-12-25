import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const serverComponents: LessonDef = {
  id: "react-moderno/server-components",
  moduleId: "m12",
  slug: "server-components",
  title: "Server Components",
  summary:
    "Un botón de «me gusta» que rompe el build: qué es un Server Component, qué marca realmente `\"use client\"` (una frontera en el grafo de imports) y por qué `\"use server\"` no es su pareja, qué props pueden cruzar la frontera (serializables), cómo meter un Server Component dentro de uno cliente con children y qué viaja entero al navegador.",
  concepts: ["react.server-components"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React: Server Components", url: "https://react.dev/reference/rsc/server-components" },
    { title: "React: 'use client'", url: "https://react.dev/reference/rsc/use-client" },
    { title: "React: 'use server'", url: "https://react.dev/reference/rsc/use-server" },
    { title: "React: use", url: "https://react.dev/reference/react/use" },
    { title: "Next.js: Server and Client Components", url: "https://nextjs.org/docs/app/getting-started/server-and-client-components" },
    { title: "Next.js: The Server and Client Boundary", url: "https://nextjs.org/docs/app/guides/server-and-client-boundary" },
    { title: "Next.js: directiva use client", url: "https://nextjs.org/docs/app/api-reference/directives/use-client" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", next: "16.4.6", typescript: "5.9.3", node: "22" } },
};
