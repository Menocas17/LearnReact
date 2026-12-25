import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "jotai-config-sin-valor",
    kind: "predecir",
    concepts: ["state.jotai"],
    difficulty: "trampa",
    prompt:
      "Un modelo mínimo de átomos en JavaScript puro: el átomo es solo una descripción y el valor vive en el store (esto es una simplificación, no Jotai real). ¿Qué imprime?",
    code: code("js", `
function atom(x) {
  return typeof x === "function" ? { read: x } : { init: x };
}

function createStore() {
  const valores = new Map();
  return {
    get(a) {
      if (a.read) return a.read((b) => this.get(b));
      if (!valores.has(a)) valores.set(a, a.init);
      return valores.get(a);
    },
    set(a, v) {
      valores.set(a, v);
    },
  };
}

let evaluaciones = 0;
const precio = atom(10);
const cantidad = atom(2);
const total = atom((get) => {
  evaluaciones++;
  return get(precio) * get(cantidad);
});

const tienda1 = createStore();
const tienda2 = createStore();

console.log(evaluaciones);
tienda1.set(cantidad, 5);
console.log(tienda1.get(total));
console.log(tienda2.get(total));
console.log(evaluaciones);
`),
    options: opts(
      "0\n20\n20\n2",
      "0\n50\n20\n2",
      "1\n50\n50\n2",
      "0\n50\n50\n1",
    ),
    correct: "b",
    explanation:
      "Crear un átomo no calcula nada (0 evaluaciones): según la documentación de Jotai, la configuración del átomo no guarda el valor, que existe en un store. Un átomo derivado se evalúa de forma perezosa, cuando alguien lo lee. Como cada store guarda sus propios valores, `tienda1` ve cantidad 5 (total 50) y `tienda2` conserva la cantidad inicial 2 (total 20). Dos lecturas, dos evaluaciones. El Jotai real hace lo mismo en estos puntos (comprobado con Jotai 3.1) y además cachea el resultado mientras sus dependencias no cambian.",
  },
  {
    id: "jotai-provider-store",
    kind: "opcion",
    concepts: ["state.jotai"],
    difficulty: "trampa",
    prompt:
      "Un átomo `a` (valor inicial 0) compartido entre un componente fuera de `<Provider>` y otro dentro. `Escribir` ejecuta `set(9)`. ¿Qué muestra cada `Mostrar` después?",
    code: code("tsx", `
const a = atom(0);

function Mostrar({ n }: { n: string }) {
  const v = useAtomValue(a);
  return <span>{n}:{v}</span>;
}
function Escribir() {
  const set = useSetAtom(a);
  return <button onClick={() => set(9)}>9</button>;
}

<Mostrar n="fuera" />
<Provider>
  <Mostrar n="dentro" />
  <Escribir />
</Provider>
`),
    options: opts(
      "fuera:9 y dentro:9, porque un átomo es una variable global",
      "fuera:0 y dentro:0: nadie puede cambiar el valor sin pasar por un reducer",
      "fuera:9 y dentro:0",
      "fuera:0 y dentro:9: `<Provider>` crea un store propio para su subárbol y fuera se usa el store por defecto",
    ),
    correct: "d",
    explanation:
      "El valor de un átomo vive en un store, no en el átomo. Sin `<Provider>`, Jotai usa un store por defecto (modo \"provider-less\"); un `<Provider>` sin la propiedad `store` crea uno nuevo para su subárbol, y los Providers se pueden anidar como los de Context. Comprobado con Jotai 3.1 y React 19: fuera quedó en 0 y dentro en 9.",
  },
  {
    id: "jotai-renders-hooks",
    kind: "opcion",
    concepts: ["state.jotai"],
    difficulty: "base",
    prompt:
      "Tres componentes leen o escriben el mismo átomo. Tras el montaje se llama una vez a `set(1)`. ¿Cuántos renders tiene cada uno en total (montaje incluido)?",
    code: code("tsx", `
const a = atom(0);

function U() {
  const [v, set] = useAtom(a);
  return null;
}
function V() {
  useAtomValue(a);
  return null;
}
function S() {
  const set = useSetAtom(a);
  return null;
}
`),
    options: opts(
      "U: 2, V: 2, S: 1",
      "U: 2, V: 2, S: 2",
      "U: 1, V: 2, S: 1",
      "U: 1, V: 1, S: 1",
    ),
    correct: "a",
    explanation:
      "`useAtom` y `useAtomValue` se suscriben al valor y re-renderizan cuando cambia; `useSetAtom` solo devuelve la función de escritura y no se suscribe. La documentación avisa de que usar `useAtom` y no leer el valor causa renders innecesarios, y recomienda `useSetAtom` cuando solo escribes. Comprobado con Jotai 3.1 y React 19: U y V renderizaron 2 veces, S una.",
  },
  {
    id: "jotai-atomo-derivado-escritura",
    kind: "opcion",
    concepts: ["state.jotai"],
    difficulty: "trampa",
    prompt:
      "Dos átomos, uno primitivo y otro derivado con lectura y escritura. ¿Qué valen `store.get(celsius)` y `store.get(fahr)` tras `store.set(fahr, 212)`?",
    code: code("ts", `
const celsius = atom(20);
const fahr = atom(
  (get) => (get(celsius) * 9) / 5 + 32,
  (get, set, f: number) => set(celsius, ((f - 32) * 5) / 9),
);

const store = createStore();
store.set(fahr, 212);
`),
    options: opts(
      "212 y 212: se escribe directamente el valor recibido",
      "20 y 68: escribir en un átomo derivado se ignora",
      "100 y 212: la función de escritura traduce y actualiza el átomo primitivo, y el derivado se recalcula",
      "Lanza un error: los átomos derivados son de solo lectura",
    ),
    correct: "c",
    explanation:
      "Un átomo con segunda función es de lectura y escritura: `set(fahr, 212)` ejecuta su función de escritura, que recibe `get`, `set` y el argumento, y aquí actualiza `celsius` (100). La lectura de `fahr` se recalcula a partir de `celsius`: 212. Las derivadas de solo lectura (sin función de escritura) sí rechazan escribir. Comprobado con Jotai 3.1.",
  },
  {
    id: "estado-url-vs-atomo",
    kind: "opcion",
    concepts: ["state.jotai", "state.url-nuqs"],
    difficulty: "base",
    prompt:
      "El listado de la tienda guarda categoría y página en átomos de Jotai definidos a nivel de módulo. Una persona aplica filtros, copia la dirección del navegador y se la manda a una compañera. ¿Qué ve ella?",
    options: opts(
      "Los mismos filtros: Jotai sincroniza los átomos con la URL",
      "La tienda con los valores iniciales de los átomos: el estado vive en la memoria de la pestaña de quien lo cambió, no en la URL",
      "Una página de error: la URL contiene datos que Jotai no reconoce",
      "Los mismos filtros, pero solo si ambas usan el mismo navegador",
    ),
    correct: "b",
    explanation:
      "El núcleo de Jotai guarda los valores en un store en memoria; no escribe nada en la URL, y esa memoria se pierde al recargar y no viaja con el enlace. Si el estado debe sobrevivir a una recarga, volver con el botón Atrás o compartirse con un enlace, debe vivir en la URL (search params). Los átomos encajan con estado de interfaz que no necesitas compartir: un panel abierto, un borrador, una selección temporal.",
  },
  {
    id: "nuqs-modelo-url",
    kind: "predecir",
    concepts: ["state.url-nuqs"],
    difficulty: "trampa",
    prompt:
      "Un modelo con `URLSearchParams` de cómo nuqs escribe el estado en la URL: lo nulo o igual al valor por defecto se quita; el resto de parámetros se conserva (es una simplificación, no la librería). ¿Qué imprime?",
    code: code("js", `
const porDefecto = { page: 1, orden: "nombre" };

function aUrl(estado, actual = "") {
  const p = new URLSearchParams(actual);
  for (const [k, v] of Object.entries(estado)) {
    if (v === null || v === porDefecto[k]) p.delete(k);
    else p.set(k, String(v));
  }
  const s = p.toString();
  return s ? "?" + s : "";
}

console.log(JSON.stringify(aUrl({ page: 3 })));
console.log(JSON.stringify(aUrl({ page: 1 }, "page=3")));
console.log(JSON.stringify(aUrl({ orden: "precio", page: 2 }, "x=1")));
console.log(JSON.stringify(aUrl({ page: null }, "page=3&x=a b&c")));
`),
    options: opts(
      "\"?page=3\"\n\"?page=1\"\n\"?x=1&orden=precio&page=2\"\n\"?x=a+b&c=\"",
      "\"?page=3\"\n\"\"\n\"?orden=precio&page=2&x=1\"\n\"?page=3&x=a+b&c=\"",
      "\"?page=3\"\n\"\"\n\"?x=1&orden=precio&page=2\"\n\"?x=a b&c\"",
      "\"?page=3\"\n\"\"\n\"?x=1&orden=precio&page=2\"\n\"?x=a+b&c=\"",
    ),
    correct: "d",
    explanation:
      "`page: 1` es el valor por defecto, así que se elimina de la URL (queda `\"\"`); lo demás se conserva y `URLSearchParams` serializa los espacios como `+` y un parámetro sin valor como `c=`. Es el comportamiento que nuqs aplica con su opción `clearOnDefault` (activa por defecto desde nuqs 2); comprobado con nuqs 2.10 y su adaptador de pruebas: `setPage(1)` con `?page=2` dejó la query vacía y `setQ(\"a b&c\")` produjo `?q=a+b%26c`.",
  },
  {
    id: "nuqs-valor-invalido",
    kind: "opcion",
    concepts: ["state.url-nuqs"],
    difficulty: "trampa",
    prompt:
      "Alguien edita la URL a mano: `?page=abc&orden=zzz`. ¿Qué valores devuelven estos hooks?",
    code: code("ts", `
const [page] = useQueryState("page", parseAsInteger.withDefault(1));
const [orden] = useQueryState("orden", parseAsStringLiteral(["precio", "nombre"]));
`),
    options: opts(
      "`page` es 1 y `orden` es `null`",
      "`page` es `NaN` y `orden` es `\"zzz\"`",
      "`page` es `null` y `orden` es `null`",
      "Ambos lanzan un error de validación",
    ),
    correct: "a",
    explanation:
      "Un parser devuelve `null` cuando el texto no es válido. Con `withDefault(1)`, el hook devuelve el valor por defecto (y su tipo es `number`, nunca `null`); sin valor por defecto, el estado es `null` (tipo `\"precio\" | \"nombre\" | null`). Comprobado con nuqs 2.10: `?page=abc` dio 1 y `parseAsStringLiteral([...]).parse(\"x\")` dio `null`. Nada lanza: la URL es una entrada que cualquiera puede escribir, así que el parser también hace de validación.",
  },
  {
    id: "nuqs-sin-parser-string",
    kind: "opcion",
    concepts: ["state.url-nuqs"],
    difficulty: "trampa",
    prompt:
      "La URL es `?page=2` y el componente usa el hook sin parser. ¿Qué vale `siguiente`?",
    code: code("tsx", `
const [page] = useQueryState("page");
const siguiente = page + 1;
`),
    options: opts(
      "3",
      "NaN",
      "\"21\": sin parser el valor es un string (`string | null`) y `+` concatena",
      "`null`",
    ),
    correct: "c",
    explanation:
      "Sin parser, `useQueryState` devuelve `string | null`: la clave ausente da `null` y la presente un string (`\"2\"`). `\"2\" + 1` concatena y da `\"21\"`; con `parseAsInteger` el estado sería un número. Comprobado con nuqs 2.10: el valor leído de `?page=2` fue el string `\"2\"`. TypeScript también avisa: con `page: string | null` no puedes tratarlo como número.",
  },
  {
    id: "nuqs-limpiar-por-defecto",
    kind: "opcion",
    concepts: ["state.url-nuqs"],
    difficulty: "base",
    prompt:
      "La URL es `?page=2&x=1` y el estado es `useQueryState(\"page\", parseAsInteger.withDefault(1))`. ¿Cómo queda la query tras `setPage(1)`, con las opciones por defecto de nuqs?",
    options: opts(
      "`?page=1&x=1`",
      "`?x=1`: el valor por defecto no se escribe (por defecto `clearOnDefault` es `true`)",
      "`?page=&x=1`",
      "`?page=2&x=1`: el setter solo acepta funciones",
    ),
    correct: "b",
    explanation:
      "La documentación de nuqs indica que el valor por defecto no se escribe en la URL salvo que se pase `clearOnDefault: false`. Comprobado con nuqs 2.10: `setPage(1)` quitó `page` de la URL, `setPage(4)` dio `?page=4&x=1` (la otra clave se conserva) y con `clearOnDefault: false` el resultado fue `?page=1`. El estado del componente sigue valiendo 1. Llamar al setter con `null` también quita la clave.",
  },
  {
    id: "nuqs-historial",
    kind: "opcion",
    concepts: ["state.url-nuqs"],
    difficulty: "base",
    prompt:
      "Con los ajustes por defecto, al pasar de la página 1 a la 2 y a la 3, cada cambio reemplaza la entrada actual del historial. Quieres que el botón Atrás recorra las páginas del listado. ¿Qué cambias?",
    options: opts(
      "`shallow: false`, para que el servidor se entere",
      "`clearOnDefault: false`, para que `page` siempre esté en la URL",
      "`scroll: true`, para volver arriba de la página",
      "`history: \"push\"`, que añade una entrada nueva en cada cambio (por defecto es `\"replace\"`)",
    ),
    correct: "d",
    explanation:
      "La opción `history` vale `\"replace\"` por defecto (no ensucia el historial) y `\"push\"` añade una entrada por cambio. Se puede pasar en las opciones del parser (`withOptions`) o al llamar al setter. Comprobado con el adaptador de pruebas de nuqs 2.10: las actualizaciones informan `replace` por defecto y `push` si se pide. La documentación de nuqs desaconseja poner `history: \"push\"` como valor global para todos los parámetros.",
  },
  {
    id: "nuqs-shallow-servidor",
    kind: "opcion",
    concepts: ["state.url-nuqs"],
    difficulty: "trampa",
    prompt:
      "En Next.js (App Router), la página lee los filtros en el servidor con `const { page } = await searchParams`. Un componente de cliente llama a `setPage(2)` con las opciones por defecto de nuqs. ¿Se vuelve a renderizar esa página en el servidor?",
    options: opts(
      "No: por defecto `shallow` es `true`, la URL se actualiza solo en el cliente; hay que pasar `shallow: false` para notificar al servidor",
      "Sí: cualquier cambio de la URL provoca siempre una petición al servidor",
      "Sí, pero solo si la página usa `\"use cache\"`",
      "No, y no hay forma de que el servidor se entere: `searchParams` es solo para URLs escritas a mano",
    ),
    correct: "a",
    explanation:
      "Según la documentación de nuqs, `shallow` es `true` por defecto: la actualización solo afecta al cliente y no hace peticiones al servidor; con `shallow: false` se notifica al servidor para que vuelva a renderizar lo que depende de `searchParams` (en Next 16 es una promesa que se espera con `await` o `use`, y leerla hace la página dinámica). Esto no se ejecutó en un servidor Next real: se apoya en la documentación de nuqs y en la de Next del proyecto. Además, para que nuqs funcione en el App Router hay que envolver la app con `NuqsAdapter` (de `nuqs/adapters/next/app`) en el layout raíz.",
  },
];
