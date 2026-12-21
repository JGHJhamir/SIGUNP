import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import { obtenerIdentificadorEstudiante, obtenerCarreraActiva } from "../../lib/sesion";
import {
  Search,
  CheckCircle2,
  Lock,
  AlertCircle,
  Check,
  X,
  CheckCheck,
  RotateCcw,
  GitBranch,
  BarChart3,
  Copy,
  TrendingUp,
  ExternalLink,
  Loader2,
  Award
} from "lucide-react";
import {
  obtenerPlanPorKey,
  obtenerElectivosPorKey,
  obtenerMetaCarreraPorKey,
  cargarMallaCompletaDesdeNube,
  ROMANOS_CICLO
} from "../../datos/planesEstudio";
import GraficoAvanceCiclos from "../../componentes/malla/GraficoAvanceCiclos";
import ModalDetalleCurso from "../../componentes/malla/ModalDetalleCurso";

export default function MallaCurricular() {
  const { tema } = useTema();
  const isDark = tema === "dark";

  const [aprobados, setAprobados] = useState([]);
  const [mensajeError, setMensajeError] = useState(null);
  const [mensajeExito, setMensajeExito] = useState(null);

  const [carreraKey] = useState(() => obtenerCarreraActiva());

  const [planEstudios, setPlanEstudios] = useState(() => obtenerPlanPorKey(carreraKey));
  const [electivosActuales, setElectivosActuales] = useState(() => obtenerElectivosPorKey(carreraKey));
  const [metaCarrera, setMetaCarrera] = useState(() => obtenerMetaCarreraPorKey(carreraKey));
  const [cargandoMalla, setCargandoMalla] = useState(() => obtenerPlanPorKey(carreraKey).length === 0);

  useEffect(() => {
    let activo = true;
    cargarMallaCompletaDesdeNube(carreraKey).then((res) => {
      if (!activo) return;
      if (Array.isArray(res.plan) && res.plan.length > 0) {
        setPlanEstudios(res.plan);
      }
      if (Array.isArray(res.electivos)) {
        setElectivosActuales(res.electivos);
      }
      if (res.meta) {
        setMetaCarrera(res.meta);
      }
      setCargandoMalla(false);
    });
    return () => {
      activo = false;
    };
  }, [carreraKey]);

  const nombreCarrera = metaCarrera?.nombre || "Ingeniería Informática";
  const urlFuenteOficial = useMemo(() => {
    const raw = String(metaCarrera?.urlFuente || "");
    const match = raw.match(/https?:\/\/[^\s+]+/);
    return match ? match[0] : null;
  }, [metaCarrera]);

  const [cicloActivo, setCicloActivo] = useState(1);
  const [filtroEstado, setFiltroEstado] = useState("todos"); // "todos" | "disponible" | "aprobado" | "bloqueado"
  const [mostrarGrafico, setMostrarGrafico] = useState(true);
  const [mostrarBuscador, setMostrarBuscador] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [cursoDetalleModal, setCursoDetalleModal] = useState(null);
  const [cursoRutaCritica, setCursoRutaCritica] = useState(null);
  const [soloRutaCritica, setSoloRutaCritica] = useState(false);
  const autoFocoAplicado = useRef(false);

  const todosLosCursos = useMemo(() => {
    return planEstudios.flatMap((sem) =>
      sem.cursos.map((c) => ({
        ...c,
        cicloNombre: sem.ciclo,
        numeroCiclo: sem.numeroCiclo
      }))
    );
  }, [planEstudios]);

  const todosLosCursosConElectivos = useMemo(() => {
    const electivosFormatted = electivosActuales.map((e) => ({
      ...e,
      cicloNombre: e.ciclo ? `Electivo · Ciclo ${ROMANOS_CICLO[e.ciclo - 1] || e.ciclo}` : "Cursos Electivos",
      numeroCiclo: 99
    }));
    return [...todosLosCursos, ...electivosFormatted];
  }, [todosLosCursos, electivosActuales]);

  const mapaCursos = useMemo(() => {
    const mapa = {};
    todosLosCursosConElectivos.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [todosLosCursosConElectivos]);

  // Cuántos cursos posteriores desbloquea cada curso
  const mapaDesbloqueo = useMemo(() => {
    const mapa = {};
    todosLosCursosConElectivos.forEach((c) => {
      mapa[c.id] = todosLosCursosConElectivos.filter((otro) => (otro.requisitos || []).includes(c.id)).length;
    });
    return mapa;
  }, [todosLosCursosConElectivos]);

  const requisitosPreviosModal = useMemo(() => {
    if (!cursoDetalleModal || !cursoDetalleModal.requisitos) return [];
    return cursoDetalleModal.requisitos.map((id) => mapaCursos[id]).filter(Boolean);
  }, [cursoDetalleModal, mapaCursos]);

  const cursosQueAbreModal = useMemo(() => {
    if (!cursoDetalleModal) return [];
    return todosLosCursosConElectivos.filter((c) => (c.requisitos || []).includes(cursoDetalleModal.id));
  }, [cursoDetalleModal, todosLosCursosConElectivos]);

  // Cadena completa recursiva (Ruta Crítica): prerrequisitos hacia atrás y cursos desbloqueados hacia adelante
  const cadenaRutaCritica = useMemo(() => {
    if (!cursoRutaCritica) return null;
    const objetivoId = cursoRutaCritica.id;
    const ancestros = new Set();
    const descendientes = new Set();

    // BFS hacia atrás (prerrequisitos)
    const colaAtras = [...(cursoRutaCritica.requisitos || [])];
    while (colaAtras.length > 0) {
      const actualId = colaAtras.shift();
      if (!actualId || actualId === objetivoId || ancestros.has(actualId)) continue;
      ancestros.add(actualId);
      const nodo = mapaCursos[actualId];
      if (nodo && Array.isArray(nodo.requisitos)) {
        nodo.requisitos.forEach((reqId) => {
          if (!ancestros.has(reqId)) colaAtras.push(reqId);
        });
      }
    }

    // BFS hacia adelante (cursos que desbloquea en cascada)
    const colaAdelante = [objetivoId];
    while (colaAdelante.length > 0) {
      const actualId = colaAdelante.shift();
      todosLosCursosConElectivos.forEach((c) => {
        if ((c.requisitos || []).includes(actualId) && c.id !== objetivoId && !descendientes.has(c.id)) {
          descendientes.add(c.id);
          colaAdelante.push(c.id);
        }
      });
    }

    return { objetivoId, ancestros, descendientes };
  }, [cursoRutaCritica, mapaCursos, todosLosCursosConElectivos]);

  const activarRutaCritica = (curso) => {
    if (!curso) {
      setCursoRutaCritica(null);
      setSoloRutaCritica(false);
      return;
    }
    if (cursoRutaCritica?.id === curso.id) {
      setCursoRutaCritica(null);
      setSoloRutaCritica(false);
      return;
    }
    setCursoDetalleModal(null);
    setCursoRutaCritica(curso);
    setFiltroEstado("todos");
    setCicloActivo("todos");
  };

  const creditosObligatoriosTotal = useMemo(
    () =>
      planEstudios.reduce(
        (acc, sem) => acc + sem.cursos.reduce((sAcc, c) => sAcc + c.creditos, 0),
        0
      ),
    [planEstudios]
  );
  const creditosObligatoriosAprobados = useMemo(
    () =>
      todosLosCursos.reduce(
        (acc, c) => acc + (aprobados.includes(c.id) ? c.creditos : 0),
        0
      ),
    [todosLosCursos, aprobados]
  );
  const creditosElectivosAprobados = useMemo(
    () =>
      electivosActuales.reduce(
        (acc, c) => acc + (aprobados.includes(c.id) ? (c.creditos || 0) : 0),
        0
      ),
    [electivosActuales, aprobados]
  );
  const totalCreditosPlan = creditosObligatoriosTotal;
  const totalObligatoriosPlan = todosLosCursos.length;
  const totalCreditosAprobados = useMemo(
    () =>
      todosLosCursosConElectivos.reduce(
        (acc, c) => acc + (aprobados.includes(c.id) ? c.creditos : 0),
        0
      ),
    [todosLosCursosConElectivos, aprobados]
  );
  const totalCursosAprobados = useMemo(
    () => todosLosCursos.filter((c) => aprobados.includes(c.id)).length,
    [todosLosCursos, aprobados]
  );
  const totalElectivosAprobados = useMemo(
    () => electivosActuales.filter((c) => aprobados.includes(c.id)).length,
    [electivosActuales, aprobados]
  );
  const porcentajeProgreso = Math.min(100, Math.round((totalCreditosAprobados / (totalCreditosPlan || 1)) * 100));

  const enfocarPrimerCicloPendiente = (idsAprobados, planBase = planEstudios) => {
    if (autoFocoAplicado.current || planBase.length === 0) return;
    const primeroConPendientes = planBase.find((sem) =>
      sem.cursos.some((c) => !idsAprobados.includes(c.id))
    );
    if (primeroConPendientes) {
      setCicloActivo(primeroConPendientes.numeroCiclo);
    }
    autoFocoAplicado.current = true;
  };

  useEffect(() => {
    if (!autoFocoAplicado.current && planEstudios.length > 0) {
      enfocarPrimerCicloPendiente(aprobados, planEstudios);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planEstudios]);

  // Cargar cursos aprobados al iniciar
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
            enfocarPrimerCicloPendiente(ids);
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
          const parsed = JSON.parse(cursosGuardados);
          setAprobados(parsed);
          enfocarPrimerCicloPendiente(parsed);
        } catch {
          setAprobados([]);
        }
      } else {
        setAprobados([]);
        localStorage.setItem(storageKey, JSON.stringify([]));
      }
    };
    cargarCursos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carreraKey]);

  const notificar = (texto, esError = false) => {
    if (esError) {
      setMensajeExito(null);
      setMensajeError(texto);
    } else {
      setMensajeError(null);
      setMensajeExito(texto);
    }
  };

  useEffect(() => {
    if (!mensajeError && !mensajeExito) return;
    const t = setTimeout(() => {
      setMensajeError(null);
      setMensajeExito(null);
    }, 3200);
    return () => clearTimeout(t);
  }, [mensajeError, mensajeExito]);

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
    if (aprobados.includes(curso.id)) return "aprobado";
    const requisitosCumplidos = (curso.requisitos || []).every((reqId) => aprobados.includes(reqId));
    const creditosCumplidos = !curso.reqCreditos || totalCreditosAprobados >= curso.reqCreditos;
    return requisitosCumplidos && creditosCumplidos ? "disponible" : "bloqueado";
  };

  const manejarClickCurso = (curso) => {
    const estadoActual = obtenerEstadoCurso(curso);

    if (estadoActual === "aprobado") {
      const esPrerrequisitoDeAprobado = todosLosCursosConElectivos.some(
        (c) => (c.requisitos || []).includes(curso.id) && aprobados.includes(c.id)
      );
      if (esPrerrequisitoDeAprobado) {
        notificar(`No puedes desmarcar ${curso.nombre}: es requisito de un curso aprobado.`, true);
        return;
      }
      guardarAprobados(aprobados.filter((id) => id !== curso.id));
      notificar(`${curso.nombre} desmarcado.`);
    } else if (estadoActual === "disponible") {
      guardarAprobados([...aprobados, curso.id]);
      notificar(`${curso.nombre} marcado como aprobado.`);
    } else {
      const requisitosFaltantes = (curso.requisitos || []).filter((reqId) => !aprobados.includes(reqId));
      const partes = [];
      if (requisitosFaltantes.length > 0) {
        const nombresRequisitos = requisitosFaltantes.map((id) => mapaCursos[id]?.nombre || id);
        partes.push(`aprobar: ${nombresRequisitos.join(", ")}`);
      }
      if (curso.reqCreditos && totalCreditosAprobados < curso.reqCreditos) {
        partes.push(`alcanzar ${curso.reqCreditos} CR aprobados (tienes ${totalCreditosAprobados} CR)`);
      }
      notificar(`Falta ${partes.join(" y ")}.`, true);
    }
  };

  const marcarCicloCompleto = (numeroCiclo) => {
    const sem = planEstudios.find((s) => s.numeroCiclo === numeroCiclo);
    if (!sem) return;

    let aprobadosNuevos = [...aprobados];
    let aprobadosEnEstaAccion = 0;
    let cambioOcurrio = true;

    while (cambioOcurrio) {
      cambioOcurrio = false;
      sem.cursos.forEach((curso) => {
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

    if (aprobadosEnEstaAccion > 0) {
      guardarAprobados(aprobadosNuevos);
      notificar(`Se aprobaron ${aprobadosEnEstaAccion} cursos del ${sem.ciclo}.`);
    } else {
      notificar(`No hay cursos habilitados pendientes en ${sem.ciclo}.`, true);
    }
  };

  const desmarcarCicloCompleto = (numeroCiclo) => {
    const sem = planEstudios.find((s) => s.numeroCiclo === numeroCiclo);
    if (!sem) return;

    const idsCiclo = sem.cursos.map((c) => c.id);
    const bloqueadosPorPrerrequisito = sem.cursos.filter((curso) => {
      if (!aprobados.includes(curso.id)) return false;
      return todosLosCursos.some(
        (c) => !idsCiclo.includes(c.id) && c.requisitos.includes(curso.id) && aprobados.includes(c.id)
      );
    });

    if (bloqueadosPorPrerrequisito.length > 0) {
      notificar(`Hay cursos de ciclos superiores que dependen del ${sem.ciclo}.`, true);
      return;
    }

    guardarAprobados(aprobados.filter((id) => !idsCiclo.includes(id)));
    notificar(`Cursos del ${sem.ciclo} desmarcados.`);
  };

  const totalDisponiblesAhora = useMemo(
    () =>
      todosLosCursos.filter(
        (c) =>
          !aprobados.includes(c.id) &&
          (c.requisitos || []).every((reqId) => aprobados.includes(reqId)) &&
          (!c.reqCreditos || totalCreditosAprobados >= c.reqCreditos)
      ).length,
    [todosLosCursos, aprobados, totalCreditosAprobados]
  );

  const estadisticasPorCiclo = useMemo(() => {
    return planEstudios.map((sem) => {
      let aprob = 0;
      let disp = 0;
      let bloq = 0;
      sem.cursos.forEach((c) => {
        if (aprobados.includes(c.id)) aprob++;
        else if (
          (c.requisitos || []).every((reqId) => aprobados.includes(reqId)) &&
          (!c.reqCreditos || totalCreditosAprobados >= c.reqCreditos)
        ) disp++;
        else bloq++;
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
  }, [planEstudios, aprobados, totalCreditosAprobados]);

  const maxCursosCiclo = useMemo(
    () => Math.max(1, ...estadisticasPorCiclo.map((e) => e.total)),
    [estadisticasPorCiclo]
  );

  const copiarResumenAvance = () => {
    const disponiblesAhora = todosLosCursos.filter(
      (c) => !aprobados.includes(c.id) && c.requisitos.every((reqId) => aprobados.includes(reqId))
    );
    const creditosFaltantes = Math.max(0, totalCreditosPlan - totalCreditosAprobados);
    const texto = [
      `RESUMEN DE AVANCE CURRICULAR — SIGUNP`,
      `Carrera: ${nombreCarrera}`,
      `Avance: ${porcentajeProgreso}% (${totalCreditosAprobados}/${totalCreditosPlan} CR)`,
      `Cursos aprobados: ${totalCursosAprobados}/${totalObligatoriosPlan} | Faltantes: ${creditosFaltantes} CR`,
      ``,
      `Disponibles para llevar ahora (${disponiblesAhora.length}):`,
      ...disponiblesAhora.slice(0, 10).map((c) => `- [${c.id}] ${c.nombre} (${c.creditos} CR · ${c.cicloNombre})`)
    ].join("\n");

    navigator.clipboard?.writeText(texto).then(() => {
      notificar("Resumen de avance copiado.");
    });
  };

  const ciclosAMostrar = useMemo(() => {
    const objetoElectivos = {
      ciclo: "Cursos Electivos",
      numeroCiclo: 99,
      cursos: electivosActuales
    };

    if (cicloActivo === "todos") return [...planEstudios, objetoElectivos];
    if (cicloActivo === "electivos") return [objetoElectivos];
    return planEstudios.filter((s) => s.numeroCiclo === cicloActivo);
  }, [cicloActivo, planEstudios, electivosActuales]);

  const cardBg = "liquid-glass";
  const subBg = "liquid-glass-subtle";

  return (
    <div className="space-y-3">
      {/* Cabecera Única Compacta: Progreso + Acciones + Gráfico Interactivo de Ciclos + Filtros */}
      <div className={`rounded-2xl border p-3.5 sm:p-4 space-y-3 ${cardBg}`}>
        {/* Fila 1: Progreso unificado + Botones compactos */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className={`text-xl sm:text-2xl font-extrabold font-mono tracking-tight leading-none ${isDark ? "text-white" : "text-slate-900"}`}>
                {porcentajeProgreso}%
              </span>
              <span className="text-[11px] font-mono text-slate-400 truncate">
                {totalCreditosAprobados}/{totalCreditosPlan} CR · {totalCursosAprobados}/{totalObligatoriosPlan} cursos
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className={`text-[10px] font-bold truncate ${isDark ? "text-blue-400" : "text-blue-700"}`}>
                {metaCarrera?.siglaFacultad ? `${metaCarrera.siglaFacultad} · ` : ""}
                {nombreCarrera}
              </span>
              {metaCarrera?.planCodigo && (
                <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${isDark ? "bg-white/[0.06] text-slate-300" : "bg-slate-100 text-slate-600"}`}>
                  Plan {metaCarrera.planCodigo} · {metaCarrera.duracionCiclos || planEstudios.length} ciclos
                </span>
              )}
              {urlFuenteOficial && (
                <a
                  href={urlFuenteOficial}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Ver fuente oficial en Portal de Transparencia UNP"
                  className={`inline-flex items-center gap-0.5 text-[9px] font-semibold hover:underline ${isDark ? "text-slate-400 hover:text-blue-400" : "text-slate-500 hover:text-blue-600"}`}
                >
                  <span>Fuente UNP</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMostrarBuscador((prev) => {
                  const next = !prev;
                  if (!next) setBusqueda("");
                  return next;
                });
              }}
              title="Buscar curso"
              className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                mostrarBuscador || busqueda
                  ? "bg-blue-700 border-blue-700 text-white"
                  : `${subBg} ${isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`
              }`}
            >
              <Search className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMostrarGrafico((prev) => !prev)}
              title="Mostrar/ocultar barras por ciclo"
              className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                mostrarGrafico
                  ? isDark
                    ? "bg-blue-600/15 border-blue-500/35 text-blue-400"
                    : "bg-blue-50 border-blue-200 text-blue-700"
                  : `${subBg} ${isDark ? "text-slate-300" : "text-slate-600"}`
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={copiarResumenAvance}
              title="Copiar resumen de avance"
              className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${subBg} ${
                isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Barra de Progreso Única */}
        <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? "bg-white/10" : "bg-slate-200/80"}`}>
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-500"
            style={{ width: `${porcentajeProgreso}%` }}
          />
        </div>

        {/* Desglose Obligatorios vs. Electivos */}
        <div className={`grid ${electivosActuales.length > 0 ? "grid-cols-2" : "grid-cols-1"} gap-2`}>
          <div className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 ${subBg}`}>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
              <span className={`text-[10px] font-bold truncate ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                Obligatorios
              </span>
            </div>
            <span className={`text-[10px] font-mono font-extrabold shrink-0 ${isDark ? "text-blue-300" : "text-blue-700"}`}>
              {creditosObligatoriosAprobados}/{creditosObligatoriosTotal} CR
            </span>
          </div>

          {electivosActuales.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiltroEstado("todos");
                setCicloActivo("electivos");
              }}
              className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors ${subBg} ${
                cicloActivo === "electivos" ? "border-violet-500/60" : ""
              }`}
              title="Ver cursos electivos de la carrera"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                <span className={`text-[10px] font-bold truncate ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                  Electivos
                </span>
              </div>
              <span className={`text-[10px] font-mono font-extrabold shrink-0 ${isDark ? "text-violet-300" : "text-violet-700"}`}>
                {creditosElectivosAprobados} CR · {totalElectivosAprobados}/{electivosActuales.length}
              </span>
            </button>
          )}
        </div>

        {/* Buscador Desplegable (solo ocupa altura cuando se activa) */}
        {mostrarBuscador && (
          <div className="relative animate-fadeIn">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                if (e.target.value.trim()) setCicloActivo("todos");
              }}
              placeholder="Buscar curso por nombre o código..."
              className={`w-full pl-8 pr-8 py-2 rounded-xl border text-xs outline-none focus:border-blue-500 ${
                isDark
                  ? "bg-[#0b0e14] border-white/10 text-white placeholder-slate-500"
                  : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
              }`}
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
        )}

        {/* Gráfico Interactivo = Navegador Principal de Ciclos (sin fila duplicada) */}
        <GraficoAvanceCiclos
          tema={tema}
          mostrarGrafico={mostrarGrafico}
          estadisticasPorCiclo={estadisticasPorCiclo}
          maxCursosCiclo={maxCursosCiclo}
          cicloActivo={cicloActivo}
          setCicloActivo={setCicloActivo}
          setFiltroEstado={setFiltroEstado}
        />

        {/* Filtros Rápidos en 1 sola tira limpia */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          {[
            { id: "disponible", etiqueta: `Disponibles (${totalDisponiblesAhora})`, accion: () => { setFiltroEstado("disponible"); setCicloActivo("todos"); }, activo: filtroEstado === "disponible" },
            ...(electivosActuales.length > 0
              ? [{
                  id: "electivos",
                  etiqueta: `Electivos (${totalElectivosAprobados}/${electivosActuales.length})`,
                  accion: () => { setFiltroEstado("todos"); setCicloActivo("electivos"); },
                  activo: cicloActivo === "electivos"
                }]
              : []),
            { id: "aprobado", etiqueta: "Aprobados", accion: () => { setFiltroEstado("aprobado"); setCicloActivo("todos"); }, activo: filtroEstado === "aprobado" },
            { id: "bloqueado", etiqueta: "Bloqueados", accion: () => { setFiltroEstado("bloqueado"); setCicloActivo("todos"); }, activo: filtroEstado === "bloqueado" },
            { id: "todos", etiqueta: "Ver toda la malla", accion: () => { setFiltroEstado("todos"); setCicloActivo("todos"); }, activo: cicloActivo === "todos" && filtroEstado === "todos" }
          ].map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={chip.accion}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer transition-colors border ${
                chip.activo
                  ? "bg-blue-700 border-blue-700 text-white"
                  : `${subBg} ${isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"}`
              }`}
            >
              {chip.etiqueta}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback Flotante Discreto */}
      {(mensajeError || mensajeExito) && (
        <div className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold animate-fadeIn ${
          mensajeError
            ? "bg-rose-500/10 border-rose-500/25 text-rose-500"
            : "bg-emerald-500/10 border-emerald-500/25 text-emerald-500"
        }`}>
          {mensajeError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span className="leading-snug">{mensajeError || mensajeExito}</span>
        </div>
      )}

      {/* Banner Activo de Ruta Crítica (Cadena de Prerrequisitos) */}
      {cadenaRutaCritica && cursoRutaCritica && (
        <div className={`p-3 sm:p-3.5 rounded-2xl border space-y-2 animate-fadeIn ${cardBg} ${
          isDark ? "border-cyan-400/40" : "border-blue-400/60"
        }`}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                <GitBranch className="w-3.5 h-3.5 shrink-0" />
                <span>Ruta Crítica Activa</span>
              </div>
              <div className={`text-xs sm:text-sm font-extrabold truncate mt-0.5 ${isDark ? "text-white" : "text-slate-900"}`}>
                {cursoRutaCritica.id} · {cursoRutaCritica.nombre}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setSoloRutaCritica((prev) => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer transition-colors ${
                  soloRutaCritica
                    ? "bg-blue-700 border-blue-700 text-white"
                    : `${subBg} ${isDark ? "text-slate-200 hover:text-white" : "text-slate-700 hover:text-slate-900"}`
                }`}
              >
                {soloRutaCritica ? "Mostrar todos" : "Solo esta ruta"}
              </button>
              <button
                type="button"
                onClick={() => activarRutaCritica(null)}
                aria-label="Salir de ruta crítica"
                className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${subBg} ${
                  isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-300">
              <span className="w-2 h-2 rounded-full bg-blue-500" /> Objetivo
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> Prerrequisitos atrás ({cadenaRutaCritica.ancestros.size})
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-500" /> Desbloquea adelante ({cadenaRutaCritica.descendientes.size})
            </span>
          </div>
        </div>
      )}

      {/* Lista de Cursos del Ciclo / Filtro Activo */}
      {cargandoMalla && planEstudios.length === 0 ? (
        <div className={`p-8 rounded-2xl border flex flex-col items-center justify-center gap-2 text-center ${cardBg}`}>
          <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />
          <p className={`text-xs font-semibold ${isDark ? "text-slate-300" : "text-slate-600"}`}>
            Cargando malla curricular oficial de {nombreCarrera}...
          </p>
        </div>
      ) : (
      <div className="space-y-3">
        {ciclosAMostrar.map((semestre) => {
          const cursosFiltrados = semestre.cursos.filter((c) => {
            if (cadenaRutaCritica && soloRutaCritica) {
              const enRuta =
                c.id === cadenaRutaCritica.objetivoId ||
                cadenaRutaCritica.ancestros.has(c.id) ||
                cadenaRutaCritica.descendientes.has(c.id);
              if (!enRuta) return false;
            }
            const estado = obtenerEstadoCurso(c);
            const coincideEstado = filtroEstado === "todos" || estado === filtroEstado;
            if (!coincideEstado) return false;
            if (!busqueda) return true;
            const term = busqueda.toLowerCase();
            return c.nombre.toLowerCase().includes(term) || c.id.toLowerCase().includes(term);
          });

          if (cursosFiltrados.length === 0) return null;

          const aprobadosCount = semestre.cursos.filter((c) => aprobados.includes(c.id)).length;
          const disponiblesCount = semestre.cursos.filter((c) => obtenerEstadoCurso(c) === "disponible").length;
          const esCicloCompleto = aprobadosCount === semestre.cursos.length;
          const creditosTotalesCiclo = semestre.cursos.reduce((acc, c) => acc + c.creditos, 0);

          return (
            <div key={semestre.numeroCiclo} className={`p-3.5 sm:p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              {/* Cabecera limpia del ciclo */}
              <div className={`flex items-center justify-between gap-2 pb-2.5 border-b ${
                isDark ? "border-white/[0.08]" : "border-slate-200"
              }`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className={`text-sm sm:text-base font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                      {semestre.ciclo}
                    </h2>
                    {esCicloCompleto && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/15 text-emerald-500 inline-flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" /> Completo
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-slate-400">
                    {aprobadosCount}/{semestre.cursos.length} aprobados · {creditosTotalesCiclo} CR
                  </p>
                </div>

                {/* Acciones Inteligentes (solo se muestran si tienen sentido) */}
                {semestre.numeroCiclo !== 99 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!esCicloCompleto && disponiblesCount > 0 && (
                      <button
                        type="button"
                        onClick={() => marcarCicloCompleto(semestre.numeroCiclo)}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Aprobar ({disponiblesCount})</span>
                      </button>
                    )}

                    {aprobadosCount > 0 && (
                      <button
                        type="button"
                        onClick={() => desmarcarCicloCompleto(semestre.numeroCiclo)}
                        className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${subBg} ${
                          isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                        }`}
                        title="Desmarcar ciclo"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Desmarcar</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Lista de Cursos: 1 toque en el check aprueba/desaprueba; clic en el curso abre cadena */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 sm:gap-2">
                {cursosFiltrados.map((curso) => {
                  const estado = obtenerEstadoCurso(curso);
                  const estaAprobado = estado === "aprobado";
                  const estaDisponible = estado === "disponible";
                  const abreCount = mapaDesbloqueo[curso.id] || 0;
                  const esObjetivoRuta = cadenaRutaCritica?.objetivoId === curso.id;
                  const esAncestroRuta = cadenaRutaCritica?.ancestros.has(curso.id);
                  const esDescendienteRuta = cadenaRutaCritica?.descendientes.has(curso.id);
                  const atenuadoPorRuta = Boolean(
                    cadenaRutaCritica && !esObjetivoRuta && !esAncestroRuta && !esDescendienteRuta
                  );

                  return (
                    <div
                      key={curso.id}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                        esObjetivoRuta
                          ? isDark
                            ? "bg-blue-500/20 border-blue-400 ring-2 ring-blue-500/70 shadow-lg shadow-blue-950/50"
                            : "bg-blue-50 border-blue-500 ring-2 ring-blue-500/60 shadow-md"
                          : esAncestroRuta
                            ? isDark
                              ? "bg-amber-500/15 border-amber-400/80 ring-1 ring-amber-400/60"
                              : "bg-amber-50/95 border-amber-400 ring-1 ring-amber-400/60"
                            : esDescendienteRuta
                              ? isDark
                                ? "bg-cyan-500/15 border-cyan-400/80 ring-1 ring-cyan-400/60"
                                : "bg-cyan-50/95 border-cyan-400 ring-1 ring-cyan-400/60"
                              : estaAprobado
                                ? isDark
                                  ? "bg-emerald-500/[0.12] border-emerald-400/30"
                                  : "bg-emerald-50/75 border-emerald-200/90"
                                : estaDisponible
                                  ? isDark
                                    ? "bg-white/[0.06] border-blue-400/35 hover:border-blue-400/65"
                                    : "bg-white/72 border-blue-200/90 hover:border-blue-400"
                                  : isDark
                                    ? "bg-black/20 border-white/[0.07] opacity-70"
                                    : "bg-white/40 border-white/60 opacity-75"
                      } ${atenuadoPorRuta ? "opacity-30 scale-[0.99]" : ""}`}
                    >
                      {/* Botón Táctil Directo de Aprobación en 1 Toque */}
                      <button
                        type="button"
                        onClick={() => manejarClickCurso(curso)}
                        aria-label={estaAprobado ? `Desmarcar ${curso.nombre}` : `Aprobar ${curso.nombre}`}
                        className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          estaAprobado
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : estaDisponible
                              ? isDark
                                ? "bg-blue-600/15 border-blue-500/50 text-blue-400 hover:bg-blue-600 hover:text-white"
                                : "bg-blue-50 border-blue-300 text-blue-700 hover:bg-blue-700 hover:text-white"
                              : isDark
                                ? "bg-slate-900 border-slate-800 text-slate-600"
                                : "bg-slate-100 border-slate-200 text-slate-400"
                        }`}
                      >
                        {estaAprobado ? (
                          <Check className="w-4 h-4" />
                        ) : estaDisponible ? (
                          <Check className="w-3.5 h-3.5 opacity-45" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {/* Info del Curso (clic abre árbol de prerrequisitos) */}
                      <button
                        type="button"
                        onClick={() => setCursoDetalleModal(curso)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <div className={`text-xs font-bold leading-snug line-clamp-2 ${
                          estaAprobado
                            ? isDark ? "text-emerald-200" : "text-emerald-950"
                            : estaDisponible
                              ? isDark ? "text-slate-100" : "text-slate-900"
                              : isDark ? "text-slate-400" : "text-slate-500"
                        }`}>
                          {curso.nombre}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
                          <span className={`font-bold ${
                            estaAprobado
                              ? "text-emerald-500"
                              : estaDisponible
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400"
                          }`}>
                            {curso.id}
                          </span>
                          <span>·</span>
                          <span>{curso.creditos} CR</span>
                          {curso.tipo === "E" && curso.ciclo && (
                            <span className="px-1.5 py-0.2 rounded bg-violet-500/10 text-violet-500 font-sans font-bold text-[9px]">
                              C-{ROMANOS_CICLO[curso.ciclo - 1] || curso.ciclo}
                            </span>
                          )}
                          {curso.reqCreditos > 0 && (
                            <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded font-sans font-bold text-[9px] ${
                              totalCreditosAprobados >= curso.reqCreditos
                                ? "bg-emerald-500/10 text-emerald-500"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            }`}>
                              <Award className="w-2.5 h-2.5" /> ≥{curso.reqCreditos} CR
                            </span>
                          )}
                          {estaDisponible && abreCount > 0 && !cadenaRutaCritica && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-sans font-bold text-[9px]">
                              <TrendingUp className="w-2.5 h-2.5" /> Abre {abreCount}
                            </span>
                          )}
                          {esObjetivoRuta && (
                            <span className="px-1.5 py-0.2 rounded bg-blue-600 text-white font-sans font-bold text-[9px]">
                              Objetivo
                            </span>
                          )}
                          {esAncestroRuta && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-sans font-bold text-[9px]">
                              Prerrequisito
                            </span>
                          )}
                          {esDescendienteRuta && (
                            <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 font-sans font-bold text-[9px]">
                              Desbloquea
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Botón Ruta Crítica Directa (ilumina toda la cadena en la malla) */}
                      <button
                        type="button"
                        onClick={() => activarRutaCritica(curso)}
                        title={esObjetivoRuta ? "Quitar resaltado de ruta crítica" : "Iluminar ruta crítica de prerrequisitos en la malla"}
                        className={`p-1.5 rounded-lg shrink-0 cursor-pointer transition-colors ${
                          esObjetivoRuta
                            ? "bg-blue-600 text-white"
                            : isDark
                              ? "text-slate-400 hover:text-cyan-300 hover:bg-white/[0.08]"
                              : "text-slate-400 hover:text-blue-600 hover:bg-slate-100"
                        }`}
                      >
                        <GitBranch className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      )}

      <ModalDetalleCurso
        tema={tema}
        curso={cursoDetalleModal}
        aprobados={aprobados}
        creditosAprobados={totalCreditosAprobados}
        requisitosPrevios={requisitosPreviosModal}
        cursosQueAbre={cursosQueAbreModal}
        obtenerEstadoCurso={obtenerEstadoCurso}
        onSeleccionarCurso={setCursoDetalleModal}
        onToggleAprobar={manejarClickCurso}
        onResaltarRuta={activarRutaCritica}
        onCerrar={() => setCursoDetalleModal(null)}
      />
    </div>
  );
}
