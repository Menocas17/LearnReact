import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const testingLibraryYTestsAsincronos: LessonDef = {
  id: "testing/testing-library-y-tests-asincronos",
  moduleId: "m19",
  slug: "testing-library-y-tests-asincronos",
  title: "Testing Library y tests asíncronos",
  summary:
    "Un test en verde con el botón roto: probar como un cliente misterioso. Consultas por rol, user-event frente a fireEvent, limpieza, y la paciencia del test (findBy, waitFor, falsos positivos) con renderHook para hooks.",
  concepts: ["test.rtl", "test.async"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "8Xwq35cPwYg",
      title: "React Testing for Beginners: Start Here!",
      channel: "Programming with Mosh",
      lang: "en",
      focus: "Introducción al testing en React con Vitest y React Testing Library; fíjate en cómo se consultan los elementos y se simulan interacciones.",
    },
  ],
  sources: [
    { title: "Testing Library: Guiding Principles", url: "https://testing-library.com/docs/guiding-principles" },
    { title: "Testing Library: About Queries (prioridad y tipos de consulta)", url: "https://testing-library.com/docs/queries/about" },
    { title: "Testing Library: ByRole", url: "https://testing-library.com/docs/queries/byrole" },
    { title: "Testing Library: Async Methods (waitFor, findBy)", url: "https://testing-library.com/docs/dom-testing-library/api-async" },
    { title: "Testing Library: user-event, introducción", url: "https://testing-library.com/docs/user-event/intro" },
    { title: "Testing Library: React Testing Library API (render, cleanup, renderHook, act)", url: "https://testing-library.com/docs/react-testing-library/api" },
    { title: "Testing Library: React Testing Library setup (limpieza automática)", url: "https://testing-library.com/docs/react-testing-library/setup" },
    { title: "Vitest: Test Environment", url: "https://vitest.dev/guide/environment" },
    { title: "jsdom (README: sin layout ni render)", url: "https://github.com/jsdom/jsdom" },
    { title: "React: act", url: "https://react.dev/reference/react/act" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      react: "19.3.0",
      "@testing-library/react": "16.3.3",
      "@testing-library/dom": "10.4.2",
      "@testing-library/user-event": "14.6.15",
      vitest: "5.1.2",
      jsdom: "31.3.0",
      node: "22",
    },
  },
};
