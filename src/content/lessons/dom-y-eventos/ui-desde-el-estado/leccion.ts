import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const uiDesdeElEstado: LessonDef = {
  id: "dom-y-eventos/ui-desde-el-estado",
  moduleId: "m04",
  slug: "ui-desde-el-estado",
  title: "UI = f(estado) a mano",
  summary:
    "Un carrito que se desincroniza: la fuente de la verdad dividida entre variables y DOM, el modelo estado → render → DOM, qué pierde reconstruirlo todo, cómo reutilizar nodos con claves y por qué el estado inmutable permite saltarse renders. Lo que React automatiza.",
  concepts: ["dom.render-desde-estado", "js.inmutabilidad"],
  minutes: 70,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "v4Af6r2Ne7U",
      title: "Reactivity in Vanilla JavaScript – You Might Not Need a Framework course by Max Firtman",
      channel: "MasterDotDev",
      lang: "en",
      focus: "Reactividad sin framework; compara su enfoque con el estado y el render de la lección.",
    },
    {
      youtubeId: "4W9rrlfdL5U",
      title: "How To Make Vanilla JavaScript Reactive Like a Framework",
      channel: "Levi Omagbemi",
      lang: "en",
      focus: "Cómo hacer reactivo JavaScript puro con un estado y una función de render.",
    },
  ],
  sources: [
    {
      title: "react.dev: Reaccionar a la entrada con estado",
      url: "https://es.react.dev/learn/reacting-to-input-with-state",
    },
    {
      title: "react.dev: Actualizar objetos en el estado",
      url: "https://es.react.dev/learn/updating-objects-in-state",
    },
    {
      title: "react.dev: Mantener los componentes puros",
      url: "https://es.react.dev/learn/keeping-components-pure",
    },
    {
      title: "react.dev: Renderizar listas (keys)",
      url: "https://es.react.dev/learn/rendering-lists",
    },
    {
      title: "react.dev: Render y commit",
      url: "https://es.react.dev/learn/render-and-commit",
    },
    {
      title: "MDN: Element.replaceChildren()",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Element/replaceChildren",
    },
    {
      title: "MDN: Object.is()",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Object/is",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
