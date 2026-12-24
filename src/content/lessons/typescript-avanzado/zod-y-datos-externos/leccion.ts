import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const zodYDatosExternos: LessonDef = {
  id: "typescript-avanzado/zod-y-datos-externos",
  moduleId: "m08",
  slug: "zod-y-datos-externos",
  title: "Zod y datos externos",
  summary:
    "Un precio que llega como string y rompe producción aunque TypeScript compilaba: los tipos se borran, `fetch().json()` devuelve any y `as` no valida nada. Validar en la frontera con un esquema (Zod 4: parse, safeParse, z.infer, input/output, coerce, transform, refine, uniones discriminadas, errores con path) y llevarlo a fetch, localStorage y Server Actions.",
  concepts: ["ts.zod", "ts.api-tipada"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "L6BE-U3oy80",
      title: "Learn Zod In 30 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Introducción práctica a Zod; fíjate en cómo un esquema valida datos en ejecución y deriva el tipo estático con z.infer.",
    },
  ],
  sources: [
    { title: "Zod: Introduction", url: "https://zod.dev/" },
    { title: "Zod: Basic usage (parse, safeParse, z.infer, z.input/z.output)", url: "https://zod.dev/basics" },
    { title: "Zod: Defining schemas (API)", url: "https://zod.dev/api" },
    { title: "Zod: Formatting errors (flattenError, treeifyError)", url: "https://zod.dev/error-formatting" },
    {
      title: "MDN: Response.json()",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Response/json",
    },
    {
      title: "MDN: JSON.parse()",
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/parse",
    },
    {
      title: "TypeScript Handbook: Everyday Types (type assertions)",
      url: "https://www.typescriptlang.org/docs/handbook/2/everyday-types.html#type-assertions",
    },
    {
      title: "TypeScript Handbook: Narrowing (discriminated unions)",
      url: "https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions",
    },
    {
      title: "Next.js: Mutating data (Server Functions son alcanzables por POST)",
      url: "https://nextjs.org/docs/app/getting-started/mutating-data",
    },
    {
      title: "Next.js: Data security (Server Actions)",
      url: "https://nextjs.org/docs/app/guides/data-security",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { typescript: "5.9.3", zod: "4.6.7", node: "22" } },
};
