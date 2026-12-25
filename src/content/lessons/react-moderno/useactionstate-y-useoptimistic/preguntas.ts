import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "uas-cola-simulada",
    kind: "predecir",
    concepts: ["react.useactionstate"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro de la cola de `useActionState`: la documentación dice que React ejecuta las llamadas a `dispatchAction` una tras otra y que cada reductor recibe el resultado del anterior. Aquí se hacen tres llamadas seguidas, sin esperar. ¿Qué imprime?",
    code: code("js", `
function crearAccion(reductor, inicial) {
  let estado = inicial;
  let cola = Promise.resolve();
  return (payload) => {
    cola = cola.then(async () => {
      estado = await reductor(estado, payload);
      console.log(estado);
    });
  };
}

const sumar = crearAccion(async (previo, n) => previo + n, 0);
sumar(1);
sumar(10);
sumar(100);
`),
    options: opts("1\n10\n100", "100\n110\n111", "1\n11\n111", "111\n111\n111"),
    correct: "c",
    explanation:
      "Cada llamada espera a la anterior y recibe su resultado como `previo`: 0 + 1 = 1, luego 1 + 10 = 11 y luego 11 + 100 = 111. Si cada reductor viera siempre el estado inicial saldría `1, 10, 100`, y si se ejecutaran en paralelo sin cola no habría un `previo` fiable. Es la garantía que ofrece `useActionState` y que `useTransition` por sí solo no da: la referencia de `useTransition` avisa de que, con Actions lanzadas por separado, las peticiones pueden terminar en otro orden y React no sabe cuál era el pretendido.",
  },
  {
    id: "uas-argumentos-reductor",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "base",
    prompt:
      "El formulario se pasa como `action` y el usuario lo envía dos veces, esperando a que termine cada envío. ¿Qué recibe el reductor en cada llamada?",
    code: code("tsx", `
function Formulario() {
  const [estado, accion] = useActionState(
    async (estadoPrevio, datos) => {
      return { n: estadoPrevio.n + 1, texto: datos.get("t") };
    },
    { n: 0, texto: "" },
  );

  return (
    <form action={accion}>
      <input name="t" defaultValue="hola" />
      <button>Enviar</button>
    </form>
  );
}
`),
    options: opts(
      "Primera llamada: `estadoPrevio` es `{ n: 0, texto: \"\" }` y `datos` es un `FormData` con t=hola. Segunda: `estadoPrevio` es `{ n: 1, texto: \"hola\" }`.",
      "Las dos llamadas reciben `{ n: 0, texto: \"\" }` como `estadoPrevio`: el valor inicial se usa siempre.",
      "El primer argumento es el `FormData` y el segundo el estado previo, como en un `onSubmit`.",
      "La primera llamada recibe `estadoPrevio = undefined`; a partir de la segunda recibe el resultado anterior.",
    ),
    correct: "a",
    explanation:
      "`useActionState` antepone el estado previo a los argumentos de la Action: con `<form action>` el reductor recibe `(estadoPrevio, formData)`. El valor inicial solo se usa en la primera llamada; después, cada llamada recibe lo que devolvió la anterior (en la prueba con React 19.3: `{ n: 0 }` y luego `{ n: 1 }`).",
  },
  {
    id: "uas-error-lanzado",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "trampa",
    prompt:
      "El componente está dentro de un Error Boundary. Se despachan tres llamadas dentro de una transición y la segunda lanza una excepción. ¿Qué ocurre?",
    code: code("tsx", `
const [total, sumar] = useActionState(async (previo, n) => {
  console.log("reductor", n);
  await servidor();
  if (n === 2) throw new Error("fallo");
  return previo + n;
}, 0);

// en un manejador:
startTransition(() => {
  sumar(1);
  sumar(2);
  sumar(3);
});
`),
    options: opts(
      "Se ejecutan las tres; el error de la segunda se ignora y el total final es 4.",
      "Se ejecutan las tres y el Error Boundary se muestra cuando termina la última.",
      "Solo se ejecuta la primera: en cuanto se despacha un error, todo lo demás se cancela.",
      "Se ejecutan la primera y la segunda; la tercera, que estaba en cola, se salta sin ejecutarse, y React muestra el Error Boundary más cercano.",
    ),
    correct: "d",
    explanation:
      "La doc de `useActionState` lo dice así: si un reductor lanza, React cancela las Actions que seguían en cola y relanza el error desde el Hook, de modo que lo recoge el Error Boundary más cercano. En la prueba con React 19.3 se registran `reductor 1` y `reductor 2`, nunca `reductor 3`, y se pinta el fallback del Boundary. Por eso los errores esperables (validación, «sin stock») se devuelven como estado y no se lanzan.",
  },
  {
    id: "uas-error-devuelto",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "base",
    prompt:
      "Mismo caso, pero ahora el reductor no lanza: cuando `n === 2` devuelve `{ ...previo, error: \"fallo\" }` y en el resto de casos devuelve `{ total: previo.total + n, error: null }`. Se despachan 1, 2 y 3 en la misma transición. ¿Qué pasa con la tercera llamada?",
    code: code("tsx", `
const [estado, sumar] = useActionState(
  async (previo, n) => {
    await servidor();
    if (n === 2) return { ...previo, error: "fallo" };
    return { total: previo.total + n, error: null };
  },
  { total: 0, error: null },
);
`),
    options: opts(
      "No se ejecuta: devolver un estado con error cancela las llamadas pendientes igual que lanzar.",
      "Se ejecuta con `previo.total === 1` (la segunda devolvió el estado anterior con el error); el estado final es `{ total: 4, error: null }`.",
      "Se ejecuta con `previo.total === 0`: un error devuelto reinicia el estado al valor inicial.",
      "Se ejecuta con `previo.total === 3`, porque React suma los argumentos de las llamadas en cola.",
    ),
    correct: "b",
    explanation:
      "Un error devuelto es un estado más: la cola sigue y la tercera llamada recibe exactamente lo que devolvió la segunda (`{ total: 1, error: \"fallo\" }`). Como la tercera devuelve `error: null`, el aviso desaparece y el total acaba en 4. Se comprobó ejecutando React 19.3: `reductor 3` recibió `total=1`.",
  },
  {
    id: "uas-estado-inicial",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "trampa",
    prompt:
      "Se monta `<Contador inicial={0} />`. Luego el padre lo vuelve a renderizar con `inicial={100}` y el contador muestra un valor. Después se pulsa «Sumar» una vez y, a continuación, el padre lo renderiza con `inicial={200}`. ¿Qué muestra en esos dos momentos (tras el `100` y tras el `200`)?",
    code: code("tsx", `
function Contador({ inicial }) {
  const [n, sumar] = useActionState((previo) => previo + 1, inicial);
  return (
    <button onClick={() => startTransition(() => sumar())}>
      {n}
    </button>
  );
}
`),
    options: opts(
      "100 y luego 101.",
      "0 y luego 201.",
      "0 y luego 1.",
      "100 y luego 200.",
    ),
    correct: "c",
    explanation:
      "`initialState` solo es el valor de partida del primer render, como en `useState`: cambiar la prop después no cambia el estado (muestra 0), y tampoco tras la Action, cuyo resultado (0 + 1) es lo que manda (muestra 1). La doc añade que React ignora ese argumento tras la primera llamada a `dispatchAction`; la prueba con React 19.3 dio 0 con `inicial={100}` y 1 tras sumar y pasar `inicial={200}`.",
  },
  {
    id: "uas-formstatus-lugar",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "trampa",
    prompt:
      "El formulario envía con una Action que tarda un segundo. Mientras tanto, ¿qué dice el botón?",
    code: code("tsx", `
function FormularioNota() {
  const { pending } = useFormStatus();

  return (
    <form action={guardarNota}>
      <textarea name="nota" />
      <button disabled={pending}>
        {pending ? "Guardando…" : "Guardar"}
      </button>
    </form>
  );
}
`),
    options: opts(
      "Siempre «Guardar»: `useFormStatus` informa del `<form>` que es ancestro del componente, y este formulario lo renderiza el propio componente.",
      "«Guardando…» durante el segundo que dura la Action.",
      "Nada: `useFormStatus` lanza un error si no hay un `<form>` más arriba.",
      "«Guardando…», pero solo si el `<form>` tiene un atributo `id`.",
    ),
    correct: "a",
    explanation:
      "La doc de `useFormStatus` avisa de que solo devuelve información del `<form>` padre, no de uno renderizado en el mismo componente, y de que sin `<form>` ancestro `pending` es siempre `false` (no lanza). La solución es mover el botón a un componente hijo que se renderice dentro del `<form>`. En la prueba con React 19.3, el botón del componente que renderizaba el formulario siguió en «Guardar» mientras la Action estaba pendiente, y el mismo botón en un hijo mostró «Guardando…».",
  },
  {
    id: "uas-reset-formulario",
    kind: "opcion",
    concepts: ["react.useactionstate"],
    difficulty: "trampa",
    prompt:
      "El usuario escribe «ab» en el campo y envía. La Action devuelve `{ error: \"Mínimo 3 caracteres\" }` (no lanza nada). El `<input>` no tiene `defaultValue`. ¿Qué contiene el campo cuando termina la Action?",
    code: code("tsx", `
const [estado, accion] = useActionState(
  async (previo, datos) => {
    const t = String(datos.get("texto"));
    return t.length < 3 ? { error: "Mínimo 3 caracteres" } : { error: null };
  },
  { error: null },
);

return (
  <form action={accion}>
    <input name="texto" />
    <button>Enviar</button>
    <p>{estado.error}</p>
  </form>
);
`),
    options: opts(
      "«ab»: como la Action devolvió un error, React no resetea el formulario.",
      "«ab»: React solo resetea los campos controlados.",
      "«ab»: el reset solo ocurre cuando la Action devuelve `null` o `undefined`.",
      "Vacío: React resetea los campos no controlados cuando la Action termina sin lanzar, aunque devuelva un error. Para conservar el texto hay que devolverlo en el estado y usarlo como `defaultValue`.",
    ),
    correct: "d",
    explanation:
      "La referencia de `<form>` dice que, cuando una función pasada a `action` termina sin lanzar, React resetea los campos no controlados, y, en su sección de problemas frecuentes, que devolver un error de validación en lugar de lanzarlo también dispara ese reset (en inglés: «Returning a validation error instead of throwing also triggers this reset»). La receta de la doc es devolver lo enviado en el estado (`{ error, texto }`) y pintar `defaultValue={estado.texto}`. En la prueba con React 19.3 se comprobó que React llama a `form.reset()` tras una Action que devuelve un error; que el reset deje vacíos los campos sin `defaultValue` es el comportamiento del navegador (el sandbox de la plataforma no implementa `reset`).",
  },
  {
    id: "opt-reversion-simulada",
    kind: "predecir",
    concepts: ["react.useoptimistic"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro de la regla de `useOptimistic`: el valor optimista solo existe mientras dura la Action; al terminar (bien o mal) se muestra de nuevo el valor real. Aquí `real` es el estado y `capa` el valor optimista. ¿Qué imprime?",
    code: code("js", `
let real = 0;
let capa = null;
const ver = () => (capa === null ? real : capa);

async function accion(fallar) {
  capa = real + 1;
  console.log("durante:", ver());
  try {
    await Promise.resolve();
    if (fallar) throw new Error("rechazado");
    real = real + 1;
  } catch {
    console.log("error capturado");
  } finally {
    capa = null;
  }
  console.log("después:", ver());
}

await accion(false);
await accion(true);
`),
    options: opts(
      "durante: 1\ndespués: 1\ndurante: 2\nerror capturado\ndespués: 2",
      "durante: 1\ndespués: 1\ndurante: 2\nerror capturado\ndespués: 1",
      "durante: 1\ndespués: 1\ndurante: 1\nerror capturado\ndespués: 1",
      "durante: 1\ndespués: 0\ndurante: 1\nerror capturado\ndespués: 0",
    ),
    correct: "b",
    explanation:
      "En la primera acción el valor real pasa de 0 a 1, así que antes y después se ve 1. En la segunda, la capa muestra 2 mientras la acción está pendiente; al fallar, `real` no cambia y la capa se retira, así que se vuelve a ver 1. Es lo que dice la doc de `useOptimistic`: el estado optimista solo se renderiza mientras hay una Action en curso, y si falla, el valor real es el que no cambió.",
  },
  {
    id: "opt-fuera-de-accion",
    kind: "opcion",
    concepts: ["react.useoptimistic"],
    difficulty: "trampa",
    prompt: "Se pulsa el botón. ¿Qué ocurre?",
    code: code("tsx", `
function Boton() {
  const [valor, setValor] = useOptimistic(0);

  return <button onClick={() => setValor(5)}>{valor}</button>;
}
`),
    options: opts(
      "Muestra 5 hasta que algo haga renderizar de nuevo el componente.",
      "Lanza un error y el componente se desmonta.",
      "React avisa en consola de una actualización optimista fuera de una transición o Action, y el 5 solo se ve un instante: el botón vuelve a mostrar 0.",
      "Muestra 5 para siempre: `useOptimistic(0)` crea un estado que se conserva.",
    ),
    correct: "c",
    explanation:
      "La función de actualización de `useOptimistic` debe llamarse dentro de una Action (`startTransition` o una prop de Action como `<form action>`). Si se llama fuera, la doc dice que React muestra un aviso y que el estado optimista se renderiza brevemente antes de volver al valor base. En la prueba con React 19.3 salió el aviso «An optimistic state update occurred outside a transition or action» y el botón acabó mostrando 0.",
  },
  {
    id: "opt-error-revierte",
    kind: "opcion",
    concepts: ["react.useoptimistic"],
    difficulty: "base",
    prompt:
      "El servidor rechaza el «Me gusta». El código captura el error para avisar al usuario, pero nunca llama a `setLikes`. ¿Qué muestra el botón cuando termina la Action?",
    code: code("tsx", `
const [likes, setLikes] = useState(0);
const [mostrados, anadir] = useOptimistic(likes, (actual, d) => actual + d);

function pulsar() {
  startTransition(async () => {
    anadir(1);
    try {
      const total = await enviarLike(); // rechaza
      startTransition(() => setLikes(total));
    } catch {
      setError("No se pudo guardar");
    }
  });
}

return <button onClick={pulsar}>{mostrados}</button>;
`),
    options: opts(
      "0: al terminar la Action React retira la capa optimista y vuelve a mostrar `likes`, que no cambió. Solo hace falta capturar el error para avisar.",
      "1, hasta que el `catch` llame a `anadir(-1)` para deshacer el cambio a mano.",
      "1, hasta que el componente padre vuelva a renderizar.",
      "0, pero solo si el `catch` vuelve a llamar a `startTransition`.",
    ),
    correct: "a",
    explanation:
      "La doc de `useOptimistic` lo resume: si la Action lanza o termina sin cambiar el valor, React renderiza con lo que valga `value`, que el padre solo actualiza cuando hay éxito; no hay que deshacer nada a mano. En la prueba con React 19.3 el botón pasó de 0 a 1 mientras estaba pendiente y volvió a 0 al capturarse el error. Capturar el error sirve para informar al usuario (sin `catch`, el error subiría al Error Boundary).",
  },
  {
    id: "opt-reductor-base-cambia",
    kind: "opcion",
    concepts: ["react.useoptimistic"],
    difficulty: "trampa",
    prompt:
      "La lista base es `[\"a\"]` y se añade `\"b\"` de forma optimista. Mientras la Action sigue pendiente, otra parte de la app añade `\"z\"` al estado real (la Action nunca modifica `items`). ¿Qué lista se ve durante la Action y cuál cuando termina?",
    code: code("tsx", `
const [items, setItems] = useState(["a"]);
const [vistos, anadir] = useOptimistic(
  items,
  (actual, nuevo) => [...actual, nuevo + "*"],
);

startTransition(async () => {
  anadir("b");
  await esperarServidor();
});
// mientras tanto, en otro sitio: setItems((x) => [...x, "z"]);
`),
    options: opts(
      "Durante: a,b*. Al terminar: a,z.",
      "Durante: a,z,b*. Al terminar: a,z.",
      "Durante: a,b*. Al terminar: a,z,b*.",
      "Durante: a,z,b*. Al terminar: a,z,b*.",
    ),
    correct: "b",
    explanation:
      "Con reductor, si el valor base cambia mientras la Action está pendiente, React vuelve a ejecutar el reductor con el valor nuevo (la doc, en paráfrasis: si `items` cambia mientras la Action está pendiente, React vuelve a ejecutar tu reductor con el valor nuevo), así que la capa se apoya en `a,z`. Al terminar la Action desaparece la capa y se ve el valor real, `a,z`: `b*` nunca llegó al estado. Comprobado con React 19.3 (`a,b*` → `a,z,b*` → `a,z`). Esta es la ventaja del reductor frente a un updater que solo vería el estado del inicio de la transición.",
  },
];
