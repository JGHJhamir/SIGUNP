import React, { useState, useEffect, useMemo } from "react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import { obtenerIdentificadorEstudiante } from "../../lib/sesion";
import {
  Search,
  CheckCircle2,
  Lock,
  Unlock,
  AlertCircle,
  Check,
  X,
  Layers,
  CheckCheck,
  RotateCcw,
  Zap,
  Filter,
  GitBranch,
  BarChart3,
  Copy,
  TrendingUp
} from "lucide-react";
import {
  obtenerPlanPorKey,
  cargarPlanEstudiosDesdeNube,
  obtenerElectivosActuales,
  obtenerNombreCarreraActual,
  CARRERAS_DISPONIBLES
} from "../../datos/planesEstudio";

export default function MallaCurricular() {
  const { tema } = useTema();
  const [aprobados, setAprobados] = useState([]);
  const [mensajeError, setMensajeError] = useState(null);
  const [mensajeExito, setMensajeExito] = useState(null);
  
  // Carrera Activa (Ingeniería Informática / Ciencias Contables)
  const [carreraKey] = useState(() => {
    const esc = (localStorage.getItem("escuelaEstudiante") || "").toLowerCase();
    const car = (localStorage.getItem("carreraActiva") || "").toLowerCase();
    if (esc.includes("contab") || esc.includes("financier") || car.includes("contab") || car.includes("financier")) {
      return "contabilidad";
    }
    return "informatica";
  });

  const [planEstudios, setPlanEstudios] = useState(() => obtenerPlanPorKey(carreraKey));

  useEffect(() => {
    cargarPlanEstudiosDesdeNube(carreraKey).then((planCloud) => {
      if (Array.isArray(planCloud) && planCloud.length > 0) {
        setPlanEstudios(planCloud);
      }
    });
  }, [carreraKey]);

  const nombreCarrera = useMemo(() => {
    const cObj = CARRERAS_DISPONIBLES.find((c) => c.key === carreraKey);
    return cObj ? cObj.nombre.toUpperCase() + " · UNP" : obtenerNombreCarreraActual();
  }, [carreraKey]);

  // Pestaña de ciclo activa: 1 al 10 o "todos"
  const [cicloActivo, setCicloActivo] = useState(1);
  const [filtroEstado, setFiltroEstado] = useState("todos"); // "todos" | "disponible" | "aprobado" | "bloqueado"
  const [mostrarGrafico, setMostrarGrafico] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [cursoDetalleModal, setCursoDetalleModal] = useState(null);

  // Todos los cursos plano
  const todosLosCursos = useMemo(() => {
    return planEstudios.flatMap((sem) =>
      sem.cursos.map((c) => ({
        ...c,
        cicloNombre: sem.ciclo,
        numeroCiclo: sem.numeroCiclo
      }))
    );
  }, [planEstudios]);

  // Mapeo ID -> Curso
  const mapaCursos = useMemo(() => {
    const mapa = {};
    todosLosCursos.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [todosLosCursos]);

  // Requisitos previos del curso en modal
  const requisitosPreviosModal = useMemo(() => {
    if (!cursoDetalleModal || !cursoDetalleModal.requisitos) return [];
    return cursoDetalleModal.requisitos.map((id) => mapaCursos[id]).filter(Boolean);
  }, [cursoDetalleModal, mapaCursos]);

  // Cursos que abre (post-requisitos) del curso en modal
  const cursosQueAbreModal = useMemo(() => {
    if (!cursoDetalleModal) return [];
    return todosLosCursos.filter((c) => c.requisitos.includes(cursoDetalleModal.id));
  }, [cursoDetalleModal, todosLosCursos]);

  // Cargar cursos aprobados al iniciar o cambiar de carrera
  useEffect(() => {
    const cargarCursos = async () => {
      const storageKey = `cursosAprobados_${carreraKey}`;
      const idEstudiante = obtenerIdentificadorEstudiante();
      if (idEstudiante) {
        try {
          const { data } = await supabase
            .from("estudiante_cursos_aprobados")
            .select("curso_id")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey);
          if (data && data.length > 0) {
            const ids = data.map((r) => r.curso_id);
            setAprobados(ids);
            localStorage.setItem(storageKey, JSON.stringify(ids));
            localStorage.setItem("cursosAprobados", JSON.stringify(ids));
            return;
          }
        } catch (e) {
          console.warn("Error Supabase fallback local", e);
        }
      }
      const cursosGuardados = localStorage.getItem(storageKey);
      if (cursosGuardados) {
        try {
          setAprobados(JSON.parse(cursosGuardados));
        } catch (e) {
          console.error("Error al cargar cursos aprobados", e);
          setAprobados([]);
        }
      } else {
        // Usuario nuevo: 0 cursos aprobados por defecto (sin datos ficticios/demo)
        setAprobados([]);
        localStorage.setItem(storageKey, JSON.stringify([]));
      }
    };
    cargarCursos();
  }, [carreraKey]);

  // Guardar en localStorage y Supabase
  const guardarAprobados = async (nuevaLista) => {
    setAprobados(nuevaLista);
    const storageKey = `cursosAprobados_${carreraKey}`;
    localStorage.setItem(storageKey, JSON.stringify(nuevaLista));
    localStorage.setItem("cursosAprobados", JSON.stringify(nuevaLista));

    const idEstudiante = obtenerIdentificadorEstudiante();
    if (idEstudiante) {
      try {
        await supabase
          .from("estudiante_cursos_aprobados")
          .delete()
          .eq("codigo_universitario", idEstudiante)
          .eq("carrera", carreraKey);

        if (nuevaLista.length > 0) {
          const payload = nuevaLista.map((id) => ({
            codigo_universitario: idEstudiante,
            curso_id: id,
            carrera: carreraKey
          }));
          await supabase.from("estudiante_cursos_aprobados").insert(payload);
        }
      } catch (e) {
        console.warn("Error sincronizando Supabase", e);
      }
    }
  };

  const obtenerEstadoCurso = (curso) => {
    if (aprobados.includes(curso.id)) {
      return "aprobado";
    }
    const requisitosCumplidos = curso.requisitos.every((reqId) => aprobados.includes(reqId));
    return requisitosCumplidos ? "disponible" : "bloqueado";
  };

  const manejarClickCurso = (curso) => {
    setMensajeError(null);
    setMensajeExito(null);
    const estadoActual = obtenerEstadoCurso(curso);

    if (estadoActual === "aprobado") {
      // Verificar si es prerrequisito de otro curso aprobado
      const esPrerrequisitoDeAprobado = todosLosCursos.some(
        (c) => c.requisitos.includes(curso.id) && aprobados.includes(c.id)
      );

      if (esPrerrequisitoDeAprobado) {
        setMensajeError(`No puedes desaprobar ${curso.nombre} (${curso.id}) porque es requisito de otros cursos que ya aprobaste.`);
        return;
      }

      guardarAprobados(aprobados.filter((id) => id !== curso.id));
      setMensajeExito(`Curso ${curso.nombre} desmarcado.`);
    } else if (estadoActual === "disponible") {
      guardarAprobados([...aprobados, curso.id]);
      setMensajeExito(`¡${curso.nombre} marcado como Aprobado! 🎉`);
    } else {
      const requisitosFaltantes = curso.requisitos.filter((reqId) => !aprobados.includes(reqId));
      const nombresRequisitos = requisitosFaltantes.map(
        (id) => `${mapaCursos[id]?.nombre || id} (${id})`
      );

      setMensajeError(`Para habilitar ${curso.nombre} primero debes aprobar: ${nombresRequisitos.join(", ")}.`);
    }
  };

  // Marcar Ciclo Completo (Solo asignaturas desbloqueadas/disponibles)
  const marcarCicloCompleto = (numeroCiclo) => {
    setMensajeError(null);
    setMensajeExito(null);

    const sem = planEstudios.find((s) => s.numeroCiclo === numeroCiclo);
    if (!sem) return;

    const cursosCiclo = sem.cursos;
    let aprobadosNuevos = [...aprobados];
    let aprobadosEnEstaAccion = 0;
    let bloqueadosOmitidos = 0;

    // Iterar para aprobar en cadena los disponibles del ciclo
    let cambioOcurrio = true;
    while (cambioOcurrio) {
      cambioOcurrio = false;
      cursosCiclo.forEach((curso) => {
        if (!aprobadosNuevos.includes(curso.id)) {
          const sePuedeAprobar = curso.requisitos.every((reqId) => aprobadosNuevos.includes(reqId));
          if (sePuedeAprobar) {
            aprobadosNuevos.push(curso.id);
            aprobadosEnEstaAccion++;
            cambioOcurrio = true;
          }
        }
      });
    }

    // Contar cuántos quedaron sin aprobar por estar bloqueados
    bloqueadosOmitidos = cursosCiclo.filter((c) => !aprobadosNuevos.includes(c.id)).length;

    if (aprobadosEnEstaAccion > 0) {
      guardarAprobados(aprobadosNuevos);
      if (bloqueadosOmitidos === 0) {
        setMensajeExito(`¡Ciclo ${sem.ciclo} marcado como 100% Completo y guardado! 🎉`);
      } else {
        setMensajeExito(`Se aprobaron ${aprobadosEnEstaAccion} cursos disponibles del ${sem.ciclo}. (${bloqueadosOmitidos} cursos continúan bloqueados por prerrequisitos previos).`);
      }
    } else {
      if (bloqueadosOmitidos === 0) {
        setMensajeExito(`Todos los cursos del ${sem.ciclo} ya se encontraban aprobados.`);
      } else {
        setMensajeError(`No se pudo aprobar cursos del ${sem.ciclo} porque se encuentran bloqueados por prerrequisitos de ciclos anteriores.`);
      }
    }
  };

  // Desmarcar todo el ciclo activo (si ningún futuro curso los requiere)
  const desmarcarCicloCompleto = (numeroCiclo) => {
    setMensajeError(null);
    setMensajeExito(null);

    const sem = planEstudios.find((s) => s.numeroCiclo === numeroCiclo);
    if (!sem) return;

    const idsCiclo = sem.cursos.map((c) => c.id);
    
    // Verificar si algún curso aprobado fuera de este ciclo depende de los del ciclo
    const bloqueadosPorPrerrequisito = sem.cursos.filter((curso) => {
      if (!aprobados.includes(curso.id)) return false;
      return todosLosCursos.some(
        (c) => !idsCiclo.includes(c.id) && c.requisitos.includes(curso.id) && aprobados.includes(c.id)
      );
    });

    if (bloqueadosPorPrerrequisito.length > 0) {
      setMensajeError(`No se puede desmarcar todo el ${sem.ciclo} porque algunas asignaturas son requisito de cursos aprobados en ciclos superiores.`);
      return;
    }

    const nuevaLista = aprobados.filter((id) => !idsCiclo.includes(id));
    guardarAprobados(nuevaLista);
    setMensajeExito(`Se han desmarcado los cursos del ${sem.ciclo}.`);
  };

  const electivosActuales = useMemo(() => {
    return obtenerElectivosActuales();
  }, []);

  // Cursos obligatorios + electivos combinados
  const todosLosCursosConElectivos = useMemo(() => {
    const electivosFormatted = electivosActuales.map((e) => ({
      ...e,
      cicloNombre: "⚡ Cursos Electivos",
      numeroCiclo: 99
    }));
    return [...todosLosCursos, ...electivosFormatted];
  }, [todosLosCursos, electivosActuales]);

  // Totales globales
  const totalCreditosPlan = planEstudios.reduce((acc, sem) => acc + sem.cursos.reduce((sAcc, c) => sAcc + c.creditos, 0), 0);
  const totalObligatoriosPlan = todosLosCursosConElectivos.length;

  const totalCreditosAprobados = todosLosCursosConElectivos.reduce((acc, c) => acc + (aprobados.includes(c.id) ? c.creditos : 0), 0);
  const totalCursosAprobados = aprobados.length;

  const porcentajeObligatorios = Math.round((totalCursosAprobados / totalObligatoriosPlan) * 100);
  const porcentajeProgreso = Math.min(100, Math.round((totalCreditosAprobados / (totalCreditosPlan || 205)) * 100));

  // Datos por ciclo para el gráfico de barras interactivo (Aprobados vs Disponibles vs Bloqueados)
  const estadisticasPorCiclo = useMemo(() => {
    return planEstudios.map((sem) => {
      let aprob = 0;
      let disp = 0;
      let bloq = 0;
      sem.cursos.forEach((c) => {
        if (aprobados.includes(c.id)) {
          aprob++;
        } else if (c.requisitos.every((reqId) => aprobados.includes(reqId))) {
          disp++;
        } else {
          bloq++;
        }
      });
      return {
        numeroCiclo: sem.numeroCiclo,
        etiqueta: sem.ciclo.replace("Ciclo ", "C"),
        total: sem.cursos.length,
        aprobados: aprob,
        disponibles: disp,
        bloqueados: bloq,
        faltantes: sem.cursos.length - aprob
      };
    });
  }, [planEstudios, aprobados]);

  const maxCursosCiclo = useMemo(
    () => Math.max(1, ...estadisticasPorCiclo.map((e) => e.total)),
    [estadisticasPorCiclo]
  );

  // Cursos clave (Ruta Crítica): disponibles que desbloquean más cursos posteriores
  const cursosRutaCritica = useMemo(() => {
    return todosLosCursos
      .filter((c) => !aprobados.includes(c.id) && c.requisitos.every((reqId) => aprobados.includes(reqId)))
      .map((c) => ({
        ...c,
        desbloquea: todosLosCursos.filter((otro) => otro.requisitos.includes(c.id)).length
      }))
      .filter((c) => c.desbloquea > 0)
      .sort((a, b) => b.desbloquea - a.desbloquea || a.numeroCiclo - b.numeroCiclo)
      .slice(0, 4);
  }, [todosLosCursos, aprobados]);

  // Exportar / copiar resumen de avance curricular
  const copiarResumenAvance = () => {
    const disponiblesAhora = todosLosCursos.filter(
      (c) => !aprobados.includes(c.id) && c.requisitos.every((reqId) => aprobados.includes(reqId))
    );
    const creditosFaltantes = Math.max(0, totalCreditosPlan - totalCreditosAprobados);
    const texto = [
      `RESUMEN DE AVANCE CURRICULAR — SIGUNP`,
      `Carrera: ${nombreCarrera}`,
      `Avance: ${porcentajeProgreso}% (${totalCreditosAprobados}/${totalCreditosPlan} CR)`,
      `Cursos aprobados: ${totalCursosAprobados}/${totalObligatoriosPlan} | Créditos faltantes: ${creditosFaltantes} CR`,
      ``,
      `Cursos disponibles para llevar ahora (${disponiblesAhora.length}):`,
      ...disponiblesAhora.slice(0, 10).map((c) => `- [${c.id}] ${c.nombre} (${c.creditos} CR · ${c.cicloNombre})`)
    ].join("\n");

    navigator.clipboard?.writeText(texto).then(() => {
      setMensajeError(null);
      setMensajeExito("Resumen de avance copiado al portapapeles.");
    });
  };

  // Filtrado de cursos según el ciclo activo y la búsqueda
  const ciclosAMostrar = useMemo(() => {
    const objetoElectivos = {
      ciclo: "⚡ Cursos Electivos Especializados",
      numeroCiclo: 99,
      cursos: electivosActuales
    };

    if (cicloActivo === "todos") {
      return [...planEstudios, objetoElectivos];
    }
    if (cicloActivo === "electivos") {
      return [objetoElectivos];
    }
    return planEstudios.filter((s) => s.numeroCiclo === cicloActivo);
  }, [cicloActivo, planEstudios, electivosActuales]);

  return (
    <div className="space-y-4 sm:space-y-5">

      {/* Banner Principal de Métricas Resumen (Compacto) */}
      <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 transition-colors ${
        tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 block">
              {nombreCarrera}
            </span>
            <h1 className={`text-base sm:text-xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Malla Curricular por Ciclos
            </h1>
          </div>

          {/* Buscador Rápido + Acciones */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  if (e.target.value.trim()) setCicloActivo("todos");
                }}
                placeholder="Buscar curso o código..."
                className={`w-full pl-8 pr-7 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/10 text-white placeholder-slate-500 focus:border-blue-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-blue-500'
                }`}
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={() => setBusqueda("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMostrarGrafico((prev) => !prev)}
              title="Mostrar/ocultar gráfico de cursos faltantes"
              className={`h-8 px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                mostrarGrafico
                  ? tema === 'dark' ? 'bg-blue-600/15 border-blue-500/30 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-700'
                  : tema === 'dark' ? 'bg-[#161c29] border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Gráfico</span>
            </button>

            <button
              type="button"
              onClick={copiarResumenAvance}
              title="Copiar resumen de avance"
              className={`h-8 px-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                tema === 'dark'
                  ? 'bg-[#161c29] border-white/10 text-slate-300 hover:text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Resumen</span>
            </button>
          </div>
        </div>

        {/* Tarjetas de Avance - Fila Única Compacta (Celular y Escritorio) */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          
          {/* Cursos Aprobados */}
          <div className={`p-2.5 sm:p-3 rounded-xl border ${
            tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800/80' : 'bg-slate-50/80 border-slate-200'
          } flex flex-col justify-between liquid-btn`}>
            <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-bold text-blue-500 uppercase tracking-wider truncate">
              <span>Cursos</span>
              <span className="bg-blue-500/10 text-blue-500 px-1 py-0.2 rounded font-bold border border-blue-500/20 text-[8px] sm:text-[9px]">{porcentajeObligatorios}%</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <div className={`text-sm sm:text-xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {totalCursosAprobados} <span className={`text-[9px] sm:text-[11px] font-medium ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>/{totalObligatoriosPlan}</span>
              </div>
            </div>
            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800/80' : 'bg-slate-200'} h-1 sm:h-1.5 rounded-full overflow-hidden mt-1`}>
              <div className="bg-blue-500 h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${porcentajeObligatorios}%` }}></div>
            </div>
          </div>

          {/* Créditos Acumulados */}
          <div className={`p-2.5 sm:p-3 rounded-xl border ${
            tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800/80' : 'bg-slate-50/80 border-slate-200'
          } flex flex-col justify-between liquid-btn`}>
            <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-bold text-emerald-500 uppercase tracking-wider truncate">
              <span>Créditos</span>
              <span className="bg-emerald-500/10 text-emerald-500 px-1 py-0.2 rounded font-bold border border-emerald-500/20 text-[8px] sm:text-[9px]">{porcentajeProgreso}%</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <div className={`text-sm sm:text-xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {totalCreditosAprobados} <span className={`text-[9px] sm:text-[11px] font-medium ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>/{totalCreditosPlan}</span>
              </div>
            </div>
            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800/80' : 'bg-slate-200'} h-1 sm:h-1.5 rounded-full overflow-hidden mt-1`}>
              <div className="bg-emerald-500 h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${porcentajeProgreso}%` }}></div>
            </div>
          </div>

          {/* Avance Global */}
          <div className={`p-2.5 sm:p-3 rounded-xl border ${
            tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800/80' : 'bg-slate-50/80 border-slate-200'
          } flex flex-col justify-between liquid-btn`}>
            <div className="flex justify-between items-center text-[9px] sm:text-[10px] font-bold text-purple-500 uppercase tracking-wider truncate">
              <span>Avance</span>
              <span className="text-purple-500 font-bold text-[8px] sm:text-[9px]">{porcentajeProgreso}%</span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <div className={`text-sm sm:text-xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {porcentajeProgreso}%
              </div>
            </div>
            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800/80' : 'bg-slate-200'} h-1 sm:h-1.5 rounded-full overflow-hidden mt-1`}>
              <div className="bg-purple-500 h-full rounded-full transition-all duration-500 ease-out" style={{ width: `${porcentajeProgreso}%` }}></div>
            </div>
          </div>

        </div>

        {/* Gráfico Interactivo de Barras por Ciclo (Aprobados vs Disponibles vs Bloqueados) */}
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

        {/* Ruta Crítica: Cursos Disponibles que más asignaturas desbloquean */}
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
                    setCursoDetalleModal(curso);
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
      </div>

      {/* Alertas Toasts */}
      {mensajeError && (
        <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-start space-x-2.5 text-rose-500 text-xs font-semibold animate-fadeIn shadow-2xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
          <span className="leading-relaxed">{mensajeError}</span>
        </div>
      )}

      {mensajeExito && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start space-x-2.5 text-emerald-500 text-xs font-semibold animate-fadeIn shadow-2xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
          <span className="leading-relaxed">{mensajeExito}</span>
        </div>
      )}

      {/* Pestañas de Selección de Ciclos (Ciclo I a X + Todos) */}
      <div className="rounded-2xl liquid-glass-card p-3 sm:p-3.5 space-y-3">
        
        <div className="flex items-center justify-between pb-1.5 border-b border-slate-200 dark:border-slate-800/80">
          <span className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${
            tema === 'dark' ? 'text-slate-400' : 'text-slate-600'
          } flex items-center space-x-1.5`}>
            <Layers className="w-3.5 h-3.5 text-blue-500" />
            <span>Ciclo Académico:</span>
          </span>
          <span className={`text-[10px] sm:text-[11px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
            {cicloActivo === "todos" ? "Todos los ciclos" : `Ciclo ${cicloActivo}`}
          </span>
        </div>

        {/* Scroll Horizontal de Pestañas de Ciclo */}
        <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {planEstudios.map((sem) => {
            const esActivo = cicloActivo === sem.numeroCiclo;
            const aprobadosEnCiclo = sem.cursos.filter((c) => aprobados.includes(c.id)).length;
            const esCompleto = aprobadosEnCiclo === sem.cursos.length;

            return (
              <button
                key={sem.numeroCiclo}
                type="button"
                onClick={() => setCicloActivo(sem.numeroCiclo)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all shrink-0 flex items-center space-x-1 cursor-pointer liquid-btn ${
                  esActivo
                    ? "bg-blue-600 text-white shadow-xs scale-102"
                    : esCompleto
                    ? tema === 'dark'
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                    : tema === 'dark'
                    ? "bg-[#090e1a]/80 text-slate-400 border border-slate-800 hover:text-white hover:border-slate-700"
                    : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                <span>{sem.ciclo.replace("Ciclo ", "C-")}</span>
                <span className={`text-[9px] px-1 py-0.1 rounded-full font-bold ${
                  esActivo
                    ? "bg-white/20 text-white"
                    : esCompleto
                    ? "bg-emerald-500/20 text-emerald-500"
                    : "bg-slate-500/20 text-slate-400"
                }`}>
                  {esCompleto ? "✓" : `${aprobadosEnCiclo}/${sem.cursos.length}`}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setCicloActivo("electivos")}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all shrink-0 flex items-center space-x-1 cursor-pointer liquid-btn ${
              cicloActivo === "electivos"
                ? "bg-purple-600 text-white shadow-xs scale-102"
                : tema === 'dark'
                ? "bg-purple-500/15 text-purple-300 border border-purple-500/30 hover:bg-purple-500/25"
                : "bg-purple-50 text-purple-700 border border-purple-200 hover:bg-purple-100"
            }`}
          >
            <Zap className="w-3 h-3 text-amber-500" />
            <span>Electivos</span>
          </button>

          <button
            type="button"
            onClick={() => setCicloActivo("todos")}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-all shrink-0 flex items-center space-x-1 cursor-pointer liquid-btn ${
              cicloActivo === "todos"
                ? "bg-blue-600 text-white shadow-xs scale-102"
                : tema === 'dark'
                ? "bg-[#090e1a]/80 text-slate-400 border border-slate-800 hover:text-white"
                : "bg-slate-100 text-slate-600 border border-slate-200 hover:bg-slate-200"
            }`}
          >
            <Filter className="w-3 h-3" />
            <span>Todos</span>
          </button>
        </div>

        {/* Filtros Rápidos por Estado */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {[
            { id: "todos", etiqueta: "Todos" },
            { id: "disponible", etiqueta: "Disponibles" },
            { id: "aprobado", etiqueta: "Aprobados" },
            { id: "bloqueado", etiqueta: "Bloqueados" }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setFiltroEstado(f.id);
                if (f.id !== "todos" && cicloActivo !== "todos" && cicloActivo !== "electivos") {
                  setCicloActivo("todos");
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shrink-0 border ${
                filtroEstado === f.id
                  ? "bg-blue-700 text-white border-blue-700"
                  : tema === 'dark'
                    ? "bg-[#0b0e14] text-slate-400 border-white/10 hover:text-white"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900"
              }`}
            >
              {f.etiqueta}
            </button>
          ))}
        </div>

      </div>

      {/* Lista de Cursos del Ciclo Activo (Vista Vertical Compacta) */}
      <div className="space-y-4">
        {ciclosAMostrar.map((semestre) => {
          const cursosFiltrados = semestre.cursos.filter((c) => {
            const estado = obtenerEstadoCurso(c);
            const coincideEstado = filtroEstado === "todos" || estado === filtroEstado;
            if (!coincideEstado) return false;
            if (!busqueda) return true;
            const term = busqueda.toLowerCase();
            return c.nombre.toLowerCase().includes(term) || c.id.toLowerCase().includes(term);
          });

          if (cursosFiltrados.length === 0) return null;

          const aprobadosCount = semestre.cursos.filter((c) => aprobados.includes(c.id)).length;
          const esCicloCompleto = aprobadosCount === semestre.cursos.length;
          const creditosTotalesCiclo = semestre.cursos.reduce((acc, c) => acc + c.creditos, 0);

          return (
            <div
              key={semestre.numeroCiclo}
              className={`p-3.5 sm:p-5 rounded-2xl liquid-glass-card space-y-3 transition-all`}
            >
              {/* Cabecera del Ciclo con Botones de Acción */}
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b ${
                tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
              }`}>
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <h2 className={`text-base sm:text-lg font-extrabold ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {semestre.ciclo}
                    </h2>
                    {esCicloCompleto && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center space-x-1">
                        <Check className="w-2.5 h-2.5" />
                        <span>Completo</span>
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    {semestre.cursos.length} Asignaturas · {creditosTotalesCiclo} CR ({aprobadosCount}/{semestre.cursos.length} Aprobados)
                  </p>
                </div>

                {/* Acciones para Marcar Ciclo Completo */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => marcarCicloCompleto(semestre.numeroCiclo)}
                    className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] sm:text-xs font-bold transition-all shadow-2xs flex items-center space-x-1 cursor-pointer active:scale-95"
                    title="Aprobar asignaturas con prerrequisitos cumplidos en este ciclo"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Marcar Ciclo Completo</span>
                  </button>

                  {aprobadosCount > 0 && (
                    <button
                      type="button"
                      onClick={() => desmarcarCicloCompleto(semestre.numeroCiclo)}
                      className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all border flex items-center space-x-1 cursor-pointer active:scale-95 ${
                        tema === 'dark'
                          ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                          : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                      title="Desmarcar todas las asignaturas de este ciclo"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Desmarcar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Lista Vertical de Cursos (Diseño Ultra Compacto y Táctil) */}
              <div className="space-y-1.5 sm:space-y-2">
                {cursosFiltrados.map((curso) => {
                  const estado = obtenerEstadoCurso(curso);
                  const estaAprobado = estado === "aprobado";
                  const estaDisponible = estado === "disponible";

                  return (
                    <div
                      key={curso.id}
                      onClick={() => setCursoDetalleModal(curso)}
                      className={`p-2 sm:p-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer liquid-btn hover-scale-pop ${
                        estaAprobado
                          ? tema === 'dark'
                            ? "bg-emerald-950/25 border-emerald-500/30 text-emerald-100 hover:border-emerald-500/50"
                            : "bg-emerald-50/90 border-emerald-200 text-slate-900 hover:border-emerald-300"
                          : estaDisponible
                          ? tema === 'dark'
                            ? "bg-blue-950/25 border-blue-500/30 text-white hover:border-blue-500/50"
                            : "bg-blue-50/80 border-blue-200 text-slate-900 hover:border-blue-300"
                          : tema === 'dark'
                          ? "bg-[#090e1a]/50 border-slate-800/60 text-slate-400 hover:border-slate-700 opacity-75"
                          : "bg-slate-100/70 border-slate-200 text-slate-500 hover:border-slate-300 opacity-75"
                      }`}
                    >
                      <div className="flex items-center space-x-2 flex-1 min-w-0">
                        {/* Estado Icono */}
                        <div className="shrink-0">
                          {estaAprobado && (
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </div>
                          )}
                          {estaDisponible && (
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
                              <Unlock className="w-3 h-3" />
                            </div>
                          )}
                          {!estaAprobado && !estaDisponible && (
                            <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg bg-slate-500/10 text-slate-500 border border-slate-500/20 flex items-center justify-center">
                              <Lock className="w-3 h-3" />
                            </div>
                          )}
                        </div>

                        {/* Nombre y Detalles Comprimidos */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center space-x-1.5">
                            <span className={`px-1 py-0.1 rounded text-[9px] font-extrabold ${
                              estaAprobado
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : estaDisponible
                                ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                                : "bg-slate-500/20 text-slate-400 border border-slate-500/30"
                            }`}>
                              {curso.id}
                            </span>
                            <span className={`text-[9px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                              {curso.creditos} CR
                            </span>
                          </div>

                          <h3 className={`text-xs font-bold truncate leading-tight mt-0.5 ${
                            estaAprobado
                              ? tema === 'dark' ? 'text-emerald-300' : 'text-emerald-950'
                              : estaDisponible
                              ? tema === 'dark' ? 'text-white' : 'text-slate-900'
                              : tema === 'dark' ? 'text-slate-400' : 'text-slate-600'
                          }`}>
                            {curso.nombre}
                          </h3>
                        </div>
                      </div>

                      {/* Badge de Estado y Flecha Árbol */}
                      <div className="flex items-center space-x-1.5 shrink-0">
                        {estaAprobado && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                            Aprobado
                          </span>
                        )}
                        {estaDisponible && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[9px] font-bold shadow-2xs">
                            Aprobar
                          </span>
                        )}
                        {!estaAprobado && !estaDisponible && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700 text-[9px] font-bold">
                            Bloqueado
                          </span>
                        )}
                        <GitBranch className="w-3.5 h-3.5 text-slate-400 hover:text-blue-400 transition-colors" />
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>

      {/* Modal Interactivo de Árbol de Dependencias del Curso */}
      {cursoDetalleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl liquid-glass-card border border-white/20 p-4 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl animate-scaleUp">
            
            {/* Cabecera del Modal */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/15 text-blue-400 border border-blue-500/30">
                    {cursoDetalleModal.cicloNombre || `Ciclo ${cursoDetalleModal.numeroCiclo}`}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                    {cursoDetalleModal.id}
                  </span>
                  <span className={`text-[10px] font-bold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    {cursoDetalleModal.creditos} Créditos
                  </span>
                </div>
                <h2 className={`text-lg sm:text-xl font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {cursoDetalleModal.nombre}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setCursoDetalleModal(null)}
                className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Subtítulo Árbol Flujo */}
            <div className="flex items-center space-x-2 text-xs font-bold text-blue-500 uppercase tracking-wider">
              <GitBranch className="w-4 h-4" />
              <span>Flujo Curricular: Requisitos y Cadena de Desbloqueo</span>
            </div>

            {/* Estructura del Árbol (3 Capas: Requisitos -> Actual -> Abre) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
              
              {/* Columna 1: Cursos Anteriores (Requisitos) */}
              <div className={`p-3 rounded-2xl border ${
                tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              } space-y-2 flex flex-col justify-between`}>
                <div>
                  <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Requisitos Previos</span>
                    <span className="text-amber-500 font-bold">{requisitosPreviosModal.length}</span>
                  </div>

                  {requisitosPreviosModal.length === 0 ? (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-400 text-center">
                      ✨ Libre Matrícula (Sin prerrequisitos anteriores)
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {requisitosPreviosModal.map((req) => {
                        const reqAprobado = aprobados.includes(req.id);
                        return (
                          <div
                            key={req.id}
                            onClick={() => setCursoDetalleModal(req)}
                            className={`p-2 rounded-xl border text-left cursor-pointer transition-all hover:scale-102 ${
                              reqAprobado
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
                            }`}
                            title="Haz clic para inspeccionar este prerrequisito"
                          >
                            <div className="flex items-center justify-between text-[10px] font-black">
                              <span>{req.id}</span>
                              <span>{reqAprobado ? "✓ Aprobado" : "🔒 Pendiente"}</span>
                            </div>
                            <div className="text-xs font-bold truncate mt-0.5">{req.nombre}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Columna 2: Nodo Central (Curso Seleccionado) */}
              <div className={`p-3.5 rounded-2xl border-2 ${
                obtenerEstadoCurso(cursoDetalleModal) === 'aprobado'
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : obtenerEstadoCurso(cursoDetalleModal) === 'disponible'
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-slate-700 bg-slate-900/80'
              } flex flex-col justify-between space-y-3 relative overflow-hidden glare-hover shadow-lg`}>
                <div className="space-y-1 text-center">
                  <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-600 text-white">
                    Curso Seleccionado
                  </span>
                  <div className="text-xs font-black tracking-tight text-white mt-2">
                    {cursoDetalleModal.id}
                  </div>
                  <div className="text-sm font-black text-white leading-tight">
                    {cursoDetalleModal.nombre}
                  </div>
                  <div className="text-[11px] font-bold text-slate-300 mt-1">
                    {cursoDetalleModal.creditos} CR · {cursoDetalleModal.cicloNombre || `Ciclo ${cursoDetalleModal.numeroCiclo}`}
                  </div>
                </div>

                {/* Badge de Estado del Curso */}
                <div className="text-center pt-2">
                  {obtenerEstadoCurso(cursoDetalleModal) === 'aprobado' && (
                    <span className="px-3 py-1 rounded-xl bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center space-x-1 shadow-xs">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>APROBADO</span>
                    </span>
                  )}
                  {obtenerEstadoCurso(cursoDetalleModal) === 'disponible' && (
                    <span className="px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-extrabold inline-flex items-center space-x-1 shadow-xs animate-pulse">
                      <Unlock className="w-4 h-4" />
                      <span>DISPONIBLE</span>
                    </span>
                  )}
                  {obtenerEstadoCurso(cursoDetalleModal) === 'bloqueado' && (
                    <span className="px-3 py-1 rounded-xl bg-slate-800 text-slate-400 border border-slate-700 text-xs font-extrabold inline-flex items-center space-x-1">
                      <Lock className="w-4 h-4" />
                      <span>BLOQUEADO</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Columna 3: Cursos que Abre (Post-requisitos) */}
              <div className={`p-3 rounded-2xl border ${
                tema === 'dark' ? 'bg-[#090e1a]/80 border-slate-800' : 'bg-slate-50 border-slate-200'
              } space-y-2 flex flex-col justify-between`}>
                <div>
                  <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Cursos que Abre</span>
                    <span className="text-purple-400 font-bold">{cursosQueAbreModal.length}</span>
                  </div>

                  {cursosQueAbreModal.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-800/50 border border-slate-700 text-[11px] font-semibold text-slate-400 text-center">
                      🏁 Último nivel de la cadena
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {cursosQueAbreModal.map((post) => {
                        const postAprobado = aprobados.includes(post.id);
                        return (
                          <div
                            key={post.id}
                            onClick={() => setCursoDetalleModal(post)}
                            className={`p-2 rounded-xl border text-left cursor-pointer transition-all hover:scale-102 ${
                              postAprobado
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                : "bg-purple-500/10 border-purple-500/30 text-purple-300"
                            }`}
                            title="Haz clic para inspeccionar este curso posterior"
                          >
                            <div className="flex items-center justify-between text-[10px] font-black">
                              <span>{post.id}</span>
                              <span className="text-[9px] font-bold">Ciclo {post.numeroCiclo}</span>
                            </div>
                            <div className="text-xs font-bold truncate mt-0.5">{post.nombre}</div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Footer con Botón de Marcado de Aprobación */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              {obtenerEstadoCurso(cursoDetalleModal) === 'aprobado' ? (
                <button
                  type="button"
                  onClick={() => manejarClickCurso(cursoDetalleModal)}
                  className="w-full py-2.5 sm:py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600 border border-rose-500/40 text-rose-300 hover:text-white font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-md"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Desmarcar Aprobado</span>
                </button>
              ) : obtenerEstadoCurso(cursoDetalleModal) === 'disponible' ? (
                <button
                  type="button"
                  onClick={() => manejarClickCurso(cursoDetalleModal)}
                  className="w-full py-2.5 sm:py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-lg active:scale-98 glare-hover"
                >
                  <Zap className="w-4 h-4 text-amber-300" />
                  <span>¡Marcar como Aprobado! 🎉</span>
                </button>
              ) : (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-400 font-semibold flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Este curso está bloqueado. Aprueba los requisitos previos resaltados arriba para habilitarlo.</span>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
