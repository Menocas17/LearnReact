import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-cfg-familia-strict",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "base",
    prompt: "En TypeScript 5.9.3, ¿cuál de estas opciones NO forma parte de la familia que activa `strict`?",
    options: opts(
      "`strictNullChecks`",
      "`useUnknownInCatchVariables`",
      "`noUncheckedIndexedAccess`",
      "`strictBuiltinIteratorReturn`",
    ),
    correct: "c",
    explanation:
      "La familia de `strict` en la versión instalada son nueve opciones: `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `strictBuiltinIteratorReturn`, `noImplicitThis`, `useUnknownInCatchVariables` y `alwaysStrict`. `noUncheckedIndexedAccess` (igual que `exactOptionalPropertyTypes`, `noImplicitOverride` o `noPropertyAccessFromIndexSignature`) es más exigente pero va aparte: hay que activarla a mano.",
  },
  {
    id: "ts-cfg-strict-override",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "El `tsconfig.json` tiene `\"strict\": true` y `\"strictNullChecks\": false`. ¿Qué errores da este código?",
    code: code(
      "ts",
      `
function largo(s: string | null) {
  return s.length;
}

function eco(x) {
  return x;
}
`,
    ),
    options: opts(
      "Solo TS7006: el parámetro `x` tiene un `any` implícito",
      "TS18047 (`s` puede ser `null`) y TS7006",
      "Ninguno: poner una opción de la familia a `false` desactiva todo `strict`",
      "Solo TS18047: `s` puede ser `null`",
    ),
    correct: "a",
    explanation:
      "`strict` es un interruptor maestro, pero cada opción de la familia se puede fijar por separado y la explícita gana. Con `strictNullChecks: false`, `string | null` se comporta como `string` y no hay error en `s.length`; las otras ocho opciones siguen activas, así que `noImplicitAny` marca `x` (TS7006).",
  },
  {
    id: "ts-cfg-unchecked-index",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "Con `noUncheckedIndexedAccess: true`, ¿cuál de estas lecturas conserva el mismo tipo que sin la opción?",
    code: code(
      "ts",
      `
const nombres: string[] = ["Ana"];
const edades: Record<string, number> = {};
const par: [string, number] = ["Ana", 30];
`,
    ),
    options: opts(
      "`nombres[0]`",
      '`edades["Ana"]`',
      "`edades.Ana`",
      "`par[1]`",
    ),
    correct: "d",
    explanation:
      "La opción añade `| undefined` a las lecturas por una firma de índice (arrays y `Record<string, …>`), porque el índice podría no existir. Una tupla tiene posiciones conocidas: `par[1]` sigue siendo `number`. Las otras tres pasan a `string | undefined` o `number | undefined`.",
  },
  {
    id: "ts-cfg-exact-optional-strict",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "El `tsconfig.json` solo tiene `\"strict\": true`. ¿Qué ocurre con la segunda línea de este código?",
    code: code(
      "ts",
      `
interface Ajustes { tema?: "dark" | "light" }
const a: Ajustes = { tema: undefined };
`,
    ),
    options: opts(
      "Error TS2375 por `exactOptionalPropertyTypes`",
      "Compila: `strict` no incluye `exactOptionalPropertyTypes`",
      "Error TS2322: `undefined` no es asignable a `\"dark\" | \"light\"`",
      "Error TS2412 al asignar a una propiedad opcional",
    ),
    correct: "b",
    explanation:
      "`exactOptionalPropertyTypes` no pertenece a la familia `strict`. Sin ella, una propiedad opcional (`tema?: T`) acepta `undefined` explícito. Con la opción activada, `{ tema: undefined }` daría TS2375 y habría que escribir `tema?: \"dark\" | \"light\" | undefined` o no incluir la clave.",
  },
  {
    id: "ts-cfg-verbatim",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "base",
    prompt:
      "Con `verbatimModuleSyntax: true`, `a.ts` exporta `interface T` y `const v`, y `main.ts` escribe `import { T, v } from \"./a\";` usando `T` solo como tipo. ¿Qué pasa?",
    options: opts(
      "Compila: TypeScript descarta `T` al emitir, como siempre",
      "Error TS2307: no se encuentra el módulo `./a`",
      "Error TS1484: `T` es un tipo y hay que importarlo con `import type` (o `type T`)",
      "Error TS1205: reexportar un tipo exige `export type`",
    ),
    correct: "c",
    explanation:
      "`verbatimModuleSyntax` hace que lo que escribes sea lo que se emite: los imports sin `type` se conservan y los marcados con `type` se borran. Un tipo importado sin `type` sería una importación imposible de conservar, así que se rechaza (TS1484). Se arregla con `import { type T, v } from \"./a\"`. El TS1205 es de `isolatedModules` y se refiere a reexportar (`export { T }`).",
  },
  {
    id: "ts-cfg-paths",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "El `tsconfig.json` tiene `\"paths\": { \"@/*\": [\"./src/*\"] }` y `tsc` no da errores. ¿Qué ocurre con `import { x } from \"@/lib/x\"` en el JavaScript que emitiría `tsc`?",
    options: opts(
      "Se emite igual: `paths` solo informa a TypeScript y otra herramienta debe resolver el alias",
      "Se reescribe a una ruta relativa como `../lib/x`",
      "`tsc` copia los archivos de `src` junto al código emitido",
      "El alias se resuelve en ejecución porque `tsc` añade un cargador",
    ),
    correct: "a",
    explanation:
      "La documentación de `paths` lo dice sin ambigüedad: no cambia cómo se emiten las rutas de importación, solo informa a TypeScript de que otra herramienta (un bundler, un cargador) tiene esa correspondencia. Por eso en Next.js funciona (Next lee `paths` del `tsconfig` y lo aplica al empaquetar), pero un `node` ejecutando el JavaScript emitido no encontraría `@/lib/x`.",
  },
  {
    id: "ts-cfg-exclude-import",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "Un `tsconfig.json` tiene `\"include\": [\"src\"]` y `\"exclude\": [\"**/*.test.ts\"]`. El archivo `src/a.ts` hace `import { b } from \"./b.test\"`. ¿Se comprueba `src/b.test.ts`?",
    options: opts(
      "No: `exclude` lo ignora siempre, aunque otro archivo lo importe",
      "Sí, pero solo si `skipLibCheck` está desactivado",
      "No se comprueba, y el `import` da el error TS6059",
      "Sí: `exclude` solo reduce los archivos de partida; lo que se importa entra igualmente en el programa",
    ),
    correct: "d",
    explanation:
      "`include`/`exclude` (y `files`) definen los archivos de partida del programa; luego TypeScript sigue los imports y suma todo lo que encuentra. `exclude` no es una prohibición. Si quieres que algo no se compruebe nunca, tiene que no ser importado por código incluido.",
  },
  {
    id: "ts-cfg-lib",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "base",
    prompt:
      "El `tsconfig.json` tiene `\"lib\": [\"es2019\"]`. ¿Qué ocurre con `const a = \"abc\".at(0);`?",
    options: opts(
      "Compila: `lib` solo importa para las APIs del navegador, no para `String`",
      "Error TS2550: la propiedad `at` no existe en `\"abc\"` (hay que cambiar la librería de destino)",
      "Compila, y TypeScript añade un polyfill de `at` al emitir",
      "Compila y falla al ejecutar con un TypeError",
    ),
    correct: "b",
    explanation:
      "`lib` decide qué APIs existen en los tipos; `String.prototype.at` aparece en las librerías de ES2022. Con solo ES2019, el comprobador no la conoce (TS2550). Y `lib` nunca añade código: no hay polyfills, solo tipos. Tu entorno de ejecución debe proporcionar de verdad las APIs que declaras.",
  },
  {
    id: "ts-cfg-exact-runtime",
    kind: "predecir",
    concepts: ["ts.tsconfig"],
    difficulty: "trampa",
    prompt:
      "Esto es lo que ve el motor de JavaScript (los tipos ya no existen). ¿Qué imprime? Es la distinción que `exactOptionalPropertyTypes` protege.",
    code: code(
      "js",
      `
const sinTema = {};
const conTema = { tema: undefined };

console.log("tema" in sinTema, "tema" in conTema);
console.log(JSON.stringify(sinTema) === JSON.stringify(conTema));
console.log(Object.keys(conTema).length);
`,
    ),
    options: opts(
      "false false\ntrue\n0",
      "false true\ntrue\n1",
      "false true\nfalse\n1",
      "true true\ntrue\n1",
    ),
    correct: "b",
    explanation:
      "`{ tema: undefined }` TIENE la clave `tema` (`in` da `true` y `Object.keys` cuenta una), mientras que `{}` no la tiene. `JSON.stringify` omite las propiedades con valor `undefined`, así que ambos objetos se serializan como `\"{}\"` y son indistinguibles por JSON. `exactOptionalPropertyTypes` existe para que el tipo distinga «sin clave» de «clave con undefined».",
  },
  {
    id: "ts-cfg-index-runtime",
    kind: "predecir",
    concepts: ["ts.tsconfig"],
    difficulty: "base",
    prompt:
      "Sin `noUncheckedIndexedAccess`, el compilador da por buena la lectura `nombres[i]`. ¿Qué ocurre en ejecución?",
    code: code(
      "js",
      `
const nombres = ["Ana", "Luis"];
const i = 2;

console.log(nombres[i]);
console.log(nombres[i]?.toUpperCase() ?? "sin dato");
try {
  console.log(nombres[i].toUpperCase());
} catch (e) {
  console.log(e.constructor.name);
}
`,
    ),
    options: opts(
      "undefined\nsin dato\nundefined",
      "Uncaught RangeError",
      "undefined\nsin dato\nRangeError",
      "undefined\nsin dato\nTypeError",
    ),
    correct: "d",
    explanation:
      "Leer fuera de rango no lanza nada: da `undefined`. El error llega al usar ese `undefined` (`undefined.toUpperCase()` es un `TypeError`). Con `noUncheckedIndexedAccess`, el tipo de `nombres[i]` sería `string | undefined` y el compilador te obligaría a escribir lo de la segunda línea (`?.` y `??`) o a comprobarlo antes.",
  },
  {
    id: "ts-cfg-expect-error",
    kind: "opcion",
    concepts: ["ts.tsconfig"],
    difficulty: "base",
    prompt:
      "Para adoptar `strict` poco a poco, alguien marca una línea con un comentario. Esa línea, en realidad, ya no tiene ningún error. ¿Qué ocurre?",
    code: code(
      "ts",
      `
// @ts-expect-error
const n: number = 1 + 1;
`,
    ),
    options: opts(
      "TypeScript da el error TS2578: la directiva `@ts-expect-error` no se usa",
      "Nada: el comentario se ignora si no hay error",
      "Error TS2322 en la línea marcada",
      "Un aviso que no hace fallar la compilación",
    ),
    correct: "a",
    explanation:
      "`@ts-expect-error` suprime el error de la línea siguiente, pero si no hay error lo señala (TS2578 «Unused '@ts-expect-error' directive»). Por eso es mejor herramienta para la deuda temporal que `@ts-ignore`, que no avisa nunca: cuando arreglas el código, el compilador te dice qué comentarios se pueden borrar.",
  },
];
