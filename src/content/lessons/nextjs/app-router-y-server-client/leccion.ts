import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const appRouterYServerClient: LessonDef = {
  id: "nextjs/app-router-y-server-client",
  moduleId: "m21",
  slug: "app-router-y-server-client",
  title: "App Router: rutas, layouts y Server/Client Components",
  summary:
    "Un menú que pierde lo escrito al navegar y una carpeta que da 404: las carpetas y archivos especiales del App Router (page, layout, grupos, carpetas privadas, segmentos dinámicos), cómo navega Link sin recargar, y dónde se ejecuta cada componente (servidor, navegador o ambos) y dónde poner la directiva \"use client\".",
  concepts: ["next.app-router", "next.server-client"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "Qdkg_mrniLk",
      title: "When & Where to Add “use client” in React / Next.js (Client Components vs Server Components)",
      channel: "ByteGrad",
      lang: "en",
      focus: "Explica cuándo usar \"use client\" y dónde queda la frontera entre Server y Client Components; compáralo con la regla de esta lección.",
    },
  ],
  sources: [
    { title: "Next.js: Layouts and Pages", url: "https://nextjs.org/docs/app/getting-started/layouts-and-pages" },
    { title: "Next.js: Linking and Navigating", url: "https://nextjs.org/docs/app/getting-started/linking-and-navigating" },
    { title: "Next.js: Project structure and organization", url: "https://nextjs.org/docs/app/getting-started/project-structure" },
    { title: "Next.js: Dynamic Route Segments", url: "https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes" },
    { title: "Next.js: layout.js", url: "https://nextjs.org/docs/app/api-reference/file-conventions/layout" },
    { title: "Next.js: Server and Client Components", url: "https://nextjs.org/docs/app/getting-started/server-and-client-components" },
    { title: "Next.js: The Server and Client Boundary", url: "https://nextjs.org/docs/app/guides/server-and-client-boundary" },
    { title: "Next.js: directiva use client", url: "https://nextjs.org/docs/app/api-reference/directives/use-client" },
    { title: "React: 'use client'", url: "https://react.dev/reference/rsc/use-client" },
  ],
  reviewed: { date: "2026-12-24", versions: { next: "16.4.6", react: "19.3.0", typescript: "5.9.3", node: "22" } },
};
