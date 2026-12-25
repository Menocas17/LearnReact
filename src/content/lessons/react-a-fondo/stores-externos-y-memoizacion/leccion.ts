import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const storesExternosYMemoizacion: LessonDef = {
  id: "react-a-fondo/stores-externos-y-memoizacion",
  moduleId: "m11",
  slug: "stores-externos-y-memoizacion",
  title: "Stores externos y memoización",
  summary:
    "Una campana de notificaciones congelada y una lista que se re-renderiza entera: React compara con Object.is. useSyncExternalStore (subscribe, snapshots inmutables y estables, tearing, servidor) y memo, useMemo y useCallback medidos por conteo de renders: cuándo sirven y cuándo no.",
  concepts: ["react.usesyncexternalstore", "react.memo"],
  minutes: 65,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "NBjycPpPHQQ",
      title: "Why Does No One Use The Right React Hook",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Cuándo useSyncExternalStore es la herramienta correcta para suscribirse a datos externos.",
    },
    {
      youtubeId: "vpE9I_eqHdM",
      title: "Learn React Hooks: useMemo - Simply Explained!",
      channel: "Cosden Solutions",
      lang: "en",
      focus: "useMemo y memoización; fíjate en cuándo el cálculo es lo bastante caro para justificarla.",
    },
  ],
  sources: [
    { title: "react.dev: useSyncExternalStore", url: "https://react.dev/reference/react/useSyncExternalStore" },
    { title: "react.dev: You Might Not Need an Effect (Subscribing to an external store)", url: "https://react.dev/learn/you-might-not-need-an-effect" },
    { title: "react.dev: memo", url: "https://react.dev/reference/react/memo" },
    { title: "react.dev: useMemo", url: "https://react.dev/reference/react/useMemo" },
    { title: "react.dev: useCallback", url: "https://react.dev/reference/react/useCallback" },
    { title: "react.dev: Render and Commit", url: "https://react.dev/learn/render-and-commit" },
    { title: "react.dev: React Compiler", url: "https://react.dev/learn/react-compiler/introduction" },
    { title: "react.dev: React v18.0 (useSyncExternalStore)", url: "https://react.dev/blog/2022/03/29/react-v18" },
    { title: "React blog: React v16.6 (React.memo)", url: "https://legacy.reactjs.org/blog/2018/10/23/react-v-16-6.html" },
    { title: "reactwg/react-18: What is tearing?", url: "https://github.com/reactwg/react-18/discussions/69" },
    { title: "MDN: Object.is()", url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/is" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", node: "22" } },
};
