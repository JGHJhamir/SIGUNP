import React, { useState, useMemo } from "react";
import {
  X,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  MapPin,
  User,
  Search,
  Check
} from "lucide-react";
import { informacionGrupos } from "./datosHorario";

export function ModalOrganizarSemestre({
  tema,
  semestreVista,
  cursosParaOrganizar,
  datosSemestreActual,
  gruposOcupadosEnSemestre,
  mapaCursos,
  onToggleCurso,
  onGuardarEdicion,
  onCerrar
}) {
  const isDark = tema === "dark";
  const [busqueda, setBusqueda] = useState("");

  const cursosFiltrados = useMemo(() => {
    if (!busqueda.trim()) return cursosParaOrganizar;
    const q = busqueda.toLowerCase();
    return cursosParaOrganizar.filter(
      (c) => c.nombre.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)
    );
  }, [cursosParaOrganizar, busqueda]);

  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const subSurface = "liquid-glass-subtle";
  const inputCls = isDark
    ? "bg-[#0b0e14] border-white/10 text-white placeholder-slate-500 focus:border-blue-500"
    : "bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500";

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center pt-14 sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div className={`border rounded-t-3xl sm:rounded-2xl max-w-xl w-full max-h-[82dvh] overflow-hidden flex flex-col shadow-2xl ${surface}`}>
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        {/* Header */}
        <div className={`px-4 sm:px-5 pt-2 sm:pt-4 pb-3 border-b flex items-start justify-between gap-3 shrink-0 ${
          isDark ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <div>
            <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Cursos de {semestreVista}
            </h2>
            <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              {datosSemestreActual.cursos.length} en horario · {cursosParaOrganizar.length} habilitados por malla
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className={`p-2 rounded-xl border cursor-pointer transition-colors ${subSurface} ${
              isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Buscador */}
        {cursosParaOrganizar.length > 0 && (
          <div className={`px-4 sm:px-5 py-2.5 border-b shrink-0 ${
            isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50/80"
          }`}>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar asignatura disponible..."
                className={`w-full pl-8 pr-8 py-2 rounded-xl border text-xs outline-none ${inputCls}`}
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Lista de Cursos */}
        <div className="p-3.5 sm:p-4 overflow-y-auto space-y-2 flex-1">
          {cursosParaOrganizar.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <div className="w-11 h-11 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <h4 className={`text-sm font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
                ¡Sin asignaturas pendientes!
              </h4>
              <p className="text-xs text-slate-400">
                Has aprobado todos los cursos registrados en tu Malla Curricular.
              </p>
            </div>
          ) : cursosFiltrados.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-6">
              No se encontraron cursos con "{busqueda}".
            </p>
          ) : (
            cursosFiltrados.map((curso) => {
              const enSemestre = datosSemestreActual.cursos.includes(curso.id);
              const detalle = datosSemestreActual.detalles[curso.id] || {};

              return (
                <div
                  key={curso.id}
                  className={`p-3 rounded-xl border transition-colors space-y-2 ${
                    enSemestre
                      ? isDark
                        ? "bg-blue-600/15 border-blue-500/50"
                        : "bg-blue-50/80 border-blue-400"
                      : subSurface
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleCurso(curso.id)}
                      className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        enSemestre
                          ? "bg-blue-700 border-blue-700 text-white"
                          : isDark ? "border-white/20 bg-[#121722]" : "border-slate-300 bg-white"
                      }`}>
                        {enSemestre && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-blue-600 dark:text-blue-400">{curso.id}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-400">Ciclo {curso.numeroCiclo} · {curso.creditos} CR</span>
                          {curso.tipo === "E" && (
                            <span className="px-1.5 py-0.2 rounded bg-violet-500/15 text-violet-400 font-sans font-bold text-[9px]">
                              Electivo
                            </span>
                          )}
                        </div>
                        <h4 className={`text-xs font-bold leading-snug mt-0.5 ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                          {curso.nombre}
                        </h4>
                      </div>
                    </button>

                    {!enSemestre && (
                      <button
                        type="button"
                        onClick={() => onToggleCurso(curso.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 cursor-pointer ${
                          isDark ? "bg-blue-600/15 text-blue-400" : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        + Agregar
                      </button>
                    )}
                  </div>

                  {enSemestre && (
                    <div className="pl-7">
                      <select
                        value={detalle.grupo || "grupo01"}
                        onChange={(e) => onGuardarEdicion(curso.id, e.target.value, detalle.aula, detalle.docente)}
                        className={`w-full text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border outline-none cursor-pointer ${inputCls}`}
                      >
                        {Object.entries(informacionGrupos).map(([gCode, gInfo]) => {
                          const ocupanteId = gruposOcupadosEnSemestre[gCode];
                          const estaOcupadoPorOtro = ocupanteId && ocupanteId !== curso.id;
                          const nombreOtro = estaOcupadoPorOtro ? (mapaCursos[ocupanteId]?.nombre || ocupanteId) : "";
                          return (
                            <option key={gCode} value={gCode} disabled={estaOcupadoPorOtro}>
                              {gInfo.etiqueta} · {gInfo.horario} ({gInfo.diasTexto}){estaOcupadoPorOtro ? ` — Ocupado (${nombreOtro})` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className={`px-4 sm:px-5 py-3 border-t flex justify-end shrink-0 safe-bottom ${
          isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"
        }`}>
          <button
            type="button"
            onClick={onCerrar}
            className="w-full sm:w-auto px-5 py-2.5 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}

export function ModalCrearSemestre({
  tema,
  nuevoSemestreInput,
  setNuevoSemestreInput,
  onCrear,
  onCerrar
}) {
  const isDark = tema === "dark";
  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const inputCls = isDark
    ? "bg-[#0b0e14] border-white/10 text-white placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500";

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center pt-14 sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <form
        onSubmit={onCrear}
        className={`border rounded-t-3xl sm:rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl safe-bottom ${surface}`}
      >
        <div className="sm:hidden flex justify-center -mt-2 mb-1">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-500" />
            <span>Nuevo Semestre</span>
          </h3>
          <button type="button" onClick={onCerrar} className="text-slate-400 hover:text-slate-200 p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className={`text-xs font-semibold block ${isDark ? "text-slate-300" : "text-slate-700"}`}>
            Código del periodo (ej. 2027-I, 2028-0)
          </label>
          <input
            type="text"
            required
            autoFocus
            value={nuevoSemestreInput}
            onChange={(e) => setNuevoSemestreInput(e.target.value)}
            placeholder="2028-I"
            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold border outline-none ${inputCls}`}
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCerrar}
            className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
              isDark ? "border-white/10 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors"
          >
            Crear
          </button>
        </div>
      </form>
    </div>
  );
}

export function FormularioEdicionCursoModal({
  curso,
  tema,
  gruposOcupadosEnSemestre,
  mapaCursos,
  onGuardar,
  onEliminar,
  onCerrar
}) {
  const isDark = tema === "dark";
  const [grupoSel, setGrupoSel] = useState(curso.grupo || "grupo01");
  const [aulaInput, setAulaInput] = useState(curso.aula === "Por Asignar" ? "" : curso.aula || "");
  const [docenteInput, setDocenteInput] = useState(curso.docente || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onGuardar(grupoSel, aulaInput.trim() || "Aula por definir", docenteInput.trim());
  };

  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const inputCls = isDark
    ? "bg-[#0b0e14] border-white/10 text-white placeholder-slate-500 focus:border-blue-500"
    : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500";

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center pt-14 sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className={`border rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 space-y-4 shadow-2xl safe-bottom ${surface}`}
      >
        <div className="sm:hidden flex justify-center -mt-2 mb-1">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-blue-400">
              {curso.cursoId}
            </span>
            <h3 className={`text-base font-extrabold leading-snug mt-1 ${isDark ? "text-white" : "text-slate-900"}`}>
              {curso.nombre}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCerrar}
            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className={`text-xs font-bold flex items-center justify-between ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              <span>Grupo y horario</span>
              <span className="text-[10px] text-blue-500 font-semibold">Define días y hora</span>
            </label>
            <select
              value={grupoSel}
              onChange={(e) => setGrupoSel(e.target.value)}
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold border outline-none ${inputCls}`}
            >
              {Object.entries(informacionGrupos).map(([gCode, gInfo]) => {
                const ocupanteId = gruposOcupadosEnSemestre?.[gCode];
                const estaOcupadoPorOtro = ocupanteId && ocupanteId !== curso.cursoId;
                const nombreOtro = estaOcupadoPorOtro ? (mapaCursos?.[ocupanteId]?.nombre || ocupanteId) : "";
                return (
                  <option key={gCode} value={gCode} disabled={estaOcupadoPorOtro}>
                    {gInfo.etiqueta} — {gInfo.horario} ({gInfo.diasTexto}){estaOcupadoPorOtro ? ` — Ocupado por ${nombreOtro}` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1">
            <label className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              <span>Aula / Laboratorio</span>
            </label>
            <input
              type="text"
              value={aulaInput}
              onChange={(e) => setAulaInput(e.target.value)}
              placeholder="Ej. Aula 102, Lab S01, Virtual..."
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-medium border outline-none ${inputCls}`}
            />
          </div>

          <div className="space-y-1">
            <label className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? "text-slate-300" : "text-slate-700"}`}>
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>Docente (opcional)</span>
            </label>
            <input
              type="text"
              value={docenteInput}
              onChange={(e) => setDocenteInput(e.target.value)}
              placeholder="Ej. Dr. Carlos Ramos"
              className={`w-full px-3 py-2.5 rounded-xl text-xs font-medium border outline-none ${inputCls}`}
            />
          </div>
        </div>

        <div className={`flex items-center justify-between gap-2 pt-3 border-t ${
          isDark ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <button
            type="button"
            onClick={onEliminar}
            className="px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-bold rounded-xl border border-rose-500/25 flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Quitar</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCerrar}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                isDark ? "border-white/10 text-slate-300 hover:bg-slate-800" : "border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
