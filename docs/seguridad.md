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
- CSP publicada como `Content-Security-Policy-Report-Only` (ver abajo).
- Tope de 500 respuestas de lección por usuario y día (`answerLessonQuestion`); el marcador es un
  upsert y el diagnóstico ya deduplica por run.
- Integridad de lecciones: `completeLesson` solo marca la lección si el servidor tiene registradas
  respuestas a al menos la mitad de sus preguntas (`src/lib/progress/integrity.ts`). Los diagnósticos
  nuevos se limitan a 10 por usuario y día. `exercise_result`, `lesson_progress`, `concept_status` y
  `bookmark` tienen una fila por clave, así que no pueden crecer sin límite.
- Rate limit en memoria por usuario (y por IP como freno extra) en todas las Server Actions
  (`src/lib/rate-limit.ts`, `rate-limit-server.ts`). **Es por instancia**: en Vercel cada instancia
  cuenta aparte y se reinicia en frío, así que solo frena abusos simples (ver pendientes).
- Borrado de cuenta (`/cuenta`, `deleteAccount`) con confirmación escrita: borra el usuario y, en
  cascada, sesiones, cuentas vinculadas y todo el progreso. Política en `/privacidad` (pública),
  enlazada en el pie.
- Tests de aislamiento: un usuario no ve ni completa nada con datos de otro; el informe de progreso
  y `isOwner` solo para `OWNER_EMAILS`.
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

## CSP: de Report-Only a enforcing

La política es estática (`script-src 'unsafe-inline'`) porque el esquema con nonce obliga a
renderizar todo dinámicamente, incompatible con Cache Components. Verificada con `next build` +
`next start` (inicio, lecciones con ejercicio ejecutable y vídeos, un bug, diagnóstico): cero
violaciones. Para pasar a enforcing: renombrar la cabecera a `Content-Security-Policy`, desplegar a
preview, revisar la consola en las rutas con vídeo, Sandpack/CodeMirror y login con GitHub (el
avatar viene de `avatars.githubusercontent.com`) y retirar `blob:` de `script-src` cuando el runner
esté aislado.

## Limitación conocida: integridad del progreso de ejercicios

El código de los ejercicios solo se ejecuta en el navegador. `recordExercisePassed` no puede
comprobar que los tests pasaron: quien llame a la acción a mano puede marcar cualquier ejercicio
como aprobado (y `revealSolution` entrega la solución a cualquiera con sesión). Se limita el abuso
(ids válidos, rate limit, una fila por ejercicio) pero es **integridad débil**: no uses estos datos
para rankings, certificados ni funciones de pago. Verificarlo de verdad exigiría ejecutar el código
del alumno en un sandbox de servidor (contenedor/VM aislado), lo cual aumenta mucho la superficie.
`completeLesson` sí exige respuestas a preguntas registradas en servidor, pero tampoco exige ejercicios.

## Antes de abrir el registro

Resuelto en código:

- [x] Verificar el progreso en servidor hasta donde es viable (preguntas sí; ejercicios no, ver arriba).
- [x] Topes por usuario/día en acciones con coste de BD y rate limit en memoria en las Server Actions.
- [x] Política de privacidad (`/privacidad`) y borrado de cuenta y datos (`/cuenta`).
- [x] Tests de que un usuario no accede a datos ajenos ni a funciones de dueño.

Pendiente:

1. Runner aislado (origen opaco o dominio aparte) y CSP enforcing.
2. Rate limit **compartido** (Upstash Redis o Vercel WAF): el de la app es en memoria, por instancia,
   y el de Better Auth también. El de la app no protege contra un atacante distribuido ni contra
   peticiones que no pasen por las Server Actions (p. ej. `/api/auth`).
3. Integridad de ejercicios (ver sección anterior): decidir si importa antes de añadir ranking.
4. Fijar a SHA las acciones de GitHub Actions (no se pudo resolver sin acceso a la API) y activar Dependabot.
5. Revisar la política de privacidad con el proveedor real de hosting/BD elegido (retención de copias
   de seguridad, región) y, si hay usuarios de la UE, base legal y contacto del responsable.
6. Dev tooling con avisos moderados pendientes (esbuild/minimatch/semver transitivos de
   `drizzle-kit` y `eslint-config-next`): requieren saltos mayores.
