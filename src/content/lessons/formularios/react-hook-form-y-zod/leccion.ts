import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reactHookFormYZod: LessonDef = {
  id: "formularios/react-hook-form-y-zod",
  moduleId: "m18",
  slug: "react-hook-form-y-zod",
  title: "React Hook Form y Zod",
  summary:
    "Un formulario de registro que va a trompicones y deja pasar emails que el servidor rechaza: register y campos no controlados (cuándo se renderiza y cuándo no), modos de validación, y un esquema Zod 4 compartido entre cliente y servidor con zodResolver, mensajes y tipos de entrada y salida.",
  concepts: ["forms.rhf", "forms.zod"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "JyeWoqWsQFo",
      title: "React Hook Form Course for Beginners (inc. Zod + Material UI)",
      channel: "freeCodeCamp.org",
      lang: "en",
      focus: "Curso de React Hook Form que incluye validación con Zod; fíjate en cómo el esquema se conecta al formulario.",
    },
  ],
  sources: [
    { title: "React Hook Form: Get started", url: "https://react-hook-form.com/get-started" },
    { title: "React Hook Form: useForm", url: "https://react-hook-form.com/docs/useform" },
    { title: "React Hook Form: register", url: "https://react-hook-form.com/docs/useform/register" },
    { title: "React Hook Form: Controller", url: "https://react-hook-form.com/docs/usecontroller/controller" },
    { title: "React Hook Form: useWatch", url: "https://react-hook-form.com/docs/usewatch" },
    { title: "@hookform/resolvers (README)", url: "https://github.com/react-hook-form/resolvers" },
    { title: "Zod: introducción", url: "https://zod.dev/" },
    { title: "Zod: conceptos básicos (parse, safeParse, z.infer, z.input/z.output)", url: "https://zod.dev/basics" },
    { title: "Zod: API (z.email, z.coerce, refine con path)", url: "https://zod.dev/api" },
    { title: "Zod: personalización de errores", url: "https://zod.dev/error-customization" },
    { title: "Zod: formateo de errores (flattenError, treeifyError)", url: "https://zod.dev/error-formatting" },
    { title: "MDN: input type=number", url: "https://developer.mozilla.org/es/docs/Web/HTML/Reference/Elements/input/number" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { react: "19.3", typescript: "5.9.3", "react-hook-form": "7.94.0", "@hookform/resolvers": "7.0.29", zod: "4.6.7", node: "22" },
  },
};
