// Utilidades de las funciones de Vercel (solo servidor). La carpeta `_servidor` no genera rutas.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Orígenes que pueden llamar a la API desde otro dominio (el APK y el desarrollo local). */
function origenesPermitidos(): Set<string> {
  const s = new Set<string>([
    "https://localhost", // APK Android de Capacitor (androidScheme https)
    "capacitor://localhost", // APK iOS de Capacitor
    "http://localhost:3000",
    "http://localhost:3100",
  ]);
  // Dominio propio en Vercel (variables de sistema que Vercel define solo).
  for (const v of [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]) {
    if (v) s.add(`https://${v.replace(/^https?:\/\//, "")}`);
  }
  if (process.env.NEXT_PUBLIC_API_URL) s.add(process.env.NEXT_PUBLIC_API_URL.replace(/\/+$/, ""));
  return s;
}

export function encabezadosCors(req: Request, metodos = "POST, OPTIONS"): Record<string, string> {
  const origen = req.headers.get("origin");
  const h: Record<string, string> = {
    "Access-Control-Allow-Methods": metodos,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origen && origenesPermitidos().has(origen)) h["Access-Control-Allow-Origin"] = origen;
  return h;
}

export function json(req: Request, cuerpo: unknown, status = 200, metodos?: string): Response {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...encabezadosCors(req, metodos) },
  });
}

export function opciones(req: Request, metodos?: string): Response {
  return new Response(null, { status: 204, headers: encabezadosCors(req, metodos) });
}

// ───────────────────────── Sesión y rol (semana 10) ─────────────────────────
// «La pantalla ordena, el servidor decide»: cada función revisa quién llama con el token de su sesión de
// Supabase Auth (encabezado Authorization) y busca su rol en `usuario`. El código fijo que iba dentro de la
// app (x-bitacora-token) se eliminó: no identificaba a nadie.

/** Cliente con la clave secreta. Solo en el servidor; ignora RLS, así que se usa con cuidado. */
export function clienteServicio(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !clave) return null;
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface UsuarioSesion { authId: string; id: string; nombre: string; rol: "inspector" | "jefatura" | "admin"; contratoId: string }

export type ResultadoSesion = { ok: true; usuario: UsuarioSesion } | { ok: false; status: 401 | 403 | 500; error: string };

/** Revisa el token de la solicitud y devuelve el usuario activo vinculado a la cuenta, con su rol. */
export async function usuarioDeSolicitud(req: Request, rolesPermitidos: UsuarioSesion["rol"][]): Promise<ResultadoSesion> {
  const sb = clienteServicio();
  if (!sb) return { ok: false, status: 500, error: "El servidor no tiene configurado NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY." };
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { ok: false, status: 401, error: "Falta iniciar sesión." };
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return { ok: false, status: 401, error: "La sesión no es válida o expiró. Vuelve a entrar." };
  const { data: u, error: e2 } = await sb.from("usuario").select("id, nombre, rol, activo, contrato_id").eq("auth_id", data.user.id).maybeSingle();
  if (e2) return { ok: false, status: 500, error: `No se pudo revisar el usuario: ${e2.message}` };
  if (!u || u.activo === false || !u.contrato_id) return { ok: false, status: 403, error: "La cuenta no está activa en el catálogo del contrato." };
  const usuario: UsuarioSesion = { authId: data.user.id, id: u.id, nombre: u.nombre, rol: u.rol, contratoId: u.contrato_id };
  if (!rolesPermitidos.includes(usuario.rol)) return { ok: false, status: 403, error: "Tu rol no tiene permiso para esta acción." };
  return { ok: true, usuario };
}

const CORREO = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/;
export const esCorreo = (s: string) => CORREO.test(s);

/** Lista de MAIL_DESTINATARIOS_PERMITIDOS: correos exactos o dominios («empresa.cl» o «@empresa.cl»). */
export function listaPermitidos(): string[] {
  return (process.env.MAIL_DESTINATARIOS_PERMITIDOS ?? "")
    .split(/[,;\s]+/)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

export function destinatarioPermitido(correo: string, lista = listaPermitidos()): boolean {
  const c = correo.trim().toLowerCase();
  const dominio = c.slice(c.lastIndexOf("@") + 1);
  return lista.some((p) => (p.includes("@") && !p.startsWith("@") ? p === c : p.replace(/^@/, "") === dominio));
}

/** Límite simple por IP (por instancia de la función): frena el abuso sin depender de otro servicio. */
const visitas = new Map<string, number[]>();
export function dentroDelLimite(req: Request, maximo = 20, ventanaMs = 10 * 60_000): boolean {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconocida";
  const ahora = Date.now();
  const lista = (visitas.get(ip) ?? []).filter((t) => ahora - t < ventanaMs);
  lista.push(ahora);
  visitas.set(ip, lista);
  if (visitas.size > 5000) visitas.clear();
  return lista.length <= maximo;
}

export const escaparHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
