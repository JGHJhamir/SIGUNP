import React, { useState } from "react";
import {
  ArrowLeft,
  AtSign,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Copy,
  Check,
  ShieldCheck,
  Loader2
} from "lucide-react";
import { TecladoPinVirtual } from "./TecladoPinVirtual";

export function FormularioRecuperacion({
  tema,
  volverALogin,
  mensaje,
  cargando,
  usuarioRec,
  setUsuarioRec,
  llaveRec,
  setLlaveRec,
  nuevoPinRec,
  setNuevoPinRec,
  nuevaLlaveRotada,
  ejecutarRecuperacion
}) {
  const isDark = tema === "dark";
  const [copiada, setCopiada] = useState(false);

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono font-semibold outline-none transition-all ${
    isDark
      ? "bg-white/[0.06] border-white/[0.12] text-white placeholder-slate-400 focus:border-blue-400 focus:bg-white/[0.09]"
      : "bg-white/75 border-white/80 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white"
  }`;

  const labelClass = `text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
    isDark ? "text-slate-300" : "text-slate-700"
  }`;

  if (nuevaLlaveRotada) {
    return (
      <div className="space-y-4 animate-fadeIn text-center">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h2 className={`text-lg font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
            ¡PIN restablecido!
          </h2>
          <p className={`text-xs mt-1 ${isDark ? "text-slate-300" : "text-slate-600"}`}>
            Por seguridad, tu llave anterior fue invalidada. Guarda esta <strong>nueva llave</strong>:
          </p>
        </div>

        <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
          isDark ? "bg-white/[0.06] border-amber-400/30" : "bg-amber-50/80 border-amber-300/70"
        }`}>
          <div className={`font-mono text-lg font-black tracking-widest ${isDark ? "text-white" : "text-slate-900"}`}>
            {nuevaLlaveRotada}
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(nuevaLlaveRotada);
              setCopiada(true);
              setTimeout(() => setCopiada(false), 2500);
            }}
            className={`w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer border ${
              copiada
                ? "bg-emerald-600 border-emerald-500 text-white"
                : isDark
                  ? "bg-white/[0.08] border-white/15 text-white"
                  : "bg-white border-slate-200 text-slate-800"
            }`}
          >
            {copiada ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiada ? "Copiada" : "Copiar nueva llave"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={volverALogin}
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
        >
          Ir a iniciar sesión
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={ejecutarRecuperacion} className="space-y-3.5 animate-fadeIn">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={volverALogin}
          className={`text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
            isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver al login</span>
        </button>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 border border-amber-500/25">
          Recuperación Segura
        </span>
      </div>

      <div>
        <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
          Restablecer mi PIN
        </h2>
        <p className={`text-xs mt-0.5 ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
          Usa tu alias y tu llave secreta única (<span className="font-mono">UNP-XXXX-XXXX</span>).
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className={labelClass}>
            <AtSign className="w-3.5 h-3.5 text-blue-500" />
            <span>Usuario / Alias</span>
          </label>
          <input
            type="text"
            autoCapitalize="characters"
            autoCorrect="off"
            value={usuarioRec}
            onChange={(e) =>
              setUsuarioRec(
                e.target.value
                  .replace(/[ñÑ]/g, "__ENIE__")
                  .normalize("NFD")
                  .replace(/[\u0300-\u036f]/g, "")
                  .replace(/__ENIE__/g, "Ñ")
                  .replace(/\s+/g, "")
                  .toUpperCase()
              )
            }
            placeholder="EJ. JGARCIAH"
            className={`${inputClass} uppercase`}
            required
          />
        </div>

        <div>
          <label className={labelClass}>
            <KeyRound className="w-3.5 h-3.5 text-amber-500" />
            <span>Llave de Recuperación</span>
          </label>
          <input
            type="text"
            autoCapitalize="characters"
            autoCorrect="off"
            value={llaveRec}
            onChange={(e) => setLlaveRec(e.target.value.toUpperCase().replace(/\s+/g, ""))}
            placeholder="UNP-XXXX-XXXX"
            className={`${inputClass} uppercase tracking-wider`}
            required
          />
        </div>

        <TecladoPinVirtual
          tema={tema}
          valor={nuevoPinRec}
          onChange={setNuevoPinRec}
          etiqueta="Nuevo PIN de 6 dígitos"
          deshabilitado={cargando}
          escucharTecladoFisico={false}
        />
      </div>

      {mensaje && (
        <div
          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            mensaje.tipo === "error"
              ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
              : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
          }`}
        >
          {mensaje.tipo === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{mensaje.texto}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={cargando || nuevoPinRec.length !== 6}
        className="w-full py-3 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-500 disabled:opacity-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-amber-600/25"
      >
        {cargando ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
        <span>{cargando ? "Verificando..." : "Cambiar PIN"}</span>
      </button>
    </form>
  );
}
