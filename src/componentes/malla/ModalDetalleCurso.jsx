import React from "react";
import {
  CheckCircle2,
  Lock,
  Unlock,
  X,
  RotateCcw,
  Check,
  GitBranch,
  ArrowRight,
  Award
} from "lucide-react";

export default function ModalDetalleCurso({
  tema,
  curso,
  aprobados,
  creditosAprobados = 0,
  requisitosPrevios,
  cursosQueAbre,
  obtenerEstadoCurso,
  onSeleccionarCurso,
  onToggleAprobar,
  onResaltarRuta,
  onCerrar
}) {
  if (!curso) return null;

  const isDark = tema === "dark";
  const estadoCurso = obtenerEstadoCurso(curso);
  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const subSurface = "liquid-glass-subtle";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div className={`w-full sm:max-w-xl max-h-[88dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${surface}`}>
        {/* Indicador táctil móvil */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        {/* Cabecera */}
        <div className={`px-4 sm:px-5 pt-2 sm:pt-4 pb-3 border-b shrink-0 ${isDark ? "border-white/[0.08]" : "border-slate-200"}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono bg-blue-500/15 text-blue-600 dark:text-blue-400">
                  {curso.id}
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${isDark ? "bg-white/[0.06] text-slate-300" : "bg-slate-100 text-slate-600"}`}>
                  {curso.cicloNombre || `Ciclo ${curso.numeroCiclo}`}
                </span>
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  {curso.creditos} CR
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                  curso.tipo === "E"
                    ? "bg-violet-500/15 text-violet-500"
                    : isDark ? "bg-white/[0.06] text-slate-300" : "bg-slate-100 text-slate-600"
                }`}>
                  {curso.tipo === "E" ? "Electivo" : "Obligatorio"}
                </span>
                {estadoCurso === "aprobado" && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-500 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Aprobado
                  </span>
                )}
                {estadoCurso === "disponible" && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-500/15 text-blue-500 inline-flex items-center gap-1">
                    <Unlock className="w-3 h-3" /> Disponible
                  </span>
                )}
                {estadoCurso === "bloqueado" && (
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold inline-flex items-center gap-1 ${isDark ? "bg-slate-800 text-slate-400" : "bg-slate-200 text-slate-600"}`}>
                    <Lock className="w-3 h-3" /> Bloqueado
                  </span>
                )}
              </div>

              <h2 className={`text-base sm:text-lg font-extrabold leading-snug ${isDark ? "text-white" : "text-slate-900"}`}>
                {curso.nombre}
              </h2>
            </div>

            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar detalle"
              className={`p-2 rounded-xl border cursor-pointer transition-colors shrink-0 ${
                isDark
                  ? "bg-[#161c29] border-white/10 text-slate-400 hover:text-white"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Cuerpo: Cadena Curricular (Requisitos Previos -> Cursos que Abre) */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {curso.reqCreditos > 0 && (
            <div className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
              creditosAprobados >= curso.reqCreditos
                ? isDark
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : "bg-emerald-50 border-emerald-200 text-emerald-900"
                : isDark
                  ? "bg-amber-500/10 border-amber-500/25 text-amber-300"
                  : "bg-amber-50 border-amber-200 text-amber-900"
            }`}>
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-80">
                    Requisito de créditos aprobados
                  </div>
                  <div className="text-xs font-bold">
                    Mínimo {curso.reqCreditos} CR · Tienes {creditosAprobados} CR
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold font-mono shrink-0 bg-black/10 dark:bg-white/10">
                {creditosAprobados >= curso.reqCreditos
                  ? "Cumplido"
                  : `Faltan ${curso.reqCreditos - creditosAprobados} CR`}
              </span>
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            <GitBranch className="w-3.5 h-3.5 text-blue-500" />
            <span>Cadena de prerrequisitos</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Requisitos Previos */}
            <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className={isDark ? "text-slate-400" : "text-slate-500"}>Requiere aprobar</span>
                <span className="font-mono text-amber-500">{requisitosPrevios.length}</span>
              </div>

              {requisitosPrevios.length === 0 ? (
                <p className="text-xs font-medium text-emerald-500 py-2">
                  Sin prerrequisitos (libre matrícula).
                </p>
              ) : (
                <div className="space-y-1.5">
                  {requisitosPrevios.map((req) => {
                    const reqAprobado = aprobados.includes(req.id);
                    return (
                      <button
                        key={req.id}
                        type="button"
                        onClick={() => onSeleccionarCurso(req)}
                        className={`w-full p-2 rounded-lg border text-left cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                          reqAprobado
                            ? isDark
                              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                              : "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : isDark
                              ? "bg-rose-500/10 border-rose-500/25 text-rose-300"
                              : "bg-rose-50 border-rose-200 text-rose-900"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono font-bold opacity-80">
                            {req.id} · {reqAprobado ? "Aprobado" : "Pendiente"}
                          </div>
                          <div className="text-xs font-semibold truncate">{req.nombre}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cursos que Abre */}
            <div className={`p-3 rounded-xl border space-y-2 ${subSurface}`}>
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
                <span className={isDark ? "text-slate-400" : "text-slate-500"}>Desbloquea</span>
                <span className="font-mono text-blue-500">{cursosQueAbre.length}</span>
              </div>

              {cursosQueAbre.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  Último curso de esta línea curricular.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {cursosQueAbre.map((post) => {
                    const postAprobado = aprobados.includes(post.id);
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onSeleccionarCurso(post)}
                        className={`w-full p-2 rounded-lg border text-left cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                          postAprobado
                            ? isDark
                              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                              : "bg-emerald-50 border-emerald-200 text-emerald-900"
                            : isDark
                              ? "bg-[#121722] border-white/10 text-slate-200 hover:border-blue-500/40"
                              : "bg-white border-slate-200 text-slate-800 hover:border-blue-300"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono font-bold text-blue-500">
                            {post.id} · Ciclo {post.numeroCiclo}
                          </div>
                          <div className="text-xs font-semibold truncate">{post.nombre}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer de Acción */}
        <div className={`px-4 sm:px-5 py-3 border-t shrink-0 safe-bottom space-y-2 ${
          isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"
        }`}>
          {onResaltarRuta && (requisitosPrevios.length > 0 || cursosQueAbre.length > 0) && (
            <button
              type="button"
              onClick={() => onResaltarRuta(curso)}
              className={`w-full py-2 rounded-xl border font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                isDark
                  ? "bg-cyan-500/12 hover:bg-cyan-500/20 border-cyan-400/30 text-cyan-300"
                  : "bg-cyan-50 hover:bg-cyan-100 border-cyan-200 text-cyan-800"
              }`}
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Iluminar ruta crítica completa en la malla</span>
            </button>
          )}
          {estadoCurso === "aprobado" ? (
            <button
              type="button"
              onClick={() => onToggleAprobar(curso)}
              className="w-full py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 text-rose-500 hover:text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Desmarcar como aprobado</span>
            </button>
          ) : estadoCurso === "disponible" ? (
            <button
              type="button"
              onClick={() => onToggleAprobar(curso)}
              className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Marcar como aprobado</span>
            </button>
          ) : (
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/25 rounded-xl text-xs text-rose-500 font-semibold flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>Aprueba primero los requisitos pendientes para habilitar este curso.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
