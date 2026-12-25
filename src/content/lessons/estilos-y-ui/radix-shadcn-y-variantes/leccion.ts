import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const radixShadcnYVariantes: LessonDef = {
  id: "estilos-y-ui/radix-shadcn-y-variantes",
  moduleId: "m14",
  slug: "radix-shadcn-y-variantes",
  title: "Radix, shadcn/ui y variantes de componentes",
  summary:
    "Un diálogo casero que no se cierra con Esc y un botón que ignora el `px-2` del llamante: Radix como motor accesible sin carrocería, shadcn/ui como código que se copia a tu repo (y `asChild`), y cva, clsx y tailwind-merge para declarar variantes y resolver conflictos de clases.",
  concepts: ["ui.radix-shadcn", "ui.variantes"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "v0_AT8zaLo8",
      title: "Build Your UI Component Library in React & Next.js | ShadCN UI for Beginners",
      channel: "Dave Gray",
      lang: "en",
      focus: "Introducción a shadcn/ui para construir una librería de componentes.",
    },
    {
      youtubeId: "kHQNK2jU_TQ",
      title: "Class Variance Authority (CVA) Quickstart",
      channel: "Coding in Public",
      lang: "en",
      focus: "Inicio rápido de CVA para definir variantes de componentes.",
    },
  ],
  sources: [
    { title: "Radix Primitives: Introduction", url: "https://www.radix-ui.com/primitives/docs/overview/introduction" },
    { title: "Radix Primitives: Composition (asChild)", url: "https://www.radix-ui.com/primitives/docs/guides/composition" },
    { title: "Radix Primitives: Dialog", url: "https://www.radix-ui.com/primitives/docs/components/dialog" },
    { title: "shadcn/ui: Introducción", url: "https://ui.shadcn.com/docs" },
    { title: "shadcn/ui: Dialog", url: "https://ui.shadcn.com/docs/components/radix/dialog" },
    { title: "shadcn/ui: Button", url: "https://ui.shadcn.com/docs/components/radix/button" },
    { title: "shadcn/ui: CLI", url: "https://ui.shadcn.com/docs/cli" },
    { title: "CVA: Variants", url: "https://cva.style/docs/getting-started/variants" },
    { title: "clsx (README)", url: "https://github.com/lukeed/clsx" },
    {
      title: "tailwind-merge: What is it for",
      url: "https://github.com/dcastil/tailwind-merge/blob/v3.3.1/docs/what-is-it-for.md",
    },
    { title: "Tailwind CSS: Dark mode y variantes", url: "https://tailwindcss.com/docs/dark-mode" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      react: "19.3",
      tailwindcss: "4.3.3",
      typescript: "5.9.3",
      "@radix-ui/react-dialog": "1.3.6",
      "@radix-ui/react-slot": "1.5.4",
      "class-variance-authority": "0.7.1",
      clsx: "2.1.1",
      "tailwind-merge": "3.7",
      node: "22",
    },
  },
};
