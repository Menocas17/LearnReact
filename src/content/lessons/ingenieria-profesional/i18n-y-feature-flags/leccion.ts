import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const i18nYFeatureFlags: LessonDef = {
  id: "ingenieria-profesional/i18n-y-feature-flags",
  moduleId: "m24",
  slug: "i18n-y-feature-flags",
  title: "i18n y feature flags",
  summary:
    "Un checkout nuevo con textos, fechas y plurales rotos fuera de España y sin forma de apagarlo: traducciones con diccionarios y plurales por categoría, formatos con Intl, rutas por idioma en Next 16 y lanzamientos graduales con porcentajes deterministas, kill switch y limpieza de flags.",
  concepts: ["eng.i18n", "eng.feature-flags"],
  minutes: 75,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "AJa2B-twtG4",
      title: "What are Feature Flags?",
      channel: "IBM Technology",
      lang: "en",
      focus: "Qué son los feature flags y para qué sirven; no cubre i18n.",
    },
  ],
  sources: [
    { title: "Next.js: Internationalization (guía de la versión instalada)", url: "https://nextjs.org/docs/app/guides/internationalization" },
    { title: "Next.js: next/root-params", url: "https://nextjs.org/docs/app/api-reference/functions/next-root-params" },
    { title: "Next.js: How to prevent flash before hydration", url: "https://nextjs.org/docs/app/guides/preventing-flash-before-hydration" },
    { title: "MDN: Intl", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl" },
    { title: "MDN: Intl.PluralRules", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/PluralRules" },
    { title: "MDN: Intl.NumberFormat", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat" },
    { title: "MDN: Intl.DateTimeFormat", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat" },
    { title: "MDN: Intl.getCanonicalLocales()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/getCanonicalLocales" },
    { title: "MDN: Date.prototype.toLocaleDateString()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString" },
    { title: "MDN: in operator", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/in" },
    { title: "MDN: Object.hasOwn()", url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" },
    { title: "Martin Fowler: Feature Toggles (aka Feature Flags)", url: "https://martinfowler.com/articles/feature-toggles.html" },
  ],
  reviewed: { date: "2026-12-24", versions: { Node: "22", TypeScript: "5.9.3", Next: "16.4.6" } },
};
