import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "sc-modelo-props-cruzan",
    kind: "predecir",
    concepts: ["react.server-components"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro (no es el serializador real de React) de la regla de props serializables de react.dev: primitivos, `Date`, arrays y objetos planos con contenido serializable cruzan; funciones e instancias de clase no. ¿Qué imprime?",
    code: code("js", `
class Usuario {
  constructor(nombre) { this.nombre = nombre; }
}

function cruza(v) {
  if (v === null || ["string", "number", "bigint", "boolean", "undefined"].includes(typeof v)) return true;
  if (typeof v === "function" || typeof v === "symbol") return false;
  if (v instanceof Date) return true;
  if (Array.isArray(v)) return v.every(cruza);
  return Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(cruza);
}

const props = {
  titulo: "Hola",
  likes: 3,
  creado: new Date(0),
  etiquetas: ["a", "b"],
  autor: new Usuario("Ana"),
  formatear: (n) => n + " likes",
  meta: { id: 7, activo: true },
};

console.log(Object.keys(props).filter((k) => !cruza(props[k])).join(","));
`),
    options: opts("formatear", "autor", "autor,formatear", "creado,autor,formatear"),
    correct: "c",
    explanation:
      "Fallan la función `formatear` y la instancia de clase `autor` (aunque tenga datos planos, su prototipo no es `Object.prototype`). `creado` (una `Date`), el array y el objeto plano sí cruzan. Comprobado con el serializador real de React Server Components: da error por la función (\"Functions cannot be passed directly to Client Components…\") y por la instancia de clase (\"Only plain objects, and a few built-ins, can be passed to Client Components…\"), y serializa la `Date` sin problema.",
  },
  {
    id: "sc-modelo-grafo-modulos",
    kind: "predecir",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de la frontera `\"use client\"` en el grafo de módulos: el módulo marcado y todo lo que importa (transitivamente) forman el subárbol de cliente. `page.js` es la entrada y se ejecuta en el servidor. ¿Qué módulos llegan al navegador (en orden alfabético)?",
    code: code("js", `
const modulos = {
  "page.js": { importa: ["header.js", "contador.js"] },
  "header.js": { importa: ["fecha.js"] },
  "contador.js": { cliente: true, importa: ["fecha.js", "boton.js"] },
  "boton.js": { importa: [] },
  "fecha.js": { importa: [] },
};

const cliente = new Set();
function enviar(nombre) {
  if (cliente.has(nombre)) return;
  cliente.add(nombre);
  for (const hijo of modulos[nombre].importa) enviar(hijo);
}
for (const [nombre, m] of Object.entries(modulos)) {
  if (m.cliente) enviar(nombre);
}

console.log([...cliente].sort().join(","));
`),
    options: opts("contador.js", "boton.js,contador.js,fecha.js", "boton.js,contador.js", "boton.js,contador.js,fecha.js,header.js,page.js"),
    correct: "b",
    explanation:
      "Según react.dev, `'use client'` marca el módulo y sus dependencias transitivas como código de cliente, tengan o no directiva: `boton.js` y `fecha.js` viajan al navegador con `contador.js`. `fecha.js` también lo importa `header.js` (servidor), así que existe en los dos lados. `header.js` y `page.js` se quedan en el servidor: la frontera está en el grafo de imports, no en cuántos niveles hay por encima.",
  },
  {
    id: "sc-modelo-orden-render",
    kind: "predecir",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro de un render de servidor con un Client Component (`\"Modal\"`, que aquí es solo un nombre: nunca se ejecuta en el servidor). `Carrito` está como `children` de `Modal`. ¿Qué imprime?",
    code: code("js", `
const log = [];

function Pagina() {
  log.push("servidor: Pagina");
  return { tipo: "Modal", hijos: [{ tipo: Carrito }] };
}
function Carrito() {
  log.push("servidor: Carrito");
  return { tipo: "ul", hijos: [] };
}

function renderServidor(el) {
  if (typeof el.tipo === "function") return renderServidor(el.tipo());
  return { tipo: el.tipo, hijos: (el.hijos ?? []).map(renderServidor) };
}

const payload = renderServidor({ tipo: Pagina });
log.push("navegador: coloca " + payload.hijos[0].tipo + " dentro de " + payload.tipo);
console.log(log.join(" | "));
`),
    options: opts(
      "servidor: Pagina | servidor: Carrito | navegador: coloca ul dentro de Modal",
      "servidor: Pagina | navegador: coloca Carrito dentro de Modal",
      "servidor: Pagina | navegador: Carrito | navegador: coloca ul dentro de Modal",
      "servidor: Carrito | servidor: Pagina | navegador: coloca ul dentro de Modal",
    ),
    correct: "a",
    explanation:
      "`Carrito` lo posee `Pagina` (su JSX está en `Pagina`), así que se ejecuta en el servidor aunque su padre en el árbol sea un Client Component. El cliente no recibe su código, solo su salida ya renderizada (`ul`) para colocarla donde `Modal` decida. Es el patrón de `children` de la documentación de Next.js: \"`Cart` runs on the server, and `Modal` only ever sees its output, never its code\". Comprobado con el serializador real: el Server Component dentro de `children` de un componente cliente se ejecuta y viaja ya renderizado.",
  },
  {
    id: "sc-onclick-en-pagina",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "base",
    prompt:
      "`app/post/[id]/page.tsx` es un Server Component `async` que lee la base de datos. Alguien le añade un `<button onClick={…}>` de «me gusta» y falla. ¿Qué arreglo mantiene la página en el servidor y envía al navegador solo el JavaScript del botón?",
    code: code("tsx", `
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await db.post.find(id);
  return (
    <main>
      <h1>{post.titulo}</h1>
      <button onClick={() => alert("¡Gracias!")}>Me gusta ({post.likes})</button>
    </main>
  );
}
`),
    options: opts(
      "Poner `'use client'` en `page.tsx`: el `onClick` funciona y la página sigue leyendo la base de datos en el servidor",
      "Poner `'use server'` en `page.tsx` para que el `onClick` se ejecute en el servidor",
      "Convertir el `onClick` en una función `async`, que es lo que admiten los Server Components",
      "Mover el botón a un archivo `like-button.tsx` con `'use client'` y renderizarlo desde la página pasándole `likes` como prop",
    ),
    correct: "d",
    explanation:
      "Los manejadores de eventos necesitan código que corra en el navegador, y la página no puede ser a la vez cliente y `async`: React lanza \"is an async Client Component. Only Server Components can be async\" (comprobado con React 19.3 en el navegador simulado). `'use server'` no marca Server Components (marca Server Functions) y una función `async` no cambia dónde corre el `onClick`. Con `onClick` en un elemento dentro de un Server Component, el serializador real de React da \"Event handlers cannot be passed to Client Component props\". La solución es una isla: un componente pequeño con `'use client'` que recibe `likes` por props.",
  },
  {
    id: "sc-use-server-no-marca-componentes",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "En una revisión de código, alguien propone: «pon `'use server'` en la primera línea de `Dashboard.tsx` para marcarlo como Server Component y que no se envíe al navegador». ¿Qué es cierto según la documentación de React?",
    options: opts(
      "Funciona: `'use server'` es la pareja de `'use client'` y marca el lado servidor del grafo",
      "Es un malentendido común: no existe directiva para Server Components (lo son por defecto) y `'use server'` marca Server Functions, funciones que el cliente puede invocar",
      "Es redundante pero inofensivo: el componente ya era Server Component y la directiva no cambia nada",
      "Solo funciona si el componente es `async`: entonces la directiva evita que se incluya en el bundle",
    ),
    correct: "b",
    explanation:
      "react.dev lo dice casi literalmente: \"A common misunderstanding is that Server Components are denoted by \\\"use server\\\", but there is no directive for Server Components. The \\\"use server\\\" directive is used for Server Functions.\" Aplicada a un archivo, marca **todos sus exports** como funciones invocables desde el cliente, lo cual no es inofensivo. Un componente sin directiva es de servidor cuando lo importa un módulo de servidor.",
  },
  {
    id: "sc-importado-desde-cliente",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "`Etiqueta.js` no tiene directivas. `Page.js` (servidor) la renderiza y también renderiza `Boton`, que sí tiene `'use client'` y la importa. ¿Dónde se ejecuta cada uso de `Etiqueta`?",
    code: code("jsx", `
// Page.js (sin directiva)
import Etiqueta from "./Etiqueta";
import Boton from "./Boton";
export default function Page() {
  return (
    <>
      <Etiqueta texto="Servidor" />
      <Boton />
    </>
  );
}

// Boton.js
"use client";
import Etiqueta from "./Etiqueta";
export default function Boton() {
  return <button><Etiqueta texto="Cliente" /></button>;
}
`),
    options: opts(
      "Los dos en el servidor: `Etiqueta` no tiene directiva",
      "Los dos en el cliente: al ser importada por un módulo `'use client'` pasa a ser de cliente en todas partes",
      "El de `Page` en el servidor y el de `Boton` en el cliente: depende de desde dónde se usa",
      "Da error: un módulo sin directiva no puede importarse desde uno `'use client'`",
    ),
    correct: "c",
    explanation:
      "react.dev define que el uso de un componente es de cliente si está definido en un módulo `'use client'` o es dependencia transitiva de uno; si no, es de servidor. Por eso un componente sin directiva (su ejemplo es `FancyText`) puede ser de servidor en un sitio y de cliente en otro. El módulo se incluye en el bundle del cliente, y el del servidor ejecuta su propio uso.",
  },
  {
    id: "sc-cliente-tambien-en-servidor",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "Visita directa (recarga completa) a una página de Next.js. `Hola` es un Client Component sin efectos que hace `console.log(\"render\")` en su cuerpo. Sin contar StrictMode en desarrollo, ¿cuántas veces se ejecuta su cuerpo y dónde?",
    code: code("tsx", `
"use client";

export default function Hola() {
  console.log("render");
  return <p>Hola</p>;
}
`),
    options: opts(
      "Dos veces: una en el servidor (para generar el HTML) y otra en el navegador (al hidratar)",
      "Una vez, solo en el navegador: «Client Component» significa que nunca corre en el servidor",
      "Una vez, solo en el servidor: el navegador recibe HTML ya hecho y no vuelve a ejecutar nada",
      "Ninguna vez en el navegador hasta que el usuario interactúe con él",
    ),
    correct: "a",
    explanation:
      "La guía de frontera de Next.js lo explica así: un Client Component se renderiza en el servidor y otra vez en el navegador durante la hidratación (su log aparece en la terminal y en la consola del navegador). Lo comprobamos con React 19.3: `renderToString` ejecuta el cuerpo y `hydrateRoot` lo ejecuta de nuevo. En cambio, un Server Component solo corre en el servidor. En navegaciones posteriores, el Client Component se renderiza solo en el navegador.",
  },
  {
    id: "sc-props-que-cruzan",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "base",
    prompt:
      "Un Server Component renderiza `<Ficha {...props} />`, donde `Ficha` es un Client Component. ¿Con cuál de estos objetos de props NO hay error de serialización?",
    code: code("ts", `
class Cuenta { constructor(public saldo: number) {} }

const a = { cuenta: new Cuenta(10) };
const b = { alSeleccionar: (id: number) => console.log(id) };
const c = { id: Symbol("id") };
const d = { desde: new Date(0), ids: new Set([1, 2]), tope: 10n, nombre: "Ana" };
`),
    options: opts(
      "`a`: una instancia con datos planos es un objeto como otro cualquiera",
      "`b`: un manejador que no captura nada es seguro de enviar",
      "`c`: un símbolo es un valor primitivo",
      "`d`: `Date`, `Set`, `bigint` y `string` están en la lista de tipos serializables",
    ),
    correct: "d",
    explanation:
      "La lista de react.dev incluye `Date`, `Set`, `bigint` y los primitivos. No cruzan las instancias de clase (`a`), las funciones que no son Server Functions (`b`, aunque no capturen nada) ni los símbolos no registrados con `Symbol.for` (`c`). Comprobado con el serializador real de React Server Components: `a` y `b` dan error, `c` da \"Only global symbols received from Symbol.for(...) can be passed\", y `d` se serializa sin errores.",
  },
  {
    id: "sc-server-function-como-prop",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "Un Server Component pasa dos funciones al mismo Client Component `Formulario`. ¿Cuál es el resultado?",
    code: code("tsx", `
async function guardar(datos: FormData) {
  "use server";
  await db.nota.crear(datos.get("texto") as string);
}

export default function Page() {
  return <Formulario guardar={guardar} alCambiar={(t: string) => console.log(t)} />;
}
`),
    options: opts(
      "Ambas cruzan: React serializa las funciones como referencias al servidor",
      "Cruza `guardar`, que es una Server Function y viaja como referencia; `alCambiar` es una función normal y lanza un error",
      "Ninguna cruza: las funciones nunca pueden pasarse a un Client Component",
      "Cruza solo `alCambiar`, porque `guardar` es `async` y las funciones asíncronas no se serializan",
    ),
    correct: "b",
    explanation:
      "Según la guía de frontera de Next.js, una función como `onClick` no puede cruzar y una Server Function marcada con `'use server'` cruza como referencia (el cliente la invoca con una petición de red). Comprobado con el serializador real de React: una función marcada como referencia de servidor se serializa como referencia (`$h…`), y una función normal produce \"Functions cannot be passed directly to Client Components unless you explicitly expose it by marking it with \\\"use server\\\"\". La directiva en sí la transforma el compilador de Next; aquí solo comprobamos la referencia resultante.",
  },
  {
    id: "sc-contexto-en-servidor",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "base",
    prompt:
      "En `app/layout.tsx` (Server Component, sin directiva) alguien escribe esto para compartir el tema. ¿Qué ocurre y cuál es el arreglo?",
    code: code("tsx", `
import { createContext } from "react";

export const TemaContext = createContext("claro");

export default function Layout({ children }: { children: React.ReactNode }) {
  return <TemaContext.Provider value="oscuro">{children}</TemaContext.Provider>;
}
`),
    options: opts(
      "Funciona: el valor del contexto viaja en la carga RSC a todos los clientes",
      "Funciona, pero el valor solo lo ven los Server Components descendientes",
      "Falla porque `createContext` no está disponible en Server Components; se crea el contexto y se renderiza el `Provider` en un módulo `'use client'` que acepta `children`, y el layout renderiza ese Provider",
      "Falla porque `Provider` solo admite `value` de tipo string; con un objeto funcionaría",
    ),
    correct: "c",
    explanation:
      "La guía de Next.js indica que el contexto no está soportado en Server Components y propone un Client Component que acepta `children` y contiene el `Provider`. Comprobado en el entorno `react-server` de React 19.3: `React.createContext` no existe (`TypeError: React.createContext is not a function`), igual que `useState`, `useEffect` y `useContext`. El Provider cliente no convierte en cliente a los Server Components que le llegan como `children`.",
  },
  {
    id: "sc-fuga-de-props",
    kind: "opcion",
    concepts: ["react.server-components"],
    difficulty: "trampa",
    prompt:
      "La página carga un usuario de la base de datos y se lo pasa entero a un Client Component que solo pinta el nombre. ¿Qué datos del usuario llegan al navegador?",
    code: code("tsx", `
// page.tsx (Server Component)
const usuario = await db.usuario.find(id); // { nombre, email, hashClave }
return <Perfil usuario={usuario} />;

// perfil.tsx
"use client";
export function Perfil({ usuario }: { usuario: { nombre: string } }) {
  return <h1>{usuario.nombre}</h1>;
}
`),
    options: opts(
      "Todos los campos, incluido `hashClave`: los props se serializan completos y viajan al navegador aunque el componente no los pinte; hay que pasar solo `nombre`",
      "Solo `nombre`, porque `Perfil` solo lee esa propiedad",
      "Ninguno: los props de un Server Component a un Client Component se cifran",
      "Ninguno: React rechaza objetos que contengan campos con nombre `hash`",
    ),
    correct: "a",
    explanation:
      "El tipo `{ nombre: string }` solo existe en tiempo de compilación; lo que se serializa es el valor que se pasó. Comprobado con el serializador real: la carga de salida contiene `{\"nombre\":\"Ana\",\"hash\":\"secreto123\"}`. La documentación de Next.js avisa de que, como un Server Component lee secretos y datos del servidor, hay que ser deliberado con lo que se pasa a los Client Components: pasa solo los campos que necesitan.",
  },
];
