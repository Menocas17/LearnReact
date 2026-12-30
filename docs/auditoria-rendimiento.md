# Auditoría de rendimiento

Medido sobre `pnpm build` + `next start` (AUTH_MODE=local, Next 16.4.6, Turbopack) con Chromium headless
(`--no-sandbox`), emulación móvil (412x823), CPU 4x más lenta, sin throttling de red (localhost), mediana de
7 ejecuciones, 3 s de espera tras `load`. LCP/CLS/FCP vienen de `PerformanceObserver`; TBT es la suma de
`duration - 50 ms` de las long tasks (aproximación, no es Lighthouse). Los bytes salen de `resource timing`
(`decodedBodySize` = sin comprimir; `transferSize` = en red, con gzip de `next start`).

## Resultados antes / después

| Página | JS sin comprimir | JS transferido | Peticiones JS | TBT | LCP | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| Inicio `/` | 488 KB (sin cambio) | 149 KB (sin cambio) | 9 | 120 -> 122 ms (ruido) | 172 -> 188 ms (ruido) | 0 |
| Mapa `/mapa` | 488 KB (sin cambio) | 149 KB (sin cambio) | 9 | 115 -> 143 ms (ruido) | 160 -> 168 ms (ruido) | 0 |
| Lección con 7 ejercicios (`js-profundo/prototipos-y-clases`) | 1141 KB -> 501 KB | 367 KB -> 154 KB | 12 -> 10 | 393 -> 193 ms | 1032 -> 1116 ms (sin cambio apreciable) | 0 |

Inicio y mapa no cambian (el arreglo solo afecta a páginas con ejercicios); las diferencias de LCP/TBT ahí
son variación entre ejecuciones. El LCP de la lección es un párrafo del texto (el elemento de 97 KB de área),
dominado por la CPU de hidratación con el throttling 4x; sin throttling fue 440 ms.

## Qué se cambió

- `src/components/lesson/exercise-client.tsx`: Sandpack/CodeMirror ya se importaban con `dynamic(..., { ssr: false })`,
  pero se descargaban y ejecutaban al hidratar la página aunque el ejercicio estuviera muy abajo. Ahora el editor
  se monta solo cuando el ejercicio está a menos de 600 px del viewport (`IntersectionObserver`); mientras tanto
  se muestra el mismo placeholder de altura fija (CLS 0).
  Las respuestas siguen sin enviarse al navegador (la solución sigue pidiéndose con la Server Action `revealSolution`).

## Hallazgos sin cambios (ya correctos)

- Build: 114 páginas estáticas/PPR; las 19 lecciones existentes (no 136: ese número no coincide con el repo, que tiene 19 `leccion.mdx`) y los módulos se prerenderizan con `generateStaticParams`.
  Tiempo de `pnpm build`: ~35 s.
- Base de JS compartido por ruta: ~487 KB sin comprimir (~149 KB gzip; React, Next, nav). `/login` 521 KB,
  `/modulos/[modulo]/[leccion]` 500 KB tras el cambio (512 KB antes), `/diagnostico` 496 KB, `/bugs/[bug]` 495 KB.
- Shiki se ejecuta solo en servidor y `highlight()` usa `"use cache"` + `cacheLife("max")`; no llega JS de Shiki al cliente.
- MDX se compila en build; no hay runtime de MDX en el cliente.
- Datos de usuario (`getCurrentUser`) dentro de `<Suspense>`; `params` leído en un hijo dentro de `<Suspense>`; el
  currículo y las lecciones son módulos estáticos (no hay consultas a BD en lo determinista).
- Fuentes: `next/font/google` (Geist, Geist Mono) autoalojadas; no hay imágenes `<img>` pesadas.
- Sandpack ya estaba fuera del bundle inicial: el chunk grande (~649 KB, ~213 KB gzip) solo se carga en páginas con ejercicios.

## Pendiente (riesgo medio, no se hizo)

- Sandpack se usa solo como editor (`SandpackCodeEditor`); sustituirlo por CodeMirror directo o un `<textarea>`
  eliminaría ~500 KB sin comprimir en lecciones, pero cambia el comportamiento del editor: requiere pruebas de usabilidad.
- `"use cache"` solo se usa en `highlight()` y `/diagnostico`. Las páginas de lección ya son PPR, pero medir si
  `cacheLife` explícito en `getLessonHeadings` aporta algo requiere profiling del servidor (no medido aquí).
- Medición con Lighthouse real no disponible en el entorno; las cifras de TBT son una aproximación con long tasks.
- Presupuesto de bundles en CI (p. ej. leer `.next/diagnostics/route-bundle-stats.json`) para detectar regresiones.
