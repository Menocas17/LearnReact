import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const useeffectYClosuresObsoletas: LessonDef = {
  id: "react-a-fondo/useeffect-y-closures-obsoletas",
  moduleId: "m11",
  slug: "useeffect-y-closures-obsoletas",
  title: "useEffect y closures obsoletas",
  summary:
    "Un contador de reintentos que se queda en 1: cada render es una fotografía y cada función creada en él lleva su foto en el bolsillo. Cuándo corre un efecto, qué significan las dependencias y la limpieza, por qué un callback ve datos viejos y cómo arreglarlo (updater, dependencias, Effect Events, refs).",
  concepts: ["react.useeffect", "react.stale-closures"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "dH6i3GurZW8",
      title: "Mastering React's useEffect",
      channel: "Jack Herrington",
      lang: "en",
      focus: "Cómo sincronizar con useEffect; fíjate en el array de dependencias y en la limpieza.",
    },
    {
      youtubeId: "hT2yWeHU37U",
      title: "React 19.2 New useEffectEvent Hook: Game Changer or Gimmick?",
      channel: "Jack Herrington",
      lang: "en",
      focus: "useEffectEvent como respuesta a valores obsoletos dentro de efectos; fíjate en qué lee siempre el valor más reciente.",
    },
  ],
  sources: [
    { title: "React: useEffect", url: "https://react.dev/reference/react/useEffect" },
    { title: "React: Synchronizing with Effects", url: "https://react.dev/learn/synchronizing-with-effects" },
    { title: "React: Lifecycle of Reactive Effects", url: "https://react.dev/learn/lifecycle-of-reactive-effects" },
    { title: "React: Separating Events from Effects", url: "https://react.dev/learn/separating-events-from-effects" },
    { title: "React: useEffectEvent", url: "https://react.dev/reference/react/useEffectEvent" },
    { title: "React: State as a Snapshot", url: "https://react.dev/learn/state-as-a-snapshot" },
    { title: "React 19.2 (blog): useEffectEvent", url: "https://react.dev/blog/2025/10/01/react-19-2" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3.0", "react-dom": "19.3.0", typescript: "5.9.3", node: "22" } },
};
