# Prueba entre pares · Sábado 12 de diciembre de 2026

**Proyecto:** Bitácora - ITO · **Grupo que prueba:** Grupo 2 (Vicente Elgueta) · **Lugar:** clase en línea, 15:00 h
**Dónde se probó:** bitacora-ito.vercel.app, en el navegador, con un usuario de inspector y uno de jefe de turno.
**Objetivo:** comprobar que una persona que no construyó la app completa el turno de punta a punta sin ayuda.

## Terreno repartido

| Grupo | Prueba | Qué |
|---|---|---|
| Grupo 2 | Bitácora - ITO | Flujo completo de punta a punta |
| Bitácora - ITO | Sistema del Grupo 2 | Bordes y casos límite |

## Reglas

1. Quien construyó no explica: si hay que explicar, ya es un hallazgo.
2. Quien construyó no toca el teclado: observa y anota.
3. Se anota también lo que funcionó.
4. Se prueba el sistema, no a la persona.
5. Las fichas las llena quien prueba.

## Qué se le pidió al otro grupo (flujo completo)

1. Entrar como inspector e iniciar el turno.
2. Agregar un área y registrar un avance con foto y descripción.
3. Crear una alerta con su criticidad.
4. Revisar el borrador y firmar la parte.
5. Entrar como jefe de turno: revisar el semáforo, consolidar, ver el PDF y enviarlo.

## Resultado de la sesión

**El Grupo 2 completó el flujo de punta a punta sin ayuda:** el inspector registró y firmó, y el jefe de turno consolidó, revisó el PDF y lo envió; el correo llegó con el PDF. Ninguna tarea quedó bloqueada.

| N.º | Hallazgo | Rol | Severidad | Issue | Montón |
|---|---|---|---|---|---|
| **H6** | No queda claro si el clima del turno lo elige el inspector o la app lo completa sola | Inspector | Entorpece | #32 | Se corrige ahora (corregido y verificado 12-12) |
| **H7** | El jefe de turno no puede editar el reporte consolidado antes de enviarlo (recomendación) | Jefe de turno | Pedido, no es falla | #33 | No se implementa (decisión de diseño) |

- **H6.** En la pantalla Turno, los botones Despejado / Nublado / Lluvia no dicen que los elige el inspector. Tuvo la duda, pero eligió el clima. Se corrige con un cambio de texto: «Elige el clima del turno».
- **H7.** En la vista previa del PDF el jefe solo puede «Volver» o «Aprobar y enviar al mandante». Pidió poder corregir el reporte como control interno. No se implementa: lo firmado por el inspector no se edita ([permisos.md](../permisos.md)), para cuidar la credibilidad del informe ante el mandante, la responsabilidad de quien firma, la separación de funciones y su valor como evidencia. Detalle en el [backlog](backlog.md#4-no-se-implementa-decisión-de-diseño).

**Consulta aclarada (no es hallazgo):** preguntó si la app se puede usar desde el celular; se le aclaró que sí.

## Lo que funcionó según el otro grupo

- Poder **cambiar el turno** si se equivocó en la primera selección.
- Las **advertencias**, por ejemplo revisar cada sección antes de firmar.
- El **dictado por voz**: lo probó dos veces y funcionó bien.
- El **aviso de clave errónea** al ingresar con una clave equivocada.
- Marcar un **área «sin actividad»**, firmar y que la parte llegue al jefe.
- El **flujo del jefe de turno**: semáforo, consolidación, vista previa y envío.
- La **descripción de los registros y las alertas**, y la explicación de cada botón y sección.

**Conclusión del grupo:** no plantearon mejoras obligatorias; las pruebas se hicieron sin inconvenientes.

**Evidencia:** capturas en [evidencias/](evidencias/) (`H6-pares-clima-del-turno.png`, `H7-pares-vista-previa-jefe.png`, `pares-reporte-enviado.png`).
