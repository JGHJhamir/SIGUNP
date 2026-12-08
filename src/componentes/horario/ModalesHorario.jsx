import React, { useState } from "react";
import {
  BookOpen,
  X,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  MapPin,
  User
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
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <div className={`border ${
        tema === 'dark' ? 'bg-[#0e1526] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
      } rounded-3xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative`}>
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black flex items-center space-x-2">
              <BookOpen className="w-5 h-5 text-blue-500" />
              <span>Organizar Cursos — Semestre {semestreVista}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Selecciona los cursos disponibles según tu avance en la Malla Curricular.
            </p>
          </div>

          <button
            type="button"
            onClick={onCerrar}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 flex-1">
          {cursosParaOrganizar.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className={`text-sm font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                ¡No tienes asignaturas pendientes!
              </h4>
              <p className="text-xs text-slate-400">
                Has aprobado todas las asignaturas registradas en tu Malla Curricular.
              </p>
            </div>
          ) : (
            cursosParaOrganizar.map((curso) => {
              const enSemestre = datosSemestreActual.cursos.includes(curso.id);
              const detalle = datosSemestreActual.detalles[curso.id] || {};

              return (
                <div
                  key={curso.id}
                  className={`p-3.5 rounded-2xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    enSemestre
                      ? tema === 'dark'
                        ? "bg-blue-600/15 border-blue-500/40 text-white"
                        : "bg-blue-50 border-blue-300 text-slate-900"
                      : tema === 'dark'
                        ? "bg-slate-900/60 border-slate-800 hover:border-slate-700"
                        : "bg-slate-50 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={enSemestre}
                      onChange={() => onToggleCurso(curso.id)}
                      className="w-4 h-4 rounded border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                          {curso.id}
                        </span>
                        <span className="text-xs font-bold text-slate-400">
                          Ciclo {curso.numeroCiclo} · {curso.creditos} CR
                        </span>
                      </div>
                      <h4 className="text-sm font-black mt-0.5">{curso.nombre}</h4>
                    </div>
                  </div>

                  {enSemestre ? (
                    <div className="flex items-center space-x-2">
                      <select
                        value={detalle.grupo || "grupo01"}
                        onChange={(e) => onGuardarEdicion(curso.id, e.target.value, detalle.aula, detalle.docente)}
                        className="bg-slate-950 border border-blue-500/40 text-xs font-bold rounded-xl px-2.5 py-1 text-white focus:outline-none cursor-pointer"
                      >
                        {Object.entries(informacionGrupos).map(([gCode, gInfo]) => {
                          const ocupanteId = gruposOcupadosEnSemestre[gCode];
                          const estaOcupadoPorOtro = ocupanteId && ocupanteId !== curso.id;
                          const nombreOtro = estaOcupadoPorOtro ? (mapaCursos[ocupanteId]?.nombre || ocupanteId) : "";
                          return (
                            <option
                              key={gCode}
                              value={gCode}
                              disabled={estaOcupadoPorOtro}
                              className={estaOcupadoPorOtro ? "text-slate-600 bg-slate-900 font-normal" : "text-white font-bold"}
                            >
                              {gInfo.etiqueta} ({gInfo.diasTexto}){estaOcupadoPorOtro ? ` — Ocupado por ${nombreOtro}` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20 self-start sm:self-auto">
                      Disponible
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onCerrar}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl cursor-pointer shadow-md"
          >
            Listo y Aplicar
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
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <form onSubmit={onCrear} className={`border ${
        tema === 'dark' ? 'bg-[#0e1526] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
      } rounded-3xl max-w-sm w-full p-6 space-y-4 shadow-2xl relative`}>
        <h3 className="text-base font-black flex items-center space-x-2">
          <Plus className="w-5 h-5 text-blue-500" />
          <span>Crear Nuevo Semestre</span>
        </h3>

        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-400">Nombre del Semestre (ej. 2026-II, 2027-I):</label>
          <input
            type="text"
            required
            value={nuevoSemestreInput}
            onChange={(e) => setNuevoSemestreInput(e.target.value)}
            placeholder="2027-I"
            className="w-full px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 bg-slate-950 text-white focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end space-x-2 pt-2">
          <button
            type="button"
            onClick={onCerrar}
            className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer"
          >
            Crear y Activar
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
  const [grupoSel, setGrupoSel] = useState(curso.grupo || "grupo01");
  const [aulaInput, setAulaInput] = useState(curso.aula || "Aula por definir");
  const [docenteInput, setDocenteInput] = useState(curso.docente || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onGuardar(grupoSel, aulaInput.trim() || "Aula por definir", docenteInput.trim());
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn">
      <form onSubmit={handleSubmit} className={`border ${
        tema === 'dark' ? 'bg-[#0e1526] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-2xl'
      } rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl relative`}>
        <button
          type="button"
          onClick={onCerrar}
          className="absolute top-5 right-5 text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-black px-2.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
              {curso.cursoId}
            </span>
          </div>
          <h3 className="text-lg font-black leading-tight mt-1">{curso.nombre}</h3>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-300 flex items-center justify-between">
              <span>Grupo de Clases (Obligatorio):</span>
              <span className="text-[10px] text-blue-400 font-bold">* Define días y horas</span>
            </label>
            <select
              value={grupoSel}
              onChange={(e) => setGrupoSel(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 bg-slate-950 text-white focus:border-blue-500 focus:outline-none"
            >
              {Object.entries(informacionGrupos).map(([gCode, gInfo]) => {
                const ocupanteId = gruposOcupadosEnSemestre?.[gCode];
                const estaOcupadoPorOtro = ocupanteId && ocupanteId !== curso.cursoId;
                const nombreOtro = estaOcupadoPorOtro ? (mapaCursos?.[ocupanteId]?.nombre || ocupanteId) : "";
                return (
                  <option
                    key={gCode}
                    value={gCode}
                    disabled={estaOcupadoPorOtro}
                    className={estaOcupadoPorOtro ? "text-slate-600 bg-slate-900 font-normal" : "text-white font-bold"}
                  >
                    {gInfo.etiqueta} — {gInfo.horario} ({gInfo.diasTexto}){estaOcupadoPorOtro ? ` — Ocupado por ${nombreOtro}` : ""}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-300 flex items-center space-x-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              <span>Nombre de Aula / Salón (Edición Libre):</span>
            </label>
            <input
              type="text"
              value={aulaInput}
              onChange={(e) => setAulaInput(e.target.value)}
              placeholder="Ej. Aula 102, Lab S01, Auditorio B, Virtual..."
              className="w-full px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 bg-slate-950 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-300 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5 text-purple-400" />
              <span>Nombre del Docente (Opcional):</span>
            </label>
            <input
              type="text"
              value={docenteInput}
              onChange={(e) => setDocenteInput(e.target.value)}
              placeholder="Ej. Dr. Carlos Ramos"
              className="w-full px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 bg-slate-950 text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onEliminar}
            className="px-3 py-2 bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-bold rounded-xl border border-rose-500/30 flex items-center space-x-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Quitar de Horario</span>
          </button>

          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onCerrar}
              className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer flex items-center space-x-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Guardar Cambios</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
