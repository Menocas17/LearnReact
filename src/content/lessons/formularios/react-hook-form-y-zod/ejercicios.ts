import type { ExerciseDef } from "@/content/types";

const miniForm: ExerciseDef = {
  id: "rhf-mini-form",
  title: "register sin re-renders",
  language: "tsx",
  concepts: ["forms.rhf"],
  instructions:
    "Simplificación propia de React Hook Form (no está en el sandbox). Implementa `useMiniForm(defaults)` en `/use-mini-form.ts`, un hook que devuelve `{ register, handleSubmit, getValues }` y NO usa estado de React para los valores: los campos son no controlados y el valor se lee del DOM cuando hace falta. `register(name)` devuelve `{ name, defaultValue, ref }`, donde `defaultValue` es `defaults[name]` y `ref` es una función que guarda (o quita, si recibe `null`) el elemento del campo. `getValues()` devuelve un objeto `{ [name]: elemento.value }` con el valor ACTUAL de cada campo registrado. `handleSubmit(onValid)` devuelve un manejador de `submit` que llama a `preventDefault()` y a `onValid(getValues())`. Escribir en un campo no debe volver a renderizar el componente que usa el hook.",
  starter: {
    "/use-mini-form.ts": `import { useState } from "react";

export function useMiniForm<T extends Record<string, string>>(defaults: T) {
  // Versión "controlada": cada pulsación cambia el estado y vuelve a renderizar todo el formulario
  const [values, setValues] = useState<Record<string, string>>({ ...defaults });

  function register(name: keyof T & string) {
    return {
      name,
      value: values[name],
      onChange: (e: { target: { value: string } }) => setValues((v) => ({ ...v, [name]: e.target.value })),
    };
  }

  function getValues() {
    return values;
  }

  function handleSubmit(onValid: (v: Record<string, string>) => void) {
    return (e: { preventDefault(): void }) => {
      e.preventDefault();
      onValid(getValues());
    };
  }

  return { register, handleSubmit, getValues };
}
`,
  },
  tests: {
    "/use-mini-form.test.tsx": `import { render } from "learnreact/dom";
import { useMiniForm } from "./use-mini-form";

let renders = 0;
function Formulario({ onSend }: { onSend: (v: Record<string, string>) => void }) {
  renders++;
  const { register, handleSubmit } = useMiniForm({ nombre: "", email: "ana@ejemplo.com" });
  return (
    <form onSubmit={handleSubmit(onSend)}>
      <input id="nombre" {...register("nombre")} />
      <input id="email" {...register("email")} />
      <button>Enviar</button>
    </form>
  );
}

beforeEach(() => {
  renders = 0;
});

describe("useMiniForm", () => {
  test("register conecta el valor inicial con defaultValue", async () => {
    const view = await render(<Formulario onSend={() => {}} />);
    expect(view.value("#nombre")).toBe("");
    expect(view.value("#email")).toBe("ana@ejemplo.com");
  });

  test("escribir en los campos NO vuelve a renderizar el componente", async () => {
    const view = await render(<Formulario onSend={() => {}} />);
    const antes = renders;
    await view.type("#nombre", "A");
    await view.type("#nombre", "Ana");
    await view.type("#email", "ana@x.com");
    expect(renders).toBe(antes);
  });

  test("handleSubmit entrega los valores actuales leídos del DOM", async () => {
    const enviados: Record<string, string>[] = [];
    const view = await render(<Formulario onSend={(v) => enviados.push(v)} />);
    await view.type("#nombre", "Ana");
    await view.type("#email", "ana@x.com");
    await view.click("button");
    expect(enviados).toEqual([{ nombre: "Ana", email: "ana@x.com" }]);
  });

  test("los campos que no se tocan conservan su valor inicial", async () => {
    const enviados: Record<string, string>[] = [];
    const view = await render(<Formulario onSend={(v) => enviados.push(v)} />);
    await view.type("#nombre", "Luis");
    await view.click("button");
    expect(enviados[0]).toEqual({ nombre: "Luis", email: "ana@ejemplo.com" });
  });

  test("handleSubmit evita el envío nativo del formulario", async () => {
    const view = await render(<Formulario onSend={() => {}} />);
    expect(await view.submit("form")).toBe(true);
  });

  test("lo escrito sobrevive a un re-render del padre", async () => {
    const enviados: Record<string, string>[] = [];
    const onSend = (v: Record<string, string>) => enviados.push(v);
    const view = await render(<Formulario onSend={onSend} />);
    await view.type("#nombre", "Marta");
    await view.rerender(<Formulario onSend={onSend} />);
    expect(view.value("#nombre")).toBe("Marta");
    await view.click("button");
    expect(enviados[0].nombre).toBe("Marta");
  });
});
`,
  },
  solution: {
    "/use-mini-form.ts": `import { useRef } from "react";

export function useMiniForm<T extends Record<string, string>>(defaults: T) {
  const campos = useRef(new Map<string, { value: string }>());
  const inicial = useRef(defaults);

  function register(name: keyof T & string) {
    return {
      name,
      defaultValue: inicial.current[name],
      ref: (el: { value: string } | null) => {
        if (el) campos.current.set(name, el);
        else campos.current.delete(name);
      },
    };
  }

  function getValues() {
    const valores: Record<string, string> = {};
    for (const [name, el] of campos.current) valores[name] = el.value;
    return valores;
  }

  function handleSubmit(onValid: (v: Record<string, string>) => void) {
    return (e: { preventDefault(): void }) => {
      e.preventDefault();
      onValid(getValues());
    };
  }

  return { register, handleSubmit, getValues };
}
`,
  },
  hints: [
    "Guarda los elementos en un `Map` dentro de un `useRef`: cambiar un ref no vuelve a renderizar.",
    "`ref` recibe el elemento al montarse y `null` al desmontarse.",
    "Quita `value` y `onChange` de `register`: el input pasa a ser no controlado, con `defaultValue`.",
  ],
};

const debeValidar: ExerciseDef = {
  id: "rhf-cuando-validar",
  title: "mode y reValidateMode",
  concepts: ["forms.rhf"],
  instructions:
    "Modelo propio de las reglas de validación de React Hook Form 7 (los nombres y el comportamiento son los de la doc de `useForm` y los comprobamos ejecutando la librería). Implementa `debeValidar(opciones, evento, estado)` en `/validacion.js`. `opciones` es `{ mode = \"onSubmit\", reValidateMode = \"onChange\" }`; `evento` es `\"change\"`, `\"blur\"` o `\"submit\"`; `estado` es `{ enviado = false, tocado = false }` (`enviado`: ya se intentó enviar una vez; `tocado`: el campo ya perdió el foco alguna vez). Devuelve `true` si en ese caso se valida el campo. Reglas: `submit` siempre valida. `all` valida siempre con change y con blur, antes y después del primer envío (así lo hace la librería: `all` no se rige por `reValidateMode`). Para los demás modos: ANTES del primer envío manda `mode`: `onSubmit` no valida con change ni blur, `onChange` valida con change, `onBlur` con blur, y `onTouched` valida con blur y, si el campo ya estaba tocado, también con change. DESPUÉS del primer envío manda `reValidateMode`: `onChange` valida con change, `onBlur` con blur y `onSubmit` no valida con change ni blur. Un `mode` o `reValidateMode` desconocido lanza `Error(\"Modo desconocido: <valor>\")`.",
  starter: {
    "/validacion.js": `export function debeValidar({ mode = "onSubmit", reValidateMode = "onChange" } = {}, evento, { enviado = false, tocado = false } = {}) {
  // Por ahora solo se valida al enviar
  return evento === "submit";
}
`,
  },
  tests: {
    "/validacion.test.js": `import { debeValidar } from "./validacion";

const v = (opciones, evento, estado) => debeValidar(opciones, evento, estado);

describe("debeValidar antes del primer envío", () => {
  test("submit siempre valida", () => {
    for (const mode of ["onSubmit", "onChange", "onBlur", "onTouched", "all"]) {
      expect(v({ mode }, "submit")).toBe(true);
    }
  });

  test("por defecto (onSubmit) no valida al escribir ni al salir del campo", () => {
    expect(v({}, "change")).toBe(false);
    expect(v({}, "blur")).toBe(false);
  });

  test("onChange valida al escribir, no al salir del campo", () => {
    expect(v({ mode: "onChange" }, "change")).toBe(true);
    expect(v({ mode: "onChange" }, "blur")).toBe(false);
  });

  test("onBlur valida al salir del campo, no al escribir", () => {
    expect(v({ mode: "onBlur" }, "blur")).toBe(true);
    expect(v({ mode: "onBlur" }, "change")).toBe(false);
  });

  test("all valida con ambos eventos", () => {
    expect(v({ mode: "all" }, "change")).toBe(true);
    expect(v({ mode: "all" }, "blur")).toBe(true);
  });

  test("onTouched: primero blur; después también al escribir", () => {
    expect(v({ mode: "onTouched" }, "change", { tocado: false })).toBe(false);
    expect(v({ mode: "onTouched" }, "blur", { tocado: false })).toBe(true);
    expect(v({ mode: "onTouched" }, "change", { tocado: true })).toBe(true);
  });
});

describe("debeValidar después del primer envío", () => {
  test("por defecto revalida al escribir, no al salir", () => {
    expect(v({}, "change", { enviado: true })).toBe(true);
    expect(v({}, "blur", { enviado: true })).toBe(false);
  });

  test("reValidateMode manda sobre mode", () => {
    expect(v({ mode: "onChange", reValidateMode: "onBlur" }, "change", { enviado: true })).toBe(false);
    expect(v({ mode: "onChange", reValidateMode: "onBlur" }, "blur", { enviado: true })).toBe(true);
    expect(v({ mode: "onBlur", reValidateMode: "onChange" }, "change", { enviado: true })).toBe(true);
    expect(v({ mode: "onTouched", reValidateMode: "onSubmit" }, "change", { enviado: true, tocado: true })).toBe(false);
  });

  test("all valida con change y blur también después del envío, sea cual sea reValidateMode", () => {
    for (const reValidateMode of ["onChange", "onBlur", "onSubmit"]) {
      expect(v({ mode: "all", reValidateMode }, "change", { enviado: true })).toBe(true);
      expect(v({ mode: "all", reValidateMode }, "blur", { enviado: true })).toBe(true);
    }
  });

  test("submit sigue validando con cualquier reValidateMode", () => {
    expect(v({ reValidateMode: "onSubmit" }, "submit", { enviado: true })).toBe(true);
  });

  test("tocado no influye cuando manda reValidateMode", () => {
    expect(v({ mode: "onTouched", reValidateMode: "onChange" }, "change", { enviado: true, tocado: false })).toBe(true);
    expect(v({ mode: "onTouched", reValidateMode: "onBlur" }, "change", { enviado: true, tocado: true })).toBe(false);
  });
});

describe("modos desconocidos", () => {
  test("lanzan un error claro", () => {
    expect(() => v({ mode: "nunca" }, "change")).toThrow("Modo desconocido: nunca");
    expect(() => v({ reValidateMode: "all" }, "change", { enviado: true })).toThrow("Modo desconocido: all");
  });
});
`,
  },
  solution: {
    "/validacion.js": `const MODOS = ["onSubmit", "onChange", "onBlur", "onTouched", "all"];
const REVALIDAR = ["onSubmit", "onChange", "onBlur"];

export function debeValidar({ mode = "onSubmit", reValidateMode = "onChange" } = {}, evento, { enviado = false, tocado = false } = {}) {
  if (!MODOS.includes(mode)) throw new Error("Modo desconocido: " + mode);
  if (!REVALIDAR.includes(reValidateMode)) throw new Error("Modo desconocido: " + reValidateMode);
  if (evento === "submit") return true;
  if (mode === "all") return true;
  if (enviado) {
    if (reValidateMode === "onChange") return evento === "change";
    if (reValidateMode === "onBlur") return evento === "blur";
    return false;
  }
  switch (mode) {
    case "onChange":
      return evento === "change";
    case "onBlur":
      return evento === "blur";
    case "all":
      return true;
    case "onTouched":
      return evento === "blur" || tocado;
    default:
      return false;
  }
}
`,
  },
  hints: [
    "Primero valida los modos, luego trata `submit` y `all` (que siempre valida), y después decide si manda `reValidateMode` (si `enviado`) o `mode`.",
    "`onTouched` es la mezcla: `blur` siempre, `change` solo si `tocado`.",
  ],
};

const resolver: ExerciseDef = {
  id: "zod-resolver-errores",
  title: "Un resolver para un esquema",
  concepts: ["forms.zod"],
  instructions:
    "Zod no está en el sandbox, así que usas un esquema falso con la misma forma que `safeParse` de Zod 4: devuelve `{ success: true, data }` o `{ success: false, error: { issues } }`, donde cada issue es `{ path, code, message }` y `path` es un array de claves (strings) e índices (números). Implementa `crearResolver(esquema)` en `/resolver.js`: devuelve una función asíncrona `(values) => ({ values, errors })`, que es el contrato de un resolver de React Hook Form. Si el esquema acepta, devuelve `{ values: data, errors: {} }` (los datos ya transformados, no los de entrada). Si no, devuelve `{ values: {}, errors }` con los errores ANIDADOS según `path`: `path` `[\"direccion\", \"calle\"]` produce `errors.direccion.calle`, y un índice numérico produce un array (`errors.items[0].nombre`). Cada hoja es `{ type: issue.code, message: issue.message }`. Si hay varios issues en el mismo `path`, gana el primero. Un issue con `path` vacío se guarda bajo la clave `\"\"` (cadena vacía).",
  starter: {
    "/resolver.js": `export function crearResolver(esquema) {
  return async (values) => {
    const resultado = esquema.safeParse(values);
    return { values, errors: {} };
  };
}
`,
  },
  tests: {
    "/resolver.test.js": `import { crearResolver } from "./resolver";

const falla = (...issues) => ({ safeParse: () => ({ success: false, error: { issues } }) });
const acepta = (data) => ({ safeParse: () => ({ success: true, data }) });

describe("crearResolver", () => {
  test("devuelve una promesa", () => {
    expect(crearResolver(acepta({})) ({}) instanceof Promise).toBe(true);
  });

  test("si el esquema acepta, devuelve los datos de salida y ningún error", async () => {
    const r = await crearResolver(acepta({ edad: 20 }))({ edad: "20" });
    expect(r).toEqual({ values: { edad: 20 }, errors: {} });
  });

  test("si falla, values queda vacío y los errores llevan type y message", async () => {
    const r = await crearResolver(falla({ path: ["email"], code: "invalid_format", message: "Email no válido" }))({ email: "x" });
    expect(r.values).toEqual({});
    expect(r.errors).toEqual({ email: { type: "invalid_format", message: "Email no válido" } });
  });

  test("anida los errores según el path", async () => {
    const r = await crearResolver(
      falla(
        { path: ["direccion", "calle"], code: "too_small", message: "Falta la calle" },
        { path: ["direccion", "cp"], code: "invalid_format", message: "CP no válido" },
      ),
    )({});
    expect(r.errors.direccion.calle.message).toBe("Falta la calle");
    expect(r.errors.direccion.cp.message).toBe("CP no válido");
  });

  test("un índice numérico crea un array", async () => {
    const r = await crearResolver(
      falla(
        { path: ["items", 2, "nombre"], code: "too_small", message: "Nombre vacío" },
        { path: ["items", 0, "nombre"], code: "too_small", message: "Nombre vacío 0" },
      ),
    )({});
    expect(Array.isArray(r.errors.items)).toBe(true);
    expect(r.errors.items[0].nombre.message).toBe("Nombre vacío 0");
    expect(r.errors.items[1]).toBeUndefined();
    expect(r.errors.items[2].nombre.message).toBe("Nombre vacío");
  });

  test("con varios issues en el mismo path gana el primero", async () => {
    const r = await crearResolver(
      falla(
        { path: ["pass"], code: "too_small", message: "Mínimo 8" },
        { path: ["pass"], code: "invalid_format", message: "Falta un número" },
      ),
    )({});
    expect(r.errors.pass).toEqual({ type: "too_small", message: "Mínimo 8" });
  });

  test("un issue sin path (p. ej. de un refine) va bajo la clave vacía", async () => {
    const r = await crearResolver(falla({ path: [], code: "custom", message: "No coinciden" }))({});
    expect(r.errors[""]).toEqual({ type: "custom", message: "No coinciden" });
  });

  test("un refine con path apunta al campo concreto", async () => {
    const r = await crearResolver(falla({ path: ["pass2"], code: "custom", message: "No coinciden" }))({});
    expect(r.errors.pass2.message).toBe("No coinciden");
    expect(r.errors[""]).toBeUndefined();
  });

  test("no comparte objetos entre llamadas", async () => {
    const resolver = crearResolver(falla({ path: ["a", "b"], code: "x", message: "m" }));
    const r1 = await resolver({});
    const r2 = await resolver({});
    expect(r1.errors).not.toBe(r2.errors);
    expect(r1.errors.a).not.toBe(r2.errors.a);
  });
});
`,
  },
  solution: {
    "/resolver.js": `export function crearResolver(esquema) {
  return async (values) => {
    const resultado = esquema.safeParse(values);
    if (resultado.success) return { values: resultado.data, errors: {} };

    const errors = {};
    for (const issue of resultado.error.issues) {
      if (issue.path.length === 0) {
        if (!(("") in errors)) errors[""] = { type: issue.code, message: issue.message };
        continue;
      }
      let cursor = errors;
      issue.path.forEach((clave, i) => {
        const ultimo = i === issue.path.length - 1;
        if (ultimo) {
          if (!(clave in cursor)) cursor[clave] = { type: issue.code, message: issue.message };
        } else {
          if (!(clave in cursor)) cursor[clave] = typeof issue.path[i + 1] === "number" ? [] : {};
          cursor = cursor[clave];
        }
      });
    }
    return { values: {}, errors };
  };
}
`,
  },
  hints: [
    "Recorre `issue.path` manteniendo un `cursor` que desciende por `errors`, creando objetos intermedios.",
    "El contenedor intermedio es un array si la SIGUIENTE clave del path es un número.",
    "Para que gane el primer issue, no sobrescribas una hoja que ya existe.",
  ],
};

const tiposEsquema: ExerciseDef = {
  id: "zod-tipos-compartidos",
  title: "Entrada y salida de un esquema",
  language: "ts",
  concepts: ["forms.zod"],
  instructions:
    "Modelo propio de `z.input<typeof esquema>` y `z.output<typeof esquema>` (Zod no está en el sandbox). Un `Esquema<E, S>` describe un esquema que acepta valores de tipo `E` (lo que escribe el usuario, normalmente strings) y produce valores de tipo `S` (lo que recibe tu `onSubmit` o tu servidor tras transformar y aplicar defaults). En `/esquema.ts`, escribe los dos tipos auxiliares `Entrada<T>` y `Salida<T>`, que dado un `T extends Esquema<unknown, unknown>` devuelvan sus tipos `E` y `S`. Deben rechazar con un error de tipos cualquier `T` que no sea un esquema, y no puedes usar `any`.",
  starter: {
    "/esquema.ts": `/** Un esquema que acepta valores de tipo E y produce valores de tipo S. */
export interface Esquema<E, S> {
  readonly _entrada: E;
  readonly _salida: S;
  parse(valor: unknown): S;
}

// TODO: extrae E y S de un esquema
export type Entrada<T> = unknown;
export type Salida<T> = unknown;
`,
  },
  tests: {
    "/esquema.test.ts": `const preludio = \`import type { Esquema, Entrada, Salida } from "./esquema";
declare const registro: Esquema<{ email: string; edad: string }, { email: string; edad: number }>;
type Igual<A, B> = (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2) ? true : false;
\`;
const con = (codigo: string) => ({ ...studentFiles(), "/uso.ts": preludio + codigo });

test("Salida da el tipo que recibe onSubmit", async () => {
  await expectNoTypeErrors(
    con('export const ok: Igual<Salida<typeof registro>, { email: string; edad: number }> = true;'),
  );
});

test("Entrada da el tipo de lo que escribe el usuario", async () => {
  await expectNoTypeErrors(
    con('export const ok: Igual<Entrada<typeof registro>, { email: string; edad: string }> = true;'),
  );
});

test("Entrada y Salida no son el mismo tipo", async () => {
  await expectTypeError(con("export const mal: Igual<Entrada<typeof registro>, Salida<typeof registro>> = true;"), 2322);
});

test("un valor de salida no se puede construir con la edad como string", async () => {
  await expectTypeError(con('export const v: Salida<typeof registro> = { email: "a@b.co", edad: "20" };'), 2322);
});

test("un valor de entrada acepta la edad como string", async () => {
  await expectNoTypeErrors(con('export const v: Entrada<typeof registro> = { email: "a@b.co", edad: "20" };'));
});

test("solo se pueden aplicar a esquemas (TS2344)", async () => {
  await expectTypeError(con("export type X = Salida<string>;"), 2344);
  await expectTypeError(con("export type Y = Entrada<{ a: number }>;"), 2344);
});

test("sin any y compilando", async () => {
  expect(studentFiles()["/esquema.ts"]).not.toMatch(/\\bany\\b/);
  await expectNoTypeErrors(studentFiles());
});
`,
  },
  solution: {
    "/esquema.ts": `/** Un esquema que acepta valores de tipo E y produce valores de tipo S. */
export interface Esquema<E, S> {
  readonly _entrada: E;
  readonly _salida: S;
  parse(valor: unknown): S;
}

export type Entrada<T extends Esquema<unknown, unknown>> = T["_entrada"];
export type Salida<T extends Esquema<unknown, unknown>> = T["_salida"];
`,
  },
  hints: [
    "Los esquemas llevan sus tipos en propiedades: `T[\"_entrada\"]` y `T[\"_salida\"]`.",
    "Añade la restricción `T extends Esquema<unknown, unknown>` para que `Salida<string>` no compile.",
    "También valdría `T extends Esquema<infer _E, infer S> ? S : never`, pero entonces no hay error en `Salida<string>`.",
  ],
};

export const ejercicios: readonly ExerciseDef[] = [miniForm, debeValidar, resolver, tiposEsquema];
