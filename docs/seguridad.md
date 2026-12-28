# Seguridad

Estado actual: plataforma personal (un usuario, login GitHub restringido a `ALLOWED_EMAILS`).
Este documento resume el modelo de amenazas y qué falta antes de abrir el registro.

## Modelo de amenazas

- Hoy: un único usuario autorizado ejecuta su propio código en su navegador. Los riesgos son bajos.
- Con registro abierto: cada alumno es un actor no confiable. Lo que cambia: código pegado de
  terceros en el runner, abuso de Server Actions (coste de BD) y falseo del propio progreso.

## Qué está cubierto

- Autorización: todas las acciones usan `getCurrentUser()`; las escrituras usan el `user.id` de la
  sesión, nunca un id enviado por el cliente. Entrada validada con Zod.
- Las respuestas correctas y las soluciones no viajan al navegador hasta que se piden (`gradeAnswer`, `revealSolution`).
- Auth: `AUTH_MODE=local` solo fuera de producción (o en producción sin `DATABASE_URL`) y nunca
  en Vercel (`VERCEL` fuerza `github`). Solo entran emails verificados y permitidos.
  `BETTER_AUTH_URL` fija `baseURL` y `trustedOrigins`.
- Cabeceras (`next.config.ts`): `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy` restrictiva y HSTS (solo producción).
- CSP en modo enforcing en producción (`Content-Security-Policy`) y Report-Only en desarrollo (ver abajo).
- Tope de 500 respuestas de lección por usuario y día (`answerLessonQuestion`); el marcador es un
  upsert y el diagnóstico ya deduplica por run.
- CI con `permissions: contents: read`. Dependencias: `better-auth` >= 1.7.32; overrides de `vite`
  y `cross-spawn` (solo dev).

## Runner de tests aislado (M1, resuelto)

El código del alumno ya no se ejecuta en el origen de la app. `runInWorker`
(`src/lib/test-runner/client.ts`) crea un iframe `sandbox="allow-scripts"` **sin**
`allow-same-origin` (origen opaco, `"null"`) con un `srcdoc` mínimo que solo reenvía mensajes; dentro,
un Web Worker creado desde un blob ejecuta el código. Consecuencias:

- No ve cookies, `localStorage` ni el DOM de la app, y sus `fetch` salen **sin credenciales**
  (una petición al origen de la app ni siquiera lleva la cookie de sesión; las rutas relativas no
  resuelven porque la base es un blob).
- El timeout duro se mantiene: al vencer, la página elimina el iframe (y con él el worker).
- Protocolo por `postMessage`: la página solo acepta mensajes con `event.source === iframe.contentWindow`,
  `event.origin === "null"` y forma validada (`parseRunResult`); el iframe solo acepta los que vienen de
  su `window.parent`. El iframe no puede hacer `fetch` al origen de la app (CORS), así que la página
  le entrega el código del worker, el compilador de TypeScript (`/runner/typescript.js`) y los
  `lib.*.d.ts` (`/ts-libs/*`) bajo demanda. Todo eso es público; las soluciones siguen sin llegar al
  navegador salvo `revealSolution`.
- El worker (`public/runner/worker.js`) y el compilador se generan con `scripts/build-runner.mjs`
  (esbuild, IIFE autocontenido; se ejecuta en `predev`, `prebuild` y `test:e2e`; `public/runner/` está
  en `.gitignore`). Usa React en modo desarrollo porque `learnreact/dom` necesita `React.act`.
- Cobertura: `e2e/runner-aislado.spec.ts` (JS, TS con tipos, React, bucle infinito, y que el código del
  alumno no recibe la cookie de sesión ni ve `document`/`localStorage`).

Limitaciones que quedan: el alumno aún puede hacer peticiones **sin credenciales** (a `'self'` por
la CSP heredada y, hoy en Report-Only, a cualquier sitio), p. ej. para consumir recursos públicos;
y un worker en bucle infinito consume CPU hasta que vence el timeout (15 s). Ninguna da acceso a la
sesión. Un dominio aparte para el runner endurecería además el aislamiento de proceso.

## CSP (enforcing en producción)

`next.config.ts` publica la política como `Content-Security-Policy` cuando `NODE_ENV=production` y como
`Content-Security-Policy-Report-Only` en desarrollo (Next dev necesita `unsafe-eval` y websockets de
HMR, por eso solo en dev se añaden `'unsafe-eval'` y `ws:`/`wss:`).

La política es estática (`script-src 'unsafe-inline'`) porque el esquema con nonce obliga a
renderizar todo dinámicamente, incompatible con Cache Components. Se verificó con `next build` +
`next start` y Chromium escuchando `securitypolicyviolation` y la consola: inicio, login, mapa,
módulo, lección con vídeo de YouTube y ejercicio JS, ejercicio TS, ejercicio React, bug,
diagnóstico y progreso. Resultado: cero violaciones y sin cambios necesarios en la política. El
e2e `e2e/csp.spec.ts` lo comprueba contra un build de producción (cabecera enforcing, sin
Report-Only, sin `unsafe-eval`, sin violaciones y con los tests de los ejercicios ejecutándose).

No verificado en navegador: el avatar de `avatars.githubusercontent.com` (login con GitHub real).
`blob:` sigue siendo necesario en `worker-src` (el worker del runner se crea desde un blob). Con el
runner ya aislado, queda por revisar si se puede retirar de `script-src`.

## Antes de abrir el registro

1. Runner aislado y CSP enforcing: hecho (ver arriba).
2. Rate limit real (Vercel WAF o Upstash); el de Better Auth es en memoria por instancia.
3. Verificar el progreso en servidor: `recordExercisePassed`, `revealSolution` y `completeLesson`
   confían en el cliente (integridad, no seguridad; relevante si hay ranking o funciones de pago).
4. Fijar a SHA las acciones de GitHub Actions (no se pudo resolver sin acceso a la API) y activar Dependabot.
5. Política de privacidad y borrado de datos (la sesión guarda IP y user-agent).
6. Dev tooling con avisos moderados pendientes (esbuild/minimatch/semver transitivos de
   `drizzle-kit` y `eslint-config-next`): requieren saltos mayores.
