# Auditoría cruzada de contenido (lote F, 136 lecciones)

Rama `claude/auditoria-contenido-1798400000`, apilada sobre `claude/lote-f-m21-m26-1798300000`.
Fecha de la auditoría: 2026-12-27.

## Qué se leyó (con WebFetch, no de memoria)

- React: CHANGELOG (fechas y citas de 16.0, 16.3, 16.6, 16.8, 18.0, 19.0), guía de actualización a
  React 19, blog de React 19, referencias de `StrictMode`, `use`, `Suspense`, `Children`,
  `useEffectEvent`, `useEffect`, `use client`, `use server`, `server-functions` y la guía
  "Synchronizing with Effects".
- TypeScript: manual de narrowing, enums, funciones genéricas, notas de 2.3, 4.9 (`satisfies`),
  5.4 (narrowing en closures), 5.8 y la página de `erasableSyntaxOnly`.
- MDN: `setTimeout` (throttling, anidación), Baseline de `prefers-color-scheme`, `light-dark()`,
  `@layer`, subgrid, `@property`, `container-type`, `toSorted`, `Temporal`, glosario de `Throttle`.
- Otros: artículo HOPL "JavaScript: The First 20 Years" (PDF completo), V8 `fast-async`, ESLint
  `no-return-await`, web.dev (INP, evolución de CLS), post de Vercel sobre CVE-2025-29927, errata de
  WCAG 2.1, blog de Kent C. Dodds (testing trophy), Wikipedia (TDD) y adr.github.io (Nygard 2011).
- Comprobación mecánica: los 577 enlaces únicos a react.dev, MDN, typescriptlang.org y nextjs.org
  de los `sources`; los enlaces internos `/modulos/<carpeta>/<slug>` (ninguno roto ni hacia un
  módulo posterior); y la coherencia de versiones (React 19.3, Next 16.4.6, TS 5.9.3, Node 22).

## Qué se corrigió

1. 10 enlaces de MDN en `/es/` devolvían 404 (Promise.allSettled/any, unhandledrejection,
   focusin, storage_event, IntersectionObserver, ResizeObserver, replaceChildren, XSS,
   Lazy_loading): pasados a `/en-US/`, verificados con 200.
2. `strings-numeros-fechas`: el texto de Temporal ("a fecha de octubre de 2026... no es Baseline,
   Firefox 139+, Chrome 144+") estaba desactualizado. MDN la marca ahora Baseline 2026 "newly
   available" desde diciembre de 2026. Se reescribió sin números de versión por navegador.
3. `formularios-y-accesibilidad`: se eliminó la fecha "hasta mayo de 2021" sobre el umbral 0,03928 de
   WCAG (la errata de WCAG 2.1 que lo cambia consta con fecha 2022-02-22); queda como errata editorial
   sin fecha.
4. `tests-de-accesibilidad-y-tdd`: Beck "popularizó" TDD; se añade que él mismo habla de haber
   "redescubierto" la técnica (no inventado).
5. `reconciliacion-y-strictmode`: se quitó "es lo que React necesita para funciones futuras" (la doc
   consultada solo dice que comprueba que salir y volver no rompe el código).
6. `genericos-y-utility-types`: los valores por defecto de parámetros de tipo se atribuían al
   "manual"; son de las notas de TypeScript 2.3 (se corrige y se añade la fuente).
7. `uniones-y-narrowing`: "El manual lo define así" pasa a "lo describe" (es paráfrasis, no cita).
8. Pregunta `trans-diferido-con-suspense`: se aclara que `buscar` cachea la promesa (si no, el
   código del enunciado bucla con `use`).
9. Género: "un Server Function" a "una Server Function" (orms-y-autenticacion).

## Verificado y fiel (sin cambios)

Citas y afirmaciones de `Children` (count 2, opaco), `useEffectEvent` (reglas), `use` (caché,
`.then`, try/catch, condicional), `Suspense` (fallback que suspende, estado de renders suspendidos,
granularidad), StrictMode (doble render, ciclo extra de efectos y refs, no en raíz, DevTools atenúa
logs, useMemo/useCallback reutilizan en React 19), fechas de React 16.0/16.3/16.6/16.8/18.0/19.0,
lista de tipos serializables, Server Functions vs Actions, CVE-2025-29927, narrowing 5.4,
`satisfies` 4.9, `erasableSyntaxOnly` (incluye `<T>x`), enums/const enum, throttling de timers,
await 3 a 1 ticks, `no-return-await`, historia de JS (diez días, "404"/vacío, `==` en JS 1.2,
`||` estilo Perl en ES1), Baseline de `@layer`, subgrid, container-type, light-dark, color-scheme,
`@property`, `toSorted`, INP/CLS/ventanas de sesión, trofeo de Dodds (2018), Nygard 2011,
Harel 1987.

## Sin verificar o con reservas

- Landin 1964 (closure), Codd 1970, Fielding 2000, Huffman 1954 ("race"), GraphQL 2012/2015, retirada
  de Records & Tuples en 2025, React "presentado en 2013": no se contrastaron con fuente primaria
  en esta pasada (son hechos ampliamente documentados; Huffman es el más débil).
- Versiones de navegador de otras afirmaciones de compatibilidad no listadas arriba y la compatibilidad
  de `react-router` con "React 19.2.7".
- Citas de la guía de Next.js se apoyan en las pruebas locales de cada lección; no se releyeron
  `node_modules/next/dist/docs` salvo la sección de Data Security (POST directo a Server Actions).
- Las 972 preguntas "opcion" no se releyeron una a una: se revisaron por muestreo las de
  transiciones/Actions, Dodds y varias de Next; solo la de `useDeferredValue`+Suspense necesitó aclaración.
- Los fragmentos de las guías de Next.js y la prueba del número de renders de React Hook Form no se
  reejecutaron.
