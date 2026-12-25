import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const tablasComplejasYResponsividad: LessonDef = {
  id: "performance/tablas-complejas-y-responsividad",
  moduleId: "m20",
  slug: "tablas-complejas-y-responsividad",
  title: "Tablas complejas y UI responsiva",
  summary:
    "Una tabla de 5 000 tareas que salta a la página 1 y un buscador que se atasca al teclear: TanStack Table v9 como cadena de montaje headless (filtrar, ordenar, paginar, estado, datos estables, columnas tipadas) y un solo hilo que se reparte con transiciones, useDeferredValue y trabajo troceado para mejorar el INP.",
  concepts: ["perf.tablas", "perf.responsividad"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "2YBtRh4JDFE",
      title: "React Tanstack Table - Crea tablas en React en Minutos",
      channel: "Fazt Code",
      lang: "es",
      focus: "Tutorial en español para crear tablas con TanStack Table; fíjate en la definición de columnas y cómo se renderiza la tabla.",
    },
  ],
  sources: [
    { title: "TanStack Table: Overview (v9)", url: "https://tanstack.com/table/latest/docs/overview" },
    { title: "TanStack Table: Guía de modelos de filas", url: "https://tanstack.com/table/latest/docs/guide/row-models" },
    { title: "TanStack Table (React): Ordenación", url: "https://tanstack.com/table/latest/docs/framework/react/guide/sorting" },
    { title: "TanStack Table (React): Filtrado de columnas", url: "https://tanstack.com/table/latest/docs/framework/react/guide/column-filtering" },
    { title: "TanStack Table (React): Paginación", url: "https://tanstack.com/table/latest/docs/framework/react/guide/pagination" },
    { title: "TanStack Table (React): Datos", url: "https://tanstack.com/table/latest/docs/framework/react/guide/data" },
    { title: "TanStack Table (React): Estado de la tabla", url: "https://tanstack.com/table/latest/docs/framework/react/guide/table-state" },
    { title: "TanStack Table (React): Migrar de v8 a v9", url: "https://tanstack.com/table/latest/docs/framework/react/guide/migrating" },
    { title: "react.dev: useDeferredValue", url: "https://react.dev/reference/react/useDeferredValue" },
    { title: "react.dev: useTransition", url: "https://react.dev/reference/react/useTransition" },
    { title: "react.dev: memo", url: "https://react.dev/reference/react/memo" },
    { title: "web.dev: Interaction to Next Paint (INP)", url: "https://web.dev/articles/inp" },
    { title: "web.dev: Optimize long tasks", url: "https://web.dev/articles/optimize-long-tasks" },
    { title: "web.dev: Optimize Interaction to Next Paint", url: "https://web.dev/articles/optimize-inp" },
    { title: "MDN: Scheduler.yield()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3", typescript: "5.9.3", node: "22", "@tanstack/react-table": "9.3.8" },
  },
};
