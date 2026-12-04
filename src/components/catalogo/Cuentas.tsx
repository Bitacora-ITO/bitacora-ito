"use client";
// Cuentas para entrar (semana 10): el administrador crea la cuenta de cada usuario del catálogo, o le da una
// clave nueva si la olvidó. La clave la genera el servidor y se muestra una sola vez: se anota y se entrega
// en persona. La app no la guarda en ninguna parte (docs/permisos.md §4).
import { useCallback, useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { encabezadosApi } from "@/lib/supabase";
import { etiquetaRol } from "@/lib/catalogo-excel";
import type { RolApp } from "@/lib/types";
import { Aviso, Chip, Giro, MensajeError, estilos as s } from "../ui";
import { IcoCheck } from "../iconos";
import a from "@/app/admin/admin.module.css";

interface Cuenta { usuarioId: string; nombre: string; rol: RolApp; activo: boolean; login: string | null }
interface ClaveNueva { nombre: string; login: string; clave: string }

function urlCuentas(): string | null {
  const enApk = Capacitor.isNativePlatform() || process.env.NEXT_PUBLIC_BUILD_TARGET === "capacitor";
  if (!enApk) return "/api/cuentas";
  const base = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
  return base ? `${base}/api/cuentas` : null;
}

/** Sugerencia de usuario: inicial del nombre + primer apellido, sin tildes («Jorge Orellana S.» → «jorellana»). */
function sugerirLogin(nombre: string): string {
  const partes = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
  if (!partes.length) return "";
  return partes.length === 1 ? partes[0] : `${partes[0][0]}${partes[1]}`;
}

export default function Cuentas({ conectado }: { conectado: boolean }) {
  const [cuentas, setCuentas] = useState<Cuenta[]>();
  const [logins, setLogins] = useState<Record<string, string>>({});
  const [trabajando, setTrabajando] = useState<string>();
  const [error, setError] = useState<string>();
  const [nueva, setNueva] = useState<ClaveNueva>();

  const cargar = useCallback(async () => {
    const url = urlCuentas();
    if (!url) { setError("Falta configurar NEXT_PUBLIC_API_URL (dirección de Vercel) en el APK."); return; }
    setError(undefined);
    try {
      const r = await fetch(url, { headers: await encabezadosApi() });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; cuentas?: Cuenta[]; error?: string } | null;
      if (!r.ok || !j?.ok || !j.cuentas) throw new Error(j?.error ?? `El servidor respondió ${r.status}.`);
      setCuentas(j.cuentas);
      setLogins(Object.fromEntries(j.cuentas.map((c) => [c.usuarioId, c.login ?? sugerirLogin(c.nombre)])));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => { if (conectado) void cargar(); }, [conectado, cargar]);

  async function darClave(c: Cuenta) {
    const url = urlCuentas();
    if (!url) return;
    setTrabajando(c.usuarioId); setError(undefined); setNueva(undefined);
    try {
      const r = await fetch(url, { method: "POST", headers: await encabezadosApi(), body: JSON.stringify({ usuarioId: c.usuarioId, login: logins[c.usuarioId] ?? "" }) });
      const j = (await r.json().catch(() => null)) as ({ ok?: boolean; error?: string } & Partial<ClaveNueva>) | null;
      if (!r.ok || !j?.ok || !j.clave || !j.login) throw new Error(j?.error ?? `El servidor respondió ${r.status}.`);
      setNueva({ nombre: c.nombre, login: j.login, clave: j.clave });
      await cargar();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setTrabajando(undefined);
    }
  }

  return (
    <div className={a.grupo}>
      <div className={a.grupoTitulo}><span>Cuentas para entrar</span>{cuentas && <span className={a.totales}>{cuentas.filter((c) => c.login).length} de {cuentas.length} con cuenta</span>}</div>
      <span className={s.textoSuave}>
        Cada persona entra con su propio usuario y clave. La clave se muestra una sola vez: anótala y entrégala en persona.
      </span>
      {!conectado && <p className={s.textoSuave}>Sin señal: para crear cuentas se necesita conexión.</p>}
      {error && <MensajeError>{error}</MensajeError>}
      {nueva && (
        <Aviso tono="verde" icono={<IcoCheck />} titulo={`Cuenta de ${nueva.nombre}`}>
          Usuario: <b>{nueva.login}</b> · Clave: <b style={{ fontFamily: "monospace", fontSize: 16 }}>{nueva.clave}</b>
          <br />No se vuelve a mostrar. Si se pierde, usa «Nueva clave».
        </Aviso>
      )}
      {conectado && !cuentas && !error && <p className={s.textoSuave}><Giro chico /> Leyendo las cuentas…</p>}
      {cuentas?.filter((c) => c.activo).map((c) => (
        <div key={c.usuarioId} className={a.paso} style={{ padding: "10px 0", alignItems: "center" }}>
          <div className={a.pasoCuerpo} style={{ gap: 4 }}>
            <b>{c.nombre} <Chip tono={c.login ? "teal" : "gris"}>{c.login ? "Con cuenta" : "Sin cuenta"}</Chip></b>
            <span className={a.totales}>{etiquetaRol(c.rol)}</span>
            <input className={s.entrada} aria-label={`Usuario de ${c.nombre}`} value={logins[c.usuarioId] ?? ""} autoCapitalize="none" spellCheck={false}
              onChange={(e) => setLogins((l) => ({ ...l, [c.usuarioId]: e.target.value }))} disabled={!!trabajando} />
            <button className={`${s.botonSecundario} ${s.botonChico}`} onClick={() => darClave(c)} disabled={!conectado || !!trabajando || !logins[c.usuarioId]}>
              {trabajando === c.usuarioId ? <><Giro chico /> Creando…</> : c.login ? "Nueva clave" : "Crear cuenta"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
