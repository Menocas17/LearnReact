# Proyectos y cómo se evalúan

Cada módulo tiene un proyecto. Su guía (enunciado, requisitos, restricciones, ruta sugerida,
entrega y **rúbrica**) vive en `src/content/projects/<módulo>.ts` y se muestra en la página del
módulo, en "Ver guía y rúbrica". El alumno hace el proyecto fuera de la plataforma y pide la
evaluación diciendo «evalúa pXX-nombre» con el enlace al repositorio o la ruta del código.

## Estructura de una guía

- `rubric`: criterios cuyos `points` suman **100** (el validador lo comprueba). Cada criterio tiene
  `evidence` (qué mirar) y tres niveles: completo (todos los puntos), parcial (la mitad) y sin
  lograr (0).
- `passScore`: nota mínima para dar el proyecto por superado.

## Protocolo de evaluación

Quien evalúa (Claude) debe, en este orden:

1. Leer la guía del proyecto en `src/content/projects/` y usar **solo** esa rúbrica.
2. Conseguir el código (repositorio con `add_repo`, o ruta local) y ejecutarlo: instalar, correr
   los tests y abrir la app si se puede. Un criterio que no se haya podido comprobar se marca
   "no verificado" y **no suma** puntos, en lugar de suponerlo.
3. Por cada criterio, decidir el nivel citando **evidencia concreta** (archivo y línea, o el
   resultado de una prueba). Sin evidencia no hay nivel completo.
4. Sumar. Sin redondear a favor del alumno.
5. Responder con este formato:
   - Nota total y si supera `passScore`.
   - Tabla por criterio: nivel, puntos y la evidencia.
   - Lo que está bien hecho (concreto).
   - Las tres mejoras de más impacto, ordenadas, con cómo arreglarlas.
   - Los conceptos del grafo que el proyecto sugiere reforzar (los de los criterios que no
     llegaron al nivel completo).
6. Si el alumno corrige y pide una segunda pasada, reevaluar solo con la misma rúbrica y decir qué
   criterios cambiaron.

No se evalúa el estilo personal ni lo que no está en la rúbrica. No se añaden criterios después de
ver el código.
