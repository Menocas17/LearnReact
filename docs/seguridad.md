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

## Limitación conocida: el runner de tests (M1)

El código del alumno se ejecuta en un Web Worker del **mismo origen**. Un worker no ve DOM ni
cookies HttpOnly, pero `fetch("/api/auth/get-session")` desde él sí envía la cookie de sesión.
`connect-src 'self'` no lo impide (permite `/api/auth`) pero sí corta la exfiltración a terceros
cuando la CSP pase a enforcing. La solución real es ejecutar el runner con origen opaco (iframe
`sandbox="allow-scripts"` sin `allow-same-origin`) o en otro dominio. No se hizo todavía porque
un origen opaco no puede crear un Worker desde un script del origen de la app (habría que
inyectar el código del worker por `srcdoc`/blob) y mantener el timeout duro; es un cambio mayor.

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
Pendiente: retirar `blob:` de `script-src` cuando el runner esté aislado (el runner hace `import()`
de URLs blob: en un Worker del mismo origen).

## Antes de abrir el registro

1. Runner aislado (origen opaco o dominio aparte) (la CSP ya es enforcing).
2. Rate limit real (Vercel WAF o Upstash); el de Better Auth es en memoria por instancia.
3. Verificar el progreso en servidor: `recordExercisePassed`, `revealSolution` y `completeLesson`
   confían en el cliente (integridad, no seguridad; relevante si hay ranking o funciones de pago).
4. Fijar a SHA las acciones de GitHub Actions (no se pudo resolver sin acceso a la API) y activar Dependabot.
5. Política de privacidad y borrado de datos (la sesión guarda IP y user-agent).
6. Dev tooling con avisos moderados pendientes (esbuild/minimatch/semver transitivos de
   `drizzle-kit` y `eslint-config-next`): requieren saltos mayores.
