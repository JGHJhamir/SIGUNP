import React from "react";
import { Clock, MapPin, User, Calendar } from "lucide-react";
import { DIAS_SEMANA, DIAS_CORTOS } from "./datosHorario";

function estaEnRangoAhora(rangoHorario = "") {
  const partes = String(rangoHorario).split("-");
  if (partes.length < 2) return false;
  const aMin = (s) => {
    const limpio = s.trim().toUpperCase();
    const esPM = limpio.includes("PM");
    const esAM = limpio.includes("AM");
    const soloHora = limpio.replace(/\s*(AM|PM)/g, "").trim();
    let [h, m] = soloHora.split(":").map((n) => parseInt(n, 10) || 0);
    if (esPM && h < 12) h += 12;
    if (esAM && h === 12) h = 0;
    return h * 60 + m;
  };
  const ahora = new Date();
  const minActual = ahora.getHours() * 60 + ahora.getMinutes();
  return minActual >= aMin(partes[0]) && minActual < aMin(partes[1]);
}

export function VistaGrillaSemanal({
  tema,
  diaHoyNombre,
  estructuraHorarioFiltrada,
  mapaGrupoActual,
  cursoResaltado,
  setCursoResaltado,
  onEditarCurso
}) {
  const isDark = tema === "dark";

  const renderizarCeldaGrilla = (codigoGrupo, horaEspecifica, esSubHora = false) => {
    const datos = mapaGrupoActual[codigoGrupo];
    if (!datos) {
      return (
        <div
          className={`h-full ${esSubHora ? "min-h-[42px]" : "min-h-[86px]"} flex items-center justify-center text-[10px] font-mono select-none ${
            isDark ? "text-slate-700" : "text-slate-300"
          }`}
        >
          ·
        </div>
      );
    }

    const esDestacado = cursoResaltado === datos.cursoId;
    const esOpaco = cursoResaltado && cursoResaltado !== datos.cursoId;

    return (
      <button
        type="button"
        onClick={() => onEditarCurso(datos)}
        onMouseEnter={() => setCursoResaltado(datos.cursoId)}
        onMouseLeave={() => setCursoResaltado(null)}
        className={`w-full text-left p-1.5 sm:p-2 rounded-lg border h-full ${
          esSubHora ? "min-h-[42px]" : "min-h-[86px]"
        } flex flex-col justify-between cursor-pointer transition-all overflow-hidden ${
          datos.estilo.card
        } ${esDestacado ? datos.estilo.glow : ""} ${esOpaco ? "opacity-35" : ""}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded ${datos.estilo.badge}`}>
            {datos.cursoId}
          </span>
          <span className={`text-[9px] font-mono font-bold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            {datos.infoGrupo.etiqueta}
          </span>
        </div>

        <div className="my-0.5 min-w-0">
          <div className="text-[10.5px] sm:text-[11px] font-bold leading-tight line-clamp-2">
            {datos.nombre}
          </div>
          <div className={`text-[9px] font-semibold mt-0.5 flex items-center gap-0.5 truncate ${datos.estilo.accentText}`}>
            <MapPin className="w-2.5 h-2.5 shrink-0" />
            <span className="truncate">{datos.aula}</span>
          </div>
        </div>

        {!esSubHora && (
          <div className={`text-[8.5px] font-mono flex items-center justify-between pt-0.5 border-t ${
            isDark ? "border-white/[0.08] text-slate-400" : "border-slate-900/[0.08] text-slate-500"
          }`}>
            <span className="truncate">{horaEspecifica || datos.infoGrupo.horario}</span>
            {datos.docente && <User className="w-2.5 h-2.5 shrink-0 opacity-75" />}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="liquid-glass rounded-2xl overflow-hidden print-container">
      <div className="w-full overflow-x-auto no-scrollbar">
        <table className="w-full border-collapse min-w-[540px] sm:min-w-[660px] text-xs table-fixed">
          <thead>
            <tr className={`border-b text-[10px] font-bold uppercase tracking-wider ${
              isDark ? "border-white/[0.08] bg-black/25 text-slate-300" : "border-white/70 bg-white/55 text-slate-600"
            }`}>
              <th className={`sticky left-0 z-10 py-2 px-1.5 sm:px-2.5 text-center w-[52px] sm:w-[74px] border-r backdrop-blur-md ${
                isDark ? "border-white/[0.08] bg-[#0e1422]/90" : "border-white/70 bg-white/85"
              }`}>
                <Clock className="w-3.5 h-3.5 mx-auto text-blue-500" />
              </th>
              {DIAS_SEMANA.map((dia) => {
                const esHoy = diaHoyNombre === dia;
                return (
                  <th
                    key={dia}
                    className={`py-2 px-1.5 text-center border-r last:border-r-0 ${
                      isDark ? "border-white/[0.06]" : "border-slate-200/80"
                    } ${esHoy ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : ""}`}
                  >
                    <span className="sm:hidden">{DIAS_CORTOS[dia]}</span>
                    <span className="hidden sm:inline">{dia}</span>
                    {esHoy && <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 ml-1 align-middle" />}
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
                    className={`text-[9.5px] ${
                      esAlmuerzo
                        ? isDark
                          ? "bg-amber-500/[0.08] text-amber-300 border-y border-amber-500/20"
                          : "bg-amber-50/80 text-amber-800 border-y border-amber-200/70"
                        : isDark
                          ? "bg-[#0b0e14] text-slate-500 border-y border-white/[0.06]"
                          : "bg-slate-50/90 text-slate-500 border-y border-slate-200/70"
                    }`}
                  >
                    <td className={`sticky left-0 z-10 py-1 px-1 text-center font-mono font-semibold border-r ${
                      isDark ? "border-white/[0.08] bg-[#0b0e14]" : "border-slate-200 bg-slate-50"
                    }`}>
                      {fila.unicaHora.split(" - ")[0]}
                    </td>
                    <td colSpan={5} className="py-1 px-2 text-center font-semibold tracking-wide">
                      {esAlmuerzo ? `Almuerzo · ${fila.unicaHora}` : `Receso · ${fila.unicaHora}`}
                    </td>
                  </tr>
                );
              }

              const filaEnCurso = Boolean(diaHoyNombre && estaEnRangoAhora(fila.rangoHorario));

              return (
                <React.Fragment key={fila.identificadorFila}>
                  <tr className={`border-b ${isDark ? "border-white/[0.04]" : "border-slate-100"} ${filaEnCurso ? (isDark ? "bg-emerald-500/[0.05]" : "bg-emerald-50/40") : ""}`}>
                    <td className={`sticky left-0 z-10 py-1.5 px-1 text-center border-r align-middle font-mono ${
                      isDark ? "border-white/[0.08] bg-[#121722]" : "border-slate-200 bg-white"
                    }`}>
                      <div className={`text-[10px] font-bold ${filaEnCurso ? "text-emerald-500" : isDark ? "text-slate-200" : "text-slate-800"}`}>
                        {fila.horaCorta1}
                      </div>
                      {filaEnCurso && (
                        <span className="inline-block text-[7.5px] font-sans font-extrabold uppercase tracking-wider text-emerald-500 leading-none">
                          Ahora
                        </span>
                      )}
                    </td>
                    <td rowSpan={2} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaLunes, fila.rangoHorario, false)}</td>
                    <td rowSpan={2} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaMartes, fila.rangoHorario, false)}</td>
                    <td rowSpan={1} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaMiercolesPrimeraHora, fila.primeraHoraPedagogica, true)}</td>
                    <td rowSpan={2} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaJueves, fila.rangoHorario, false)}</td>
                    <td rowSpan={2} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaViernes, fila.rangoHorario, false)}</td>
                  </tr>

                  <tr className={`border-b ${isDark ? "border-white/[0.08]" : "border-slate-200/80"}`}>
                    <td className={`sticky left-0 z-10 py-1.5 px-1 text-center border-r align-middle font-mono ${
                      isDark ? "border-white/[0.08] bg-[#121722]" : "border-slate-200 bg-white"
                    }`}>
                      <div className="text-[9.5px] font-medium text-slate-400">
                        {fila.horaCorta2}
                      </div>
                    </td>
                    <td rowSpan={1} className="p-1 align-top">{renderizarCeldaGrilla(fila.diaMiercolesSegundaHora, fila.segundaHoraPedagogica, true)}</td>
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
  diaHoyNombre,
  diaFiltroAgenda,
  setDiaFiltroAgenda,
  bloquesPorDiaAgenda,
  onEditarCurso
}) {
  const isDark = tema === "dark";
  const clasesDelDia = (bloquesPorDiaAgenda[diaFiltroAgenda] || []).filter((item) => !item.esPausa);

  return (
    <div className="liquid-glass rounded-2xl p-3.5 sm:p-5 space-y-3.5">
      {/* Selector de días en 5 columnas fijas (cabe perfecto en iPhone sin scroll) */}
      <div className="grid grid-cols-5 gap-1.5">
        {DIAS_SEMANA.map((d) => {
          const cantidad = (bloquesPorDiaAgenda[d] || []).filter((i) => !i.esPausa).length;
          const activo = diaFiltroAgenda === d;
          const esHoy = diaHoyNombre === d;

          return (
            <button
              key={d}
              type="button"
              onClick={() => setDiaFiltroAgenda(d)}
              className={`py-2 px-1 rounded-xl border text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-0.5 ${
                activo
                  ? "bg-blue-700 border-blue-700 text-white"
                  : isDark
                    ? "bg-[#0b0e14] border-white/[0.08] text-slate-300 hover:border-white/20"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <span className="text-[11px] font-bold flex items-center gap-1">
                <span>{DIAS_CORTOS[d]}</span>
                {esHoy && <span className={`w-1.5 h-1.5 rounded-full ${activo ? "bg-emerald-300" : "bg-emerald-500"}`} />}
              </span>
              <span className={`text-[9.5px] font-mono ${activo ? "text-blue-100" : "text-slate-400"}`}>
                {cantidad > 0 ? `${cantidad} cl.` : "Libre"}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lista del día seleccionado */}
      {clasesDelDia.length === 0 ? (
        <div className={`py-8 px-4 rounded-xl border border-dashed text-center space-y-1.5 ${
          isDark ? "border-white/10 bg-[#0b0e14]/60" : "border-slate-200 bg-slate-50"
        }`}>
          <Calendar className="w-6 h-6 mx-auto text-slate-400 opacity-60" />
          <p className={`text-xs font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
            {diaFiltroAgenda} sin clases
          </p>
          <p className="text-[11px] text-slate-400">
            No tienes cursos asignados este día.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {clasesDelDia.map((item, idx) => {
            const c = item.curso;
            const enCurso = diaFiltroAgenda === diaHoyNombre && estaEnRangoAhora(item.hora);
            return (
              <button
                key={`${c.cursoId}-${idx}`}
                type="button"
                onClick={() => onEditarCurso(c)}
                className={`w-full text-left p-3 sm:p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${c.estilo.card} ${
                  enCurso ? "ring-2 ring-emerald-500/70 shadow-md" : ""
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${c.estilo.badge}`}>
                      {c.cursoId}
                    </span>
                    <span className={`text-[10px] font-mono font-bold ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                      {c.infoGrupo.etiqueta}
                    </span>
                    {enCurso && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-500 text-[9px] font-extrabold inline-flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> En curso
                      </span>
                    )}
                    <span className={`text-[11px] font-semibold flex items-center gap-1 ${c.estilo.accentText}`}>
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{c.aula}</span>
                    </span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-extrabold leading-snug">{c.nombre}</h3>
                  {c.docente && (
                    <p className={`text-[11px] flex items-center gap-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                      <User className="w-3 h-3 shrink-0" />
                      <span className="truncate">{c.docente}</span>
                    </p>
                  )}
                </div>

                <div className="text-right font-mono shrink-0">
                  <div className={`text-xs font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
                    {item.hora}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{c.infoGrupo.diasTexto}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function VistaTarjetasCursos({ tema, mapaGrupoActual, onEditarCurso }) {
  const isDark = tema === "dark";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
      {Object.values(mapaGrupoActual).map((c) => (
        <button
          key={c.cursoId}
          type="button"
          onClick={() => onEditarCurso(c)}
          className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border space-y-2.5 cursor-pointer transition-colors ${c.estilo.card}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${c.estilo.badge}`}>
              {c.cursoId}
            </span>
            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${
              isDark ? "bg-[#0b0e14] border-white/10 text-slate-200" : "bg-white border-slate-200 text-slate-700"
            }`}>
              {c.infoGrupo.etiqueta}
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-extrabold leading-snug">{c.nombre}</h3>
            <div className={`text-xs font-semibold flex items-center gap-1.5 ${c.estilo.accentText}`}>
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{c.aula}</span>
            </div>
            {c.docente && (
              <div className={`text-xs flex items-center gap-1.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{c.docente}</span>
              </div>
            )}
          </div>

          <div className={`pt-2 border-t text-[11px] flex items-center justify-between gap-2 ${
            isDark ? "border-white/[0.08] text-slate-300" : "border-slate-900/[0.08] text-slate-600"
          }`}>
            <span className="font-semibold">{c.infoGrupo.diasTexto}</span>
            <span className="font-mono font-bold">{c.infoGrupo.horario}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
