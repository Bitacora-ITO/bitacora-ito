// /api/cuentas: cuentas de Supabase Auth de los usuarios del catálogo (semana 10, docs/permisos.md).
// Solo el administrador, con su sesión. Usa la clave secreta, que nunca sale del servidor.
//
//   GET  → usuarios del contrato y su usuario para entrar (si ya tienen cuenta).
//   POST { usuarioId, login } → crea la cuenta (o le da una clave nueva) y devuelve la clave UNA sola vez.
//
// La persona entra con su usuario («jorellana»); Supabase Auth guarda un correo técnico
// (jorellana@usuarios.bitacora-ito.local) que no recibe mensajes. La cuenta se crea ya confirmada.
import { randomInt } from "node:crypto";
import { DOMINIO_USUARIOS, LOGIN_VALIDO, correoTecnico } from "@/lib/supabase";
import { clienteServicio, dentroDelLimite, json, opciones, usuarioDeSolicitud } from "../_servidor/comun";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const METODOS = "GET, POST, OPTIONS";

export function OPTIONS(req: Request) {
  return opciones(req, METODOS);
}

export async function GET(req: Request) {
  const error = (status: number, mensaje: string) => json(req, { ok: false, error: mensaje }, status, METODOS);
  const quien = await usuarioDeSolicitud(req, ["admin"]);
  if (!quien.ok) return error(quien.status, quien.error);
  const sb = clienteServicio()!;
  const { data, error: e } = await sb.from("usuario").select("id, nombre, rol, activo, auth_id")
    .eq("contrato_id", quien.usuario.contratoId).order("nombre");
  if (e) return error(500, `No se pudieron leer los usuarios: ${e.message}`);
  const cuentas = [];
  for (const u of data ?? []) {
    let login: string | null = null;
    if (u.auth_id) {
      const { data: a } = await sb.auth.admin.getUserById(u.auth_id);
      login = a.user?.email?.replace(`@${DOMINIO_USUARIOS}`, "") ?? null;
    }
    cuentas.push({ usuarioId: u.id, nombre: u.nombre, rol: u.rol, activo: u.activo !== false, login });
  }
  return json(req, { ok: true, cuentas }, 200, METODOS);
}

export async function POST(req: Request) {
  const error = (status: number, mensaje: string) => json(req, { ok: false, error: mensaje }, status, METODOS);
  if (!dentroDelLimite(req, 30)) return error(429, "Demasiadas solicitudes seguidas. Intenta de nuevo en unos minutos.");
  const quien = await usuarioDeSolicitud(req, ["admin"]);
  if (!quien.ok) return error(quien.status, quien.error);

  let cuerpo: { usuarioId?: unknown; login?: unknown };
  try {
    cuerpo = await req.json();
  } catch {
    return error(400, "El cuerpo de la solicitud no es JSON válido.");
  }
  const usuarioId = typeof cuerpo.usuarioId === "string" ? cuerpo.usuarioId : "";
  const login = typeof cuerpo.login === "string" ? cuerpo.login.trim().toLowerCase() : "";
  if (!LOGIN_VALIDO.test(login)) {
    return error(400, "El usuario debe tener de 3 a 30 letras minúsculas, números, punto, guion o guion bajo, sin espacios.");
  }

  const sb = clienteServicio()!;
  const { data: u, error: e } = await sb.from("usuario").select("id, nombre, activo, contrato_id, auth_id").eq("id", usuarioId).maybeSingle();
  if (e) return error(500, `No se pudo leer el usuario: ${e.message}`);
  // Solo usuarios activos del contrato del administrador.
  if (!u || u.contrato_id !== quien.usuario.contratoId) return error(404, "El usuario no está en el catálogo de tu contrato.");
  if (u.activo === false) return error(400, "El usuario está inactivo en el catálogo: actívalo antes de darle una cuenta.");

  const clave = claveNueva();
  if (u.auth_id) {
    const { error: e2 } = await sb.auth.admin.updateUserById(u.auth_id, { email: correoTecnico(login), password: clave, email_confirm: true });
    if (e2) return error(/already|exists|registered/i.test(e2.message) ? 409 : 500, mensajeAuth(e2.message));
  } else {
    const { data: creada, error: e2 } = await sb.auth.admin.createUser({
      email: correoTecnico(login), password: clave, email_confirm: true, app_metadata: { usuario_id: u.id },
    });
    if (e2 || !creada.user) return error(e2 && /already|exists|registered/i.test(e2.message) ? 409 : 500, mensajeAuth(e2?.message ?? "sin datos"));
    const { error: e3 } = await sb.from("usuario").update({ auth_id: creada.user.id }).eq("id", u.id);
    if (e3) {
      await sb.auth.admin.deleteUser(creada.user.id); // no deja cuentas sueltas sin usuario
      return error(500, `No se pudo vincular la cuenta al usuario: ${e3.message}`);
    }
  }
  return json(req, { ok: true, usuarioId: u.id, nombre: u.nombre, login, clave }, 200, METODOS);
}

/** Clave inicial de 10 caracteres, sin letras que se confunden (l, 1, o, 0). */
function claveNueva(): string {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 10; i++) s += letras[randomInt(letras.length)];
  return s;
}

function mensajeAuth(m: string): string {
  if (/already|exists|registered/i.test(m)) return "Ese usuario ya lo tiene otra persona. Elige otro.";
  return `Supabase Auth rechazó la cuenta: ${m}`;
}
