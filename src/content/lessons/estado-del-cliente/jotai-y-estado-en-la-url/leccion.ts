import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const jotaiYEstadoEnLaUrl: LessonDef = {
  id: "estado-del-cliente/jotai-y-estado-en-la-url",
  moduleId: "m17",
  slug: "jotai-y-estado-en-la-url",
  title: "Jotai y estado en la URL",
  summary:
    "Un enlace a la tienda que no lleva los filtros: el estado como notas en un corcho (átomos de Jotai: la casilla no guarda el valor, el store sí) o en un sobre (la URL, con nuqs: parsers, valores por defecto, historial y servidor).",
  concepts: ["state.jotai", "state.url-nuqs"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "QsyqKuKUYCA",
      title: "Jotai React State Management Tutorial - Jotai Crash Course For Beginners",
      channel: "PedroTech",
      lang: "en",
      focus: "Introducción a Jotai para principiantes; fíjate en el modelo de átomos y átomos derivados frente a un store único.",
    },
  ],
  sources: [
    { title: "Jotai: Introduction", url: "https://jotai.org/docs/introduction" },
    { title: "Jotai: atom", url: "https://jotai.org/docs/core/atom" },
    { title: "Jotai: useAtom", url: "https://jotai.org/docs/core/use-atom" },
    { title: "Jotai: Provider", url: "https://jotai.org/docs/core/provider" },
    { title: "Jotai: Store", url: "https://jotai.org/docs/core/store" },
    { title: "React: useContext (re-renderizados)", url: "https://react.dev/reference/react/useContext" },
    { title: "React: useSyncExternalStore", url: "https://react.dev/reference/react/useSyncExternalStore" },
    { title: "nuqs: Getting started", url: "https://nuqs.dev/docs" },
    { title: "nuqs: Basic usage", url: "https://nuqs.dev/docs/basic-usage" },
    { title: "nuqs: Built-in parsers", url: "https://nuqs.dev/docs/parsers/built-in" },
    { title: "nuqs: Options", url: "https://nuqs.dev/docs/options" },
    { title: "nuqs: Adapters", url: "https://nuqs.dev/docs/adapters" },
    { title: "nuqs: Server-side usage", url: "https://nuqs.dev/docs/server-side" },
    { title: "MDN: URLSearchParams", url: "https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams" },
    { title: "Next.js: page.js (searchParams)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/page" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { jotai: "3.1", nuqs: "2.10", next: "16", react: "19", typescript: "5.9.3", node: "22" },
  },
};
