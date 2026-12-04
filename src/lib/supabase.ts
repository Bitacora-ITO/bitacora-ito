// Cliente de Supabase para el navegador y el APK (clave pública «anon» + sesión de Supabase Auth).
// Si faltan las variables, `obtenerSupabase()` devuelve null y la app no deja entrar (no hay con quién validar la clave).
// La clave secreta (SUPABASE_SERVICE_ROLE_KEY) NUNCA se usa aquí: es solo del servidor (src/app/api).
//
// Semana 10: la clave pública ya no abre la base. Las reglas RLS (migración 0004) solo responden a quien
// inició sesión, y solo con lo que su rol puede ver. La sesión queda guardada en el teléfono y se renueva
// sola al volver la señal, para que la app siga funcionando sin conexión.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Next reemplaza estas referencias literales al compilar (también en la exportación del APK).
const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const CLAVE_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const BUCKET_FOTOS = "fotos";
export const BUCKET_REPORTES = "reportes";

export const supabaseConfigurado = Boolean(URL_SUPABASE && CLAVE_ANON);

/**
 * Supabase Auth pide un identificador con forma de correo. La persona escribe solo su usuario
 * («jorellana») y la app arma uno técnico que no pertenece a nadie ni recibe mensajes
 * (docs/permisos.md §4: el correo del usuario dejó de pedirse).
 */
export const DOMINIO_USUARIOS = "usuarios.bitacora-ito.local";
export const LOGIN_VALIDO = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const correoTecnico = (login: string) => `${login.trim().toLowerCase()}@${DOMINIO_USUARIOS}`;

let cliente: SupabaseClient | null = null;

/** Cliente único de Supabase, o null si no está configurado. */
export function obtenerSupabase(): SupabaseClient | null {
  if (!supabaseConfigurado) return null;
  if (!cliente) {
    cliente = createClient(URL_SUPABASE, CLAVE_ANON, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "bitacora-ito.sesion" },
    });
  }
  return cliente;
}

/** Token de la sesión actual (para llamar a las funciones del servidor), o null si no hay sesión. */
export async function tokenDeSesion(): Promise<string | null> {
  const sb = obtenerSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

/** Encabezados para las funciones de Vercel: el servidor revisa la sesión y el rol con este token. */
export async function encabezadosApi(): Promise<Record<string, string>> {
  const token = await tokenDeSesion();
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

/** Ruta del PDF de un reporte dentro del bucket `reportes`. Se sobrescribe si el PDF se vuelve a generar. */
export function rutaPdfReporte(r: { id: string; fecha: string; turno: string }): string {
  return `${r.fecha}/${r.id}-${r.turno}.pdf`;
}

/** Ruta de una fotografía dentro del bucket `fotos`. */
export function rutaFoto(fotoId: string, reporteId?: string): string {
  return `${reporteId ?? "sin-reporte"}/${fotoId}.jpg`;
}
