# Matriz de permisos

**Proyecto:** Bitácora - ITO · **Fecha:** 2 de diciembre de 2026 · **Base:** Apunte 6.2
**Estado:** versión 1, acordada por el equipo antes de programar. Es la especificación de los ajustes de seguridad de la semana 10: el código y las pruebas de [riesgos.md](riesgos.md) deben demostrar que se cumple.

La matriz responde una sola pregunta: **¿esta persona puede hacer esta acción?** Tres reglas la ordenan:

1. **Denegar por defecto.** Lo que no está en la matriz no se puede hacer. Sin sesión, nada.
2. **La pantalla ordena, el servidor decide y la base contiene.** Esconder un botón no es un permiso. Cada fila de esta matriz se cumple en Supabase (RLS) o en el servidor (Vercel), no solo en el teléfono.
3. **Pedir menos datos.** Cada dato tiene un fin y un plazo (sección 4).

---

## 1. Roles

| Rol | En la app | Quién es |
|---|---|---|
| **Inspector** | `inspector` | Registra avances y alertas en terreno, revisa su parte y la firma. |
| **Jefe de turno** | `jefatura` | Recibe las partes firmadas, consolida un solo reporte y lo envía al mandante. |
| **Administrador** | `admin` | Mantiene el catálogo del contrato (áreas, empresas, usuarios y destinatarios). |
| **Sin sesión** | — | Cualquier persona o programa que no inició sesión con una cuenta válida. |

## 2. Matriz

**Alcance:** **ninguno** (no puede) · **propios** (solo lo que creó la misma persona) · **todos** (lo de todas las personas de su contrato, nunca de otro contrato).

### 2.1 Registro del turno

| Rol | Ver registros, alertas y fotos | Crear registro, alerta o foto | Editar o quitar (antes de firmar) | Restaurar lo quitado | Firmar y entregar su parte | Marcar su turno 7x7 e historial |
|---|---|---|---|---|---|---|
| **Inspector** | todos | propios | propios | propios | propios | propios |
| **Jefe de turno** | todos *(solo partes firmadas)* | ninguno | ninguno | ninguno | ninguno | ninguno |
| **Administrador** | ninguno | ninguno | ninguno | ninguno | ninguno | ninguno |
| **Sin sesión** | ninguno | ninguno | ninguno | ninguno | ninguno | ninguno |

### 2.2 Informe y catálogo

| Rol | Ver semáforo y partes firmadas | Consolidar y generar el PDF | Enviar el informe al mandante | Ver catálogo (áreas y empresas) | Cargar catálogo y usuarios (Excel) |
|---|---|---|---|---|---|
| **Inspector** | ninguno | ninguno | ninguno | todos | ninguno |
| **Jefe de turno** | todos | todos | todos | todos | ninguno |
| **Administrador** | ninguno | ninguno | ninguno | todos | todos |
| **Sin sesión** | ninguno | ninguno | ninguno | ninguno | ninguno |

### Decisiones del equipo

- **El inspector ve lo de sus compañeros, pero solo cambia lo suyo.** Así evita registrar dos veces lo mismo en un área donde ya pasó otro inspector. Ver no da permiso para editar, quitar ni firmar.
- **El jefe de turno solo ve lo firmado.** Se mantiene la decisión de la semana 8: la parte de un inspector llega al jefe cuando la firma (`reporte.entregado_en` con valor). Lo que está en borrador se respalda en la nube, pero el jefe no lo ve.
- **Después de firmar no se edita.** Una parte firmada ya no se puede cambiar ni quitar, tampoco por su autor.
- **El administrador no ve registros ni informes.** Mantiene el catálogo; no necesita lo que pasa en el turno.
- **La pantalla de ingreso no muestra la lista de nombres sin sesión.** Con «denegar por defecto», nadie sin sesión puede leer la tabla de usuarios. La persona escribe su usuario y su clave.

## 3. Dónde se cumple cada permiso

| Permiso | Pantalla (ordena) | Servidor en Vercel (decide) | Base de datos (contiene) |
|---|---|---|---|
| Entrar | Pantalla de ingreso | Supabase Auth revisa usuario y clave | Sin sesión, RLS no devuelve nada |
| Registro del turno (2.1) | Botones según el rol | — | RLS por tabla (sección 3.1) |
| Enviar al mandante | Botón solo para el jefe | `/api/enviar` revisa la sesión y que el rol sea `jefatura` | `envio` y `consolidado`: solo `jefatura` escribe |
| Cargar catálogo | Pantalla `/admin` solo para el administrador | Función del servidor que crea o desactiva cuentas (con la clave secreta) | Tablas del catálogo: solo `admin` escribe |

### 3.1 Reglas por tabla (guía para la migración 0004)

L = leer · C = crear · M = modificar · B = borrar. «Del contrato» = mismo `contrato_id` que la persona. «Propio» = `reporte.elaborado_por` es la persona. «Abierto» = el reporte aún no está firmado (`entregado_en` vacío).

| Tabla | Inspector | Jefe de turno | Administrador |
|---|---|---|---|
| `usuario` | L del contrato | L del contrato | L, C, M del contrato |
| `contrato` | L el suyo | L el suyo; `ultimo_correlativo` solo con una función de la base (no tiene M directo sobre la tabla) | L, M el suyo |
| `empresa`, `frente` (áreas), `catalogo_version` | L del contrato | L del contrato | L, C, M del contrato |
| `rol_turno` | L, C, M el propio | L del contrato | L del contrato |
| `reporte` | L del contrato; C, M propio y abierto (incluye firmarlo) | L del contrato, solo firmados | — |
| `area_turno`, `registro`, `alerta`, `fotografia` | L del contrato; C, M, B de un reporte propio y abierto | L de reportes firmados del contrato | — |
| `consolidado`, `envio` | — | L, C, M del contrato | — |
| Archivos `fotos` | L del contrato; C en la carpeta propia | L del contrato | — |
| Archivos `reportes` (PDF) | — | L, C del contrato | — |

«—» = ninguno. Las tablas no permiten nada a quien no tiene sesión.

- **Quitar y restaurar.** Al quitar un área, registro, alerta o foto, la app la borra del teléfono y la sincronización la borra en la nube (B). Restaurar la vuelve a subir (C). Por eso el inspector tiene C y B sobre esas tablas, siempre en un reporte propio y abierto.
- **Correlativo del informe.** RLS decide por fila, no por columna. Para que el jefe cambie solo `ultimo_correlativo`, la migración 0004 crea una función de la base que suma uno al correlativo del contrato de la persona; el jefe no puede modificar el resto de `contrato`.

## 4. Datos mínimos (Ley 21.719)

La Ley 21.719 rige desde el 1 de diciembre de 2026 y exige que cada dato tenga un fin específico y un plazo. Para cada campo se respondieron las cuatro preguntas del apunte: ¿para qué lo pido?, ¿es necesario?, ¿es sensible?, ¿hasta cuándo?

**Es un trabajo del curso:** se usan usuarios y datos de prueba, no datos reales de la empresa, y todo se borra al cierre del curso.

| Dato | Dónde | Para qué se usa | ¿Sensible? | Quién lo ve | Hasta cuándo |
|---|---|---|---|---|---|
| Nombre | `usuario.nombre` | Ingresar y aparecer en «Elaborado por» | No | Inspectores y jefe del contrato; el mandante en el PDF | Fin del curso; luego se borra |
| Usuario y clave | Supabase Auth | Saber quién entra y firma | La clave sí | Nadie: Supabase guarda solo una versión irreversible (hash) de la clave. La app no la guarda | Fin del curso; se borra la cuenta |
| Rol y estado (activo) | `usuario.rol`, `usuario.activo` | Decidir qué puede hacer | No | Equipo del contrato | Fin del curso |
| Rol de turno 7x7 | `rol_turno` | No contar el descanso como informe no entregado | No | El propio inspector y el jefe | Fin del curso |
| Fotografías | `fotografia`, archivos `fotos` | Evidencia del avance o de la alerta. **Sin rostros** | Pueden serlo si muestran personas | Inspectores y jefe del contrato; el mandante en el PDF | Fin del curso |
| Ubicación GPS | `registro`, `fotografia` | Probar que se registró en terreno. Se toma solo al guardar: no sigue a la persona | Sí, si se acumula | Inspectores y jefe del contrato | Fin del curso |
| Hora y descripción | `registro`, `alerta` | Saber qué pasó y cuándo | No | Inspectores y jefe del contrato; el mandante | Fin del curso |
| Firma de la parte | `reporte.aprobado_por`, `hora_aprobacion`, `entregado_en` | Dejar constancia de quién validó su parte | No | El inspector y el jefe | Fin del curso |
| Correos de destinatarios | `contrato.destinatarios` | Enviar el informe al mandante | No (correos laborales) | Jefe y administrador | Fin del curso |

**Datos que se dejan de pedir**

- **Correo del usuario** (`usuario.correo`): la app no lo necesita para nada. Se quita de la hoja «Usuarios» del Excel y de la tabla. Supabase Auth exige un identificador con forma de correo, así que la app crea uno técnico que no pertenece a la persona (por ejemplo `jorellana@usuarios.bitacora-ito.local`). Ese correo no recibe mensajes, por eso el servidor crea la cuenta ya confirmada (no se envía correo de confirmación) y en Supabase Auth se desactiva el registro libre («Allow new users to sign up»): solo el administrador crea cuentas, desde `/admin`.

**Datos que nunca se recogen:** RUT, teléfono, ubicación continua, audio del dictado (solo se guarda el texto) y rostros.

**Cómo se elimina:** al cierre del curso se borran las cuentas de Supabase Auth, las tablas y los archivos de fotos y PDF del proyecto, y se deja constancia en [riesgos.md](riesgos.md).

> Esta tabla reemplaza la ficha de datos de [etica.md](etica.md) de la semana 8. Cambian dos cosas: los inspectores ven los registros de sus compañeros del contrato, y el correo laboral del usuario deja de pedirse.
