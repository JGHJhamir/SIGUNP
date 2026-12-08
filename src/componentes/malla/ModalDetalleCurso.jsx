import React from "react";
import {
  CheckCircle2,
  Lock,
  Unlock,
  X,
  RotateCcw,
  Zap,
  GitBranch
} from "lucide-react";

export default function ModalDetalleCurso({
  tema,
  curso,
  aprobados,
  requisitosPrevios,
  cursosQueAbre,
  obtenerEstadoCurso,
  onSeleccionarCurso,
  onToggleAprobar,
  onCerrar
}) {
  if (!curso) return null;

  const estadoCurso = obtenerEstadoCurso(curso);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl liquid-glass-card border border-white/20 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl">
        {/* Cabecera del Modal */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                {curso.cicloNombre || `Ciclo ${curso.numeroCiclo}`}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                {curso.id}
              </span>
              <span className={`text-[10px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                {curso.creditos} Créditos
              </span>
            </div>
            <h2 className={`text-lg sm:text-xl font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {curso.nombre}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center space-x-2 text-xs font-bold text-blue-500 uppercase tracking-wider">
          <GitBranch className="w-4 h-4" />
          <span>Flujo Curricular: Requisitos y Cadena de Desbloqueo</span>
        </div>

        {/* Estructura del Árbol (3 Capas: Requisitos -> Actual -> Abre) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
          {/* Columna 1: Requisitos Previos */}
          <div className={`p-3 rounded-2xl border ${
            tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
          } space-y-2 flex flex-col justify-between`}>
            <div>
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Requisitos Previos</span>
                <span className="text-amber-500 font-bold">{requisitosPrevios.length}</span>
              </div>

              {requisitosPrevios.length === 0 ? (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400 text-center">
                  Libre Matrícula (Sin prerrequisitos anteriores)
                </div>
              ) : (
                <div className="space-y-1.5">
                  {requisitosPrevios.map((req) => {
                    const reqAprobado = aprobados.includes(req.id);
                    return (
                      <div
                        key={req.id}
                        onClick={() => onSeleccionarCurso(req)}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-colors ${
                          reqAprobado
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                        }`}
                        title="Haz clic para inspeccionar este prerrequisito"
                      >
                        <div className="flex items-center justify-between text-[10px] font-black">
                          <span>{req.id}</span>
                          <span>{reqAprobado ? "✓ Aprobado" : "Pendiente"}</span>
                        </div>
                        <div className="text-xs font-bold truncate mt-0.5">{req.nombre}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Columna 2: Nodo Central */}
          <div className={`p-3.5 rounded-2xl border-2 ${
            estadoCurso === 'aprobado'
              ? 'border-emerald-500 bg-emerald-500/10'
              : estadoCurso === 'disponible'
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-slate-700 bg-slate-900/80'
          } flex flex-col justify-between space-y-3 relative overflow-hidden shadow-sm`}>
            <div className="space-y-1 text-center">
              <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-600 text-white">
                Curso Seleccionado
              </span>
              <div className={`text-xs font-black tracking-tight mt-2 ${tema === 'dark' || estadoCurso === 'bloqueado' ? 'text-white' : 'text-slate-900'}`}>
                {curso.id}
              </div>
              <div className={`text-sm font-black leading-tight ${tema === 'dark' || estadoCurso === 'bloqueado' ? 'text-white' : 'text-slate-900'}`}>
                {curso.nombre}
              </div>
              <div className={`text-[11px] font-bold mt-1 ${tema === 'dark' || estadoCurso === 'bloqueado' ? 'text-slate-300' : 'text-slate-600'}`}>
                {curso.creditos} CR · {curso.cicloNombre || `Ciclo ${curso.numeroCiclo}`}
              </div>
            </div>

            <div className="text-center pt-2">
              {estadoCurso === 'aprobado' && (
                <span className="px-3 py-1 rounded-xl bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center space-x-1 shadow-xs">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>APROBADO</span>
                </span>
              )}
              {estadoCurso === 'disponible' && (
                <span className="px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-extrabold inline-flex items-center space-x-1 shadow-xs">
                  <Unlock className="w-4 h-4" />
                  <span>DISPONIBLE</span>
                </span>
              )}
              {estadoCurso === 'bloqueado' && (
                <span className="px-3 py-1 rounded-xl bg-slate-800 text-slate-400 border border-slate-700 text-xs font-extrabold inline-flex items-center space-x-1">
                  <Lock className="w-4 h-4" />
                  <span>BLOQUEADO</span>
                </span>
              )}
            </div>
          </div>

          {/* Columna 3: Cursos que Abre */}
          <div className={`p-3 rounded-2xl border ${
            tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
          } space-y-2 flex flex-col justify-between`}>
            <div>
              <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                <span>Cursos que Abre</span>
                <span className="text-purple-400 font-bold">{cursosQueAbre.length}</span>
              </div>

              {cursosQueAbre.length === 0 ? (
                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-[11px] font-semibold text-slate-400 text-center">
                  Último nivel de la cadena
                </div>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {cursosQueAbre.map((post) => {
                    const postAprobado = aprobados.includes(post.id);
                    return (
                      <div
                        key={post.id}
                        onClick={() => onSeleccionarCurso(post)}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-colors ${
                          postAprobado
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : "bg-purple-500/10 border-purple-500/30 text-purple-400"
                        }`}
                        title="Haz clic para inspeccionar este curso posterior"
                      >
                        <div className="flex items-center justify-between text-[10px] font-black">
                          <span>{post.id}</span>
                          <span className="text-[9px] font-bold">Ciclo {post.numeroCiclo}</span>
                        </div>
                        <div className="text-xs font-bold truncate mt-0.5">{post.nombre}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer con Botón de Marcado */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          {estadoCurso === 'aprobado' ? (
            <button
              type="button"
              onClick={() => onToggleAprobar(curso)}
              className="w-full py-2.5 sm:py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-400 hover:text-white font-extrabold text-xs sm:text-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Desmarcar Aprobado</span>
            </button>
          ) : estadoCurso === 'disponible' ? (
            <button
              type="button"
              onClick={() => onToggleAprobar(curso)}
              className="w-full py-2.5 sm:py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm transition-colors flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-300" />
              <span>Marcar como Aprobado</span>
            </button>
          ) : (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 font-semibold flex items-center space-x-2">
              <Lock className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Este curso está bloqueado. Aprueba los requisitos previos resaltados arriba para habilitarlo.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
