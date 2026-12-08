import React from "react";
import { Clock, MapPin, User } from "lucide-react";
import { DIAS_SEMANA } from "./datosHorario";

export function VistaGrillaSemanal({
  tema,
  diaHoyNombre,
  estructuraHorarioFiltrada,
  mapaGrupoActual,
  cursoResaltado,
  setCursoResaltado,
  onEditarCurso
}) {
  const renderizarCeldaGrilla = (codigoGrupo, horaEspecifica, esSubHora = false) => {
    const datos = mapaGrupoActual[codigoGrupo];
    if (!datos) {
      return (
        <div className={`h-full ${esSubHora ? 'min-h-[38px] sm:min-h-[42px]' : 'min-h-[78px] sm:min-h-[92px]'} flex items-center justify-center text-[10px] sm:text-[11px] ${
          tema === 'dark' ? 'text-slate-600' : 'text-slate-300'
        } font-mono select-none`}>
          —
        </div>
      );
    }

    const esDestacado = cursoResaltado === datos.cursoId;
    const esOpaco = cursoResaltado && cursoResaltado !== datos.cursoId;

    return (
      <div
        onClick={() => onEditarCurso(datos)}
        onMouseEnter={() => setCursoResaltado(datos.cursoId)}
        onMouseLeave={() => setCursoResaltado(null)}
        className={`p-1.5 sm:p-2 rounded-xl border h-full ${
          esSubHora ? 'min-h-[38px] sm:min-h-[42px]' : 'min-h-[78px] sm:min-h-[92px]'
        } flex flex-col justify-between cursor-pointer transition-all duration-200 relative group overflow-hidden ${
          datos.estilo.card
        } ${esDestacado ? datos.estilo.glow : ""} ${esOpaco ? "opacity-30 scale-[0.98] blur-[0.3px]" : ""}`}
      >
        <div className="flex items-center justify-between space-x-1">
          <span className={`text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.2 rounded border ${datos.estilo.badge}`}>
            {datos.cursoId}
          </span>
          <span className={`text-[8px] sm:text-[9px] font-extrabold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
            {datos.infoGrupo.etiqueta}
          </span>
        </div>

        <div className="my-0.5">
          <div className="text-[10px] sm:text-[11px] font-extrabold tracking-tight leading-tight line-clamp-2">
            {datos.nombre}
          </div>
          <div className="text-[8px] sm:text-[9.5px] font-bold text-blue-600 dark:text-blue-300 mt-0.5 flex items-center space-x-1 truncate">
            <MapPin className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{datos.aula}</span>
          </div>
        </div>

        {!esSubHora && (
          <div className={`text-[8px] sm:text-[9px] font-mono flex items-center justify-between opacity-80 border-t pt-0.5 ${
            tema === 'dark' ? 'border-slate-800/40 text-slate-300' : 'border-slate-200 text-slate-700'
          }`}>
            <span className="truncate">{horaEspecifica || datos.infoGrupo.horario}</span>
            {datos.docente && <User className="w-2.5 h-2.5 text-purple-400 shrink-0 hidden sm:inline-block" />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`border ${tema === 'dark' ? 'bg-[#0e1526] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} rounded-2xl overflow-hidden p-3 sm:p-4 print-container`}>
      <div className="block sm:hidden text-[10px] font-bold text-blue-500 dark:text-blue-400 text-center pb-2 tracking-tight">
        ← Desliza horizontalmente para ver la grilla completa de Lunes a Viernes →
      </div>
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse min-w-[650px] text-xs">
          <thead>
            <tr className={`border-b ${tema === 'dark' ? 'border-slate-800 text-slate-400 bg-[#090e1a]' : 'border-slate-200 text-slate-700 bg-slate-100'} text-[10px] sm:text-[11px] font-bold uppercase tracking-wider`}>
              <th className={`py-2.5 px-3 text-left w-32 border-r ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <div className="flex items-center space-x-1 text-slate-400">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  <span>Hora</span>
                </div>
              </th>
              {DIAS_SEMANA.map((dia) => {
                const esHoy = diaHoyNombre === dia;
                return (
                  <th
                    key={dia}
                    className={`py-2.5 px-2 text-center border-r ${
                      tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
                    } ${esHoy ? "bg-emerald-500/10 text-emerald-400 font-black" : ""}`}
                  >
                    <span>{dia}</span>
                    {esHoy && <span className="ml-1 text-[8px] bg-emerald-500/20 text-emerald-400 px-1 py-0.2 rounded">Hoy</span>}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {estructuraHorarioFiltrada.map((fila) => {
              if (fila.tipoFila === "recreo" || fila.tipoFila === "almuerzo") {
                const esAlmuerzo = fila.tipoFila === "almuerzo";
                return (
                  <tr
                    key={fila.identificadorFila}
                    className={`text-[10px] ${
                      esAlmuerzo
                        ? tema === 'dark' ? "bg-amber-950/40 text-amber-300 border-y border-amber-800/60" : "bg-amber-50 text-amber-900 border-y border-amber-200"
                        : tema === 'dark' ? "bg-slate-950/80 text-slate-400 border-y border-slate-800/60" : "bg-slate-100/90 text-slate-600 border-y border-slate-200"
                    }`}
                  >
                    <td className={`py-1.5 px-3 font-mono font-bold border-r ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                      {fila.unicaHora}
                    </td>
                    <td colSpan={5} className="py-1.5 px-2 text-center font-extrabold uppercase text-[10px] tracking-wider">
                      {esAlmuerzo ? "Receso / Horario de Almuerzo" : "Receso Intermedio (10 min)"}
                    </td>
                  </tr>
                );
              }

              return (
                <React.Fragment key={fila.identificadorFila}>
                  <tr className={`border-b ${tema === 'dark' ? 'border-slate-800/40' : 'border-slate-200/60'}`}>
                    <td className={`py-2 px-3 border-r ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'} align-middle`}>
                      <div className={`text-[11px] font-black ${tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>{fila.primeraHoraPedagogica}</div>
                    </td>
                    <td rowSpan={2} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaLunes, fila.rangoHorario, false)}</td>
                    <td rowSpan={2} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaMartes, fila.rangoHorario, false)}</td>
                    <td rowSpan={1} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaMiercolesPrimeraHora, fila.primeraHoraPedagogica, true)}</td>
                    <td rowSpan={2} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaJueves, fila.rangoHorario, false)}</td>
                    <td rowSpan={2} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaViernes, fila.rangoHorario, false)}</td>
                  </tr>

                  <tr className={`border-b ${tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'}`}>
                    <td className={`py-2 px-3 border-r ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'} align-middle`}>
                      <div className={`text-[10px] font-mono font-semibold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>{fila.segundaHoraPedagogica}</div>
                    </td>
                    <td rowSpan={1} className="p-1 align-stretch">{renderizarCeldaGrilla(fila.diaMiercolesSegundaHora, fila.segundaHoraPedagogica, true)}</td>
                  </tr>
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VistaAgendaDia({
  tema,
  diaFiltroAgenda,
  setDiaFiltroAgenda,
  bloquesPorDiaAgenda,
  onEditarCurso
}) {
  return (
    <div className={`border ${tema === 'dark' ? 'bg-[#0e1526] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} rounded-2xl p-4 sm:p-6 space-y-5`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <h2 className="text-base font-black flex items-center space-x-2">
          <span>Cronograma del {diaFiltroAgenda}</span>
        </h2>
        <div className="flex space-x-1 overflow-x-auto no-scrollbar">
          {DIAS_SEMANA.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDiaFiltroAgenda(d)}
              className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors shrink-0 ${
                diaFiltroAgenda === d
                  ? "bg-blue-600 text-white"
                  : tema === 'dark' ? "bg-slate-800 text-slate-400 hover:text-white" : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {bloquesPorDiaAgenda[diaFiltroAgenda]?.map((item, idx) => {
          if (item.esPausa) return null;
          const c = item.curso;
          return (
            <div
              key={idx}
              onClick={() => onEditarCurso(c)}
              className={`p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-colors ${c.estilo.card}`}
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border ${c.estilo.badge}`}>{c.cursoId}</span>
                  <span className="text-xs font-black">{c.infoGrupo.etiqueta}</span>
                  <span className="text-xs font-bold text-blue-500 flex items-center space-x-1">
                    <MapPin className="w-3 h-3" />
                    <span>{c.aula}</span>
                  </span>
                </div>
                <h3 className="text-sm font-black">{c.nombre}</h3>
                {c.docente && <p className="text-xs opacity-80">Prof: {c.docente}</p>}
              </div>

              <div className="text-right font-mono text-xs font-bold">
                <div>{item.hora}</div>
                <div className="text-[10px] opacity-75">{c.infoGrupo.diasTexto}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VistaTarjetasCursos({ mapaGrupoActual, onEditarCurso }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Object.values(mapaGrupoActual).map((c) => (
        <div
          key={c.cursoId}
          onClick={() => onEditarCurso(c)}
          className={`p-5 rounded-2xl border space-y-3 cursor-pointer transition-colors ${c.estilo.card}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-black px-2.5 py-0.5 rounded border ${c.estilo.badge}`}>{c.cursoId}</span>
            <span className="text-xs font-black px-2.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white">{c.infoGrupo.etiqueta}</span>
          </div>

          <div>
            <h3 className="text-base font-black leading-tight">{c.nombre}</h3>
            <div className="text-xs font-bold text-blue-500 mt-1 flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>Aula: {c.aula}</span>
            </div>
            {c.docente && (
              <div className="text-xs text-slate-300 mt-0.5 flex items-center space-x-1">
                <User className="w-3.5 h-3.5 text-purple-400" />
                <span>Profesor: {c.docente}</span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-700/50 text-xs flex justify-between">
            <span>Días: <strong>{c.infoGrupo.diasTexto}</strong></span>
            <span className="font-mono text-blue-400">{c.infoGrupo.horario}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
