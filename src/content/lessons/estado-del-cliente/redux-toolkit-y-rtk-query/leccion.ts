import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reduxToolkitYRtkQuery: LessonDef = {
  id: "estado-del-cliente/redux-toolkit-y-rtk-query",
  moduleId: "m17",
  slug: "redux-toolkit-y-rtk-query",
  title: "Redux Toolkit y RTK Query",
  summary:
    "Un pedido cancelado que sigue en la lista y un globito que parpadea: Redux como libro de actas (store, reducers puros, selectores que comparan referencias), Immer dentro de createSlice, createAsyncThunk y RTK Query con cajones por clave, suscriptores y etiquetas de invalidación.",
  concepts: ["state.redux-toolkit", "state.rtk-query"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "sKJU5_3Vx0A",
      title: "Learn RTK Query in 30 Minutes - React Redux Toolkit RTK Query Tutorial For Beginners",
      channel: "PedroTech",
      lang: "en",
      focus: "Introducción a RTK Query con Redux Toolkit; fíjate en cómo se define la API y cómo se obtienen los datos con hooks generados.",
    },
  ],
  sources: [
    { title: "Redux: Why Redux Toolkit is how you should use Redux", url: "https://redux.js.org/introduction/why-rtk-is-redux-today" },
    { title: "Redux Essentials, Part 2: Redux App Structure", url: "https://redux.js.org/tutorials/essentials/part-2-app-structure" },
    { title: "Redux: Migrating to Modern Redux", url: "https://redux.js.org/usage/migrating-to-modern-redux" },
    { title: "Redux API: Store (subscribe y dispatch)", url: "https://redux.js.org/api/store" },
    { title: "Redux: Deriving Data with Selectors", url: "https://redux.js.org/usage/deriving-data-selectors" },
    { title: "Redux Toolkit: Usage Guide (serializabilidad, createAsyncThunk)", url: "https://redux.js.org/toolkit/usage/usage-guide" },
    { title: "RTK Query: Overview", url: "https://redux.js.org/toolkit/rtk-query/overview" },
    { title: "RTK Query: Automated Re-fetching (etiquetas)", url: "https://redux.js.org/toolkit/rtk-query/usage/automated-refetching" },
    { title: "RTK Query: Cache Behavior", url: "https://redux.js.org/toolkit/rtk-query/usage/cache-behavior" },
    { title: "Redux Essentials, Part 8: RTK Query Advanced Patterns (caché de documentos, no normalizada)", url: "https://redux.js.org/tutorials/essentials/part-8-rtk-query-advanced" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { "@reduxjs/toolkit": "2.17", "react-redux": "9.3", react: "19", typescript: "5.9.3", node: "22" },
  },
};
