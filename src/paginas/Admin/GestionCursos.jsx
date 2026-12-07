import React, { useState, useEffect, useMemo } from "react";
import {
  BookOpenCheck,
  Plus,
  Search,
  Edit,
  Trash2,
  CheckCircle2,
  X,
  GraduationCap,
  Cloud
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { CARRERAS_DISPONIBLES } from "../../datos/planesEstudio";
import { supabase } from "../../lib/supabase";

const aplanarPlanCarrera = (carreraObj) => {
  if (!carreraObj) return [];
  return carreraObj.plan.flatMap((sem) =>
    sem.cursos.map((c) => ({
      id: c.id,
      nombre: c.nombre,
      creditos: c.creditos,
      requisitos: c.requisitos || [],
      ciclo: sem.numeroCiclo,
      tipo: c.tipo === "E" ? "Electivo" : "Obligatorio"
    }))
  );
};

export default function GestionCursos() {
  const { tema } = useTema();

  const [carreraKey, setCarreraKey] = useState("informatica");
  const carreraSeleccionada = useMemo(
    () => CARRERAS_DISPONIBLES.find((c) => c.key === carreraKey) || CARRERAS_DISPONIBLES[0],
    [carreraKey]
  );

  const [cursos, setCursos] = useState(() => aplanarPlanCarrera(CARRERAS_DISPONIBLES[0]));
  const [sincronizadoNube, setSincronizadoNube] = useState(false);

  const facultad = carreraSeleccionada.facultad;
  const escuela = carreraSeleccionada.nombre;
  const [busqueda, setBusqueda] = useState("");
  const [filtroCiclo, setFiltroCiclo] = useState("Todos");

  // Modales
  const [modalCurso, setModalCurso] = useState(false);
  const [modoEdicion, setModoEdicion] = useState(false);

  const [formCurso, setFormCurso] = useState({
    id: "",
    nombre: "",
    creditos: 4,
    ciclo: 1,
    tipo: "Obligatorio",
    requisitosStr: ""
  });

  const [notificacion, setNotificacion] = useState(null);

  // Cargar malla completa desde Supabase o plan oficial por carrera
  useEffect(() => {
    const cargarMallaCarrera = async () => {
      const storageKey = `unpCursosAdmin_${carreraKey}`;
      const baseOficial = aplanarPlanCarrera(carreraSeleccionada);
      setSincronizadoNube(false);

      const guardados = localStorage.getItem(storageKey);
      if (guardados) {
        try {
          const parsed = JSON.parse(guardados);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCursos(parsed);
          } else {
            setCursos(baseOficial);
          }
        } catch {
          setCursos(baseOficial);
        }
      } else {
        setCursos(baseOficial);
      }

      try {
        const { data, error } = await supabase
          .from("mallas_personalizadas")
          .select("cursos")
          .eq("carrera_key", carreraKey)
          .maybeSingle();

        if (!error && data && Array.isArray(data.cursos) && data.cursos.length > 0) {
          setCursos(data.cursos);
          localStorage.setItem(storageKey, JSON.stringify(data.cursos));
          setSincronizadoNube(true);
        }
      } catch (e) {
        console.warn("Fallback local en GestionCursos:", e);
      }
    };

    cargarMallaCarrera();
  }, [carreraKey, carreraSeleccionada]);

  const persistirMalla = async (nuevaLista, resumenEvento) => {
    setCursos(nuevaLista);
    localStorage.setItem(`unpCursosAdmin_${carreraKey}`, JSON.stringify(nuevaLista));
    localStorage.setItem("unpCursosAdmin", JSON.stringify(nuevaLista));

    try {
      const { error } = await supabase.from("mallas_personalizadas").upsert(
        {
          carrera_key: carreraKey,
          facultad,
          escuela,
          cursos: nuevaLista,
          updated_at: new Date().toISOString()
        },
        { onConflict: "carrera_key" }
      );

      if (!error) {
        setSincronizadoNube(true);
        if (resumenEvento) {
          await supabase.from("auditoria_sistema").insert({
            evento: "Actualización de Malla Curricular",
            detalle: `${resumenEvento} (${escuela}).`,
            tipo: "info",
            usuario: localStorage.getItem("nombreEstudiante") || "Administrador UNP"
          });
        }
      }
    } catch (e) {
      console.warn("Error sincronizando malla en Supabase:", e);
    }
  };

  const mostrarNotificacion = (texto, tipo = "success") => {
    setNotificacion({ texto, tipo });
    setTimeout(() => setNotificacion(null), 3500);
  };

  // Abrir Modal Crear
  const abrirModalCrear = () => {
    setFormCurso({
      id: "",
      nombre: "",
      creditos: 4,
      ciclo: 1,
      tipo: "Obligatorio",
      requisitosStr: ""
    });
    setModoEdicion(false);
    setModalCurso(true);
  };

  // Abrir Modal Editar
  const abrirModalEditar = (curso) => {
    setFormCurso({
      id: curso.id,
      nombre: curso.nombre,
      creditos: curso.creditos,
      ciclo: curso.ciclo,
      tipo: curso.tipo || "Obligatorio",
      requisitosStr: curso.requisitos ? curso.requisitos.join(", ") : ""
    });
    setModoEdicion(true);
    setModalCurso(true);
  };

  // Guardar Curso (Crear o Editar)
  const manejarGuardarCurso = (e) => {
    e.preventDefault();

    const idLimpio = formCurso.id.trim().toUpperCase();
    if (!idLimpio) {
      mostrarNotificacion("El código del curso es requerido.", "error");
      return;
    }

    const reqs = formCurso.requisitosStr
      .split(",")
      .map((r) => r.trim().toUpperCase())
      .filter((r) => r.length > 0);

    const objetoCurso = {
      id: idLimpio,
      nombre: formCurso.nombre.trim(),
      creditos: Number(formCurso.creditos),
      ciclo: Number(formCurso.ciclo),
      tipo: formCurso.tipo,
      requisitos: reqs
    };

    if (modoEdicion) {
      const nuevaLista = cursos.map((c) => (c.id === idLimpio ? objetoCurso : c));
      persistirMalla(nuevaLista, `Curso ${idLimpio} (${objetoCurso.nombre}) actualizado`);
      mostrarNotificacion(`Curso ${idLimpio} actualizado y sincronizado.`);
    } else {
      if (cursos.some((c) => c.id === idLimpio)) {
        mostrarNotificacion(`El código ${idLimpio} ya está en uso.`, "error");
        return;
      }
      const nuevaLista = [...cursos, objetoCurso];
      persistirMalla(nuevaLista, `Curso ${idLimpio} (${objetoCurso.nombre}) agregado`);
      mostrarNotificacion(`Curso ${idLimpio} registrado y sincronizado.`);
    }

    setModalCurso(false);
  };

  // Eliminar Curso
  const eliminarCurso = (id) => {
    if (window.confirm(`¿Eliminar el curso con código ${id}?`)) {
      const nuevaLista = cursos.filter((c) => c.id !== id);
      persistirMalla(nuevaLista, `Curso ${id} eliminado`);
      mostrarNotificacion(`Curso ${id} eliminado.`);
    }
  };

  // Cursos filtrados
  const cursosFiltrados = cursos.filter((c) => {
    const coincideCiclo = filtroCiclo === "Todos" || c.ciclo === Number(filtroCiclo);
    const q = busqueda.toLowerCase();
    const coincideBusqueda = c.id.toLowerCase().includes(q) || c.nombre.toLowerCase().includes(q);
    return coincideCiclo && coincideBusqueda;
  });

  // Agrupar cursos por ciclo
  const ciclos = Array.from({ length: 10 }, (_, i) => i + 1);

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Toast Notificación */}
      {notificacion && (
        <div className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-2xl border shadow-xl flex items-center space-x-3 ${
          notificacion.tipo === 'error'
            ? 'bg-rose-500 text-white border-rose-600'
            : 'bg-emerald-500 text-white border-emerald-600'
        } animate-fadeIn`}>
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-xs font-bold">{notificacion.texto}</span>
        </div>
      )}

      {/* Header del Módulo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className={`text-2xl font-black tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            Gestión de Cursos y Malla Curricular
          </h2>
          <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} mt-1`}>
            Administra las asignaturas, número de créditos, ciclos y prerrequisitos de las carreras universitarias.
          </p>
        </div>

        <button
          onClick={abrirModalCrear}
          className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-lg shadow-purple-600/30 flex items-center gap-2 transition-all duration-200"
        >
          <Plus className="w-4 h-4" /> Agregar Asignatura
        </button>
      </div>

      {/* Selector de Carrera + Barra de Búsqueda */}
      <div className={`p-4 rounded-2xl ${tema === 'dark' ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'} border space-y-4`}>
        
        {/* Selector de Carrera */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
          <div className="flex items-center space-x-3 w-full sm:w-auto">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 font-bold">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <select
                value={carreraKey}
                onChange={(e) => {
                  setCarreraKey(e.target.value);
                  setFiltroCiclo("Todos");
                }}
                className={`text-xs font-bold rounded-lg px-2.5 py-1.5 border outline-none cursor-pointer ${
                  tema === 'dark'
                    ? 'bg-slate-950 border-slate-700 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {CARRERAS_DISPONIBLES.map((car) => (
                  <option key={car.key} value={car.key}>
                    {car.nombre}
                  </option>
                ))}
              </select>
              <span className={`text-[10px] block ${tema === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
                {facultad}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {sincronizadoNube && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                <Cloud className="w-3.5 h-3.5" /> Nube activa
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-500 border border-purple-500/20">
              {cursos.length} Cursos (Ciclos I–X)
            </span>
          </div>
        </div>

        {/* Buscador y Filtro por Ciclo */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar curso por nombre o código (Ej. SI1435)..."
              className={`w-full pl-10 pr-4 py-2 text-xs rounded-xl border outline-none transition-all ${
                tema === 'dark'
                  ? 'bg-slate-950 border-slate-800 text-slate-200 focus:border-purple-500'
                  : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-purple-600'
              }`}
            />
          </div>

          {/* Pill Selector de Ciclos */}
          <div className="flex items-center space-x-1 overflow-x-auto w-full md:w-auto">
            <span className={`text-[11px] font-semibold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} mr-1`}>
              Ciclo:
            </span>
            <button
              onClick={() => setFiltroCiclo("Todos")}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                filtroCiclo === "Todos"
                  ? "bg-purple-600 text-white"
                  : tema === 'dark'
                    ? "bg-slate-950 text-slate-400 hover:text-slate-200"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
              }`}
            >
              Todos
            </button>
            {ciclos.map((num) => (
              <button
                key={num}
                onClick={() => setFiltroCiclo(String(num))}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  filtroCiclo === String(num)
                    ? "bg-purple-600 text-white"
                    : tema === 'dark'
                      ? "bg-slate-950 text-slate-400 hover:text-slate-200"
                      : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                C{num}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Grid por Ciclos o Vista General */}
      <div className="space-y-6">
        {ciclos.map((numCiclo) => {
          if (filtroCiclo !== "Todos" && filtroCiclo !== String(numCiclo)) return null;

          const cursosDelCiclo = cursosFiltrados.filter((c) => c.ciclo === numCiclo);
          if (filtroCiclo === "Todos" && cursosDelCiclo.length === 0) return null;

          return (
            <div key={numCiclo} className="space-y-3">
              <div className="flex items-center space-x-3">
                <span className="w-8 h-8 rounded-xl bg-purple-600 text-white font-black text-xs flex items-center justify-center shadow-md shadow-purple-600/30">
                  {numCiclo}
                </span>
                <h3 className={`text-base font-extrabold ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Ciclo Académico {numCiclo}
                </h3>
                <span className="text-xs text-slate-400 font-semibold">
                  ({cursosDelCiclo.length} asignaturas)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cursosDelCiclo.map((curso) => (
                  <div
                    key={curso.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all duration-200 ${
                      tema === 'dark'
                        ? 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700'
                        : 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-black text-purple-400 px-2 py-0.5 rounded bg-purple-500/10 border border-purple-500/20">
                          {curso.id}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          curso.tipo === 'Electivo'
                            ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
                        }`}>
                          {curso.creditos} Créditos • {curso.tipo || 'Obligatorio'}
                        </span>
                      </div>

                      <h4 className={`font-bold text-sm leading-snug ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                        {curso.nombre}
                      </h4>

                      {/* Badges de Prerrequisitos */}
                      <div className="pt-1">
                        <span className={`text-[10px] font-bold uppercase tracking-wider block ${tema === 'dark' ? 'text-slate-500' : 'text-slate-600'} mb-1`}>
                          Requisitos:
                        </span>
                        {curso.requisitos && curso.requisitos.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {curso.requisitos.map((req) => (
                              <span
                                key={req}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700"
                              >
                                {req}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-500 italic">Sin prerrequisitos</span>
                        )}
                      </div>
                    </div>

                    {/* Acciones */}
                    <div className={`pt-3 border-t ${tema === 'dark' ? 'border-slate-800/80' : 'border-slate-100'} flex items-center justify-end space-x-2`}>
                      <button
                        onClick={() => abrirModalEditar(curso)}
                        className="px-2.5 py-1 rounded-lg text-indigo-400 hover:bg-indigo-500/10 text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <Edit className="w-3.5 h-3.5" /> Editar
                      </button>
                      <button
                        onClick={() => eliminarCurso(curso.id)}
                        className="px-2.5 py-1 rounded-lg text-rose-400 hover:bg-rose-500/10 text-xs font-semibold transition-colors flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Crear / Editar Curso */}
      {modalCurso && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
            tema === 'dark' ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900'
          } animate-fadeIn`}>
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold flex items-center gap-2">
                <BookOpenCheck className="w-5 h-5 text-purple-500" />
                {modoEdicion ? `Editar Asignatura ${formCurso.id}` : "Nueva Asignatura"}
              </h3>
              <button onClick={() => setModalCurso(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={manejarGuardarCurso} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Código (ID)
                  </label>
                  <input
                    type="text"
                    required
                    disabled={modoEdicion}
                    placeholder="Ej. SI1447"
                    value={formCurso.id}
                    onChange={(e) => setFormCurso({ ...formCurso, id: e.target.value })}
                    className={`w-full p-2.5 text-xs font-mono rounded-xl border outline-none ${
                      tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    } ${modoEdicion ? 'opacity-60 cursor-not-allowed' : ''}`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Ciclo (1 a 10)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={formCurso.ciclo}
                    onChange={(e) => setFormCurso({ ...formCurso, ciclo: Number(e.target.value) })}
                    className={`w-full p-2.5 text-xs rounded-xl border outline-none ${
                      tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Nombre de la Asignatura
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Inteligencia Artificial"
                  value={formCurso.nombre}
                  onChange={(e) => setFormCurso({ ...formCurso, nombre: e.target.value })}
                  className={`w-full p-2.5 text-xs rounded-xl border outline-none ${
                    tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Créditos
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    required
                    value={formCurso.creditos}
                    onChange={(e) => setFormCurso({ ...formCurso, creditos: Number(e.target.value) })}
                    className={`w-full p-2.5 text-xs rounded-xl border outline-none ${
                      tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                    Tipo
                  </label>
                  <select
                    value={formCurso.tipo}
                    onChange={(e) => setFormCurso({ ...formCurso, tipo: e.target.value })}
                    className={`w-full p-2.5 text-xs rounded-xl border outline-none ${
                      tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option value="Obligatorio">Obligatorio</option>
                    <option value="Electivo">Electivo</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Prerrequisitos (separados por coma)
                </label>
                <input
                  type="text"
                  placeholder="Ej. MA1408, MA1470"
                  value={formCurso.requisitosStr}
                  onChange={(e) => setFormCurso({ ...formCurso, requisitosStr: e.target.value })}
                  className={`w-full p-2.5 text-xs font-mono rounded-xl border outline-none ${
                    tema === 'dark' ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => setModalCurso(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-400 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold rounded-xl bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-600/30"
                >
                  {modoEdicion ? "Guardar Cambios" : "Crear Asignatura"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
