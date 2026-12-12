# Backlog de correcciones · Semana 11

**Proyecto:** Bitácora - ITO · **Fecha:** 7 y 12 de diciembre de 2026 · **Fuente:** [plan de pruebas](plan-de-pruebas.xlsx) (corrida 1), [prueba entre pares](prueba-entre-pares.md) y [Issues del repositorio](https://github.com/Bitacora-ITO/bitacora-ito/issues)

Todo lo encontrado se reparte en tres montones, más un pedido que no se implementa por decisión de diseño. Ninguna falla de la corrida 1 ni de la [prueba entre pares](prueba-entre-pares.md) (12-12) bloquea el flujo principal.

## 1. Se corrige ahora

| Orden | Hallazgo | Prueba | Por qué ahora | Estado |
|---|---|---|---|---|
| 1 | **H2** · Al salir de «Registrar avance» sin guardar se pierde lo escrito y no avisa | Fila 3 | El inspector pierde trabajo hecho en terreno | Corregido y verificado (12-12, corrida 2: fila 3 pasa). Pregunta «¿Salir sin guardar?» si hay fotos o texto sin guardar · [captura](evidencias/corrida2-H2-salir-sin-guardar.png) |
| 2 | **H1** · Después de firmar, el inspector ve «pendiente de envío» aunque su parte ya se entregó | Observación (fila 19) | Confunde: hace creer que la parte no llegó. Es un cambio de texto | Corregido y verificado (12-12, corrida 2: fila 19 pasa). Dice «Parte entregada al jefe de turno» · [firmada](evidencias/corrida2-H1-parte-firmada.png), [entregada](evidencias/corrida2-H1-parte-entregada.png) |
| 3 | **H5** · La vista previa del jefe no muestra el aviso «Este reporte lo armó la app» | Fila 20 | Compromiso de [ética](../etica.md) contra aprobar sin leer. Es un cambio chico | Corregido y verificado (12-12, corrida 2: fila 20 pasa). Aviso sobre el PDF, antes de aprobar · [captura](evidencias/corrida2-H5-aviso-armo-la-app.png) |
| 4 | **H6** · No queda claro si el clima del turno lo elige el inspector o la app | Prueba entre pares | Confundió al otro grupo. Es un cambio de texto: «Elige el clima del turno» | Corregido y verificado (12-12): la etiqueta dice «Elige el clima del turno» · [captura](evidencias/corrida2-H6-clima-corregido.png) |

## 2. Queda pendiente

| Hallazgo | Prueba | Por qué espera | Estado |
|---|---|---|---|
| **H4** · Con el micrófono bloqueado, el dictado pide «vuelve a intentarlo» en vez de pasar a escribir | Fila 13 | No bloquea: siempre se puede escribir | Se adelantó: corregido y verificado (12-12, corrida 2: fila 13 pasa). Dice «El micrófono está bloqueado…» y pasa sola a «Escribir» · [captura](evidencias/corrida2-H4-microfono-bloqueado.png) |
| **H3** · El calendario del historial distingue los días solo por color | Fila 22 | Tiene leyenda de colores; agregar símbolos es mejora de accesibilidad | Se adelantó: corregido y verificado (12-12, corrida 2: fila 22 pasa). Cada día lleva ✓, ✗ o –, también en la leyenda · [captura](evidencias/corrida2-H3-calendario-simbolos.png) |

## 3. Limitaciones conocidas

| Limitación | Por qué se acepta |
|---|---|
| Las claves antiguas de Supabase siguen activas | El APK instalado puede usarlas. Se apagan al compilar un APK nuevo ([riesgos.md](../riesgos.md)) |
| Lo «quitado» (borrado lógico) se guarda solo en el teléfono | Llevarlo a la nube exige cambiar la sincronización ([robustecimiento.md](../robustecimiento.md)) |
| El inspector no ve en pantalla los registros de sus compañeros | La base lo permite ([permisos.md](../permisos.md)), pero no hay pantalla. No afecta el flujo principal |
| 24 registros de prueba antiguos tienen descripción de menos de 5 caracteres | Datos de prueba; se borran al cierre del curso |

## 4. No se implementa (decisión de diseño)

| Hallazgo | Fuente | Decisión |
|---|---|---|
| **H7** · El jefe de turno quiere editar el reporte consolidado antes de enviarlo | Prueba entre pares · Issue #33 | No se implementa. Lo firmado por el inspector no se edita, tampoco el jefe ([permisos.md](../permisos.md)) |

**Por qué:**

1. **Credibilidad ante el mandante.** El informe vale porque refleja lo que el inspector vio en terreno. Si otro puede cambiarlo, el mandante puede dudar de todos los informes.
2. **Responsabilidad de la firma.** Quien firma responde por el contenido. Si el jefe edita, no queda claro quién responde por cada dato.
3. **Separación de funciones (control interno).** Quien registra no debe ser quien modifica, ni al revés.
4. **Evidencia ante reclamos.** En minería, el informe ITO respalda ante multas, reclamos contractuales o accidentes. Un registro editable pierde valor como evidencia.

## Estado

Cada hallazgo es un Issue con su ficha (título, dónde, pasos, resultado esperado y obtenido, evidencia y estado). Al corregirlo se vuelve a correr **el plan completo** (corrida 2) y el Issue se cierra solo cuando su fila pasa.

**Corrida 2 (12-12):** las filas 3, 13, 19, 20 y 22 ya pasan (H2, H4, H1, H5 y H3), y H6 se verificó en pantalla. Los 6 hallazgos corregidos (H1 a H6) están verificados y sus Issues (#27 a #32) están cerrados. H7 no se implementa, por decisión de diseño (sección 4); su Issue #33 se cerró como «no se implementa». Falta repetir el resto del plan antes de la evaluación.
