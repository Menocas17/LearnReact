import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const componentesGenericosYPolimorficos: LessonDef = {
  id: "react-ts-y-patrones/componentes-genericos-y-polimorficos",
  moduleId: "m13",
  slug: "componentes-genericos-y-polimorficos",
  title: "Componentes genéricos y polimórficos",
  summary:
    "Un select que entrega \"2\" en vez de 2 y tres botones casi idénticos: listas, selects y tablas que infieren el tipo de sus datos (con NoInfer y sin forwardRef), y la prop as con ComponentProps, con sus límites reales.",
  concepts: ["reactts.componentes-genericos", "reactts.polimorficos"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "5s6dIkrv6Y4",
      title: "Learn React Generic Components In 6 Minutes",
      channel: "Web Dev Simplified",
      lang: "en",
      focus: "Introducción a los componentes genéricos en React con TypeScript.",
    },
    {
      youtubeId: "zqz-lEHjJr4",
      title: "Most React devs don’t understand generic components",
      channel: "Matt Pocock",
      lang: "en",
      focus: "Explicación de los componentes genéricos por un referente de TypeScript; fíjate en qué se infiere del tipo.",
    },
    {
      youtubeId: "uZ8GZm5KEXY",
      title: "React TypeScript Tutorial - 24 - Polymorphic Components",
      channel: "Codevolution",
      lang: "en",
      focus: "Componentes polimórficos tipados con TypeScript.",
    },
  ],
  sources: [
    { title: "TypeScript Handbook: Generics", url: "https://www.typescriptlang.org/docs/handbook/2/generics.html" },
    { title: "TypeScript 5.4: la utilidad NoInfer", url: "https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html" },
    { title: "TypeScript Handbook: Utility Types (Omit)", url: "https://www.typescriptlang.org/docs/handbook/utility-types.html" },
    { title: "TypeScript Handbook: JSX", url: "https://www.typescriptlang.org/docs/handbook/jsx.html" },
    { title: "react.dev: Using TypeScript", url: "https://react.dev/learn/typescript" },
    { title: "react.dev: React 19 (ref como prop, forwardRef)", url: "https://react.dev/blog/2024/12/05/react-19" },
    { title: "MDN: <select> (value de las opciones)", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/select" },
    { title: "MDN: <option>", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/option" },
    { title: "DefinitelyTyped: @types/react (ComponentProps, ElementType)", url: "https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react" },
  ],
  reviewed: { date: "2026-12-24", versions: { react: "19.3", typescript: "5.9.3", "@types/react": "19.3.0", node: "22" } },
};
