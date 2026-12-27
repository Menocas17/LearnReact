import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

// Comprobado con un proyecto mínimo de Next.js 16.4.6 (cacheComponents y partialPrefetching activados):
// `next build` + `next start`, peticiones HTTP contra una API local con retardo y Chromium con Playwright.
// Los renders de `useEffect` se comprobaron con `react-dom/server` de React 19.3.

export const preguntas: readonly Question[] = [
  {
    id: "sd-pred-json",
    kind: "predecir",
    concepts: ["next.serializacion"],
    difficulty: "trampa",
    prompt:
      "Si la frontera servidor-cliente se cruzara con JSON (el formato que ya conoces), ¿qué llegaría de estas props? OJO: React usa su propio formato y admite más tipos; esto es lo que perdería JSON.",
    code: code("js", `
const props = {
  fecha: new Date(0),
  mapa: new Map([["a", 1]]),
  pendiente: undefined,
  formatear() {
    return "x";
  },
  n: 3,
};

console.log(JSON.stringify(props));
`),
    options: opts(
      '{"fecha":{},"mapa":{},"n":3}',
      '{"fecha":"1970-01-01T00:00:00.000Z","mapa":{},"n":3}',
      '{"fecha":"1970-01-01T00:00:00.000Z","mapa":{},"pendiente":null,"n":3}',
      '{"fecha":"1970-01-01T00:00:00.000Z","mapa":[["a",1]],"n":3}',
    ),
    correct: "b",
    explanation:
      "`JSON.stringify` convierte la `Date` en su cadena ISO (`toJSON`), serializa un `Map` como objeto vacío (no tiene propiedades enumerables), omite las propiedades con valor `undefined` y las funciones, y deja el número. Por eso React no usa JSON para las props: en el navegador, un `Date` llegó como `Date` y un `Map` como `Map` (comprobado en Chromium con Next 16.4.6).",
  },
  {
    id: "sd-tipos-que-cruzan",
    kind: "opcion",
    concepts: ["next.serializacion"],
    difficulty: "base",
    prompt:
      "Un Server Component pasa a un Client Component `datos={{ fecha: new Date(0), mapa: new Map([[\"a\", 1]]), conjunto: new Set([1]), grande: 10n }}`. En el navegador el Client Component inspecciona los valores. ¿Qué recibe?",
    options: opts(
      "La fecha como cadena ISO, y el `Map` y el `Set` como objetos vacíos; el `bigint` no cruza y da error",
      "Un error de compilación: solo se admiten primitivos, arrays y objetos planos",
      "Todo como cadenas JSON, que el cliente tiene que parsear",
      "Una `Date`, un `Map`, un `Set` y un `bigint`: React admite estos tipos además de los primitivos",
    ),
    correct: "d",
    explanation:
      "La lista de react.dev de props serializables incluye `Date`, `Map`, `Set` y `bigint` (además de arrays, objetos planos, TypedArray, promesas y elementos JSX). Comprobado en Chromium contra Next 16.4.6: el cliente vio `Date`, `Map`, `Set`, `bigint`, `Uint8Array` y un símbolo registrado con `Symbol.for`.",
  },
  {
    id: "sd-instancia-clase",
    kind: "opcion",
    concepts: ["next.serializacion"],
    difficulty: "base",
    prompt:
      "Una página de servidor hace `<Perfil usuario={new Usuario(\"Ana\")} />`, donde `Usuario` es `class Usuario { constructor(public nombre: string) {} }` y `Perfil` es un Client Component. El build falla con «Only plain objects, and a few built-ins, can be passed to Client Components… Classes or null prototypes are not supported». ¿Cuál es la solución?",
    options: opts(
      "Pasar un objeto plano con lo que necesita el cliente, por ejemplo `usuario={{ nombre: u.nombre }}`",
      "Añadir `\"use server\"` a la clase `Usuario`",
      "Hacer que `Usuario` extienda de `Object` para que cuente como objeto plano",
      "Mover la página a un Client Component: ahí las clases sí pueden pasarse como props",
    ),
    correct: "a",
    explanation:
      "Las instancias de clase no son serializables (solo los objetos planos y los tipos incorporados que React lista). Se resuelve pasando un objeto plano (idealmente solo los campos que el cliente necesita). `\"use server\"` marca funciones, no clases, y las clases siguen sin ser objetos planos aunque hereden de `Object` (todas lo hacen). El mensaje de error citado es el que produjo `next build` en Next 16.4.6.",
  },
  {
    id: "sd-funcion-como-prop",
    kind: "opcion",
    concepts: ["next.serializacion"],
    difficulty: "base",
    prompt:
      "La página de servidor hace `<Precio formatear={(n) => `${n} €`} valor={9} />` y `Precio` es un Client Component. El build falla con «Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with \"use server\"». Si no quieres añadir viajes de ida y vuelta al servidor, ¿qué haces?",
    options: opts(
      "Marcar la función con `\"use server\"`: así se pasa como prop y el formateo sigue siendo local",
      "Declararla como `const formatear = function () {…}` para que no sea una función flecha",
      "Calcular el texto en el servidor y pasar el `string` ya formateado (o definir la función dentro del módulo cliente)",
      "Envolverla en un objeto: `formatear={{ f: fn }}`, porque los objetos sí se serializan",
    ),
    correct: "c",
    explanation:
      "Las funciones normales no cruzan. Una Server Function (con `\"use server\"`) sí, pero como referencia: cada llamada es una petición de red al servidor, justo lo que se quería evitar para un simple formateo. Un objeto que contiene una función sigue sin ser serializable, y la forma de declarar la función no cambia nada. Lo habitual es pasar el dato ya calculado, o poner la lógica de presentación en el módulo cliente. El mensaje es el que produjo Next 16.4.6 en el build.",
  },
  {
    id: "sd-fuga-de-props",
    kind: "opcion",
    concepts: ["next.serializacion"],
    difficulty: "trampa",
    prompt:
      "La página lee una fila `{ nombre, hashClave }` de la base de datos y hace `<Bienvenida usuario={fila} />`. `Bienvenida` es un Client Component que solo pinta `usuario.nombre` y el tipo de sus props es `{ usuario: { nombre: string } }`. ¿Viaja `hashClave` al navegador?",
    options: opts(
      "No: TypeScript recorta el objeto al tipo declarado",
      "Sí: todo lo que pasas por props se serializa y se envía, se pinte o no; hay que elegir los campos en el servidor antes de pasarlos",
      "No: el componente no lee ese campo, así que React no lo envía",
      "Solo si el componente tiene un `useEffect` que lo use",
    ),
    correct: "b",
    explanation:
      "Los tipos de TypeScript se borran y no recortan nada en ejecución; React serializa el objeto entero. Comprobado: la respuesta HTML de Next 16.4.6 contenía `hashClave` y su valor (en el payload RSC incrustado) aunque el cliente solo pintara el nombre. La documentación de seguridad de Next.js recomienda una capa de acceso a datos que devuelva solo los campos públicos, y `server-only` o los APIs de *taint* (experimentales) como red de seguridad adicional.",
  },
  {
    id: "sd-children-codigo",
    kind: "opcion",
    concepts: ["next.serializacion"],
    difficulty: "trampa",
    prompt:
      "Una página de servidor hace `<Isla hijos={<Cart />} />`, con `Isla` de cliente y `Cart` sin directiva, importado solo por la página. Buscaste en los archivos JS del cliente (`.next/static`) un texto único de `Cart` y otro de `Isla`. ¿Qué encontraste, y qué recibe `Isla`?",
    options: opts(
      "El texto de `Isla` está en el JS del cliente y el de `Cart` no; `Isla` recibe la salida ya renderizada de `Cart` (que sí está en el HTML), no su código",
      "Los dos textos están en el JS del cliente: `Cart` se importa para poder ejecutarlo en el navegador",
      "Ninguno de los dos: los componentes con children no se envían al navegador",
      "El de `Cart` está en el JS del cliente y el de `Isla` no, porque `Cart` es el que se mueve",
    ),
    correct: "a",
    explanation:
      "El dueño de `<Cart />` es la página (de servidor); `Isla` solo es su padre y recibe el resultado del render, que es un elemento serializable. Medido en un build de Next 16.4.6: un texto único de `Isla` apareció en un archivo de `.next/static` y el de `Cart` en ninguno, mientras que el de `Cart` sí estaba en el HTML prerenderizado. Si `Isla` importara `Cart`, este pasaría al bundle del cliente. (Para el modelo, ver la lección sobre Server Components.)",
  },
  {
    id: "sd-server-only",
    kind: "opcion",
    concepts: ["next.serializacion", "next.data-fetching"],
    difficulty: "base",
    prompt:
      "`lib/db.ts` lee `process.env.DATABASE_URL` y empieza por `import \"server-only\"`. Por error, un archivo con `\"use client\"` lo importa. ¿Qué pasa al compilar?",
    options: opts(
      "Nada: el valor de `DATABASE_URL` se incrusta en el bundle del cliente",
      "Funciona, pero `DATABASE_URL` queda como cadena vacía y la consulta falla en el navegador",
      "Compila con una advertencia que ignora el import",
      "Error de compilación que indica que `server-only` no puede importarse desde un Client Component, con la cadena de imports",
    ),
    correct: "d",
    explanation:
      "`import \"server-only\"` convierte un uso accidental en un error de build. Comprobado en Next 16.4.6: «'server-only' cannot be imported from a Client Component module», con la traza de imports. Sin esa marca, la documentación explica que las variables sin prefijo `NEXT_PUBLIC_` se sustituyen por una cadena vacía en el cliente: no se filtran, pero el fallo ocurre en ejecución y es más difícil de detectar.",
  },
  {
    id: "sd-pred-cascada",
    kind: "predecir",
    concepts: ["next.data-fetching"],
    difficulty: "trampa",
    prompt:
      "Un Server Component necesita dos datos independientes. Este código simula las dos formas de pedirlos (cada petición tarda lo mismo). ¿Qué imprime?",
    code: code("js", `
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function api(nombre) {
  console.log("pide " + nombre);
  await esperar(20);
  console.log("llega " + nombre);
  return nombre;
}

async function secuencial() {
  const a = await api("a");
  const b = await api("b");
  return a + b;
}

async function paralelo() {
  const [a, b] = await Promise.all([api("a"), api("b")]);
  return a + b;
}

await secuencial();
console.log("--");
await paralelo();
`),
    options: opts(
      "pide a\nllega a\npide b\nllega b\n--\npide a\nllega a\npide b\nllega b",
      "pide a\npide b\nllega a\nllega b\n--\npide a\npide b\nllega a\nllega b",
      "pide a\nllega a\npide b\nllega b\n--\npide a\npide b\nllega a\nllega b",
      "pide a\npide b\nllega a\nllega b\n--\npide a\nllega a\npide b\nllega b",
    ),
    correct: "c",
    explanation:
      "En `secuencial`, la segunda petición no se inicia hasta que la primera termina (cascada): el tiempo total es la suma. En `paralelo`, las dos llamadas se hacen antes de esperar nada y `Promise.all` las espera juntas: el tiempo es el de la más lenta. En Next 16.4.6, con una API local que tardaba 300 ms por petición, la página secuencial tardó unos 640-710 ms y la paralela unos 320 ms. Es la diferencia que la documentación de Next.js describe entre la obtención de datos secuencial y paralela.",
  },
  {
    id: "sd-effect-vs-servidor",
    kind: "opcion",
    concepts: ["next.data-fetching"],
    difficulty: "trampa",
    prompt:
      "Comparas dos versiones de la misma lista de posts. A) Client Component con `useState` y un `useEffect` que hace `fetch` y guarda los datos. B) Server Component `async` que hace `await fetch(...)` y devuelve la lista. ¿Qué contiene el HTML de la primera respuesta del servidor?",
    options: opts(
      "En las dos, la lista ya renderizada: Next ejecuta los efectos en el servidor para generar el HTML",
      "En A, la lista; en B, un indicador de carga",
      "En ninguna: las dos esperan al navegador para pedir los datos",
      "En A, el estado inicial («Cargando…»), porque el efecto no se ejecuta al renderizar en el servidor; en B, la lista ya renderizada",
    ),
    correct: "d",
    explanation:
      "Los efectos no se ejecutan al renderizar en el servidor: con `renderToString` de React 19.3, un componente con `useState(null)` y un `useEffect` que cambia el estado dio `<p>Cargando…</p>` y el efecto nunca se ejecutó. Los datos solo se piden después de hidratar, en el navegador. En B, el servidor espera el `fetch` durante el render: en Next 16.4.6, la respuesta HTTP de una página que hacía `await fetch` de una API local ya contenía el dato (`<h1>usuario</h1>`).",
  },
  {
    id: "sd-memo-fetch",
    kind: "opcion",
    concepts: ["next.data-fetching"],
    difficulty: "trampa",
    prompt:
      "`Cabecera` y `Pie` (dos Server Components de la misma página, dentro de un `<Suspense>`) hacen cada uno `await fetch(\"http://localhost:4010/usuario\")`. Visitas la página dos veces (dos peticiones HTTP distintas, sin `\"use cache\"` ni revalidación). ¿Cuántas peticiones recibe la API en total?",
    options: opts(
      "Dos: una por render; dentro de un render las peticiones `fetch` idénticas se memoizan, pero la memoización no sobrevive al render",
      "Cuatro: cada componente hace la suya en cada visita",
      "Una: la segunda visita reutiliza el resultado de la primera",
      "Una: Next las deduplica en todas las visitas mientras el servidor esté encendido",
    ),
    correct: "a",
    explanation:
      "Next.js memoiza las peticiones `fetch` GET idénticas (misma URL y opciones) dentro de un mismo render, así que puedes pedir los datos en el componente que los necesita. Esa memoización dura un solo render; la caché persistente es otra cosa y requiere `\"use cache\"`. Medido con una API local en Next 16.4.6: cada visita provocó exactamente una petición a la API (dos en total). Para consultas que no usan `fetch` (ORM, base de datos) la documentación recomienda envolver la función con `React.cache`.",
  },
  {
    id: "sd-fetch-sin-suspense",
    kind: "opcion",
    concepts: ["next.data-fetching"],
    difficulty: "trampa",
    prompt:
      "Con Cache Components activado, `app/lab/page.tsx` es `export default async function Page() { const r = await fetch(\"http://localhost:4010/x\"); … }` y ningún layout tiene `<Suspense>` por encima. `next build` falla con «uncached or runtime data during prerendering… accessed outside of `<Suspense>`». ¿Qué solución propone la propia documentación?",
    options: opts(
      "Añadir `\"use client\"` a la página para que no se prerenderice en el servidor",
      "Convertir el `fetch` en un `useEffect`, que se ejecuta en el navegador",
      "Mover el `fetch` a un componente hijo y envolverlo en `<Suspense fallback=...>` (o cachear el dato con `\"use cache\"`)",
      "Quitar el `await` para que la página sea síncrona",
    ),
    correct: "c",
    explanation:
      "Con Cache Components, el acceso a datos no cacheados (`fetch`, `cookies()`, `params`…) fuera de un `<Suspense>` bloquea el prerender: el mensaje del build lo dice y propone envolver el acceso en `<Suspense>`, cachearlo con `\"use cache\"` o permitir una ruta bloqueante. Es lo que ocurrió en Next 16.4.6. Con `<Suspense>`, la página envía enseguida su caparazón y el resto llega por streaming. Las otras opciones cambian de sitio el problema (cliente) o eliminan los datos.",
  },
];
