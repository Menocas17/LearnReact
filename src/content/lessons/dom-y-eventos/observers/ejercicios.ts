import type { ExerciseDef } from "@/content/types";
import { miniDom } from "@/content/bugs/mini-dom";

/**
 * Los tests usan un mini DOM y un observer falso inyectado: en el Web Worker no existen
 * IntersectionObserver, ResizeObserver ni MutationObserver.
 */
const dom = { "/mini-dom.js": miniDom };

/** Fake compartido por los tests: guarda el callback y permite simular avisos del navegador. */
const FAKE = `export function crearFake() {
  class FakeObserver {
    static instancias = [];
    constructor(callback, opciones) {
      this.callback = callback;
      this.opciones = opciones;
      this.observados = new Set();
      this.opcionesObserve = new Map();
      this.desconectado = false;
      FakeObserver.instancias.push(this);
    }
    observe(elemento, opciones) {
      this.observados.add(elemento);
      this.opcionesObserve.set(elemento, opciones);
    }
    unobserve(elemento) {
      this.observados.delete(elemento);
    }
    disconnect() {
      this.observados.clear();
      this.desconectado = true;
    }
    takeRecords() {
      return [];
    }
    disparar(entradas) {
      return this.callback(entradas, this);
    }
  }
  return FakeObserver;
}
`;

const cargaPerezosa: ExerciseDef = {
  id: "observers-carga-perezosa",
  title: "Carga perezosa de imágenes",
  concepts: ["dom.observadores"],
  instructions:
    "cargaPerezosa(raiz, Observer = IntersectionObserver) debe crear un observer con rootMargin: \"200px\" y observar cada elemento de la raíz que tenga data-src (raiz.querySelectorAll(\"[data-src]\")). Cuando una entrada llegue con isIntersecting: true, copia imagen.dataset.src a imagen.src y deja de observarla con observer.unobserve. Las entradas con isIntersecting: false no hacen nada. El callback recibe un lote, así que recórrelo entero. Devuelve el observer. Ahora el código carga todas las imágenes de golpe, sin esperar a que se vean.",
  starter: {
    "/carga.js": `export function cargaPerezosa(raiz, Observer = IntersectionObserver) {
  const observer = new Observer(() => {});
  for (const imagen of raiz.querySelectorAll("[data-src]")) {
    imagen.src = imagen.dataset.src;
  }
  return observer;
}
`,
  },
  tests: {
    ...dom,
    "/fake.js": FAKE,
    "/carga.test.js": `import { h } from "./mini-dom";
import { crearFake } from "./fake";
import { cargaPerezosa } from "./carga";

function crear() {
  const a = h("img", { dataset: { src: "a.jpg" } });
  const b = h("img", { dataset: { src: "b.jpg" } });
  const logo = h("img", {});
  const raiz = h("main", {}, a, logo, b);
  return { a, b, logo, raiz };
}

describe("cargaPerezosa", () => {
  test("observa solo las imágenes con data-src y no las carga todavía", () => {
    const Fake = crearFake();
    const { a, b, logo, raiz } = crear();
    cargaPerezosa(raiz, Fake);
    const observer = Fake.instancias[0];
    expect([...observer.observados]).toEqual([a, b]);
    expect(logo.src).toBeUndefined();
    expect(a.src).toBeUndefined();
    expect(b.src).toBeUndefined();
  });

  test("usa un rootMargin de 200px", () => {
    const Fake = crearFake();
    const { raiz } = crear();
    cargaPerezosa(raiz, Fake);
    expect(Fake.instancias[0].opciones).toMatchObject({ rootMargin: "200px" });
  });

  test("al entrar en pantalla pone el src y deja de observar", () => {
    const Fake = crearFake();
    const { a, b, raiz } = crear();
    cargaPerezosa(raiz, Fake);
    const observer = Fake.instancias[0];
    observer.disparar([{ target: a, isIntersecting: true }]);
    expect(a.src).toBe("a.jpg");
    expect(b.src).toBeUndefined();
    expect(observer.observados.has(a)).toBe(false);
    expect(observer.observados.has(b)).toBe(true);
  });

  test("ignora las entradas que no intersectan", () => {
    const Fake = crearFake();
    const { a, raiz } = crear();
    cargaPerezosa(raiz, Fake);
    const observer = Fake.instancias[0];
    observer.disparar([{ target: a, isIntersecting: false }]);
    expect(a.src).toBeUndefined();
    expect(observer.observados.has(a)).toBe(true);
  });

  test("procesa un lote con varias entradas", () => {
    const Fake = crearFake();
    const { a, b, raiz } = crear();
    cargaPerezosa(raiz, Fake);
    const observer = Fake.instancias[0];
    observer.disparar([
      { target: a, isIntersecting: false },
      { target: b, isIntersecting: true },
    ]);
    expect(a.src).toBeUndefined();
    expect(b.src).toBe("b.jpg");
  });

  test("devuelve el observer creado", () => {
    const Fake = crearFake();
    const { raiz } = crear();
    expect(cargaPerezosa(raiz, Fake)).toBe(Fake.instancias[0]);
  });
});
`,
  },
  solution: {
    "/carga.js": `export function cargaPerezosa(raiz, Observer = IntersectionObserver) {
  const observer = new Observer(
    (entradas) => {
      for (const entrada of entradas) {
        if (!entrada.isIntersecting) continue;
        const imagen = entrada.target;
        imagen.src = imagen.dataset.src;
        observer.unobserve(imagen);
      }
    },
    { rootMargin: "200px" },
  );
  for (const imagen of raiz.querySelectorAll("[data-src]")) {
    observer.observe(imagen);
  }
  return observer;
}
`,
  },
  hints: [
    "El callback recibe (entradas, observer): un array de entradas, cada una con target e isIntersecting. Recórrelo con un for...of.",
    "El segundo argumento del constructor es el objeto de opciones: { rootMargin: \"200px\" }.",
    "Después de cargar una imagen ya no te interesa: observer.unobserve(imagen) evita avisos inútiles.",
  ],
};

const scrollInfinito: ExerciseDef = {
  id: "observers-scroll-infinito",
  title: "Scroll infinito con centinela y guarda",
  concepts: ["dom.observadores", "dom.eventos"],
  instructions:
    "scrollInfinito(centinela, cargarPagina, Observer = IntersectionObserver) observa el elemento centinela del final de la lista. Cuando una entrada del lote tenga isIntersecting: true, llama a cargarPagina() (devuelve una promesa de true si quedan más páginas o false si no). Mientras una página se está cargando, ignora los avisos nuevos: no se piden páginas en paralelo, y la guarda debe liberarse al terminar. Si cargarPagina resuelve false, desconecta el observer. Devuelve una función que desconecte el observer. Ahora cada aviso pide una página, aunque la anterior no haya terminado, y nunca se desconecta.",
  starter: {
    "/infinito.js": `export function scrollInfinito(centinela, cargarPagina, Observer = IntersectionObserver) {
  const observer = new Observer(async (entradas) => {
    if (entradas.some((entrada) => entrada.isIntersecting)) {
      await cargarPagina();
    }
  });
  observer.observe(centinela);
  return () => {};
}
`,
  },
  tests: {
    ...dom,
    "/fake.js": FAKE,
    "/infinito.test.js": `import { h } from "./mini-dom";
import { crearFake } from "./fake";
import { scrollInfinito } from "./infinito";

const visible = (target) => [{ target, isIntersecting: true }];
const oculto = (target) => [{ target, isIntersecting: false }];

function paginaManual() {
  const llamadas = { n: 0 };
  let resolver;
  const cargar = () => {
    llamadas.n++;
    return new Promise((resolve) => {
      resolver = resolve;
    });
  };
  return { llamadas, cargar, resolver: (valor) => resolver(valor) };
}

describe("scrollInfinito", () => {
  test("observa el centinela", () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    scrollInfinito(centinela, async () => true, Fake);
    expect(Fake.instancias).toHaveLength(1);
    expect(Fake.instancias[0].observados.has(centinela)).toBe(true);
  });

  test("pide una página cuando el centinela se ve", async () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const { llamadas, cargar, resolver } = paginaManual();
    scrollInfinito(centinela, cargar, Fake);
    const pendiente = Fake.instancias[0].disparar(visible(centinela));
    expect(llamadas.n).toBe(1);
    resolver(true);
    await pendiente;
  });

  test("no pide nada si el centinela no está a la vista", () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const { llamadas, cargar } = paginaManual();
    scrollInfinito(centinela, cargar, Fake);
    Fake.instancias[0].disparar(oculto(centinela));
    expect(llamadas.n).toBe(0);
  });

  test("no pide páginas en paralelo", async () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const { llamadas, cargar, resolver } = paginaManual();
    scrollInfinito(centinela, cargar, Fake);
    const observer = Fake.instancias[0];
    const primera = observer.disparar(visible(centinela));
    observer.disparar(visible(centinela));
    observer.disparar(visible(centinela));
    expect(llamadas.n).toBe(1);
    resolver(true);
    await primera;
  });

  test("libera la guarda al terminar y permite pedir la siguiente", async () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const { llamadas, cargar, resolver } = paginaManual();
    scrollInfinito(centinela, cargar, Fake);
    const observer = Fake.instancias[0];
    const primera = observer.disparar(visible(centinela));
    resolver(true);
    await primera;
    expect(observer.desconectado).toBe(false);
    const segunda = observer.disparar(visible(centinela));
    expect(llamadas.n).toBe(2);
    resolver(true);
    await segunda;
  });

  test("se desconecta cuando ya no quedan páginas", async () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const { cargar, resolver } = paginaManual();
    scrollInfinito(centinela, cargar, Fake);
    const observer = Fake.instancias[0];
    const ultima = observer.disparar(visible(centinela));
    resolver(false);
    await ultima;
    expect(observer.desconectado).toBe(true);
  });

  test("devuelve una función de limpieza que desconecta", () => {
    const Fake = crearFake();
    const centinela = h("div", {});
    const limpiar = scrollInfinito(centinela, async () => true, Fake);
    expect(typeof limpiar).toBe("function");
    limpiar();
    expect(Fake.instancias[0].desconectado).toBe(true);
  });
});
`,
  },
  solution: {
    "/infinito.js": `export function scrollInfinito(centinela, cargarPagina, Observer = IntersectionObserver) {
  let cargando = false;
  const observer = new Observer(async (entradas) => {
    if (cargando) return;
    if (!entradas.some((entrada) => entrada.isIntersecting)) return;
    cargando = true;
    try {
      const hayMas = await cargarPagina();
      if (!hayMas) observer.disconnect();
    } finally {
      cargando = false;
    }
  });
  observer.observe(centinela);
  return () => observer.disconnect();
}
`,
  },
  hints: [
    "Necesitas una variable (let cargando = false) que recuerde si hay una página en camino.",
    "Activa la guarda justo antes de llamar a cargarPagina y libérala en un finally para que se libere aunque la carga falle.",
    "Dentro del callback puedes usar la constante observer: cuando se ejecuta, ya está creada.",
  ],
};

const observarTamano: ExerciseDef = {
  id: "observers-observar-tamano",
  title: "Observar el ancho de un panel y limpiar",
  concepts: ["dom.observadores"],
  instructions:
    "observarTamano(elemento, alCambiar, Observer = ResizeObserver) observa el elemento y, por cada lote de entradas, llama una sola vez a alCambiar con el ancho redondeado (Math.round) de la última entrada: entrada.contentRect.width. Devuelve la función de limpieza que desconecta el observer, como la que devolverías en un useEffect. Ahora no devuelve ninguna limpieza y llama a alCambiar una vez por entrada.",
  starter: {
    "/tamano.js": `export function observarTamano(elemento, alCambiar, Observer = ResizeObserver) {
  const observer = new Observer((entradas) => {
    for (const entrada of entradas) {
      alCambiar(Math.round(entrada.contentRect.width));
    }
  });
  observer.observe(elemento);
}
`,
  },
  tests: {
    ...dom,
    "/fake.js": FAKE,
    "/tamano.test.js": `import { h } from "./mini-dom";
import { crearFake } from "./fake";
import { observarTamano } from "./tamano";

const entrada = (target, width) => ({ target, contentRect: { width, height: 100 } });

describe("observarTamano", () => {
  test("observa el elemento", () => {
    const Fake = crearFake();
    const panel = h("div", {});
    observarTamano(panel, () => {}, Fake);
    expect(Fake.instancias[0].observados.has(panel)).toBe(true);
  });

  test("avisa del ancho redondeado", () => {
    const Fake = crearFake();
    const panel = h("div", {});
    const anchos = [];
    observarTamano(panel, (ancho) => anchos.push(ancho), Fake);
    Fake.instancias[0].disparar([entrada(panel, 300.4)]);
    Fake.instancias[0].disparar([entrada(panel, 480.6)]);
    expect(anchos).toEqual([300, 481]);
  });

  test("con un lote de varias entradas avisa solo una vez, con la última", () => {
    const Fake = crearFake();
    const panel = h("div", {});
    const anchos = [];
    observarTamano(panel, (ancho) => anchos.push(ancho), Fake);
    Fake.instancias[0].disparar([entrada(panel, 300), entrada(panel, 410), entrada(panel, 520)]);
    expect(anchos).toEqual([520]);
  });

  test("devuelve una limpieza que desconecta el observer", () => {
    const Fake = crearFake();
    const panel = h("div", {});
    const limpiar = observarTamano(panel, () => {}, Fake);
    expect(typeof limpiar).toBe("function");
    expect(Fake.instancias[0].desconectado).toBe(false);
    limpiar();
    expect(Fake.instancias[0].desconectado).toBe(true);
    expect(Fake.instancias[0].observados.size).toBe(0);
  });

  test("montar, limpiar y volver a montar deja un solo observer vivo", () => {
    const Fake = crearFake();
    const panel = h("div", {});
    const limpiarPrimero = observarTamano(panel, () => {}, Fake);
    limpiarPrimero();
    observarTamano(panel, () => {}, Fake);
    const vivos = Fake.instancias.filter((observer) => !observer.desconectado);
    expect(vivos).toHaveLength(1);
  });
});
`,
  },
  solution: {
    "/tamano.js": `export function observarTamano(elemento, alCambiar, Observer = ResizeObserver) {
  const observer = new Observer((entradas) => {
    const ultima = entradas[entradas.length - 1];
    alCambiar(Math.round(ultima.contentRect.width));
  });
  observer.observe(elemento);
  return () => observer.disconnect();
}
`,
  },
  hints: [
    "Un lote puede traer varias entradas del mismo elemento: te interesa la última, entradas[entradas.length - 1] o entradas.at(-1).",
    "La limpieza es una función que llama a observer.disconnect(); devuélvela al final.",
  ],
};

const vigilarLista: ExerciseDef = {
  id: "observers-vigilar-lista",
  title: "Enterarse de los elementos añadidos a una lista",
  concepts: ["dom.observadores"],
  instructions:
    "vigilarLista(lista, alAnadir, Observer = MutationObserver) crea un observer que vigila los hijos directos de la lista (observe(lista, { childList: true })). Por cada lote de registros, llama una sola vez a alAnadir con un array con el textContent de todos los nodos añadidos (record.addedNodes de los registros de tipo \"childList\"), en orden. Si el lote no añade nada (por ejemplo, solo elimina nodos), no llames a alAnadir. Devuelve una función de limpieza que haga takeRecords() y después disconnect(). Ahora observa los atributos y no limpia.",
  starter: {
    "/vigilar.js": `export function vigilarLista(lista, alAnadir, Observer = MutationObserver) {
  const observer = new Observer((registros) => {
    alAnadir(registros.map((registro) => registro.type));
  });
  observer.observe(lista, { attributes: true });
}
`,
  },
  tests: {
    ...dom,
    "/fake.js": FAKE,
    "/vigilar.test.js": `import { h } from "./mini-dom";
import { crearFake } from "./fake";
import { vigilarLista } from "./vigilar";

const anadidos = (...nodos) => ({ type: "childList", addedNodes: nodos, removedNodes: [] });
const quitados = (...nodos) => ({ type: "childList", addedNodes: [], removedNodes: nodos });

describe("vigilarLista", () => {
  test("observa la lista con childList y sin subtree", () => {
    const Fake = crearFake();
    const lista = h("ul", {});
    vigilarLista(lista, () => {}, Fake);
    const observer = Fake.instancias[0];
    expect(observer.observados.has(lista)).toBe(true);
    const opciones = observer.opcionesObserve.get(lista);
    expect(opciones).toMatchObject({ childList: true });
    expect(opciones.subtree).toBeFalsy();
  });

  test("avisa de los textos añadidos, en orden y en una sola llamada por lote", () => {
    const Fake = crearFake();
    const lista = h("ul", {});
    const llamadas = [];
    vigilarLista(lista, (textos) => llamadas.push(textos), Fake);
    Fake.instancias[0].disparar([
      anadidos(h("li", { text: "uno" })),
      anadidos(h("li", { text: "dos" }), h("li", { text: "tres" })),
    ]);
    expect(llamadas).toEqual([["uno", "dos", "tres"]]);
  });

  test("no avisa si el lote no añade nada", () => {
    const Fake = crearFake();
    const lista = h("ul", {});
    const llamadas = [];
    vigilarLista(lista, (textos) => llamadas.push(textos), Fake);
    Fake.instancias[0].disparar([quitados(h("li", { text: "viejo" }))]);
    Fake.instancias[0].disparar([{ type: "attributes", addedNodes: [], removedNodes: [] }]);
    expect(llamadas).toHaveLength(0);
  });

  test("la limpieza desconecta el observer", () => {
    const Fake = crearFake();
    const lista = h("ul", {});
    const limpiar = vigilarLista(lista, () => {}, Fake);
    expect(typeof limpiar).toBe("function");
    limpiar();
    expect(Fake.instancias[0].desconectado).toBe(true);
  });
});
`,
  },
  solution: {
    "/vigilar.js": `export function vigilarLista(lista, alAnadir, Observer = MutationObserver) {
  const observer = new Observer((registros) => {
    const textos = [];
    for (const registro of registros) {
      if (registro.type !== "childList") continue;
      for (const nodo of registro.addedNodes) textos.push(nodo.textContent);
    }
    if (textos.length > 0) alAnadir(textos);
  });
  observer.observe(lista, { childList: true });
  return () => {
    observer.takeRecords();
    observer.disconnect();
  };
}
`,
  },
  hints: [
    "Cada registro tiene type y, si es de childList, addedNodes: una colección que puedes recorrer con for...of.",
    "Acumula los textos de todo el lote en un array y llama a alAnadir una sola vez al final, solo si el array no está vacío.",
    "observer.observe(lista, { childList: true }) y devuelve () => { observer.takeRecords(); observer.disconnect(); }.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [cargaPerezosa, scrollInfinito, observarTamano, vigilarLista];
