import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const maquinasDeEstado: LessonDef = {
  id: "estado-del-cliente/maquinas-de-estado",
  moduleId: "m17",
  slug: "maquinas-de-estado",
  title: "Máquinas de estado",
  summary:
    "Un botón «Pagar» que cobra dos veces y a veces enseña éxito y error a la vez: de las banderas sueltas a una unión discriminada, de ahí a una tabla de transiciones con useReducer y, cuando compensa, a XState (estados, eventos, guards, acciones y can) con un torniquete como modelo.",
  concepts: ["state.maquinas"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "react.dev: Choosing the State Structure (evitar estado contradictorio)", url: "https://react.dev/learn/choosing-the-state-structure" },
    { title: "react.dev: Extracting State Logic into a Reducer", url: "https://react.dev/learn/extracting-state-logic-into-a-reducer" },
    { title: "react.dev: useReducer", url: "https://react.dev/reference/react/useReducer" },
    { title: "TypeScript Handbook: Narrowing (uniones discriminadas y exhaustividad con never)", url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions" },
    { title: "Stately: XState (visión general, v5)", url: "https://stately.ai/docs/xstate" },
    { title: "Stately: Machines (setup y createMachine)", url: "https://stately.ai/docs/machines" },
    { title: "Stately: Transitions", url: "https://stately.ai/docs/transitions" },
    { title: "Stately: Guards", url: "https://stately.ai/docs/guards" },
    { title: "Harel (1987): Statecharts: A visual formalism for complex systems", url: "https://doi.org/10.1016/0167-6423(87)90035-9" },
    { title: "Stately: XState y React (@xstate/react)", url: "https://stately.ai/docs/xstate-react" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3", typescript: "5.9.3", xstate: "5.33.5", "@xstate/react": "6.1.0", node: "22" },
  },
};
