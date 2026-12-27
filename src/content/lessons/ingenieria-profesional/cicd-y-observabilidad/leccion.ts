import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const cicdYObservabilidad: LessonDef = {
  id: "ingenieria-profesional/cicd-y-observabilidad",
  moduleId: "m24",
  slug: "cicd-y-observabilidad",
  title: "CI/CD y observabilidad",
  summary:
    "Un despliegue desde el portátil un viernes y un error que solo descubre un cliente: un vuelo con checklist, prueba en tierra y caja negra. El ci.yml real del repositorio (y lo que no tiene), previews y promoción, entornos de GitHub con revisores, NEXT_PUBLIC_ frente a build una vez; después errores del servidor (instrumentation, onRequestError, digest) y del navegador (error y unhandledrejection, createRoot), source maps comprobados con next build y logs estructurados sin secretos.",
  concepts: ["eng.cicd", "eng.observabilidad"],
  minutes: 85,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "scEDHsr3APg",
      title: "DevOps CI/CD Explained in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Resumen de CI/CD; no cubre observabilidad.",
    },
  ],
  sources: [
    {
      title: "GitHub Docs: Integración continua (qué es y resultados en el pull request)",
      url: "https://docs.github.com/en/actions/get-started/continuous-integration",
    },
    {
      title: "GitHub Docs: Despliegue continuo (entornos, aprobaciones, OIDC)",
      url: "https://docs.github.com/en/actions/get-started/continuous-deployment",
    },
    {
      title: "GitHub Docs: Controlar los despliegues con entornos",
      url: "https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments",
    },
    { title: "Vercel Docs: Environments (preview, producción, promoción)", url: "https://vercel.com/docs/deployments/environments" },
    {
      title: "Next.js: Variables de entorno (NEXT_PUBLIC_ en tiempo de build; doc local de la versión instalada)",
      url: "https://nextjs.org/docs/app/guides/environment-variables",
    },
    { title: "Next.js: CI build caching", url: "https://nextjs.org/docs/app/guides/ci-build-caching" },
    { title: "Next.js: instrumentation.js (register, onRequestError)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation" },
    {
      title: "Next.js: instrumentation-client.js",
      url: "https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client",
    },
    { title: "Next.js: error.js (error.digest, global-error)", url: "https://nextjs.org/docs/app/api-reference/file-conventions/error" },
    {
      title: "Next.js: productionBrowserSourceMaps",
      url: "https://nextjs.org/docs/app/api-reference/config/next-config-js/productionBrowserSourceMaps",
    },
    { title: "Next.js: OpenTelemetry", url: "https://nextjs.org/docs/app/guides/open-telemetry" },
    { title: "Next.js: Analytics (useReportWebVitals)", url: "https://nextjs.org/docs/app/guides/analytics" },
    { title: "OpenTelemetry: Observability primer", url: "https://opentelemetry.io/docs/concepts/observability-primer/" },
    { title: "ECMA-426: Source map format", url: "https://tc39.es/ecma426/" },
    { title: "React: createRoot (onCaughtError, onUncaughtError, onRecoverableError)", url: "https://react.dev/reference/react-dom/client/createRoot" },
    { title: "MDN: Window error event", url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/error_event" },
    {
      title: "MDN: Window unhandledrejection event",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/unhandledrejection_event",
    },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: { Next: "16.4.6", React: "19.3.0", TypeScript: "5.9.3", Node: "22", "Vercel docs": "vigente a 2026-12" },
  },
};
