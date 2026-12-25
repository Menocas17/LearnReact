import type { ExerciseDef } from "@/content/types";

const historial: ExerciseDef = {
  id: "routing-historial-modelo",
  title: "Un historial de navegador en miniatura",
  concepts: ["routing.spa"],
  instructions:
    "El runner no tiene la History API real, así que modelas su comportamiento (es una simplificación). Implementa crearHistorial(urlInicial = \"/\"), que devuelve un objeto con: los getters url (ruta + query + hash de la entrada actual, p. ej. \"/b?x=1#h\"), state (el estado de la entrada actual; null en la inicial) y length (número de entradas); y los métodos pushState(state, url), replaceState(state, url), back(), forward(), go(n) y onPopState(fn) (devuelve una función para darse de baja). Las URL se resuelven con la API URL contra la entrada actual en un origen fijo \"https://app.test\"; si el origen resultante es otro, se lanza un Error con name === \"SecurityError\" y no cambia nada. Si url se omite, se conserva la URL actual. El estado se guarda con structuredClone. pushState añade una entrada tras la actual (descartando las entradas posteriores, las de «adelante») y la activa; replaceState sustituye la entrada actual sin cambiar length. Ninguno de los dos dispara popstate. back(), forward() y go(n) cambian la entrada actual y llaman a los oyentes de onPopState con { state } de la entrada a la que se llega; si el destino queda fuera del rango (o n es 0), no ocurre nada. En el navegador real back/forward/go son asíncronos: aquí son síncronos para poder probarlos.",
  starter: {
    "/historial.js": `export function crearHistorial(urlInicial = "/") {
  let url = urlInicial;
  return {
    get url() { return url; },
    get state() { return null; },
    get length() { return 1; },
    pushState(state, nueva) { url = nueva; },
    replaceState(state, nueva) { url = nueva; },
    back() {},
    forward() {},
    go() {},
    onPopState() { return () => {}; },
  };
}
`,
  },
  tests: {
    "/historial.test.js": `import { crearHistorial } from "./historial";

describe("pushState y replaceState", () => {
  test("estado inicial", () => {
    const h = crearHistorial();
    expect(h.url).toBe("/");
    expect(h.state).toBeNull();
    expect(h.length).toBe(1);
  });

  test("pushState añade una entrada, cambia la URL y no dispara popstate", () => {
    const h = crearHistorial();
    const eventos = [];
    h.onPopState((e) => eventos.push(e));
    h.pushState({ n: 1 }, "/proyectos/42?x=1#h");
    expect(h.url).toBe("/proyectos/42?x=1#h");
    expect(h.state).toEqual({ n: 1 });
    expect(h.length).toBe(2);
    expect(eventos).toEqual([]);
  });

  test("las URL relativas se resuelven contra la entrada actual", () => {
    const h = crearHistorial("/proyectos/42/tareas");
    h.pushState(null, "?q=2");
    expect(h.url).toBe("/proyectos/42/tareas?q=2");
    h.pushState(null, "../otra");
    expect(h.url).toBe("/proyectos/otra");
    h.pushState(null, "#fin");
    expect(h.url).toBe("/proyectos/otra#fin");
  });

  test("sin url se conserva la actual", () => {
    const h = crearHistorial("/a");
    h.pushState({ k: 1 });
    expect(h.url).toBe("/a");
    expect(h.length).toBe(2);
  });

  test("replaceState sustituye la entrada actual y no cambia length", () => {
    const h = crearHistorial("/a");
    h.pushState(null, "/b");
    h.replaceState({ r: 1 }, "/c");
    expect(h.url).toBe("/c");
    expect(h.state).toEqual({ r: 1 });
    expect(h.length).toBe(2);
  });

  test("el estado se copia: cambiar el original no cambia el historial", () => {
    const h = crearHistorial();
    const estado = { a: [1] };
    h.pushState(estado, "/x");
    estado.a.push(2);
    expect(h.state).toEqual({ a: [1] });
  });

  test("otro origen lanza SecurityError y no cambia nada", () => {
    const h = crearHistorial("/a");
    let error;
    try {
      h.pushState(null, "https://otro.test/x");
    } catch (e) {
      error = e;
    }
    expect(error.name).toBe("SecurityError");
    expect(h.url).toBe("/a");
    expect(h.length).toBe(1);
    expect(() => h.replaceState(null, "https://otro.test/x")).toThrow();
  });
});

describe("back, forward y go", () => {
  function conTres() {
    const h = crearHistorial("/");
    h.pushState({ p: 1 }, "/uno");
    h.pushState({ p: 2 }, "/dos");
    const eventos = [];
    h.onPopState((e) => eventos.push(h.url + ":" + JSON.stringify(e.state)));
    return { h, eventos };
  }

  test("back y forward disparan popstate con el estado de la entrada de destino", () => {
    const { h, eventos } = conTres();
    h.back();
    h.back();
    h.forward();
    expect(eventos).toEqual(['/uno:{"p":1}', "/:null", '/uno:{"p":1}']);
    expect(h.length).toBe(3);
  });

  test("go(n) salta varias entradas", () => {
    const { h, eventos } = conTres();
    h.go(-2);
    expect(h.url).toBe("/");
    h.go(2);
    expect(h.url).toBe("/dos");
    expect(eventos).toEqual(["/:null", '/dos:{"p":2}']);
  });

  test("fuera de rango (o go(0)) no hace nada ni dispara popstate", () => {
    const { h, eventos } = conTres();
    h.forward();
    h.go(5);
    h.go(-3);
    h.go(0);
    expect(h.url).toBe("/dos");
    expect(eventos).toEqual([]);
  });

  test("pushState tras volver descarta las entradas de adelante", () => {
    const { h, eventos } = conTres();
    h.back();
    h.pushState(null, "/tres");
    expect(h.length).toBe(3);
    h.forward();
    expect(h.url).toBe("/tres");
    expect(eventos).toEqual(['/uno:{"p":1}']);
  });

  test("replaceState en una entrada anterior no toca las de adelante", () => {
    const { h } = conTres();
    h.back();
    h.replaceState({ p: 9 }, "/uno-b");
    h.forward();
    expect(h.url).toBe("/dos");
    h.back();
    expect(h.url).toBe("/uno-b");
  });

  test("darse de baja deja de recibir eventos", () => {
    const h = crearHistorial();
    h.pushState(null, "/a");
    const eventos = [];
    const baja = h.onPopState(() => eventos.push(1));
    h.back();
    baja();
    h.forward();
    expect(eventos).toEqual([1]);
  });
});
`,
  },
  solution: {
    "/historial.js": `const ORIGEN = "https://app.test";

function resolver(url, base) {
  const u = new URL(url, ORIGEN + base);
  if (u.origin !== ORIGEN) {
    const error = new Error("URL de otro origen");
    error.name = "SecurityError";
    throw error;
  }
  return u.pathname + u.search + u.hash;
}

export function crearHistorial(urlInicial = "/") {
  let entradas = [{ url: resolver(urlInicial, "/"), state: null }];
  let indice = 0;
  const oyentes = new Set();

  function ir(n) {
    const destino = indice + n;
    if (n === 0 || destino < 0 || destino >= entradas.length) return;
    indice = destino;
    for (const oyente of [...oyentes]) oyente({ state: entradas[indice].state });
  }

  return {
    get url() { return entradas[indice].url; },
    get state() { return entradas[indice].state; },
    get length() { return entradas.length; },
    pushState(state, url) {
      const nueva = url === undefined ? entradas[indice].url : resolver(url, entradas[indice].url);
      entradas = [...entradas.slice(0, indice + 1), { url: nueva, state: structuredClone(state) }];
      indice = entradas.length - 1;
    },
    replaceState(state, url) {
      const nueva = url === undefined ? entradas[indice].url : resolver(url, entradas[indice].url);
      entradas[indice] = { url: nueva, state: structuredClone(state) };
    },
    back() { ir(-1); },
    forward() { ir(1); },
    go(n = 0) { ir(n); },
    onPopState(fn) {
      oyentes.add(fn);
      return () => oyentes.delete(fn);
    },
  };
}
`,
  },
  hints: [
    "Guarda un array de entradas { url, state } y un índice a la entrada actual.",
    "pushState: corta el array en indice + 1 antes de añadir la nueva entrada.",
    "Resuelve las URL con new URL(url, 'https://app.test' + urlActual) y compara u.origin.",
  ],
};

const clic: ExerciseDef = {
  id: "routing-interceptar-clic",
  title: "¿Intercepta el router este clic?",
  concepts: ["routing.spa"],
  instructions:
    "Un enlace de un router es un <a href> de verdad: al hacer clic, el router decide si se encarga él (evita la carga de página y navega por dentro) o deja actuar al navegador. Implementa decidirClic(evento, enlace, origenActual), que devuelve la ruta a la que debe navegar el router (pathname + search + hash) o null si hay que dejar el clic al navegador. evento tiene button, metaKey, ctrlKey, shiftKey, altKey y defaultPrevented; enlace tiene href (relativo, de ruta o absoluto) y, opcionalmente, target y download (booleano); origenActual es un string como \"https://app.test\". El router NO intercepta (devuelve null) si: el evento ya tiene defaultPrevented a true; el botón no es el principal (button distinto de 0); hay metaKey, ctrlKey, shiftKey o altKey; enlace.target existe y no es \"_self\"; el enlace tiene download; o el href resuelto (con new URL(href, origenActual + \"/\")) tiene un origen distinto de origenActual. En cualquier otro caso devuelve la ruta (también para un href absoluto del mismo origen). Es un modelo de la lógica de Link de React Router, no el código real.",
  starter: {
    "/clic.js": `export function decidirClic(evento, enlace, origenActual) {
  return enlace.href;
}
`,
  },
  tests: {
    "/clic.test.js": `import { decidirClic } from "./clic";

const ORIGEN = "https://app.test";
const clicNormal = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };

describe("decidirClic", () => {
  test("un clic normal en un enlace interno lo gestiona el router", () => {
    expect(decidirClic(clicNormal, { href: "/proyectos/42" }, ORIGEN)).toBe("/proyectos/42");
  });

  test("conserva query y hash", () => {
    expect(decidirClic(clicNormal, { href: "/b?x=1#fin" }, ORIGEN)).toBe("/b?x=1#fin");
  });

  test("un href absoluto del mismo origen también se intercepta y devuelve la ruta", () => {
    expect(decidirClic(clicNormal, { href: "https://app.test/b?z=1#k" }, ORIGEN)).toBe("/b?z=1#k");
  });

  test("un href relativo sin barra inicial se resuelve contra el origen", () => {
    expect(decidirClic(clicNormal, { href: "ayuda" }, ORIGEN)).toBe("/ayuda");
  });

  test("las teclas modificadoras dejan el clic al navegador (nueva pestaña, ventana...)", () => {
    for (const tecla of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) {
      expect(decidirClic({ ...clicNormal, [tecla]: true }, { href: "/a" }, ORIGEN)).toBeNull();
    }
  });

  test("solo el botón principal navega", () => {
    expect(decidirClic({ ...clicNormal, button: 1 }, { href: "/a" }, ORIGEN)).toBeNull();
    expect(decidirClic({ ...clicNormal, button: 2 }, { href: "/a" }, ORIGEN)).toBeNull();
  });

  test("target distinto de _self se deja al navegador; _self no", () => {
    expect(decidirClic(clicNormal, { href: "/a", target: "_blank" }, ORIGEN)).toBeNull();
    expect(decidirClic(clicNormal, { href: "/a", target: "otra" }, ORIGEN)).toBeNull();
    expect(decidirClic(clicNormal, { href: "/a", target: "_self" }, ORIGEN)).toBe("/a");
  });

  test("download se deja al navegador", () => {
    expect(decidirClic(clicNormal, { href: "/informe.pdf", download: true }, ORIGEN)).toBeNull();
  });

  test("un origen distinto se deja al navegador", () => {
    expect(decidirClic(clicNormal, { href: "https://otro.test/x" }, ORIGEN)).toBeNull();
    expect(decidirClic(clicNormal, { href: "http://app.test/x" }, ORIGEN)).toBeNull();
  });

  test("si otro manejador ya hizo preventDefault, el router no navega", () => {
    expect(decidirClic({ ...clicNormal, defaultPrevented: true }, { href: "/a" }, ORIGEN)).toBeNull();
  });
});
`,
  },
  solution: {
    "/clic.js": `export function decidirClic(evento, enlace, origenActual) {
  if (evento.defaultPrevented) return null;
  if (evento.button !== 0) return null;
  if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return null;
  if (enlace.target && enlace.target !== "_self") return null;
  if (enlace.download) return null;
  const destino = new URL(enlace.href, origenActual + "/");
  if (destino.origin !== origenActual) return null;
  return destino.pathname + destino.search + destino.hash;
}
`,
  },
  hints: [
    "Empieza por los casos que se dejan al navegador y devuelve null en cada uno.",
    "new URL(href, origenActual + '/') resuelve rutas relativas y absolutas por igual.",
    "Compara destino.origin con origenActual y devuelve pathname + search + hash.",
  ],
};

const matcher: ExerciseDef = {
  id: "routing-matcher-rutas",
  title: "Casar una URL con un árbol de rutas",
  concepts: ["routing.react-router"],
  instructions:
    "React Router no está en el sandbox, así que modelas su emparejamiento de rutas con tu propio código (simplificación: sin segmentos opcionales, sin parámetros parciales y sin basename). Implementa coincidir(rutas, pathname). Cada ruta es { id, path?, index?, children? }; un path es relativo al del padre (o empieza por \"/\" en la raíz); una ruta sin path ni index es una ruta de layout (no añade segmentos y no se empareja sola). Devuelve null si ninguna rama casa, o { ids, params } con los id de las rutas casadas de la raíz a la hoja y los params fusionados de toda la rama. Reglas: (1) Se generan las ramas: cada ruta con path o index es una rama (la ruta con sus ancestros), tanto si tiene hijos como si no. Se ordenan por puntuación y se usa la primera que case. La puntuación de una rama se calcula con su path completo (unido con \"/\" y con \"//\" reducido a \"/\"; un index o una ruta sin path añaden un segmento vacío al final): empieza en el número de segmentos de path.split(\"/\"); si algún segmento es \"*\" resta 2; si la última ruta es un index suma 2; y por cada segmento que no sea \"*\" suma 10 si es estático, 3 si empieza por \":\" y 1 si es vacío. A igual puntuación manda la rama cuyos índices de posición sean menores cuando son hermanas (misma profundidad y mismos ancestros); si no, se conserva el orden en que las ramas se generaron (los hijos antes que su padre). (2) Casar una rama: se parte la URL por \"/\" ignorando segmentos vacíos y se decodifica cada segmento con decodeURIComponent. Cada ruta consume sus segmentos: un estático se compara sin distinguir mayúsculas; \":nombre\" consume uno y lo guarda en params (como string, ya decodificado); \"*\" consume todo lo que queda y lo guarda en params[\"*\"] unido con \"/\". La última ruta de la rama debe consumir toda la URL; las anteriores solo un prefijo. Orden de las rutas en el array NO importa salvo en el desempate de la regla (1).",
  starter: {
    "/match.js": `export function coincidir(rutas, pathname) {
  // Por ahora solo casa rutas estáticas de primer nivel
  const raiz = rutas[0];
  const hijo = (raiz.children ?? []).find((r) => "/" + r.path === pathname);
  return hijo ? { ids: [raiz.id, hijo.id], params: {} } : null;
}
`,
  },
  tests: {
    "/match.test.js": `import { coincidir } from "./match";

const rutas = [
  {
    id: "raiz",
    path: "/",
    children: [
      { id: "inicio", index: true },
      {
        id: "proyectos",
        path: "proyectos",
        children: [
          { id: "proyectos-indice", index: true },
          { id: "nuevo", path: "nuevo" },
          {
            id: "proyecto",
            path: ":pid",
            children: [
              { id: "resumen", index: true },
              { id: "tareas", path: "tareas" },
              { id: "tarea", path: "tareas/:tid" },
            ],
          },
        ],
      },
      {
        id: "ajustes",
        children: [
          { id: "perfil", path: "perfil" },
          { id: "cuenta", path: "cuenta" },
        ],
      },
      { id: "archivos", path: "archivos/*" },
      { id: "no-encontrada", path: "*" },
    ],
  },
];

const ids = (url) => coincidir(rutas, url)?.ids;

describe("coincidir", () => {
  test("la raíz casa con la ruta index", () => {
    expect(coincidir(rutas, "/")).toEqual({ ids: ["raiz", "inicio"], params: {} });
  });

  test("un padre con index renderiza su index en su propia URL", () => {
    expect(ids("/proyectos")).toEqual(["raiz", "proyectos", "proyectos-indice"]);
    expect(ids("/proyectos/")).toEqual(["raiz", "proyectos", "proyectos-indice"]);
  });

  test("una ruta estática gana a una dinámica aunque la dinámica esté antes", () => {
    expect(ids("/proyectos/nuevo")).toEqual(["raiz", "proyectos", "nuevo"]);
    expect(ids("/proyectos/42")).toEqual(["raiz", "proyectos", "proyecto", "resumen"]);
  });

  test("params: strings, fusionados de toda la rama", () => {
    expect(coincidir(rutas, "/proyectos/42")).toEqual({
      ids: ["raiz", "proyectos", "proyecto", "resumen"],
      params: { pid: "42" },
    });
    expect(coincidir(rutas, "/proyectos/42/tareas/7")).toEqual({
      ids: ["raiz", "proyectos", "proyecto", "tarea"],
      params: { pid: "42", tid: "7" },
    });
    expect(ids("/proyectos/42/tareas")).toEqual(["raiz", "proyectos", "proyecto", "tareas"]);
  });

  test("las rutas de layout (sin path) no añaden segmentos", () => {
    expect(ids("/perfil")).toEqual(["raiz", "ajustes", "perfil"]);
    expect(ids("/cuenta")).toEqual(["raiz", "ajustes", "cuenta"]);
    expect(ids("/ajustes")).toEqual(["raiz", "no-encontrada"]);
  });

  test("el comodín final captura el resto, incluso vacío", () => {
    expect(coincidir(rutas, "/archivos/a/b/c.txt")).toEqual({ ids: ["raiz", "archivos"], params: { "*": "a/b/c.txt" } });
    expect(coincidir(rutas, "/archivos")).toEqual({ ids: ["raiz", "archivos"], params: { "*": "" } });
  });

  test("lo que no encaja cae en la ruta * de arriba, no en un 404 anidado", () => {
    expect(coincidir(rutas, "/proyectos/42/otra")).toEqual({
      ids: ["raiz", "no-encontrada"],
      params: { "*": "proyectos/42/otra" },
    });
    expect(coincidir(rutas, "/nada/de/esto")).toEqual({
      ids: ["raiz", "no-encontrada"],
      params: { "*": "nada/de/esto" },
    });
  });

  test("sin mayúsculas ni minúsculas para lo estático; los params conservan lo recibido", () => {
    expect(ids("/PROYECTOS/Nuevo")).toEqual(["raiz", "proyectos", "nuevo"]);
    expect(coincidir(rutas, "/Proyectos/AbC").params).toEqual({ pid: "AbC" });
  });

  test("los params se decodifican por segmento (un %2F no separa segmentos)", () => {
    expect(coincidir(rutas, "/proyectos/a%20b").params).toEqual({ pid: "a b" });
    expect(coincidir(rutas, "/proyectos/a%2Fb/tareas")).toEqual({
      ids: ["raiz", "proyectos", "proyecto", "tareas"],
      params: { pid: "a/b" },
    });
  });

  test("el orden de las rutas hermanas no cambia el resultado", () => {
    const invertir = (r) => ({ ...r, children: r.children && [...r.children].reverse().map(invertir) });
    const al_reves = [invertir(rutas[0])];
    for (const url of ["/proyectos/nuevo", "/proyectos/42", "/zzz", "/archivos/q", "/perfil"]) {
      expect(coincidir(al_reves, url)).toEqual(coincidir(rutas, url));
    }
  });

  test("el comodín resta puntos: ':x' gana a ':x/*' aunque esta también casa", () => {
    const r = [
      { id: "con-comodin", path: ":x/*" },
      { id: "dinamica", path: ":x" },
    ];
    expect(coincidir(r, "/a")).toEqual({ ids: ["dinamica"], params: { x: "a" } });
    expect(coincidir(r, "/a/b/c")).toEqual({ ids: ["con-comodin"], params: { x: "a", "*": "b/c" } });
  });

  test("sin ruta comodín puede no haber coincidencia", () => {
    const sin = [{ id: "r", path: "/", children: [{ id: "i", index: true }, { id: "x", path: "x" }] }];
    expect(coincidir(sin, "/y")).toBeNull();
    expect(coincidir(sin, "/x/z")).toBeNull();
    expect(coincidir(sin, "/x")).toEqual({ ids: ["r", "x"], params: {} });
  });

  test("un padre con path y sin index casa solo con su URL", () => {
    const r = [{ id: "p", path: "p", children: [{ id: "c", path: "c" }] }];
    expect(coincidir(r, "/p")).toEqual({ ids: ["p"], params: {} });
    expect(coincidir(r, "/p/c")).toEqual({ ids: ["p", "c"], params: {} });
    expect(coincidir(r, "/p/zz")).toBeNull();
  });
});
`,
  },
  solution: {
    "/match.js": `const segmentos = (s) => s.split("/").filter(Boolean);

function aplanar(rutas, padres = [], prefijo = "", ramas = []) {
  rutas.forEach((ruta, posicion) => {
    const path = [prefijo, ruta.path ?? ""].join("/").replace(/\\/\\/+/g, "/");
    const metas = [...padres, { ruta, posicion }];
    if (ruta.children?.length) aplanar(ruta.children, metas, path, ramas);
    if (ruta.path == null && !ruta.index) return;
    ramas.push({ path, metas, puntos: puntuar(path, ruta.index === true) });
  });
  return ramas;
}

function puntuar(path, esIndex) {
  const partes = path.split("/");
  let puntos = partes.length;
  if (partes.includes("*")) puntos -= 2;
  if (esIndex) puntos += 2;
  for (const parte of partes) {
    if (parte === "*") continue;
    puntos += parte.startsWith(":") ? 3 : parte === "" ? 1 : 10;
  }
  return puntos;
}

function comparar(a, b) {
  if (a.puntos !== b.puntos) return b.puntos - a.puntos;
  const ia = a.metas.map((m) => m.posicion);
  const ib = b.metas.map((m) => m.posicion);
  const hermanas = ia.length === ib.length && ia.slice(0, -1).every((n, i) => n === ib[i]);
  return hermanas ? ia[ia.length - 1] - ib[ib.length - 1] : 0;
}

function probarRama(rama, partes) {
  const params = {};
  const ids = [];
  let usadas = 0;
  for (let i = 0; i < rama.metas.length; i++) {
    const { ruta } = rama.metas[i];
    const patron = segmentos(ruta.path ?? "");
    for (const p of patron) {
      if (p === "*") {
        params["*"] = partes.slice(usadas).join("/");
        usadas = partes.length;
        break;
      }
      const real = partes[usadas];
      if (real === undefined) return null;
      if (p.startsWith(":")) params[p.slice(1)] = real;
      else if (p.toLowerCase() !== real.toLowerCase()) return null;
      usadas++;
    }
    ids.push(ruta.id);
  }
  return usadas === partes.length ? { ids, params } : null;
}

export function coincidir(rutas, pathname) {
  const partes = segmentos(pathname).map((s) => decodeURIComponent(s));
  const ramas = aplanar(rutas).sort(comparar);
  for (const rama of ramas) {
    const resultado = probarRama(rama, partes);
    if (resultado) return resultado;
  }
  return null;
}
`,
  },
  hints: [
    "Primero aplana el árbol en ramas (una por cada ruta con path o index) y ordénalas por puntuación.",
    "Prueba las ramas en orden y devuelve el primer resultado que no sea null.",
    "Decodifica cada segmento de la URL por separado: así %2F no se convierte en un separador.",
  ],
};

const MATCH_CON_RUTAS = `const segmentos = (s) => s.split("/").filter(Boolean);

function aplanar(rutas, padres = [], prefijo = "", ramas = []) {
  rutas.forEach((ruta, posicion) => {
    const path = [prefijo, ruta.path ?? ""].join("/").replace(/\\/\\/+/g, "/");
    const metas = [...padres, { ruta, posicion }];
    if (ruta.children?.length) aplanar(ruta.children, metas, path, ramas);
    if (ruta.path == null && !ruta.index) return;
    ramas.push({ path, metas, puntos: puntuar(path, ruta.index === true) });
  });
  return ramas;
}

function puntuar(path, esIndex) {
  const partes = path.split("/");
  let puntos = partes.length;
  if (partes.includes("*")) puntos -= 2;
  if (esIndex) puntos += 2;
  for (const parte of partes) {
    if (parte === "*") continue;
    puntos += parte.startsWith(":") ? 3 : parte === "" ? 1 : 10;
  }
  return puntos;
}

function comparar(a, b) {
  if (a.puntos !== b.puntos) return b.puntos - a.puntos;
  const ia = a.metas.map((m) => m.posicion);
  const ib = b.metas.map((m) => m.posicion);
  const hermanas = ia.length === ib.length && ia.slice(0, -1).every((n, i) => n === ib[i]);
  return hermanas ? ia[ia.length - 1] - ib[ib.length - 1] : 0;
}

function probarRama(rama, partes) {
  const params = {};
  const rutas = [];
  let usadas = 0;
  for (const { ruta } of rama.metas) {
    for (const p of segmentos(ruta.path ?? "")) {
      if (p === "*") {
        params["*"] = partes.slice(usadas).join("/");
        usadas = partes.length;
        break;
      }
      const real = partes[usadas];
      if (real === undefined) return null;
      if (p.startsWith(":")) params[p.slice(1)] = real;
      else if (p.toLowerCase() !== real.toLowerCase()) return null;
      usadas++;
    }
    rutas.push(ruta);
  }
  return usadas === partes.length ? { rutas, ids: rutas.map((r) => r.id), params } : null;
}

export function coincidir(rutas, pathname) {
  const partes = segmentos(pathname).map((s) => decodeURIComponent(s));
  for (const rama of aplanar(rutas).sort(comparar)) {
    const resultado = probarRama(rama, partes);
    if (resultado) return resultado;
  }
  return null;
}
`;

const router: ExerciseDef = {
  id: "routing-mini-router-react",
  title: "Un mini-router con layouts y Outlet",
  language: "tsx",
  concepts: ["routing.react-router"],
  instructions:
    "React Router no está en el sandbox: construyes un mini-router con React (simplificación: estado en memoria, sin History API). Te damos coincidir en /match.js (devuelve { rutas, ids, params } con los objetos de ruta casados de la raíz a la hoja). Implementa en /router.tsx: MiniRouter({ rutas, inicial = \"/\" }), que guarda el pathname en estado, calcula la coincidencia y renderiza el element de la primera ruta casada (si no hay coincidencia, no renderiza nada); Outlet(), que renderiza el element de la siguiente ruta casada (un nivel más profundo que la que lo contiene) o nada si no hay más; una ruta sin element se comporta como un Outlet; Link({ to, children }), que renderiza <a href={to}> y, al hacer clic, llama a preventDefault y navega a to sin recargar; useParams(), con los params de toda la coincidencia (también los ve un layout padre); y useNavigate(), que devuelve una función navegar(ruta). Los layouts deben conservar su estado cuando solo cambia el hijo.",
  starter: {
    "/match.js": MATCH_CON_RUTAS,
    "/router.tsx": `import { createContext, useContext, useState } from "react";
import { coincidir } from "./match";

const RouterContext = createContext(null);
const NivelContext = createContext(0);

export function MiniRouter({ rutas, inicial = "/" }) {
  const [pathname, setPathname] = useState(inicial);
  const coincidencia = coincidir(rutas, pathname);
  if (!coincidencia) return null;
  // Falta: proveer el contexto y renderizar la primera ruta
  return null;
}

export function Outlet() {
  return null;
}

export function Link({ to, children }) {
  return <a href={to}>{children}</a>;
}

export function useParams() {
  return {};
}

export function useNavigate() {
  return () => {};
}
`,
  },
  tests: {
    "/router.test.tsx": `import { render } from "learnreact/dom";
import { useState } from "react";
import { MiniRouter, Outlet, Link, useParams, useNavigate } from "./router";

function Layout() {
  const [n, setN] = useState(0);
  const { pid } = useParams();
  return (
    <div>
      <button id="inc" onClick={() => setN(n + 1)}>n={n}</button>
      <nav>
        <Link to="/proyectos/42">uno</Link>
        <Link to="/proyectos/42/tareas">tareas</Link>
        <Link to="/zzz">perdida</Link>
      </nav>
      <p id="pid">pid={pid ?? "-"}</p>
      <main><Outlet /></main>
    </div>
  );
}

function Tarea() {
  const { pid } = useParams();
  const navegar = useNavigate();
  return <button id="ir" onClick={() => navegar("/")}>tarea de {pid}</button>;
}

const rutas = [
  {
    id: "raiz",
    path: "/",
    element: <Layout />,
    children: [
      { id: "inicio", index: true, element: <h1>Inicio</h1> },
      {
        path: "proyectos",
        id: "proyectos",
        children: [
          { path: ":pid", id: "proyecto", children: [
            { index: true, id: "resumen", element: <h1>Resumen</h1> },
            { path: "tareas", id: "tareas", element: <Tarea /> },
          ] },
        ],
      },
      { path: "*", id: "nf", element: <h1>No encontrada</h1> },
    ],
  },
];

test("renderiza el layout y el index en /", async () => {
  const view = await render(<MiniRouter rutas={rutas} />);
  expect(view.query("h1").textContent).toBe("Inicio");
  expect(view.query("#pid").textContent).toBe("pid=-");
});

test("una ruta sin element se comporta como un Outlet", async () => {
  const view = await render(<MiniRouter rutas={rutas} inicial="/proyectos/42" />);
  expect(view.query("h1").textContent).toBe("Resumen");
});

test("useParams ve los params de toda la coincidencia, también desde el layout", async () => {
  const view = await render(<MiniRouter rutas={rutas} inicial="/proyectos/42/tareas" />);
  expect(view.query("#pid").textContent).toBe("pid=42");
  expect(view.query("#ir").textContent).toBe("tarea de 42");
});

test("Link navega sin recargar y evita el comportamiento por defecto", async () => {
  const view = await render(<MiniRouter rutas={rutas} />);
  const enlace = view.query("a");
  expect(enlace.getAttribute("href")).toBe("/proyectos/42");
  await view.click("a");
  expect(view.query("h1").textContent).toBe("Resumen");
  await view.click("nav a:nth-child(2)");
  expect(view.query("#ir").textContent).toBe("tarea de 42");
});

test("Link llama a preventDefault en el clic", async () => {
  const view = await render(<MiniRouter rutas={rutas} />);
  let evitado = null;
  const oyente = (evento) => { evitado = evento.defaultPrevented; };
  document.addEventListener("click", oyente);
  await view.click("a");
  document.removeEventListener("click", oyente);
  expect(evitado).toBe(true);
});

test("el layout conserva su estado al cambiar solo el hijo", async () => {
  const view = await render(<MiniRouter rutas={rutas} />);
  await view.click("#inc");
  await view.click("#inc");
  expect(view.query("#inc").textContent).toBe("n=2");
  await view.click("nav a:nth-child(1)");
  expect(view.query("h1").textContent).toBe("Resumen");
  expect(view.query("#inc").textContent).toBe("n=2");
});

test("useNavigate cambia de ruta desde código", async () => {
  const view = await render(<MiniRouter rutas={rutas} inicial="/proyectos/42/tareas" />);
  await view.click("#ir");
  expect(view.query("h1").textContent).toBe("Inicio");
});

test("la ruta * renderiza el 404 dentro del layout", async () => {
  const view = await render(<MiniRouter rutas={rutas} />);
  await view.click("nav a:nth-child(3)");
  expect(view.query("h1").textContent).toBe("No encontrada");
  expect(view.query("#inc")).not.toBeNull();
});

test("sin coincidencia no se renderiza nada", async () => {
  const sin = [{ id: "r", path: "/", element: <Layout />, children: [{ id: "x", path: "x", element: <h1>X</h1> }] }];
  const view = await render(<MiniRouter rutas={sin} inicial="/y" />);
  expect(view.html()).toBe("");
});
`,
  },
  solution: {
    "/match.js": MATCH_CON_RUTAS,
    "/router.tsx": `import { createContext, useContext, useState } from "react";
import { coincidir } from "./match";

const RouterContext = createContext(null);
const NivelContext = createContext(0);

export function MiniRouter({ rutas, inicial = "/" }) {
  const [pathname, setPathname] = useState(inicial);
  const coincidencia = coincidir(rutas, pathname);
  if (!coincidencia) return null;
  const valor = { coincidencia, navegar: setPathname };
  const raiz = coincidencia.rutas[0];
  return (
    <RouterContext.Provider value={valor}>
      <NivelContext.Provider value={0}>{raiz.element ?? <Outlet />}</NivelContext.Provider>
    </RouterContext.Provider>
  );
}

export function Outlet() {
  const { coincidencia } = useContext(RouterContext);
  const nivel = useContext(NivelContext);
  const siguiente = coincidencia.rutas[nivel + 1];
  if (!siguiente) return null;
  return <NivelContext.Provider value={nivel + 1}>{siguiente.element ?? <Outlet />}</NivelContext.Provider>;
}

export function Link({ to, children }) {
  const { navegar } = useContext(RouterContext);
  return (
    <a
      href={to}
      onClick={(evento) => {
        evento.preventDefault();
        navegar(to);
      }}
    >
      {children}
    </a>
  );
}

export function useParams() {
  return useContext(RouterContext).coincidencia.params;
}

export function useNavigate() {
  return useContext(RouterContext).navegar;
}
`,
  },
  hints: [
    "Dos contextos: uno con la coincidencia y navegar, y otro con el nivel (la profundidad) en el que estás.",
    "Outlet lee el nivel actual y renderiza coincidencia.rutas[nivel + 1] dentro de un NivelContext con nivel + 1.",
    "Si el element de una ruta es undefined, usa <Outlet /> en su lugar.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [historial, clic, matcher, router];
