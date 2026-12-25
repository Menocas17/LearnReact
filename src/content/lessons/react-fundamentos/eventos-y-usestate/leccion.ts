import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const eventosYUsestate: LessonDef = {
  id: "react-fundamentos/eventos-y-usestate",
  moduleId: "m10",
  slug: "eventos-y-usestate",
  title: "Eventos y useState",
  summary:
    "Un botón que compra solo al abrir la página y un «+3» que suma uno: pasar la función en vez de llamarla, qué recibe un handler y el estado como una foto por render, vista como fotogramas de una película.",
  concepts: ["react.eventos", "react.usestate"],
  minutes: 55,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "V9i3cGD-mts",
      title: "Learn React Hooks: useState - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "useState como memoria del componente entre renders; fíjate en que actualizar el estado dispara un nuevo render.",
    },
  ],
  sources: [
    { title: "react.dev: Responding to Events", url: "https://react.dev/learn/responding-to-events" },
    { title: "react.dev: State: A Component's Memory", url: "https://react.dev/learn/state-a-components-memory" },
    { title: "react.dev: State as a Snapshot", url: "https://react.dev/learn/state-as-a-snapshot" },
    { title: "react.dev: useState", url: "https://react.dev/reference/react/useState" },
    {
      title: "react.dev: Common components (eventos de React)",
      url: "https://react.dev/reference/react-dom/components/common",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
