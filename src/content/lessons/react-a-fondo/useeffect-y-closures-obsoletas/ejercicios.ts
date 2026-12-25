import type { ExerciseDef } from "@/content/types";

/** Temporizadores falsos que comparten los tests de closures: se instalan y se restauran en cada test. */
const TEMPORIZADORES = `
function instalarTemporizadores() {
  const activos = new Map<number, () => void>();
  let siguiente = 0;
  let creados = 0;
  const g = globalThis as unknown as Record<string, unknown>;
  const original = { si: g.setInterval, ci: g.clearInterval };
  g.setInterval = (fn: () => void) => {
    siguiente += 1;
    creados += 1;
    activos.set(siguiente, fn);
    return siguiente;
  };
  g.clearInterval = (id: number) => {
    activos.delete(id);
  };
  return {
    tick: () => [...activos.values()].forEach((fn) => fn()),
    activos: () => activos.size,
    creados: () => creados,
    restaurar() {
      g.setInterval = original.si;
      g.clearInterval = original.ci;
    },
  };
}
`;

/** Closure obsoleta: un intervalo que se queda con el estado y las props del primer render. */
const contador: ExerciseDef = {
  id: "react-closures-contador-intervalo",
  title: "El contador que se queda en 1",
  language: "tsx",
  concepts: ["react.stale-closures"],
  instructions:
    "`Contador` suma `paso` al total cada segundo, pero se queda atascado en `Total: 1`: el efecto tiene `[]` como dependencias y su callback ve para siempre el `total` del primer render (y el `paso` inicial). Arréglalo respetando el linter de React (sin comentarios `eslint-disable`): (1) cada tick debe sumar el `paso` actual al total real; (2) NO se puede crear un intervalo nuevo en cada tick (con tres ticks seguidos solo debe haberse llamado una vez a `setInterval`); (3) si cambia `paso`, puede recrearse el intervalo, pero nunca debe haber más de uno activo; (4) al desmontar no debe quedar ninguno activo.",
  starter: {
    "/contador.tsx": `import { useEffect, useState } from "react";

export function Contador({ paso }: { paso: number }) {
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTotal(total + paso);
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <p>Total: {total}</p>;
}
`,
  },
  tests: {
    "/contador.test.tsx": `import { StrictMode } from "react";
import { render, act } from "learnreact/dom";
import { Contador } from "./contador";
${TEMPORIZADORES}
test("suma el paso en cada tick, con un único intervalo", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Contador paso={1} />);
    for (let i = 0; i < 3; i++) await act(async () => t.tick());
    expect(view.text()).toBe("Total: 3");
    expect(t.creados()).toBe(1);
    expect(t.activos()).toBe(1);
    await view.unmount();
  } finally {
    t.restaurar();
  }
});

test("si cambia el paso, los siguientes ticks usan el paso nuevo y no se acumulan intervalos", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Contador paso={1} />);
    await act(async () => t.tick());
    await act(async () => t.tick());
    await view.rerender(<Contador paso={5} />);
    expect(t.activos()).toBe(1);
    await act(async () => t.tick());
    expect(view.text()).toBe("Total: 7");
    expect(t.activos()).toBe(1);
    await view.unmount();
  } finally {
    t.restaurar();
  }
});

test("al desmontar no queda ningún intervalo activo", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Contador paso={2} />);
    await view.unmount();
    expect(t.activos()).toBe(0);
  } finally {
    t.restaurar();
  }
});

test("bajo StrictMode queda un solo intervalo y la cuenta es correcta", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(
      <StrictMode>
        <Contador paso={1} />
      </StrictMode>,
    );
    expect(t.activos()).toBe(1);
    for (let i = 0; i < 4; i++) await act(async () => t.tick());
    expect(view.text()).toBe("Total: 4");
    await view.unmount();
    expect(t.activos()).toBe(0);
  } finally {
    t.restaurar();
  }
});

test("no se silencia el linter", () => {
  expect(studentFiles()["/contador.tsx"]).not.toMatch(/eslint-disable/);
});
`,
  },
  solution: {
    "/contador.tsx": `import { useEffect, useState } from "react";

export function Contador({ paso }: { paso: number }) {
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setTotal((t) => t + paso);
    }, 1000);
    return () => clearInterval(id);
  }, [paso]);

  return <p>Total: {total}</p>;
}
`,
  },
  hints: [
    "El callback del intervalo se creó en un render concreto y recuerda los valores de ESE render. Puedes evitar depender de `total` si le dices a React cómo calcular el siguiente valor a partir del anterior.",
    "`paso` sí se lee dentro del efecto, así que forma parte de sus dependencias: el efecto se vuelve a sincronizar solo cuando cambia.",
  ],
};

/** useEffect: sincronizar con un sistema externo (document.title) y devolver lo que se tomó prestado. */
const titulo: ExerciseDef = {
  id: "react-useeffect-titulo-con-limpieza",
  title: "El título de la pestaña que no vuelve",
  language: "tsx",
  concepts: ["react.useeffect"],
  instructions:
    "`Pendientes` muestra el número de tareas pendientes en el título de la pestaña, pero lo sobrescribe y no lo devuelve. Escribe el efecto para que: (1) mientras esté montado, `document.title` sea `(N) ` seguido del título que había cuando el efecto empezó a sincronizar (por ejemplo `(3) DevBoard`), (2) al cambiar `pendientes` se actualice a `(M) DevBoard` sin acumular prefijos, (3) al desmontar se restaure el título original, y (4) solo se vuelva a sincronizar cuando `pendientes` cambie (declara las dependencias correctas).",
  starter: {
    "/pendientes.tsx": `import { useEffect } from "react";

export function Pendientes({ pendientes }: { pendientes: number }) {
  useEffect(() => {
    document.title = "(" + pendientes + ") Bandeja";
  }, [pendientes]);

  return <p>Pendientes: {pendientes}</p>;
}
`,
  },
  tests: {
    "/pendientes.test.tsx": `import { StrictMode } from "react";
import { render } from "learnreact/dom";
import { Pendientes } from "./pendientes";

beforeEach(async () => {
  await render(<span />); // instala el mini DOM (en un proceso nuevo aún no existe \`document\`)
  document.title = "DevBoard";
});

test("antepone el contador al título existente", async () => {
  const view = await render(<Pendientes pendientes={3} />);
  expect(document.title).toBe("(3) DevBoard");
  await view.unmount();
});

test("al cambiar el número se actualiza sin acumular prefijos", async () => {
  const view = await render(<Pendientes pendientes={3} />);
  await view.rerender(<Pendientes pendientes={4} />);
  expect(document.title).toBe("(4) DevBoard");
  await view.rerender(<Pendientes pendientes={0} />);
  expect(document.title).toBe("(0) DevBoard");
  await view.unmount();
});

test("al desmontar se restaura el título original", async () => {
  const view = await render(<Pendientes pendientes={3} />);
  await view.rerender(<Pendientes pendientes={5} />);
  await view.unmount();
  expect(document.title).toBe("DevBoard");
});

test("bajo StrictMode no queda el título corrupto", async () => {
  const view = await render(
    <StrictMode>
      <Pendientes pendientes={2} />
    </StrictMode>,
  );
  expect(document.title).toBe("(2) DevBoard");
  await view.unmount();
  expect(document.title).toBe("DevBoard");
});

test("usa el título que haya en ese momento, no uno fijo", async () => {
  document.title = "Otra página";
  const view = await render(<Pendientes pendientes={7} />);
  expect(document.title).toBe("(7) Otra página");
  await view.unmount();
  expect(document.title).toBe("Otra página");
});

test("un re-render con el mismo número no vuelve a tocar el título", async () => {
  const view = await render(<Pendientes pendientes={3} />);
  document.title = "Cambiado por otro";
  await view.rerender(<Pendientes pendientes={3} />);
  expect(document.title).toBe("Cambiado por otro");
  await view.unmount();
});
`,
  },
  solution: {
    "/pendientes.tsx": `import { useEffect } from "react";

export function Pendientes({ pendientes }: { pendientes: number }) {
  useEffect(() => {
    const anterior = document.title;
    document.title = "(" + pendientes + ") " + anterior;
    return () => {
      document.title = anterior;
    };
  }, [pendientes]);

  return <p>Pendientes: {pendientes}</p>;
}
`,
  },
  hints: [
    "El efecto toma prestado `document.title`: guarda el valor que había al empezar y devuélvelo en la función de limpieza.",
    "Si cada ejecución parte de un título ya restaurado, nunca se acumulan prefijos.",
  ],
};

/** Closure obsoleta sin recrear el efecto: leer siempre lo último sin re-sincronizar. */
const autoguardado: ExerciseDef = {
  id: "react-closures-autoguardado",
  title: "Autoguardado con lo último que escribiste",
  language: "tsx",
  concepts: ["react.stale-closures"],
  instructions:
    "`Autoguardado` llama a `onGuardar(texto)` cada 2 segundos, pero guarda siempre el texto del primer render (y la primera versión de `onGuardar`). No vale poner `texto` en las dependencias, porque recrearía el intervalo con cada tecla y, escribiendo seguido, nunca llegaría a guardar. Haz que: (1) cada tick llame a la ÚLTIMA versión de `onGuardar` con el ÚLTIMO `texto`; (2) el intervalo se cree una sola vez durante la vida del componente (aunque cambien `texto` y `onGuardar`); (3) al desmontar se limpie. Sin `eslint-disable`.",
  starter: {
    "/autoguardado.tsx": `import { useEffect } from "react";

export function Autoguardado({
  texto,
  onGuardar,
}: {
  texto: string;
  onGuardar: (texto: string) => void;
}) {
  useEffect(() => {
    const id = setInterval(() => onGuardar(texto), 2000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <p>{texto.length} caracteres</p>;
}
`,
  },
  tests: {
    "/autoguardado.test.tsx": `import { render, act } from "learnreact/dom";
import { Autoguardado } from "./autoguardado";
${TEMPORIZADORES}
test("cada tick guarda el último texto con la última versión de onGuardar", async () => {
  const t = instalarTemporizadores();
  try {
    const guardados: string[] = [];
    const vieja = (x: string) => guardados.push("vieja:" + x);
    const nueva = (x: string) => guardados.push("nueva:" + x);
    const view = await render(<Autoguardado texto="a" onGuardar={vieja} />);
    await view.rerender(<Autoguardado texto="ab" onGuardar={vieja} />);
    await view.rerender(<Autoguardado texto="abc" onGuardar={nueva} />);
    await act(async () => t.tick());
    expect(guardados).toEqual(["nueva:abc"]);
    await view.rerender(<Autoguardado texto="abcd" onGuardar={nueva} />);
    await act(async () => t.tick());
    expect(guardados).toEqual(["nueva:abc", "nueva:abcd"]);
    await view.unmount();
  } finally {
    t.restaurar();
  }
});

test("el intervalo se crea una sola vez aunque cambien las props", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Autoguardado texto="a" onGuardar={() => {}} />);
    await view.rerender(<Autoguardado texto="ab" onGuardar={() => {}} />);
    await view.rerender(<Autoguardado texto="abc" onGuardar={() => {}} />);
    expect(t.creados()).toBe(1);
    expect(t.activos()).toBe(1);
    await view.unmount();
  } finally {
    t.restaurar();
  }
});

test("al desmontar no queda ningún intervalo", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Autoguardado texto="a" onGuardar={() => {}} />);
    await view.unmount();
    expect(t.activos()).toBe(0);
  } finally {
    t.restaurar();
  }
});

test("sigue mostrando el recuento y no silencia el linter", async () => {
  const t = instalarTemporizadores();
  try {
    const view = await render(<Autoguardado texto="hola" onGuardar={() => {}} />);
    expect(view.text()).toBe("4 caracteres");
    await view.unmount();
  } finally {
    t.restaurar();
  }
  expect(studentFiles()["/autoguardado.tsx"]).not.toMatch(/eslint-disable/);
});
`,
  },
  solution: {
    "/autoguardado.tsx": `import { useEffect, useEffectEvent } from "react";

export function Autoguardado({
  texto,
  onGuardar,
}: {
  texto: string;
  onGuardar: (texto: string) => void;
}) {
  const guardar = useEffectEvent(() => onGuardar(texto));

  useEffect(() => {
    const id = setInterval(() => guardar(), 2000);
    return () => clearInterval(id);
  }, []);

  return <p>{texto.length} caracteres</p>;
}
`,
  },
  hints: [
    "Hay dos formas válidas: un Effect Event (`useEffectEvent`, solo se llama desde dentro del efecto y no va en las dependencias) o una ref que se actualiza en cada render.",
    "Si usas una ref, actualízala en un efecto (no durante el render) y léela dentro del callback del intervalo.",
  ],
};

/** useEffect: cuándo se vuelve a ejecutar. Modelo con tipos de la comparación de dependencias. */
const dependencias: ExerciseDef = {
  id: "react-useeffect-comparar-dependencias",
  title: "¿Se vuelve a ejecutar el efecto?",
  language: "ts",
  concepts: ["react.useeffect"],
  instructions:
    "Modelo simplificado (no es el código de React) de cómo decide React si un efecto debe volver a ejecutarse. Implementa `debeEjecutarse(anteriores, nuevas)`: devuelve `true` si (a) `anteriores` es `undefined` (el efecto aún no se ha ejecutado), (b) `nuevas` es `undefined` (efecto sin array de dependencias: corre tras cada commit), (c) los arrays tienen distinta longitud, o (d) algún par de dependencias en la misma posición es distinto según `Object.is`. En cualquier otro caso, `false`. Tipos: ambos parámetros son `readonly unknown[] | undefined` y devuelve `boolean`. No uses `any`: los tests lo rechazan y comprueban con el compilador que llamar con un número es un error TS2345.",
  starter: {
    "/dependencias.ts": `export function debeEjecutarse(
  anteriores: readonly unknown[] | undefined,
  nuevas: readonly unknown[] | undefined,
): boolean {
  return false;
}
`,
  },
  tests: {
    "/dependencias.test.ts": `import { debeEjecutarse } from "./dependencias";

describe("comportamiento", () => {
  test("la primera vez siempre se ejecuta", () => {
    expect(debeEjecutarse(undefined, [])).toBe(true);
    expect(debeEjecutarse(undefined, [1, 2])).toBe(true);
  });

  test("sin array de dependencias se ejecuta en cada commit", () => {
    expect(debeEjecutarse([1], undefined)).toBe(true);
    expect(debeEjecutarse(undefined, undefined)).toBe(true);
  });

  test("con array vacío no se vuelve a ejecutar", () => {
    expect(debeEjecutarse([], [])).toBe(false);
  });

  test("valores primitivos iguales: no se ejecuta; distintos: sí", () => {
    expect(debeEjecutarse(["a", 1, true], ["a", 1, true])).toBe(false);
    expect(debeEjecutarse(["a", 1, true], ["a", 2, true])).toBe(true);
  });

  test("los objetos se comparan por referencia", () => {
    const o = { id: 1 };
    expect(debeEjecutarse([o], [o])).toBe(false);
    expect(debeEjecutarse([{ id: 1 }], [{ id: 1 }])).toBe(true);
  });

  test("usa Object.is: NaN es igual a NaN y 0 distinto de -0", () => {
    expect(debeEjecutarse([NaN], [NaN])).toBe(false);
    expect(debeEjecutarse([0], [-0])).toBe(true);
  });

  test("distinta longitud o un cambio en cualquier posición", () => {
    expect(debeEjecutarse([1], [1, 2])).toBe(true);
    expect(debeEjecutarse([1, 2, 3], [1, 9, 3])).toBe(true);
    expect(debeEjecutarse([1, undefined], [1, undefined])).toBe(false);
  });
});

describe("tipos", () => {
  test("compila en modo estricto", async () => {
    await expectNoTypeErrors(studentFiles());
  });

  test("no usa any", () => {
    expect(studentFiles()["/dependencias.ts"]).not.toMatch(/\\bany\\b/);
  });

  test("rechaza un número como array de dependencias (TS2345)", async () => {
    await expectTypeError(
      { ...studentFiles(), "/uso.ts": 'import { debeEjecutarse } from "./dependencias";\\ndebeEjecutarse(5, []);\\n' },
      2345,
    );
  });

  test("devuelve boolean (no se puede asignar a string: TS2322)", async () => {
    await expectTypeError(
      { ...studentFiles(), "/uso.ts": 'import { debeEjecutarse } from "./dependencias";\\nconst r: string = debeEjecutarse([], []);\\n' },
      2322,
    );
  });

  test("acepta arrays de solo lectura y undefined", async () => {
    await expectNoTypeErrors({
      ...studentFiles(),
      "/uso.ts": 'import { debeEjecutarse } from "./dependencias";\\nconst a = [1, "x"] as const;\\nexport const r: boolean = debeEjecutarse(a, undefined) && debeEjecutarse(undefined, a);\\n',
    });
  });
});
`,
  },
  solution: {
    "/dependencias.ts": `export function debeEjecutarse(
  anteriores: readonly unknown[] | undefined,
  nuevas: readonly unknown[] | undefined,
): boolean {
  if (anteriores === undefined || nuevas === undefined) return true;
  if (anteriores.length !== nuevas.length) return true;
  return nuevas.some((dependencia, i) => !Object.is(dependencia, anteriores[i]));
}
`,
  },
  hints: [
    "Recorre las dependencias nuevas y compara cada una con la de la misma posición usando `Object.is`, no `===`.",
    "Los dos casos con `undefined` se resuelven antes de mirar el contenido de los arrays.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [contador, titulo, autoguardado, dependencias];
