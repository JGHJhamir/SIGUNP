import React from "react";
import {
  User,
  Lock,
  Building2,
  BookOpenCheck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Mail,
  Eye,
  EyeOff,
  IdCard,
  Hash,
  X
} from "lucide-react";
import { ESTRUCTURA_FACULTADES_DISPONIBLES } from "../../datos/planesEstudio";

export function FormularioRegistro({
  tema,
  vista,
  setVista,
  mensaje,
  nombres,
  setNombres,
  apellidos,
  setApellidos,
  metodoRegistroPref,
  setMetodoRegistroPref,
  dni,
  setDni,
  codigoUni,
  setCodigoUni,
  email,
  setEmail,
  passwordRegistro,
  setPasswordRegistro,
  confirmPassword,
  setConfirmPassword,
  mostrarPasswordRegistro,
  setMostrarPasswordRegistro,
  mostrarConfirmPassword,
  setMostrarConfirmPassword,
  facultad,
  manejarCambioFacultad,
  escuela,
  setEscuela,
  irPaso2,
  irPaso3,
  revisarRegistroPaso3
}) {
  if (vista === "registro_paso1") {
    return (
      <form onSubmit={irPaso2} className="space-y-3 animate-fadeIn">
        <div className="flex items-center justify-between">
          <span className={`text-xs font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
            Paso 1 de 3 · Datos personales
          </span>
        </div>

        <div className="text-left">
          <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Ingresa tus Nombres y Apellidos Reales
          </h2>
          <p className="text-xs text-slate-400">
            Estos datos se usarán para la vinculación de tu ficha académica universitaria.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Nombres</span>
            </label>
            <input
              type="text"
              value={nombres}
              onChange={(e) => setNombres(e.target.value)}
              placeholder="Ej. Juan Carlos"
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
              required
            />
          </div>

          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Apellidos</span>
            </label>
            <input
              type="text"
              value={apellidos}
              onChange={(e) => setApellidos(e.target.value)}
              placeholder="Ej. Pérez Gómez"
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
              required
            />
          </div>
        </div>

        {mensaje && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
        >
          <span>Siguiente: Identificación</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  if (vista === "registro_paso2") {
    return (
      <form onSubmit={irPaso3} className="space-y-5 animate-fadeIn">
        <div className="flex items-center justify-between mb-1">
          <button
            type="button"
            onClick={() => setVista("registro_paso1")}
            className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Atrás</span>
          </button>
          <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/30">
            Paso 2 de 3: Identificación y Clave
          </span>
        </div>

        <div className="text-left space-y-1">
          <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            ¿Cómo deseas identificarte para tu registro?
          </h2>
          <p className="text-xs text-slate-400">
            Selecciona tu método preferido de registro (DNI, Código UNP o Correo).
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "dni", etiqueta: "DNI", icono: IdCard, colorActive: "bg-sky-500/15 border-sky-500 text-sky-400" },
            { id: "codigo", etiqueta: "Código UNP", icono: Hash, colorActive: "bg-emerald-500/15 border-emerald-500 text-emerald-400" },
            { id: "email", etiqueta: "Correo", icono: Mail, colorActive: "bg-blue-500/15 border-blue-500 text-blue-400" }
          ].map((m) => {
            const IconoComp = m.icono;
            const estaSeleccionado = metodoRegistroPref === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetodoRegistroPref(m.id)}
                className={`py-3 px-2.5 rounded-xl border text-xs font-bold transition-colors flex flex-col items-center justify-center space-y-1.5 cursor-pointer ${
                  estaSeleccionado
                    ? m.colorActive
                    : tema === 'dark'
                      ? "bg-[#0b0e14] border-white/10 text-slate-400 hover:text-white"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900"
                }`}
              >
                <IconoComp className="w-5 h-5" />
                <span>{m.etiqueta}</span>
              </button>
            );
          })}
        </div>

        {metodoRegistroPref === "dni" && (
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
              <IdCard className="w-4 h-4 text-sky-400" />
              <span>Número de DNI (8 dígitos)</span>
            </label>
            <input
              type="text"
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
              maxLength={8}
              placeholder="Ej. 70000000"
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-mono font-semibold focus:outline-none focus:border-sky-500`}
              required
            />
          </div>
        )}

        {metodoRegistroPref === "codigo" && (
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
              <Hash className="w-4 h-4 text-emerald-400" />
              <span>Código Universitario (10 dígitos)</span>
            </label>
            <input
              type="text"
              value={codigoUni}
              onChange={(e) => setCodigoUni(e.target.value.replace(/\D/g, "").slice(0, 10))}
              maxLength={10}
              placeholder="Ej. 0512000000"
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-mono font-semibold focus:outline-none focus:border-emerald-500`}
              required
            />
          </div>
        )}

        {metodoRegistroPref === "email" && (
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
              <Mail className="w-4 h-4 text-blue-400" />
              <span>Correo Electrónico</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="estudiante@unp.edu.pe"
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
              required
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <Lock className="w-3.5 h-3.5 text-blue-500" />
              <span>Contraseña (Mín. 6)</span>
            </label>
            <div className="relative">
              <input
                type={mostrarPasswordRegistro ? "text" : "password"}
                value={passwordRegistro}
                onChange={(e) => setPasswordRegistro(e.target.value)}
                minLength={6}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                  tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs focus:outline-none focus:border-blue-500`}
                required
              />
              <button
                type="button"
                onClick={() => setMostrarPasswordRegistro(!mostrarPasswordRegistro)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
              >
                {mostrarPasswordRegistro ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <Lock className="w-3.5 h-3.5 text-blue-500" />
              <span>Confirmar Contraseña</span>
            </label>
            <div className="relative">
              <input
                type={mostrarConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                placeholder="••••••••"
                className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                  tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs focus:outline-none focus:border-blue-500`}
                required
              />
              <button
                type="button"
                onClick={() => setMostrarConfirmPassword(!mostrarConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
              >
                {mostrarConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </div>

        {mensaje && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
        >
          <span>Siguiente: Datos Académicos</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  if (vista === "registro_paso3") {
    return (
      <form onSubmit={revisarRegistroPaso3} className="space-y-5 animate-fadeIn">
        <div className="flex items-center justify-between mb-1">
          <button
            type="button"
            onClick={() => setVista("registro_paso2")}
            className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Atrás</span>
          </button>
          <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-500 border border-blue-500/30">
            Paso 3 de 3: Datos Académicos
          </span>
        </div>

        <div className="text-left space-y-1">
          <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Selecciona tu Facultad y Escuela Profesional
          </h2>
          <p className="text-xs text-slate-400">
            Con esta selección se cargará la malla curricular correspondiente a tu carrera.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <Building2 className="w-3.5 h-3.5 text-blue-500" />
              <span>Facultad</span>
            </label>
            <select
              value={facultad}
              onChange={manejarCambioFacultad}
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer`}
              required
            >
              <option value="">Seleccione Facultad</option>
              {ESTRUCTURA_FACULTADES_DISPONIBLES.map((fObj) => {
                const tieneDisponibles = fObj.escuelas.some((e) => e.disponible);
                return (
                  <option
                    key={fObj.facultad}
                    value={fObj.facultad}
                    disabled={!tieneDisponibles}
                  >
                    {fObj.facultad} {!tieneDisponibles ? "(Próximamente)" : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
              <BookOpenCheck className="w-3.5 h-3.5 text-blue-500" />
              <span>Escuela Profesional</span>
            </label>
            <select
              value={escuela}
              onChange={(e) => setEscuela(e.target.value)}
              className={`w-full px-4 py-3 rounded-2xl ${
                tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
              } border text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-40`}
              disabled={!facultad}
              required
            >
              <option value="">Seleccione Escuela</option>
              {facultad &&
                ESTRUCTURA_FACULTADES_DISPONIBLES.find((f) => f.facultad === facultad)
                  ?.escuelas.map((escObj) => (
                    <option
                      key={escObj.nombre}
                      value={escObj.nombre}
                      disabled={!escObj.disponible}
                    >
                      {escObj.nombre} {!escObj.disponible ? "(Próximamente)" : "✓ Malla disponible"}
                    </option>
                  ))}
            </select>
          </div>
        </div>

        {mensaje && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
        >
          <span>Revisar Ficha Académica</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  return null;
}

export function ModalConfirmacionRegistro({
  tema,
  cargando,
  nombres,
  apellidos,
  dni,
  codigoUni,
  email,
  facultad,
  escuela,
  alCerrar,
  alConfirmar
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className={`w-full max-w-lg ${
        tema === 'dark' ? 'bg-[#121722] border-white/10' : 'bg-white border-slate-200 shadow-2xl'
      } border rounded-2xl p-6 relative overflow-hidden space-y-5`}>
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-500 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                ¿Estás seguro de que tus datos son correctos?
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Verifica tus datos antes de crear tu cuenta académica en SIGUNP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="text-slate-400 hover:text-white p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={`p-4 rounded-xl border space-y-2.5 text-xs font-semibold ${
          tema === 'dark' ? 'bg-[#0b0e14] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}>
          <div className="flex justify-between py-1 border-b border-slate-800/40">
            <span className="text-slate-400">Nombres completos:</span>
            <span className="font-extrabold text-right">{nombres} {apellidos}</span>
          </div>
          {dni && (
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">DNI:</span>
              <span className="font-extrabold font-mono text-right">{dni}</span>
            </div>
          )}
          {codigoUni && (
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">Código Universitario:</span>
              <span className="font-extrabold font-mono text-right">{codigoUni}</span>
            </div>
          )}
          {email && (
            <div className="flex justify-between py-1 border-b border-slate-800/40">
              <span className="text-slate-400">Correo Electrónico:</span>
              <span className="font-extrabold text-right truncate max-w-[200px]">{email}</span>
            </div>
          )}
          <div className="flex justify-between py-1 border-b border-slate-800/40">
            <span className="text-slate-400">Facultad:</span>
            <span className="font-extrabold text-right truncate max-w-[220px]">{facultad}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-400">Escuela Profesional:</span>
            <span className="font-extrabold text-blue-500 text-right truncate max-w-[220px]">{escuela}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-[11px] text-blue-500 dark:text-blue-400 leading-relaxed flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Con esta escuela seleccionada se cargará automáticamente tu malla curricular correspondiente.</span>
        </div>

        <div className="flex items-center justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={alCerrar}
            className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              tema === 'dark' ? 'border-white/10 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            Modificar
          </button>
          <button
            type="button"
            onClick={alConfirmar}
            disabled={cargando}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {cargando ? "Registrando..." : "Confirmar y Crear Cuenta"}
          </button>
        </div>
      </div>
    </div>
  );
}
