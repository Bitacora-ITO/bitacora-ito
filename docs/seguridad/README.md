# Evidencia de seguridad

Capturas y enlaces que demuestran cada control de [permisos.md](../permisos.md) y cada prueba de [riesgos.md](../riesgos.md). **Ninguna captura debe mostrar una clave:** se tapan antes de subirlas.

| N.º | Captura o enlace | Qué demuestra | Archivo | Estado |
|---|---|---|---|---|
| 1 | Pantalla de ingreso con usuario y clave propia | Inicio de sesión | `01-ingreso.png` | ✅ Disponible |
| 2 | Mensaje al entrar con clave equivocada | Prueba 1 | `02-clave-incorrecta.png` | ✅ Disponible |
| 3 | Usuarios en Supabase (Authentication), sin claves | Una cuenta por persona | `03-usuarios-supabase.png` | ✅ Disponible |
| 4 | Reglas RLS de las tablas en Supabase (Policies) | RLS aplicado | `04-reglas-rls.png` | ✅ Disponible |
| 5 | Inspector A ve el registro de B, pero no puede editarlo ni quitarlo | Prueba 2 | `05-propios.png` | ✅ Disponible |
| 6 | Inspector que escribe `/jefe` y es rechazado | Prueba 3 (pantalla) | `06-sin-boton-pantalla.png` | ✅ Disponible |
| 7 | Respuesta vacía o rechazada al pedir datos sin sesión | Prueba 3 (base y servidor) | `07-sin-boton-base.png` | ✅ Disponible |
| 8 | API keys de Supabase con la fecha de la clave nueva (clave tapada) | Clave rotada | `08-clave-rotada.png` | ✅ Disponible |
| 9 | Variables de Vercel (solo nombres, sin valores) | Variables de entorno | `09-variables-vercel.png` | ✅ Disponible |
| 10 | Página `/api/salud` con todo configurado | Prueba 4 | `10-salud.png` | ✅ Disponible |
| 11 | [`.env.example`](../../.env.example) en GitHub | Claves fuera del código | Enlace | ✅ Disponible |
| 12 | Migración `supabase/migrations/0004_permisos_rls.sql` en GitHub | RLS en el código | Enlace | ✅ Disponible |
