import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const autorizacionYSeguridadWeb: LessonDef = {
  id: "backend-esencial/autorizacion-y-seguridad-web",
  moduleId: "m22",
  slug: "autorizacion-y-seguridad-web",
  title: "Autorización y seguridad web",
  summary:
    "Un tablero borrado por otra cuenta y un comentario que ejecuta HTML: autorización frente a autenticación (IDOR, denegar por defecto, Data Access Layer con DTOs) y, siempre desde la defensa, XSS, CSRF, CORS, inyección SQL y secretos, con ejemplos ejecutados de escape, parametrización y cabeceras.",
  concepts: ["back.autorizacion", "back.seguridad"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [],
  sources: [
    { title: "OWASP Cheat Sheet: Authorization", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
    {
      title: "OWASP Cheat Sheet: Cross Site Scripting Prevention",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html",
    },
    {
      title: "OWASP Cheat Sheet: Cross-Site Request Forgery Prevention",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html",
    },
    {
      title: "OWASP Cheat Sheet: SQL Injection Prevention",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html",
    },
    { title: "OWASP Cheat Sheet: Secrets Management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html" },
    { title: "MDN: Cross-Origin Resource Sharing (CORS)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS" },
    { title: "MDN: Cross-site scripting (XSS)", url: "https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS" },
    { title: "MDN: Using HTTP cookies (HttpOnly, Secure, SameSite)", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies" },
    { title: "Next.js: How to think about data security (Data Access Layer)", url: "https://nextjs.org/docs/app/guides/data-security" },
    { title: "React: Common components (dangerouslySetInnerHTML)", url: "https://react.dev/reference/react-dom/components/common" },
    { title: "Hono: CORS Middleware", url: "https://hono.dev/docs/middleware/builtin/cors" },
    { title: "Hono: CSRF Protection", url: "https://hono.dev/docs/middleware/builtin/csrf" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { React: "19.3.0", "Next.js": "16.4.6", TypeScript: "5.9.3", Node: "22", Hono: "5.0.5" },
  },
};
