import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "forms-din-ruta-a-partes",
    kind: "predecir",
    concepts: ["forms.tanstack-form"],
    difficulty: "base",
    prompt: "Una librería de formularios convierte el nombre de un campo en un camino. ¿Qué imprime este código?",
    code: code("js", `
const ruta = "lineas[2].cantidad";
const partes = ruta.split(/[.[\\]]+/).filter(Boolean);
console.log(partes.length);
console.log(partes.join("|"));
console.log(typeof partes[1]);
`),
    options: opts(
      "3\nlineas|2|cantidad\nnumber",
      "3\nlineas|2|cantidad\nstring",
      "4\nlineas|2||cantidad\nstring",
      "1\nlineas[2].cantidad\nstring",
    ),
    correct: "b",
    explanation:
      "`split` con la expresión `[.[\\]]+` corta por cualquier racha de puntos o corchetes: queda `lineas`, `2`, `cantidad` (`].` cuenta como un único separador; el `filter(Boolean)` descartaría las cadenas vacías que salen si la ruta empieza por un separador o acaba en `]`, como en `lineas[0]`). Son 3 partes. Pero `split` siempre devuelve cadenas: el `2` es el string \"2\", no un número. Por eso un parser de rutas de verdad (como el del ejercicio) convierte los índices a número a propósito.",
  },
  {
    id: "forms-din-keys-estables",
    kind: "predecir",
    concepts: ["forms.dinamicos"],
    difficulty: "trampa",
    prompt:
      "Modelo mínimo de una lista de filas que genera su identidad al crearlas (sin React). ¿Qué imprime?",
    code: code("js", `
let n = 0;
const nuevaKey = () => "k" + n++;

let filas = ["a", "b", "c"].map((v) => ({ key: nuevaKey(), v }));
filas = filas.filter((_, i) => i !== 0);
filas = [...filas, { key: nuevaKey(), v: "d" }];

console.log(filas.map((f) => f.key + ":" + f.v).join(" "));
console.log(filas.map((f, i) => i + ":" + f.v).join(" "));
`),
    options: opts(
      "k0:b k1:c k2:d\n0:b 1:c 2:d",
      "k1:b k2:c k0:d\n0:b 1:c 2:d",
      "k1:b k2:c k3:d\n0:b 1:c 2:d",
      "k1:b k2:c k3:d\n1:b 2:c 3:d",
    ),
    correct: "c",
    explanation:
      "Las keys se generan una sola vez, al crear cada fila: a=k0, b=k1, c=k2. Al quitar la primera, b y c conservan k1 y k2 (la identidad viaja con la fila). La fila nueva recibe k3: no se reutiliza k0 ni se recalcula desde la posición. El índice, en cambio, sí cambia: b pasa de la posición 1 a la 0. Esa diferencia (identidad estable frente a posición) es la que React necesita en `key`.",
  },
  {
    id: "forms-din-estado-inmutable",
    kind: "predecir",
    concepts: ["forms.dinamicos", "forms.tanstack-form"],
    difficulty: "base",
    prompt:
      "Actualizar el valor de un campo anidado sin mutar el estado: se copia solo el camino modificado. ¿Qué imprime?",
    code: code("js", `
const s1 = { titulo: "T", lineas: [{ n: "a" }, { n: "b" }] };
const s2 = {
  ...s1,
  lineas: s1.lineas.map((l, i) => (i === 1 ? { ...l, n: "x" } : l)),
};

console.log(s1.lineas[0] === s2.lineas[0]);
console.log(s1.lineas[1] === s2.lineas[1]);
console.log(s1.lineas === s2.lineas);
console.log(s1.lineas[1].n + s2.lineas[1].n);
`),
    options: opts(
      "true\nfalse\nfalse\nbx",
      "true\ntrue\nfalse\nxx",
      "false\nfalse\nfalse\nbx",
      "true\nfalse\ntrue\nxx",
    ),
    correct: "a",
    explanation:
      "La fila 0 no se tocó: `map` devuelve el mismo objeto (`true`). La fila 1 se sustituye por una copia con la `n` nueva (`false`), y como el array `lineas` contiene una fila distinta, `map` crea también un array nuevo (`false`). El estado original no cambia: `s1.lineas[1].n` sigue siendo \"b\" y `s2` tiene \"x\". Compartir por referencia lo que no cambió es lo que permite a React (y a las librerías de formularios) saltarse lo que sigue igual.",
  },
  {
    id: "forms-din-path-a-nombre",
    kind: "predecir",
    concepts: ["forms.tanstack-form"],
    difficulty: "base",
    prompt:
      "Un esquema de validación informa de los errores con un camino (`path`) y el formulario los pinta bajo el campo con su nombre. ¿Qué imprime?",
    code: code("js", `
const aNombre = (path) =>
  path.map((p, i) => (typeof p === "number" ? "[" + p + "]" : i === 0 ? p : "." + p)).join("");

console.log(aNombre(["lineas", 1, "cantidad"]));
console.log(aNombre(["cliente", "direccion", "ciudad"]));
console.log(aNombre(["lineas", 0]));
`),
    options: opts(
      "lineas.1.cantidad\ncliente.direccion.ciudad\nlineas.0",
      "lineas[1].cantidad\ncliente[direccion][ciudad]\nlineas[0]",
      "lineas[1]cantidad\ncliente.direccion.ciudad\nlineas[0]",
      "lineas[1].cantidad\ncliente.direccion.ciudad\nlineas[0]",
    ),
    correct: "d",
    explanation:
      "Los números se escriben entre corchetes (`[1]`), sin punto delante; los nombres se unen con punto salvo el primero. Así `lineas[1].cantidad` y `cliente.direccion.ciudad`. Es la misma notación que usa TanStack Form en los nombres de campo de un array (`people[0].name`). React Hook Form, en cambio, escribe los índices como segmento con punto (`items.0.name`): misma idea, sintaxis distinta.",
  },
  {
    id: "forms-din-key-indice",
    kind: "opcion",
    concepts: ["forms.dinamicos"],
    difficulty: "trampa",
    prompt:
      "Una lista de filas (a, b, c) se pinta con `key={index}`. Cada fila es un componente con `useState(false)` para «mostrar nota». Abres la nota de `a` y pulsas «Quitar» en `a`. ¿Qué ves?",
    options: opts(
      "La lista queda [b, c] y ninguna nota está abierta: el estado se fue con `a`",
      "La lista queda [b, c] y React lanza un aviso porque `key` no puede ser el índice",
      "La lista queda [b, c] y la nota abierta aparece ahora en `b`: el estado local pertenece a la posición 0",
      "La lista queda [a, b] porque `remove` elimina siempre la última fila",
    ),
    correct: "c",
    explanation:
      "Con `key={index}`, la fila que ocupa la posición 0 es siempre «la misma» para React: tras quitar `a`, `b` pasa a la posición 0 y hereda su estado local. Se comprobó ejecutando React 19 con los dos tipos de key: con el índice, `b` aparece con la nota abierta; con una id estable de la fila, desaparece junto con `a`. React no avisa (el índice es una key válida, solo que mala aquí) y no hace falta nada del formulario: es la regla general de las keys de react.dev (usar el índice como key a menudo produce bugs sutiles y confusos).",
  },
  {
    id: "forms-din-rhf-fields-id",
    kind: "opcion",
    concepts: ["forms.dinamicos"],
    difficulty: "trampa",
    prompt:
      "Con React Hook Form, `useFieldArray({ control, name: \"items\" })` y `defaultValues.items = [{ id: \"db1\", name: \"a\" }, ...]` (cada fila ya trae el `id` de la base de datos). Pintas con `key={field.id}`. ¿Qué es `fields[0].id` y qué `id` recibe `handleSubmit`?",
    options: opts(
      "`fields[0].id` es un identificador generado por el hook y `handleSubmit` recibe \"db1\"",
      "`fields[0].id` es \"db1\" y `handleSubmit` recibe \"db1\"",
      "`fields[0].id` es \"db1\" y `handleSubmit` recibe el identificador generado",
      "`fields[0].id` es un identificador generado y `handleSubmit` recibe filas sin `id`",
    ),
    correct: "a",
    explanation:
      "`useFieldArray` genera un `id` por fila para usarlo como key de React y ese `id` generado tapa al tuyo en `fields` (por defecto `keyName` es \"id\"; con `keyName` puedes elegir otro nombre). Los valores del formulario, y por tanto lo que recibe `handleSubmit`, conservan tu `id` (\"db1\"). Se comprobó ejecutando react-hook-form 7.94.0. Por eso no leas tus datos de `fields`: úsalo para pintar y para las keys.",
  },
  {
    id: "forms-din-rhf-fields-vs-watch",
    kind: "opcion",
    concepts: ["forms.dinamicos"],
    difficulty: "trampa",
    prompt:
      "Con react-hook-form 7, una lista de dos filas (`a`, `b`) registrada con `register` (nombres `items.0.name`, `items.1.name`). En el mismo componente pintas `fields.map((f) => f.name)` y `useWatch({ control, name: \"items\" }).map((f) => f.name)`. El usuario escribe «ZZZ» en la primera fila. ¿Qué muestra cada uno?",
    options: opts(
      "`fields`: ZZZ,b y `useWatch`: ZZZ,b",
      "`fields`: ZZZ,b y `useWatch`: a,b",
      "`fields`: a,b y `useWatch`: a,b hasta que se envía el formulario",
      "`fields`: a,b y `useWatch`: ZZZ,b",
    ),
    correct: "d",
    explanation:
      "`fields` es el material para pintar las filas (con su key generada) y no se actualiza al teclear en los inputs registrados: sigue mostrando los valores de partida. Los valores vivos se leen con `useWatch`/`watch` (o `getValues`). La documentación recomienda `useWatch` para mostrar los valores del array y se comprobó ejecutando el hook: tras escribir, `fields` mostró `a,b` y `useWatch` `ZZZ,b`.",
  },
  {
    id: "forms-din-tanstack-nombre-tipado",
    kind: "opcion",
    concepts: ["forms.tanstack-form"],
    difficulty: "base",
    prompt:
      "Con `@tanstack/react-form` y `defaultValues: { nombre: \"\", edad: 0 }`, alguien escribe `<form.Field name=\"nomber\">` y, en otro campo, `field.handleChange(5)` sobre `nombre`. ¿Qué pasa?",
    options: opts(
      "Compila; en ejecución el campo `nomber` es `undefined` y `handleChange(5)` guarda 5",
      "No compila: TypeScript rechaza el nombre `\"nomber\"` y el argumento `5` (un `number`) para un campo `string`",
      "Compila con un aviso del editor; el error solo aparece al enviar",
      "Compila siempre: los nombres de campo se comprueban solo en ejecución",
    ),
    correct: "b",
    explanation:
      "Los nombres de campo de `form.Field` se derivan del tipo de `defaultValues`, y `handleChange` espera el tipo del campo. Se comprobó con el compilador de TypeScript 5.9.3 y @tanstack/react-form 1.33.6: `name=\"nomber\"` da TS2820 («`\"nomber\"` is not assignable to `\"nombre\" | \"edad\"`. Did you mean `\"nombre\"`?») y `handleChange(5)` en el campo `string` da TS2345. En React Hook Form, `register(\"nomber\")` también da error con `defaultValues` tipados.",
  },
  {
    id: "forms-din-tanstack-schema-submit",
    kind: "opcion",
    concepts: ["forms.tanstack-form"],
    difficulty: "trampa",
    prompt:
      "En TanStack Form, el formulario usa `validators: { onChange: schema }` con un esquema de Zod 4 (`people: z.array(z.object({ name: z.string().min(2, \"Mínimo 2 letras\") }))`). Se añade una persona con `name: \"\"` y se pulsa enviar con el nombre en blanco. ¿Qué ocurre?",
    options: opts(
      "Se muestra «Mínimo 2 letras» en el campo `people[1].name` y `onSubmit` no se ejecuta",
      "`onSubmit` se ejecuta con los datos y el error se muestra después",
      "El esquema solo valida al enviar, así que no aparece ningún error antes del envío",
      "Hay que escribir un validador por campo: un esquema de formulario no reparte los errores",
    ),
    correct: "a",
    explanation:
      "Un esquema compatible con Standard Schema (Zod lo es) puede pasarse directo a `validators`, y a nivel de formulario sus errores se asignan a los campos por su camino: se comprobó que, al añadir la fila, `people[1].name` recibía el problema del esquema (un objeto con `message: \"Mínimo 2 letras\"`, que se pinta con `.message`; el esquema se ejecuta en cada cambio) y que `handleSubmit` con datos inválidos no llamó a `onSubmit`. Es validación de interfaz: la autoridad sigue siendo el servidor (siguiente lección).",
  },
  {
    id: "forms-din-tanstack-key-propia",
    kind: "opcion",
    concepts: ["forms.dinamicos", "forms.tanstack-form"],
    difficulty: "trampa",
    prompt:
      "La guía de arrays de TanStack Form pinta las filas con `key={i}`. Tu fila, en cambio, es un componente con `useState` propio (un desplegable de notas), y el usuario puede quitar filas del principio. ¿Qué haces?",
    options: opts(
      "Nada: `key={i}` funciona siempre porque el valor vive en el store del formulario",
      "Mueves el estado del desplegable a `field.state.value`, que no se pierde al quitar filas",
      "Usas `key={Math.random()}` para que React cree una fila nueva en cada render",
      "Guardas en cada elemento del array un `id` propio (creado al añadirlo) y usas `key={item.id}`",
    ),
    correct: "d",
    explanation:
      "Con `key={i}` los valores del formulario sí se mueven bien (viven en el store), pero el estado LOCAL de cada fila (`useState`) se queda en la posición: se comprobó con `@tanstack/react-form` y la nota abierta de la fila quitada reapareció en la siguiente. La solución es la general de React: una id estable creada al añadir la fila (un contador o `crypto.randomUUID()`), usada como key. `Math.random()` como key se desaconseja en react.dev porque destruye y recrea todos los componentes y pierde lo que el usuario escribió. Mover el estado al formulario puede ser válido, pero no es lo que hace que `key={i}` sea seguro.",
  },
  {
    id: "forms-din-rhf-primitivos",
    kind: "opcion",
    concepts: ["forms.dinamicos"],
    difficulty: "base",
    prompt:
      "Quieres un campo «etiquetas» que sea una lista de textos con `useFieldArray` de React Hook Form. Según su documentación, ¿cómo debes modelar los datos?",
    options: opts(
      "`tags: string[]`, porque `useFieldArray` acepta arrays de primitivos",
      "`tags: string[]` con `shouldUnregister: true` para que cada texto se registre solo",
      "`tags: { valor: string }[]`: cada elemento del array debe ser un objeto",
      "`tags: Record<string, string>`, porque `useFieldArray` solo trabaja con objetos indexados por texto",
    ),
    correct: "c",
    explanation:
      "La documentación de `useFieldArray` indica que los arrays planos de primitivos no están soportados: cada elemento debe ser un objeto (por ejemplo `{ valor: string }`) y se registra con `register` usando el nombre `tags.0.valor`, `tags.1.valor`…. Tampoco admite `shouldUnregister: true`. Es una restricción de la librería, no de JavaScript: el hook necesita una identidad por fila, y con un string suelto no tiene dónde guardarla.",
  },
];
