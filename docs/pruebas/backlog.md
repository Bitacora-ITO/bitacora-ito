# Backlog de correcciones · Semana 11

**Proyecto:** Bitácora - ITO · **Fecha:** 7 de diciembre de 2026 · **Fuente:** [plan de pruebas](plan-de-pruebas.xlsx) (corrida 1) y [Issues del repositorio](https://github.com/Bitacora-ITO/bitacora-ito/issues)

Todo lo encontrado se reparte en tres montones. Ninguna falla de la corrida 1 bloquea el flujo principal. Después de la prueba entre pares del sábado 12-12 se agregan sus hallazgos.

## 1. Se corrige ahora

| Orden | Hallazgo | Prueba | Por qué ahora |
|---|---|---|---|
| 1 | **H2** · Al salir de «Registrar avance» sin guardar se pierde lo escrito y no avisa | Fila 3 | El inspector pierde trabajo hecho en terreno |
| 2 | **H1** · Después de firmar, el inspector ve «pendiente de envío» aunque su parte ya se entregó | Observación | Confunde: hace creer que la parte no llegó. Es un cambio de texto |
| 3 | **H5** · La vista previa del jefe no muestra el aviso «Este reporte lo armó la app» | Fila 19 | Compromiso de [ética](../etica.md) contra aprobar sin leer. Es un cambio chico |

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

## Estado

Cada hallazgo es un Issue con su ficha (título, dónde, pasos, resultado esperado y obtenido, evidencia y estado). Al corregirlo se vuelve a correr **el plan completo** (corrida 2) y el Issue se cierra solo cuando su fila pasa.
