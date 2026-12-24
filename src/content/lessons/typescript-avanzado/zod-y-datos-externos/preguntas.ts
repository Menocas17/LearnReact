import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "ts-zod-as-no-valida",
    kind: "opcion",
    concepts: ["ts.zod", "ts.api-tipada"],
    difficulty: "base",
    prompt:
      "Este código compila sin errores. El servidor responde `{\"id\":42,\"nombre\":\"Taza\",\"precio\":\"19.99\"}` (el precio llega como string). ¿Qué ocurre?",
    code: code("ts", `
type Producto = { id: number; nombre: string; precio: number };

const res = await fetch("/api/productos/42");
const producto = (await res.json()) as Producto;
console.log(producto.precio.toFixed(2));
`),
    options: opts(
      "TypeScript avisa en la línea de `as Producto` porque `\"19.99\"` no es un number",
      "Compila, y en ejecución lanza un TypeError: `precio` es un string y los strings no tienen `toFixed`",
      "Compila, y `as Producto` convierte `precio` a number mientras se ejecuta, así que imprime 19.99",
      "Compila, y `toFixed` funciona porque JavaScript convierte el string a número automáticamente",
    ),
    correct: "b",
    explanation:
      "`Response.json()` está tipado como `Promise<any>` y `as Producto` solo le dice al compilador «confía en mí»: no genera ningún código, así que no valida ni convierte nada. Cuando el programa corre, los tipos ya no existen y `precio` es el string `\"19.99\"`, que no tiene el método `toFixed`: TypeError. `as` es una afirmación del programador, no una comprobación.",
  },
  {
    id: "ts-zod-unknown-vs-any",
    kind: "opcion",
    concepts: ["ts.zod", "ts.api-tipada"],
    difficulty: "base",
    prompt:
      "Con `strict` activado, ¿en qué líneas da error de tipos este código? (`texto` es un string.)",
    code: code("ts", `
const a = JSON.parse(texto);
const b: unknown = JSON.parse(texto);
console.log(a.usuario.nombre);
console.log(b.usuario.nombre);
`),
    options: opts(
      "En ninguna: `JSON.parse` devuelve un valor ya tipado",
      "En las dos últimas líneas: ni `a` ni `b` tienen la propiedad `usuario`",
      "Solo en la última: `b` es `unknown` y hay que comprobarlo antes de leer propiedades; `a` es `any` y TypeScript no protesta",
      "Solo en la tercera: `a` es `any` y `any` no permite acceder a propiedades",
    ),
    correct: "c",
    explanation:
      "`JSON.parse` devuelve `any`, que desactiva la comprobación: `a.usuario.nombre` compila aunque el JSON no tenga esa forma. Al anotar `b: unknown` el compilador te obliga a comprobar el valor antes de usarlo: la última línea da el error TS18046 (`'b' is of type 'unknown'`). Por eso, en la frontera, el valor externo debe tratarse como `unknown` hasta que un esquema lo valide.",
  },
  {
    id: "ts-zod-parse-vs-safeparse",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "base",
    prompt: "Con el esquema `Persona = z.object({ nombre: z.string() })` y un dato que NO cumple el esquema, ¿qué afirmación es correcta?",
    options: opts(
      "`Persona.parse(dato)` lanza un `ZodError`; `Persona.safeParse(dato)` no lanza: devuelve un objeto con `success` que es `true` (con `data`) o `false` (con `error`)",
      "`Persona.parse(dato)` devuelve `{ success: false, error }` y `Persona.safeParse(dato)` lanza un `ZodError`",
      "Las dos lanzan un `ZodError`; `safeParse` solo se diferencia en que el mensaje es más corto",
      "`Persona.safeParse(dato)` devuelve `null` si el dato no es válido",
    ),
    correct: "a",
    explanation:
      "`parse` devuelve una copia del dato ya tipada o lanza un `ZodError`. `safeParse` nunca lanza por datos inválidos: devuelve una unión discriminada por `success`, de modo que `if (!r.success)` estrecha a `r.error` y la rama contraria a `r.data`. Usa `safeParse` cuando el fallo es un caso normal (formularios, respuestas de red) y `parse` cuando un dato inválido es un bug que debe romper.",
  },
  {
    id: "ts-zod-infer-opcional",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "trampa",
    prompt: "¿Qué tipo es `U`?",
    code: code("ts", `
import { z } from "zod";

const Usuario = z.object({
  nombre: z.string(),
  edad: z.number().optional(),
  correo: z.string().nullable(),
  rol: z.string().default("lector"),
});
type U = z.infer<typeof Usuario>;
`),
    options: opts(
      "{ nombre: string; edad?: number | undefined; correo: string | null; rol?: string | undefined }",
      "{ nombre: string; edad: number | undefined; correo: string | null; rol: string | undefined }",
      "{ nombre: string; edad?: number; correo?: string; rol?: string }",
      "{ nombre: string; edad?: number | undefined; correo: string | null; rol: string }",
    ),
    correct: "d",
    explanation:
      "`z.infer` devuelve el tipo de **salida**, el que obtienes después de `parse`: `.optional()` hace la propiedad opcional (`edad?: number | undefined`), `.nullable()` añade `| null` pero la propiedad sigue siendo obligatoria, y `.default(\"lector\")` garantiza que `rol` siempre sale como `string`. La opción a describe el tipo de *entrada* (`z.input`), donde `rol` sí puede faltar.",
  },
  {
    id: "ts-zod-input-output",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "trampa",
    prompt: "¿Qué tipos tienen `A` y `B`?",
    code: code("ts", `
import { z } from "zod";

const Fecha = z.string().transform((s) => new Date(s));
type A = z.input<typeof Fecha>;
type B = z.output<typeof Fecha>;
`),
    options: opts(
      "A es string y B es Date",
      "A es Date y B es Date",
      "A es string y B es string",
      "A es unknown y B es Date",
    ),
    correct: "a",
    explanation:
      "Un esquema con `.transform` tiene dos tipos: lo que acepta (`z.input`, aquí `string`) y lo que devuelve tras `parse` (`z.output`, aquí `Date`). `z.infer` es lo mismo que `z.output`. Por eso, para tipar el argumento de una función que recibe datos sin validar se usa `z.input<typeof esquema>`, y para tipar el dato ya validado, `z.infer`/`z.output`. (`unknown` sería el input de `z.coerce.number()`, no el de `z.string().transform`.)",
  },
  {
    id: "ts-zod-coerce-trampa",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "trampa",
    prompt:
      "Un filtro llega por la URL como `?activo=false` y lo lees con este esquema. ¿Qué devuelve el `parse`?",
    code: code("ts", `
const Filtro = z.object({ activo: z.coerce.boolean() });
Filtro.parse({ activo: "false" });
`),
    options: opts(
      "{ activo: false }, porque Zod entiende la palabra \"false\"",
      "Lanza un ZodError, porque \"false\" no es un boolean",
      "{ activo: true }, porque `z.coerce.boolean()` aplica `Boolean(\"false\")` y todo string no vacío es truthy",
      "{ activo: \"false\" }, porque la coerción solo actúa con números",
    ),
    correct: "c",
    explanation:
      "`z.coerce.boolean()` convierte con `Boolean(valor)`: cualquier string no vacío (incluidos `\"false\"` y `\"0\"`) da `true`, y solo `\"\"` da `false`. Parecido con `z.coerce.number().parse(\"\")`, que da `0`. La coerción de Zod no «entiende» el texto: aplica la conversión de JavaScript. Para flags de URL o formulario conviene `z.enum([\"true\", \"false\"]).transform((v) => v === \"true\")` u otra regla explícita.",
  },
  {
    id: "ts-zod-claves-desconocidas",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "base",
    prompt: "¿Qué devuelve esta llamada con las opciones por defecto de Zod 4?",
    code: code("ts", `
const Alta = z.object({ nombre: z.string() });
const dato = Alta.parse({ nombre: "Ana", rol: "admin" });
`),
    options: opts(
      "{ nombre: \"Ana\", rol: \"admin\" }: Zod conserva lo que no conoce",
      "{ nombre: \"Ana\" }: las claves que el esquema no declara se descartan",
      "Lanza un ZodError por la clave `rol` desconocida",
      "{ nombre: \"Ana\", rol: undefined }",
    ),
    correct: "b",
    explanation:
      "Por defecto `z.object` elimina las claves desconocidas del resultado. Si quieres que sea un error, `z.strictObject({...})`; si quieres conservarlas, `z.looseObject({...})`. Descartarlas por defecto protege de la asignación masiva (que un cliente cuele `rol: \"admin\"` en lo que luego guardas), pero solo si guardas `dato` y no el objeto original.",
  },
  {
    id: "ts-zod-flatten-anidado",
    kind: "opcion",
    concepts: ["ts.zod"],
    difficulty: "trampa",
    prompt: "¿Qué claves tiene `fieldErrors` en este caso?",
    code: code("ts", `
const Registro = z.object({
  nombre: z.string().min(1),
  direccion: z.object({ cp: z.string().length(5) }),
});
const r = Registro.safeParse({ nombre: "", direccion: { cp: "1" } });
if (!r.success) {
  const { fieldErrors } = z.flattenError(r.error);
}
`),
    options: opts(
      "Solo \"nombre\": los errores de objetos anidados se ignoran",
      "\"nombre\", \"direccion.cp\"",
      "\"nombre\", \"direccion\", \"cp\"",
      "\"nombre\" y \"direccion\": `flattenError` solo aplana un nivel, así que el error de `cp` queda bajo `direccion`",
    ),
    correct: "d",
    explanation:
      "`z.flattenError` está pensado para esquemas planos: agrupa los mensajes por la clave de primer nivel (`fieldErrors`) y deja en `formErrors` los errores de la raíz. El fallo de `direccion.cp` aparece bajo `direccion`, sin indicar `cp`. Para conservar la estructura usa `z.treeifyError(r.error)` (`properties.direccion.properties.cp.errors`) o recorre `r.error.issues` y mira cada `path`. `z.formatError` está marcado como obsoleto a favor de `treeifyError`.",
  },
  {
    id: "ts-zod-union-discriminada",
    kind: "opcion",
    concepts: ["ts.zod", "ts.api-tipada"],
    difficulty: "trampa",
    prompt: "¿Qué errores de tipos produce `mostrar`?",
    code: code("ts", `
import { z } from "zod";

const Respuesta = z.discriminatedUnion("estado", [
  z.object({ estado: z.literal("ok"), datos: z.array(z.string()) }),
  z.object({ estado: z.literal("error"), mensaje: z.string() }),
]);
type Respuesta = z.infer<typeof Respuesta>;

function mostrar(r: Respuesta) {
  if (r.estado === "ok") return r.mensaje;
  return r.datos;
}
`),
    options: opts(
      "Ninguno: Zod tipa las dos propiedades en ambas ramas",
      "Un error TS2322 en el `return`",
      "Dos errores TS2339: `mensaje` no existe en la rama \"ok\" y `datos` no existe en la rama \"error\"",
      "Un único error TS2339, solo en la primera rama",
    ),
    correct: "c",
    explanation:
      "`z.infer` de una `discriminatedUnion` es una unión discriminada normal de TypeScript: `{ estado: \"ok\"; datos: string[] } | { estado: \"error\"; mensaje: string }`. Al comparar `r.estado === \"ok\"` TypeScript estrecha cada rama, y pedir `mensaje` en la rama \"ok\" (o `datos` en la rama \"error\") es TS2339. Es la misma técnica del módulo de uniones discriminadas, ahora alimentada por un esquema.",
  },
  {
    id: "ts-zod-server-action",
    kind: "opcion",
    concepts: ["ts.zod", "ts.api-tipada"],
    difficulty: "base",
    prompt:
      "Esta Server Action tipa su parámetro con `z.input`. ¿Por qué hace falta además `input.parse(raw)`?",
    code: code("ts", `
"use server";
import { z } from "zod";

const input = z.object({ lessonId: z.string().min(1).max(200) });

export async function guardar(raw: z.input<typeof input>) {
  const data = input.parse(raw);
  // ...usar data
}
`),
    options: opts(
      "Porque la anotación de tipo no existe en ejecución y una Server Action es alcanzable con una petición POST directa, no solo desde tu interfaz: el `parse` es lo único que comprueba lo que de verdad llega",
      "Porque TypeScript no comprueba los argumentos de las funciones exportadas",
      "Porque Next.js no puede serializar el argumento si no pasa por `parse`",
      "Porque `\"use server\"` desactiva TypeScript en ese archivo",
    ),
    correct: "a",
    explanation:
      "La documentación de Next.js lo dice sin rodeos: las Server Functions son alcanzables con peticiones POST directas, no solo desde la interfaz, así que hay que tratar sus argumentos como entrada no confiable. El tipo del parámetro solo ayuda a quien llama desde tu código TypeScript; el esquema es lo que de verdad valida (y limita, aquí con `.max(200)`) lo que llega por la red. La misma comprobación de autenticación y autorización sigue siendo necesaria dentro de cada acción.",
  },
  {
    id: "ts-zod-json-parse-storage",
    kind: "predecir",
    concepts: ["ts.zod", "ts.api-tipada"],
    difficulty: "trampa",
    prompt:
      "Una función lee de `localStorage` con `JSON.parse` y un `try/catch`. Los tipos ya se han borrado: ¿qué imprime este código?",
    code: code("js", `
function leer(texto) {
  try {
    return JSON.parse(texto);
  } catch (e) {
    return e.name;
  }
}

console.log(leer(null)); // localStorage.getItem("clave") sin guardar devuelve null
console.log(leer(""));
console.log(leer("undefined"));
console.log(leer('{"a":1}').a);
`),
    options: opts(
      "null\nnull\nSyntaxError\n1",
      "null\nSyntaxError\nSyntaxError\n1",
      "SyntaxError\nSyntaxError\nSyntaxError\n1",
      "null\nSyntaxError\nundefined\n1",
    ),
    correct: "b",
    explanation:
      "`JSON.parse(null)` convierte `null` a la cadena \"null\" y la analiza: da `null` (no error). La cadena vacía y `\"undefined\"` no son JSON válido: `SyntaxError`. El resultado de `JSON.parse` es de cualquier forma posible, y `null` es un resultado válido: por eso un `as Preferencias` sobre el resultado miente en cuanto la clave no existe, hay datos viejos o alguien tocó el almacenamiento. Tras el `JSON.parse`, el esquema decide qué es válido.",
  },
];
