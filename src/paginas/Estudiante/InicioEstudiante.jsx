import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTema } from "../../contexto/ContextoTema";
import {
  Award,
  BookOpen,
  Calendar,
  Layers,
  ArrowUpRight,
  BookMarked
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
  obtenerPeriodoActivoLocal,
  cargarConfiguracionSistemaGlobal
} from "../../lib/sesion";

const NOMBRES_CICLO = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"];

export default function InicioEstudiante() {
  const { tema } = useTema();
  const [cursosAprobados, setCursosAprobados] = useState([]);
  const [cursosInscritos, setCursosInscritos] = useState([]);
  const [periodoActivo, setPeriodoActivo] = useState(() => obtenerPeriodoActivoLocal());

  const carreraKey = obtenerCarreraActiva();
  const [planActual, setPlanActual] = useState(() => obtenerPlanPorKey(carreraKey));
  const [electivosActuales, setElectivosActuales] = useState(() => obtenerElectivosPorKey(carreraKey));
  const [metaCarrera, setMetaCarrera] = useState(() => obtenerMetaCarreraPorKey(carreraKey));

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

  const nombreCarrera = metaCarrera
    ? `${metaCarrera.siglaFacultad ? `${metaCarrera.siglaFacultad} · ` : ""}${metaCarrera.nombre.toUpperCase()}${metaCarrera.planCodigo ? ` · PLAN ${metaCarrera.planCodigo}` : ""}`
    : "INGENIERÍA INFORMÁTICA · UNP";

  const obtenerSaludoHora = () => {
    const hora = new Date().getHours();
    if (hora >= 5 && hora < 12) return { texto: "¡Buenos días", icono: "☀️" };
    if (hora >= 12 && hora < 19) return { texto: "¡Buenas tardes", icono: "🌤️" };
    return { texto: "¡Buenas noches", icono: "🌙" };
  };

  const saludo = obtenerSaludoHora();


  const planEstudiosCompleto = useMemo(() => {
    return planActual.flatMap((sem) =>
      sem.cursos.map((c) => ({
        id: c.id,
        nombre: c.nombre,
        creditos: c.creditos,
        ciclo: sem.numeroCiclo
      }))
    );
  }, [planActual]);

  const mapaNombresCursos = useMemo(() => {
    const mapa = {};
    planEstudiosCompleto.forEach((c) => { mapa[c.id] = c.nombre; });
    electivosActuales.forEach((e) => { mapa[e.id] = e.nombre; });
    return mapa;
  }, [planEstudiosCompleto, electivosActuales]);

  const totalCreditosPlan = useMemo(() => {
    return planEstudiosCompleto.reduce((acc, c) => acc + c.creditos, 0);
  }, [planEstudiosCompleto]);

  const totalCursosPlan = planEstudiosCompleto.length;

  useEffect(() => {
    const cargarDatosInicio = async () => {
      const storageKeyAprobados = `cursosAprobados_${carreraKey}`;
      let aprobadosLocal = [];
      try {
        aprobadosLocal = JSON.parse(localStorage.getItem(storageKeyAprobados) || localStorage.getItem("cursosAprobados") || "[]");
      } catch {
        aprobadosLocal = [];
      }
      setCursosAprobados(aprobadosLocal);

      const configGlobal = await cargarConfiguracionSistemaGlobal();
      const periodo = configGlobal?.periodo_activo || obtenerPeriodoActivoLocal();
      setPeriodoActivo(periodo);

      // Leer horario guardado localmente (clave actual horario_semestres_ y legacy matriculas_)
      let horariosLocal = {};
      try {
        horariosLocal = JSON.parse(
          localStorage.getItem(`horario_semestres_${carreraKey}`) ||
          localStorage.getItem(`matriculas_${carreraKey}`) ||
          localStorage.getItem("matriculasPorSemestre") ||
          "{}"
        );
      } catch {
        horariosLocal = {};
      }
      const inscritosLocal =
        horariosLocal[periodo]?.cursos ||
        Object.values(horariosLocal).find((h) => Array.isArray(h?.cursos) && h.cursos.length > 0)?.cursos ||
        JSON.parse(localStorage.getItem("cursosInscritos") || "[]");
      setCursosInscritos(inscritosLocal);

      const idEstudiante = obtenerIdentificadorEstudiante();
      if (!idEstudiante) return;

      // Sincronizar cursos aprobados y horarios desde Supabase
      try {
        const [{ data: aprobadosBD }, { data: horariosBD }] = await Promise.all([
          supabase
            .from("estudiante_cursos_aprobados")
            .select("curso_id")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey),
          supabase
            .from("estudiante_horarios")
            .select("semestre, cursos, detalles")
            .eq("codigo_universitario", idEstudiante)
            .eq("carrera", carreraKey)
        ]);

        if (aprobadosBD && aprobadosBD.length > 0) {
          const ids = aprobadosBD.map((r) => r.curso_id);
          setCursosAprobados(ids);
          localStorage.setItem(storageKeyAprobados, JSON.stringify(ids));
          localStorage.setItem("cursosAprobados", JSON.stringify(ids));
        }

        if (horariosBD && horariosBD.length > 0) {
          const mapaCloud = {};
          horariosBD.forEach((row) => {
            mapaCloud[row.semestre] = {
              cursos: row.cursos || [],
              detalles: row.detalles || {}
            };
          });
          localStorage.setItem(`horario_semestres_${carreraKey}`, JSON.stringify(mapaCloud));
          const cursosDelPeriodo =
            mapaCloud[periodo]?.cursos ||
            horariosBD.find((row) => Array.isArray(row.cursos) && row.cursos.length > 0)?.cursos ||
            [];
          setCursosInscritos(cursosDelPeriodo);
        }
      } catch (e) {
        console.warn("Fallback local en InicioEstudiante:", e);
      }
    };

    cargarDatosInicio();
  }, [carreraKey]);

  const creditosObligatoriosAprobados = planEstudiosCompleto
    .filter((c) => cursosAprobados.includes(c.id))
    .reduce((acc, c) => acc + c.creditos, 0);

  const creditosElectivosAprobados = electivosActuales
    .filter((e) => cursosAprobados.includes(e.id))
    .reduce((acc, e) => acc + (e.creditos || 0), 0);

  const totalElectivosAprobados = electivosActuales.filter((e) =>
    cursosAprobados.includes(e.id)
  ).length;

  const creditosAprobados = creditosObligatoriosAprobados + creditosElectivosAprobados;

  const totalObligatoriosAprobados = planEstudiosCompleto.filter((c) =>
    cursosAprobados.includes(c.id)
  ).length;
  const porcentajeObligatorios = Math.round((totalObligatoriosAprobados / (totalCursosPlan || 1)) * 100);
  const porcentajeObligatoriosCR = Math.min(100, Math.round((creditosObligatoriosAprobados / (totalCreditosPlan || 1)) * 100));

  const calcularCicloEstimado = () => {
    if (totalObligatoriosAprobados === 0) return "Ciclo I";
    const maxCiclo = Math.max(metaCarrera?.duracionCiclos || 10, planActual.length || 10);
    for (let c = 1; c <= maxCiclo; c++) {
      const obligatoriosDelCiclo = planEstudiosCompleto.filter(
        (curso) => curso.ciclo === c
      );
      if (obligatoriosDelCiclo.length === 0) continue;
      const tienePendiente = obligatoriosDelCiclo.some(
        (curso) => !cursosAprobados.includes(curso.id)
      );
      if (tienePendiente) {
        return `Ciclo ${NOMBRES_CICLO[c - 1] || c}`;
      }
    }
    return `Ciclo ${NOMBRES_CICLO[maxCiclo - 1] || maxCiclo} (Egreso)`;
  };

  const nombreCiclo = calcularCicloEstimado();
  const porcentajeProgreso = Math.min(
    100,
    Math.round((creditosAprobados / (totalCreditosPlan || 205)) * 100)
  );

  const nombreEstudiante = localStorage.getItem("nombreEstudiante")
    ? localStorage.getItem("nombreEstudiante").split(" ")[0]
    : "Estudiante";

  return (
    <div className="space-y-3 sm:space-y-4">

      {/* Cabecera Compacta y Editorial */}
      <div className="rounded-2xl liquid-glass p-3.5 sm:p-5 transition-colors">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-0.5">
              <span>{nombreCarrera}</span>
              <span className="text-slate-400">·</span>
              <span className={tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}>Periodo {periodoActivo}</span>
            </div>
            <h1 className={`text-lg sm:text-2xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {saludo.texto}, {nombreEstudiante}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <Link
              to="/estudiante/malla"
              className={`flex-1 sm:flex-none px-3.5 py-2 rounded-xl liquid-glass-subtle font-bold text-xs flex items-center justify-center space-x-1.5 transition-all active:scale-95 ${
                tema === 'dark' ? 'text-slate-100 hover:bg-white/10' : 'text-slate-800 hover:bg-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-blue-500" />
              <span>Mi Malla</span>
            </Link>
            <Link
              to="/estudiante/horario"
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition-all active:scale-95 shadow-md shadow-blue-600/25"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Mi Horario</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Tarjetas de Métricas Resumen (KPIs) - Compactas para evitar scroll en iPhone */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        
        {/* Créditos Aprobados */}
        <div className="p-2.5 sm:p-4 rounded-xl liquid-glass flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className={`text-[10px] sm:text-xs font-semibold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} truncate`}>
              Créditos
            </span>
            <Award className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          </div>

          <div className="mt-1.5 space-y-1.5">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline space-x-0.5">
                <span className={`text-base sm:text-2xl font-extrabold font-mono tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>{creditosAprobados}</span>
                <span className={`text-[10px] sm:text-xs font-mono ${tema === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>/{totalCreditosPlan}</span>
              </div>
              <span className="text-blue-600 dark:text-blue-400 font-bold text-[10px] sm:text-xs font-mono">{porcentajeProgreso}%</span>
            </div>

            <div className={`w-full ${tema === 'dark' ? 'bg-white/10' : 'bg-slate-200/80'} h-1.5 rounded-full overflow-hidden`}>
              <div
                className="bg-gradient-to-r from-blue-600 to-sky-400 h-full rounded-full transition-all duration-500"
                style={{ width: `${porcentajeProgreso}%` }}
              />
            </div>
          </div>
        </div>

        {/* Cursos Aprobados */}
        <div className="p-2.5 sm:p-4 rounded-xl liquid-glass flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className={`text-[10px] sm:text-xs font-semibold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} truncate`}>
              Cursos
            </span>
            <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          </div>

          <div className="mt-1.5 space-y-1.5">
            <div className="flex items-baseline justify-between">
              <div className="flex items-baseline space-x-0.5">
                <span className={`text-base sm:text-2xl font-extrabold font-mono tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>{totalObligatoriosAprobados}</span>
                <span className={`text-[10px] sm:text-xs font-mono ${tema === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>/{totalCursosPlan}</span>
              </div>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold text-[10px] sm:text-xs font-mono">{porcentajeObligatorios}%</span>
            </div>

            <div className={`w-full ${tema === 'dark' ? 'bg-white/10' : 'bg-slate-200/80'} h-1.5 rounded-full overflow-hidden`}>
              <div className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500" style={{ width: `${porcentajeObligatorios}%` }} />
            </div>
          </div>
        </div>

        {/* Ciclo Estimado */}
        <div className="p-2.5 sm:p-4 rounded-xl liquid-glass flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <span className={`text-[10px] sm:text-xs font-semibold ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} truncate`}>
              Ciclo Est.
            </span>
            <Layers className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          </div>

          <div className="mt-1.5 flex items-baseline justify-between gap-1">
            <span className={`text-sm sm:text-2xl font-extrabold font-mono tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'} truncate`}>{nombreCiclo.replace("Ciclo ", "C-")}</span>
            <span className={`font-mono font-semibold text-[9px] sm:text-[10px] ${
              tema === 'dark' ? 'text-slate-400' : 'text-slate-500'
            }`}>
              {periodoActivo}
            </span>
          </div>
        </div>

      </div>

      {/* Desglose de Créditos Obligatorios vs. Electivos */}
      <div className={`grid ${electivosActuales.length > 0 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"} gap-2 sm:gap-3`}>
        <div className="px-3.5 py-2.5 rounded-xl liquid-glass flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
              <span className={`text-[11px] font-bold ${tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                Créditos Obligatorios
              </span>
            </div>
            <div className={`text-[10px] font-mono mt-0.5 ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              {totalObligatoriosAprobados}/{totalCursosPlan} cursos aprobados
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className={`text-xs sm:text-sm font-extrabold font-mono ${tema === 'dark' ? 'text-blue-300' : 'text-blue-700'}`}>
              {creditosObligatoriosAprobados}/{totalCreditosPlan} CR
            </div>
            <div className="text-[10px] font-mono font-bold text-blue-500">
              {porcentajeObligatoriosCR}%
            </div>
          </div>
        </div>

        {electivosActuales.length > 0 && (
          <Link
            to="/estudiante/malla"
            className="px-3.5 py-2.5 rounded-xl liquid-glass flex items-center justify-between gap-3 hover:border-violet-400/50 transition-colors"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                <span className={`text-[11px] font-bold ${tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
                  Créditos Electivos
                </span>
              </div>
              <div className={`text-[10px] font-mono mt-0.5 ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                {totalElectivosAprobados} de {electivosActuales.length} electivos aprobados
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className={`text-xs sm:text-sm font-extrabold font-mono ${tema === 'dark' ? 'text-violet-300' : 'text-violet-700'}`}>
                {creditosElectivosAprobados} CR
              </div>
              <div className="text-[10px] font-mono font-semibold text-violet-500">
                Ver malla →
              </div>
            </div>
          </Link>
        )}
      </div>

      {/* Cursos Matriculados en el Semestre */}
      <div className="p-3.5 sm:p-5 rounded-2xl liquid-glass space-y-3">
            
            <div className={`flex items-center justify-between border-b ${
              tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'
            } pb-2.5`}>
              <div className="flex items-center space-x-2">
                <BookMarked className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div>
                  <h2 className={`text-sm font-bold ${tema === 'dark' ? 'text-white' : 'text-slate-900'} tracking-tight`}>
                    Asignaturas {periodoActivo}
                  </h2>
                  <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    {cursosInscritos.length} cursos en horario
                  </p>
                </div>
              </div>

              <Link
                to="/estudiante/horario"
                className={`inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                  tema === 'dark'
                    ? 'bg-[#161c29] text-blue-400 border-white/10 hover:bg-slate-800'
                    : 'bg-slate-50 text-blue-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>Ver Horario</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Lista de Cursos Inscritos */}
            {cursosInscritos.length === 0 ? (
              <div className={`py-6 px-4 rounded-xl border border-dashed text-center space-y-2 ${
                tema === 'dark' ? 'border-white/10 bg-[#0b0e14]/60' : 'border-slate-200 bg-slate-50'
              }`}>
                <p className={`text-xs font-medium ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Aún no has organizado cursos en tu horario para {periodoActivo}.
                </p>
                <Link
                  to="/estudiante/horario"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" /> Organizar ahora
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {cursosInscritos.map((codigoCurso) => {
                  const infoCurso = planEstudiosCompleto.find((c) => c.id === codigoCurso) || { creditos: 4, ciclo: 4, nombre: codigoCurso };
                  const nombreCurso = infoCurso.nombre || mapaNombresCursos[codigoCurso] || codigoCurso;

                  return (
                    <div
                      key={codigoCurso}
                      className={`p-3 rounded-xl liquid-glass-subtle transition-colors flex flex-col justify-between space-y-1.5 ${
                        tema === 'dark' ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${
                          tema === 'dark'
                            ? 'bg-blue-500/15 text-blue-400'
                            : 'bg-blue-50 text-blue-700'
                        }`}>
                          {codigoCurso}
                        </span>
                        <span className={`text-[10px] font-mono ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                          {infoCurso.creditos} CR · C-{NOMBRES_CICLO[(infoCurso.ciclo || 4) - 1]}
                        </span>
                      </div>

                      <h3 className={`text-xs font-semibold line-clamp-1 ${
                        tema === 'dark' ? 'text-slate-100' : 'text-slate-900'
                      }`}>
                        {nombreCurso}
                      </h3>
                    </div>
                  );
                })}
              </div>
            )}

      </div>

    </div>
  );
}
