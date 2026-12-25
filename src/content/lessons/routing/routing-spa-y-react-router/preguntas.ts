import type { Question } from "@/content/types";
import { code, opts } from "@/content/diagnostic/helpers";

export const preguntas: readonly Question[] = [
  {
    id: "rt-historial-pila",
    kind: "predecir",
    concepts: ["routing.spa"],
    difficulty: "trampa",
    prompt:
      "Este modelo reproduce la pila del historial del navegador (con `back`/`forward` síncronos para poder ejecutarlo). `push` equivale a `history.pushState` e `ir` a `history.go`. ¿Qué imprime?",
    code: code("js", `
const entradas = ["/"];
let i = 0;
const log = [];

const push = (url) => {
  entradas.splice(i + 1);
  entradas.push(url);
  i++;
};
const ir = (n) => {
  const destino = i + n;
  if (destino < 0 || destino >= entradas.length) return;
  i = destino;
  log.push("popstate " + entradas[i]);
};

push("/a");
push("/b");
ir(-1);
push("/c");
ir(1);
ir(-1);
ir(-1);
ir(-1);

console.log(log.join(" | ") + " | actual " + entradas[i] + " | " + entradas.join(","));
`),
    options: opts(
      "popstate /a | popstate /c | popstate /a | popstate / | actual / | /,/a,/b,/c",
      "popstate /a | popstate /b | popstate /a | popstate / | actual / | /,/a,/c",
      "popstate /a | popstate /a | popstate / | actual / | /,/a,/c",
      "popstate /a | popstate /a | popstate / | popstate / | actual / | /,/a,/c",
    ),
    correct: "c",
    explanation:
      "Tras `push(\"/a\")` y `push(\"/b\")` hay tres entradas y estás en `/b`. `ir(-1)` te lleva a `/a` (primer `popstate`). `push(\"/c\")` **descarta** la entrada de adelante (`/b`) y añade `/c`: la pila queda `/, /a, /c`. `ir(1)` ya no tiene adónde ir (fuera de rango: no cambia nada ni dispara `popstate`), `ir(-1)` va a `/a` y el siguiente a `/`, y el último `ir(-1)` queda fuera de rango. Es lo que hace el historial real: este modelo se comparó con el `history` de jsdom en secuencias aleatorias de `pushState`, `replaceState`, `back`, `forward` y `go` y coincidió en URL, estado, `length` y eventos `popstate`. Dos detalles: `pushState` nunca dispara `popstate` (MDN) y ir fuera de rango no hace nada.",
  },
  {
    id: "rt-pushstate-efecto",
    kind: "opcion",
    concepts: ["routing.spa"],
    difficulty: "base",
    prompt:
      "En una SPA, un manejador de clic ejecuta `history.pushState({}, \"\", \"/proyectos/42\")` desde la página `/`. ¿Qué ocurre justo después?",
    options: opts(
      "La URL de la barra pasa a `/proyectos/42`, se añade una entrada al historial, no hay petición de página ni recarga y tampoco se dispara `popstate`",
      "El navegador cambia la URL y descarga `/proyectos/42` del servidor, pero conserva el estado de JavaScript",
      "La página se recarga en la nueva URL; por eso las SPA usan `replaceState`",
      "Se dispara `popstate` en `window`, y es ese evento el que avisa al router del cambio de URL",
    ),
    correct: "a",
    explanation:
      "Según MDN, el navegador no intenta cargar la URL tras un `pushState`; solo cambia la URL de la entrada que añade (y puede cargarla más tarde, por ejemplo al reiniciar el navegador). Y `popstate` se dispara al recorrer el historial (botones Atrás/Adelante, `back()`, `forward()`, `go()`), no al llamar a `pushState` ni a `replaceState`. En jsdom, un `pushState` sin más dejó `history.length` +1 y ningún evento `popstate`. Por eso un router tiene que hacer dos cosas: llamar a `pushState` cuando navega él y escuchar `popstate` para Atrás/Adelante.",
  },
  {
    id: "rt-recarga-spa",
    kind: "opcion",
    concepts: ["routing.spa"],
    difficulty: "trampa",
    prompt:
      "Tu SPA está en un hosting estático que solo sirve `index.html` para la URL `/` y devuelve 404 para el resto de rutas. Navegando con los enlaces de la app todo funciona. ¿Qué pasa cuando alguien pulsa F5 estando en `/proyectos/42`, o abre ese enlace en otra pestaña?",
    options: opts(
      "Funciona: el router de React ya cargó todas las rutas y las resuelve en el navegador",
      "Funciona: `pushState` dejó el HTML de esa URL guardado en el historial",
      "Funciona, pero la página se carga sin estilos hasta que el router corrige la URL",
      "Falla con 404: al recargar, el navegador pide `/proyectos/42` al servidor, y este no tiene un archivo con ese nombre; hay que configurar el servidor para que devuelva `index.html` en todas las rutas",
    ),
    correct: "d",
    explanation:
      "Con `pushState` la URL cambia sin que el navegador pida nada, pero eso solo vale mientras no se recarga: una carga real (F5, enlace compartido, marcador) sí es una petición HTTP de esa URL al servidor. React Router lo recoge en su guía de SPA: se sirven todas las rutas desde el mismo HTML (`index.html`) para que el router arranque y resuelva la URL. Con un servidor que solo conozca `/`, o se configura esa regla de reserva (*fallback*) o se usan URL con `#` (`HashRouter`), donde el servidor no ve el fragmento.",
  },
  {
    id: "rt-clic-interceptado",
    kind: "opcion",
    concepts: ["routing.spa"],
    difficulty: "trampa",
    prompt:
      "Una app con `BrowserRouter` en `https://app.test` tiene estos enlaces. ¿Cuál de estos clics NO lo gestiona el router sin recargar, sino que lo deja al navegador?",
    code: code("tsx", `
<Link to="/b">B</Link>
<Link to="https://app.test/b?z=1">B absoluto</Link>
<Link to="https://otro.test/x">Externo</Link>
`),
    options: opts(
      "Clic principal en «B»",
      "Ctrl+clic en «B»: el router lo deja al navegador, que lo abre en otra pestaña",
      "Clic principal en «B absoluto» (mismo origen)",
      "Clic principal en «B», si el `onClick` del enlace no llama a `preventDefault`",
    ),
    correct: "b",
    explanation:
      "`Link` renderiza un `<a href>` real y su manejador de clic llama a `preventDefault` y navega solo si el clic es el principal (`button` 0), sin Ctrl/Meta/Shift/Alt, sin `target` distinto de `_self` y sin `download` (lo comprueba `shouldProcessLinkClick` en el código de React Router 8.5.5). Con Ctrl+clic no hubo `preventDefault` y el navegador hizo lo suyo. Comprobado con `BrowserRouter` en jsdom: el clic normal y el de «B absoluto» (mismo origen) añadieron una entrada al historial y cambiaron la UI sin recarga; el enlace externo `https://otro.test/x` no se interceptó. Un `onClick` propio que no llama a `preventDefault` tampoco impide la navegación del router; solo `preventDefault` la cancela.",
  },
  {
    id: "rt-pushstate-manual",
    kind: "opcion",
    concepts: ["routing.spa", "routing.react-router"],
    difficulty: "trampa",
    prompt:
      "En una app con `<BrowserRouter>`, un botón ejecuta `window.history.pushState(null, \"\", \"/ajustes\")` directamente (sin usar `navigate`). ¿Qué ve la persona usuaria?",
    options: opts(
      "La URL cambia y el router muestra la ruta `/ajustes` porque `BrowserRouter` observa todos los cambios del historial",
      "El router lanza una excepción por tocar el historial por su cuenta",
      "La barra de direcciones pasa a `/ajustes`, pero la pantalla sigue mostrando la ruta anterior: el router no se entera de los `pushState` ajenos y solo reacciona a `popstate` o a sus propias navegaciones",
      "La página se recarga en `/ajustes`",
    ),
    correct: "c",
    explanation:
      "`pushState` no avisa a nadie (no hay evento), así que el router no puede enterarse. Comprobado con `BrowserRouter` de React Router 8.5.5 en jsdom: tras `history.pushState(null, \"\", \"/zzz\")`, `window.location.pathname` valía `/zzz` mientras `useLocation()` seguía en `/b`. La consecuencia práctica: toda navegación debe pasar por el router (`Link`, `navigate`, `redirect`), que es quien llama a `pushState` y actualiza su propio estado. Un `pushState` suelto deja la URL y la pantalla desincronizadas.",
  },
  {
    id: "rt-ranking-rutas",
    kind: "opcion",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "Declaras estas dos rutas, en este orden. ¿Qué se renderiza en `/proyectos/nuevo`?",
    code: code("tsx", `
<Routes>
  <Route path="proyectos/:pid" element={<Detalle />} />
  <Route path="proyectos/nuevo" element={<Nuevo />} />
</Routes>
`),
    options: opts(
      "`<Nuevo />`: React Router puntúa las rutas y una ruta estática gana a una dinámica, esté donde esté en el código",
      "`<Detalle />` con `pid` igual a `\"nuevo\"`, porque es la primera que casa",
      "Las dos, una detrás de otra",
      "Ninguna: dos rutas que casan con la misma URL son un error",
    ),
    correct: "a",
    explanation:
      "React Router ordena las rutas por una puntuación (un segmento estático puntúa más que uno dinámico, y los comodines menos) y no por el orden en que las escribes. Comprobado con React Router 8.5.5 y `renderToStaticMarkup`: en `/proyectos/nuevo` se renderiza `Nuevo` y en `/proyectos/7`, `Detalle`. Esto es distinto de otros routers que usan «la primera que casa» y obligan a ordenar a mano. Solo en un empate de puntuación entre hermanas decide el orden de declaración.",
  },
  {
    id: "rt-layout-persiste",
    kind: "opcion",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "El componente `Ajustes` tiene un contador en `useState` (que has incrementado hasta 2) y un `<Outlet />`. Haces clic en un `<Link>` que cambia la URL de `/ajustes/perfil` a `/ajustes/cuenta`. ¿Qué pasa?",
    code: code("tsx", `
const router = createMemoryRouter([
  {
    path: "/ajustes",
    Component: Ajustes, // useState + <Outlet />
    children: [
      { path: "perfil", Component: Perfil },
      { path: "cuenta", Component: Cuenta },
    ],
  },
]);
`),
    options: opts(
      "El contador vuelve a 0: al cambiar la URL, todo el árbol se vuelve a montar",
      "El contador se conserva, pero `Perfil` y `Cuenta` se muestran a la vez",
      "El contador vuelve a 0 y `Perfil` se conserva montado",
      "El contador se conserva (`Ajustes` no se desmonta); `Perfil` se desmonta y `Cuenta` se monta en el `<Outlet />`",
    ),
    correct: "d",
    explanation:
      "Una ruta padre es un componente que sigue siendo el mismo elemento en la misma posición del árbol mientras sigan casando sus rutas: React lo reutiliza y conserva su estado, y solo cambia lo que hay en el `<Outlet />`. Comprobado con `createMemoryRouter` y `RouterProvider` de React Router 8.5.5 sobre React 19: con el contador en 2, ir de `perfil` a `cuenta` registró «Perfil desmonta, Cuenta monta» y el contador siguió en 2; al ir a una ruta fuera de `/ajustes`, el layout sí se desmontó. Por eso los layouts son el sitio natural para navegación, cabeceras y estado compartido de una sección.",
  },
  {
    id: "rt-404-anidado",
    kind: "opcion",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "Con esta configuración, ¿qué se renderiza en la URL `/proyectos/42/otra`?",
    code: code("tsx", `
<Routes>
  <Route path="/" element={<Raiz />}>
    <Route path="proyectos" element={<Proyectos />}>
      <Route path=":pid" element={<Proyecto />} />
    </Route>
    <Route path="*" element={<NoEncontrada />} />
  </Route>
</Routes>
`),
    options: opts(
      "`Raiz` > `Proyectos` > `Proyecto`, con `pid` = \"42\" y un «otra» ignorado",
      "`Raiz` > `NoEncontrada`: ninguna rama de `proyectos` casa con toda la URL, así que cae en el `*` de la raíz y no se monta `Proyectos`",
      "`Raiz` > `Proyectos` > `NoEncontrada`: el comodín se aplica en el nivel más profundo que casó",
      "No se renderiza nada: la ruta `*` solo casa con la URL `/*`",
    ),
    correct: "b",
    explanation:
      "Una rama solo casa si consume toda la URL, y `proyectos/:pid` no consume `otra`. Las ramas candidatas que sí la consumen son las del comodín, así que la rama elegida es `Raiz` > `NoEncontrada` (y el parámetro `*` vale `proyectos/42/otra`). Comprobado con React Router 8.5.5: el HTML fue `Raiz` + `NoEncontrada`, sin `Proyectos`. Si quieres un 404 dentro de la sección, tienes que declarar un `path=\"*\"` dentro de `proyectos`. Es un caso que modelas en el ejercicio del emparejador.",
  },
  {
    id: "rt-params-layout",
    kind: "opcion",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "Con estas rutas, la URL es `/proyectos/42/tareas/7`. ¿Qué devuelve `useParams()` llamado dentro del layout `Proyecto`?",
    code: code("tsx", `
<Route path="proyectos/:pid" element={<Proyecto />}>
  <Route path="tareas/:tid" element={<Tarea />} />
</Route>
`),
    options: opts(
      "`{ pid: \"42\" }`, solo los parámetros de su propia ruta",
      "`{ pid: 42, tid: 7 }`, con los números ya convertidos",
      "`{ pid: \"42\", tid: \"7\" }`: `useParams` devuelve los parámetros de toda la rama casada, también los de las rutas hijas",
      "`undefined`: `useParams` solo se puede usar en la ruta hoja",
    ),
    correct: "c",
    explanation:
      "Los parámetros de una coincidencia son un único objeto compartido por todas las rutas de la rama. Comprobado con React Router 8.5.5: en un layout `t/:tid` con hija `tasks/:id`, `useParams()` en el layout devolvió `{\"tid\":\"5\",\"id\":\"9\"}`. Y todos los valores son strings: `typeof useParams().id` fue `\"string\"`, y se decodifican (`a%20b%2Fc` llega como `a b/c`). Si necesitas un número, conviértelo tú.",
  },
  {
    id: "rt-params-strings",
    kind: "predecir",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "Esta función extrae parámetros como lo hace un router (cada valor sale decodificado y como `string`). ¿Qué imprime?",
    code: code("js", `
function extraer(patron, url) {
  const p = patron.split("/");
  const u = url.split("/");
  const params = {};
  p.forEach((segmento, i) => {
    if (segmento.startsWith(":")) {
      params[segmento.slice(1)] = decodeURIComponent(u[i]);
    }
  });
  return params;
}

const { id, n } = extraer("/tareas/:id/pagina/:n", "/tareas/a%20b/pagina/2");
console.log(id, typeof n, n + 1, Number(n) + 1);
`),
    options: opts(
      "a%20b string 21 3",
      "a b number 3 3",
      "a b string 3 3",
      "a b string 21 3",
    ),
    correct: "d",
    explanation:
      "`decodeURIComponent` convierte `a%20b` en `a b`. El parámetro `n` es la cadena `\"2\"`: `typeof` da `string`, `n + 1` concatena (`\"21\"`) y solo `Number(n) + 1` suma (3). React Router también entrega los parámetros como strings (`typeof useParams().id` fue `\"string\"` en la prueba) y decodificados; conviértelos a número (y valida que son válidos) antes de usarlos como ids numéricos.",
  },
  {
    id: "rt-link-relativo",
    kind: "opcion",
    concepts: ["routing.react-router"],
    difficulty: "trampa",
    prompt:
      "Con estas rutas, el componente `Tareas` está en la URL `/proyectos/42/tareas` y renderiza `<Link to=\"..\">Volver</Link>`. ¿Cuál es su `href`?",
    code: code("tsx", `
<Routes>
  <Route path="proyectos" element={<Outlet />}>
    <Route path=":pid/tareas" element={<Tareas />} />
  </Route>
</Routes>
`),
    options: opts(
      "`/proyectos`: por defecto `..` sube un nivel de **rutas** (de `:pid/tareas` a su padre `proyectos`), no un segmento de URL",
      "`/proyectos/42`: quita un segmento de la URL",
      "`/`",
      "`/proyectos/42/tareas/..`",
    ),
    correct: "a",
    explanation:
      "Por defecto, los enlaces relativos de React Router se resuelven según la jerarquía de rutas (`relative=\"route\"`): `..` sube hasta la ruta padre y, como `:pid/tareas` es una sola ruta, se quitan sus dos segmentos. Con `relative=\"path\"` el `..` quita un solo segmento de la URL. Comprobado con React Router 8.5.5: `<Link to=\"..\">` dio `href=\"/proyectos\"` y `<Link to=\"..\" relative=\"path\">`, `href=\"/proyectos/42\"`. La doc de `Link` lo describe con un ejemplo parecido (`blog` y `blog/:slug/edit`).",
  },
];
