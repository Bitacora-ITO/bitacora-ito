"use client";
// Pantalla de ingreso (semana 10): la persona escribe su usuario y su propia clave, y la revisa Supabase Auth.
// No muestra la lista de nombres: sin sesión nadie puede leer la tabla de usuarios (docs/permisos.md).
// El rol que trae la cuenta en el catálogo define qué pantallas ve.
import { useState } from "react";
import { iniciarSesion } from "@/lib/sesion";
import { Etiqueta, Giro, MensajeError, estilos as s } from "../ui";

export default function ElegirIdentidad({ alElegir }: { alElegir: () => Promise<void> }) {
  const [usuario, setUsuario] = useState("");
  const [clave, setClave] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [fallo, setFallo] = useState<string>();

  async function entrar(ev: React.FormEvent) {
    ev.preventDefault();
    setEntrando(true); setFallo(undefined);
    try {
      await iniciarSesion(usuario, clave);
      setClave("");
      await alElegir();
    } catch (e) {
      setFallo(e instanceof Error ? e.message : String(e));
      setEntrando(false);
    }
  }

  return (
    <main className={s.pantalla}>
      <form className={s.cuerpo} onSubmit={entrar}>
        <h1 className={s.h1}>Bitácora ITO</h1>
        <p className={s.textoSuave}>
          Escribe tu usuario y tu clave. Cada rol ve solo lo suyo: el inspector registra su parte, el jefe de
          turno consolida el día y envía el correo al mandante, y el administrador carga el catálogo.
        </p>

        <Etiqueta htmlFor="usuario">Usuario</Etiqueta>
        <input id="usuario" className={s.entrada} type="text" autoComplete="username" autoCapitalize="none" spellCheck={false}
          placeholder="Por ejemplo, jorellana" value={usuario} onChange={(e) => setUsuario(e.target.value)} disabled={entrando} />

        <Etiqueta htmlFor="clave">Clave</Etiqueta>
        <input id="clave" className={s.entrada} type="password" autoComplete="current-password"
          value={clave} onChange={(e) => setClave(e.target.value)} disabled={entrando} />

        {fallo && <MensajeError>{fallo}</MensajeError>}
        <button type="submit" className={s.botonPrimario} disabled={entrando || !usuario.trim() || !clave}>
          {entrando ? <><Giro chico /> Entrando…</> : "Entrar"}
        </button>
        <p className={s.textoSuave} style={{ fontSize: 13, textAlign: "center" }}>
          ¿No tienes usuario o olvidaste tu clave? Pídesela al administrador del contrato.
        </p>
      </form>
    </main>
  );
}
