import React, { useState, useEffect, useMemo } from "react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import {
  obtenerIdentificadorEstudiante,
  obtenerPeriodoActivoLocal,
  cargarConfiguracionSistemaGlobal
} from "../../lib/sesion";
import {
  Calendar,
  BookOpen,
  Printer,
  Grid,
  List,
  Layers,
  Check,
  Copy,
  Plus,
  CloudCheck,
  Cloud,
  AlertCircle
} from "lucide-react";
import { obtenerPlanEstudiosActual } from "../../datos/planesEstudio";
import {
  DIAS_SEMANA,
  informacionGrupos,
  estructuraHorarioClases,
  paletaColoresNuevos
} from "../../componentes/horario/datosHorario";
import {
  VistaGrillaSemanal,
  VistaAgendaDia,
  VistaTarjetasCursos
} from "../../componentes/horario/VistasHorario";
import {
  ModalOrganizarSemestre,
  ModalCrearSemestre,
  FormularioEdicionCursoModal
} from "../../componentes/horario/ModalesHorario";

export default function HorarioMatricula() {
  const { tema } = useTema();

  const periodoInicial = obtenerPeriodoActivoLocal();
  const [semestres, setSemestres] = useState(() => {
    const base = ["2026-I", "2026-II", "2027-I", "2027-II"];
    return base.includes(periodoInicial) ? base : [periodoInicial, ...base];
  });
  const [semestreVista, setSemestreVista] = useState(periodoInicial);

  const [horariosPorSemestre, setHorariosPorSemestre] = useState({});
  const [aprobados, setAprobados] = useState([]);

  const [modoVista, setModoVista] = useState("grilla"); // "grilla" | "agenda" | "tarjetas"
  const [cursoResaltado, setCursoResaltado] = useState(null);
  const [modalEditarCurso, setModalEditarCurso] = useState(null);
  const [modalOrganizarSemestre, setModalOrganizarSemestre] = useState(false);
  const [modalCrearSemestre, setModalCrearSemestre] = useState(false);
  const [nuevoSemestreInput, setNuevoSemestreInput] = useState("");

  const [diaFiltroAgenda, setDiaFiltroAgenda] = useState("Lunes");
  const [ocultarHorasVacias] = useState(true);
  const [mensajeCopiado, setMensajeCopiado] = useState(false);
  const [guardandoEnCloud, setGuardandoEnCloud] = useState(false);
  const [mensajeNotificacion, setMensajeNotificacion] = useState(null);
  const [matriculaAbierta, setMatriculaAbierta] = useState(
    () => localStorage.getItem("unpMatriculaAbierta") !== "false"
  );

  const carreraKey = (localStorage.getItem("carreraActiva") || "").toLowerCase().includes("contab") ? "contabilidad" : "informatica";
  const planActual = useMemo(() => obtenerPlanEstudiosActual(), []);

  const todosLosCursos = useMemo(() => {
    return planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        ...c,
        cicloNombre: sem.ciclo,
        numeroCiclo: sem.numeroCiclo
      }))
    );
  }, [planActual]);

  const mapaCursos = useMemo(() => {
    const mapa = {};
    todosLosCursos.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [todosLosCursos]);

  const diaHoyIndex = new Date().getDay();
  const diaHoyNombre = diaHoyIndex >= 1 && diaHoyIndex <= 5 ? DIAS_SEMANA[diaHoyIndex - 1] : null;

  // ── CARGAR DATOS DESDE SUPABASE & LOCALSTORAGE ──
  useEffect(() => {
    const cargarHorarios = async () => {
      const idEstudiante = obtenerIdentificadorEstudiante();
      const storageKey = `horario_semestres_${carreraKey}`;

      const configGlobal = await cargarConfiguracionSistemaGlobal();
      const periodoGlobal = configGlobal?.periodo_activo || obtenerPeriodoActivoLocal();
      setSemestreVista((prev) => prev || periodoGlobal);
      if (typeof configGlobal?.matricula_abierta === "boolean") {
        setMatriculaAbierta(configGlobal.matricula_abierta);
      }

      const aprobadosGuardados = localStorage.getItem(`cursosAprobados_${carreraKey}`) || localStorage.getItem("cursosAprobados");
      if (aprobadosGuardados) {
        try { setAprobados(JSON.parse(aprobadosGuardados)); } catch { /* noop */ }
      }

      if (idEstudiante) {
        try {
          const { data: dataAprobados } = await supabase
            .from("estudiante_cursos_aprobados")
            .select("curso_id")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey);

          if (dataAprobados && dataAprobados.length > 0) {
            const idsAprobadosBD = dataAprobados.map((r) => r.curso_id);
            setAprobados(idsAprobadosBD);
            localStorage.setItem(`cursosAprobados_${carreraKey}`, JSON.stringify(idsAprobadosBD));
            localStorage.setItem("cursosAprobados", JSON.stringify(idsAprobadosBD));
          }
        } catch (e) {
          console.warn("Supabase aprobados fallback local", e);
        }
      }

      let listaBaseSemestres = ["2026-I", "2026-II", "2027-I", "2027-II"];
      if (!listaBaseSemestres.includes(periodoGlobal)) {
        listaBaseSemestres = [periodoGlobal, ...listaBaseSemestres];
      }
      const semestresGuardados = localStorage.getItem(`semestres_lista_${carreraKey}`);
      if (semestresGuardados) {
        try {
          const parsedLista = JSON.parse(semestresGuardados);
          if (Array.isArray(parsedLista) && parsedLista.length > 0) {
            listaBaseSemestres = parsedLista.includes(periodoGlobal)
              ? parsedLista
              : [periodoGlobal, ...parsedLista];
          }
        } catch { /* noop */ }
      }
      setSemestres(listaBaseSemestres);

      if (idEstudiante) {
        try {
          const { data } = await supabase
            .from("estudiante_horarios")
            .select("semestre, cursos, detalles")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey);

          if (data && data.length > 0) {
            const mapaCloud = {};
            const semestresEncontrados = new Set(listaBaseSemestres);

            data.forEach((row) => {
              mapaCloud[row.semestre] = {
                cursos: row.cursos || [],
                detalles: row.detalles || {}
              };
              semestresEncontrados.add(row.semestre);
            });

            setHorariosPorSemestre(mapaCloud);
            setSemestres(Array.from(semestresEncontrados));
            localStorage.setItem(storageKey, JSON.stringify(mapaCloud));
            return;
          }
        } catch (e) {
          console.warn("Supabase horarios fallback local", e);
        }
      }

      const localData = localStorage.getItem(storageKey) || localStorage.getItem(`matriculas_${carreraKey}`);
      if (localData) {
        try {
          const parsed = JSON.parse(localData);
          const mapaMigrado = {};
          Object.keys(parsed).forEach((sem) => {
            const item = parsed[sem];
            if (item.cursos) {
              const detalles = item.detalles || {};
              if (item.grupos && Object.keys(detalles).length === 0) {
                Object.keys(item.grupos).forEach((cId) => {
                  detalles[cId] = { grupo: item.grupos[cId], aula: "Aula por definir", docente: "" };
                });
              }
              mapaMigrado[sem] = { cursos: item.cursos, detalles };
            }
          });
          setHorariosPorSemestre(mapaMigrado);
        } catch {
          setHorariosPorSemestre({});
        }
      }
    };

    cargarHorarios();
  }, [carreraKey]);

  const datosSemestreActual = useMemo(() => {
    const semData = horariosPorSemestre[semestreVista] || { cursos: [], detalles: {} };
    const gruposUsados = new Set();
    const todosLosGrupos = Object.keys(informacionGrupos);
    const detallesSanitizados = { ...semData.detalles };

    (semData.cursos || []).forEach((cursoId) => {
      const d = detallesSanitizados[cursoId] || { grupo: "grupo01", aula: "Aula por definir", docente: "" };
      if (!d.grupo || gruposUsados.has(d.grupo)) {
        const libre = todosLosGrupos.find((g) => !gruposUsados.has(g)) || "grupo01";
        detallesSanitizados[cursoId] = { ...d, grupo: libre };
        gruposUsados.add(libre);
      } else {
        gruposUsados.add(d.grupo);
      }
    });

    return {
      cursos: semData.cursos || [],
      detalles: detallesSanitizados
    };
  }, [horariosPorSemestre, semestreVista]);

  const gruposOcupadosEnSemestre = useMemo(() => {
    const mapa = {};
    if (!datosSemestreActual.cursos || !datosSemestreActual.detalles) return mapa;
    datosSemestreActual.cursos.forEach((cursoId) => {
      const d = datosSemestreActual.detalles[cursoId];
      if (d && d.grupo) {
        mapa[d.grupo] = cursoId;
      }
    });
    return mapa;
  }, [datosSemestreActual]);

  const obtenerPrimerGrupoDisponible = (detallesExistentes = {}) => {
    const gruposUsados = new Set(
      Object.values(detallesExistentes).map((d) => d?.grupo).filter(Boolean)
    );
    const todosLosGrupos = Object.keys(informacionGrupos);
    return todosLosGrupos.find((g) => !gruposUsados.has(g)) || "grupo01";
  };

  const mapaGrupoActual = useMemo(() => {
    if (!datosSemestreActual.cursos || !datosSemestreActual.detalles) return {};
    const mapa = {};
    datosSemestreActual.cursos.forEach((cursoId, indice) => {
      const detalle = datosSemestreActual.detalles[cursoId];
      if (detalle && detalle.grupo) {
        const codigoGrupo = detalle.grupo;
        const estilo = paletaColoresNuevos[indice % paletaColoresNuevos.length];
        mapa[codigoGrupo] = {
          cursoId,
          nombre: mapaCursos[cursoId]?.nombre || cursoId,
          grupo: codigoGrupo,
          aula: detalle.aula || "Por Asignar",
          docente: detalle.docente || "",
          infoGrupo: informacionGrupos[codigoGrupo] || { etiqueta: codigoGrupo, horario: "07:00 - 08:40", diasTexto: "Lun · Mar" },
          estilo
        };
      }
    });
    return mapa;
  }, [datosSemestreActual, mapaCursos]);

  const tieneDatos = Object.keys(mapaGrupoActual).length > 0;

  const cursosParaOrganizar = useMemo(() => {
    return todosLosCursos
      .filter((c) => {
        const noAprobado = !aprobados.includes(c.id);
        const requisitosCumplidos = c.requisitos.every((reqId) => aprobados.includes(reqId));
        return noAprobado && requisitosCumplidos;
      })
      .map((c) => ({ ...c, estado: "disponible" }));
  }, [todosLosCursos, aprobados]);

  const mostrarToast = (texto) => {
    setMensajeNotificacion(texto);
    setTimeout(() => setMensajeNotificacion(null), 3500);
  };

  const guardarHorarioSemestre = async (nuevosHorarios, listaSemestres = semestres) => {
    setHorariosPorSemestre(nuevosHorarios);
    setSemestres(listaSemestres);

    const storageKey = `horario_semestres_${carreraKey}`;
    localStorage.setItem(storageKey, JSON.stringify(nuevosHorarios));
    localStorage.setItem(`semestres_lista_${carreraKey}`, JSON.stringify(listaSemestres));

    let codigoUni = obtenerIdentificadorEstudiante() || localStorage.getItem("session_cloud_id");
    if (!codigoUni) {
      codigoUni = "GUEST_" + Math.random().toString(36).substring(2, 10);
      localStorage.setItem("session_cloud_id", codigoUni);
    }

    setGuardandoEnCloud(true);
    try {
      const datosSemestre = nuevosHorarios[semestreVista] || { cursos: [], detalles: {} };
      const payload = {
        codigo_universitario: codigoUni,
        carrera: carreraKey,
        semestre: semestreVista,
        cursos: datosSemestre.cursos,
        detalles: datosSemestre.detalles,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from("estudiante_horarios")
        .upsert(payload, { onConflict: "codigo_universitario, carrera, semestre" });

      if (error) {
        console.warn("Aviso guardado en la nube:", error.message);
        mostrarToast("Horario guardado localmente (sin conexión a la nube).");
      } else {
        mostrarToast("Horario guardado y sincronizado en la nube.");
      }
    } catch (e) {
      console.warn("Excepción guardado en la nube:", e);
      mostrarToast("Horario guardado localmente (sin conexión a la nube).");
    } finally {
      setGuardandoEnCloud(false);
    }
  };

  const manejarCrearSemestre = (e) => {
    e.preventDefault();
    if (!nuevoSemestreInput.trim()) return;
    const nombreNormalizado = nuevoSemestreInput.trim().toUpperCase();
    if (!semestres.includes(nombreNormalizado)) {
      const nuevaLista = [...semestres, nombreNormalizado];
      setSemestres(nuevaLista);
      setSemestreVista(nombreNormalizado);
      guardarHorarioSemestre(horariosPorSemestre, nuevaLista);
    }
    setNuevoSemestreInput("");
    setModalCrearSemestre(false);
  };

  const guardarEdicionCurso = (cursoId, grupo, aula, docente) => {
    const ocupanteId = gruposOcupadosEnSemestre[grupo];
    if (ocupanteId && ocupanteId !== cursoId) {
      const nombreOcupante = mapaCursos[ocupanteId]?.nombre || ocupanteId;
      mostrarToast(`El grupo ya está asignado a: ${nombreOcupante}`);
      return;
    }

    const cursosActuales = datosSemestreActual.cursos.includes(cursoId)
      ? datosSemestreActual.cursos
      : [...datosSemestreActual.cursos, cursoId];

    const nuevosDetalles = {
      ...datosSemestreActual.detalles,
      [cursoId]: {
        grupo: grupo || "grupo01",
        aula: aula || "Aula por definir",
        docente: docente || ""
      }
    };

    guardarHorarioSemestre({
      ...horariosPorSemestre,
      [semestreVista]: { cursos: cursosActuales, detalles: nuevosDetalles }
    });
    setModalEditarCurso(null);
  };

  const eliminarCursoDeSemestre = (cursoId) => {
    const nuevosCursos = datosSemestreActual.cursos.filter((id) => id !== cursoId);
    const nuevosDetalles = { ...datosSemestreActual.detalles };
    delete nuevosDetalles[cursoId];

    guardarHorarioSemestre({
      ...horariosPorSemestre,
      [semestreVista]: { cursos: nuevosCursos, detalles: nuevosDetalles }
    });
    setModalEditarCurso(null);
  };

  const toggleCursoEnSemestre = (cursoId) => {
    const yaInscrito = datosSemestreActual.cursos.includes(cursoId);
    let nuevosCursos = [];
    let nuevosDetalles = { ...datosSemestreActual.detalles };

    if (yaInscrito) {
      nuevosCursos = datosSemestreActual.cursos.filter((id) => id !== cursoId);
      delete nuevosDetalles[cursoId];
    } else {
      nuevosCursos = [...datosSemestreActual.cursos, cursoId];
      const grupoLibre = obtenerPrimerGrupoDisponible(nuevosDetalles);
      nuevosDetalles[cursoId] = {
        grupo: grupoLibre,
        aula: "Aula por definir",
        docente: ""
      };
    }

    guardarHorarioSemestre({
      ...horariosPorSemestre,
      [semestreVista]: { cursos: nuevosCursos, detalles: nuevosDetalles }
    });
  };

  const estructuraHorarioFiltrada = useMemo(() => {
    if (!ocultarHorasVacias || !tieneDatos) return estructuraHorarioClases;

    const bloquesConClase = new Set();
    estructuraHorarioClases.forEach((fila) => {
      if (fila.tipoFila === "clase") {
        const tieneClase = Boolean(
          mapaGrupoActual[fila.diaLunes] ||
          mapaGrupoActual[fila.diaMartes] ||
          mapaGrupoActual[fila.diaMiercolesPrimeraHora] ||
          mapaGrupoActual[fila.diaMiercolesSegundaHora] ||
          mapaGrupoActual[fila.diaJueves] ||
          mapaGrupoActual[fila.diaViernes]
        );
        if (tieneClase) bloquesConClase.add(fila.identificadorFila);
      }
    });

    if (bloquesConClase.size === 0) return estructuraHorarioClases;

    const filasFiltradas = [];
    estructuraHorarioClases.forEach((fila, idx) => {
      if (fila.tipoFila === "clase") {
        if (bloquesConClase.has(fila.identificadorFila)) filasFiltradas.push(fila);
      } else {
        let tieneClaseAntes = false;
        for (let i = idx - 1; i >= 0; i--) {
          if (estructuraHorarioClases[i].tipoFila === "clase") {
            if (bloquesConClase.has(estructuraHorarioClases[i].identificadorFila)) tieneClaseAntes = true;
            break;
          }
        }
        let tieneClaseDespues = false;
        for (let i = idx + 1; i < estructuraHorarioClases.length; i++) {
          if (estructuraHorarioClases[i].tipoFila === "clase") {
            if (bloquesConClase.has(estructuraHorarioClases[i].identificadorFila)) tieneClaseDespues = true;
            break;
          }
        }
        if (tieneClaseAntes && tieneClaseDespues) filasFiltradas.push(fila);
      }
    });

    return filasFiltradas.length > 0 ? filasFiltradas : estructuraHorarioClases;
  }, [ocultarHorasVacias, mapaGrupoActual, tieneDatos]);

  const bloquesPorDiaAgenda = useMemo(() => {
    const mapaAgenda = { Lunes: [], Martes: [], Miércoles: [], Jueves: [], Viernes: [] };
    estructuraHorarioFiltrada.forEach((fila) => {
      if (fila.tipoFila === "clase") {
        if (mapaGrupoActual[fila.diaLunes]) mapaAgenda.Lunes.push({ hora: fila.rangoHorario, curso: mapaGrupoActual[fila.diaLunes] });
        if (mapaGrupoActual[fila.diaMartes]) mapaAgenda.Martes.push({ hora: fila.rangoHorario, curso: mapaGrupoActual[fila.diaMartes] });
        if (mapaGrupoActual[fila.diaMiercolesPrimeraHora]) mapaAgenda.Miércoles.push({ hora: `${fila.primeraHoraPedagogica} (1ra Hora)`, curso: mapaGrupoActual[fila.diaMiercolesPrimeraHora] });
        if (mapaGrupoActual[fila.diaMiercolesSegundaHora]) mapaAgenda.Miércoles.push({ hora: `${fila.segundaHoraPedagogica} (2da Hora)`, curso: mapaGrupoActual[fila.diaMiercolesSegundaHora] });
        if (mapaGrupoActual[fila.diaJueves]) mapaAgenda.Jueves.push({ hora: fila.rangoHorario, curso: mapaGrupoActual[fila.diaJueves] });
        if (mapaGrupoActual[fila.diaViernes]) mapaAgenda.Viernes.push({ hora: fila.rangoHorario, curso: mapaGrupoActual[fila.diaViernes] });
      } else {
        const itemPausa = { hora: fila.unicaHora, esPausa: true, tipo: fila.tipoFila };
        DIAS_SEMANA.forEach((d) => mapaAgenda[d].push(itemPausa));
      }
    });
    return mapaAgenda;
  }, [mapaGrupoActual, estructuraHorarioFiltrada]);

  const manejarCopiarResumen = () => {
    let resumen = `HORARIO ACADÉMICO UNP - SEMESTRE ${semestreVista}\n`;
    resumen += `───────────────────────────────────────────\n`;
    Object.values(mapaGrupoActual).forEach((c) => {
      resumen += `• ${c.nombre} (${c.cursoId})\n  ${c.infoGrupo.etiqueta} | ${c.infoGrupo.horario}\n  Aula: ${c.aula}${c.docente ? ` | Docente: ${c.docente}` : ""}\n\n`;
    });
    navigator.clipboard.writeText(resumen);
    setMensajeCopiado(true);
    setTimeout(() => setMensajeCopiado(false), 3000);
  };

  return (
    <div className="space-y-6">
      {mensajeNotificacion && (
        <div className="fixed top-4 right-4 z-50 p-3.5 bg-emerald-600 text-white rounded-2xl shadow-2xl flex items-center space-x-2 text-xs font-bold animate-fadeIn">
          <CloudCheck className="w-4 h-4 text-emerald-200" />
          <span>{mensajeNotificacion}</span>
        </div>
      )}

      {!matriculaAbierta && (
        <div className={`p-3.5 rounded-2xl border flex items-center space-x-3 text-xs font-bold ${
          tema === 'dark'
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        }`}>
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            El proceso oficial de matrícula figura actualmente cerrado por administración. Puedes seguir consultando, organizando e imprimiendo tu horario de referencia.
          </span>
        </div>
      )}

      {/* Header Principal */}
      <div className={`rounded-2xl border ${
        tema === 'dark' ? 'bg-[#0e1526] border-slate-800 text-white' : 'bg-white border-slate-200 text-slate-900 shadow-sm'
      } p-4 sm:p-5 space-y-3 transition-colors`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <h1 className="text-lg sm:text-2xl font-black tracking-tight flex items-center space-x-2">
                <span>Mi Horario Semestral</span>
                {diaHoyNombre && (
                  <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    Hoy {diaHoyNombre}
                  </span>
                )}
              </h1>
              {guardandoEnCloud && (
                <span className="text-[10px] font-bold text-blue-400 flex items-center space-x-1 animate-pulse">
                  <Cloud className="w-3 h-3" />
                  <span>Sincronizando...</span>
                </span>
              )}
            </div>
            <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              Organiza tus cursos según tu avance académico en la Malla Curricular, asigna grupo, aula y docente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={`flex items-center space-x-1 ${
              tema === 'dark' ? 'bg-[#090e1a] border-slate-800' : 'bg-slate-100 border-slate-200'
            } p-1 rounded-xl border overflow-x-auto`}>
              {semestres.map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemestreVista(sem)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                    semestreVista === sem
                      ? "bg-blue-600 text-white shadow-xs"
                      : tema === 'dark' ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{sem}</span>
                  {horariosPorSemestre[sem]?.cursos?.length > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  )}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setModalCrearSemestre(true)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold text-blue-500 hover:bg-blue-500/10 transition-colors flex items-center space-x-1 cursor-pointer"
                title="Crear nuevo semestre"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModalOrganizarSemestre(true)}
              className="px-4 py-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center space-x-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Organizar Cursos ({semestreVista})</span>
            </button>
          </div>
        </div>

        {tieneDatos && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className={`flex ${tema === 'dark' ? 'bg-[#090e1a] border-slate-800' : 'bg-slate-100 border-slate-200'} p-0.5 rounded-xl border w-full sm:w-auto`}>
              <button
                type="button"
                onClick={() => setModoVista("grilla")}
                className={`flex-1 sm:flex-none px-3.5 py-1 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  modoVista === "grilla" ? "bg-blue-600 text-white shadow-xs" : tema === 'dark' ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Grilla Semanal</span>
              </button>

              <button
                type="button"
                onClick={() => setModoVista("agenda")}
                className={`flex-1 sm:flex-none px-3.5 py-1 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  modoVista === "agenda" ? "bg-blue-600 text-white shadow-xs" : tema === 'dark' ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>Agenda por Día</span>
              </button>

              <button
                type="button"
                onClick={() => setModoVista("tarjetas")}
                className={`flex-1 sm:flex-none px-3.5 py-1 rounded-lg text-xs font-bold transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                  modoVista === "tarjetas" ? "bg-blue-600 text-white shadow-xs" : tema === 'dark' ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Tarjetas</span>
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={manejarCopiarResumen}
                className={`px-3 py-1.5 ${
                  tema === 'dark' ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'
                } text-xs font-bold rounded-xl border transition-colors flex items-center space-x-1.5 cursor-pointer`}
              >
                {mensajeCopiado ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-blue-500" />}
                <span>{mensajeCopiado ? "¡Copiado!" : "Copiar Resumen"}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-800 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 flex items-center space-x-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-sky-400" />
                <span>Imprimir PDF</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {!tieneDatos && (
        <div className={`border ${tema === 'dark' ? 'bg-[#0e1526] border-slate-800' : 'bg-white border-slate-200 shadow-sm'} rounded-2xl p-8 text-center space-y-4`}>
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 mx-auto flex items-center justify-center text-blue-500">
            <Calendar className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className={`text-base font-bold ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              Sin cursos configurados en {semestreVista}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              Selecciona los cursos de tu avance académico según tu Malla Curricular y asigna el grupo, aula y docente.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setModalOrganizarSemestre(true)}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs transition-colors inline-flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Organizar Cursos de {semestreVista}</span>
          </button>
        </div>
      )}

      {tieneDatos && modoVista === "grilla" && (
        <VistaGrillaSemanal
          tema={tema}
          diaHoyNombre={diaHoyNombre}
          estructuraHorarioFiltrada={estructuraHorarioFiltrada}
          mapaGrupoActual={mapaGrupoActual}
          cursoResaltado={cursoResaltado}
          setCursoResaltado={setCursoResaltado}
          onEditarCurso={setModalEditarCurso}
        />
      )}

      {tieneDatos && modoVista === "agenda" && (
        <VistaAgendaDia
          tema={tema}
          diaFiltroAgenda={diaFiltroAgenda}
          setDiaFiltroAgenda={setDiaFiltroAgenda}
          bloquesPorDiaAgenda={bloquesPorDiaAgenda}
          onEditarCurso={setModalEditarCurso}
        />
      )}

      {tieneDatos && modoVista === "tarjetas" && (
        <VistaTarjetasCursos
          mapaGrupoActual={mapaGrupoActual}
          onEditarCurso={setModalEditarCurso}
        />
      )}

      {modalOrganizarSemestre && (
        <ModalOrganizarSemestre
          tema={tema}
          semestreVista={semestreVista}
          cursosParaOrganizar={cursosParaOrganizar}
          datosSemestreActual={datosSemestreActual}
          gruposOcupadosEnSemestre={gruposOcupadosEnSemestre}
          mapaCursos={mapaCursos}
          onToggleCurso={toggleCursoEnSemestre}
          onGuardarEdicion={guardarEdicionCurso}
          onCerrar={() => setModalOrganizarSemestre(false)}
        />
      )}

      {modalEditarCurso && (
        <FormularioEdicionCursoModal
          curso={modalEditarCurso}
          tema={tema}
          gruposOcupadosEnSemestre={gruposOcupadosEnSemestre}
          mapaCursos={mapaCursos}
          onGuardar={(grupo, aula, docente) => guardarEdicionCurso(modalEditarCurso.cursoId, grupo, aula, docente)}
          onEliminar={() => eliminarCursoDeSemestre(modalEditarCurso.cursoId)}
          onCerrar={() => setModalEditarCurso(null)}
        />
      )}

      {modalCrearSemestre && (
        <ModalCrearSemestre
          tema={tema}
          nuevoSemestreInput={nuevoSemestreInput}
          setNuevoSemestreInput={setNuevoSemestreInput}
          onCrear={manejarCrearSemestre}
          onCerrar={() => setModalCrearSemestre(false)}
        />
      )}
    </div>
  );
}
