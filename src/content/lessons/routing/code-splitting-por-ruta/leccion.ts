import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const codeSplittingPorRuta: LessonDef = {
  id: "routing/code-splitting-por-ruta",
  moduleId: "m15",
  slug: "code-splitting-por-ruta",
  title: "Code splitting por ruta",
  summary:
    "La home pesa lo que pesa toda la app y, tras un despliegue, una ruta se queda en blanco: `import()` como punto de corte del bundler, `React.lazy` como momento de la carga, Suspense como frontera de espera, la precarga para adelantarse al clic, y qué hacer cuando el chunk no llega (error boundaries, reintentos, Vite y Next).",
  concepts: ["routing.code-splitting"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "JU6sl_yyZqs",
      title: "Speed Up Your React Apps With Code Splitting",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Code splitting en React con React.lazy; relaciónalo con dividir el código por ruta.",
    },
  ],
  sources: [
    { title: "React: lazy", url: "https://react.dev/reference/react/lazy" },
    { title: "React: Suspense", url: "https://react.dev/reference/react/Suspense" },
    { title: "React: Component (Error Boundaries)", url: "https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary" },
    { title: "React: startTransition", url: "https://react.dev/reference/react/startTransition" },
    { title: "React 16.6: lazy(), memo() y contextType", url: "https://legacy.reactjs.org/blog/2018/10/23/react-v-16-6.html" },
    { title: "MDN: import()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import" },
    { title: "Next.js: Lazy Loading (guía incluida en la versión instalada)", url: "https://nextjs.org/docs/app/guides/lazy-loading" },
    { title: "Next.js: Prefetching", url: "https://nextjs.org/docs/app/guides/prefetching" },
    { title: "Next.js: componente Link (prop prefetch)", url: "https://nextjs.org/docs/app/api-reference/components/link#prefetch" },
    { title: "Next.js: Production checklist", url: "https://nextjs.org/docs/app/guides/production-checklist" },
    { title: "Vite: Dynamic Import y Async Chunk Loading Optimization", url: "https://vite.dev/guide/features#dynamic-import" },
    { title: "Vite: Build, Load Error Handling", url: "https://vite.dev/guide/build#load-error-handling" },
    { title: "esbuild: Splitting", url: "https://esbuild.github.io/api/#splitting" },
    { title: "React Router: Code splitting (modo framework)", url: "https://reactrouter.com/explanation/code-splitting" },
    { title: "React Router: Route Object, lazy (modo data)", url: "https://reactrouter.com/start/data/route-object#lazy" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3.0", next: "16.4.6", vite: "8.4.6", esbuild: "0.28.2", typescript: "5.9.3", node: "22" },
  },
};
