import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const httpYElNavegador: LessonDef = {
  id: "web-y-herramientas/http-y-el-navegador",
  moduleId: "m00",
  slug: "http-y-el-navegador",
  title: "HTTP y el navegador: del URL al píxel",
  summary:
    "Un deploy que los usuarios no ven y una sesión caducada que pinta una pantalla en blanco: la ventanilla de HTTP (métodos, códigos de estado, cabeceras, caché y cookies) y el recorrido de un URL hasta el primer píxel, con DOM, CSSOM, scripts bloqueantes y por qué importa el SSR.",
  concepts: ["web.http", "web.navegador"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "iYM2zFP3Zn0",
      title: "HTTP Crash Course & Exploration",
      channel: "Traversy Media",
      lang: "en",
      focus: "Recorrido práctico por peticiones, respuestas, cabeceras y códigos de estado; fíjate en cómo se inspecciona cada parte.",
    },
  ],
  sources: [
    {
      title: "MDN: Información general sobre HTTP",
      url: "https://developer.mozilla.org/es/docs/Web/HTTP/Guides/Overview",
    },
    {
      title: "MDN: Evolución de HTTP",
      url: "https://developer.mozilla.org/es/docs/Web/HTTP/Guides/Evolution_of_HTTP",
    },
    {
      title: "MDN: Métodos de petición HTTP",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods",
    },
    {
      title: "MDN: Códigos de estado de respuesta HTTP",
      url: "https://developer.mozilla.org/es/docs/Web/HTTP/Reference/Status",
    },
    {
      title: "MDN: Caché HTTP",
      url: "https://developer.mozilla.org/es/docs/Web/HTTP/Guides/Caching",
    },
    {
      title: "MDN: Set-Cookie",
      url: "https://developer.mozilla.org/es/docs/Web/HTTP/Reference/Headers/Set-Cookie",
    },
    {
      title: "MDN: Cookie (cabecera de petición)",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cookie",
    },
    {
      title: "MDN: Retry-After",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After",
    },
    {
      title: "MDN: Window.fetch()",
      url: "https://developer.mozilla.org/es/docs/Web/API/Window/fetch",
    },
    {
      title: "MDN: URL y URLSearchParams",
      url: "https://developer.mozilla.org/es/docs/Web/API/URL",
    },
    {
      title: "MDN: Cómo funcionan los navegadores (en inglés)",
      url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Guides/How_browsers_work",
    },
    {
      title: "MDN: El elemento script (async, defer, module)",
      url: "https://developer.mozilla.org/es/docs/Web/HTML/Reference/Elements/script",
    },
    {
      title: "web.dev: Rendering on the Web",
      url: "https://web.dev/articles/rendering-on-the-web",
    },
    {
      title: "RFC 9110: HTTP Semantics",
      url: "https://www.rfc-editor.org/rfc/rfc9110.html",
    },
    {
      title: "RFC 9111: HTTP Caching",
      url: "https://www.rfc-editor.org/rfc/rfc9111.html",
    },
    {
      title: "Next.js: Server and Client Components (hidratación)",
      url: "https://nextjs.org/docs/app/getting-started/server-and-client-components",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", next: "16.4" } },
};
