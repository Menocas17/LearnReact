import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const formulariosConActionsYUploads: LessonDef = {
  id: "formularios/formularios-con-actions-y-uploads",
  moduleId: "m18",
  slug: "formularios-con-actions-y-uploads",
  title: "Formularios con Actions y subida de archivos",
  summary:
    "Un formulario que se vacía al fallar y un «PDF» que era un ejecutable: la ventanilla del servidor. Actions con useActionState (estado devuelto, valores de vuelta, pending), validación en el servidor con Zod, y archivos: input file, FormData, firma de bytes, límite de tamaño y progreso con XHR. La validación del cliente es UX; la del servidor, seguridad.",
  concepts: ["forms.actions-servidor", "forms.uploads"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "UJta0L40SAQ",
      title: "🚀 Domina el nuevo hook useActionState en React 19 (explicado paso a paso)",
      channel: "CodingTube",
      lang: "es",
      focus: "Explicación en español del hook useActionState de React 19; fíjate en el estado devuelto y en cómo se enlaza con la acción del formulario.",
    },
  ],
  sources: [
    { title: "react.dev: useActionState", url: "https://react.dev/reference/react/useActionState" },
    { title: "react.dev: <form>", url: "https://react.dev/reference/react-dom/components/form" },
    { title: "react.dev: 'use server'", url: "https://react.dev/reference/react/use-server" },
    { title: "Next.js: cómo crear formularios con Server Actions", url: "https://nextjs.org/docs/app/guides/forms" },
    { title: "Next.js: Server Actions y mutaciones (seguridad)", url: "https://nextjs.org/docs/app/guides/server-actions" },
    { title: "Next.js: serverActions.bodySizeLimit", url: "https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions" },
    { title: "Next.js: refresh()", url: "https://nextjs.org/docs/app/api-reference/functions/refresh" },
    { title: "Zod: documentación (API)", url: "https://zod.dev/api" },
    { title: "MDN: <input type=\"file\">", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/file" },
    { title: "MDN: FormData", url: "https://developer.mozilla.org/en-US/docs/Web/API/FormData" },
    { title: "MDN: Blob.type", url: "https://developer.mozilla.org/en-US/docs/Web/API/Blob/type" },
    { title: "MDN: <form> (enctype)", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form" },
    { title: "MDN: Using the Fetch API (Content-Type de FormData)", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch" },
    { title: "MDN: XMLHttpRequestUpload", url: "https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequestUpload" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { React: "19.3.0", "Next.js": "16.4.6", Zod: "4.6.7", TypeScript: "5.9.3", Node: "22" },
  },
};
