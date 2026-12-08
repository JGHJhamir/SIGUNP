import React from "react";
import { BarChart3, TrendingUp } from "lucide-react";

export default function GraficoAvanceCiclos({
  tema,
  mostrarGrafico,
  estadisticasPorCiclo,
  maxCursosCiclo,
  cicloActivo,
  setCicloActivo,
  cursosRutaCritica,
  onSeleccionarCursoModal
}) {
  return (
    <>
      {mostrarGrafico && (
        <div className={`pt-3 border-t ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-2.5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={`text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} flex items-center gap-1.5`}>
              <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
              Cursos por ciclo (toca una barra para ir al ciclo)
            </span>
            <div className="flex items-center gap-3 text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-emerald-500">
                <span className="w-2 h-2 rounded-xs bg-emerald-500"></span> Aprobados
              </span>
              <span className="flex items-center gap-1 text-blue-500">
                <span className="w-2 h-2 rounded-xs bg-blue-500"></span> Disponibles
              </span>
              <span className={`flex items-center gap-1 ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                <span className={`w-2 h-2 rounded-xs ${tema === 'dark' ? 'bg-slate-700' : 'bg-slate-300'}`}></span> Faltantes
              </span>
            </div>
          </div>

          <div className="grid grid-cols-10 gap-1.5 sm:gap-2 items-end h-24 pt-2">
            {estadisticasPorCiclo.map((item) => {
              const alturaTotalPct = Math.max(20, Math.round((item.total / maxCursosCiclo) * 100));
              const pctAprob = Math.round((item.aprobados / item.total) * 100);
              const pctDisp = Math.round((item.disponibles / item.total) * 100);
              const pctBloq = Math.max(0, 100 - pctAprob - pctDisp);
              const esActivo = cicloActivo === item.numeroCiclo;

              return (
                <button
                  key={item.numeroCiclo}
                  type="button"
                  onClick={() => setCicloActivo(item.numeroCiclo)}
                  title={`${item.etiqueta}: ${item.aprobados} aprobados, ${item.disponibles} disponibles, ${item.bloqueados} bloqueados`}
                  className={`flex flex-col items-center justify-end h-full group cursor-pointer rounded-lg px-0.5 py-0.5 transition-colors ${
                    esActivo ? (tema === 'dark' ? 'bg-blue-500/15 ring-1 ring-blue-500/40' : 'bg-blue-50 ring-1 ring-blue-300') : ''
                  }`}
                >
                  <span className={`text-[9px] font-mono font-bold mb-1 ${
                    item.faltantes === 0
                      ? 'text-emerald-500'
                      : tema === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    {item.faltantes === 0 ? "✓" : `-${item.faltantes}`}
                  </span>
                  <div
                    className="w-full max-w-[22px] rounded-md overflow-hidden flex flex-col-reverse bg-slate-200 dark:bg-slate-800"
                    style={{ height: `${alturaTotalPct}%` }}
                  >
                    {pctAprob > 0 && <div className="w-full bg-emerald-500 transition-all duration-300" style={{ height: `${pctAprob}%` }} />}
                    {pctDisp > 0 && <div className="w-full bg-blue-500 transition-all duration-300" style={{ height: `${pctDisp}%` }} />}
                    {pctBloq > 0 && <div className={`w-full ${tema === 'dark' ? 'bg-slate-700' : 'bg-slate-300'} transition-all duration-300`} style={{ height: `${pctBloq}%` }} />}
                  </div>
                  <span className={`text-[9px] font-mono font-bold mt-1 ${
                    esActivo ? 'text-blue-600 dark:text-blue-400' : tema === 'dark' ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    {item.etiqueta}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {cursosRutaCritica.length > 0 && (
        <div className={`pt-2.5 border-t ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-bold flex items-center gap-1.5 ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
              <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
              Prioridad recomendada (abren más cursos)
            </span>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {cursosRutaCritica.map((curso) => (
              <button
                key={curso.id}
                type="button"
                onClick={() => {
                  setCicloActivo(curso.numeroCiclo);
                  onSeleccionarCursoModal(curso);
                }}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/10 hover:border-amber-500/40'
                    : 'bg-slate-50 border-slate-200 hover:border-amber-400'
                }`}
              >
                <span className="font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400">{curso.id}</span>
                <span className={`text-[11px] font-semibold max-w-[130px] truncate ${tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                  {curso.nombre}
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  +{curso.desbloquea}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
