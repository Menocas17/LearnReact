import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const memoizacionYComplejidad: LessonDef = {
  id: "funcional-y-patrones/memoizacion-y-complejidad",
  moduleId: "m06",
  slug: "memoizacion-y-complejidad",
  title: "Memoización y complejidad práctica",
  summary:
    "Una tabla que se arrastra con 5 000 pedidos y una caché que nunca deja de crecer: cuándo un find dentro de un map es un problema, Set y Map frente a includes, ordenar sin mutar, medir sin mentirte, memoizar con claves correctas, límites de caché, WeakMap y por qué useMemo es otra cosa.",
  concepts: ["fp.memoizacion", "algo.complejidad"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "_1drYP7Zm_Q",
      title: "What is Memoization?",
      channel: "Steve Griffith - Prof3ssorSt3v3",
      lang: "en",
      focus: "Introducción a la memoización como caché de resultados; relaciónala con las funciones puras.",
    },
    {
      youtubeId: "dO9LQsIpavM",
      title: "JavaScript Memoization Made Simple!",
      channel: "The Code Creative",
      lang: "en",
      focus: "Memoización explicada paso a paso; fíjate en cómo se construye la caché.",
    },
  ],
  sources: [
    {
      title: "MDN: Map (claves, SameValueZero y acceso sublineal)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map",
    },
    {
      title: "MDN: Set (has frente a Array.prototype.includes)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set",
    },
    {
      title: "MDN: WeakMap",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakMap",
    },
    {
      title: "MDN: Array.prototype.includes()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/includes",
    },
    {
      title: "MDN: Array.prototype.sort()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/sort",
    },
    {
      title: "MDN: Performance.now()",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Performance/now",
    },
    {
      title: "MDN: WeakRef (por qué no depender del recolector de basura)",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/WeakRef",
    },
    { title: "react.dev: useMemo", url: "https://es.react.dev/reference/react/useMemo" },
    { title: "react.dev: memo", url: "https://es.react.dev/reference/react/memo" },
    {
      title: "react.dev: No necesitas un Efecto (memoizar cálculos costosos)",
      url: "https://es.react.dev/learn/you-might-not-need-an-effect",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", react: "19.3" } },
};
