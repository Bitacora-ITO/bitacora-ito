# Backlog de correcciones · Semana 11

**Proyecto:** Bitácora - ITO · **Fecha:** 7 y 12 de diciembre de 2026 · **Fuente:** [plan de pruebas](plan-de-pruebas.xlsx) (corrida 1), [prueba entre pares](prueba-entre-pares.md) y [Issues del repositorio](https://github.com/Bitacora-ITO/bitacora-ito/issues)

Todo lo encontrado se reparte en tres montones, más una mejora futura. Ninguna falla de la corrida 1 ni de la [prueba entre pares](prueba-entre-pares.md) (12-12) bloquea el flujo principal.

## 1. Se corrige ahora

| Orden | Hallazgo | Prueba | Por qué ahora | Estado |
|---|---|---|---|---|
| 1 | **H2** · Al salir de «Registrar avance» sin guardar se pierde lo escrito y no avisa | Fila 3 | El inspector pierde trabajo hecho en terreno | Corregido (12-12): si hay fotos o texto sin guardar, pregunta «¿Salir sin guardar?» al tocar «Turno» o «atrás». Falta corrida 2 |
| 2 | **H1** · Después de firmar, el inspector ve «pendiente de envío» aunque su parte ya se entregó | Observación (fila 19) | Confunde: hace creer que la parte no llegó. Es un cambio de texto | Corregido (12-12): dice «Parte entregada al jefe de turno» (o «falta que llegue» si no hay señal). Falta corrida 2 |
| 3 | **H5** · La vista previa del jefe no muestra el aviso «Este reporte lo armó la app» | Fila 20 | Compromiso de [ética](../etica.md) contra aprobar sin leer. Es un cambio chico | Corregido (12-12): aviso sobre el PDF, antes de «Aprobar y enviar al mandante». Falta corrida 2 |
| 4 | **H6** · No queda claro si el clima del turno lo elige el inspector o la app | Prueba entre pares | Confundió al otro grupo. Es un cambio de texto: «Elige el clima del turno» | Corregido (12-12): la etiqueta dice «Elige el clima del turno». Falta confirmarlo con usuarios |

## 2. Queda pendiente

| Hallazgo | Prueba | Por qué espera |
|---|---|---|
| **H4** · Con el micrófono bloqueado, el dictado pide «vuelve a intentarlo» en vez de pasar a escribir | Fila 13 | No bloquea: siempre se puede escribir |
| **H3** · El calendario del historial distingue los días solo por color | Fila 22 | Tiene leyenda de colores; agregar símbolos es mejora de accesibilidad |

## 3. Limitaciones conocidas

| Limitación | Por qué se acepta |
|---|---|
| Las claves antiguas de Supabase siguen activas | El APK instalado puede usarlas. Se apagan al compilar un APK nuevo ([riesgos.md](../riesgos.md)) |
| Lo «quitado» (borrado lógico) se guarda solo en el teléfono | Llevarlo a la nube exige cambiar la sincronización ([robustecimiento.md](../robustecimiento.md)) |
| El inspector no ve en pantalla los registros de sus compañeros | La base lo permite ([permisos.md](../permisos.md)), pero no hay pantalla. No afecta el flujo principal |
| 24 registros de prueba antiguos tienen descripción de menos de 5 caracteres | Datos de prueba; se borran al cierre del curso |

## 4. Mejora futura

| Hallazgo | Fuente | Por qué no se hace ahora |
|---|---|---|
| **H7** · El jefe de turno quiere editar el reporte consolidado antes de enviarlo | Prueba entre pares | Choca con una regla vigente: [permisos.md](../permisos.md) dice que lo firmado por el inspector no se edita, tampoco el jefe. Cambiarla toca permisos, base de datos y PDF; se deja para la próxima versión |

**Diseño propuesto para H7 (con trazabilidad):**

1. Lo que firmó el inspector **no se borra**: queda guardado tal cual.
2. La edición del jefe se guarda como **versión nueva**, con quién, cuándo y qué cambió.
3. El PDF dice **«Editado por el jefe de turno»**.
4. El inspector **recibe un aviso** de que su parte fue editada.

## Estado

Cada hallazgo es un Issue con su ficha (título, dónde, pasos, resultado esperado y obtenido, evidencia y estado). Al corregirlo se vuelve a correr **el plan completo** (corrida 2) y el Issue se cierra solo cuando su fila pasa.
