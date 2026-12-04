"use client";
// Quién usa este teléfono y con qué rol.
//
// Semana 10 (docs/permisos.md): cada persona entra con su usuario y su propia clave, y la revisa Supabase Auth,
// no el teléfono. El rol y el contrato salen de la fila de `usuario` vinculada a la cuenta (`usuario.auth_id`),
// nunca de lo que elija la pantalla. Se eliminó la clave única de la maqueta (1234).
//
// La sesión de Supabase queda guardada en el teléfono (lib/supabase.ts) para trabajar sin señal. Para firmar
// la parte sin señal, al entrar se guarda una huella de la clave (PBKDF2 con sal, nunca la clave); la firma
// la compara con esa huella. La base igual decide: solo acepta la firma de quien tiene la sesión abierta.
import { db } from "./db";
import { useConsulta } from "@/hooks/useConsulta";
import { CLAVES } from "./repositorio";
import { LOGIN_VALIDO, correoTecnico, obtenerSupabase } from "./supabase";
import type { RolApp, Usuario } from "./types";

const CLAVE_USUARIO = CLAVES.usuario; // «usuarioActual», la que usan repositorio.ts y envio.ts
const CLAVE_ROL = "rolActual"; // misma clave que catalogo.ts (sesionElegida)
const CLAVE_HUELLA = "sesion.huellaClave";
const CLAVE_SAL = "sesion.salClave";

export interface Sesion {
  usuario?: Usuario;
  rol: RolApp;
}

export async function obtenerSesion(): Promise<Sesion> {
  const [u, r] = await Promise.all([db.ajustes.get(CLAVE_USUARIO), db.ajustes.get(CLAVE_ROL)]);
  const usuario = u ? await db.usuarios.get(u.valor) : undefined;
  const rol = (r?.valor as RolApp | undefined) ?? usuario?.rol ?? "inspector";
  return { usuario, rol };
}

/** true si hay una sesión de Supabase guardada en el teléfono y un usuario elegido (funciona sin señal). */
export async function haySesionValida(): Promise<boolean> {
  const sb = obtenerSupabase();
  if (!sb) return false;
  const [{ data }, rol] = await Promise.all([sb.auth.getSession(), db.ajustes.get(CLAVE_ROL)]);
  return Boolean(data.session && rol?.valor);
}

/**
 * Inicia sesión con Supabase Auth. Si la clave no es correcta o la cuenta no está vinculada a un usuario
 * activo del catálogo, no entra. Deja en el teléfono el usuario, su rol y su contrato.
 */
export async function iniciarSesion(login: string, clave: string): Promise<void> {
  const sb = obtenerSupabase();
  if (!sb) throw new Error("La app no tiene configurado Supabase: no se puede validar la clave.");
  const usuarioLimpio = login.trim().toLowerCase();
  if (!usuarioLimpio || !clave) throw new Error("Escribe tu usuario y tu clave.");
  if (!LOGIN_VALIDO.test(usuarioLimpio)) throw new Error("Usuario o clave incorrectos.");

  const { data, error } = await sb.auth.signInWithPassword({ email: correoTecnico(usuarioLimpio), password: clave });
  if (error || !data.user) {
    if (error && /fetch|network|Failed to fetch/i.test(error.message)) throw new Error("Sin conexión: para entrar la primera vez se necesita señal.");
    throw new Error("Usuario o clave incorrectos.");
  }

  const { data: fila, error: e2 } = await sb.from("usuario").select("id, nombre, rol, activo, contrato_id").eq("auth_id", data.user.id).maybeSingle();
  if (e2 || !fila || fila.activo === false || !fila.contrato_id) {
    await sb.auth.signOut();
    throw new Error("Tu cuenta no está activa en el catálogo del contrato. Pide ayuda al administrador.");
  }

  const usuario: Usuario = {
    id: String(fila.id), nombre: String(fila.nombre), rol: String(fila.rol) as RolApp,
    contratoId: String(fila.contrato_id), activo: true,
  };
  const { sal, huella } = await huellaNueva(clave);
  await db.usuarios.put(usuario);
  await db.ajustes.bulkPut([
    { clave: CLAVE_USUARIO, valor: usuario.id },
    { clave: CLAVE_ROL, valor: usuario.rol },
    { clave: CLAVES.contrato, valor: usuario.contratoId! },
    { clave: CLAVE_SAL, valor: sal },
    { clave: CLAVE_HUELLA, valor: huella },
  ]);

  // Con la sesión abierta ya se puede leer el catálogo del contrato (antes de entrar no se lee nada).
  try {
    const { descargarCatalogo } = await import("./catalogo");
    await descargarCatalogo();
  } catch { /* sin catálogo publicado o sin señal: queda el local y el aviso lo ofrece después */ }
}

/** Firma: la persona confirma con su clave. Se compara con la huella guardada al entrar (sirve sin señal). */
export async function firmaValida(clave: string): Promise<boolean> {
  const [sal, huella] = await Promise.all([db.ajustes.get(CLAVE_SAL), db.ajustes.get(CLAVE_HUELLA)]);
  if (!sal?.valor || !huella?.valor || !clave) return false;
  return (await derivar(clave, sal.valor)) === huella.valor;
}

/** Cierra la sesión en Supabase y borra del teléfono quién la usaba (los datos del turno quedan). */
export async function cerrarSesion(): Promise<void> {
  const sb = obtenerSupabase();
  try { await sb?.auth.signOut({ scope: "local" }); } catch { /* sin señal: igual se borra la sesión local */ }
  await db.ajustes.bulkDelete([CLAVE_USUARIO, CLAVE_ROL, CLAVE_SAL, CLAVE_HUELLA]);
}

/** Pantalla de inicio de cada rol. */
export function inicioDeRol(rol: RolApp): string {
  return rol === "admin" ? "/admin" : "/";
}

/**
 * Qué pantallas ve cada rol: el inspector todo menos /jefe, /admin y la vista previa del PDF (el PDF es solo
 * del jefe de turno); el jefe, su inicio y /jefe; el administrador, /admin.
 * La pantalla solo ordena: lo que decide es la base (RLS) y el servidor (docs/permisos.md §3).
 */
export function rutaPermitida(rol: RolApp, ruta: string): boolean {
  const r = ruta.replace(/\/+$/, "") || "/";
  if (rol === "admin") return r === "/admin";
  if (rol === "jefatura") return r === "/" || r === "/jefe";
  return r !== "/jefe" && r !== "/admin" && r !== "/vista-previa";
}

/** Sesión reactiva para las pantallas (undefined mientras carga). */
export function useSesion(): Sesion | undefined {
  return useConsulta(() => obtenerSesion(), []).datos;
}

// ───────────────────────── Huella de la clave para firmar sin señal ─────────────────────────

const aBase64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b)));
const deBase64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derivar(clave: string, salBase64: string): Promise<string> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: deBase64(salBase64), iterations: 150_000 }, base, 256);
  return aBase64(bits);
}

async function huellaNueva(clave: string): Promise<{ sal: string; huella: string }> {
  const sal = aBase64(crypto.getRandomValues(new Uint8Array(16)));
  return { sal, huella: await derivar(clave, sal) };
}
