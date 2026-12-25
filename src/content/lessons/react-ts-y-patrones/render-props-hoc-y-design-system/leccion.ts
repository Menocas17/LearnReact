import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const renderPropsHocYDesignSystem: LessonDef = {
  id: "react-ts-y-patrones/render-props-hoc-y-design-system",
  moduleId: "m13",
  slug: "render-props-hoc-y-design-system",
  title: "Render props, HOCs y design system",
  summary:
    "Un panel heredado lleno de wrappers y tres botones \"Eliminar\" de tres rojos distintos: por qué existieron las render props y los HOCs, qué reglas tienen y por qué los hooks los sustituyeron en la mayoría de los casos; y cómo un design system fija tokens, variantes y documentación (con Storybook solo en lo que su doc oficial afirma).",
  concepts: ["patrones.render-props-hoc", "patrones.design-system"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "React (docs heredadas): Render Props", url: "https://legacy.reactjs.org/docs/render-props.html" },
    { title: "React (docs heredadas): Higher-Order Components", url: "https://legacy.reactjs.org/docs/higher-order-components.html" },
    { title: "React (docs heredadas): Introducing Hooks", url: "https://legacy.reactjs.org/docs/hooks-intro.html" },
    { title: "React (docs heredadas): Hooks at a Glance", url: "https://legacy.reactjs.org/docs/hooks-overview.html" },
    { title: "react.dev: Reusing Logic with Custom Hooks", url: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
    { title: "react.dev: createContext (SomeContext.Consumer)", url: "https://react.dev/reference/react/createContext" },
    { title: "react.dev: React 19 (ref como prop)", url: "https://react.dev/blog/2024/12/05/react-19" },
    {
      title: "MDN: Using CSS custom properties (variables)",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties",
    },
    { title: "Storybook: Why Storybook?", url: "https://storybook.js.org/docs/get-started/why-storybook" },
    { title: "Storybook: How to write stories", url: "https://storybook.js.org/docs/writing-stories" },
    { title: "Storybook: Args", url: "https://storybook.js.org/docs/writing-stories/args" },
    { title: "Storybook: Autodocs", url: "https://storybook.js.org/docs/writing-docs/autodocs" },
  ],
  reviewed: { date: "2026-12-24", versions: { React: "19.3", TypeScript: "5.9.3", Node: "22" } },
};
