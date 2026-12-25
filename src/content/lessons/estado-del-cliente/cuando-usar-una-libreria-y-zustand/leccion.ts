import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cuandoUsarUnaLibreriaYZustand: LessonDef = {
  id: "estado-del-cliente/cuando-usar-una-libreria-y-zustand",
  moduleId: "m17",
  slug: "cuando-usar-una-libreria-y-zustand",
  title: "¿Necesitas una librería? Y Zustand",
  summary:
    "Un panel lateral que re-renderiza media app: cómo decidir entre estado local, levantado, children, Context y un store; por qué Context renderiza a todos sus lectores; y cómo funciona Zustand por dentro (store, set con merge, selectores, subscribe) comparado con useSyncExternalStore.",
  concepts: ["state.cuando", "state.zustand"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "fZPgBnL2x-Q",
      title: "Zustand React State Management Course (Simple Redux Alternative)",
      channel: "freeCodeCamp.org",
      lang: "en",
      focus: "Curso de Zustand como alternativa simple a Redux; fíjate en cómo se define un store y cómo los componentes se suscriben solo a lo que necesitan.",
    },
  ],
  sources: [
    { title: "React: Sharing State Between Components", url: "https://react.dev/learn/sharing-state-between-components" },
    { title: "React: Passing Data Deeply with Context", url: "https://react.dev/learn/passing-data-deeply-with-context" },
    { title: "React: Scaling Up with Reducer and Context", url: "https://react.dev/learn/scaling-up-with-reducer-and-context" },
    { title: "React: useContext", url: "https://react.dev/reference/react/useContext" },
    { title: "React: useSyncExternalStore", url: "https://react.dev/reference/react/useSyncExternalStore" },
    { title: "React: Choosing the State Structure", url: "https://react.dev/learn/choosing-the-state-structure" },
    { title: "Zustand: Introduction", url: "https://zustand.docs.pmnd.rs/learn/getting-started/introduction" },
    { title: "Zustand: create", url: "https://zustand.docs.pmnd.rs/reference/apis/create" },
    { title: "Zustand: Prevent rerenders with useShallow", url: "https://zustand.docs.pmnd.rs/learn/guides/prevent-rerenders-with-use-shallow" },
    { title: "Zustand: Beginner TypeScript", url: "https://zustand.docs.pmnd.rs/learn/guides/beginner-typescript" },
    { title: "Zustand: Setup with Next.js", url: "https://zustand.docs.pmnd.rs/learn/guides/nextjs" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3.0", typescript: "5.9.3", node: "22", zustand: "5.1.1" },
  },
};
