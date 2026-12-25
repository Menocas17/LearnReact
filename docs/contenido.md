# Guía de contenido

El contenido lo genera Claude y no siempre se revisa a mano, así que **ninguna afirmación se
acepta solo porque parezca correcta**. Estas reglas aplican a cualquier lección, pregunta o
ejercicio nuevo.

## Dónde vive cada cosa

| Qué | Dónde |
|---|---|
| Grafo de conceptos (módulos, conceptos, prerrequisitos, proyectos) | `src/content/curriculum/*.ts` |
| Preguntas del diagnóstico | `src/content/diagnostic/*.ts` |
| Lección | `src/content/lessons/<slug-módulo>/<slug>/` con `leccion.mdx`, `leccion.ts`, `preguntas.ts`, `ejercicios.ts` |
| Registro de lecciones | `src/content/lessons/index.ts` y `src/content/lessons/mdx.tsx` |
| Guías de proyecto y rúbricas | `src/content/projects/` (ver `docs/proyectos.md`) |
| Tipos | `src/content/types.ts` |

## Reglas

1. **Fuentes oficiales.** Cada lección se escribe a partir de la documentación oficial
   (react.dev, MDN, el manual de TypeScript, la doc de Next.js en
   `node_modules/next/dist/docs/` para la versión instalada) y las cita en `sources`.
2. **Las preguntas "predecir" se verifican ejecutándolas.** El validador ejecuta el código con
   Node como módulo ES y exige que la salida real coincida con la opción correcta (y con
   ninguna otra). Los errores sin capturar se escriben como `Uncaught TypeError` y las promesas
   rechazadas como `Uncaught (in promise) Error`. No uses `console.log` de objetos o arrays
   (el formato difiere entre Node y el navegador): usa `join`, `JSON.stringify` o valores sueltos.
3. **Las preguntas "opción" pasan una revisión independiente** (un agente revisor distinto del
   autor) con estos criterios: la respuesta es correcta para las versiones instaladas, ninguna
   otra opción es defendible, la explicación es exacta y el enunciado no es ambiguo.
4. **Los ejercicios se verifican.** La solución de referencia debe pasar todos los tests y el
   código inicial debe fallar al menos uno. Los tests usan `describe`/`test`/`it`/`expect` y
   `beforeEach` globales. En el navegador se ejecutan en un Web Worker con el runner propio de
   `src/lib/test-runner/` (matchers: `toBe`, `toEqual`, `toStrictEqual`,
   `toBeNull`, `toBeUndefined`, `toBeDefined`, `toBeTruthy`, `toBeFalsy`, `toBeNaN`,
   `toBeGreaterThan`, `toBeLessThan`, `toBeCloseTo`, `toBeInstanceOf`, `toHaveLength`,
   `toContain`, `toMatch`, `toHaveProperty`, `toMatchObject`, `toThrow`, `.not`, `.resolves` y
   `.rejects`); en CI, con
   Vitest. Si un test necesita otro matcher o `vi`/`jest`, añádelo al runner primero. Se puede
   usar JS moderno (`??`, `?.`, BigInt) y `import` sin extensión.
5. **Cobertura.** Un módulo solo se añade a `publishedModules` cuando cada uno de sus conceptos
   tiene lección, pregunta y ejercicio; el validador lo comprueba.
6. **Videos de terceros.** Solo cuando aportan algo que el texto no da. Se guardan con título y
   canal exactos (el validador los compara con YouTube oEmbed) y una nota de "en qué fijarse".
   Como no se pueden ver, se eligen por metadatos y se priorizan canales con trayectoria.
7. **Versiones.** Cada lección declara `reviewed.date` y las versiones que asume.

## Estilo de las lecciones

Las lecciones son **narrativas**: se leen como una clase que construye una idea, no como una
referencia. Modelo de referencia: `src/content/lessons/asincronia/event-loop/leccion.mdx`.

**Estructura**

1. **Un caso que engancha.** Una situación concreta (un ticket, un bug en producción, una
   revisión de código), idealmente de React o Next. Termina con 2–4 **preguntas explícitas** que
   la lección va a responder. El caso no se abandona: se retoma al final.
2. **Trasfondo.** Por qué el lenguaje o la herramienta es así: qué problema resolvía, qué
   alternativa se descartó, de dónde viene. Una regla con historia se recuerda; una regla suelta
   no. Solo hechos comprobables: nada de citas inventadas ni fechas dudosas (si no estás seguro
   de una fecha, no la pongas).
3. **Un modelo mental que se construye por capas.** Una analogía o imagen central que se presenta
   una vez y se amplía con cada concepto nuevo (no una analogía distinta por sección). Después de
   cada capa, código que la pone a prueba.
4. **Pausas para predecir.** Antes de revelar un comportamiento no obvio, `<AntesDeSeguir>` con el
   código y la pregunta, y la explicación dentro de `<Respuesta>`. Varias por lección, además de
   las `<Pregunta>` evaluadas. Su salida también tiene que ser correcta: ejecútala con Node.
5. **Profundidad real.** Los porqués de segundo nivel ("¿por qué funciona a medias?", "¿por qué
   aquí sí y allí no?"), los casos límite y la conexión con React/Next. Lo opcional (detalles de la
   especificación, historia larga, diferencias entre motores) va en `<Profundiza titulo="…">`.
6. **El caso, resuelto.** Volver al caso inicial y responder cada pregunta con lo aprendido.
7. **Práctica** con los ejercicios, presentados como continuación de la historia.
8. **Cierre** en prosa ("lo que ahora puedes explicar") que conecta con la siguiente lección,
   en lugar de un resumen en viñetas.

**Tono**

- Segunda persona, tuteo, español neutro. Cercano pero preciso: el tono narrativo nunca justifica
  una afirmación imprecisa.
- Párrafos cortos. Tablas solo para comparar; las trazas paso a paso se narran.
- Términos técnicos en inglés cuando son los que usa la industria, explicados la primera vez.
- Las `<Pregunta>` y los `<Ejercicio>` se introducen con una frase que diga qué ponen a prueba.

**Componentes MDX**

- `<Pregunta id="…" />` y `<Ejercicio id="…" />`: cada pregunta y ejercicio de la lección aparece
  exactamente una vez (el validador lo comprueba).
- `<AntesDeSeguir>` … `<Respuesta>` … `</Respuesta>` `</AntesDeSeguir>`: pausa para predecir.
- `<Profundiza titulo="…">`: contexto opcional, plegado.
- `<Callout type="clave|cuidado|nota">`: la idea que hay que llevarse, o una advertencia.
- Citas con `>` para reglas memorables o el texto de un ticket; `---` para separar actos.
- Dentro de un componente, deja líneas en blanco alrededor del Markdown que contiene.

## Ejercicios TypeScript y React

Un ejercicio es JavaScript puro por defecto. Para los módulos de TypeScript (m07, m08) y React
(m10-m13) basta con usar las extensiones `.ts`, `.tsx` o `.jsx` en `starter`, `solution` y `tests`
(y, opcionalmente, `language: "ts" | "tsx"` en el `ExerciseDef`, solo informativo). El mismo
runner (`src/lib/test-runner/core.ts`) se ejecuta en el Web Worker del navegador y en el validador
(`pnpm validate:content`), así que el veredicto es el mismo; los ejercicios con TS/TSX no pasan por
Vitest (solo JS puro lo hace).

**Cómo se ejecuta.** Los `.ts/.tsx/.jsx` se transpilan con sucrase (borra tipos y compila JSX, JSX
automático) y se cargan como módulos; los `.js` se ejecutan tal cual. Los tests son archivos
`*.test.ts` / `*.test.tsx` con los globals `describe/test/it/expect/beforeEach/afterEach`. Los imports
relativos admiten `./x`, `./x.js` o `./x.ts`. No se admiten otros módulos que los de la lista
siguiente; `namespace` con fusión y `const enum` entre archivos no están soportados por sucrase.

| Import en el código o los tests | Qué es |
| --- | --- |
| `react`, `react/jsx-runtime` | React 19 del proyecto (misma instancia para todo el ejercicio) |
| `react-dom/server` | `renderToStaticMarkup`, `renderToString`: componentes sin interacción |
| `react-dom/client`, `react-dom` | para quien quiera montar a mano |
| `learnreact/dom` | mini DOM (linkedom) + `act`: `render`, `renderHook` |

**API de tests (A: TS con tipos borrados).** Solo es TypeScript normal; los tests ejecutan el
código resultante.

**API de tests (B: comprobación de tipos).** Compilador real de TypeScript (strict, ES2022, sin
`@types`) sobre un sistema de archivos virtual. Todas son asíncronas (se esperan con `await`; si se
olvida el `await`, el test falla igualmente):

- `await expectNoTypeErrors(código | ficheros, opciones?)` (las mismas `opciones` valen para `expectTypeError` y `diagnostics`)
- `await expectTypeError(código | ficheros, 2322, opciones?)` (pasa si hay un error con ese código TS)
- `await diagnostics(código | ficheros, opciones?)` → `[{ code, message, line, file }]`
- `studentFiles()` → los archivos del alumno (sin tests) para pasarlos a lo anterior. `código` es
  un string (archivo `/main.ts`) y `ficheros` un `{ "/a.ts": "…" }`.
- `dom: true` añade `lib.dom` (window, document…). Los `.tsx` no se pueden comprobar con tipos
  (no hay `@types/react` en el sandbox): para React usa pruebas de ejecución.
- **Opciones** (lista cerrada; una opción desconocida o con un valor inválido hace fallar el test con
  un error claro): `dom`, `strict` (por defecto `true`), `noUncheckedIndexedAccess`,
  `exactOptionalPropertyTypes`, `noImplicitAny`, `strictNullChecks`, `noImplicitReturns`,
  `noFallthroughCasesInSwitch`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`,
  `isolatedModules`, `erasableSyntaxOnly` (todas booleanas; las individuales sobrescriben a
  `strict`), `target` (`"es5"`, `"es2015"` … `"es2024"`, `"esnext"`; por defecto `"es2022"`) y `lib`
  (lista de `"es5"` … `"esnext"`, `"dom"`, `"dom.iterable"`; sustituye a la derivada de
  `target`/`dom`). Ejemplo: `expectTypeError(código, 2322, { noUncheckedIndexedAccess: true })`.
- **Imports dentro de cadenas.** Puedes escribir `import … from "./a"` o `from "react"` dentro de
  las cadenas/plantillas que pasas a estas funciones sin trucos (`\x22`, `fromCharCode`…): el
  runner solo enlaza los imports reales del módulo, no el texto de cadenas, plantillas ni
  comentarios.

**API de tests (C: React).**

```tsx
import { renderToStaticMarkup } from "react-dom/server";
import { render, renderHook } from "learnreact/dom";
import { Counter } from "./counter";

test("render inicial", () => {
  expect(renderToStaticMarkup(<Counter initial={5} />)).toBe("<button>Contador: 5</button>");
});
test("interacción", async () => {
  const view = await render(<Counter />); // ver «API de `view`» abajo
  await view.click("button");
  expect(view.text()).toBe("Contador: 1");
});
test("hook", async () => {
  const { result, act } = await renderHook(() => useToggle());
  await act(() => result.current[1]());
  expect(result.current[0]).toBe(true);
});
```

**API de `view`** (`target` = selector CSS o elemento; todos los métodos devuelven una promesa y
envuelven la acción en `act`):

| Método | Qué hace |
| --- | --- |
| `text()`, `html()`, `query(sel)`, `queryAll(sel)` | lectura (`text()` incluye el contenido de textarea/option) |
| `type(target, texto)` | input de texto/number/email… o textarea: **sustituye** el valor, lanza `input` y `change` (burbujeantes). Funciona con controlados y no controlados |
| `clear(target)` | igual que `type(target, "")` |
| `change(target, valor)` | `select`: valor de la opción; checkbox/radio: `true`/`false` (equivale a un clic si cambia); input/textarea: como `type` |
| `click(target)` | clic real: alterna checkbox/radio (y lanza `input`/`change`), un botón `submit` envía su formulario, un `<label>` activa su control; `preventDefault` en el clic revierte; no hace nada si está `disabled` |
| `submit(target)` | lanza `submit` en el formulario (o el que contiene el elemento); devuelve `true` si el handler llamó a `preventDefault()` |
| `value(target)`, `checked(target)` | valor actual (input/textarea/select) y estado `checked` |
| `rerender(ui)`, `unmount()` | |

`type`/`change` lanzan un error claro si el elemento está deshabilitado o no es del tipo esperado.
No se simulan foco/blur, `FormData` ni `select multiple`. Los valores iniciales se leen con
`view.value("textarea")` (también con `defaultValue` o children). Si necesitas leer el DOM a mano,
`input.value`, `input.checked`, `select.value`, `textarea.value`, `input.type` (por defecto
`"text"`) y `form.requestSubmit()` se comportan como en el navegador.

Detalle interno (para quien toque el runner): React decide al cargarse `react-dom/client` si hay DOM
y evento `input`; por eso `src/lib/test-runner/dom-env.ts` instala linkedom (más `document.oninput`
y los controles de formulario fieles a la especificación) antes de importar React. No ejecutes un
`import "react-dom/client"` propio antes de `learnreact/dom`: el runner ya ordena la carga.

Prefiere `renderToStaticMarkup` (sin estado, rápido y sin DOM) y `learnreact/dom` solo cuando el
ejercicio necesite clics, escribir o efectos.

**Decisión y coste (gzip, build de producción).** Todo se importa de forma perezosa dentro del
Worker; una página o un ejercicio JS no descarga nada de esto (comprobado en la pestaña Network).

| Pieza | Cuándo se carga | gzip |
| --- | --- | --- |
| sucrase (transpilador) | ejercicio con .ts/.tsx/.jsx | ~45 KB |
| react-dom/server | el código importa `react-dom/server` | ~61 KB |
| react-dom/client + linkedom | el código importa `learnreact/dom` | ~215 KB |
| typescript (compilador) + lib ES2022 (`/ts-libs/es2022`) | el test usa `diagnostics`/`expectTypeError`/`expectNoTypeErrors` | ~970 KB + ~51 KB |
| lib.dom (`/ts-libs/dom`) | opción `dom: true` | ~270 KB |

Se descartó transpilar con `typescript` (`transpileModule`, 1 MB solo para borrar tipos), esbuild-wasm
(~3 MB) y Babel (más pesado que sucrase); el compilador solo se carga cuando hace falta comprobar
tipos. React no se descarga de la red: va empaquetado desde la dependencia del proyecto. Tiempos
medidos con Chromium (dev, servidor caliente): JS puro ~150 ms, TS sin tipos ~220 ms, con
comprobación de tipos ~830 ms la primera vez y ~400 ms las siguientes, React con `learnreact/dom`
~880 ms la primera y ~270 ms después.

Los ejemplos reales de cada modalidad están en `src/content/lessons/_ejemplos/ejercicios.ts` (no
publicados; los ejecutan `src/lib/test-runner/core.test.ts` y el validador). Cópialos como plantilla.

## Flujo para un módulo nuevo

1. Revisar el estado del alumno (mapa de conceptos) para adaptar la profundidad.
2. Escribir lecciones, preguntas y ejercicios siguiendo las reglas.
3. `pnpm check` y `pnpm validate:content --videos`.
4. Revisión independiente de las preguntas "opción" y del texto.
5. Añadir la guía del proyecto del módulo en `src/content/projects/` (rúbrica que suma 100).
6. Añadir el módulo a `publishedModules` cuando esté completo.
