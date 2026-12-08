import React from "react";

export default function GraficoAvanceCiclos({
  tema,
  mostrarGrafico,
  estadisticasPorCiclo,
  maxCursosCiclo,
  cicloActivo,
  setCicloActivo,
  setFiltroEstado
}) {
  const isDark = tema === "dark";

  if (!mostrarGrafico) {
    // Modo ultracompacto: tira horizontal de ciclos si el estudiante oculta las barras
    return (
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
        {estadisticasPorCiclo.map((item) => {
          const esActivo = cicloActivo === item.numeroCiclo;
          const esCompleto = item.faltantes === 0;
          return (
            <button
              key={item.numeroCiclo}
              type="button"
              onClick={() => {
                setFiltroEstado("todos");
                setCicloActivo(item.numeroCiclo);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold font-mono shrink-0 flex items-center gap-1 cursor-pointer transition-colors border ${
                esActivo
                  ? "bg-blue-700 border-blue-700 text-white"
                  : esCompleto
                    ? isDark
                      ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                      : "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : isDark
                      ? "bg-[#0b0e14] border-white/[0.08] text-slate-300 hover:border-white/20"
                      : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <span>{item.etiqueta}</span>
              <span className={`text-[9px] ${esActivo ? "text-blue-100" : esCompleto ? "text-emerald-500" : "text-slate-400"}`}>
                {esCompleto ? "✓" : `-${item.faltantes}`}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px]">
        <span className={`font-semibold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          Toca un ciclo para ver sus cursos
        </span>
        <div className="flex items-center gap-2.5 font-semibold">
          <span className="flex items-center gap-1 text-emerald-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Aprob.
          </span>
          <span className="flex items-center gap-1 text-blue-500">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Disp.
          </span>
          <span className={`flex items-center gap-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isDark ? "bg-slate-700" : "bg-slate-300"}`} /> Bloq.
          </span>
        </div>
      </div>

      {/* Gráfico de barras interactivo — soporta dinámicamente 9, 10, 11 o 12 ciclos */}
      <div
        className="grid gap-1 sm:gap-1.5 items-end h-[76px] pt-1"
        style={{ gridTemplateColumns: `repeat(${Math.max(1, estadisticasPorCiclo.length)}, minmax(0, 1fr))` }}
      >
        {estadisticasPorCiclo.map((item) => {
          const alturaTotalPct = Math.max(28, Math.round((item.total / maxCursosCiclo) * 100));
          const pctAprob = Math.round((item.aprobados / item.total) * 100);
          const pctDisp = Math.round((item.disponibles / item.total) * 100);
          const pctBloq = Math.max(0, 100 - pctAprob - pctDisp);
          const esActivo = cicloActivo === item.numeroCiclo;

          return (
            <button
              key={item.numeroCiclo}
              type="button"
              onClick={() => {
                setFiltroEstado("todos");
                setCicloActivo(item.numeroCiclo);
              }}
              title={`${item.etiqueta}: ${item.aprobados} aprobados, ${item.disponibles} disponibles, ${item.bloqueados} bloqueados`}
              className={`flex flex-col items-center justify-end h-full cursor-pointer rounded-xl px-0.5 py-1 transition-colors ${
                esActivo
                  ? isDark
                    ? "bg-blue-500/15 ring-1 ring-blue-500/50"
                    : "bg-blue-50 ring-1 ring-blue-500/40"
                  : isDark
                    ? "hover:bg-white/[0.04]"
                    : "hover:bg-slate-100/80"
              }`}
            >
              <span className={`text-[8.5px] font-mono font-bold leading-none mb-1 ${
                item.faltantes === 0
                  ? "text-emerald-500"
                  : esActivo
                    ? "text-blue-600 dark:text-blue-400"
                    : isDark
                      ? "text-slate-400"
                      : "text-slate-500"
              }`}>
                {item.faltantes === 0 ? "✓" : `-${item.faltantes}`}
              </span>

              <div
                className={`w-full max-w-[18px] rounded-[5px] overflow-hidden flex flex-col-reverse ${
                  isDark ? "bg-slate-800/90" : "bg-slate-200"
                }`}
                style={{ height: `${alturaTotalPct}%` }}
              >
                {pctAprob > 0 && <div className="w-full bg-emerald-500 transition-all duration-300" style={{ height: `${pctAprob}%` }} />}
                {pctDisp > 0 && <div className="w-full bg-blue-500 transition-all duration-300" style={{ height: `${pctDisp}%` }} />}
                {pctBloq > 0 && <div className={`w-full ${isDark ? "bg-slate-700" : "bg-slate-300"} transition-all duration-300`} style={{ height: `${pctBloq}%` }} />}
              </div>

              <span className={`text-[8.5px] font-mono font-bold leading-none mt-1 ${
                esActivo
                  ? "text-blue-700 dark:text-blue-400"
                  : isDark
                    ? "text-slate-400"
                    : "text-slate-500"
              }`}>
                {item.etiqueta}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
