import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rtl-div-onclick-no-es-boton",
    kind: "opcion",
    concepts: ["test.rtl"],
    difficulty: "base",
    prompt:
      "Un refactor cambia `<button onClick={invitar}>Invitar</button>` por `<div onClick={invitar}>Invitar</div>`. Hay dos pruebas: A usa `screen.getByRole(\"button\", { name: \"Invitar\" })` y B usa `screen.getByTestId(\"invitar\")` (el `div` conserva su `data-testid`). Con el refactor aplicado, ¿qué pasa?",
    options: opts(
      "A pasa y B pasa: el texto «Invitar» sigue en pantalla",
      "A falla y B pasa: el `div` ya no expone el rol `button` y esa pérdida es justo lo que A debe detectar (el teclado y los lectores de pantalla ya no lo tratan como botón)",
      "A pasa y B falla: `getByRole` también encuentra `div` con `onClick`",
      "Las dos fallan: `getByTestId` solo funciona con `<button>`",
    ),
    correct: "b",
    explanation:
      "Las consultas por rol miran lo que el elemento es para el usuario y la tecnología de asistencia: un `<button>` tiene rol `button`; un `<div onClick>` no tiene ningún rol, así que A lanza «Unable to find an accessible element with the role \"button\"». `getByTestId` busca el atributo `data-testid` y no sabe nada de roles, por eso B sigue en verde aunque el control ya no sea accesible: un falso positivo. La guía oficial pone `getByRole` como primera opción y `getByTestId` como último recurso por esta razón.",
  },
  {
    id: "rtl-gettext-coincidencia-exacta",
    kind: "opcion",
    concepts: ["test.rtl"],
    difficulty: "trampa",
    prompt:
      "Se renderiza `<p>Hola mundo</p>`. ¿Qué hacen `screen.queryByText(\"Hola\")` y `screen.getByText(/hola/i)`?",
    options: opts(
      "La primera devuelve el párrafo y la segunda también: `queryByText` busca subcadenas",
      "La primera lanza un error porque no encuentra nada, y la segunda devuelve el párrafo",
      "La primera devuelve `null` (por defecto el texto debe coincidir completo) y la segunda devuelve el párrafo (la expresión regular sí admite coincidencia parcial)",
      "Las dos devuelven `null`: `getByText` no admite expresiones regulares",
    ),
    correct: "c",
    explanation:
      "Con un string, `*ByText` exige que el texto del elemento coincida exactamente (con los espacios normalizados); con una RegExp, basta con que encaje. `queryBy*` no lanza cuando no hay nada: devuelve `null`. `getBy*` sí lanzaría, pero aquí la segunda consulta sí encuentra el párrafo. (Comprobado ejecutando React 19 y Testing Library con Vitest + jsdom.)",
  },
  {
    id: "rtl-contrato-consultas",
    kind: "predecir",
    concepts: ["test.rtl"],
    difficulty: "base",
    prompt:
      "Este modelo reproduce el contrato de `queryBy*` de Testing Library sobre una lista de textos: ninguna coincidencia devuelve `null` y varias lanzan. ¿Qué imprime?",
    code: code("js", `
function queryByText(textos, buscado) {
  const encontrados = textos.filter((t) => t === buscado);
  if (encontrados.length > 1) throw new Error("Found multiple elements");
  return encontrados[0] ?? null;
}

const pantalla = ["Hola mundo", "Adiós", "Adiós"];

function intentar(buscado) {
  try {
    return String(queryByText(pantalla, buscado));
  } catch (error) {
    return error.message;
  }
}

console.log(intentar("Hola"));
console.log(intentar("Hola mundo"));
console.log(intentar("Adiós"));
`),
    options: opts(
      "null\nHola mundo\nFound multiple elements",
      "Hola mundo\nHola mundo\nAdiós",
      "null\nHola mundo\nnull",
      "null\nnull\nFound multiple elements",
    ),
    correct: "a",
    explanation:
      "«Hola» no coincide con «Hola mundo» (igualdad exacta), así que no hay coincidencias y `queryBy` devuelve `null`. «Hola mundo» aparece una vez: se devuelve. «Adiós» aparece dos veces: `queryBy` también lanza cuando hay más de una coincidencia; solo la ausencia devuelve `null`. Es un modelo en JS puro del contrato; en la librería real el mensaje de error es más largo.",
  },
  {
    id: "rtl-type-vs-fireevent",
    kind: "opcion",
    concepts: ["test.rtl"],
    difficulty: "trampa",
    prompt:
      "Un `<input aria-label=\"n\" onChange={…}>` cuenta cuántas veces se llama a `onChange`. Sobre cada input nuevo se hace (1) `await userEvent.setup().type(input, \"ab\")` y (2) `fireEvent.change(input, { target: { value: \"xyz\" } })`. ¿Cuántas llamadas a `onChange` provoca cada una?",
    options: opts(
      "(1) una y (2) una: las dos solo emiten el valor final",
      "(1) tres y (2) tres: cada una emite un evento por carácter",
      "(1) una y (2) tres",
      "(1) dos (una por tecla) y (2) una (un único evento `change` con el valor final)",
    ),
    correct: "d",
    explanation:
      "`userEvent.type` simula pulsaciones: por cada carácter dispara la secuencia de eventos de teclado y de entrada, así que `onChange` se llama dos veces para «ab». `fireEvent.change` es un envoltorio fino de `dispatchEvent`: lanza un único evento con el valor ya asignado. Lo comprobé ejecutándolo (keydown y change por cada tecla con `user-event`; un solo change con `fireEvent`). Por eso `user-event` se acerca más a lo que hace una persona.",
  },
  {
    id: "rtl-pointer-events-none",
    kind: "opcion",
    concepts: ["test.rtl"],
    difficulty: "trampa",
    prompt:
      "Un botón tiene `style={{ pointerEvents: \"none\" }}` (por un bug de CSS nadie puede pulsarlo). Una prueba hace `fireEvent.click(botón)` y comprueba que se llamó a `onClick`; otra hace `await userEvent.setup().click(botón)`. ¿Qué ocurre?",
    options: opts(
      "La primera pasa (y oculta el bug); la segunda rechaza con un error que dice que el elemento tiene `pointer-events: none`",
      "Las dos fallan igual: ninguna puede pulsar un elemento con `pointer-events: none`",
      "Las dos pasan: `user-event` ignora `pointer-events`",
      "La primera falla y la segunda pasa: `fireEvent` respeta el CSS",
    ),
    correct: "a",
    explanation:
      "`fireEvent.click` solo despacha el evento sobre el nodo, sin comprobar si una persona podría llegar a pulsarlo, y React llama a `onClick`: la prueba queda en verde con un botón inutilizable. `user-event` comprueba antes si el elemento es interactuable y, con `pointer-events: none`, rechaza con un error que lo menciona (comprobado con la versión instalada). Es el ejemplo típico de un test que «pasa» sin dar confianza.",
  },
  {
    id: "rtl-cleanup-sin-globals",
    kind: "opcion",
    concepts: ["test.rtl"],
    difficulty: "trampa",
    prompt:
      "Con Vitest y la opción `globals: false` (valor por defecto), un archivo con dos pruebas: la primera hace `render(<p>uno</p>)` y la segunda mira `document.body.textContent` sin renderizar nada. ¿Qué ve la segunda y por qué?",
    options: opts(
      "Una cadena vacía: Vitest limpia el DOM él solo entre pruebas",
      "Una cadena vacía: `render` siempre se desmonta al terminar la función de prueba",
      "«uno»: la limpieza automática de Testing Library solo se registra si el entorno ofrece un `afterEach` global; sin `globals` hay que llamar a `cleanup` tú",
      "«uno»: Testing Library nunca limpia, ni con globals",
    ),
    correct: "c",
    explanation:
      "La documentación de Testing Library explica que `cleanup` se ejecuta solo si el framework inyecta un `afterEach` global, y recomienda en Vitest activar `globals` o llamar a `cleanup` desde un `afterEach` propio. Lo comprobé: con `globals: false` la segunda prueba ve «uno»; con `globals: true` el DOM empieza vacío. Un DOM heredado entre pruebas es una fuente clásica de tests que pasan o fallan según el orden.",
  },
  {
    id: "async-findby-vs-getby",
    kind: "opcion",
    concepts: ["test.async"],
    difficulty: "base",
    prompt:
      "Un componente pide la lista de usuarios al montarse y la pinta a los ~50 ms. Una prueba hace `render(<Users />)` y de inmediato `expect(screen.getByRole(\"listitem\")).toHaveTextContent(\"Ana\")`. ¿Qué pasa y cuál es el arreglo correcto?",
    options: opts(
      "Pasa a veces; basta con añadir `await` delante de `getByRole`",
      "Falla porque `getBy*` mira una sola vez y todavía no hay datos; hay que esperar con `expect(await screen.findByRole(\"listitem\")).toHaveTextContent(\"Ana\")`",
      "Pasa siempre: `render` espera a que acaben los efectos",
      "Falla; el arreglo es `jest.setTimeout(100)` antes de la consulta",
    ),
    correct: "b",
    explanation:
      "`getBy*` es síncrono: consulta el DOM una vez y lanza si no encuentra nada. `render` hace `act` sobre el montaje, pero no espera a una petición que sigue en curso. `findBy*` es `getBy*` envuelto en `waitFor`: reintenta (por defecto hasta 1000 ms, cada 50 ms o cuando el DOM cambia) y se cumple cuando aparece. Poner `await` a algo que no devuelve una promesa no espera nada.",
  },
  {
    id: "async-waitfor-solo-reintenta-si-lanza",
    kind: "predecir",
    concepts: ["test.async"],
    difficulty: "trampa",
    prompt:
      "Este `waitFor` de juguete usa tiempo falso (no duerme) pero reproduce su regla central: ¿cuándo reintenta? ¿Qué imprime?",
    code: code("js", `
async function waitFor(cb, { timeout = 200, interval = 50 } = {}) {
  let transcurrido = 0;
  while (true) {
    try {
      return await cb();
    } catch (error) {
      if (transcurrido >= timeout) throw error;
      transcurrido += interval;
    }
  }
}

let n = 0;
const a = await waitFor(() => {
  n++;
  if (n < 3) throw new Error("aún no");
  return "listo";
});
console.log(a, n);

let m = 0;
const b = await waitFor(() => {
  m++;
  return m > 5;
});
console.log(b, m);

try {
  await waitFor(() => {
    throw new Error("nunca");
  });
} catch (error) {
  console.log(error.message);
}
`),
    options: opts(
      "listo 3\ntrue 6\nnunca",
      "listo 3\ntrue 1\nnunca",
      "listo 3\nfalse 6\ntimeout",
      "listo 3\nfalse 1\nnunca",
    ),
    correct: "d",
    explanation:
      "Solo un `throw` (o un rechazo) provoca un reintento. El primer callback lanza dos veces y a la tercera devuelve «listo». El segundo no lanza nunca: devuelve `false` en el primer intento y `waitFor` se cumple con ese `false` (m queda en 1); un `waitFor(() => false)` no espera nada. Para esperar a una condición hay que convertirla en una aserción: `waitFor(() => expect(valor).toBe(true))`. El tercero agota el tiempo y relanza el último error. (En Testing Library real también se comprobó que `waitFor(() => false)` se cumple de inmediato.)",
  },
  {
    id: "async-falso-positivo-ausencia",
    kind: "opcion",
    concepts: ["test.async"],
    difficulty: "trampa",
    prompt:
      "Al pulsar «Guardar» el mensaje «Guardado» aparece a los 30 ms. Una prueba hace `await user.click(botón)` y a continuación `expect(screen.queryByText(\"Guardado\")).not.toBeInTheDocument()` para probar que «no se muestra antes de tiempo». Si el componente se rompe y el mensaje no aparece nunca, ¿qué ocurre?",
    options: opts(
      "La prueba pasa igualmente: comprueba la ausencia justo tras el clic, cuando aún no ha aparecido, así que no detectaría el fallo; hay que esperar a la aparición con `findBy`/`waitFor` para probar algo",
      "La prueba falla, porque `queryByText` espera hasta 1000 ms",
      "La prueba falla, porque `not.toBeInTheDocument` reintenta",
      "La prueba pasa y es la forma correcta de probar que el mensaje no aparece nunca",
    ),
    correct: "a",
    explanation:
      "`queryBy*` y `expect` son síncronos y no reintentan: la comprobación ocurre una sola vez, 0 ms después del clic. Pasa tanto si el mensaje aparecerá 30 ms más tarde como si no aparece nunca (lo ejecuté: el `expect(...).not.toBeInTheDocument()` pasó y `findByText` encontró el mensaje después). Una aserción negativa instantánea sobre algo asíncrono no demuestra nada; para confirmar el comportamiento espera primero a lo que sí debe ocurrir.",
  },
  {
    id: "async-renderhook-result-current",
    kind: "opcion",
    concepts: ["test.async"],
    difficulty: "base",
    prompt:
      "Con `const { result } = renderHook(() => useCounter())` (el hook devuelve `{ c, inc }`), una prueba hace `const { c } = result.current;`, luego `act(() => result.current.inc())` y comprueba `expect(c).toBe(1)`. El contador empezaba en 0. ¿Qué ocurre?",
    options: opts(
      "Pasa: `c` se actualiza solo porque viene de `result.current`",
      "Falla con un error de `act`",
      "Falla: `c` es una copia tomada antes del `act`; el valor nuevo está en `result.current.c`, que la librería actualiza en cada render",
      "Falla porque `renderHook` solo admite hooks sin estado",
    ),
    correct: "c",
    explanation:
      "`result.current` apunta siempre al último valor devuelto por el hook; al desestructurar copias el valor de ese instante. Tras el `act` el hook se vuelve a ejecutar y `result.current.c` vale 1, pero la constante `c` sigue valiendo 0. Regla práctica: lee `result.current` después de cada acción, no antes. (Comprobado con React 19 y `@testing-library/react`.)",
  },
  {
    id: "async-waitfor-sin-efectos",
    kind: "opcion",
    concepts: ["test.async"],
    difficulty: "trampa",
    prompt:
      "Para esperar a que el botón se active, alguien escribe `await waitFor(async () => { await user.click(screen.getByRole(\"button\")); expect(onSave).toHaveBeenCalledTimes(3); })`. Pasa, pero al revisar se ve que `onSave` se llamó exactamente 3 veces y el test no pretendía eso. ¿Por qué y cuál es la forma sana?",
    options: opts(
      "Es un fallo de `user-event`, que dispara cada clic tres veces",
      "El callback de `waitFor` se ejecuta una vez por intento, así que el clic se repitió en cada reintento; hay que hacer la acción fuera y dejar dentro solo la aserción (`await user.click(...)` y luego `await waitFor(() => expect(...))`)",
      "Es normal: `waitFor` solo repite lo que está dentro de `expect`",
      "El clic solo se ejecuta una vez, pero `toHaveBeenCalledTimes(3)` cuenta los renders",
    ),
    correct: "b",
    explanation:
      "La documentación de `waitFor` indica que el callback puede ejecutarse varias veces hasta que deja de lanzar. Si dentro hay un efecto (un clic, una escritura, una petición), se repite en cada intento y deforma la prueba (aquí `onSave` acabó con 3 llamadas porque hizo falta el tercer intento). Lo comprobé ejecutándolo. Regla: la acción va fuera, dentro solo una aserción idempotente.",
  },
];
