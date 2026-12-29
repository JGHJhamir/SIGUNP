import React, { useState } from "react";
import { X, Sparkles, Sun, Building2, Check, Layers } from "lucide-react";

const TOPES_CREDITOS = [18, 20, 22, 24];

export default function ModalAutoSimulador({
  tema,
  sugerido,
  tieneSimulacionPrevia,
  cantidadCursosConCruce = 0,
  onGenerar,
  onCerrar
}) {
  const isDark = tema === "dark";
  const anioActual = new Date().getFullYear();
  const anioBase = Math.max(anioActual, Number(sugerido?.año) || 2027);

  const [anioInicio, setAnioInicio] = useState(Number(sugerido?.año) || anioBase);
  const [cicloInicio, setCicloInicio] = useState(sugerido?.ciclo || "0");
  const [limiteCreditos, setLimiteCreditos] = useState(22);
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
      limiteCreditos,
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
        className={`w-full sm:max-w-lg max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${surface}`}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        {/* Cabecera */}
        <div className={`px-4 sm:px-5 pt-2 sm:pt-4 pb-3 border-b flex items-center justify-between gap-2 shrink-0 ${
          isDark ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isDark ? "bg-amber-500/15 text-amber-300" : "bg-amber-100 text-amber-700"
            }`}>
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className={`text-sm sm:text-base font-extrabold leading-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                Simulador Automático UNP
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Paridad oficial (I Impar · II Par) + Verano inteligente
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className={`p-2 rounded-xl border cursor-pointer transition-colors ${subSurface} ${
              isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {/* Reglas visuales */}
          <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${
            isDark ? "bg-blue-500/10 border-blue-400/25 text-blue-200" : "bg-blue-50 border-blue-200 text-blue-900"
          }`}>
            <div className="font-bold flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-500" />
              <span>Reglas del motor académico</span>
            </div>
            <p className="opacity-90 leading-relaxed">
              <strong>Semestre I:</strong> ciclos impares · <strong>Semestre II:</strong> ciclos pares ·{" "}
              <strong>Verano (0):</strong> 1 solo curso (el más atrasado o el que más cadenas abre). Todo queda editable al finalizar.
            </p>
          </div>

          {/* Periodo inicial */}
          {(!tieneSimulacionPrevia || reemplazarActual) && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Empezar proyección en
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
                    { id: "I", lbl: "I (Imp)" },
                    { id: "II", lbl: "II (Par)" },
                    { id: "0", lbl: "0 (Ver)" }
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCicloInicio(c.id)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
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

          {/* Tope de créditos */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Tope de créditos por semestre regular
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {TOPES_CREDITOS.map((cr) => (
                <button
                  key={cr}
                  type="button"
                  onClick={() => setLimiteCreditos(cr)}
                  className={`py-2 rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                    limiteCreditos === cr
                      ? "bg-blue-700 border-blue-700 text-white"
                      : `${subSurface} ${isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"}`
                  }`}
                >
                  {cr} CR
                </button>
              ))}
            </div>
          </div>

          {/* Toggles inteligentes */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setIncluirVerano((v) => !v)}
              className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${subSurface} ${
                incluirVerano ? "border-amber-500/45" : ""
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Sun className={`w-4 h-4 mt-0.5 shrink-0 ${incluirVerano ? "text-amber-500" : "text-slate-400"}`} />
                <div className="min-w-0">
                  <div className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                    Incluir Ciclo de Verano (0) automático
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Elige 1 curso crítico (atrasado o que abra más cadenas) antes de cada Semestre I.
                  </div>
                </div>
              </div>
              <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                incluirVerano ? "bg-amber-500 border-amber-500 text-white" : "border-slate-500/40"
              }`}>
                {incluirVerano && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setUsarCrucesFacultad((v) => !v)}
              className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${subSurface} ${
                usarCrucesFacultad ? "border-cyan-500/45" : ""
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Building2 className={`w-4 h-4 mt-0.5 shrink-0 ${usarCrucesFacultad ? "text-cyan-500" : "text-slate-400"}`} />
                <div className="min-w-0">
                  <div className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                    Aprovechar cursos en otra escuela de mi facultad
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {cantidadCursosConCruce > 0
                      ? `${cantidadCursosConCruce} cursos de tu malla abren con el mismo código en otra escuela de tu facultad.`
                      : "Detecta cursos con el mismo código que abren en paridad contraria dentro de tu facultad."}
                  </div>
                </div>
              </div>
              <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                usarCrucesFacultad ? "bg-cyan-600 border-cyan-600 text-white" : "border-slate-500/40"
              }`}>
                {usarCrucesFacultad && <Check className="w-3.5 h-3.5" />}
              </span>
            </button>
          </div>

          {tieneSimulacionPrevia && (
            <div className={`grid grid-cols-2 p-1 rounded-xl border ${subSurface}`}>
              <button
                type="button"
                onClick={() => setReemplazarActual(true)}
                className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  reemplazarActual
                    ? "bg-blue-700 text-white"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reemplazar simulación
              </button>
              <button
                type="button"
                onClick={() => setReemplazarActual(false)}
                className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  !reemplazarActual
                    ? "bg-blue-700 text-white"
                    : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Continuar desde último
              </button>
            </div>
          )}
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
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-600/20"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generar Proyección</span>
          </button>
        </div>
      </form>
    </div>
  );
}
