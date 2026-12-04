-- 0004 · Permisos reales (semana 10): cuentas de Supabase Auth y reglas RLS por rol.
--
-- Especificación: docs/permisos.md (matriz y sección 3.1). Pruebas: docs/riesgos.md.
--
-- Reemplaza el acceso de maqueta de 0001 y 0002 (reglas `maqueta_*`: cualquiera con la clave pública
-- leía y cambiaba todo). Desde aquí:
--   · sin sesión (rol anon) no se puede leer ni escribir nada;
--   · cada cuenta de Supabase Auth se vincula a una fila de `usuario` (`usuario.auth_id`);
--   · el inspector ve lo de su contrato y solo cambia sus partes abiertas (sin firmar);
--   · el jefe de turno ve solo las partes firmadas, consolida y envía;
--   · el administrador mantiene el catálogo y no ve registros ni informes.
-- Además: quita `usuario.correo` (datos mínimos, Ley 21.719), deja privadas las fotos y fija el
-- `search_path` de las funciones de 0003 (avisos de Supabase).

begin;

-- ───────────────────────── 1. Cuenta ↔ usuario y datos mínimos ─────────────────────────

alter table public.usuario
  add column if not exists auth_id uuid unique references auth.users (id) on delete set null;

alter table public.usuario drop column if exists correo;

-- ───────────────────────── 2. Funciones de apoyo ─────────────────────────
-- `security definer` para que las reglas consulten `usuario` y `reporte` sin depender de sus propias
-- reglas (evita recursión). `search_path` vacío: todo va con el esquema escrito.

create or replace function public.mi_usuario_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id from public.usuario u where u.auth_id = (select auth.uid()) and u.activo limit 1
$$;

create or replace function public.mi_contrato_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.contrato_id from public.usuario u where u.auth_id = (select auth.uid()) and u.activo limit 1
$$;

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select u.rol from public.usuario u where u.auth_id = (select auth.uid()) and u.activo limit 1
$$;

-- Texto → uuid sin error (las carpetas de Storage pueden tener otros nombres, como «sin-reporte»).
create or replace function public.texto_a_uuid(t text) returns uuid
language sql immutable set search_path = '' as $$
  select case when t ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then t::uuid end
$$;

-- ¿La persona puede ver este reporte y lo que cuelga de él?
-- Inspector: todo su contrato. Jefe de turno: solo partes firmadas (`entregado_en` con valor).
create or replace function public.puede_ver_reporte(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.reporte r
    where r.id = rid
      and r.contrato_id = public.mi_contrato_id()
      and (public.mi_rol() = 'inspector' or (public.mi_rol() = 'jefatura' and r.entregado_en is not null))
  )
$$;

-- ¿La persona puede cambiar este reporte? Solo el inspector que lo elaboró y mientras no esté firmado.
create or replace function public.puede_editar_reporte(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.reporte r
    where r.id = rid
      and public.mi_rol() = 'inspector'
      and r.elaborado_por = public.mi_usuario_id()
      and r.entregado_en is null
  )
$$;

-- ¿El reporte es del contrato de la persona? (para `envio`, que no tiene `contrato_id`).
create or replace function public.reporte_del_contrato(rid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.reporte r where r.id = rid and r.contrato_id = public.mi_contrato_id())
$$;

-- Correlativo del informe: el jefe de turno solo puede subirlo, y solo en su contrato.
-- Es la única forma en que el jefe cambia `contrato` (no tiene permiso directo sobre la tabla).
create or replace function public.avanzar_correlativo(n integer) returns void
language sql volatile security definer set search_path = '' as $$
  update public.contrato c set ultimo_correlativo = n
  where c.id = public.mi_contrato_id() and public.mi_rol() = 'jefatura' and c.ultimo_correlativo < n
$$;

revoke all on function public.mi_usuario_id(), public.mi_contrato_id(), public.mi_rol(),
  public.puede_ver_reporte(uuid), public.puede_editar_reporte(uuid), public.reporte_del_contrato(uuid),
  public.avanzar_correlativo(integer) from public, anon;
grant execute on function public.mi_usuario_id(), public.mi_contrato_id(), public.mi_rol(),
  public.puede_ver_reporte(uuid), public.puede_editar_reporte(uuid), public.reporte_del_contrato(uuid),
  public.avanzar_correlativo(integer), public.texto_a_uuid(text) to authenticated;

-- Avisos de Supabase sobre 0003: `search_path` fijo.
alter function public.validar_hora_registro() set search_path = '';
alter function public.validar_max_fotos_registro() set search_path = '';

-- ───────────────────────── 3. Fuera las reglas de maqueta ─────────────────────────

do $$
declare p record;
begin
  for p in
    select schemaname, tablename, policyname from pg_policies
    where (schemaname = 'public' or (schemaname = 'storage' and tablename = 'objects'))
      and policyname like 'maqueta\_%'
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- Denegar por defecto: sin sesión no hay permisos sobre ninguna tabla.
revoke all on all tables in schema public from anon;

-- Con sesión, las reglas de abajo deciden fila por fila.
grant select, insert, update on all tables in schema public to authenticated;
grant delete on public.area_turno, public.registro, public.alerta, public.fotografia to authenticated;

-- `usuario`: nadie cambia `auth_id` desde la app (lo vincula el servidor al crear la cuenta).
revoke insert, update on public.usuario from authenticated;
grant insert (id, nombre, rol, activo, contrato_id) on public.usuario to authenticated;
grant update (id, nombre, rol, activo, contrato_id) on public.usuario to authenticated;

-- ───────────────────────── 4. Reglas por tabla (docs/permisos.md §3.1) ─────────────────────────

-- usuario: todos leen los de su contrato; solo el administrador crea y modifica.
create policy usuario_leer on public.usuario for select to authenticated
  using (contrato_id = public.mi_contrato_id());
create policy usuario_crear on public.usuario for insert to authenticated
  with check (public.mi_rol() = 'admin' and contrato_id = public.mi_contrato_id());
create policy usuario_modificar on public.usuario for update to authenticated
  using (public.mi_rol() = 'admin' and contrato_id = public.mi_contrato_id())
  with check (public.mi_rol() = 'admin' and contrato_id = public.mi_contrato_id());

-- contrato: todos leen el suyo; solo el administrador lo modifica (el jefe, el correlativo por función).
create policy contrato_leer on public.contrato for select to authenticated
  using (id = public.mi_contrato_id());
create policy contrato_crear on public.contrato for insert to authenticated
  with check (public.mi_rol() = 'admin' and id = public.mi_contrato_id());
create policy contrato_modificar on public.contrato for update to authenticated
  using (public.mi_rol() = 'admin' and id = public.mi_contrato_id())
  with check (public.mi_rol() = 'admin' and id = public.mi_contrato_id());

-- empresa, frente (áreas) y catalogo_version: todos leen; solo el administrador crea y modifica.
do $$
declare t text;
begin
  foreach t in array array['empresa', 'frente', 'catalogo_version'] loop
    execute format('create policy %I on public.%I for select to authenticated using (contrato_id = public.mi_contrato_id())', t || '_leer', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.mi_rol() = ''admin'' and contrato_id = public.mi_contrato_id())', t || '_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.mi_rol() = ''admin'' and contrato_id = public.mi_contrato_id()) with check (public.mi_rol() = ''admin'' and contrato_id = public.mi_contrato_id())', t || '_modificar', t);
  end loop;
end $$;

-- rol_turno: el inspector lee y cambia el propio; jefe y administrador leen los del contrato.
create policy rol_turno_leer on public.rol_turno for select to authenticated
  using (contrato_id = public.mi_contrato_id()
         and (usuario_id = public.mi_usuario_id() or public.mi_rol() in ('jefatura', 'admin')));
create policy rol_turno_crear on public.rol_turno for insert to authenticated
  with check (usuario_id = public.mi_usuario_id() and contrato_id = public.mi_contrato_id());
create policy rol_turno_modificar on public.rol_turno for update to authenticated
  using (usuario_id = public.mi_usuario_id())
  with check (usuario_id = public.mi_usuario_id() and contrato_id = public.mi_contrato_id());

-- reporte: el inspector lee los de su contrato y crea o cambia los propios mientras estén abiertos
-- (firmar es el último cambio: llena `entregado_en`). El jefe lee solo los firmados. Nadie borra.
create policy reporte_leer on public.reporte for select to authenticated
  using (contrato_id = public.mi_contrato_id()
         and (public.mi_rol() = 'inspector' or (public.mi_rol() = 'jefatura' and entregado_en is not null)));
create policy reporte_crear on public.reporte for insert to authenticated
  with check (public.mi_rol() = 'inspector' and elaborado_por = public.mi_usuario_id()
              and contrato_id = public.mi_contrato_id()
              and (aprobado_por is null or aprobado_por = public.mi_usuario_id()));
create policy reporte_modificar on public.reporte for update to authenticated
  using (public.mi_rol() = 'inspector' and elaborado_por = public.mi_usuario_id() and entregado_en is null)
  with check (elaborado_por = public.mi_usuario_id() and contrato_id = public.mi_contrato_id()
              and (aprobado_por is null or aprobado_por = public.mi_usuario_id()));

-- area_turno, registro, alerta y fotografia: se ven como su reporte; se crean, cambian y borran
-- solo en un reporte propio y abierto (quitar = borrar; restaurar = volver a crear).
do $$
declare t text;
begin
  foreach t in array array['area_turno', 'registro', 'alerta', 'fotografia'] loop
    execute format('create policy %I on public.%I for select to authenticated using (public.puede_ver_reporte(reporte_id))', t || '_leer', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.puede_editar_reporte(reporte_id))', t || '_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.puede_editar_reporte(reporte_id)) with check (public.puede_editar_reporte(reporte_id))', t || '_modificar', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.puede_editar_reporte(reporte_id))', t || '_borrar', t);
  end loop;
end $$;

-- consolidado y envio: solo el jefe de turno de ese contrato.
create policy consolidado_leer on public.consolidado for select to authenticated
  using (public.mi_rol() = 'jefatura' and contrato_id = public.mi_contrato_id());
create policy consolidado_crear on public.consolidado for insert to authenticated
  with check (public.mi_rol() = 'jefatura' and contrato_id = public.mi_contrato_id());
create policy consolidado_modificar on public.consolidado for update to authenticated
  using (public.mi_rol() = 'jefatura' and contrato_id = public.mi_contrato_id())
  with check (public.mi_rol() = 'jefatura' and contrato_id = public.mi_contrato_id());

create policy envio_leer on public.envio for select to authenticated
  using (public.mi_rol() = 'jefatura' and public.reporte_del_contrato(reporte_id));
create policy envio_crear on public.envio for insert to authenticated
  with check (public.mi_rol() = 'jefatura' and public.reporte_del_contrato(reporte_id));
create policy envio_modificar on public.envio for update to authenticated
  using (public.mi_rol() = 'jefatura' and public.reporte_del_contrato(reporte_id))
  with check (public.mi_rol() = 'jefatura' and public.reporte_del_contrato(reporte_id));

-- ───────────────────────── 5. Archivos (Storage) ─────────────────────────

-- Fotos privadas: se ven con enlaces firmados de corta duración, no con un enlace público.
update storage.buckets set public = false where id = 'fotos';

-- fotos/<reporte_id>/<foto_id>.jpg: se ven como su reporte; se suben solo a un reporte propio y abierto.
create policy fotos_leer on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.puede_ver_reporte(public.texto_a_uuid((storage.foldername(name))[1])));
create policy fotos_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.puede_editar_reporte(public.texto_a_uuid((storage.foldername(name))[1])));
create policy fotos_reemplazar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.puede_editar_reporte(public.texto_a_uuid((storage.foldername(name))[1])))
  with check (bucket_id = 'fotos' and public.puede_editar_reporte(public.texto_a_uuid((storage.foldername(name))[1])));

-- reportes/ (PDF): solo el jefe de turno.
create policy reportes_leer on storage.objects for select to authenticated
  using (bucket_id = 'reportes' and public.mi_rol() = 'jefatura');
create policy reportes_subir on storage.objects for insert to authenticated
  with check (bucket_id = 'reportes' and public.mi_rol() = 'jefatura');
create policy reportes_reemplazar on storage.objects for update to authenticated
  using (bucket_id = 'reportes' and public.mi_rol() = 'jefatura')
  with check (bucket_id = 'reportes' and public.mi_rol() = 'jefatura');

commit;

notify pgrst, 'reload schema';
