/**
 * Código del runner de tests que se ejecuta DENTRO de Nodebox (Node en el navegador).
 *
 * Sandpack no incluye `SandpackTests` para el entorno "node", así que este script hace
 * de mini Jest/Vitest: transforma los módulos ES a CommonJS, ejecuta los archivos
 * `*.test.js` con `describe`/`test`/`expect` globales y escribe una línea JSON por
 * test con el prefijo `@@RESULT `. El navegador las lee de la salida estándar.
 *
 * Se mantiene como cadena (y no como import) porque Nodebox solo ve los archivos del
 * proyecto virtual. Está escrito en JS CommonJS plano, sin dependencias.
 */
export const RUNNER_SOURCE = String.raw`
"use strict";
const fs = require("fs");
const path = require("path");
const PREFIX = "@@RESULT ";
const emit = (o) => process.stdout.write(PREFIX + JSON.stringify(o) + "\n");

// Nodebox ignora el segundo argumento (reviver) de JSON.parse: se implementa aquí según la especificación.
const nativeParse = JSON.parse;
JSON.parse = function (text, reviver) {
  const value = nativeParse(text);
  if (typeof reviver !== "function") return value;
  const walk = (holder, key) => {
    const val = holder[key];
    if (val !== null && typeof val === "object") {
      for (const k of Array.isArray(val) ? val.keys() : Object.keys(val)) {
        const next = walk(val, String(k));
        if (next === undefined) delete val[k];
        else val[k] = next;
      }
    }
    return reviver.call(holder, key, val);
  };
  return walk({ "": value }, "");
};

// ---------- ESM -> CJS (formas simples, suficientes para los ejercicios) ----------
function transform(src) {
  const names = [];
  let out = src;
  out = out.replace(/^[ \t]*import\s+([^;]*?)\s+from\s+["']([^"']+)["'];?[ \t]*$/gm, (_, spec, from) => {
    const mod = "require(" + JSON.stringify(from) + ")";
    spec = spec.trim();
    const parts = [];
    const ns = spec.match(/\*\s+as\s+(\w+)/);
    if (ns) parts.push("const " + ns[1] + " = " + mod + ";");
    const named = spec.match(/\{([^}]*)\}/);
    if (named) parts.push("const {" + named[1].replace(/\s+as\s+/g, ": ") + "} = " + mod + ";");
    const def = spec.replace(/\{[^}]*\}/, "").replace(/\*\s+as\s+\w+/, "").replace(/,/g, "").trim();
    if (def) parts.push("const " + def + " = __interop(" + mod + ");");
    return parts.join(" ");
  });
  out = out.replace(/^[ \t]*import\s+["']([^"']+)["'];?[ \t]*$/gm, (_, from) => "require(" + JSON.stringify(from) + ");");
  out = out.replace(/^[ \t]*export\s+default\s+/gm, "exports.default = ");
  out = out.replace(/^[ \t]*export\s+(async\s+function\*?|function\*?|class|const|let|var)\s+(\w+)/gm, (_, kw, name) => {
    names.push(name);
    return kw + " " + name;
  });
  out = out.replace(/^[ \t]*export\s*\{([^}]*)\};?[ \t]*$/gm, (_, list) => {
    list.split(",").map((s) => s.trim()).filter(Boolean).forEach((item) => {
      const m = item.match(/^(\w+)(?:\s+as\s+(\w+))?$/);
      if (m) names.push(m[2] ? m[1] + ":" + m[2] : m[1]);
    });
    return "";
  });
  const tail = names.map((n) => {
    const [local, exported] = n.split(":");
    return "Object.defineProperty(exports," + JSON.stringify(exported || local) + ",{enumerable:true,get:()=>" + local + "});";
  }).join("\n");
  return out + "\n" + tail;
}

const cache = new Map();
function resolveFile(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const c of [base, base + ".js", base + ".mjs", base + ".cjs", base + ".json", path.join(base, "index.js")]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) return c;
  }
  throw new Error("No se encuentra el módulo '" + spec + "' (importado desde " + path.basename(from) + ")");
}
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  const mod = { exports: {} };
  cache.set(file, mod);
  const code = transform(fs.readFileSync(file, "utf8"));
  const localRequire = (spec) => (spec.startsWith(".") ? load(resolveFile(file, spec)) : require(spec));
  const fn = new Function("exports", "require", "module", "__filename", "__dirname", "__interop", code);
  fn(mod.exports, localRequire, mod, file, path.dirname(file), (m) => (m && m.default !== undefined ? m.default : m));
  return mod.exports;
}

// ---------- expect ----------
const isObj = (v) => v !== null && typeof v === "object";
function equals(a, b, strictUndef) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || !isObj(a) || !isObj(b)) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b) && !(Array.isArray(a) && Array.isArray(b))) return false;
  if (a instanceof Date) return a.getTime() === b.getTime() || (isNaN(a) && isNaN(b));
  if (a instanceof RegExp) return String(a) === String(b);
  if (a instanceof Map) return a.size === b.size && [...a].every(([k, v]) => b.has(k) && equals(v, b.get(k)));
  if (a instanceof Set) return a.size === b.size && [...a].every((v) => b.has(v));
  if (Array.isArray(a) && a.length !== b.length) return false;
  const ka = Object.keys(a).filter((k) => strictUndef || a[k] !== undefined);
  const kb = Object.keys(b).filter((k) => strictUndef || b[k] !== undefined);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && equals(a[k], b[k], strictUndef));
}
function subset(actual, expected) {
  if (!isObj(expected) || !isObj(actual)) return equals(actual, expected);
  return Object.keys(expected).every((k) => k in actual && subset(actual[k], expected[k]));
}
function show(v) {
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "bigint") return v + "n";
  if (typeof v === "function") return "[Function " + (v.name || "anonymous") + "]";
  if (typeof v === "symbol") return String(v);
  try {
    const s = JSON.stringify(v, (_, x) => (typeof x === "bigint" ? x + "n" : x === undefined ? "__undef" : x));
    return s === undefined ? String(v) : s.replace(/"__undef"/g, "undefined");
  } catch { return String(v); }
}
function expect(actual) {
  const make = (neg) => {
    const check = (pass, msg) => {
      if (neg ? pass : !pass) throw new Error((neg ? "No se esperaba: " : "") + msg);
    };
    const m = {
      toBe: (e) => check(Object.is(actual, e), "se esperaba " + show(e) + " pero se recibió " + show(actual)),
      toEqual: (e) => check(equals(actual, e, false), "se esperaba " + show(e) + " pero se recibió " + show(actual)),
      toStrictEqual: (e) => check(equals(actual, e, true), "se esperaba " + show(e) + " pero se recibió " + show(actual)),
      toBeNull: () => check(actual === null, "se esperaba null pero se recibió " + show(actual)),
      toBeUndefined: () => check(actual === undefined, "se esperaba undefined pero se recibió " + show(actual)),
      toBeDefined: () => check(actual !== undefined, "se esperaba un valor definido"),
      toBeTruthy: () => check(!!actual, show(actual) + " debería ser truthy"),
      toBeFalsy: () => check(!actual, show(actual) + " debería ser falsy"),
      toBeNaN: () => check(Number.isNaN(actual), "se esperaba NaN pero se recibió " + show(actual)),
      toBeGreaterThan: (e) => check(actual > e, show(actual) + " debería ser mayor que " + show(e)),
      toBeLessThan: (e) => check(actual < e, show(actual) + " debería ser menor que " + show(e)),
      toBeCloseTo: (e, d = 2) => check(Math.abs(actual - e) < Math.pow(10, -d) / 2, "se esperaba ≈" + show(e) + " pero se recibió " + show(actual)),
      toBeInstanceOf: (C) => check(actual instanceof C, show(actual) + " debería ser instancia de " + (C && C.name)),
      toHaveLength: (n) => check(actual != null && actual.length === n, "se esperaba longitud " + n + " pero se recibió " + (actual == null ? show(actual) : actual.length)),
      toContain: (e) => check(actual != null && (typeof actual === "string" ? actual.includes(e) : [...actual].includes(e)), show(actual) + " debería contener " + show(e)),
      toMatch: (re) => check(typeof re === "string" ? String(actual).includes(re) : re.test(actual), show(actual) + " debería coincidir con " + String(re)),
      toHaveProperty: (key, ...rest) => {
        const keys = Array.isArray(key) ? key : String(key).split(".");
        let cur = actual, ok = true;
        for (const k of keys) { if (cur != null && Object(cur) === cur && k in cur) cur = cur[k]; else { ok = false; break; } }
        if (rest.length) ok = ok && equals(cur, rest[0], false);
        check(ok, "se esperaba la propiedad " + keys.join(".") + (rest.length ? " = " + show(rest[0]) : ""));
      },
      toMatchObject: (e) => check(subset(actual, e), "se esperaba que " + show(actual) + " contuviera " + show(e)),
      toThrow: (e) => {
        let threw = false, err;
        try { actual(); } catch (x) { threw = true; err = x; }
        let ok = threw;
        if (threw && e !== undefined) {
          if (typeof e === "string") ok = String(err && err.message).includes(e);
          else if (e instanceof RegExp) ok = e.test(String(err && err.message));
          else if (typeof e === "function") ok = err instanceof e;
        }
        check(ok, threw ? "lanzó un error distinto: " + show(err && err.message) : "se esperaba que lanzara un error");
      },
    };
    return m;
  };
  const api = make(false);
  api.not = make(true);
  return api;
}

// ---------- describe / test ----------
const root = { name: "", children: [], tests: [], before: [] };
let current = root;
const describe = (name, fn) => {
  const node = { name, children: [], tests: [], before: [] };
  current.children.push(node);
  const prev = current; current = node;
  try { fn(); } finally { current = prev; }
};
const test = (name, fn) => { current.tests.push({ name, fn }); };
test.skip = () => {};
describe.skip = () => {};
const beforeEach = (fn) => { current.before.push(fn); };
Object.assign(globalThis, { describe, test, it: test, expect, beforeEach });

async function run(node, path, hooks, file) {
  const allHooks = hooks.concat(node.before);
  for (const t of node.tests) {
    const full = path.concat(t.name);
    try {
      for (const h of allHooks) await h();
      await Promise.race([
        Promise.resolve(t.fn()),
        new Promise((_, rej) => setTimeout(() => rej(new Error("Tiempo agotado (¿bucle infinito?)")), 5000)),
      ]);
      emit({ file, name: full, status: "pass" });
    } catch (e) {
      emit({ file, name: full, status: "fail", error: String((e && e.message) || e) });
    }
  }
  for (const c of node.children) await run(c, path.concat(c.name), allHooks, file);
}

const dir = process.cwd();
function listFiles() {
  const files = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      if (f === "node_modules" || f.startsWith(".")) continue;
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (/\.[cm]?jsx?$|\.json$/.test(f)) files.push(p);
    }
  })(dir);
  return files.sort();
}
const snapshot = () => listFiles().map((f) => f + "\0" + fs.readFileSync(f, "utf8")).join("\u0001");

async function runAll() {
  cache.clear();
  emit({ start: true });
  for (const file of listFiles().filter((f) => /\.test\.[cm]?js$/.test(f))) {
    const rel = "/" + path.relative(dir, file);
    current = root; root.children = []; root.tests = []; root.before = [];
    try {
      load(file);
    } catch (e) {
      emit({ file: rel, name: ["(archivo)"], status: "error", error: String((e && e.message) || e) });
      continue;
    }
    await run(root, [], [], rel);
  }
  emit({ done: true });
}

// El proceso se queda vivo: Sandpack solo escribe los cambios del editor en el
// sistema de archivos mientras el shell está "running". Se sondea cada 300 ms.
let last = null;
let busy = false;
setInterval(async () => {
  if (busy) return;
  let snap;
  try { snap = snapshot(); } catch { return; }
  if (snap === last) return;
  last = snap;
  busy = true;
  try { await runAll(); } catch (e) { emit({ fatal: String((e && e.message) || e) }); }
  busy = false;
}, 300);
`;
