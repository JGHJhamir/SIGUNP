import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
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
  X,
  GraduationCap,
  LayoutGrid,
  Check,
  BookOpen,
  Sparkles,
  ArrowUpRight,
  Sun,
  Building2,
  Lock
} from "lucide-react";
import {
  obtenerPlanPorKey,
  obtenerElectivosPorKey,
  obtenerMetaCarreraPorKey,
  cargarMallaCompletaDesdeNube
} from "../../datos/planesEstudio";
import { supabase } from "../../lib/supabase";
import {
  obtenerCarreraActiva,
  obtenerIdentificadorEstudiante,
  obtenerPeriodoActivoLocal
} from "../../lib/sesion";
import ModalCreadorSemestre from "../../componentes/simulador/ModalCreadorSemestre";
import ModalAutoSimulador from "../../componentes/simulador/ModalAutoSimulador";
import {
  cargarCrucesFacultad,
  generarProyeccionAutomatica
} from "../../componentes/simulador/motorAutoSimulador";
import ModalConfirmacion from "../../componentes/comunes/ModalConfirmacion";
import { informacionGrupos } from "../../componentes/horario/datosHorario";

const ROMANOS = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X", 11: "XI", 12: "XII", 13: "XIII", 14: "XIV" };

const ordenarSemestres = (lista) => {
  const pesos = { "0": 0, I: 1, II: 2 };
  return [...lista].sort((a, b) => {
    const anioA = parseInt(a.año, 10);
    const anioB = parseInt(b.año, 10);
    if (anioA !== anioB) return anioA - anioB;
    return (pesos[a.ciclo] ?? 1) - (pesos[b.ciclo] ?? 1);
  });
};

const siguienteSemestreSugerido = (semestresActuales) => {
  if (!semestresActuales || semestresActuales.length === 0) {
    const periodo = obtenerPeriodoActivoLocal();
    const match = periodo.match(/^(\d{4})-(0|I|II)$/);
    if (match) return { año: match[1], ciclo: match[2] };
    return { año: String(new Date().getFullYear()), ciclo: "I" };
  }
  const ordenados = ordenarSemestres(semestresActuales);
  const ultimo = ordenados[ordenados.length - 1];
  const anioNum = parseInt(ultimo.año, 10) || new Date().getFullYear();
  if (ultimo.ciclo === "0") return { año: String(anioNum), ciclo: "I" };
  if (ultimo.ciclo === "I") return { año: String(anioNum), ciclo: "II" };
  return { año: String(anioNum + 1), ciclo: "I" };
};

export default function SimuladorSemestres() {
  const { tema } = useTema();
  const navegar = useNavigate();
  const [cursosAprobadosReales, setCursosAprobadosReales] = useState([]);
  const [semestresSimulados, setSemestresSimulados] = useState([]);
  const [asignacionCursos, setAsignacionCursos] = useState({});
  const [aprobadosSimulacion, setAprobadosSimulacion] = useState([]);
  const [estadoNube, setEstadoNube] = useState("local");

  const [semestreActivoId, setSemestreActivoId] = useState("");
  const [modoVista, setModoVista] = useState("general"); // "general" | "pestana"
  const [mostrarHistorialReal, setMostrarHistorialReal] = useState(false);
  const [toastMensaje, setToastMensaje] = useState(null);
  const [confirmacionModal, setConfirmacionModal] = useState(null);

  // Estado del asistente visual: null | { modo: "crear" } | { modo: "editar_cursos", semestre }
  const [modalAsistente, setModalAsistente] = useState(null);
  const [modalAutoSimulador, setModalAutoSimulador] = useState(false);

  const carreraKey = obtenerCarreraActiva();
  const [planActual, setPlanActual] = useState(() => obtenerPlanPorKey(carreraKey));
  const [electivosActuales, setElectivosActuales] = useState(() => obtenerElectivosPorKey(carreraKey));
  const [metaCarrera, setMetaCarrera] = useState(() => obtenerMetaCarreraPorKey(carreraKey));
  const [crucesFacultad, setCrucesFacultad] = useState({});
  const [notasAuto, setNotasAuto] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(`simulacionNotasAuto_${carreraKey}`) || "{}");
    } catch {
      return {};
    }
  });

  const notificarToast = (texto) => {
    setToastMensaje(texto);
    setTimeout(() => setToastMensaje(null), 4000);
  };

  useEffect(() => {
    let activo = true;
    cargarMallaCompletaDesdeNube(carreraKey).then((res) => {
      if (!activo) return;
      if (Array.isArray(res.plan) && res.plan.length > 0) setPlanActual(res.plan);
      if (Array.isArray(res.electivos)) setElectivosActuales(res.electivos);
      if (res.meta) setMetaCarrera(res.meta);
    });
    return () => {
      activo = false;
    };
  }, [carreraKey]);

  useEffect(() => {
    let activo = true;
    if (!metaCarrera?.facultad || !metaCarrera?.idEscuela) return undefined;
    cargarCrucesFacultad(metaCarrera).then((mapa) => {
      if (activo) setCrucesFacultad(mapa);
    });
    return () => {
      activo = false;
    };
  }, [metaCarrera]);

  const planEstudiosCompleto = useMemo(() => {
    return planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        creditos: c.creditos,
        requisitos: c.requisitos || [],
        reqCreditos: c.reqCreditos || 0,
        ciclo: sem.numeroCiclo
      }))
    );
  }, [planActual]);

  const creditosRealesBase = useMemo(() => {
    const crOblig = planEstudiosCompleto.reduce(
      (acc, c) => acc + (cursosAprobadosReales.includes(c.id) ? (c.creditos || 0) : 0),
      0
    );
    const crElec = electivosActuales.reduce(
      (acc, e) => acc + (cursosAprobadosReales.includes(e.id) ? (e.creditos || 0) : 0),
      0
    );
    return crOblig + crElec;
  }, [planEstudiosCompleto, electivosActuales, cursosAprobadosReales]);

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

  // Métricas globales
  const cursosPendientes = useMemo(
    () => planEstudiosCompleto.filter((curso) => !cursosAprobadosReales.includes(curso.id)),
    [planEstudiosCompleto, cursosAprobadosReales]
  );

  const cursosSinAsignar = useMemo(
    () => cursosPendientes.filter((c) => !asignacionCursos[c.id]),
    [cursosPendientes, asignacionCursos]
  );

  const cursosPlanificadosCount = cursosPendientes.length - cursosSinAsignar.length;

  const porcentajeCobertura = useMemo(() => {
    const total = planEstudiosCompleto.length || 1;
    return Math.min(100, Math.round(((cursosAprobadosReales.length + cursosPlanificadosCount) / total) * 100));
  }, [planEstudiosCompleto.length, cursosAprobadosReales.length, cursosPlanificadosCount]);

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

  const sugerido = useMemo(() => siguienteSemestreSugerido(semestresSimulados), [semestresSimulados]);

  // Confirmar creación desde el asistente (semestre + cursos elegidos en un solo paso)
  const manejarConfirmarCrearSemestre = (nuevoSemestre, cursosElegidos) => {
    const actualizados = ordenarSemestres([...semestresSimulados, nuevoSemestre]);
    const nuevaAsig = { ...asignacionCursos };
    const nuevosAprob = [...aprobadosSimulacion];

    cursosElegidos.forEach((cursoId) => {
      nuevaAsig[cursoId] = nuevoSemestre.id;
      if (!nuevosAprob.includes(cursoId)) nuevosAprob.push(cursoId);
    });

    setSemestresSimulados(actualizados);
    setAsignacionCursos(nuevaAsig);
    setAprobadosSimulacion(nuevosAprob);
    setSemestreActivoId(nuevoSemestre.id);
    setModalAsistente(null);
    guardarSimulacion(actualizados, nuevaAsig, nuevosAprob);
  };

  // Confirmar actualización de cursos (y límite de créditos) de un semestre existente
  const manejarConfirmarCursosSemestre = (idSemestre, cursosElegidos, nuevoLimite) => {
    const nuevaAsig = { ...asignacionCursos };
    let nuevosAprob = [...aprobadosSimulacion];

    Object.keys(nuevaAsig).forEach((cursoId) => {
      if (nuevaAsig[cursoId] === idSemestre && !cursosElegidos.includes(cursoId)) {
        delete nuevaAsig[cursoId];
        nuevosAprob = nuevosAprob.filter((id) => id !== cursoId);
      }
    });

    cursosElegidos.forEach((cursoId) => {
      nuevaAsig[cursoId] = idSemestre;
      if (!nuevosAprob.includes(cursoId)) nuevosAprob.push(cursoId);
    });

    const semestresActualizados =
      typeof nuevoLimite === "number"
        ? semestresSimulados.map((s) =>
            s.id === idSemestre ? { ...s, limiteCreditos: nuevoLimite } : s
          )
        : semestresSimulados;

    setSemestresSimulados(semestresActualizados);
    setAsignacionCursos(nuevaAsig);
    setAprobadosSimulacion(nuevosAprob);
    setModalAsistente(null);
    guardarSimulacion(semestresActualizados, nuevaAsig, nuevosAprob);
  };

  // Conteo de cursos del plan actual que tienen apertura con paridad contraria en otra escuela de la misma facultad
  const cantidadCursosConCruce = useMemo(() => {
    return planEstudiosCompleto.filter((c) => {
      const entry = crucesFacultad[c.id];
      if (!entry) return false;
      const listaContraria = c.ciclo % 2 === 1 ? entry.par : entry.impar;
      return Array.isArray(listaContraria) && listaContraria.length > 0;
    }).length;
  }, [planEstudiosCompleto, crucesFacultad]);

  // Ejecutar motor automático UNP (I = Impar, II = Par, Verano = 1 curso prioritario + cruces de facultad)
  const manejarGenerarAutoSimulacion = (opciones) => {
    const resultado = generarProyeccionAutomatica({
      planEstudiosCompleto,
      cursosAprobadosReales,
      creditosRealesBase,
      semestresBase: semestresSimulados,
      asignacionBase: asignacionCursos,
      aprobadosBase: aprobadosSimulacion,
      opciones,
      crucesFacultad
    });

    setModalAutoSimulador(false);

    if (resultado.semestres.length === 0) {
      notificarToast("No se encontraron cursos habilitados para proyectar.");
      return;
    }

    const nuevasNotas = opciones.reemplazarActual
      ? resultado.notasAuto
      : { ...notasAuto, ...resultado.notasAuto };

    setSemestresSimulados(resultado.semestres);
    setAsignacionCursos(resultado.asignacion);
    setAprobadosSimulacion(resultado.aprobados);
    setNotasAuto(nuevasNotas);
    localStorage.setItem(`simulacionNotasAuto_${carreraKey}`, JSON.stringify(nuevasNotas));
    setSemestreActivoId(resultado.semestres[0]?.id || "");
    guardarSimulacion(resultado.semestres, resultado.asignacion, resultado.aprobados);

    const { regulares, veranos, crucesUsados, egreso } = resultado.resumen;
    const partes = [`${regulares} ciclos regulares`];
    if (veranos > 0) partes.push(`${veranos} verano${veranos > 1 ? "s" : ""}`);
    if (crucesUsados > 0) partes.push(`${crucesUsados} en otra escuela`);

    notificarToast(
      resultado.restantesCount === 0
        ? `Proyección lista (${partes.join(" · ")}) · Egreso est.: ${egreso}`
        : `Proyectado (${partes.join(" · ")}) · Quedan ${resultado.restantesCount} cursos pendientes.`
    );
  };

  // Validar si un curso cumple TODOS sus prerrequisitos y reqCreditos con la Malla REAL del estudiante
  const cursoHabilitadoEnMallaReal = (curso) => {
    if (!curso) return false;
    if (cursosAprobadosReales.includes(curso.id)) return false;
    if (curso.reqCreditos > 0 && creditosRealesBase < curso.reqCreditos) return false;
    return (curso.requisitos || []).every((reqId) => cursosAprobadosReales.includes(reqId));
  };

  // Puente directo: enviar un semestre simulado al Horario de Matrícula (solo si cumple Malla REAL)
  const manejarEnviarAlHorario = async (semestre) => {
    const cursosDelSem = obtenerCursosDeSemestre(semestre.id);
    if (cursosDelSem.length === 0) return;

    const cursosBloqueadosReales = cursosDelSem.filter((c) => !cursoHabilitadoEnMallaReal(c));
    if (cursosBloqueadosReales.length > 0) {
      notificarToast(
        `No puedes enviar ${semestre.id} al Horario: ${cursosBloqueadosReales.length} ${
          cursosBloqueadosReales.length === 1 ? "curso aún requiere" : "cursos aún requieren"
        } aprobar prerrequisitos en tu Malla Curricular real.`
      );
      return;
    }

    const storageKey = `horario_semestres_${carreraKey}`;
    let horariosExistentes = {};
    try {
      horariosExistentes = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch {
      horariosExistentes = {};
    }

    const previo = horariosExistentes[semestre.id] || { cursos: [], detalles: {} };
    const todosLosGrupos = Object.keys(informacionGrupos);
    const detallesNuevos = {};
    const gruposUsados = new Set();

    // Conservar grupo/aula/docente si el curso ya existía en ese semestre del horario
    cursosDelSem.forEach((c) => {
      const detPrev = previo.detalles?.[c.id];
      if (detPrev?.grupo && !gruposUsados.has(detPrev.grupo)) {
        detallesNuevos[c.id] = detPrev;
        gruposUsados.add(detPrev.grupo);
      } else {
        const libre = todosLosGrupos.find((g) => !gruposUsados.has(g)) || "grupo01";
        detallesNuevos[c.id] = {
          grupo: libre,
          aula: detPrev?.aula || "Aula por definir",
          docente: detPrev?.docente || ""
        };
        gruposUsados.add(libre);
      }
    });

    const idsCursos = cursosDelSem.map((c) => c.id);
    const nuevosHorarios = {
      ...horariosExistentes,
      [semestre.id]: { cursos: idsCursos, detalles: detallesNuevos }
    };

    localStorage.setItem(storageKey, JSON.stringify(nuevosHorarios));

    let listaSem = ["2026-I", "2026-II", "2027-I", "2027-II"];
    try {
      const guardada = JSON.parse(localStorage.getItem(`semestres_lista_${carreraKey}`) || "[]");
      if (Array.isArray(guardada) && guardada.length > 0) listaSem = guardada;
    } catch { /* noop */ }
    if (!listaSem.includes(semestre.id)) {
      listaSem = [...listaSem, semestre.id];
      localStorage.setItem(`semestres_lista_${carreraKey}`, JSON.stringify(listaSem));
    }

    const idEstudiante = obtenerIdentificadorEstudiante();
    if (idEstudiante) {
      try {
        await supabase.from("estudiante_horarios").upsert(
          {
            codigo_universitario: idEstudiante,
            carrera: carreraKey,
            semestre: semestre.id,
            cursos: idsCursos,
            detalles: detallesNuevos,
            updated_at: new Date().toISOString()
          },
          { onConflict: "codigo_universitario, carrera, semestre" }
        );
      } catch (e) {
        console.warn("Aviso al enviar semestre a horario nube:", e);
      }
    }

    navegar(`/estudiante/horario?semestre=${encodeURIComponent(semestre.id)}`);
  };

  const ejecutarEliminarSemestre = (idSemestre) => {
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

  const solicitarEliminarSemestre = (idSemestre) => {
    const idx = semestresSimulados.findIndex((s) => s.id === idSemestre);
    if (idx === -1) return;
    const posteriores = semestresSimulados.length - 1 - idx;
    setConfirmacionModal({
      titulo: `¿Eliminar semestre ${idSemestre}?`,
      descripcion:
        posteriores > 0
          ? `También se eliminarán ${posteriores} ${posteriores === 1 ? "semestre posterior" : "semestres posteriores"} para mantener la coherencia de prerrequisitos.`
          : "Los cursos asignados a este semestre volverán a quedar pendientes por planificar.",
      textoConfirmar: "Eliminar",
      variante: "danger",
      accion: () => ejecutarEliminarSemestre(idSemestre)
    });
  };

  const quitarCursoDeSemestre = (cursoId) => {
    const nuevaAsig = { ...asignacionCursos };
    delete nuevaAsig[cursoId];
    const nuevosAprob = aprobadosSimulacion.filter((id) => id !== cursoId);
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
    setConfirmacionModal({
      titulo: "¿Limpiar toda la simulación?",
      descripcion: "Se borrarán todos los semestres proyectados y sus asignaciones. Tus cursos aprobados reales no se verán afectados.",
      textoConfirmar: "Limpiar todo",
      variante: "danger",
      accion: () => {
        setSemestresSimulados([]);
        setAsignacionCursos({});
        setAprobadosSimulacion([]);
        setNotasAuto({});
        localStorage.removeItem(`simulacionNotasAuto_${carreraKey}`);
        setSemestreActivoId("");
        guardarSimulacion([], {}, []);
        notificarToast("Simulación restablecida.");
      }
    });
  };

  const obtenerCursosDeSemestre = (idSemestre) =>
    planEstudiosCompleto.filter((curso) => asignacionCursos[curso.id] === idSemestre);

  const validarPrerrequisitosCurso = (curso, idSemestreActual) => {
    const idxActual = semestresSimulados.findIndex((s) => s.id === idSemestreActual);
    const idsPrevios = semestresSimulados.slice(0, idxActual).map((s) => s.id);

    if (curso.reqCreditos > 0) {
      const crSimPrevios = planEstudiosCompleto.reduce((acc, c) => {
        if (cursosAprobadosReales.includes(c.id)) return acc;
        const semC = asignacionCursos[c.id];
        if (semC && idsPrevios.includes(semC) && aprobadosSimulacion.includes(c.id)) {
          return acc + (c.creditos || 0);
        }
        return acc;
      }, 0);
      if (creditosRealesBase + crSimPrevios < curso.reqCreditos) return false;
    }

    if (!curso.requisitos || curso.requisitos.length === 0) return true;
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

  const isDark = tema === "dark";
  const cardBg = "liquid-glass";
  const subBg = "liquid-glass-subtle";

  return (
    <div className="space-y-3 sm:space-y-4">
      {toastMensaje && (
        <div className="fixed top-16 right-4 z-50 px-3.5 py-2.5 bg-emerald-600 text-white rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-100 shrink-0" />
          <span>{toastMensaje}</span>
        </div>
      )}

      {/* Cabecera Editorial + Proyección de Egreso */}
      <div className={`rounded-2xl border p-3.5 sm:p-5 space-y-3 ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Planificador Académico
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
            <h1 className={`text-base sm:text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Simulador de Semestres
            </h1>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {cursosPendientes.length > 0 && (
              <button
                type="button"
                onClick={() => setModalAutoSimulador(true)}
                title="Simulador Automático UNP: Semestre I (Impar), Semestre II (Par) y Verano (1 curso crítico)"
                className={`flex-1 sm:flex-none px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  isDark
                    ? "bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25"
                    : "bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Simulador Automático</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setModalAsistente({ modo: "crear" })}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Semestre</span>
            </button>

            {semestresSimulados.length > 0 && (
              <button
                type="button"
                onClick={limpiarTodo}
                className="p-2 rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer transition-colors"
                title="Limpiar simulación"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* 3 KPIs + Barra de Progreso hasta Egreso */}
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <div className={`p-2.5 rounded-xl border ${subBg}`}>
              <span className="text-[10px] font-semibold text-slate-400 block">Por asignar</span>
              <span className={`text-xs sm:text-sm font-extrabold font-mono ${isDark ? "text-white" : "text-slate-900"}`}>
                {cursosSinAsignar.length} <span className="text-[10px] font-normal text-slate-400">cursos</span>
              </span>
            </div>
            <div className={`p-2.5 rounded-xl border ${subBg}`}>
              <span className="text-[10px] font-semibold text-slate-400 block">Planificados</span>
              <span className={`text-xs sm:text-sm font-extrabold font-mono ${isDark ? "text-white" : "text-slate-900"}`}>
                {cursosPlanificadosCount} <span className="text-[10px] font-normal text-slate-400">en {semestresSimulados.length}</span>
              </span>
            </div>
            <div className={`p-2.5 rounded-xl border ${subBg}`}>
              <span className="text-[10px] font-semibold text-slate-400 block">Egreso est.</span>
              <span className={`text-xs sm:text-sm font-extrabold font-mono flex items-center gap-1 truncate ${
                egresoEstimado !== "Por definir" ? "text-emerald-500" : isDark ? "text-slate-300" : "text-slate-700"
              }`}>
                <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{egresoEstimado}</span>
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] font-semibold">
              <span className="text-slate-400">Cobertura total de malla (reales + planificados)</span>
              <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{porcentajeCobertura}%</span>
            </div>
            <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-200"}`}>
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${porcentajeCobertura}%` }}
              />
            </div>
          </div>
        </div>

        {/* Selector de Vista: Vista General (Todos juntos) | Por Semestre */}
        {semestresSimulados.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className={`inline-grid grid-cols-2 p-1 rounded-xl border w-full sm:w-auto ${subBg}`}>
              <button
                type="button"
                onClick={() => setModoVista("general")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  modoVista === "general"
                    ? "bg-blue-700 text-white"
                    : isDark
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
                    : isDark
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
                  isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mostrarHistorialReal
                  ? `Ocultar aprobados (${cursosAprobadosRealesDetalle.length})`
                  : `Aprobados reales (${cursosAprobadosRealesDetalle.length})`}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pestañas Horizontales (solo en modo Por Semestre) */}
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
                onClick={() => setSemestreActivoId(sem.id)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                  activo
                    ? "bg-blue-700 border-blue-700 text-white"
                    : isDark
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

      {/* Estado Vacío Atractivo y Directo */}
      {semestresSimulados.length === 0 ? (
        <div className={`p-6 sm:p-8 rounded-2xl border text-center space-y-4 ${cardBg}`}>
          <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border ${
            isDark ? "bg-blue-600/15 border-blue-500/30 text-blue-400" : "bg-blue-50 border-blue-200 text-blue-700"
          }`}>
            <Calendar className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className={`text-base font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Diseña tu ruta semestre a semestre
            </h2>
            <p className={`text-xs leading-relaxed ${isDark ? "text-slate-400" : "text-slate-500"}`}>
              Crea tu primer periodo ({sugerido.año}-{sugerido.ciclo}) y selecciona a tu ritmo los cursos habilitados de tus {cursosPendientes.length} asignaturas pendientes.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {cursosPendientes.length > 0 && (
              <button
                type="button"
                onClick={() => setModalAutoSimulador(true)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-md shadow-amber-600/20"
              >
                <Sparkles className="w-4 h-4" />
                <span>Simulador Automático UNP</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setModalAsistente({ modo: "crear" })}
              className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Crear Semestre {sugerido.año}-{sugerido.ciclo}</span>
            </button>
            <Link
              to="/estudiante/malla"
              className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 transition-colors ${subBg} ${
                isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-900"
              }`}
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
            const cursosPendientesEnMallaReal = cursosDeEsteSemestre.filter((c) => !cursoHabilitadoEnMallaReal(c));
            const habilitadoParaHorarioReal =
              cursosDeEsteSemestre.length > 0 && cursosPendientesEnMallaReal.length === 0;

            return (
              <div key={semestre.id} className={`rounded-2xl border overflow-hidden flex flex-col ${cardBg}`}>
                {/* Cabecera Semestre + Barra de Créditos */}
                <div className={`px-3.5 py-3 border-b ${isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"} space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 font-mono text-[11px] font-extrabold ${
                        semestre.ciclo === "0"
                          ? isDark ? "bg-amber-500/20 text-amber-300" : "bg-amber-100 text-amber-800"
                          : isDark ? "bg-blue-500/15 text-blue-400" : "bg-blue-100 text-blue-700"
                      }`}>
                        {semestre.ciclo === "0" ? <Sun className="w-3.5 h-3.5" /> : semestre.ciclo}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs sm:text-sm font-extrabold font-mono leading-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                            {semestre.id}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                            semestre.ciclo === "0"
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                              : semestre.ciclo === "I"
                                ? "bg-blue-500/12 text-blue-600 dark:text-blue-300"
                                : "bg-violet-500/12 text-violet-600 dark:text-violet-300"
                          }`}>
                            {semestre.ciclo === "0" ? "Verano" : semestre.ciclo === "I" ? "Impar" : "Par"}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {cursosDeEsteSemestre.length} {cursosDeEsteSemestre.length === 1 ? "curso" : "cursos"} ·{" "}
                          <span className={excedido ? "text-rose-500 font-bold" : "text-blue-600 dark:text-blue-400 font-bold"}>
                            {totalCreditos}/{semestre.limiteCreditos} CR
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {cursosDeEsteSemestre.length > 0 && (
                        <button
                          type="button"
                          onClick={() => manejarEnviarAlHorario(semestre)}
                          title={
                            habilitadoParaHorarioReal
                              ? `Enviar los ${cursosDeEsteSemestre.length} cursos de ${semestre.id} a tu Horario de Matrícula`
                              : `Bloqueado: aprueba primero los prerrequisitos en tu Malla Curricular real (${cursosPendientesEnMallaReal.length} pendientes)`
                          }
                          className={`px-2 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                            habilitadoParaHorarioReal
                              ? isDark
                                ? "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              : isDark
                                ? "bg-white/[0.05] text-slate-500 hover:text-slate-300"
                                : "bg-slate-200/70 text-slate-500 hover:text-slate-700"
                          }`}
                        >
                          {habilitadoParaHorarioReal ? (
                            <>
                              <Calendar className="w-3 h-3" />
                              <span className="hidden sm:inline">Horario</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </>
                          ) : (
                            <>
                              <Lock className="w-3 h-3" />
                              <span className="hidden sm:inline">Horario</span>
                            </>
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalAsistente({ modo: "editar_cursos", semestre })}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                          isDark
                            ? "bg-blue-600/15 text-blue-400 hover:bg-blue-600/25"
                            : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Cursos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => solicitarEliminarSemestre(semestre.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                        title="Eliminar desde este semestre"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-200"}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${excedido ? "bg-rose-500" : "bg-blue-600"}`}
                      style={{ width: `${pctCr}%` }}
                    />
                  </div>
                </div>

                {/* Lista de Cursos Asignados */}
                <div className="p-2.5 sm:p-3 space-y-1.5 flex-1">
                  {cursosDeEsteSemestre.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <BookOpen className="w-5 h-5 mx-auto text-slate-400 opacity-60" />
                      <p className="text-xs text-slate-400">Sin cursos asignados todavía.</p>
                      <button
                        type="button"
                        onClick={() => setModalAsistente({ modo: "editar_cursos", semestre })}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        + Elegir cursos
                      </button>
                    </div>
                  ) : (
                    cursosDeEsteSemestre.map((curso) => {
                      const aprobado = aprobadosSimulacion.includes(curso.id);
                      const reqOk = validarPrerrequisitosCurso(curso, semestre.id);
                      const notaCurso = notasAuto[curso.id];
                      const esParidadContraria =
                        (semestre.ciclo === "I" && curso.ciclo % 2 === 0) ||
                        (semestre.ciclo === "II" && curso.ciclo % 2 === 1);
                      const cruceDetectado = esParidadContraria
                        ? (semestre.ciclo === "I"
                            ? crucesFacultad[curso.id]?.impar?.[0]
                            : crucesFacultad[curso.id]?.par?.[0])
                        : null;

                      return (
                        <div
                          key={curso.id}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                            aprobado
                              ? isDark
                                ? "bg-emerald-500/10 border-emerald-500/25"
                                : "bg-emerald-50/70 border-emerald-200"
                              : subBg
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleAprobadoSimulacion(curso.id)}
                            className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              aprobado
                                ? "bg-emerald-600 border-emerald-600 text-white"
                                : "border-slate-500/50"
                            }`}
                            title="Marcar aprobado en simulación"
                          >
                            {aprobado && <Check className="w-3 h-3" />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className={`text-xs font-semibold leading-snug ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                              {curso.nombre}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400 mt-0.5">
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

                            {semestre.ciclo === "0" && notaCurso?.tipo === "verano" && (
                              <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[9.5px] font-bold">
                                <Sun className="w-2.5 h-2.5 shrink-0" />
                                <span>{notaCurso.motivo}</span>
                              </div>
                            )}

                            {esParidadContraria && (cruceDetectado || notaCurso?.tipo === "cruce") && (
                              <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 text-[9.5px] font-bold">
                                <Building2 className="w-2.5 h-2.5 shrink-0" />
                                <span>
                                  Libre en {cruceDetectado?.escuela || notaCurso?.escuela} (C-{ROMANOS[cruceDetectado?.ciclo || notaCurso?.cicloOtro] || cruceDetectado?.ciclo})
                                </span>
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => quitarCursoDeSemestre(curso.id)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 shrink-0 cursor-pointer transition-colors"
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

          {/* Tarjeta rápida al final de Vista General para encadenar el siguiente semestre */}
          {modoVista === "general" && cursosSinAsignar.length > 0 && (
            <button
              type="button"
              onClick={() => setModalAsistente({ modo: "crear" })}
              className={`min-h-[150px] rounded-2xl border-2 border-dashed p-5 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-colors ${
                isDark
                  ? "border-white/15 bg-[#121722]/40 hover:border-blue-500/50 hover:bg-blue-600/5 text-slate-300"
                  : "border-slate-300 bg-white/60 hover:border-blue-500 hover:bg-blue-50/50 text-slate-700"
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                isDark ? "bg-blue-600/15 text-blue-400" : "bg-blue-100 text-blue-700"
              }`}>
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold">
                  Añadir Semestre {sugerido.año}-{sugerido.ciclo}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Quedan {cursosSinAsignar.length} cursos por planificar
                </div>
              </div>
            </button>
          )}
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

      {/* Asistente Visual de Creación / Selección de Cursos */}
      {modalAsistente && (
        <ModalCreadorSemestre
          tema={tema}
          modo={modalAsistente.modo}
          semestreEditando={modalAsistente.semestre || null}
          semestresExistentes={semestresSimulados}
          anioInicial={sugerido.año}
          cicloInicial={sugerido.ciclo}
          cursosPendientes={cursosPendientes}
          asignacionCursos={asignacionCursos}
          cursosAprobadosReales={cursosAprobadosReales}
          creditosRealesBase={creditosRealesBase}
          aprobadosSimulacion={aprobadosSimulacion}
          planEstudiosCompleto={planEstudiosCompleto}
          onConfirmarCrear={manejarConfirmarCrearSemestre}
          onConfirmarCursos={manejarConfirmarCursosSemestre}
          onCerrar={() => setModalAsistente(null)}
        />
      )}

      {/* Modal de Configuración del Simulador Automático UNP */}
      {modalAutoSimulador && (
        <ModalAutoSimulador
          tema={tema}
          sugerido={sugerido}
          tieneSimulacionPrevia={semestresSimulados.length > 0}
          cantidadCursosConCruce={cantidadCursosConCruce}
          onGenerar={manejarGenerarAutoSimulacion}
          onCerrar={() => setModalAutoSimulador(false)}
        />
      )}

      <ModalConfirmacion
        abierto={Boolean(confirmacionModal)}
        tema={tema}
        titulo={confirmacionModal?.titulo}
        descripcion={confirmacionModal?.descripcion}
        textoConfirmar={confirmacionModal?.textoConfirmar}
        variante={confirmacionModal?.variante || "danger"}
        onConfirmar={() => {
          const fn = confirmacionModal?.accion;
          setConfirmacionModal(null);
          fn?.();
        }}
        onCancelar={() => setConfirmacionModal(null)}
      />
    </div>
  );
}
