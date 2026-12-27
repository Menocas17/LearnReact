import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const formulariosYAlmacenamiento: LessonDef = {
  id: "dom-y-eventos/formularios-y-almacenamiento",
  moduleId: "m04",
  slug: "formularios-y-almacenamiento",
  title: "Formularios y almacenamiento",
  summary:
    "Un formulario que recarga la página y una preferencia de tema que rompe la app: el evento submit, FormData, validación nativa y propia, y localStorage como lo que es (un almacén de strings que hay que leer con desconfianza).",
  concepts: ["dom.formularios", "dom.storage"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "956lh1QMQgo",
      title: "Lenguajes de marcas: Javascript - Formularios con objetos y localStorage",
      channel: "Urko Dorronsoro",
      lang: "es",
      focus: "Formularios y localStorage en español; la lección añade lo que un demo suele omitir: JSON corrupto, validar la forma y versionar.",
    },
    {
      youtubeId: "e75MkM3WJqw",
      title: "How to Use Local Storage to Persist Form Data in JavaScript",
      channel: "CheatCode",
      lang: "en",
      focus: "Persistir los datos de un formulario en localStorage.",
    },
  ],
  sources: [
    {
      title: "MDN: Enviar y recuperar datos de formularios",
      url: "https://developer.mozilla.org/es/docs/Learn_web_development/Extensions/Forms/Sending_and_retrieving_form_data",
    },
    { title: "MDN: FormData", url: "https://developer.mozilla.org/es/docs/Web/API/FormData" },
    {
      title: "MDN: Evento submit",
      url: "https://developer.mozilla.org/es/docs/Web/API/HTMLFormElement/submit_event",
    },
    {
      title: "MDN: Validación de formularios del lado del cliente",
      url: "https://developer.mozilla.org/es/docs/Learn_web_development/Extensions/Forms/Form_validation",
    },
    { title: "MDN: Window.localStorage", url: "https://developer.mozilla.org/es/docs/Web/API/Window/localStorage" },
    {
      title: "MDN: API Web Storage",
      url: "https://developer.mozilla.org/es/docs/Web/API/Web_Storage_API",
    },
    {
      title: "MDN: Evento storage",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event",
    },
    {
      title: "react.dev: Referencia de input (controlado y no controlado)",
      url: "https://es.react.dev/reference/react-dom/components/input",
    },
  ],
  reviewed: { date: "2026-12-23", versions: { react: "19.3" } },
};
