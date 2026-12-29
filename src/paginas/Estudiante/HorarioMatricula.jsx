import React, { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import {
  obtenerCarreraActiva,
  obtenerIdentificadorEstudiante,
  obtenerPeriodoActivoLocal,
  cargarConfiguracionSistemaGlobal
} from "../../lib/sesion";
import {
  Calendar,
  Printer,
  Grid,
  List,
  Layers,
  Check,
  Copy,
  Plus,
  CloudCheck,
  Cloud,
  AlertCircle,
  ImageDown,
  CalendarPlus,
  Eye,
  EyeOff,
  Trash2,
  AlertTriangle
} from "lucide-react";
import ModalConfirmacion from "../../componentes/comunes/ModalConfirmacion";
import {
  obtenerPlanPorKey,
  obtenerElectivosPorKey,
  obtenerMetaCarreraPorKey,
  cargarMallaCompletaDesdeNube
} from "../../datos/planesEstudio";
import {
  exportarHorarioICS,
  exportarHorarioPNG
} from "../../componentes/horario/exportarHorario";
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

const PESO_PERIODO = { "0": 0, I: 1, II: 2, "1": 1, "2": 2 };

function ordenarPeriodosCronologico(lista) {
  const unicos = Array.from(new Set((lista || []).filter(Boolean)));
  return unicos.sort((a, b) => {
    const mA = String(a).trim().toUpperCase().match(/^(\d{4})-(0|I|II|1|2)$/);
    const mB = String(b).trim().toUpperCase().match(/^(\d{4})-(0|I|II|1|2)$/);
    if (mA && mB) {
      const anioDiff = parseInt(mA[1], 10) - parseInt(mB[1], 10);
      if (anioDiff !== 0) return anioDiff;
      return (PESO_PERIODO[mA[2]] ?? 9) - (PESO_PERIODO[mB[2]] ?? 9);
    }
    if (mA) return -1;
    if (mB) return 1;
    return String(a).localeCompare(String(b));
  });
}

export default function HorarioMatricula() {
  const { tema } = useTema();
  const isDark = tema === "dark";
  const [searchParams, setSearchParams] = useSearchParams();
  const semestreQuery = searchParams.get("semestre");

  const periodoInicial = semestreQuery || obtenerPeriodoActivoLocal();
  const [semestres, setSemestres] = useState(() => {
    const base = ["2027-0", "2027-I", "2027-II", "2028-0", "2028-I"];
    return ordenarPeriodosCronologico(base.includes(periodoInicial) ? base : [periodoInicial, ...base]);
  });
  const [semestreVista, setSemestreVista] = useState(periodoInicial);

  const [horariosPorSemestre, setHorariosPorSemestre] = useState({});
  const [aprobados, setAprobados] = useState([]);

  const diaHoyIndex = new Date().getDay();
  const diaHoyNombre = diaHoyIndex >= 1 && diaHoyIndex <= 5 ? DIAS_SEMANA[diaHoyIndex - 1] : null;

  const [modoVista, setModoVista] = useState("grilla"); // "grilla" | "agenda" | "tarjetas"
  const [cursoResaltado, setCursoResaltado] = useState(null);
  const [modalEditarCurso, setModalEditarCurso] = useState(null);
  const [modalOrganizarSemestre, setModalOrganizarSemestre] = useState(false);
  const [modalCrearSemestre, setModalCrearSemestre] = useState(false);
  const [confirmarEliminarSemestre, setConfirmarEliminarSemestre] = useState(false);
  const [nuevoSemestreInput, setNuevoSemestreInput] = useState("");

  const [diaFiltroAgenda, setDiaFiltroAgenda] = useState(() => diaHoyNombre || "Lunes");
  const [ocultarHorasVacias, setOcultarHorasVacias] = useState(true);
  const [mensajeCopiado, setMensajeCopiado] = useState(false);
  const [guardandoEnCloud, setGuardandoEnCloud] = useState(false);
  const [mensajeNotificacion, setMensajeNotificacion] = useState(null);
  const [matriculaAbierta, setMatriculaAbierta] = useState(
    () => localStorage.getItem("unpMatriculaAbierta") !== "false"
  );

  const carreraKey = obtenerCarreraActiva();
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

  const todosLosCursos = useMemo(() => {
    const obligatorios = planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        ...c,
        cicloNombre: sem.ciclo,
        numeroCiclo: sem.numeroCiclo
      }))
    );
    const electivos = electivosActuales.map((e) => ({
      ...e,
      cicloNombre: "Electivos",
      numeroCiclo: e.ciclo || 99
    }));
    return [...obligatorios, ...electivos];
  }, [planActual, electivosActuales]);

  const mapaCursos = useMemo(() => {
    const mapa = {};
    todosLosCursos.forEach((c) => { mapa[c.id] = c; });
    return mapa;
  }, [todosLosCursos]);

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

      let listaBaseSemestres = ["2027-0", "2027-I", "2027-II", "2028-0", "2028-I"];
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
      setSemestres(ordenarPeriodosCronologico(listaBaseSemestres));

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
            setSemestres(ordenarPeriodosCronologico(Array.from(semestresEncontrados)));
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
      if (d && d.grupo) mapa[d.grupo] = cursoId;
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
          creditos: mapaCursos[cursoId]?.creditos || 0,
          grupo: codigoGrupo,
          aula: detalle.aula || "Por Asignar",
          docente: detalle.docente || "",
          infoGrupo: informacionGrupos[codigoGrupo] || { etiqueta: codigoGrupo, horario: "7:00 AM - 8:40 AM", diasTexto: "Lun · Mar" },
          estilo
        };
      }
    });
    return mapa;
  }, [datosSemestreActual, mapaCursos]);

  const cursosEnHorario = Object.values(mapaGrupoActual);
  const tieneDatos = cursosEnHorario.length > 0;
  const totalCreditosHorario = useMemo(
    () => cursosEnHorario.reduce((acc, c) => acc + (c.creditos || 0), 0),
    [cursosEnHorario]
  );

  const totalCreditosAprobados = useMemo(
    () =>
      todosLosCursos.reduce(
        (acc, c) => acc + (aprobados.includes(c.id) ? (c.creditos || 0) : 0),
        0
      ),
    [todosLosCursos, aprobados]
  );

  const cursosParaOrganizar = useMemo(() => {
    return todosLosCursos
      .filter((c) => {
        const noAprobado = !aprobados.includes(c.id);
        const requisitosCumplidos = (c.requisitos || []).every((reqId) => aprobados.includes(reqId));
        const creditosCumplidos = !c.reqCreditos || totalCreditosAprobados >= c.reqCreditos;
        return noAprobado && requisitosCumplidos && creditosCumplidos;
      })
      .map((c) => ({ ...c, estado: "disponible" }));
  }, [todosLosCursos, aprobados, totalCreditosAprobados]);

  // Si llega ?semestre=... desde el Simulador, seleccionarlo y limpiar query param
  useEffect(() => {
    if (!semestreQuery) return;
    setSemestreVista(semestreQuery);
    setSemestres((prev) => (prev.includes(semestreQuery) ? prev : [...prev, semestreQuery]));
    setSearchParams({}, { replace: true });
  }, [semestreQuery, setSearchParams]);

  const mostrarToast = (texto) => {
    setMensajeNotificacion(texto);
    setTimeout(() => setMensajeNotificacion(null), 3200);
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
        mostrarToast("Horario guardado localmente.");
      } else {
        mostrarToast("Horario sincronizado en la nube.");
      }
    } catch (e) {
      console.warn("Excepción guardado en la nube:", e);
      mostrarToast("Horario guardado localmente.");
    } finally {
      setGuardandoEnCloud(false);
    }
  };

  const manejarCrearSemestre = (e) => {
    e.preventDefault();
    if (!nuevoSemestreInput.trim()) return;
    const nombreNormalizado = nuevoSemestreInput.trim().toUpperCase();
    if (!semestres.includes(nombreNormalizado)) {
      const nuevaLista = ordenarPeriodosCronologico([...semestres, nombreNormalizado]);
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
        if (mapaGrupoActual[fila.diaMiercolesPrimeraHora]) mapaAgenda.Miércoles.push({ hora: `${fila.primeraHoraPedagogica}`, curso: mapaGrupoActual[fila.diaMiercolesPrimeraHora] });
        if (mapaGrupoActual[fila.diaMiercolesSegundaHora]) mapaAgenda.Miércoles.push({ hora: `${fila.segundaHoraPedagogica}`, curso: mapaGrupoActual[fila.diaMiercolesSegundaHora] });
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
    cursosEnHorario.forEach((c) => {
      resumen += `• ${c.nombre} (${c.cursoId})\n  ${c.infoGrupo.etiqueta} | ${c.infoGrupo.horario} (${c.infoGrupo.diasTexto})\n  Aula: ${c.aula}${c.docente ? ` | Docente: ${c.docente}` : ""}\n\n`;
    });
    navigator.clipboard.writeText(resumen);
    setMensajeCopiado(true);
    setTimeout(() => setMensajeCopiado(false), 2600);
  };

  const manejarExportarPNG = () => {
    const meta = obtenerMetaCarreraPorKey(carreraKey);
    const nombreCarrera = meta?.nombre || localStorage.getItem("escuelaEstudiante") || "Universidad Nacional de Piura";
    const nombreEstudiante = localStorage.getItem("nombreEstudiante") || "";
    const ok = exportarHorarioPNG({
      semestre: semestreVista,
      nombreCarrera,
      nombreEstudiante,
      isDark,
      estructuraHorarioFiltrada,
      mapaGrupoActual,
      cursosEnHorario,
      totalCreditosHorario
    });
    if (ok) mostrarToast("Horario descargado como imagen PNG HD.");
  };

  const manejarExportarICS = () => {
    const meta = obtenerMetaCarreraPorKey(carreraKey);
    const nombreCarrera = meta?.nombre || localStorage.getItem("escuelaEstudiante") || "Universidad Nacional de Piura";
    const ok = exportarHorarioICS({
      semestre: semestreVista,
      nombreCarrera,
      mapaGrupoActual,
      estructuraHorarioClases
    });
    if (ok) mostrarToast("Archivo .ics descargado (listo para Apple/Google Calendar).");
  };

  const diasLibresCount = useMemo(() => {
    if (!tieneDatos) return 0;
    return DIAS_SEMANA.filter(
      (d) => (bloquesPorDiaAgenda[d] || []).filter((i) => !i.esPausa).length === 0
    ).length;
  }, [bloquesPorDiaAgenda, tieneDatos]);

  const manejarEliminarSemestreActual = async () => {
    setConfirmarEliminarSemestre(false);
    if (semestres.length <= 1) return;
    const semAEliminar = semestreVista;
    const nuevaLista = semestres.filter((s) => s !== semAEliminar);
    const nuevosHorarios = { ...horariosPorSemestre };
    delete nuevosHorarios[semAEliminar];

    setSemestres(nuevaLista);
    setSemestreVista(nuevaLista[0]);
    setHorariosPorSemestre(nuevosHorarios);

    const storageKey = `horario_semestres_${carreraKey}`;
    localStorage.setItem(storageKey, JSON.stringify(nuevosHorarios));
    localStorage.setItem(`semestres_lista_${carreraKey}`, JSON.stringify(nuevaLista));

    const idEstudiante = obtenerIdentificadorEstudiante();
    if (idEstudiante) {
      try {
        await supabase
          .from("estudiante_horarios")
          .delete()
          .eq("codigo_universitario", idEstudiante)
          .eq("carrera", carreraKey)
          .eq("semestre", semAEliminar);
      } catch (e) {
        console.warn("No se pudo eliminar semestre en la nube:", e);
      }
    }
    mostrarToast(`Semestre ${semAEliminar} eliminado.`);
  };

  const cardBg = "liquid-glass";
  const subBg = "liquid-glass-subtle";

  return (
    <div className="space-y-3">
      {mensajeNotificacion && (
        <div className="fixed top-16 right-4 z-50 px-3.5 py-2.5 bg-emerald-600 text-white rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold animate-fadeIn no-print">
          <CloudCheck className="w-4 h-4 text-emerald-100" />
          <span>{mensajeNotificacion}</span>
        </div>
      )}

      {!matriculaAbierta && (
        <div className={`px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold no-print ${
          isDark ? "bg-amber-500/10 border-amber-500/25 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-800"
        }`}>
          <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Matrícula oficial cerrada. Tu horario sigue disponible como referencia.</span>
        </div>
      )}

      {/* Cabecera Compacta en 2 Filas (libera espacio para ver el horario directo en iPhone) */}
      <div className={`rounded-2xl border p-3 sm:p-4 space-y-2.5 no-print ${cardBg}`}>
        {/* Fila 1: Selector de Semestres + Acciones */}
        <div className="flex items-center justify-between gap-2">
          <div className={`flex items-center gap-1 p-1 rounded-xl border overflow-x-auto no-scrollbar min-w-0 flex-1 sm:flex-initial ${subBg}`}>
            {semestres.map((sem) => {
              const activo = semestreVista === sem;
              const tieneCursos = horariosPorSemestre[sem]?.cursos?.length > 0;
              return (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSemestreVista(sem)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                    activo
                      ? "bg-blue-700 text-white"
                      : isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span>{sem}</span>
                  {tieneCursos && (
                    <span className={`w-1.5 h-1.5 rounded-full ${activo ? "bg-emerald-300" : "bg-emerald-500"}`} />
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setModalCrearSemestre(true)}
              className="px-2 py-1 rounded-lg text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 shrink-0 flex items-center cursor-pointer"
              title="Crear nuevo semestre"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setModalOrganizarSemestre(true)}
              className="h-8 px-3 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cursos</span>
            </button>

            {tieneDatos && (
              <>
                <button
                  type="button"
                  onClick={manejarExportarPNG}
                  title="Descargar horario como imagen PNG HD"
                  className={`h-8 px-2 sm:px-2.5 rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition-colors text-[11px] font-bold ${subBg} ${
                    isDark ? "text-sky-300 hover:text-white hover:border-sky-400/50" : "text-blue-700 hover:text-blue-900 hover:border-blue-400"
                  }`}
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">PNG</span>
                </button>
                <button
                  type="button"
                  onClick={manejarExportarICS}
                  title="Exportar a Apple / Google Calendar (.ics)"
                  className={`h-8 px-2 sm:px-2.5 rounded-xl border flex items-center justify-center gap-1 cursor-pointer transition-colors text-[11px] font-bold ${subBg} ${
                    isDark ? "text-emerald-300 hover:text-white hover:border-emerald-400/50" : "text-emerald-700 hover:text-emerald-900 hover:border-emerald-400"
                  }`}
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">.ICS</span>
                </button>
                <button
                  type="button"
                  onClick={manejarCopiarResumen}
                  title="Copiar resumen"
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${subBg} ${
                    mensajeCopiado ? "text-emerald-500 border-emerald-500/40" : isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {mensajeCopiado ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Imprimir PDF"
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${subBg} ${
                    isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Fila 2: Conmutador de Vistas (1 sola línea) + Resumen compacto */}
        {tieneDatos && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className={`grid grid-cols-3 p-1 rounded-xl border w-full sm:w-auto ${subBg}`}>
              {[
                { id: "grilla", etiqueta: "Semana", icono: Grid },
                { id: "agenda", etiqueta: "Por Día", icono: List },
                { id: "tarjetas", etiqueta: "Cursos", icono: Layers }
              ].map((v) => {
                const Icono = v.icono;
                const activo = modoVista === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setModoVista(v.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      activo
                        ? "bg-blue-700 text-white"
                        : isDark ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icono className="w-3.5 h-3.5" />
                    <span>{v.etiqueta}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 text-[11px]">
              <span className="font-mono font-semibold text-slate-400">
                {cursosEnHorario.length} cursos ·{" "}
                <strong className={totalCreditosHorario > 22 ? "text-amber-500" : isDark ? "text-slate-200" : "text-slate-700"}>
                  {totalCreditosHorario} CR
                </strong>
                {diasLibresCount > 0 && ` · ${diasLibresCount} ${diasLibresCount === 1 ? "día libre" : "días libres"}`}
              </span>
              {totalCreditosHorario > 22 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-500 font-bold text-[10px] inline-flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> &gt;22 CR
                </span>
              )}
              {modoVista === "grilla" && (
                <button
                  type="button"
                  onClick={() => setOcultarHorasVacias((prev) => !prev)}
                  title={ocultarHorasVacias ? "Mostrar todas las franjas horarias (07:00–21:00)" : "Ocultar horas sin clases"}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${subBg} ${
                    isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {ocultarHorasVacias ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{ocultarHorasVacias ? "Compacta" : "Completa"}</span>
                </button>
              )}
              {semestres.length > 1 && (
                <button
                  type="button"
                  onClick={() => setConfirmarEliminarSemestre(true)}
                  title={`Eliminar semestre ${semestreVista}`}
                  className="p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              {diaHoyNombre && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                  Hoy {diaHoyNombre}
                </span>
              )}
              {guardandoEnCloud && (
                <span className="text-[10px] font-semibold text-blue-500 flex items-center gap-1">
                  <Cloud className="w-3 h-3 animate-pulse" /> Guardando...
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Estado Vacío */}
      {!tieneDatos && (
        <div className={`border rounded-2xl p-6 sm:p-8 text-center space-y-3.5 ${cardBg}`}>
          <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border ${
            isDark ? "bg-blue-600/15 border-blue-500/30 text-blue-400" : "bg-blue-50 border-blue-200 text-blue-700"
          }`}>
            <Calendar className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className={`text-sm sm:text-base font-extrabold ${isDark ? "text-white" : "text-slate-900"}`}>
              Sin cursos en {semestreVista}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Agrega tus asignaturas habilitadas y asigna su grupo, aula y docente.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOrganizarSemestre(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Agregar cursos a {semestreVista}</span>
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
          diaHoyNombre={diaHoyNombre}
          diaFiltroAgenda={diaFiltroAgenda}
          setDiaFiltroAgenda={setDiaFiltroAgenda}
          bloquesPorDiaAgenda={bloquesPorDiaAgenda}
          onEditarCurso={setModalEditarCurso}
        />
      )}

      {tieneDatos && modoVista === "tarjetas" && (
        <VistaTarjetasCursos
          tema={tema}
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

      <ModalConfirmacion
        abierto={confirmarEliminarSemestre}
        tema={tema}
        titulo={`¿Eliminar el semestre ${semestreVista}?`}
        descripcion="Se eliminarán los cursos y horarios guardados para este periodo en este dispositivo y en la nube."
        textoConfirmar="Eliminar semestre"
        textoCancelar="Cancelar"
        variante="danger"
        onConfirmar={manejarEliminarSemestreActual}
        onCancelar={() => setConfirmarEliminarSemestre(false)}
      />
    </div>
  );
}
