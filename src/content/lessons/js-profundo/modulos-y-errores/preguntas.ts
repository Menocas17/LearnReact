import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "modulos-estado-servidor",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "trampa",
    prompt:
      "Este archivo se usa desde un Server Component de una página dinámica en Next.js, que corre en producción en un único proceso de Node. El servidor acaba de arrancar. Ana visita /perfil y, segundos después, Luis visita /perfil desde otro navegador. ¿Qué devuelve recientes() en la petición de Luis?",
    code: code("js", `
// lib/vistos.js
const vistos = [];

export function registrarVisita(usuario) {
  vistos.push(usuario);
}

export function recientes() {
  return vistos.join(", ");
}

// app/perfil/page.js (resumido)
// registrarVisita(usuarioActual.nombre);
// return <p>Vistos: {recientes()}</p>;
`),
    options: opts(
      "\"Luis\": cada petición vuelve a ejecutar lib/vistos.js desde cero",
      "\"Ana, Luis\": el módulo se evaluó una vez en el proceso del servidor y todas las peticiones comparten el mismo array",
      "\"\": const impide que el array cambie",
      "Lanza un TypeError porque un módulo no puede modificar una const de nivel superior",
    ),
    correct: "b",
    explanation:
      "Un módulo se evalúa una sola vez por proceso y todos los imports reciben la misma instancia. En el servidor eso significa que vistos es compartido por todas las peticiones de todos los usuarios: Luis ve el nombre de Ana (una fuga de datos). const solo impide reasignar la variable, no mutar el array. El estado por usuario va en la base de datos, en cookies o en variables locales de la función que atiende la petición.",
  },
  {
    id: "modulos-live-binding",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "trampa",
    prompt: "Son dos archivos. ¿Qué ocurre al ejecutar main.js?",
    code: code("js", `
// contador.js
export let total = 0;
export function sumar() {
  total++;
}

// main.js
import { total, sumar } from "./contador.js";
sumar();
sumar();
console.log(total);
total = 10;
console.log(total);
`),
    options: opts(
      "Imprime 0 y luego 10: el import copió el valor 0 al importar",
      "Imprime 2 y luego 10",
      "Imprime 2 y luego lanza TypeError: un binding importado no se puede reasignar desde fuera",
      "Imprime 0 y luego lanza TypeError",
    ),
    correct: "c",
    explanation:
      "Los imports son live bindings: total en main.js es una vista de solo lectura de la variable de contador.js, así que refleja el valor actual (2). Reasignarla desde el módulo que importa lanza TypeError (Assignment to constant variable). Solo el módulo que la declara puede cambiarla, por ejemplo a través de sumar().",
  },
  {
    id: "modulos-import-dinamico",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "base",
    prompt: "¿Por qué React.lazy necesita una función que llama a import() en vez de un import estático?",
    code: code("jsx", `
import { lazy, Suspense } from "react";

const Grafica = lazy(() => import("./Grafica.js"));

function Panel({ abierto }) {
  return abierto ? (
    <Suspense fallback={<p>Cargando…</p>}>
      <Grafica />
    </Suspense>
  ) : null;
}
`),
    options: opts(
      "Porque import() devuelve una promesa del módulo y el bundler lo separa en otro archivo (chunk) que solo se descarga cuando se renderiza Grafica por primera vez",
      "Porque import() vuelve a evaluar el módulo en cada render, así Grafica siempre está actualizada",
      "Porque import() es la única forma de importar un export default",
      "Porque los imports estáticos no funcionan dentro de componentes con Suspense",
    ),
    correct: "a",
    explanation:
      "import() es una expresión que devuelve una promesa que se resuelve con el objeto del módulo (lazy usa su propiedad default). Al ver un import() el bundler crea un chunk aparte (code splitting) y lo carga bajo demanda. El módulo se sigue evaluando una sola vez: la segunda llamada a import() devuelve el mismo módulo ya cargado.",
  },
  {
    id: "errores-orden-finally",
    kind: "predecir",
    concepts: ["js.errores"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
function cargar() {
  try {
    console.log("inicio");
    const config = null;
    config.theme;
    console.log("nunca");
  } catch (e) {
    console.log(e.name);
    throw new Error("No se pudo cargar", { cause: e });
  } finally {
    console.log("finally");
  }
}
try {
  cargar();
} catch (e) {
  console.log(e.message + " / " + e.cause.name);
}
`),
    options: opts(
      "inicio\nTypeError\nfinally\nNo se pudo cargar / TypeError",
      "inicio\nTypeError\nNo se pudo cargar / TypeError\nfinally",
      "inicio\nnunca\nTypeError\nfinally\nNo se pudo cargar / TypeError",
      "inicio\nReferenceError\nfinally\nNo se pudo cargar / ReferenceError",
    ),
    correct: "a",
    explanation:
      "Leer una propiedad de null lanza TypeError (ReferenceError es para variables que no existen) y el resto del try se salta. El catch lo relanza envuelto con cause, pero antes de que el error salga de la función se ejecuta finally. Por eso el catch exterior imprime después de \"finally\", y sigue teniendo acceso al error original en e.cause.",
  },
  {
    id: "errores-return-sin-await",
    kind: "predecir",
    concepts: ["js.errores"],
    difficulty: "trampa",
    prompt: "Se ejecuta como módulo, así que se permite await en el nivel superior. ¿Qué imprime?",
    code: code("js", `
async function fail() {
  throw new Error("boom");
}
async function conAwait() {
  try {
    return await fail();
  } catch {
    return "capturado";
  }
}
async function sinAwait() {
  try {
    return fail();
  } catch {
    return "capturado";
  }
}
console.log(await conAwait());
sinAwait().then(
  (v) => console.log("resuelta: " + v),
  (e) => console.log("rechazada: " + e.message),
);
`),
    options: opts(
      "capturado\nresuelta: capturado",
      "capturado\nrechazada: boom",
      "rechazada: boom\nrechazada: boom",
      "capturado\nUncaught (in promise) Error",
    ),
    correct: "b",
    explanation:
      "fail() no lanza: devuelve una promesa rechazada. Con return await, la función espera dentro del try, el rechazo se convierte en una excepción ahí mismo y el catch la captura. Con return a secas, la promesa rechazada sale del try como un valor normal (dentro del bloque no se lanza nada), así que el catch no se ejecuta y el rechazo pasa a la promesa de sinAwait. Un try/catch solo ve los errores de promesas que espera con await.",
  },
  {
    id: "errores-boundary-evento",
    kind: "opcion",
    concepts: ["js.errores"],
    difficulty: "trampa",
    prompt:
      "La app está envuelta en un error boundary que muestra \"Algo salió mal\". El usuario hace click en Guardar y guardar() lanza un error. ¿Qué pasa?",
    code: code("jsx", `
function Formulario() {
  function handleClick() {
    guardar(); // lanza Error("sin conexión")
  }
  return <button onClick={handleClick}>Guardar</button>;
}

// <ErrorBoundary fallback={<p>Algo salió mal</p>}>
//   <Formulario />
// </ErrorBoundary>
`),
    options: opts(
      "El boundary muestra \"Algo salió mal\" en lugar del formulario",
      "React desmonta toda la app y deja la pantalla en blanco",
      "El boundary no se entera: solo captura errores durante el render, en efectos y en métodos de ciclo de vida. El error queda sin capturar (sale en consola) y el formulario sigue en pantalla",
      "El error se ignora en silencio y no aparece en ninguna parte",
    ),
    correct: "c",
    explanation:
      "Un handler de eventos se ejecuta fuera del render, así que los error boundaries no lo ven (tampoco ven código asíncrono como un setTimeout o el resultado de un fetch). Ahí usas try/catch y guardas el error en el estado para mostrarlo; si quieres que lo pinte el boundary, puedes relanzarlo durante el render (por ejemplo: if (error) throw error).",
  },
  {
    id: "modulos-default-vs-named",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "base",
    prompt: "Un archivo tiene `export default function restar() {}` y `export const PI = 3.14`. ¿Qué import es válido?",
    options: opts(
      "import calcular, { PI } from \"./math.js\"; (el default se importa sin llaves y con el nombre que quieras)",
      "import { restar, PI } from \"./math.js\"; (el default se importa por su nombre original)",
      "import { default, PI } from \"./math.js\"; (así se importa el default, sin alias)",
      "import PI, { restar } from \"./math.js\"; (el primero siempre es el named export principal)",
    ),
    correct: "a",
    explanation:
      "El default export no tiene nombre propio en la importación: lo eliges tú, y va sin llaves. Los named exports van entre llaves con su nombre exacto. La opción con `{ default, PI }` es un SyntaxError (default es palabra reservada: habría que escribir `{ default as restar }`), y el nombre original de la función no se exporta si solo es el default.",
  },
  {
    id: "modulos-top-level-await",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "trampa",
    prompt: "`datos.js` hace `export const config = await fetch(\"/config.json\").then((r) => r.json());` en el nivel superior. `main.js` importa `config`. ¿Qué pasa?",
    options: opts(
      "main.js no empieza a ejecutarse hasta que datos.js termine de resolver su await",
      "main.js se ejecuta de inmediato y config vale undefined hasta que llegue la respuesta",
      "Es un SyntaxError: await solo se puede usar dentro de funciones async",
      "main.js se ejecuta de inmediato y config es una Promise pendiente",
    ),
    correct: "a",
    explanation:
      "Los módulos ES admiten await en el nivel superior (top-level await). El módulo que lo usa se queda pendiente de evaluación y todos los que lo importan esperan a que termine, así que main.js ve config ya resuelto. El precio es que ese await retrasa el arranque de todo lo que depende del módulo.",
  },
  {
    id: "modulos-imports-estaticos",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "base",
    prompt: "¿Por qué los bundlers pueden eliminar código no usado (tree shaking) con módulos ES y no con CommonJS?",
    options: opts(
      "Porque import y export son declaraciones estáticas: se pueden analizar sin ejecutar nada y saber qué se usa de cada módulo",
      "Porque ESM es más rápido de ejecutar que CommonJS",
      "Porque require no está permitido en navegadores",
      "Porque los módulos ES siempre exportan un único valor",
    ),
    correct: "a",
    explanation:
      "import y export van en el nivel superior y con rutas literales, así que las dependencias y los nombres usados se conocen antes de ejecutar. require es una llamada a función normal: puede estar dentro de un if o recibir una ruta calculada, y no se puede saber estáticamente qué se usará.",
  },
  {
    id: "modulos-ciclo-resultado",
    kind: "opcion",
    concepts: ["js.modulos"],
    difficulty: "trampa",
    prompt: "`a.js` importa `b.js` y `b.js` importa `a.js`. En el nivel superior de `b.js` se lee un `const` exportado por `a.js`. Se ejecuta `a.js` primero. ¿Qué ocurre?",
    options: opts(
      "b.js se evalúa antes de que a.js termine: leer ese const en el nivel superior de b.js lanza ReferenceError (está en su zona temporal muerta)",
      "Node detecta el ciclo y lanza un error antes de ejecutar nada",
      "Los dos módulos se evalúan a la vez y el valor se resuelve cuando esté disponible",
      "b.js ve el valor correcto porque los imports de ESM se elevan completos",
    ),
    correct: "a",
    explanation:
      "Los ciclos no son un error: el motor evalúa b.js primero (porque a.js lo importa) y, como a.js todavía no ha llegado a su const, el binding existe pero no está inicializado. Usarlo en el nivel superior de b.js lanza ReferenceError; usarlo después, dentro de una función llamada más tarde, funciona. La solución habitual es mover lo compartido a un tercer módulo.",
  },
  {
    id: "errores-finally-return",
    kind: "predecir",
    concepts: ["js.errores"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
function f() {
  try {
    return "try";
  } finally {
    console.log("finally");
  }
}
function g() {
  try {
    throw new Error("x");
  } catch (e) {
    return "catch";
  } finally {
    return "finally";
  }
}
console.log(f());
console.log(g());
`),
    options: opts("finally\ntry\nfinally", "try\nfinally\ncatch", "finally\ntry\ncatch", "try\nfinally\nfinally"),
    correct: "a",
    explanation:
      "finally se ejecuta siempre, incluso después de un return: en f() se imprime \"finally\" antes de que la función devuelva \"try\". Pero un return dentro de finally gana al return del catch (y también se traga cualquier error pendiente): g() devuelve \"finally\". Por eso no se debe usar return en un finally.",
  },
  {
    id: "errores-subclase-name",
    kind: "predecir",
    concepts: ["js.errores", "js.clases"],
    difficulty: "base",
    prompt: "¿Qué imprime?",
    code: code("js", `
class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}
const e = new ValidationError("edad inválida");
console.log(e instanceof ValidationError, e instanceof Error);
console.log(String(e));
console.log(Object.prototype.toString.call(e));
`),
    options: opts(
      "true true\nValidationError: edad inválida\n[object Error]",
      "true false\nError: edad inválida\n[object Object]",
      "true true\nError: edad inválida\n[object Error]",
      "true true\nValidationError: edad inválida\n[object ValidationError]",
    ),
    correct: "a",
    explanation:
      "Una subclase de Error es instancia de las dos clases. String(e) usa name y message: como se ha cambiado name, sale \"ValidationError: edad inválida\". Object.prototype.toString.call(e) sigue siendo \"[object Error]\" porque la etiqueta interna del objeto la fija el constructor nativo Error, no name.",
  },
  {
    id: "errores-promesa-recupera",
    kind: "predecir",
    concepts: ["js.errores", "async.promesas"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
Promise.reject(new Error("x"))
  .catch((e) => "recuperado:" + e.message)
  .then((v) => {
    console.log(v);
    throw new Error("otro");
  })
  .catch((e) => console.log(e.message))
  .finally(() => console.log("fin"));
`),
    options: opts(
      "recuperado:x\notro\nfin",
      "x\nrecuperado:x\notro\nfin",
      "recuperado:x\nfin\notro",
      "recuperado:x\notro",
    ),
    correct: "a",
    explanation:
      "Un catch que devuelve un valor lo convierte en el resultado normal de la promesa: el siguiente then lo recibe. Ese then lanza otro error, que salta al siguiente catch. finally se ejecuta al final de la cadena, tanto si hubo error como si no.",
  },
  {
    id: "errores-all-vs-allsettled",
    kind: "predecir",
    concepts: ["js.errores", "async.combinadores"],
    difficulty: "trampa",
    prompt: "¿Qué imprime?",
    code: code("js", `
const a = new Promise((_, reject) => setTimeout(() => reject(new Error("A")), 20));
const b = new Promise((_, reject) => setTimeout(() => reject(new Error("B")), 10));
Promise.all([a, b]).catch((e) => console.log(e.message));
Promise.allSettled([a, b]).then((r) => console.log(r.map((x) => x.status).join(",")));
`),
    options: opts(
      "B\nrejected,rejected",
      "A\nrejected,rejected",
      "B\nA,B",
      "rejected,rejected\nB",
    ),
    correct: "a",
    explanation:
      "Promise.all rechaza en cuanto una promesa rechaza, con el error de esa: B es la primera en fallar (10 ms), así que e.message es \"B\" y el rechazo posterior de A se ignora sin avisos. Promise.allSettled no rechaza nunca: espera a todas y devuelve el estado de cada una, aquí ambas \"rejected\" (a los 20 ms).",
  },
];
