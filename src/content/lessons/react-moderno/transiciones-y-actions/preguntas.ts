import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "trans-pestana-conserva-lo-visible",
    kind: "opcion",
    concepts: ["react.transiciones"],
    difficulty: "base",
    prompt:
      "El panel «tareas» ya está a la vista. El usuario pulsa «informes», cuyo `Panel` lee con `use` una promesa que sigue pendiente (React 19). Este es el manejador. ¿Qué ve el usuario mientras la promesa está pendiente?",
    code: code("tsx", `
function Pestañas({ cargar }) {
  const [tab, setTab] = useState("tareas");
  const [pendiente, startTransition] = useTransition();

  function ir(nombre) {
    startTransition(() => setTab(nombre));
  }

  return (
    <>
      <button onClick={() => ir("informes")}>Informes</button>
      <p>{pendiente ? "Cambiando..." : ""}</p>
      <Suspense fallback={<p>Cargando panel...</p>}>
        <Panel nombre={tab} cargar={cargar} />
      </Suspense>
    </>
  );
}
`),
    options: opts(
      "«Cargando panel...»: cualquier panel que suspende muestra el fallback de su límite",
      "Una pantalla en blanco: el panel viejo ya se desmontó y el nuevo aún no existe",
      "El panel de «informes» a medio cargar, con los datos que lleguen",
      "El panel de «tareas», sin ocultar, con «Cambiando...» encima: la transición espera a la promesa en segundo plano para no volver a esconder lo que ya se mostró",
    ),
    correct: "d",
    explanation:
      "Una transición le dice a React que la actualización puede esperar: si el nuevo render suspende, mantiene en pantalla lo que ya estaba revelado en lugar de volver al fallback, y `pendiente` vale `true` hasta que el nuevo contenido está listo. Comprobado con React 19.3: sin `startTransition` aparece «Cargando panel...» (y el panel viejo queda oculto); con él se sigue viendo el panel anterior con «Cambiando...». Matiz de la documentación: solo se espera lo suficiente para no esconder contenido ya revelado; un `Suspense` NUEVO dentro del panel sí mostraría su fallback.",
  },
  {
    id: "trans-diferido-secuencia-de-renders",
    kind: "opcion",
    concepts: ["react.transiciones"],
    difficulty: "trampa",
    prompt:
      "Montas `Buscador` con `q = \"a\"` (el render inicial imprime `a/a`). El usuario escribe una `b` y `setQ(\"ab\")` se ejecuta en un manejador normal (React 19, sin `StrictMode`, nada suspende). ¿Qué imprime ese cambio, en orden?",
    code: code("tsx", `
function Buscador() {
  const [q, setQ] = useState("a");
  const dq = useDeferredValue(q);
  console.log(q + "/" + dq);
  return <input value={q} onChange={(e) => setQ(e.target.value)} />;
}
`),
    options: opts(
      "ab/ab, una sola vez: `useDeferredValue` solo difiere si hay trabajo lento de por medio",
      "ab/a y después ab/ab: primero un render con el valor nuevo y el diferido viejo, y luego otro en segundo plano con ambos nuevos",
      "a/ab y después ab/ab: el diferido se adelanta al valor real",
      "ab/a, y nada más hasta que el usuario deje de escribir",
    ),
    correct: "b",
    explanation:
      "La referencia de `useDeferredValue` lo describe en dos pasos: React renderiza primero con el valor nuevo pero el diferido viejo (`ab/a`, la parte urgente) y, a continuación, intenta otro render en segundo plano con los dos valores nuevos (`ab/ab`). Si el segundo render se completa, es el que se muestra. Comprobado ejecutando React 19.3: tras el `a/a` inicial se imprimen `ab/a` y `ab/ab`. Que no haya trabajo lento solo hace que el segundo paso llegue enseguida, no que desaparezca.",
  },
  {
    id: "trans-diferido-con-suspense",
    kind: "opcion",
    concepts: ["react.transiciones", "react.suspense"],
    difficulty: "trampa",
    prompt:
      "`Resultados` lee con `use` una promesa por búsqueda. `buscar` cachea: devuelve la misma promesa para la misma búsqueda. «a» ya está cargada y a la vista. El usuario escribe «ab», cuya promesa sigue pendiente. ¿Qué ve el usuario en la lista?",
    code: code("tsx", `
function Buscador({ buscar }) {
  const [q, setQ] = useState("a");
  const dq = useDeferredValue(q);
  return (
    <>
      <input value={q} onChange={(e) => setQ(e.target.value)} />
      <Suspense fallback={<i>Cargando...</i>}>
        <Resultados promesa={buscar(dq)} />
      </Suspense>
      {q !== dq && <small>viejo</small>}
    </>
  );
}
`),
    options: opts(
      "«Cargando...»: el `Suspense` siempre muestra su fallback cuando algo suspende",
      "Una lista vacía hasta que llegue la respuesta",
      "Los resultados de «a», con «viejo» al lado y sin fallback, hasta que lleguen los de «ab»",
      "Un error: `useDeferredValue` no se puede combinar con `Suspense`",
    ),
    correct: "c",
    explanation:
      "El render con `dq = \"ab\"` suspende, pero ocurre en segundo plano; mientras tanto el render urgente (con `dq = \"a\"`) es el que se ve. La referencia de `useDeferredValue` dice que está integrado con `Suspense`: el usuario ve el valor diferido anterior hasta que los datos llegan. Comprobado con React 19.3: el texto muestra los resultados de «a» y «viejo», sin fallback; al resolverse «ab» la lista se actualiza y «viejo» desaparece. Ojo: `useDeferredValue` no evita la petición de red, solo cambia lo que se muestra mientras llega.",
  },
  {
    id: "trans-simulacion-ambito-async",
    kind: "predecir",
    concepts: ["react.actions", "react.transiciones"],
    difficulty: "trampa",
    prompt:
      "Simulación en JS puro (no es React) de cómo `startTransition` marca actualizaciones: las que ocurren mientras su función se ejecuta de forma síncrona. Una Action async tiene una parte antes del `await` y otra después. ¿Qué imprime?",
    code: code("js", `
let enTransicion = false;
const registro = [];

function setEstado(valor) {
  registro.push(valor + ": " + (enTransicion ? "transición" : "urgente"));
}

function startTransition(accion) {
  enTransicion = true;
  try {
    accion();
  } finally {
    enTransicion = false;
  }
}

const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

startTransition(async () => {
  setEstado("antes del await");
  await esperar(1);
  setEstado("después del await");
});
setEstado("fuera");

await esperar(10);
console.log(registro.join("\\n"));
`),
    options: opts(
      "antes del await: transición\ndespués del await: transición\nfuera: urgente",
      "antes del await: transición\nfuera: urgente\ndespués del await: transición",
      "antes del await: transición\nfuera: urgente\ndespués del await: urgente",
      "fuera: urgente\nantes del await: transición\ndespués del await: transición",
    ),
    correct: "c",
    explanation:
      "La función se ejecuta de inmediato y, hasta su primer `await`, `enTransicion` está activo: «antes del await» es una transición. Al llegar al `await` la función devuelve una promesa, `startTransition` termina y apaga el marcador; «fuera» ocurre entonces y es urgente. Cuando la promesa continúa, el marcador ya no existe: «después del await» es urgente. Es el límite que describe la documentación de `useTransition` (el ámbito se pierde tras un `await`, por lo que hay que volver a envolver esas actualizaciones en `startTransition`); la pregunta sobre un Action real lo comprueba con React 19.3.",
  },
  {
    id: "trans-simulacion-pendiente-de-varias-acciones",
    kind: "predecir",
    concepts: ["react.actions"],
    difficulty: "base",
    prompt:
      "Simulación en JS puro del indicador de pendiente de una Action: vale `true` mientras haya alguna Action sin terminar. Se lanzan dos, una de 10 ms y otra de 30 ms. ¿Qué imprime?",
    code: code("js", `
let activas = 0;
const pendiente = () => activas > 0;

async function accion(ms) {
  activas++;
  try {
    await new Promise((ok) => setTimeout(ok, ms));
  } finally {
    activas--;
  }
}

const a = accion(10);
const b = accion(30);

await a;
console.log("tras A:", pendiente());
await b;
console.log("tras B:", pendiente());
`),
    options: opts(
      "tras A: true\ntras B: false",
      "tras A: false\ntras B: false",
      "tras A: true\ntras B: true",
      "tras A: false\ntras B: true",
    ),
    correct: "a",
    explanation:
      "Cuando termina la primera Action la segunda sigue activa, así que sigue habiendo algo pendiente; solo tras la segunda no queda ninguna. Es el comportamiento que documenta React para `useTransition`: `isPending` pasa a `true` en la primera llamada y se mantiene hasta que todas las Actions terminan. Lo comprobamos con React 19.3: dos Actions de 10 y 30 ms mantienen `isPending` en `true` pasada la primera y vuelve a `false` al acabar la segunda. Esto es un modelo, y es lo que construyes en uno de los ejercicios.",
  },
  {
    id: "trans-set-tras-await-es-urgente",
    kind: "opcion",
    concepts: ["react.actions", "react.suspense"],
    difficulty: "trampa",
    prompt:
      "`Lista` lee con `use` una promesa por versión, y la de la versión 1 sigue pendiente cuando termina el guardado. La versión 0 ya está a la vista. Pulsas «Guardar» (React 19.3). Cuando `guardarEnServidor()` termina y se ejecuta el `setVersion`, ¿qué ves?",
    code: code("tsx", `
function Guardar() {
  const [version, setVersion] = useState(0);
  const [pendiente, startTransition] = useTransition();

  function guardar() {
    startTransition(async () => {
      await guardarEnServidor();
      setVersion((v) => v + 1);
    });
  }

  return (
    <>
      <button onClick={guardar}>Guardar</button>
      <Suspense fallback={<p>Cargando lista...</p>}>
        <Lista version={version} />
      </Suspense>
    </>
  );
}
`),
    options: opts(
      "La lista vieja, sin fallback: toda la función es una Action y sus actualizaciones son transiciones",
      "«Cargando lista...»: la actualización posterior al `await` ya no se marca como transición, así que el `Suspense` muestra su fallback",
      "Un error de React, porque no se pueden usar `await` dentro de `startTransition`",
      "Nada cambia hasta pulsar de nuevo: el `setVersion` posterior al `await` se descarta",
    ),
    correct: "b",
    explanation:
      "La documentación de `useTransition` lo avisa: las actualizaciones posteriores a un `await` no se marcan como transiciones y hay que volver a envolverlas en `startTransition` (es una limitación conocida del lenguaje, a la espera de `AsyncContext`). Comprobado con React 19.3: sin envolver, tras el `await` aparece «Cargando lista...»; con `startTransition(() => setVersion((v) => v + 1))` dentro de la Action se sigue viendo la lista vieja hasta que la nueva está lista. El `await` en sí está permitido: es lo que convierte la función en una Action asíncrona.",
  },
  {
    id: "trans-set-en-settimeout",
    kind: "opcion",
    concepts: ["react.transiciones"],
    difficulty: "trampa",
    prompt:
      "Mismo `Pestañas` de antes, pero con este manejador. El panel «informes» suspende (promesa pendiente) y «tareas» ya está a la vista. ¿Qué ve el usuario un instante después de pulsar el botón?",
    code: code("tsx", `
function ir(nombre) {
  startTransition(() => {
    setTimeout(() => setTab(nombre), 0);
  });
}
`),
    options: opts(
      "El panel «tareas» con el indicador de pendiente",
      "Nada: React cancela las actualizaciones programadas desde un `setTimeout` dentro de una transición",
      "Un aviso y un error de React por usar `setTimeout` dentro de `startTransition`",
      "«Cargando panel...»: la actualización del `setTimeout` ocurre fuera de la ejecución síncrona de la función y no es una transición",
    ),
    correct: "d",
    explanation:
      "`startTransition` ejecuta la función de inmediato y marca como transición solo las actualizaciones que ocurren mientras se ejecuta; la documentación dice que las de un `setTimeout` no lo son. Comprobado con React 19.3: la actualización diferida al temporizador es urgente y el `Suspense` muestra «Cargando panel...». La documentación no da un remedio para este caso; la salida natural es llamar a `startTransition` dentro del callback del temporizador (o evitar el temporizador).",
  },
  {
    id: "trans-error-en-accion-async",
    kind: "opcion",
    concepts: ["react.actions"],
    difficulty: "base",
    prompt:
      "El componente está dentro de un error boundary que muestra «Error: <mensaje>». La Action termina rechazada. ¿Qué ocurre (React 19)?",
    code: code("tsx", `
function Guardar() {
  const [pendiente, startTransition] = useTransition();
  function guardar() {
    startTransition(async () => {
      await guardarEnServidor();
      throw new Error("sin conexión");
    });
  }
  return <button onClick={guardar}>{pendiente ? "Guardando..." : "Guardar"}</button>;
}
`),
    options: opts(
      "El error boundary muestra su fallback: React trata el error de una Action como un error de render",
      "Nada visible: React se traga los errores de las Actions y solo los escribe en la consola",
      "El botón se queda en «Guardando...» para siempre",
      "Solo se produce un rechazo sin capturar en la consola; el error boundary no se entera porque el error no ocurrió durante el render",
    ),
    correct: "a",
    explanation:
      "La documentación dice que, si la función pasada a `startTransition` lanza o devuelve una promesa rechazada, el error se muestra con un error boundary que envuelva al componente que llama a `useTransition`. Comprobado con React 19.3: el fallback del error boundary aparece con el mensaje del error. Por eso las Actions no necesitan un `try/catch` solo para avisar al usuario de que algo falló: lo hace el boundary (aunque puedes capturar el error si quieres otro tratamiento).",
  },
  {
    id: "actions-form-onsubmit-y-action",
    kind: "opcion",
    concepts: ["react.actions"],
    difficulty: "trampa",
    prompt:
      "Un formulario tiene a la vez `onSubmit` y `action` con funciones. El manejador `onSubmit` llama a `e.preventDefault()`. El usuario envía el formulario. ¿Qué se ejecuta (React 19)?",
    code: code("tsx", `
<form
  onSubmit={(e) => {
    console.log("onSubmit");
    e.preventDefault();
  }}
  action={() => console.log("action")}
>
  <button>Enviar</button>
</form>
`),
    options: opts(
      "Solo `action`: cuando hay `action`, React ignora `onSubmit`",
      "Las dos, primero `action` y luego `onSubmit`",
      "Ninguna: pasar una función a `action` desactiva el envío del formulario",
      "Solo `onSubmit`: `action` se ejecuta después de `onSubmit` a menos que este llame a `preventDefault()`",
    ),
    correct: "d",
    explanation:
      "La referencia de `<form>` dice que, si pasas una función a `action`, React la ejecuta después de `onSubmit` salvo que `onSubmit` llame a `e.preventDefault()`. Comprobado con React 19.3: sin `preventDefault` se imprimen `onSubmit` y `action` (en ese orden); con él, solo `onSubmit`. (Para la prueba hemos sustituido `FormData` y `form.reset()`, que el DOM simulado no trae; el orden es el de React.)",
  },
  {
    id: "actions-form-reinicia-campos",
    kind: "opcion",
    concepts: ["react.actions"],
    difficulty: "base",
    prompt:
      "El usuario escribe «texto» en un `<input name=\"titulo\" defaultValue=\"\" />` (no controlado) dentro de un formulario con `action` async que termina sin errores. ¿Qué contiene el campo cuando la Action termina (React 19)?",
    code: code("tsx", `
<form action={async (formData) => { await guardar(formData.get("titulo")); }}>
  <input name="titulo" defaultValue="" />
  <button>Guardar</button>
</form>
`),
    options: opts(
      "«texto»: React nunca modifica un campo no controlado",
      "«texto» hasta que el usuario pulse otra tecla; después se vacía",
      "Vacío: tras una Action que termina sin lanzar, React reinicia los campos no controlados del formulario",
      "Vacío, pero solo si la Action devuelve `true`",
    ),
    correct: "c",
    explanation:
      "La documentación de `<form>` lo dice: cuando la función de `action` termina sin lanzar, React reinicia los campos no controlados (y ofrece `defaultValue` con estado y `requestFormReset` si quieres otro comportamiento). Comprobado con React 19.3 sustituyendo `FormData` y `form.reset()` del DOM simulado: React invoca `form.reset()` una vez al terminar la Action y el campo vuelve a su `defaultValue`; si la Action lanza no se invoca (y lo gestiona el error boundary). El valor de retorno de la Action no influye.",
  },
  {
    id: "actions-usformstatus-en-hijo",
    kind: "opcion",
    concepts: ["react.actions"],
    difficulty: "trampa",
    prompt:
      "La Action del formulario tarda unos segundos. ¿En qué versión muestra el botón «Enviando...» mientras tanto?",
    code: code("tsx", `
// Versión 1
function FormA() {
  const { pending } = useFormStatus();
  return (
    <form action={enviar}>
      <button>{pending ? "Enviando..." : "Enviar"}</button>
    </form>
  );
}

// Versión 2
function Boton() {
  const { pending } = useFormStatus();
  return <button>{pending ? "Enviando..." : "Enviar"}</button>;
}
function FormB() {
  return (
    <form action={enviar}>
      <Boton />
    </form>
  );
}
`),
    options: opts(
      "Solo en la versión 2: `useFormStatus` informa del `<form>` padre del componente que lo llama, no del que ese mismo componente renderiza",
      "En las dos: el estado de la Action es el mismo",
      "Solo en la versión 1: llamar al Hook en el componente que renderiza el formulario es la forma recomendada",
      "En ninguna: `useFormStatus` solo funciona dentro de Server Components",
    ),
    correct: "a",
    explanation:
      "`useFormStatus` lee el estado del formulario que es ancestro del componente que lo llama, como si el formulario fuera un proveedor de contexto. En `FormA` el formulario es un hijo, no un padre, así que `pending` nunca llega a ser `true`. Comprobado con React 19.3: en la versión 2 el botón pasa a «Enviando...» durante la Action y vuelve a «Enviar» al terminar; en la versión 1 `pending` es `false` siempre. (La prueba usó un `FormData` simulado.)",
  },
];
