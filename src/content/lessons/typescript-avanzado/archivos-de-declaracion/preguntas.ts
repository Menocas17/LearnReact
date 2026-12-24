import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-decl-ts7016",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "base",
    prompt:
      "Instalas `tiny-confetti`, un paquete escrito en JavaScript que no incluye tipos y no tiene `@types/tiny-confetti`. Con `strict` activado, ¿qué da este import?",
    code: code("ts", `
import { lanzar } from "tiny-confetti";

lanzar();
`),
    options: opts(
      "TS2307: el módulo no está instalado",
      "TS7016: TypeScript encuentra el código JavaScript del paquete pero ningún archivo de declaración, y con `noImplicitAny` no acepta darle tipo `any` en silencio",
      "TS2322: el tipo de `lanzar` no es asignable",
      "Nada: TypeScript infiere los tipos leyendo el JavaScript del paquete",
    ),
    correct: "b",
    explanation:
      "TS7016 («Could not find a declaration file for module…») aparece cuando el módulo se resuelve a un archivo JavaScript sin tipos y `noImplicitAny` está activo (incluido en `strict`). Con `noImplicitAny` desactivado el import se acepta como `any`, sin error. TS2307 es otro caso: el módulo directamente no se encuentra. Y por defecto TypeScript no infiere tipos desde el JavaScript de `node_modules`: sin declaraciones, ese módulo no tiene tipos.",
  },
  {
    id: "ts-decl-shorthand",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Para quitar el error, alguien añade `types/tiny-confetti.d.ts` con una sola línea. ¿Qué consecuencia tiene?",
    code: code("ts", `
// types/tiny-confetti.d.ts
declare module "tiny-confetti";

// src/fiesta.ts
import { lanzar } from "tiny-confetti";
const resultado: number = lanzar("rojo", 12, { cantidad: "muchos" });
`),
    options: opts(
      "TS2322 en `resultado`, porque `lanzar` devuelve `void`",
      "TS2554 por pasar demasiados argumentos",
      "Compila sin errores: con esa declaración corta, todo lo que se importa del módulo es `any` y se pierde la comprobación",
      "El mismo error de antes (TS7016): una declaración corta no basta",
    ),
    correct: "c",
    explanation:
      "`declare module \"x\";` (sin cuerpo) es una declaración abreviada: el módulo existe y todo lo que se importa de él tiene tipo `any`. Quita el error, pero también toda la ayuda del compilador: ni argumentos, ni retorno, ni propiedades se comprueban. Es un parche válido para salir del paso; la solución real es declarar lo que usas con tipos, dentro de un bloque `declare module \"x\" { … }`.",
  },
  {
    id: "ts-decl-skiplibcheck",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Escribes este archivo `types/util.d.ts` en un proyecto con `\"skipLibCheck\": true` (como el de este curso). ¿Qué ocurre?",
    code: code("ts", `
// types/util.d.ts
export function doble(n: number): number {
  return n * 2;
}
`),
    options: opts(
      "Con `skipLibCheck: true` el compilador no revisa los `.d.ts`, así que no avisa; con `skipLibCheck: false` daría TS1183 (no se puede declarar una implementación en un contexto ambiente). En cualquier caso, `doble` no existirá en ejecución: un `.d.ts` no genera JavaScript",
      "Funciona: un `.d.ts` puede llevar implementaciones y TypeScript las emite como JavaScript",
      "Da siempre un error TS1183, con o sin `skipLibCheck`",
      "Da TS7016, porque un `.d.ts` no puede exportar funciones",
    ),
    correct: "a",
    explanation:
      "Un archivo de declaración solo describe tipos: no admite cuerpos de función (TS1183) y no produce JavaScript. Pero `skipLibCheck` omite la comprobación de **todos** los `.d.ts`, también los tuyos, así que el error puede quedar oculto y el fallo aparecería recién en ejecución, cuando `doble` no exista. Si dudas de un `.d.ts` propio, comprueba con `skipLibCheck` desactivado.",
  },
  {
    id: "ts-decl-window-modulo",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Quieres que `window.analytics` esté tipado. Añades este archivo, pero `window.analytics.track(\"x\")` sigue dando TS2339 (la propiedad no existe en `Window`). ¿Por qué?",
    code: code("ts", `
// types/global.d.ts
import type { Analytics } from "./analytics";

interface Window {
  analytics: Analytics;
}
`),
    options: opts(
      "Porque `Window` no se puede ampliar: es un tipo del navegador",
      "Porque hay que reiniciar el servidor de TypeScript",
      "Porque falta `\"lib\": [\"dom\"]` en el tsconfig",
      "Porque con un `import` el archivo es un módulo: ese `interface Window` es local al archivo y no toca el global. Hay que envolverlo en `declare global { … }`",
    ),
    correct: "d",
    explanation:
      "Un archivo sin `import`/`export` de primer nivel es un script: sus declaraciones son globales. En cuanto tiene un `import` o un `export` pasa a ser un módulo y todo lo que declara queda dentro de él. Para ampliar un tipo global desde un módulo se usa `declare global { interface Window { … } }`. Con `lib: [\"dom\"]` no hay problema: `Window` existe, justo por eso se puede ampliar.",
  },
  {
    id: "ts-decl-wildcard-assets",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "base",
    prompt:
      "Sin ninguna declaración, `import logo from \"./logo.svg\"` da un error. Añades `declare module \"*.svg\"` como se muestra. ¿Cuál es el error de antes y qué tipo tiene `logo` ahora?",
    code: code("ts", `
// types/assets.d.ts
declare module "*.svg" {
  const src: string;
  export default src;
}
`),
    options: opts(
      "Antes TS2307 (no se encuentra el módulo ni sus declaraciones de tipos); ahora `logo` es `string`",
      "Antes TS7016; ahora `logo` es `any`",
      "Antes TS2307; ahora `logo` es `any`, porque el comodín no permite tipar",
      "Antes no daba error: TypeScript ignora los imports de archivos que no son `.ts`",
    ),
    correct: "a",
    explanation:
      "TypeScript solo entiende `.ts`, `.tsx`, `.d.ts` y `.js`/`.json` según la configuración: para un `.svg` no hay módulo que resolver (TS2307). Un módulo ambiente con comodín (`\"*.svg\"`) declara cómo se ve cualquier import que case con el patrón; el tipo de `logo` es el que declares, aquí `string`. (La declaración de Next.js para `*.svg` usa `any`, deliberadamente, por compatibilidad con plugins de SVG.) TypeScript solo describe lo que el empaquetador hará: que `logo` sea de verdad una URL lo decide Vite o Next.",
  },
  {
    id: "ts-decl-augment-vs-ambiente",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "El paquete `tiny-confetti` (solo JavaScript) está instalado. Escribes la declaración de su API, pero al archivo le añades `export {}` \"para que sea un módulo\". ¿Qué ocurre con `import { lanzar } from \"tiny-confetti\"`?",
    code: code("ts", `
// types/tiny-confetti.d.ts
export {};

declare module "tiny-confetti" {
  export function lanzar(opts?: { cantidad?: number }): void;
}
`),
    options: opts(
      "Funciona igual: `export {}` no cambia nada",
      "Mejora: ahora TypeScript trata el archivo como un módulo y puede comprobarlo mejor",
      "Sigue dando TS7016: con `export {}` el archivo es un módulo, y ahí `declare module` ya no declara un módulo nuevo sino que intenta ampliar (aumentar) uno existente, que aquí no tiene tipos",
      "Da un error en `export {}` porque un `.d.ts` no puede tener exports",
    ),
    correct: "c",
    explanation:
      "La misma sintaxis `declare module \"x\"` significa dos cosas según el archivo: en un script es una declaración ambiente (define el módulo); en un módulo (con `import`/`export` de primer nivel) es un **aumento** que parchea un módulo ya existente con tipos. Por eso las declaraciones ambiente para paquetes sin tipos van en archivos sin `import`/`export` de primer nivel. Si necesitas importar un tipo dentro del bloque, hazlo dentro de él: `declare module \"x\" { import type { A } from \"y\"; … }` mantiene el archivo como script.",
  },
  {
    id: "ts-decl-types-tsconfig",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Con TypeScript 5.9, `@types/minilib` instalado y este tsconfig, ¿qué efecto tiene `\"types\": []` sobre `import { hola } from \"minilib\"`?",
    code: code("ts", `
// tsconfig.json
{ "compilerOptions": { "types": [] } }

// src/main.ts
import { hola } from "minilib";
`),
    options: opts(
      "El import deja de encontrar los tipos: TS7016",
      "El import sigue encontrando los tipos de `@types/minilib`: `types` solo controla qué paquetes `@types` se cargan automáticamente como globales (como `process` o `describe`), no los imports explícitos",
      "El tsconfig es inválido: `types` no puede ser una lista vacía",
      "TypeScript carga todos los `@types`, porque una lista vacía equivale a no indicar nada",
    ),
    correct: "b",
    explanation:
      "Con `types` definido, solo los paquetes listados aportan sus declaraciones **globales** (por ejemplo, `process` de `@types/node`). Los `import` explícitos siguen resolviendo `node_modules/@types/<paquete>` igualmente. En TypeScript 5.9, si `types` no aparece, se incluyen todos los `@types` visibles; la documentación indica que desde TypeScript 6.0 el valor por defecto pasa a ser `[]`.",
  },
  {
    id: "ts-decl-include",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "base",
    prompt:
      "Tu `tsconfig.json` tiene `\"include\": [\"src\"]` y has escrito `types/svg.d.ts` con `declare module \"*.svg\"`. El import de `./logo.svg` sigue dando TS2307. ¿Cuál es la causa más probable?",
    options: opts(
      "Los `.d.ts` solo funcionan en la carpeta `src`",
      "Hay que importar el `.d.ts` explícitamente con `import \"../types/svg\"` en cada archivo que use SVG",
      "El comodín `*.svg` no está permitido en `declare module`",
      "El archivo `.d.ts` no forma parte del programa: está fuera de `include`. Hay que añadir `types` a `include` (o ponerlo dentro de `src`)",
    ),
    correct: "d",
    explanation:
      "Un archivo de declaración solo tiene efecto si el compilador lo incluye: por `include`/`files` o porque otro archivo lo referencia. Si está fuera de `include`, no existe para el programa. No hace falta importar los `.d.ts` ambiente (es justo lo que los distingue); basta con que estén en el programa. Los comodines en `declare module` están permitidos, con un único `*`.",
  },
  {
    id: "ts-decl-import-type",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Con `\"verbatimModuleSyntax\": true`, ¿qué JavaScript genera cada import (los tipos `A` y `B` solo se usan como tipos)?",
    code: code("ts", `
import type { A } from "./a";
import { type B } from "./b";
`),
    options: opts(
      "El primero desaparece por completo; el segundo se emite como `import {} from \"./b\";`, que se conserva como efecto secundario",
      "Los dos desaparecen por completo",
      "Los dos se emiten como `import \"./a\"` e `import \"./b\"`",
      "El primero se emite como `import {} from \"./a\"` y el segundo desaparece",
    ),
    correct: "a",
    explanation:
      "Con `verbatimModuleSyntax`, lo que ves es lo que se emite: los imports sin `type` se conservan y los que usan `import type` se eliminan enteros. Un import con modificador `type` en cada nombre (`import { type B }`) se queda como `import {} from \"./b\"`, que sigue cargando el módulo por si tiene efectos. Para borrar el import entero, usa `import type`. Sin esa opción, TypeScript borraría los dos.",
  },
  {
    id: "ts-decl-next-env",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "base",
    prompt:
      "En un proyecto Next.js necesitas declarar los imports de `*.csv` y ampliar `Window`. ¿Dónde lo haces?",
    options: opts(
      "En `next-env.d.ts`, que es el archivo de declaraciones del proyecto",
      "En el `package.json`, en el campo `types`",
      "En un `.d.ts` propio (por ejemplo `types/global.d.ts`) incluido por el tsconfig: `next-env.d.ts` lo gestiona Next.js, se regenera y no se edita",
      "En `node_modules/next/types`, que es donde Next.js guarda sus tipos",
    ),
    correct: "c",
    explanation:
      "La documentación de Next.js indica que `next-env.d.ts` lo genera y regenera Next.js (con `next dev`, `next build` o `next typegen`), su contenido es un detalle de implementación y no debe editarse; se recomienda ignorarlo en Git. Tus declaraciones van en archivos propios. Editar `node_modules` se pierde en la siguiente instalación, y el campo `types` de `package.json` es para paquetes que publican tipos, no para un proyecto de aplicación.",
  },
  {
    id: "ts-decl-process-env",
    kind: "opcion",
    concepts: ["ts.declaraciones"],
    difficulty: "trampa",
    prompt:
      "Con `@types/node`, añades esta ampliación. ¿Qué tipos tienen `a` y `b`?",
    code: code("ts", `
// types/env.d.ts
declare namespace NodeJS {
  interface ProcessEnv {
    NEXT_PUBLIC_API_URL: string;
  }
}

// src/config.ts
const a = process.env.NEXT_PUBLIC_API_URL;
const b = process.env.OTRA_VARIABLE;
`),
    options: opts(
      "a es `string` y b es `string`",
      "a es `string` y b es `string | undefined`: la ampliación solo cambia la clave declarada, y no garantiza que la variable exista de verdad en ejecución",
      "a es `string | undefined` y b es `string | undefined`, porque `process.env` siempre devuelve eso",
      "a es `string` y b da error, porque `OTRA_VARIABLE` no está declarada",
    ),
    correct: "b",
    explanation:
      "`ProcessEnv` de `@types/node` tiene una firma de índice (`string | undefined`) para cualquier clave; tu ampliación añade una propiedad concreta con tipo `string`. Funciona, pero es otra promesa como el `as`: nada comprueba que `NEXT_PUBLIC_API_URL` exista al arrancar. Si falta, `a` valdrá `undefined` con tipo `string`. La solución es la de la lección anterior: validar `process.env` con un esquema al arrancar.",
  },
];
