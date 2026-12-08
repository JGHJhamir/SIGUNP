import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff
} from "lucide-react";

export default function FormularioRecuperacion({
  tema,
  cargando,
  mensaje,
  recuperarIdentificador,
  setRecuperarIdentificador,
  recuperarApellidos,
  setRecuperarApellidos,
  recuperarNuevaClave,
  setRecuperarNuevaClave,
  recuperarConfirmarClave,
  setRecuperarConfirmarClave,
  mostrarClaveRecuperar,
  setMostrarClaveRecuperar,
  alVolverLogin,
  alEnviar
}) {
  return (
    <form onSubmit={alEnviar} className="space-y-4 animate-fadeIn">
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={alVolverLogin}
          className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a Iniciar Sesión</span>
        </button>
        <span className="text-xs font-black text-amber-500 uppercase tracking-wider">Recuperar Acceso</span>
      </div>

      <p className="text-xs text-slate-400">
        Verifica tu identidad con tu identificador registrado (DNI, Código UNP o Correo) y tus apellidos exactos para definir una nueva contraseña.
      </p>

      <div>
        <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
          DNI, Código Universitario o Correo
        </label>
        <input
          type="text"
          value={recuperarIdentificador}
          onChange={(e) => setRecuperarIdentificador(e.target.value)}
          placeholder="Ej. 70000000 o 0512000000"
          className={`w-full px-4 py-3 rounded-2xl ${
            tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
          } border text-xs font-semibold focus:outline-none focus:border-amber-500`}
          required
        />
      </div>

      <div>
        <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
          Apellidos Registrados
        </label>
        <input
          type="text"
          value={recuperarApellidos}
          onChange={(e) => setRecuperarApellidos(e.target.value)}
          placeholder="Ej. Pérez Gómez"
          className={`w-full px-4 py-3 rounded-2xl ${
            tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
          } border text-xs font-semibold focus:outline-none focus:border-amber-500`}
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
            Nueva Contraseña
          </label>
          <div className="relative">
            <input
              type={mostrarClaveRecuperar ? "text" : "password"}
              value={recuperarNuevaClave}
              onChange={(e) => setRecuperarNuevaClave(e.target.value)}
              minLength={6}
              placeholder="Mínimo 6 caracteres"
              className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs focus:outline-none focus:border-amber-500`}
              required
            />
            <button
              type="button"
              onClick={() => setMostrarClaveRecuperar(!mostrarClaveRecuperar)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
            >
              {mostrarClaveRecuperar ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div>
          <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
            Confirmar Contraseña
          </label>
          <input
            type={mostrarClaveRecuperar ? "text" : "password"}
            value={recuperarConfirmarClave}
            onChange={(e) => setRecuperarConfirmarClave(e.target.value)}
            minLength={6}
            placeholder="Repite tu contraseña"
            className={`w-full px-3.5 py-2.5 rounded-xl ${
              tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
            } border text-xs focus:outline-none focus:border-amber-500`}
            required
          />
        </div>
      </div>

      {mensaje && (
        <div className={`p-3.5 rounded-2xl border flex items-start space-x-2 text-xs font-semibold ${
          mensaje.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
        }`}>
          {mensaje.tipo === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{mensaje.texto}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={cargando}
        className="w-full py-3 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-500 active:bg-amber-700 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
      >
        {cargando ? <span>Actualizando...</span> : <><span>Restablecer Contraseña</span><ArrowRight className="w-4 h-4" /></>}
      </button>
    </form>
  );
}
