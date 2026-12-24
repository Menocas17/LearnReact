import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const devtoolsYTerminal: LessonDef = {
  id: "web-y-herramientas/devtools-y-terminal",
  moduleId: "m00",
  slug: "devtools-y-terminal",
  title: "DevTools y terminal: mirar bajo el capó",
  summary:
    "Un botón que no hace nada solo en producción, un pnpm que \"no existe\" y una variable de entorno que aparece y desaparece: el taller de diagnóstico (Elements, Console, Network, Sources, Performance), cómo leer una petición, y la terminal con rutas, flags, pipes, variables de entorno, PATH y permisos, sin asumir bash, zsh o PowerShell.",
  concepts: ["web.devtools", "tools.terminal"],
  minutes: 80,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "kuliHlLk9wQ",
      title: "Advanced Network Analysis with Chrome DevTools #DevToolsTips",
      channel: "Chrome for Developers",
      lang: "en",
      focus: "Demostración del panel Network de DevTools; fíjate en cómo se inspeccionan las peticiones.",
    },
    {
      youtubeId: "7BZif-QXKkg",
      title: "Chrome DevTools Tutorial 4: A Tour of the Developer Tools",
      channel: "Fog City Learning",
      lang: "en",
      focus: "Recorrido visual por las pestañas de DevTools; úsalo para reconocer cada panel.",
    },
  ],
  sources: [
    {
      title: "Chrome DevTools: Overview",
      url: "https://developer.chrome.com/docs/devtools/overview",
    },
    {
      title: "Chrome DevTools: Network features reference",
      url: "https://developer.chrome.com/docs/devtools/network/reference",
    },
    {
      title: "Chrome DevTools: Pause your code with breakpoints",
      url: "https://developer.chrome.com/docs/devtools/javascript/breakpoints",
    },
    {
      title: "Chrome DevTools: Sources panel",
      url: "https://developer.chrome.com/docs/devtools/sources",
    },
    {
      title: "Chrome DevTools: Analyze runtime performance",
      url: "https://developer.chrome.com/docs/devtools/performance",
    },
    {
      title: "Chrome DevTools: Console API reference",
      url: "https://developer.chrome.com/docs/devtools/console/api",
    },
    {
      title: "MDN: La sentencia debugger",
      url: "https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Statements/debugger",
    },
    {
      title: "MDN: Línea de comandos (introducción, en inglés)",
      url: "https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line",
    },
    {
      title: "Node.js: módulo path",
      url: "https://nodejs.org/docs/latest-v22.x/api/path.html",
    },
    {
      title: "Node.js: process.env",
      url: "https://nodejs.org/docs/latest-v22.x/api/process.html#processenv",
    },
    {
      title: "Node.js: child_process (búsqueda de comandos con PATH)",
      url: "https://nodejs.org/docs/latest-v22.x/api/child_process.html",
    },
    {
      title: "PowerShell: about_Environment_Variables",
      url: "https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_environment_variables",
    },
    {
      title: "PowerShell: about_Aliases",
      url: "https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_aliases",
    },
    {
      title: "Manual de bash(1): pipelines, redirecciones, export y cd",
      url: "https://man7.org/linux/man-pages/man1/bash.1.html",
    },
    {
      title: "Manual de chmod(1)",
      url: "https://man7.org/linux/man-pages/man1/chmod.1.html",
    },
  ],
  reviewed: { date: "2026-12-24", versions: { node: "22", chrome: "DevTools actual" } },
};
