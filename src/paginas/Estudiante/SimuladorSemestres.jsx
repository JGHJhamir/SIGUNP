import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTema } from "../../contexto/ContextoTema";
import {
  Plus,
  Trash2,
  Calendar,
  Layers,
  AlertTriangle,
  ChevronRight,
  Cloud,
  CheckCircle2,
  Wand2,
  Search,
  X,
  GraduationCap,
  LayoutGrid,
  Check
} from "lucide-react";
import { obtenerPlanEstudiosActual } from "../../datos/planesEstudio";
import { supabase } from "../../lib/supabase";
import {
  obtenerCarreraActiva,
  obtenerIdentificadorEstudiante,
  obtenerPeriodoActivoLocal
} from "../../lib/sesion";

const ROMANOS = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X" };

const ordenarSemestres = (lista) => {
  const pesos = { "0": 0, I: 1, II: 2 };
  return [...lista].sort((a, b) => {
    const anioA = parseInt(a.año, 10);
    const anioB = parseInt(b.año, 10);
    if (anioA !== anioB) return anioA - anioB;
    return (pesos[a.ciclo] ?? 1) - (pesos[b.ciclo] ?? 1);
  });
};

const siguienteSemestreRegular = (anio, ciclo) => {
  if (ciclo === "I") return { año: String(anio), ciclo: "II" };
  return { año: String(parseInt(anio, 10) + 1), ciclo: "I" };
};

export default function SimuladorSemestres() {
  const { tema } = useTema();
  const [cursosAprobadosReales, setCursosAprobadosReales] = useState([]);
  const [semestresSimulados, setSemestresSimulados] = useState([]);
  const [asignacionCursos, setAsignacionCursos] = useState({});
  const [aprobadosSimulacion, setAprobadosSimulacion] = useState([]);
  const [estadoNube, setEstadoNube] = useState("local");

  const [semestreActivoId, setSemestreActivoId] = useState("");
  const [modoVista, setModoVista] = useState("general"); // "general" | "pestana"
  const [mostrarFormCrear, setMostrarFormCrear] = useState(false);
  const [mostrarAgregarCursos, setMostrarAgregarCursos] = useState(false);
  const [mostrarHistorialReal, setMostrarHistorialReal] = useState(false);
  const [busquedaCurso, setBusquedaCurso] = useState("");

  const carreraKey = obtenerCarreraActiva();
  const planActual = useMemo(() => obtenerPlanEstudiosActual(), []);

  const planEstudiosCompleto = useMemo(() => {
    return planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        creditos: c.creditos,
        requisitos: c.requisitos || [],
        ciclo: sem.numeroCiclo
      }))
    );
  }, [planActual]);

  const [nuevoAnio, setNuevoAnio] = useState(() => {
    const p = obtenerPeriodoActivoLocal();
    const match = p.match(/^(\d{4})/);
    return match ? match[1] : String(new Date().getFullYear());
  });
  const [nuevoCiclo, setNuevoCiclo] = useState(() => {
    const p = obtenerPeriodoActivoLocal();
    return p.endsWith("-II") ? "II" : "I";
  });
  const [nuevoLimite, setNuevoLimite] = useState(22);

  useEffect(() => {
    const cargarSimulacionYAvance = async () => {
      const storageKeyAprobados = `cursosAprobados_${carreraKey}`;
      let realesLocal = [];
      try {
        realesLocal = JSON.parse(localStorage.getItem(storageKeyAprobados) || localStorage.getItem("cursosAprobados") || "[]");
      } catch {
        realesLocal = [];
      }
      setCursosAprobadosReales(realesLocal);

      let semestresGuardados = [];
      let asignacionGuardada = {};
      let aprobadosGuardados = [];
      try {
        semestresGuardados = JSON.parse(
          localStorage.getItem(`simulacionSemestres_${carreraKey}`) ||
          localStorage.getItem("simulacionSemestres") ||
          "[]"
        );
        asignacionGuardada = JSON.parse(
          localStorage.getItem(`simulacionAsignacion_${carreraKey}`) ||
          localStorage.getItem("simulacionAsignacion") ||
          "{}"
        );
        aprobadosGuardados = JSON.parse(
          localStorage.getItem(`simulacionAprobados_${carreraKey}`) ||
          localStorage.getItem("simulacionAprobados") ||
          "[]"
        );
      } catch {
        semestresGuardados = [];
      }

      setSemestresSimulados(semestresGuardados);
      setAsignacionCursos(asignacionGuardada);
      setAprobadosSimulacion(aprobadosGuardados);
      if (semestresGuardados.length > 0) {
        setSemestreActivoId(semestresGuardados[0].id);
      }

      const idEstudiante = obtenerIdentificadorEstudiante();
      if (!idEstudiante) return;

      try {
        const [{ data: aprobadosBD }, { data: simBD }] = await Promise.all([
          supabase
            .from("estudiante_cursos_aprobados")
            .select("curso_id")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey),
          supabase
            .from("estudiante_simulaciones")
            .select("semestres, asignacion, aprobados")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey)
            .maybeSingle()
        ]);

        if (aprobadosBD && aprobadosBD.length > 0) {
          const ids = aprobadosBD.map((r) => r.curso_id);
          setCursosAprobadosReales(ids);
          localStorage.setItem(storageKeyAprobados, JSON.stringify(ids));
          localStorage.setItem("cursosAprobados", JSON.stringify(ids));
        }

        if (simBD) {
          const semCloud = Array.isArray(simBD.semestres) ? simBD.semestres : [];
          const asigCloud = simBD.asignacion && typeof simBD.asignacion === "object" ? simBD.asignacion : {};
          const aprobCloud = Array.isArray(simBD.aprobados) ? simBD.aprobados : [];
          setSemestresSimulados(semCloud);
          setAsignacionCursos(asigCloud);
          setAprobadosSimulacion(aprobCloud);
          if (semCloud.length > 0) setSemestreActivoId(semCloud[0].id);
          localStorage.setItem(`simulacionSemestres_${carreraKey}`, JSON.stringify(semCloud));
          localStorage.setItem(`simulacionAsignacion_${carreraKey}`, JSON.stringify(asigCloud));
          localStorage.setItem(`simulacionAprobados_${carreraKey}`, JSON.stringify(aprobCloud));
          setEstadoNube("sincronizado");
        }
      } catch (e) {
        console.warn("Fallback local en SimuladorSemestres:", e);
      }
    };

    cargarSimulacionYAvance();
  }, [carreraKey]);

  const guardarSimulacion = async (semestres, asignacion, aprobados) => {
    localStorage.setItem(`simulacionSemestres_${carreraKey}`, JSON.stringify(semestres));
    localStorage.setItem(`simulacionAsignacion_${carreraKey}`, JSON.stringify(asignacion));
    localStorage.setItem(`simulacionAprobados_${carreraKey}`, JSON.stringify(aprobados));
    localStorage.setItem("simulacionSemestres", JSON.stringify(semestres));
    localStorage.setItem("simulacionAsignacion", JSON.stringify(asignacion));
    localStorage.setItem("simulacionAprobados", JSON.stringify(aprobados));

    const idEstudiante = obtenerIdentificadorEstudiante();
    if (!idEstudiante) return;

    setEstadoNube("guardando");
    try {
      const { error } = await supabase
        .from("estudiante_simulaciones")
        .upsert(
          {
            codigo_universitario: idEstudiante,
            carrera: carreraKey,
            semestres,
            asignacion,
            aprobados,
            updated_at: new Date().toISOString()
          },
          { onConflict: "codigo_universitario, carrera" }
        );
      setEstadoNube(error ? "local" : "sincronizado");
    } catch {
      setEstadoNube("local");
    }
  };

  // Cursos pendientes del plan (no aprobados en historial real)
  const cursosPendientes = useMemo(
    () => planEstudiosCompleto.filter((curso) => !cursosAprobadosReales.includes(curso.id)),
    [planEstudiosCompleto, cursosAprobadosReales]
  );

  const cursosSinAsignar = useMemo(
    () => cursosPendientes.filter((c) => !asignacionCursos[c.id]),
    [cursosPendientes, asignacionCursos]
  );

  const creditosPendientesTotal = useMemo(
    () => cursosPendientes.reduce((acc, c) => acc + c.creditos, 0),
    [cursosPendientes]
  );

  const egresoEstimado = useMemo(() => {
    if (cursosPendientes.length === 0) return "Completado";
    if (cursosSinAsignar.length === 0 && semestresSimulados.length > 0) {
      const semestresConCursos = semestresSimulados.filter((s) =>
        Object.values(asignacionCursos).includes(s.id)
      );
      const ultimo = semestresConCursos[semestresConCursos.length - 1];
      return ultimo ? ultimo.id : "Por definir";
    }
    return "Por definir";
  }, [cursosPendientes.length, cursosSinAsignar.length, semestresSimulados, asignacionCursos]);

  // AUTO-PLANIFICADOR INTELIGENTE EN 1 CLIC HASTA EGRESO
  const autoPlanificarHastaEgreso = () => {
    const pendientes = cursosPendientes;
    if (pendientes.length === 0) return;

    const limiteMax = Math.max(12, Math.min(30, parseInt(nuevoLimite, 10) || 22));
    const aprobadosVirtuales = new Set(cursosAprobadosReales);
    const restantes = new Set(pendientes.map((c) => c.id));
    const pesoDesbloqueo = {};
    planEstudiosCompleto.forEach((c) => {
      pesoDesbloqueo[c.id] = planEstudiosCompleto.filter((o) => o.requisitos.includes(c.id)).length;
    });

    const nuevosSemestres = [];
    const nuevaAsignacion = {};
    const nuevosAprobados = [];

    let anioActual = parseInt(nuevoAnio, 10) || new Date().getFullYear();
    let cicloActual = nuevoCiclo === "0" ? "I" : nuevoCiclo;
    let seguridadIter = 0;

    while (restantes.size > 0 && seguridadIter < 16) {
      seguridadIter++;
      const elegibles = pendientes
        .filter(
          (c) =>
            restantes.has(c.id) &&
            c.requisitos.every((reqId) => aprobadosVirtuales.has(reqId))
        )
        .sort((a, b) => a.ciclo - b.ciclo || (pesoDesbloqueo[b.id] || 0) - (pesoDesbloqueo[a.id] || 0));

      if (elegibles.length === 0) break;

      const idSem = `${anioActual}-${cicloActual}`;
      let crUsados = 0;
      const tomados = [];

      for (const curso of elegibles) {
        if (crUsados + curso.creditos <= limiteMax || tomados.length === 0) {
          tomados.push(curso);
          crUsados += curso.creditos;
        }
      }

      nuevosSemestres.push({
        id: idSem,
        año: String(anioActual),
        ciclo: cicloActual,
        limiteCreditos: limiteMax
      });

      tomados.forEach((c) => {
        nuevaAsignacion[c.id] = idSem;
        nuevosAprobados.push(c.id);
        aprobadosVirtuales.add(c.id);
        restantes.delete(c.id);
      });

      const sig = siguienteSemestreRegular(anioActual, cicloActual);
      anioActual = parseInt(sig.año, 10);
      cicloActual = sig.ciclo;
    }

    const ordenados = ordenarSemestres(nuevosSemestres);
    setSemestresSimulados(ordenados);
    setAsignacionCursos(nuevaAsignacion);
    setAprobadosSimulacion(nuevosAprobados);
    if (ordenados.length > 0) setSemestreActivoId(ordenados[0].id);
    setMostrarFormCrear(false);
    setMostrarAgregarCursos(false);
    guardarSimulacion(ordenados, nuevaAsignacion, nuevosAprobados);
  };

  const manejarCrearSemestre = (e) => {
    e.preventDefault();
    const id = `${nuevoAnio}-${nuevoCiclo}`;
    if (semestresSimulados.some((s) => s.id === id)) {
      setSemestreActivoId(id);
      setMostrarFormCrear(false);
      return;
    }

    const nuevo = {
      id,
      año: nuevoAnio,
      ciclo: nuevoCiclo,
      limiteCreditos: parseInt(nuevoLimite, 10) || 22
    };

    const actualizados = ordenarSemestres([...semestresSimulados, nuevo]);
    setSemestresSimulados(actualizados);
    setSemestreActivoId(id);
    setMostrarFormCrear(false);
    guardarSimulacion(actualizados, asignacionCursos, aprobadosSimulacion);
  };

  const manejarEliminarSemestre = (idSemestre) => {
    const idx = semestresSimulados.findIndex((s) => s.id === idSemestre);
    if (idx === -1) return;

    const conservar = semestresSimulados.slice(0, idx);
    const idsEliminados = semestresSimulados.slice(idx).map((s) => s.id);
    const nuevaAsig = { ...asignacionCursos };
    let nuevosAprob = [...aprobadosSimulacion];

    Object.keys(nuevaAsig).forEach((cursoId) => {
      if (idsEliminados.includes(nuevaAsig[cursoId])) {
        delete nuevaAsig[cursoId];
        nuevosAprob = nuevosAprob.filter((id) => id !== cursoId);
      }
    });

    setSemestresSimulados(conservar);
    setAsignacionCursos(nuevaAsig);
    setAprobadosSimulacion(nuevosAprob);
    setSemestreActivoId(conservar[conservar.length - 1]?.id || "");
    guardarSimulacion(conservar, nuevaAsig, nuevosAprob);
  };

  const asignarCursoASemestre = (cursoId, idSemestre) => {
    const nuevaAsig = { ...asignacionCursos };
    let nuevosAprob = [...aprobadosSimulacion];

    if (!idSemestre) {
      delete nuevaAsig[cursoId];
      nuevosAprob = nuevosAprob.filter((id) => id !== cursoId);
    } else {
      nuevaAsig[cursoId] = idSemestre;
      if (!nuevosAprob.includes(cursoId)) nuevosAprob.push(cursoId);
    }

    setAsignacionCursos(nuevaAsig);
    setAprobadosSimulacion(nuevosAprob);
    guardarSimulacion(semestresSimulados, nuevaAsig, nuevosAprob);
  };

  const toggleAprobadoSimulacion = (cursoId) => {
    const nuevos = aprobadosSimulacion.includes(cursoId)
      ? aprobadosSimulacion.filter((id) => id !== cursoId)
      : [...aprobadosSimulacion, cursoId];
    setAprobadosSimulacion(nuevos);
    guardarSimulacion(semestresSimulados, asignacionCursos, nuevos);
  };

  const limpiarTodo = () => {
    if (window.confirm("¿Limpiar toda la simulación de semestres?")) {
      setSemestresSimulados([]);
      setAsignacionCursos({});
      setAprobadosSimulacion([]);
      setSemestreActivoId("");
      guardarSimulacion([], {}, []);
    }
  };

  const obtenerCursosDeSemestre = (idSemestre) =>
    planEstudiosCompleto.filter((curso) => asignacionCursos[curso.id] === idSemestre);

  const validarPrerrequisitosCurso = (curso, idSemestreActual) => {
    if (curso.requisitos.length === 0) return true;
    const idxActual = semestresSimulados.findIndex((s) => s.id === idSemestreActual);
    const idsPrevios = semestresSimulados.slice(0, idxActual).map((s) => s.id);

    return curso.requisitos.every((reqId) => {
      if (cursosAprobadosReales.includes(reqId)) return true;
      const semReq = asignacionCursos[reqId];
      return Boolean(semReq && idsPrevios.includes(semReq) && aprobadosSimulacion.includes(reqId));
    });
  };

  const semestresVisibles = useMemo(() => {
    if (modoVista === "general") return semestresSimulados;
    const activo = semestresSimulados.find((s) => s.id === semestreActivoId) || semestresSimulados[0];
    return activo ? [activo] : [];
  }, [modoVista, semestresSimulados, semestreActivoId]);

  const cursosAprobadosRealesDetalle = useMemo(
    () => planEstudiosCompleto.filter((c) => cursosAprobadosReales.includes(c.id)),
    [planEstudiosCompleto, cursosAprobadosReales]
  );

  const cardBg = tema === "dark" ? "bg-[#121722] border-white/[0.08]" : "bg-white border-slate-200";
  const subBg = tema === "dark" ? "bg-[#0b0e14] border-white/[0.08]" : "bg-slate-50 border-slate-200";

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Cabecera Compacta + Proyección de Egreso */}
      <div className={`rounded-2xl border p-3.5 sm:p-5 space-y-3 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Simulador de Semestres
              </span>
              {estadoNube === "sincronizado" && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px] font-semibold">
                  <CheckCircle2 className="w-3 h-3" /> En nube
                </span>
              )}
              {estadoNube === "guardando" && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 text-[10px] font-semibold">
                  <Cloud className="w-3 h-3" /> Guardando...
                </span>
              )}
            </div>
            <h1 className={`text-base sm:text-xl font-extrabold tracking-tight ${tema === "dark" ? "text-white" : "text-slate-900"}`}>
              Planificador hasta el Egreso
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={autoPlanificarHastaEgreso}
              disabled={cursosPendientes.length === 0}
              className="px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Auto-planificar</span>
            </button>

            <button
              type="button"
              onClick={() => setMostrarFormCrear((prev) => !prev)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                tema === "dark"
                  ? "bg-[#161c29] border-white/10 text-slate-200 hover:bg-slate-800"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Semestre</span>
            </button>

            {semestresSimulados.length > 0 && (
              <button
                type="button"
                onClick={limpiarTodo}
                className="p-2 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer transition-colors"
                title="Limpiar simulación"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Selector Claro de Modo de Vista: Vista General (Todos juntos) | Por Semestre */}
        {semestresSimulados.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className={`inline-grid grid-cols-2 p-1 rounded-xl border w-full sm:w-auto ${subBg}`}>
              <button
                type="button"
                onClick={() => {
                  setModoVista("general");
                  setMostrarAgregarCursos(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  modoVista === "general"
                    ? "bg-blue-700 text-white"
                    : tema === "dark"
                      ? "text-slate-400 hover:text-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Vista General ({semestresSimulados.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setModoVista("pestana")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  modoVista === "pestana"
                    ? "bg-blue-700 text-white"
                    : tema === "dark"
                      ? "text-slate-400 hover:text-slate-200"
                      : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Por Semestre</span>
              </button>
            </div>

            {cursosAprobadosRealesDetalle.length > 0 && (
              <button
                type="button"
                onClick={() => setMostrarHistorialReal((prev) => !prev)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer transition-colors ${subBg} ${
                  tema === "dark" ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mostrarHistorialReal
                  ? `Ocultar aprobados (${cursosAprobadosRealesDetalle.length})`
                  : `Ver aprobados reales (${cursosAprobadosRealesDetalle.length})`}
              </button>
            )}
          </div>
        )}

        {/* 3 KPIs de Proyección en 1 sola fila */}
        <div className="grid grid-cols-3 gap-2">
          <div className={`p-2.5 rounded-xl border ${subBg}`}>
            <span className="text-[10px] font-semibold text-slate-400 block">Pendientes</span>
            <span className={`text-xs sm:text-sm font-extrabold font-mono ${tema === "dark" ? "text-white" : "text-slate-900"}`}>
              {cursosPendientes.length} <span className="text-[10px] font-normal text-slate-400">({creditosPendientesTotal} CR)</span>
            </span>
          </div>
          <div className={`p-2.5 rounded-xl border ${subBg}`}>
            <span className="text-[10px] font-semibold text-slate-400 block">Semestres</span>
            <span className={`text-xs sm:text-sm font-extrabold font-mono ${tema === "dark" ? "text-white" : "text-slate-900"}`}>
              {semestresSimulados.length} <span className="text-[10px] font-normal text-slate-400">ciclos</span>
            </span>
          </div>
          <div className={`p-2.5 rounded-xl border ${subBg}`}>
            <span className="text-[10px] font-semibold text-slate-400 block">Egreso est.</span>
            <span className="text-xs sm:text-sm font-extrabold font-mono text-emerald-500 flex items-center gap-1 truncate">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{egresoEstimado}</span>
            </span>
          </div>
        </div>

        {/* Creador Compacto Desplegable (evita ocupar media pantalla en iPhone) */}
        {mostrarFormCrear && (
          <form onSubmit={manejarCrearSemestre} className={`p-3 rounded-xl border grid grid-cols-2 sm:grid-cols-4 gap-2 items-end ${subBg}`}>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Año</label>
              <input
                type="number"
                value={nuevoAnio}
                onChange={(e) => setNuevoAnio(e.target.value)}
                min={new Date().getFullYear()}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${cardBg}`}
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Ciclo</label>
              <select
                value={nuevoCiclo}
                onChange={(e) => setNuevoCiclo(e.target.value)}
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${cardBg}`}
              >
                <option value="I">I (Mar–Jul)</option>
                <option value="II">II (Ago–Dic)</option>
                <option value="0">0 (Verano)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-1">Máx. Créditos</label>
              <input
                type="number"
                value={nuevoLimite}
                onChange={(e) => setNuevoLimite(e.target.value)}
                min="1"
                max="30"
                className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-mono ${cardBg}`}
                required
              />
            </div>
            <button
              type="submit"
              className="w-full py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
            >
              Crear
            </button>
          </form>
        )}
      </div>

      {/* Pestañas Horizontales de Semestres (en modo Por Semestre) */}
      {semestresSimulados.length > 0 && modoVista === "pestana" && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {semestresSimulados.map((sem) => {
            const cursosSem = obtenerCursosDeSemestre(sem.id);
            const crSem = cursosSem.reduce((s, c) => s + c.creditos, 0);
            const activo = (semestreActivoId || semestresSimulados[0]?.id) === sem.id;
            const excedido = crSem > sem.limiteCreditos;

            return (
              <button
                key={sem.id}
                type="button"
                onClick={() => {
                  setSemestreActivoId(sem.id);
                  setMostrarAgregarCursos(false);
                }}
                className={`shrink-0 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                  activo
                    ? "bg-blue-700 border-blue-700 text-white"
                    : tema === "dark"
                      ? "bg-[#121722] border-white/[0.08] text-slate-300 hover:border-white/20"
                      : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
                }`}
              >
                <span className="font-mono">{sem.id}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  excedido
                    ? "bg-rose-500/20 text-rose-400"
                    : activo
                      ? "bg-white/15 text-white"
                      : "bg-slate-500/10 text-slate-400"
                }`}>
                  {crSem}/{sem.limiteCreditos}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Estado Vacío con Acción 1-Clic */}
      {semestresSimulados.length === 0 ? (
        <div className={`p-6 rounded-2xl border text-center space-y-3 ${cardBg}`}>
          <Calendar className="w-8 h-8 mx-auto text-blue-500 opacity-80" />
          <div className="space-y-1">
            <p className={`text-sm font-bold ${tema === "dark" ? "text-white" : "text-slate-900"}`}>
              Proyecta todos tus ciclos en un toque
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Usa <strong>Auto-planificar</strong> para distribuir automáticamente tus {cursosPendientes.length} cursos pendientes respetando prerrequisitos, o crea un semestre manualmente.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={autoPlanificarHastaEgreso}
              disabled={cursosPendientes.length === 0}
              className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> Auto-planificar carrera
            </button>
            <Link
              to="/estudiante/malla"
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 ${subBg}`}
            >
              <span>Ver Malla</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <div className={modoVista === "general" ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3" : "space-y-3"}>
          {semestresVisibles.map((semestre) => {
            const cursosDeEsteSemestre = obtenerCursosDeSemestre(semestre.id);
            const totalCreditos = cursosDeEsteSemestre.reduce((sum, c) => sum + c.creditos, 0);
            const excedido = totalCreditos > semestre.limiteCreditos;
            const pctCr = Math.min(100, Math.round((totalCreditos / (semestre.limiteCreditos || 22)) * 100));

            const cursosElegibles = cursosPendientes
              .filter((c) => !asignacionCursos[c.id] && validarPrerrequisitosCurso(c, semestre.id))
              .filter((c) => {
                if (!busquedaCurso.trim()) return true;
                const q = busquedaCurso.toLowerCase();
                return c.nombre.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
              })
              .sort((a, b) => a.ciclo - b.ciclo);

            return (
              <div key={semestre.id} className={`rounded-2xl border overflow-hidden flex flex-col ${cardBg}`}>
                {/* Cabecera Semestre + Barra de Créditos */}
                <div className={`px-3.5 py-2.5 border-b ${tema === "dark" ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"} space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className={`text-xs sm:text-sm font-extrabold font-mono ${tema === "dark" ? "text-white" : "text-slate-900"}`}>
                        {semestre.id}
                      </span>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
                        excedido
                          ? "bg-rose-500/15 text-rose-500"
                          : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                      }`}>
                        {totalCreditos}/{semestre.limiteCreditos} CR
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {modoVista === "general" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSemestreActivoId(semestre.id);
                            setModoVista("pestana");
                            setMostrarAgregarCursos(true);
                          }}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-blue-600/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600/20 flex items-center gap-1 cursor-pointer transition-colors"
                          title="Editar o agregar cursos a este semestre"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Editar</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setMostrarAgregarCursos((prev) => !prev)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                            mostrarAgregarCursos
                              ? "bg-blue-700 text-white"
                              : "bg-blue-600/10 text-blue-600 dark:text-blue-400 hover:bg-blue-600/20"
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Agregar ({cursosElegibles.length})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => manejarEliminarSemestre(semestre.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        title="Eliminar desde este semestre"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`w-full h-1 rounded-full overflow-hidden ${tema === "dark" ? "bg-slate-800" : "bg-slate-200"}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${excedido ? "bg-rose-500" : "bg-blue-600"}`}
                      style={{ width: `${pctCr}%` }}
                    />
                  </div>
                </div>

                {/* Selector Inline Rápido de Cursos Elegibles (1 toque para agregar) */}
                {mostrarAgregarCursos && modoVista === "pestana" && (
                  <div className={`p-3 border-b space-y-2 ${tema === "dark" ? "border-white/[0.08] bg-[#0b0e14]" : "border-slate-200 bg-slate-50"}`}>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={busquedaCurso}
                        onChange={(e) => setBusquedaCurso(e.target.value)}
                        placeholder="Filtrar cursos habilitados..."
                        className={`w-full pl-8 pr-8 py-1.5 rounded-lg border text-xs ${cardBg}`}
                      />
                      {busquedaCurso && (
                        <button
                          type="button"
                          onClick={() => setBusquedaCurso("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {cursosElegibles.length === 0 ? (
                      <p className="text-[11px] text-slate-400 text-center py-2">
                        No hay más cursos habilitados para este semestre.
                      </p>
                    ) : (
                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                        {cursosElegibles.map((curso) => (
                          <button
                            key={curso.id}
                            type="button"
                            onClick={() => asignarCursoASemestre(curso.id, semestre.id)}
                            className={`w-full p-2 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${cardBg} hover:border-blue-500/50`}
                          >
                            <div className="min-w-0">
                              <div className="text-[10px] font-mono text-slate-400">
                                {curso.id} · {curso.creditos} CR · C-{ROMANOS[curso.ciclo]}
                              </div>
                              <div className={`text-xs font-semibold truncate ${tema === "dark" ? "text-slate-100" : "text-slate-900"}`}>
                                {curso.nombre}
                              </div>
                            </div>
                            <span className="shrink-0 w-7 h-7 rounded-lg bg-blue-600/15 text-blue-500 flex items-center justify-center">
                              <Plus className="w-4 h-4" />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Lista Compacta de Cursos Asignados */}
                <div className="p-2.5 sm:p-3 space-y-1.5 flex-1">
                  {cursosDeEsteSemestre.length === 0 ? (
                    <div className="py-5 text-center space-y-2">
                      <p className="text-xs text-slate-400">Aún no hay cursos en este semestre.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setSemestreActivoId(semestre.id);
                          setModoVista("pestana");
                          setMostrarAgregarCursos(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        + Agregar cursos habilitados
                      </button>
                    </div>
                  ) : (
                    cursosDeEsteSemestre.map((curso) => {
                      const aprobado = aprobadosSimulacion.includes(curso.id);
                      const reqOk = validarPrerrequisitosCurso(curso, semestre.id);

                      return (
                        <div
                          key={curso.id}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                            aprobado
                              ? tema === "dark"
                                ? "bg-emerald-500/10 border-emerald-500/25"
                                : "bg-emerald-50/70 border-emerald-200"
                              : subBg
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleAprobadoSimulacion(curso.id)}
                            className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              aprobado
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "border-slate-500/50"
                            }`}
                            title="Marcar aprobado en simulación"
                          >
                            {aprobado && <Check className="w-3 h-3" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className={`text-xs font-semibold leading-snug ${tema === "dark" ? "text-slate-100" : "text-slate-900"}`}>
                              {curso.nombre}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
                              <span className="font-bold text-blue-600 dark:text-blue-400">{curso.id}</span>
                              <span>·</span>
                              <span>{curso.creditos} CR</span>
                              <span>·</span>
                              <span>C-{ROMANOS[curso.ciclo]}</span>
                              {!reqOk && (
                                <span className="inline-flex items-center gap-0.5 text-amber-500 font-sans font-semibold">
                                  <AlertTriangle className="w-3 h-3" /> Req.
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => asignarCursoASemestre(curso.id, "")}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer"
                            title="Quitar curso del semestre"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Historial Desplegable de Cursos Ya Aprobados Reales */}
      {mostrarHistorialReal && cursosAprobadosRealesDetalle.length > 0 && (
        <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-2.5 ${cardBg}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-500">
              Historial de Cursos Aprobados Reales ({cursosAprobadosRealesDetalle.length})
            </span>
            <button
              type="button"
              onClick={() => setMostrarHistorialReal(false)}
              className="text-slate-400 hover:text-slate-200 p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {cursosAprobadosRealesDetalle.map((c) => (
              <div key={c.id} className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 ${subBg}`}>
                <span className="truncate font-medium">{c.nombre}</span>
                <span className="font-mono text-[10px] text-slate-400 shrink-0">{c.id} · {c.creditos}CR</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
