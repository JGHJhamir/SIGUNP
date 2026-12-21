import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  BookOpen,
  Award,
  ArrowRight,
  ArrowLeft,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Sun,
  Moon,
  Lock,
  Unlock,
  AlertCircle,
  X
} from "lucide-react";
import { useTema } from "../contexto/ContextoTema";
import {
  obtenerPlanPorKey,
  obtenerElectivosPorKey,
  obtenerNombreCarreraActual,
  obtenerFondoCarrera,
  cargarMallaCompletaDesdeNube
} from "../datos/planesEstudio";
import { supabase } from "../lib/supabase";
import { obtenerIdentificadorEstudiante, obtenerCarreraActiva } from "../lib/sesion";

const NOMBRES_CICLO = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];

export default function ConfiguracionInicial() {
  const navigate = useNavigate();
  const { tema, alternarTema } = useTema();

  const carreraKey = obtenerCarreraActiva();
  
  const nombreCarrera = obtenerNombreCarreraActual();
  const [planActual, setPlanActual] = useState(() => obtenerPlanPorKey(carreraKey));
  const [electivosActuales, setElectivosActuales] = useState(() => obtenerElectivosPorKey(carreraKey));

  useEffect(() => {
    let activo = true;
    cargarMallaCompletaDesdeNube(carreraKey).then((res) => {
      if (!activo) return;
      if (Array.isArray(res.plan) && res.plan.length > 0) setPlanActual(res.plan);
      if (Array.isArray(res.electivos)) setElectivosActuales(res.electivos);
    });
    return () => {
      activo = false;
    };
  }, [carreraKey]);
  
  const cursosObligatorios = useMemo(() => {
    return planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        ciclo: NOMBRES_CICLO[sem.numeroCiclo - 1] || `Ciclo ${sem.numeroCiclo}`,
        creditos: c.creditos,
        tipo: "O",
        requisitos: c.requisitos || []
      }))
    );
  }, [planActual]);

  const cursosElectivosObj = useMemo(() => {
    return electivosActuales.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      ciclo: "ELECTIVOS",
      creditos: e.creditos,
      tipo: "E",
      requisitos: e.requisitos || []
    }));
  }, [electivosActuales]);

  const todosLosCursos = useMemo(() => [...cursosObligatorios, ...cursosElectivosObj], [cursosObligatorios, cursosElectivosObj]);

  const mapaCursos = useMemo(() => {
    const mapa = {};
    todosLosCursos.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [todosLosCursos]);

  const [aprobados, setAprobados] = useState(() => {
    const storageKeyAprobados = `cursosAprobados_${carreraKey}`;
    const guardados = localStorage.getItem(storageKeyAprobados) || localStorage.getItem("cursosAprobados");
    if (guardados) {
      try {
        return JSON.parse(guardados);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Sincronizar cursos aprobados desde Supabase al entrar a calibrar/recalibrar
  useEffect(() => {
    const cargarDesdeNube = async () => {
      const idEstudiante = obtenerIdentificadorEstudiante();
      if (!idEstudiante) return;
      try {
        const { data } = await supabase
          .from("estudiante_cursos_aprobados")
          .select("curso_id")
          .eq("codigo_universitario", idEstudiante)
          .eq("carrera", carreraKey);
        if (data && data.length > 0) {
          const ids = data.map((r) => r.curso_id);
          setAprobados(ids);
          localStorage.setItem(`cursosAprobados_${carreraKey}`, JSON.stringify(ids));
          localStorage.setItem("cursosAprobados", JSON.stringify(ids));
        }
      } catch (e) {
        console.warn("Error Supabase cargar aprobados en calibración", e);
      }
    };
    cargarDesdeNube();
  }, [carreraKey]);
  
  const [cicloActivo, setCicloActivo] = useState("I");
  const [mensajeError, setMensajeError] = useState(null);
  const [mensajeExito, setMensajeExito] = useState(null);
  
  const tutorialPrevioCompletado = localStorage.getItem("tutorialCompletado") === "true";

  // Pestañas dinámicas según los ciclos reales de la carrera (10 o 12 ciclos) + Electivos si existen
  const ciclos = useMemo(() => {
    const lista = planActual.map((sem) => NOMBRES_CICLO[sem.numeroCiclo - 1] || String(sem.numeroCiclo));
    if (lista.length === 0) return ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
    if (electivosActuales.length > 0) lista.push("ELECTIVOS");
    return lista;
  }, [planActual, electivosActuales.length]);

  const toggleCurso = (curso) => {
    setMensajeError(null);
    setMensajeExito(null);

    const estaAprobado = aprobados.includes(curso.id);

    if (estaAprobado) {
      // Verificar si es prerrequisito de alguna asignatura actualmente aprobada
      const esPrerrequisitoDeAprobado = todosLosCursos.some(
        (c) => (c.requisitos || []).includes(curso.id) && aprobados.includes(c.id)
      );

      if (esPrerrequisitoDeAprobado) {
        setMensajeError(`No puedes desmarcar "${curso.nombre}" (${curso.id}) porque es requisito de otras asignaturas que ya tienes marcadas como aprobadas.`);
        return;
      }

      setAprobados((prev) => prev.filter((id) => id !== curso.id));
      setMensajeExito(`Se desmarcó "${curso.nombre}".`);
    } else {
      // Verificar prerrequisitos faltantes
      const requisitosFaltantes = (curso.requisitos || []).filter((reqId) => !aprobados.includes(reqId));

      if (requisitosFaltantes.length > 0) {
        const nombresFaltantes = requisitosFaltantes.map((id) => {
          const cObj = mapaCursos[id];
          return cObj ? `${cObj.nombre} (${id})` : id;
        });
        setMensajeError(`🔒 "${curso.nombre}" está bloqueado. Primero debes aprobar su cadena de prerrequisitos: ${nombresFaltantes.join(", ")}.`);
        return;
      }

      setAprobados((prev) => [...prev, curso.id]);
      setMensajeExito(`¡"${curso.nombre}" marcado como Aprobado! 🎉`);
    }
  };

  const manejarConfirmar = async () => {
    localStorage.setItem("tutorialCompletado", "true");
    localStorage.setItem(`cursosAprobados_${carreraKey}`, JSON.stringify(aprobados));
    localStorage.setItem("cursosAprobados", JSON.stringify(aprobados));

    const idEstudiante = obtenerIdentificadorEstudiante();
    if (idEstudiante) {
      try {
        await supabase
          .from("estudiante_cursos_aprobados")
          .delete()
          .eq("codigo_universitario", idEstudiante)
          .eq("carrera", carreraKey);

        if (aprobados.length > 0) {
          const payload = aprobados.map((id) => ({
            codigo_universitario: idEstudiante,
            curso_id: id,
            carrera: carreraKey
          }));
          await supabase.from("estudiante_cursos_aprobados").insert(payload);
        }
      } catch (e) {
        console.warn("Error Supabase guardar aprobados", e);
      }
    }

    navigate("/estudiante/inicio");
  };

  // Cursos del ciclo activo o sección electivos
  const cursosDelCiclo = todosLosCursos.filter((c) => c.ciclo === cicloActivo);

  const todosAprobadosEnCiclo =
    cursosDelCiclo.length > 0 &&
    cursosDelCiclo.every((c) => aprobados.includes(c.id));

  const toggleTodoElCiclo = () => {
    setMensajeError(null);
    setMensajeExito(null);

    if (todosAprobadosEnCiclo) {
      const idsCiclo = cursosDelCiclo.map((c) => c.id);
      const bloqueadosPorRequisito = cursosDelCiclo.filter((curso) => {
        if (!aprobados.includes(curso.id)) return false;
        return todosLosCursos.some(
          (c) => !idsCiclo.includes(c.id) && (c.requisitos || []).includes(curso.id) && aprobados.includes(c.id)
        );
      });

      if (bloqueadosPorRequisito.length > 0) {
        setMensajeError(`No se puede desmarcar todo el ciclo porque algunas asignaturas son requisito de cursos aprobados en ciclos posteriores.`);
        return;
      }

      setAprobados((prev) => prev.filter((id) => !idsCiclo.includes(id)));
      setMensajeExito(`Se han desmarcado las asignaturas de este ciclo.`);
    } else {
      let aprobadosNuevos = [...aprobados];
      let aprobadosEnAccion = 0;

      let cambioOcurrio = true;
      while (cambioOcurrio) {
        cambioOcurrio = false;
        cursosDelCiclo.forEach((curso) => {
          if (!aprobadosNuevos.includes(curso.id)) {
            const sePuedeAprobar = (curso.requisitos || []).every((reqId) => aprobadosNuevos.includes(reqId));
            if (sePuedeAprobar) {
              aprobadosNuevos.push(curso.id);
              aprobadosEnAccion++;
              cambioOcurrio = true;
            }
          }
        });
      }

      const omitidos = cursosDelCiclo.filter((c) => !aprobadosNuevos.includes(c.id)).length;
      setAprobados(aprobadosNuevos);

      if (aprobadosEnAccion > 0) {
        if (omitidos === 0) {
          setMensajeExito(`¡Todas las asignaturas disponibles del ciclo fueron marcadas como Aprobadas! 🎉`);
        } else {
          setMensajeExito(`Se aprobaron ${aprobadosEnAccion} asignaturas disponibles (${omitidos} continúan bloqueadas por faltar prerrequisitos anteriores).`);
        }
      } else {
        setMensajeError(`No se pudieron aprobar cursos de este ciclo porque están bloqueados por prerrequisitos de ciclos anteriores.`);
      }
    }
  };

  // Métricas de progreso
  const totalCreditosPlan = useMemo(() => {
    return todosLosCursos.reduce((acc, c) => acc + c.creditos, 0) || 205;
  }, [todosLosCursos]);

  const creditosAprobados = todosLosCursos
    .filter((c) => aprobados.includes(c.id))
    .reduce((acc, c) => acc + c.creditos, 0);

  const obligatoriosAprobadosCount = cursosObligatorios.filter((c) => aprobados.includes(c.id)).length;
  const porcentajeObligatorios = Math.round((obligatoriosAprobadosCount / (cursosObligatorios.length || 1)) * 100);
  const porcentajeAvance = Math.min(100, Math.round((creditosAprobados / totalCreditosPlan) * 100));

  const irSiguientePestana = () => {
    setMensajeError(null);
    setMensajeExito(null);
    const idx = ciclos.indexOf(cicloActivo);
    if (idx < ciclos.length - 1) {
      setCicloActivo(ciclos[idx + 1]);
    }
  };

  const irAnteriorPestana = () => {
    setMensajeError(null);
    setMensajeExito(null);
    const idx = ciclos.indexOf(cicloActivo);
    if (idx > 0) {
      setCicloActivo(ciclos[idx - 1]);
    }
  };

  const fondoCarreraUrl = obtenerFondoCarrera(carreraKey);

  return (
    <div className={`min-h-[100dvh] relative overflow-hidden ${
      tema === 'dark' ? 'bg-[#080c15] text-slate-100' : 'bg-[#eaf0f8] text-slate-900'
    } flex flex-col justify-center safe-screen font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200`}>

      {/* Fondo Ambiental de la Carrera */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none">
        <img
          src={fondoCarreraUrl}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center scale-105 blur-[3px]"
        />
        <div className={`absolute inset-0 ${
          tema === 'dark'
            ? 'bg-gradient-to-br from-[#060a14]/60 via-[#0a101d]/48 to-[#050811]/74'
            : 'bg-gradient-to-br from-[#f8fafc]/56 via-[#eef4fb]/42 to-[#e2e8f0]/66'
        }`} />
      </div>

      <div className="w-full max-w-4xl mx-auto rounded-3xl liquid-glass p-4 sm:p-6 relative z-10 transition-colors duration-200">
        
        {/* Barra Superior con Controles en las Esquinas */}
        <div className={`flex flex-wrap justify-between items-center mb-4 border-b ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} pb-3 gap-2`}>
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg ${tema === 'dark' ? 'bg-[#0b0e14] border-white/10' : 'bg-slate-50 border-slate-200'} p-0.5 border flex items-center justify-center shrink-0 overflow-hidden`}>
              <img src="/sigunp-logo.png" alt="SIGUNP" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2">
                <span className={`text-xs sm:text-sm font-extrabold ${tema === 'dark' ? 'text-white' : 'text-slate-900'} tracking-tight truncate`}>
                  Calibración · Ciclo {cicloActivo}
                </span>
              </div>
              <span className={`text-[10px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} block truncate`}>
                {nombreCarrera}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {tutorialPrevioCompletado && (
              <button
                type="button"
                onClick={() => navigate("/estudiante/inicio")}
                className={`h-9 px-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                  tema === 'dark'
                    ? "bg-[#161c29] border-white/10 text-slate-200 hover:bg-slate-800"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Volver</span>
              </button>
            )}

            <button
              type="button"
              onClick={alternarTema}
              aria-label="Cambiar tema"
              className={`w-9 h-9 sm:w-auto sm:px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center sm:space-x-1.5 ${
                tema === 'dark'
                  ? "bg-[#161c29] border-white/10 text-amber-400 hover:bg-slate-800"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tema === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span className="hidden sm:inline">{tema === 'dark' ? "Claro" : "Oscuro"}</span>
            </button>

            <button
              type="button"
              onClick={manejarConfirmar}
              className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center space-x-1.5"
              title="Guardar avance actual y finalizar la calibración"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Guardar</span>
            </button>
          </div>
        </div>

        {/* Encabezado Principal Compacto */}
        <div className="mb-4">
          <h1 className={`text-lg sm:text-xl font-extrabold ${tema === 'dark' ? 'text-white' : 'text-slate-900'} tracking-tight`}>
            Marca tus asignaturas aprobadas
          </h1>
          <p className={`text-xs md:text-sm ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} mt-1.5 max-w-xl mx-auto leading-relaxed`}>
            Marca las asignaturas aprobadas. Las asignaturas con prerrequisitos pendientes se mantendrán bloqueadas 🔒.
          </p>
        </div>

        {/* Dynamic Progress Metric Bar Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
          
          {/* Cursos Obligatorios */}
          <div className={`ring-2 ring-blue-500/50 ${tema === 'dark' ? 'bg-slate-950/80 border-slate-800/90' : 'bg-blue-50/60 border-blue-200'} rounded-2xl p-4 border flex items-center space-x-3.5 shadow-lg transition-all`}>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-baseline">
                <div className={`text-xl font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>{obligatoriosAprobadosCount} <span className="text-xs font-bold text-slate-400">/ {cursosObligatorios.length}</span></div>
                <span className="text-[10px] font-black text-blue-500 dark:text-blue-400">{porcentajeObligatorios}%</span>
              </div>
              <div className={`text-[10px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} uppercase tracking-wider`}>Asignaturas Aprobadas</div>
            </div>
          </div>

          {/* Créditos Acumulados */}
          <div className={`${tema === 'dark' ? 'bg-slate-950/80 border-slate-800/90' : 'bg-emerald-50/60 border-emerald-200'} rounded-2xl p-4 border flex items-center space-x-3.5 shadow-lg`}>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 dark:text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
              <Award className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xl font-black text-emerald-500 dark:text-emerald-400">{creditosAprobados} <span className="text-xs font-bold text-slate-400">/ {totalCreditosPlan}</span></div>
              <div className={`text-[10px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} uppercase tracking-wider`}>Créditos (CR)</div>
            </div>
          </div>

          {/* Avance Total */}
          <div className={`${tema === 'dark' ? 'bg-slate-950/80 border-slate-800/90' : 'bg-slate-50 border-slate-200'} rounded-2xl p-4 border flex flex-col justify-center space-y-2 shadow-lg`}>
            <div className={`flex justify-between items-center text-[10px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider`}>
              <span>Avance Global</span>
              <span className="text-blue-500 dark:text-blue-400 font-extrabold">{porcentajeAvance}%</span>
            </div>
            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800/80' : 'bg-slate-200'} h-2 rounded-full overflow-hidden`}>
              <div
                className="bg-gradient-to-r from-blue-600 via-sky-400 to-emerald-400 h-full rounded-full transition-all duration-300"
                style={{ width: `${porcentajeAvance}%` }}
              ></div>
            </div>
          </div>

        </div>

        {/* ── BARRA DE 11 PESTAÑAS (Ciclo I al X + Electivos) ── */}
        <div className={`flex space-x-1.5 mb-6 border-b ${tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'} pb-0 overflow-x-auto no-scrollbar`}>
          {ciclos.map((ciclo) => {
            const estaActivo = cicloActivo === ciclo;

            const aprobadosEnCiclo = todosLosCursos.filter(
              (c) => c.ciclo === ciclo && aprobados.includes(c.id)
            ).length;
            const totalEnCiclo = todosLosCursos.filter((c) => c.ciclo === ciclo).length;

            return (
              <button
                key={ciclo}
                type="button"
                onClick={() => {
                  setMensajeError(null);
                  setMensajeExito(null);
                  setCicloActivo(ciclo);
                }}
                className={`px-4 py-3 text-xs font-extrabold rounded-t-2xl shrink-0 transition-all border-b-2 cursor-pointer ${
                  estaActivo
                    ? ciclo === "ELECTIVOS"
                      ? "text-purple-400 border-purple-500 bg-purple-500/10 shadow-inner"
                      : "text-blue-500 dark:text-blue-400 border-blue-500 bg-blue-500/10 shadow-inner"
                    : tema === 'dark'
                    ? "text-slate-400 border-transparent hover:text-slate-200 hover:bg-slate-800/40"
                    : "text-slate-500 border-transparent hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                {ciclo === "ELECTIVOS" ? "⚡ ELECTIVOS" : `Ciclo ${ciclo}`}
                {aprobadosEnCiclo > 0 && (
                  <span className="ml-2 text-[9px] bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 rounded-full font-black">
                    {aprobadosEnCiclo}/{totalEnCiclo}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Mensajes de Alerta y Requisitos Faltantes */}
        {mensajeError && (
          <div className="p-3.5 mb-5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center justify-between space-x-2 animate-fadeIn">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{mensajeError}</span>
            </div>
            <button onClick={() => setMensajeError(null)} className="text-rose-400 hover:text-white p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {mensajeExito && (
          <div className="p-3.5 mb-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center justify-between space-x-2 animate-fadeIn">
            <div className="flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{mensajeExito}</span>
            </div>
            <button onClick={() => setMensajeExito(null)} className="text-emerald-400 hover:text-white p-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ── CONTENIDO VISTA DE CICLO ── */}
        <div className="space-y-6 animate-fadeIn">
          {/* Acciones del ciclo actual */}
          <div className="flex justify-between items-center px-1">
            <span className={`text-xs font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} uppercase tracking-wider flex items-center space-x-2`}>
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-500" />
              <span>
                {cicloActivo === "ELECTIVOS"
                  ? `Cursos Electivos Disponibles (${cursosDelCiclo.length} cursos)`
                  : `Asignaturas del Ciclo ${cicloActivo} (${cursosDelCiclo.length} cursos)`}
              </span>
            </span>

            <button
              type="button"
              onClick={toggleTodoElCiclo}
              className="text-xs font-extrabold text-blue-500 dark:text-blue-400 hover:opacity-80 transition-all flex items-center space-x-2 px-3.5 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 cursor-pointer shadow-sm"
            >
              {todosAprobadosEnCiclo ? <CheckSquare className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> : <Square className="w-4 h-4 text-blue-500" />}
              <span>{todosAprobadosEnCiclo ? "Desmarcar este ciclo" : "Marcar todo el ciclo"}</span>
            </button>
          </div>

          {/* Listado de cursos obligatorios del ciclo activo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-80 overflow-y-auto pr-1">
            {cursosDelCiclo.map((curso) => {
              const estaAprobado = aprobados.includes(curso.id);
              const requisitosFaltantes = (curso.requisitos || []).filter((reqId) => !aprobados.includes(reqId));
              const estaDisponible = !estaAprobado && requisitosFaltantes.length === 0;
              const estaBloqueado = !estaAprobado && requisitosFaltantes.length > 0;

              return (
                <button
                  key={curso.id}
                  type="button"
                  onClick={() => toggleCurso(curso)}
                  className={`p-3.5 sm:p-4 rounded-2xl border text-left flex items-start space-x-3.5 transition-all duration-200 cursor-pointer group ${
                    estaAprobado
                      ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-900 dark:text-white shadow-lg shadow-emerald-500/5"
                      : estaDisponible
                      ? tema === 'dark'
                        ? "bg-blue-950/20 border-blue-500/30 hover:border-blue-500/50 hover:bg-blue-900/30 text-slate-100"
                        : "bg-blue-50/60 border-blue-200 hover:border-blue-300 hover:bg-blue-100/60 text-slate-900"
                      : tema === 'dark'
                      ? "bg-slate-950/40 border-slate-800/80 text-slate-400 opacity-60 hover:opacity-80"
                      : "bg-slate-100/70 border-slate-200 text-slate-500 opacity-70 hover:opacity-90"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-all ${
                      estaAprobado
                        ? "bg-emerald-500 border-emerald-400 text-slate-950"
                        : estaDisponible
                        ? "bg-blue-500/20 border-blue-400/50 text-blue-400"
                        : "bg-slate-800 border-slate-700 text-slate-500"
                    }`}
                  >
                    {estaAprobado && <CheckCircle2 className="w-4 h-4 font-bold" />}
                    {estaDisponible && <Unlock className="w-3.5 h-3.5" />}
                    {estaBloqueado && <Lock className="w-3.5 h-3.5" />}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-xs font-extrabold leading-tight ${
                        estaAprobado
                          ? "text-emerald-600 dark:text-emerald-300"
                          : estaDisponible
                          ? tema === 'dark' ? "text-white" : "text-slate-900"
                          : tema === 'dark' ? "text-slate-400" : "text-slate-600"
                      }`}>
                        {curso.nombre}
                      </span>
                      {estaBloqueado && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0">
                          🔒 Bloqueado
                        </span>
                      )}
                      {estaDisponible && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 shrink-0">
                          🔓 Disponible
                        </span>
                      )}
                      {estaAprobado && (
                        <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0">
                          ✓ Aprobado
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 mt-1.5 flex flex-wrap items-center gap-1.5 font-mono">
                      <span className={`px-2 py-0.5 rounded ${
                        tema === 'dark' ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300'
                      } border font-bold`}>{curso.id}</span>
                      <span>·</span>
                      <span className={`font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>{curso.creditos} CR</span>
                      {estaBloqueado && (
                        <span className="text-[10px] text-rose-400 font-sans italic ml-1 truncate">
                          (Requiere: {requisitosFaltantes.join(", ")})
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Navegación entre Pestañas */}
        <div className={`flex flex-col sm:flex-row items-center justify-between border-t ${tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'} pt-6 gap-4 mt-6`}>
          <div className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} text-center sm:text-left font-medium`}>
            <span className={`${tema === 'dark' ? 'text-white' : 'text-slate-900'} font-black`}>{aprobados.length}</span> / {todosLosCursos.length} asignaturas marcadas (
            <span className="text-emerald-500 dark:text-emerald-400 font-bold">{creditosAprobados} / {totalCreditosPlan} CR</span>)
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 w-full sm:w-auto">
            {tutorialPrevioCompletado && (
              <button
                type="button"
                onClick={() => navigate("/estudiante/inicio")}
                className={`w-full sm:w-auto px-4 py-3 ${
                  tema === 'dark' ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-200 border-slate-700' : 'bg-slate-200 hover:bg-slate-300 text-slate-800 border-slate-300'
                } font-extrabold rounded-2xl text-xs border transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-sm`}
              >
                <ArrowLeft className="w-4 h-4 text-blue-500" />
                <span>Volver al Panel</span>
              </button>
            )}

            {cicloActivo !== "I" && (
              <button
                type="button"
                onClick={irAnteriorPestana}
                className="w-full sm:w-auto px-4 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-extrabold rounded-2xl text-xs border border-slate-700 transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Anterior</span>
              </button>
            )}

            {cicloActivo !== "X" && (
              <button
                type="button"
                onClick={irSiguientePestana}
                className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white font-black rounded-2xl text-xs transition-all shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2 cursor-pointer"
              >
                <span>{`Siguiente: Ciclo ${ciclos[ciclos.indexOf(cicloActivo) + 1]}`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={manejarConfirmar}
              className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.98] text-white font-black rounded-2xl text-xs transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center space-x-2 cursor-pointer"
              title="Guardar avance actual y finalizar la calibración"
            >
              <span>Finalizar y Guardar</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
