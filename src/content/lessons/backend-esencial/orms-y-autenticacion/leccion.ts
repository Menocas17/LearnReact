import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const ormsYAutenticacion: LessonDef = {
  id: "backend-esencial/orms-y-autenticacion",
  moduleId: "m22",
  slug: "orms-y-autenticacion",
  title: "ORMs y autenticación",
  summary:
    "Un esquema que cambia y una sesión que no se cierra: Drizzle (tipos que salen del esquema, joins, N+1, parámetros) y migraciones comprobadas con PGlite, Prisma como alternativa, y autenticación con sesiones, cookies, JWT y OAuth verificada con código real, Chromium y la librería jose.",
  concepts: ["back.orm", "back.auth"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "i_mAHOhpBSA",
      title: "Drizzle ORM in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Panorama de Drizzle ORM; no cubre autenticación.",
    },
  ],
  sources: [
    { title: "Drizzle ORM: Migrations", url: "https://orm.drizzle.team/docs/migrations" },
    { title: "Drizzle ORM: PGlite", url: "https://orm.drizzle.team/docs/get-started/pglite-new" },
    { title: "Drizzle ORM: documentación", url: "https://orm.drizzle.team/docs/overview" },
    { title: "Prisma: documentación", url: "https://www.prisma.io/docs" },
    { title: "Prisma: Schema overview", url: "https://www.prisma.io/docs/orm/prisma-schema/overview" },
    { title: "MDN: Set-Cookie", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie" },
    { title: "MDN: Cookies HTTP", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Cookies" },
    { title: "MDN: Headers.getSetCookie()", url: "https://developer.mozilla.org/en-US/docs/Web/API/Headers/getSetCookie" },
    { title: "MDN: SubtleCrypto.sign()", url: "https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/sign" },
    { title: "OWASP: Session Management Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html" },
    { title: "OWASP: JSON Web Token Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html" },
    { title: "RFC 7519: JSON Web Token (JWT)", url: "https://datatracker.ietf.org/doc/html/rfc7519" },
    { title: "RFC 6749: The OAuth 2.0 Authorization Framework", url: "https://datatracker.ietf.org/doc/html/rfc6749" },
    { title: "RFC 7636: Proof Key for Code Exchange (PKCE)", url: "https://datatracker.ietf.org/doc/html/rfc7636" },
    { title: "OpenID Connect Core 1.0", url: "https://openid.net/specs/openid-connect-core-1_0.html" },
    { title: "Next.js: Authentication (guía)", url: "https://nextjs.org/docs/app/guides/authentication" },
    { title: "Next.js: cookies()", url: "https://nextjs.org/docs/app/api-reference/functions/cookies" },
    { title: "Better Auth: documentación", url: "https://www.better-auth.com/docs" },
    { title: "jose (biblioteca JWT)", url: "https://github.com/panva/jose" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { typescript: "5.9.3", node: "22", "drizzle-orm": "0.45.4", "drizzle-kit": "0.31.11", jose: "6.3", "better-auth": "1.7" },
  },
};
