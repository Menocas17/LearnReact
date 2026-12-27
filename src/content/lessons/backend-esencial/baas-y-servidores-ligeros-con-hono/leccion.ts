import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const baasYServidoresLigerosConHono: LessonDef = {
  id: "backend-esencial/baas-y-servidores-ligeros-con-hono",
  moduleId: "m22",
  slug: "baas-y-servidores-ligeros-con-hono",
  title: "BaaS y servidores ligeros con Hono",
  summary:
    "Una demo con notas visibles para todos y un webhook para el edge: Supabase y Firebase (claves, RLS y Security Rules, Admin SDK, cuándo convienen y sus límites según su doc) y APIs con Hono sobre Node o el edge: Request/Response, middleware en cebolla, orden de registro y validación.",
  concepts: ["back.baas", "back.hono"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "zBZgdTb-dns",
      title: "Supabase in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Qué ofrece un BaaS como Supabase; no cubre Hono.",
    },
  ],
  sources: [
    { title: "Supabase: Row Level Security", url: "https://supabase.com/docs/guides/database/postgres/row-level-security" },
    { title: "Supabase: Understanding API keys", url: "https://supabase.com/docs/guides/api/api-keys" },
    { title: "Supabase Auth", url: "https://supabase.com/docs/guides/auth" },
    { title: "Supabase docs: visión general", url: "https://supabase.com/docs" },
    { title: "Firebase Security Rules", url: "https://firebase.google.com/docs/rules" },
    { title: "Firebase: primeros pasos con las reglas de Firestore", url: "https://firebase.google.com/docs/firestore/security/get-started" },
    { title: "Firebase: estructura de las reglas de Firestore", url: "https://firebase.google.com/docs/firestore/security/rules-structure" },
    { title: "Firebase: condiciones en las reglas de Firestore", url: "https://firebase.google.com/docs/firestore/security/rules-conditions" },
    { title: "Firebase: Realtime Database frente a Firestore", url: "https://firebase.google.com/docs/firestore/rtdb-vs-firestore" },
    { title: "Firebase: precios de Cloud Firestore", url: "https://firebase.google.com/docs/firestore/pricing" },
    { title: "Firebase Authentication", url: "https://firebase.google.com/docs/auth" },
    { title: "Hono: documentación", url: "https://hono.dev/docs/" },
    { title: "Hono: Node.js", url: "https://hono.dev/docs/getting-started/nodejs" },
    { title: "Hono: Cloudflare Workers", url: "https://hono.dev/docs/getting-started/cloudflare-workers" },
    { title: "Hono: Middleware", url: "https://hono.dev/docs/guides/middleware" },
    { title: "Hono: Validation", url: "https://hono.dev/docs/guides/validation" },
    { title: "Hono: Testing", url: "https://hono.dev/docs/guides/testing" },
    { title: "Hono: CORS Middleware", url: "https://hono.dev/docs/middleware/builtin/cors" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { Hono: "5.0.5", "@hono/node-server": "2.2.0", PGlite: "0.5.x", TypeScript: "5.9.3", Node: "22" },
  },
};
