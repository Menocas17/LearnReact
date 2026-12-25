import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const camposDinamicosYTanstackForm: LessonDef = {
  id: "formularios/campos-dinamicos-y-tanstack-form",
  moduleId: "m18",
  slug: "campos-dinamicos-y-tanstack-form",
  title: "Campos dinámicos y TanStack Form",
  summary:
    "La nota que salta de fila y el nombre de campo mal escrito que nadie vio: listas de campos con useFieldArray (la key es la identidad de la fila, no su posición), la diferencia entre fields y valores vivos, y TanStack Form: nombres de campo tipados, arrays con pushValue/removeValue y validación con esquemas.",
  concepts: ["forms.dinamicos", "forms.tanstack-form"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React Hook Form: useFieldArray", url: "https://react-hook-form.com/docs/usefieldarray" },
    { title: "React Hook Form: useWatch", url: "https://react-hook-form.com/docs/usewatch" },
    { title: "TanStack Form (React): conceptos básicos", url: "https://tanstack.com/form/latest/docs/framework/react/guides/basic-concepts" },
    { title: "TanStack Form (React): arrays", url: "https://tanstack.com/form/latest/docs/framework/react/guides/arrays" },
    { title: "TanStack Form (React): validación", url: "https://tanstack.com/form/latest/docs/framework/react/guides/validation" },
    { title: "react.dev: Rendering Lists (reglas de las keys)", url: "https://react.dev/learn/rendering-lists" },
    { title: "react.dev: Preserving and Resetting State", url: "https://react.dev/learn/preserving-and-resetting-state" },
    { title: "Standard Schema", url: "https://standardschema.dev/" },
    { title: "TypeScript Handbook: Template Literal Types", url: "https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html" },
    { title: "Zod: documentación", url: "https://zod.dev/" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      React: "19.3.0",
      TypeScript: "5.9.3",
      "react-hook-form": "7.94.0",
      "@tanstack/react-form": "1.33.6",
      Zod: "4.6.7",
      Node: "22",
    },
  },
};
