# Bitácora - ITO

Aplicación móvil de inspección técnica de obras que registra en terreno lo observado durante el turno y **genera automáticamente el reporte diario** para emitirlo al mandante antes de que la jornada termine.

> Proyecto del curso *Ingeniería Digital en Acción: Datos, IA y MVPs*. Departamento de Ingeniería Industrial, Universidad de Santiago de Chile. Ecosistema de Desarrollo de Soluciones Digitales (DSD), segundo semestre 2026.

---

## Qué problema resuelve

Una empresa de inspección técnica de obras (ITO) presta servicios a mandantes de la industria minera. Sus inspectores pasan alrededor del 80 % de la jornada en terreno y un 20 % en gabinete, en turnos de 12 horas con una hora de colación. Al cierre de cada jornada deben elaborar el reporte diario y emitirlo al mandante, pero el tiempo no alcanza: el inspector se queda horas adicionales y, aun así, muchas veces el reporte se envía al día siguiente. El mandante reclama por la demora.

**Bitácora - ITO** traslada el registro al momento en que se observa: fotografía, dictado por voz y georreferencia desde el teléfono, organizados por los frentes de trabajo del contrato. Cada inspector revisa y firma su parte; el jefe de turno junta las partes firmadas en **un solo reporte**, lo revisa y lo envía al mandante sin volver a redactarlo.

## Para quién es

| Actor | Rol | Qué hace en el sistema |
|---|---|---|
| Inspector técnico de terreno | Usuario primario | Registra los avances y las alertas del turno; revisa y firma su parte |
| Jefe de turno | Usuario primario | Sigue el semáforo de partes firmadas, consolida, revisa el PDF y lo envía al mandante |
| Administrador | Usuario secundario | Mantiene el catálogo del contrato (áreas, empresas, usuarios y destinatarios) con una plantilla Excel |
| Mandante minero | Beneficiario | Recibe el reporte el mismo día, con evidencia fotográfica ubicada y trazable |
| Empresa de inspección técnica | Beneficiario | Reduce horas fuera de turno y reclamos contractuales |

## Qué es y qué no es el reporte

El reporte diario deja constancia de lo ocurrido en un turno: qué se ejecutó en cada frente, qué alertas hubo y, si el inspector detecta una observación, esa observación con su nivel de criticidad.

Cada reporte se cierra en sí mismo. El sistema no hace seguimiento: no arrastra alertas de un día a otro ni controla si algo se corrigió. Si la situación continúa, el inspector la reporta de nuevo al día siguiente.

## Propuesta de solución

> Creemos que reduciremos al menos a la mitad el tiempo de elaboración del reporte diario si el inspector técnico obtiene un reporte ya redactado al cierre del turno, mediante el registro en terreno de cada avance y cada alerta con fotografía, dictado y georreferencia, y su armado automático en el formato del mandante. Lo sabremos cuando, durante dos semanas seguidas, al menos el 80 % de los reportes de los inspectores participantes se emita antes del término del turno y el tiempo de elaboración disminuya por debajo de la mitad de la línea base.

El tipo de solución dominante es la **automatización**, sostenida por una capa de **registro**.

## Estado actual

**Versión 5: seguridad y pruebas del MVP (semanas 10 y 11, publicada en Vercel el 12-12-2026).**

- **Ingreso con clave propia:** cada persona escribe su usuario y su clave. La base de datos entrega a cada rol solo lo que le corresponde ([permisos.md](docs/permisos.md)) y el envío al mandante exige la sesión de un jefe de turno. Las 5 pruebas de seguridad pasan ([riesgos.md](docs/riesgos.md)).
- **Correcciones de las pruebas de la semana 11:** aviso «¿Salir sin guardar?», «Parte entregada al jefe de turno» después de firmar, aviso «Este reporte lo armó la app» al jefe, etiqueta «Elige el clima del turno», calendario con símbolos ✓ ✗ – y, con el micrófono bloqueado, la app pasa a «Escribir». El detalle está en [Pruebas y calidad del MVP](#pruebas-y-calidad-del-mvp-semana-11).

**Versión 4: avance funcional robustecido (publicada en Vercel el 27-11-2026).** El registro de avance, lo que más usa el inspector, ahora valida lo que entra, avisa con mensajes propios cuando algo falla y resistió los intentos de rotura:

- **Operación principal:** crear, leer y editar registros, y **quitar con borrado lógico**: lo quitado pasa a «Quitados de esta área» y se puede restaurar mientras el reporte siga editable.
- **Validaciones:** descripción de 5 a 500 caracteres con contador, máximo 10 fotos por registro y aviso si el registro no existe. Las reglas viven en un solo archivo (`src/lib/reglas.ts`) y la base de datos las repite (migración `0003`, aplicada en Supabase).
- **Mensajes y estados:** la pantalla Turno resuelve sus cuatro estados (cargando, vacío, con datos y error con «Reintentar») y los errores de cámara, dictado y envío muestran mensajes escritos por el equipo.
- **Pruebas de rotura:** los 5 intentos de la pauta y 3 propios. El de «enviar dos veces» encontró que se guardaba doble; quedó corregido.

El detalle, la tabla de reglas y las capturas están en [robustecimiento.md](docs/robustecimiento.md).

**Versión 3: mejoras de la prueba de usuarios (publicada en Vercel el 22-11-2026).** Los 7 cambios comprometidos al cerrar la [prueba de usuarios](docs/prueba-usuarios.md#6-cierre-de-la-prueba) ya están en la app:

- **Turno:** aviso «Paso 1 · Inicia tu turno» con el calendario resaltado hasta marcar el inicio del ciclo 7x7; clima más discreto; «Paso 2» con «Agregar área» y «Nueva alerta» en color; botón «Registrar avance de esta área» en cada tarjeta pendiente; «Cerrar sesión» a la vista.
- **Registrar avance:** la pregunta «¿Hoy NO hubo trabajos en esta área?», con explicación; se apaga sola al escribir el avance.
- **Borrador:** aviso «Antes de firmar, abre cada sección» y botón «Ver detalle» en cada sección.
- **Parte firmada:** «Terminé: cerrar sesión».
- **Reporte PDF:** cada foto va justo después de la descripción de su registro, y la foto de una alerta, junto a la alerta.

El detalle está en [prototipo.md](docs/prototipo.md#7-cambios-de-la-prueba-de-usuarios-versión-3) y los criterios de aceptación, en [historias.md](docs/historias.md#versión-3--mejoras-de-la-prueba-de-usuarios).

**Semana 8: consolidación por el jefe de turno (versión 2).** Pedido del profesor guía: varios inspectores por turno y un solo reporte al mandante, enviado por el jefe de turno.

- Cada persona entra con su nombre y clave, y solo ve lo de su rol: inspector, jefe de turno o administrador.
- El inspector registra en terreno, **cierra su parte y la firma**. No genera PDF.
- El jefe de turno ve solo las partes firmadas y sigue un **semáforo** («3 de 4 ITO enviaron»). Con el semáforo en verde consolida, genera el PDF y envía **un solo correo** al mandante.
- El administrador mantiene el catálogo del contrato (áreas, empresas, usuarios y destinatarios) desde una **plantilla Excel**.
- Solo turno de día. El detalle está en [prototipo.md](docs/prototipo.md#6-cambios-de-la-semana-8) y las historias en [historias.md](docs/historias.md).

La aplicación está publicada en Vercel y se genera también como APK para Android.

| Hito | Semana | Estado |
|---|---|---|
| Propuesta de valor, alcance, usuarios (Avance 1) | 1 | Entregado |
| Propuesta de solución, caso de uso, maqueta, roadmap (Avance 2) | 2 | Entregado |
| Repositorio, README, estructura de datos, uso de IA (Avance 3) | 3 | Entregado |
| Historias de usuario y wireframes (Avance 4) | 4 | Entregado|
| Prototipo navegable (Avance 5) | 5 | Entregado |
| Prototipo v2: observaciones del profesor e Historial | 6 | Entregado |
| Análisis ético, de sostenibilidad e impacto | 7 | Entregado |
| Consolidación por el jefe de turno, firma del inspector y semáforo (PoC del flujo principal) | 8 | Entregado |
| Diseño de la prueba de usuarios y sesión piloto | 9 | Entregado |
| Prueba de usuarios: sesión 2 y cierre con resultados | 9 | Entregado |
| Prueba de concepto desplegada: arquitectura y despliegue en vista previa y producción | 9 | Entregado |
| Mejoras de la prueba de usuarios aplicadas en la app (versión 3) | 9 | Entregado |
| Avance funcional robustecido: reglas, mensajes, borrado lógico y pruebas de rotura (versión 4) | 9 | Entregado |
| Seguridad, privacidad y permisos: clave propia, matriz de permisos y checklist de riesgos | 10 | Entregado |
| Pruebas y calidad del MVP: plan de pruebas, registro de bugs, prueba entre pares y backlog | 11 | Entregado |
| MVP validado con inspectores | 12 | Pendiente |

## Pruebas y calidad del MVP (semana 11)

**Corrida 1 (07-12-2026):** de 22 pruebas, **18 pasan y 4 fallan**. Ninguna falla bloquea el flujo principal: el recorrido completo (el inspector registra y firma, el jefe de turno consolida y envía, y el correo llega con el PDF) funcionó en un teléfono.

**Corrida 2 (12-12-2026):** se corrigieron los 6 hallazgos (H1 a H6) y sus pruebas ahora pasan en bitacora-ito.vercel.app. Los Issues #27 a #32 están cerrados.

| Qué | Dónde |
|---|---|
| Plan de pruebas (qué se prueba, situación y acción, resultado esperado y estado; fila 1 = flujo completo de punta a punta) | [docs/pruebas/plan-de-pruebas.xlsx](docs/pruebas/plan-de-pruebas.xlsx) |
| Registro de bugs (una ficha por hallazgo) | [Issues del repositorio](https://github.com/Bitacora-ITO/bitacora-ito/issues) · capturas en [docs/pruebas/evidencias](docs/pruebas/evidencias/) |
| Prueba entre pares (sábado 12-12, con el Grupo 2) | [docs/pruebas/prueba-entre-pares.md](docs/pruebas/prueba-entre-pares.md) |
| Backlog de correcciones en tres montones | [docs/pruebas/backlog.md](docs/pruebas/backlog.md) |

**Backlog (resumen).** Corregidos y verificados el 12-12: H2 (se perdía lo escrito al salir sin guardar), H1 (aviso «pendiente de envío» después de firmar), H5 (faltaba el aviso «Este reporte lo armó la app» al jefe), H4 (mensaje con el micrófono bloqueado), H3 (calendario solo por color) y H6 (clima del turno). No se implementa: H7 (el jefe edita el reporte), por decisión de diseño. Limitaciones conocidas: claves antiguas de Supabase activas por el APK, borrado lógico solo en el teléfono y registros de prueba antiguos.

**Prueba entre pares (12-12-2026, Grupo 2).** El otro grupo completó el flujo de punta a punta sin ayuda. Dejó 2 hallazgos: H6 (no queda claro que el clima del turno lo elige el inspector), que ya está corregido, y H7 (el jefe quiere editar el reporte antes de enviarlo), que no se implementa por decisión de diseño: lo firmado por el inspector no se edita, para que el informe mantenga su credibilidad ante el mandante y su valor como evidencia. Registro completo en [docs/pruebas/prueba-entre-pares.md](docs/pruebas/prueba-entre-pares.md).

### Definición de terminado

Acordada por el equipo para todo el proyecto. Una funcionalidad está terminada cuando:

1. Cumple los criterios de aceptación de su historia de usuario ([historias.md](docs/historias.md)).
2. Sus filas del plan de pruebas se corrieron y tienen estado, fecha y quién las corrió.
3. Muestra estado de carga y un mensaje de error escrito por el equipo, no un texto técnico.
4. Respeta la matriz de permisos ([permisos.md](docs/permisos.md)), probado con inspector y con jefe de turno.
5. Está en `main` y funciona en bitacora-ito.vercel.app desde un teléfono.
6. No tiene Issues abiertos que bloqueen el flujo principal.

Lo que no la cumple no se presenta.

## Stack tecnológico

| Para qué | Herramienta |
|---|---|
| Escribir el código | VS Code |
| Guardar y versionar el código | GitHub |
| Publicar la aplicación | Vercel |
| Base de datos y archivos (fotos y PDF) | Supabase |
| Documentar el proyecto | Notion |
| Comunicación del equipo | Slack |
| Asistencia de IA | Claude |

## Cómo se ejecuta

Aplicación desplegada: **https://bitacora-ito.vercel.app**

```bash
# 1. Clonar el repositorio
git clone https://github.com/Bitacora-ITO/bitacora-ito.git
cd bitacora-ito

# 2. Instalar dependencias
npm install

# 3. Configurar las variables de entorno
cp .env.example .env.local
# editar .env.local con las credenciales reales (nunca se suben al repositorio)

# 4. Levantar el entorno de desarrollo
npm run dev
```

Con esos pasos la aplicación se abre en el propio computador, en `http://localhost:3000`, que sirve solo para probar mientras se programa. La versión pública se genera automáticamente en Vercel con cada cambio en la rama `main`.

## Estructura del repositorio

```
bitacora-ito/
├── docs/                    Documentación del proyecto
│   ├── 01-estructura-datos.md
│   ├── 02-uso-de-ia.md
│   ├── historias.md         Historias de usuario y criterios de aceptación
│   ├── prototipo.md         Prototipo navegable, mapas y registro de decisiones
│   ├── etica.md
│   ├── prueba-usuarios.md   Diseño de la prueba, perfiles, plan y sesión piloto
│   ├── pauta-validacion.md  Pauta que se lee en cada sesión
│   ├── robustecimiento.md   Reglas, mensajes y pruebas de rotura (versión 4)
│   ├── arquitectura/        Diagrama de la prueba de concepto
│   ├── despliegue.md        Producción y vista previa en Vercel
│   ├── permisos.md          Matriz de permisos por rol
│   ├── riesgos.md           Checklist de riesgos de seguridad
│   ├── seguridad/           Capturas de las pruebas de seguridad
│   ├── pruebas/             Plan de pruebas, prueba entre pares, backlog y evidencias
│   └── manual-instalacion.md
├── src/                     Código de la aplicación
├── public/                  Archivos estáticos y plantilla Excel del catálogo
├── supabase/migrations/     Estructura de la base de datos
├── android/                 Proyecto para generar el APK
├── pantallas/               Pantallas del prototipo (para Figma)
├── GUIA-FIGMA.md            Cómo está armado el prototipo en Figma
├── .env.example             Ejemplo de variables de entorno (sin credenciales reales)
├── .gitignore               Archivos y carpetas excluidos del repositorio
└── README.md
```

## Ramas y flujo de trabajo

| Rama | Uso |
|---|---|
| `main` | Versión estable. Es la que se publica en Vercel. |
| `dev` | Integración del trabajo del equipo. |

## Equipo

| Integrante | Usuario de GitHub |
|---|---|
| Jaritza Ramírez Valles | `Jariramirez` |
| Alejandra Silva Arroyo | `alejandrasilvaarroyo` |
| Fabián Prada Robles | `fabianpradar` |
| Marcela Arancibia Godoy | `Marcelarac` |

Equipo N.º 1, modalidad online.

## Documentación

- [Estructura de datos](docs/01-estructura-datos.md)
- [Primer uso documentado de IA](docs/02-uso-de-ia.md)
- [Historias de usuario y criterios de aceptación](docs/historias.md)
- [Prototipo navegable: mapa de navegación, estados y registro de decisiones](docs/prototipo.md) · [abrir en Figma](https://www.figma.com/proto/6lebHYRTbcb8f5WOnMW3pv/Sin-t%C3%ADtulo?node-id=1-2&p=f&t=XOez3IwfZ95WUirR-1&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1&starting-point-node-id=1%3A2&show-proto-sidebar=1)
- [Análisis ético, de sostenibilidad e impacto](docs/etica.md)
- [Manual de instalación](docs/manual-instalacion.md)
- [Prueba de usuarios: diseño, perfiles, plan de levantamiento y sesión piloto](docs/prueba-usuarios.md)
- [Pauta de validación](docs/pauta-validacion.md)
- [Robustecimiento funcional: reglas, mensajes y pruebas de rotura](docs/robustecimiento.md)
- [Arquitectura de la prueba de concepto](docs/arquitectura/README.md) · [Despliegue: producción y vista previa](docs/despliegue.md)
- Video del flujo principal: recorrido completo en la versión publicada (inspector registra y firma; jefe de turno consolida y envía)
  
https://github.com/user-attachments/assets/d31c7336-11f3-41f0-bdcc-3f35a99a950f

- [Matriz de permisos](docs/permisos.md) · [Checklist de riesgos de seguridad](docs/riesgos.md)
- [Pruebas y calidad del MVP: plan de pruebas, prueba entre pares y backlog](docs/pruebas/)
- [Evidencia de la prueba de usuarios (Drive restringido)](https://drive.google.com/drive/folders/1tUrYn61Pu5rgfOUttUz2DBbsO1Ho4Enc?usp=sharing)
- [Espacio del proyecto en Notion](https://app.notion.com/p/Grupo-1-08f498f17d47828ca35e8193cb6cd76c)
