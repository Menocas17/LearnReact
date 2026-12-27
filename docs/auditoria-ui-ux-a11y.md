# Auditoría UI/UX y accesibilidad (tercera pasada)

Base: lote F (m21–m26, 136 lecciones). App compilada (`pnpm build && pnpm start`, `AUTH_MODE=local`),
Chromium con Playwright y axe-core 4.14 (etiquetas wcag2a/2aa/21a/21aa/22aa y best-practice).

## Alcance

- Axe en claro y oscuro, móvil (390 px) y escritorio (1280 px): inicio, login, mapa, progreso,
  diagnóstico, bugs, página de módulo y 14 lecciones representativas de m21–m26 y anteriores.
- Barrido de contraste y desborde en las 136 lecciones, claro y oscuro, en móvil.
- Solo teclado: orden de tabulación, enlace "Saltar al contenido", foco visible, índice lateral
  sticky, editor de ejercicios (Esc/Tab), foco tras ejecutar tests.
- Tamaños de toque y desbordes horizontales en móvil.
- Capturas antes/después en `docs/auditoria-ui-ux-a11y-capturas/`.

## Hallazgos

| # | Sev. | Hallazgo | Estado |
|---|------|----------|--------|
| 1 | Alta | Barra inferior móvil con 5 enlaces en `grid-cols-4`: "Progreso" caía a una segunda fila (113 px de alto) y tapaba contenido. | Arreglado (`grid-cols-5`) |
| 2 | Alta | El botón "Marcar aquí" (z-20, `bottom-4`) quedaba oculto detrás de la barra inferior móvil (z-30). | Arreglado (sube sobre la barra en móvil) |
| 3 | Alta | Desborde horizontal en móvil (hasta +71 px) en 4 lecciones (`prefetch-suspense-y-ssr`, `modelo-mental-y-jsx`, `msw-y-e2e-con-playwright`, `testing-library-y-tests-asincronos`): el `<fieldset>` de las preguntas tiene `min-width: min-content`. | Arreglado (`min-w-0`) |
| 4 | Media | Contraste insuficiente en bloques de código (Shiki claro: comentarios 4,45, rojo 4,22, verde 4,27, naranja 3,22; oscuro: comentarios 3,46). | Arreglado (overrides en `globals.css`) |
| 5 | Media | Contraste insuficiente en el editor Sandpack: pestañas (3,94 y 4,46), comentarios/definiciones en claro (2,8), comentarios/estáticos en oscuro (3,8–3,96). | Arreglado (overrides CSS) |
| 6 | Media | Enlaces dentro de párrafos sin subrayado (solo `hover`) y a 2,5:1 de contraste con el texto en oscuro (`link-in-text-block`). | Arreglado (subrayado permanente) |
| 7 | Media | Las tarjetas de lección de la página de módulo quitaban el outline del enlace y solo cambiaban el fondo al enfocar (indicador de foco insuficiente). | Arreglado (anillo `focus-within`) |
| 8 | Media | "Saltar al contenido" movía la vista pero no el foco (`<main>` no era enfocable). | Arreglado (`tabIndex={-1}` en `main`) |
| 9 | Baja | `<th>` vacío en la esquina de tablas cruzadas (`empty-table-header`). | Arreglado en `mdx-components.tsx` (celda vacía como `<td>`) |
| 10 | Baja | Enlaces de migas de pan de 18 px de alto en móvil. | Arreglado (`py-1.5`, ~30 px) |
| 11 | Media | `nested-interactive`: cada pestaña de Sandpack es `div[role=tab]` con un `<button>` dentro. Es markup de la librería (`@codesandbox/sandpack-react`). | Pendiente: requiere actualizar/parchear Sandpack o sustituir el editor |
| 12 | Baja | Radios de las preguntas de 20x20 px; el área pulsable es la etiqueta completa (min-h-12), así que cumple WCAG 2.5.8. | Sin cambios |
| 13 | Baja | Tablas desplazables con `tabIndex=0` pero sin nombre accesible. Axe no lo marca; podrían llevar `role="region"` y `aria-label`. | Pendiente |
| 14 | Baja | No hay diálogos ni modales en la app (la prueba de Esc no aplica). Dentro del editor de Sandpack, Esc libera el foco del editor y Tab sigue al botón "Ejecutar tests". | Correcto |

## Comprobaciones sin hallazgos

- Landmarks, orden de encabezados, `lang="es"`, nombres accesibles y viewport: sin violaciones.
- El índice lateral de la lección (xl) permanece visible al hacer scroll (sticky, `top-20`).
- Tab order coherente: skip link, cabecera, navegación, migas, contenido; foco visible en todos los
  elementos probados (`outline: auto`).
- Sin desbordes horizontales en inicio, mapa, progreso, módulos y lecciones de m21–m26 en 390 px tras el arreglo 3;
  código y tablas largas se desplazan dentro de su contenedor.

## Verificación

- `pnpm check`: exit 0. `PW_CHROMIUM_PATH=/opt/pw-browsers/chromium pnpm test:e2e`: 2/2.
- Axe tras los arreglos: la única violación restante en las 136 lecciones es la nº 11 (Sandpack).
