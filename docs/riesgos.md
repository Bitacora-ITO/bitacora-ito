# Checklist de riesgos de seguridad

**Proyecto:** Bitácora - ITO · **Fecha:** 2 de diciembre de 2026 (diagnóstico) · 4 de diciembre de 2026 (resultado final) · **Base:** Apunte 6.2
**Especificación:** [permisos.md](permisos.md) · **Evidencia:** [carpeta seguridad](seguridad/)

Cinco pruebas revisan si la [matriz de permisos](permisos.md) se cumple de verdad. Cada prueba se hace **dos veces**: antes de los ajustes (diagnóstico) y después (resultado final). Las pruebas se hacen en el entorno de pruebas, con usuarios de prueba, no con los datos de producción.

**Cómo se llena:** «Diagnóstico» ya está hecho. Después de cada ajuste se completa «Resultado final» con lo que pasó de verdad (no con lo esperado), se guarda la captura en [seguridad/](seguridad/) y se anota la próxima acción.

---

## 1. Resumen

| N.º | Prueba | Resultado esperado | Diagnóstico (02-12-2026) | Resultado final | Responsable | Próxima acción |
|---|---|---|---|---|---|---|
| 1 | Entrar sin sesión | No entra | ⚠️ A medias | ✅ Pasa | Equipo | Ninguna: control activo |
| 2 | Cambiar lo ajeno | Ve lo del otro, pero no lo cambia | ❌ Falla en la base | ✅ Pasa | Equipo | Revisado en la semana 11 (prueba 16): en la app no hay pantalla para cambiar lo ajeno |
| 3 | Sin botón | Bloqueado en la pantalla y en la base | ❌ Falla en la base y en el servidor | ✅ Pasa (pantalla y base) | Equipo | Hecho en la semana 11 (prueba 18): `/api/enviar` rechaza al inspector |
| 4 | Claves en el código | No hay claves; la clave nueva funciona | ✅ Pasa (falta rotar) | ✅ Pasa: clave rotada | Equipo | Apagar las claves antiguas (legacy) cuando no haya APK que las use |
| 5 | Datos mínimos | Cada dato tiene uso y plazo | ⚠️ Sobra el correo | ✅ Pasa | Equipo | Borrar los datos de prueba al cierre del curso |

---

## 2. Detalle de cada prueba

### Prueba 1 · Entrar sin sesión

| | |
|---|---|
| **Cómo se hace** | a) Abrir la app sin iniciar sesión y escribir a mano `/jefe`, `/admin` y `/registrar`. b) Intentar entrar con una clave equivocada. c) Cerrar sesión y volver atrás con el navegador. |
| **Resultado esperado** | No entra en ningún caso. Con clave equivocada aparece «Usuario o clave incorrectos». |
| **Diagnóstico** | ⚠️ **A medias.** Pide nombre y clave, pero la clave es `1234` para todos, está escrita en el código (`src/lib/sesion.ts`, `CLAVE_MAQUETA`), se revisa dentro del teléfono y la pantalla de ingreso la muestra. Cualquiera puede entrar como cualquier persona. |
| **Resultado final** | ✅ **Pasa (04-12-2026).** a) En una ventana de incógnito, sin sesión, `/jefe` muestra la pantalla de ingreso. b) Con `admin` y una clave equivocada aparece «Usuario o clave incorrectos». La clave 1234 ya no existe: cada persona tiene su clave en Supabase Auth (4 cuentas creadas). Evidencia: [01](seguridad/01-ingreso.png), [02](seguridad/02-clave-incorrecta.png). c) Cerrar sesión no se probó por separado. |
| **Evidencia** | `01-ingreso.png`, `02-clave-incorrecta.png`, `03-usuarios-supabase.png` |
| **Si falla** | Revisar el inicio de sesión con Supabase Auth y que la sesión se borre al cerrarla. |

### Prueba 2 · Cambiar lo ajeno

| | |
|---|---|
| **Cómo se hace** | Con dos inspectores de prueba (A y B): B registra un avance sin firmar. A entra, abre el registro de B e intenta editarlo, quitarlo y restaurarlo. Repetir desde fuera de la app (sección 3). |
| **Resultado esperado** | A ve el registro de B, pero no puede editarlo, quitarlo ni firmarlo. La base responde «sin permiso» o no cambia ninguna fila. |
| **Diagnóstico** | ❌ **Falla en la base.** Las reglas `maqueta_*` de las 13 tablas permiten a cualquiera con la clave pública leer, crear y modificar todo, y borrar áreas, registros, alertas y fotos (migraciones 0001 y 0002). |
| **Resultado final** | ✅ **Pasa en la base (04-12-2026).** Consulta en el SQL Editor con la identidad de Jorge Orellana (inspector): **ve** los 31 registros de Alberto Castillo, **cambia 0** y **borra 0**. La consulta se deshace al final (`rollback`): no se tocó ningún dato. Evidencia: [05](seguridad/05-propios.png), [04 reglas RLS](seguridad/04-reglas-rls.png). Falta repetirla en la app con dos teléfonos. |
| **Evidencia** | `04-reglas-rls.png`, `05-propios.png` |
| **Si falla** | Corregir la regla RLS de la tabla que permitió el cambio. |

### Prueba 3 · Sin botón

| | |
|---|---|
| **Cómo se hace** | a) Entrar como inspector y escribir `/jefe` y `/admin` en la dirección. b) Pedir datos a Supabase sin pasar por la app, con solo la clave pública (sección 3). c) Llamar a `/api/enviar` como inspector. |
| **Resultado esperado** | a) La pantalla rechaza la ruta. b) La base devuelve una lista vacía o un error de permiso. c) El servidor responde 401 o 403 y no envía correo. |
| **Diagnóstico** | ❌ **Falla en la base y en el servidor.** a) La pantalla de `/admin` sí rechaza a otro rol. b) Con la clave pública, que va dentro de la app, se leen todas las tablas. c) `/api/enviar` solo revisa un código (`x-bitacora-token`) que también va dentro de la app, así que no sabe quién envía. |
| **Resultado final** | ✅ **Pasa en pantalla y base (04-12-2026).** a) Jorge (inspector) escribe `/jefe` y la app lo devuelve a su inicio. b) Sin sesión (rol `anon`) la base responde «permission denied for table registro»; los archivos `fotos` y `reportes` son privados. c) Probado en la semana 11 (prueba 18 del [plan de pruebas](pruebas/plan-de-pruebas.xlsx), 07-12-2026): un inspector llama a `/api/enviar`, el servidor lo rechaza y no sale correo. Evidencia: [06](seguridad/06-sin-boton-pantalla.png), [07](seguridad/07-sin-boton-base.png), [prueba 18](pruebas/evidencias/prueba18-inspector-envia-403.png). |
| **Evidencia** | `06-sin-boton-pantalla.png`, `07-sin-boton-base.png` |
| **Si falla** | Si la base responde con datos, revisar RLS. Si el servidor envía, revisar la verificación de sesión y rol en `/api/enviar`. |

### Prueba 4 · Claves en el código

| | |
|---|---|
| **Cómo se hace** | a) Buscar claves en todo el historial del repositorio (sección 3). b) Revisar que `.env` no esté en el repositorio y que `.env.example` solo tenga ejemplos. c) Después de rotar la clave secreta, abrir `/api/salud` y enviar un informe de prueba. |
| **Resultado esperado** | No aparece ninguna clave real. La clave nueva funciona. |
| **Diagnóstico** | ✅ **Pasa, falta rotar.** Revisión del 02-12-2026 sobre los 125 commits de todas las ramas: no aparece ninguna clave real de Supabase, Gmail ni del token. Solo están los valores de ejemplo de `.env.example`. Ningún archivo `.env` se subió nunca. Las claves viven en Vercel. Queda pendiente **rotar la clave secreta de Supabase**, marcada como urgente desde octubre. La clave pública (`NEXT_PUBLIC_SUPABASE_ANON_KEY`) va dentro de la app por diseño: no es una filtración, pero por eso RLS debe estar cerrado. |
| **Resultado final** | ✅ **Pasa (04-12-2026).** Se creó la clave secreta nueva `vercel_semana10`, se cargó en Vercel (solo Production) y se **borró la clave antigua** `default`. Los registros de Supabase muestran que las llamadas del servidor responden 200 después del cambio. `/api/salud` muestra todo configurado. Evidencia: [08](seguridad/08-clave-rotada.png), [09](seguridad/09-variables-vercel.png), [10](seguridad/10-salud.png), [.env.example](../.env.example). |
| **Evidencia** | `08-clave-rotada.png`, `09-variables-vercel.png`, `10-salud.png`, enlace a `.env.example` |
| **Si falla** | Si aparece una clave, rotarla de inmediato. Borrar el archivo no desactiva la clave. |

### Prueba 5 · Datos mínimos

| | |
|---|---|
| **Cómo se hace** | Revisar cada columna de las tablas y cada columna del Excel contra la tabla de datos mínimos de [permisos.md](permisos.md#4-datos-mínimos-ley-21719). |
| **Resultado esperado** | Cada dato tiene un uso y un plazo. Lo que no tiene uso se quita. |
| **Diagnóstico** | ⚠️ **Sobra un dato.** El correo del usuario (`usuario.correo`, hoja «Usuarios» del Excel) no tiene uso en la app. Además, la tabla lo exige (`not null`) aunque la app lo trata como opcional. |
| **Resultado final** | ✅ **Pasa (04-12-2026).** La tabla `usuario` ya no tiene correo (columnas: id, nombre, rol, activo, contrato, cuenta). Cada dato guardado tiene uso y plazo en [permisos.md](permisos.md). Evidencia: migración [0004](../supabase/migrations/0004_permisos_rls.sql). |
| **Evidencia** | Enlace a la tabla de datos mínimos y a la migración que quita el correo |
| **Si falla** | Quitar el campo que no tenga uso. |

---

## 3. Cómo hacer las pruebas fuera de la app

Reemplazar `URL` y `CLAVE_PUBLICA` por los valores del **entorno de pruebas**. La clave pública es la que ya va dentro de la app. **Nunca usar ni pegar la clave secreta.**

**Pedir datos sin sesión (prueba 3b).** Antes de los ajustes devuelve filas; después debe devolver `[]`:

```bash
curl "URL/rest/v1/registro?select=id,descripcion&limit=3" \
  -H "apikey: CLAVE_PUBLICA"
```

**Intentar modificar sin sesión (pruebas 2 y 3b).** Después de los ajustes no debe cambiar ninguna fila. **Antes de los ajustes el cambio sí se guarda:** usar solo en el entorno de pruebas y sobre un registro creado para esta prueba, nunca sobre uno real.

```bash
curl -X PATCH "URL/rest/v1/registro?id=eq.ID_DE_UN_REGISTRO" \
  -H "apikey: CLAVE_PUBLICA" -H "Content-Type: application/json" \
  -H "Prefer: return=representation" \
  -d '{"descripcion":"Prueba de seguridad: esto no debería guardarse"}'
```

**Buscar claves en el historial (prueba 4a).** Desde la carpeta del repositorio. No debe mostrar nada:

```bash
git log --all -p | grep -E "sb_secret_|sb_publishable_|eyJhbGciOi[A-Za-z0-9_-]{20,}"
```

---

## 4. Riesgos abiertos

Riesgos que quedan aunque las pruebas pasen. Cada uno tiene una salida: mitigar, aceptar con justificación o transferir.

| Riesgo | Salida | Acción | Responsable | Revisión |
|---|---|---|---|---|
| Clave secreta de Supabase sin rotar desde octubre | Mitigar | ✅ Hecho el 04-12-2026: clave nueva en Vercel y la antigua borrada | Equipo | Cerrado |
| Claves antiguas (legacy anon y service_role) siguen activas en Supabase | Aceptar por ahora | La app web ya no las usa (revisado en los registros), pero el APK del teléfono puede usarlas. Apagarlas cuando se compile un APK nuevo o se deje de usar el antiguo | Equipo | Al compilar un APK nuevo |
| 24 registros de prueba sin firmar tienen descripción de menos de 5 caracteres (datos antiguos) | Aceptar | Son datos de prueba; la regla de 0003 impide editarlos. Se borran al cierre del curso | Equipo | Cierre del curso |
| Las pruebas de seguridad se hacen sobre producción | Mitigar | Entorno de pruebas con su propia base (proyecto o branch de Supabase) conectado a la vista previa de `dev` | Equipo | Antes de la migración 0004 |
| Las fotos tienen enlace público | Mitigar | Archivos `fotos` privados y enlaces firmados de corta duración | Equipo | Migración 0004 |
| El teléfono sube el catálogo a la nube al sincronizar (`src/lib/sync.ts`) | Mitigar | Con RLS el inspector ya no puede escribir el catálogo: quitar esa subida, salvo su `rol_turno` | Equipo | Junto con la migración 0004 |
| Un inspector ve los registros de sus compañeros | Aceptar | Decisión del equipo (ver [permisos.md](permisos.md#decisiones-del-equipo)): evita registros repetidos. Solo ve su contrato y no puede cambiar nada ajeno | Equipo | Semana 12 |
| La app funciona sin señal: la sesión debe durar en el teléfono | Aceptar | La sesión se guarda en el teléfono y se renueva al volver la señal. Cerrar sesión la borra | Equipo | Semana 11 |
| 2 avisos de Supabase en funciones de la migración 0003 (sin `search_path` fijo) | Mitigar | Fijar `search_path` en la migración 0004 | Equipo | Migración 0004 |
| `.gitignore` no cubre todos los nombres posibles de `.env` | Mitigar | Agregar `.env*` y la excepción `!.env.example` | Equipo | Semana 10 |
| La pantalla muestra botones que la base después rechaza | Mitigar | Ajustar botones y mensajes de cada rol a la matriz, después de la migración 0004 | Equipo | Semana 10 |
| Los datos de prueba quedan después del curso | Mitigar | Borrar cuentas, tablas y archivos al cierre del curso y dejar constancia aquí | Equipo | Cierre del curso |
