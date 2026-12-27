import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const elDom: LessonDef = {
  id: "dom-y-eventos/el-dom",
  moduleId: "m04",
  slug: "el-dom",
  title: "El DOM y cómo manipularlo",
  summary:
    "Tres tickets sobre una sección de comentarios: el plano (HTML) y la maqueta (DOM), nodos frente a elementos, colecciones vivas y la diferencia entre textContent e innerHTML (XSS).",
  concepts: ["dom.arbol", "dom.manipulacion"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "H-KQeuz0ahc",
      title: "¿textContent o innerHTML? 🤔",
      channel: "plusTech",
      lang: "es",
      focus: "Comparación de textContent e innerHTML en español; relaciónala con el ticket del comentario que ejecuta código.",
    },
  ],
  sources: [
    {
      title: "MDN: Introducción al DOM",
      url: "https://developer.mozilla.org/es/docs/Web/API/Document_Object_Model/Introduction",
    },
    { title: "MDN: Node.textContent", url: "https://developer.mozilla.org/es/docs/Web/API/Node/textContent" },
    { title: "MDN: Element.innerHTML", url: "https://developer.mozilla.org/es/docs/Web/API/Element/innerHTML" },
    { title: "MDN: NodeList", url: "https://developer.mozilla.org/es/docs/Web/API/NodeList" },
    { title: "MDN: HTMLCollection", url: "https://developer.mozilla.org/es/docs/Web/API/HTMLCollection" },
    {
      title: "MDN: Cross-site scripting (XSS)",
      url: "https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS",
    },
    {
      title: "react.dev: dangerouslySetInnerHTML",
      url: "https://es.react.dev/reference/react-dom/components/common#dangerously-setting-the-inner-html",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
