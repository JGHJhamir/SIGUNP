import React, { useState } from "react";
import { X, Sun, Building2, Check, Calendar } from "lucide-react";
import { obtenerPeriodoActivoLocal } from "../../lib/sesion";

const LIMITE_OFICIAL_UNP = 26;

function parsePeriodo(str) {
  const m = String(str || "").match(/^(\d{4})-(0|I|II)$/);
  if (m) return { año: Number(m[1]), ciclo: m[2] };
  return { año: 2027, ciclo: "0" };
}

export default function ModalAutoSimulador({
  tema,
  tieneSimulacionPrevia,
  cantidadCursosConCruce = 0,
  onGenerar,
  onCerrar
}) {
  const isDark = tema === "dark";
  const periodoActual = parsePeriodo(obtenerPeriodoActivoLocal());
  const anioBase = Math.max(2027, periodoActual.año);

  const [anioInicio, setAnioInicio] = useState(periodoActual.año);
  const [cicloInicio, setCicloInicio] = useState(periodoActual.ciclo);
  const [incluirVerano, setIncluirVerano] = useState(true);
  const [usarCrucesFacultad, setUsarCrucesFacultad] = useState(true);
  const [reemplazarActual, setReemplazarActual] = useState(true);

  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const subSurface = "liquid-glass-subtle";

  const manejarSubmit = (e) => {
    e.preventDefault();
    onGenerar({
      anioInicio,
      cicloInicio,
      limiteCreditos: LIMITE_OFICIAL_UNP,
      incluirVerano,
      usarCrucesFacultad,
      reemplazarActual: tieneSimulacionPrevia ? reemplazarActual : true
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <form
        onSubmit={manejarSubmit}
        className={`w-full sm:max-w-md max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${surface}`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        {/* Cabecera limpia y mínima */}
        <div className={`px-4 sm:px-5 pt-2.5 sm:pt-4 pb-3 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <h2 className={`text-sm sm:text-base font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Proyección Automática
            </h2>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold ${
              isDark ? "bg-blue-500/15 text-blue-300" : "bg-blue-100 text-blue-700"
            }`}>
              26 CR
            </span>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className={`p-1.5 rounded-xl border cursor-pointer transition-colors ${subSurface} ${
              isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo compacto */}
        <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
          {tieneSimulacionPrevia && (
            <div className={`grid grid-cols-2 p-1 rounded-xl border ${subSurface}`}>
              <button
                type="button"
                onClick={() => setReemplazarActual(true)}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  reemplazarActual
                    ? "bg-blue-700 text-white"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Desde cero
              </button>
              <button
                type="button"
                onClick={() => setReemplazarActual(false)}
                className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  !reemplazarActual
                    ? "bg-blue-700 text-white"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Continuar actual
              </button>
            </div>
          )}

          {(!tieneSimulacionPrevia || reemplazarActual) && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Periodo inicial
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={anioInicio}
                  onChange={(e) => setAnioInicio(Number(e.target.value))}
                  className={`px-3 py-2 rounded-xl border text-xs font-mono font-bold outline-none ${
                    isDark
                      ? "bg-[#121722] border-white/10 text-white"
                      : "bg-white border-slate-200 text-slate-900"
                  }`}
                >
                  {[anioBase, anioBase + 1, anioBase + 2].map((a) => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
                <div className={`grid grid-cols-3 p-1 rounded-xl border ${subSurface}`}>
                  {[
                    { id: "0", lbl: "0" },
                    { id: "I", lbl: "I" },
                    { id: "II", lbl: "II" }
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCicloInicio(c.id)}
                      className={`py-1.5 rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors ${
                        cicloInicio === c.id
                          ? "bg-blue-700 text-white"
                          : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {c.lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setIncluirVerano((v) => !v)}
              className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${subSurface}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Sun className={`w-4 h-4 shrink-0 ${incluirVerano ? "text-amber-500" : "text-slate-400"}`} />
                <span className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>
                  Incluir verano (1 curso)
                </span>
              </div>
              <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                incluirVerano ? "bg-blue-600 border-blue-600 text-white" : "border-slate-500/40"
              }`}>
                {incluirVerano && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUsarCrucesFacultad((v) => !v)}
              className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${subSurface}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Building2 className={`w-4 h-4 shrink-0 ${usarCrucesFacultad ? "text-cyan-500" : "text-slate-400"}`} />
                <span className={`text-xs font-bold truncate ${isDark ? "text-white" : "text-slate-900"}`}>
                  Cruces en mi facultad
                </span>
                {cantidadCursosConCruce > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 shrink-0">
                    {cantidadCursosConCruce}
                  </span>
                )}
              </div>
              <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                usarCrucesFacultad ? "bg-blue-600 border-blue-600 text-white" : "border-slate-500/40"
              }`}>
                {usarCrucesFacultad && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className={`px-4 sm:px-5 py-3 border-t flex items-center justify-end gap-2 shrink-0 safe-bottom ${
          isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"
        }`}>
          <button
            type="button"
            onClick={onCerrar}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${subSurface} ${
              isDark ? "text-slate-300" : "text-slate-700"
            }`}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Proyectar</span>
          </button>
        </div>
      </form>
    </div>
  );
}
