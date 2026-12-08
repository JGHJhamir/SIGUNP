import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTema } from "../../contexto/ContextoTema";
import {
  Award,
  BookOpen,
  Calendar,
  Layers,
  Info,
  ChevronRight,
  GraduationCap,
  Sliders,
  UserCheck,
  ArrowUpRight,
  BookMarked,
  Calculator
} from "lucide-react";
import { obtenerPlanEstudiosActual, obtenerNombreCarreraActual } from "../../datos/planesEstudio";
import ModalGuiaInteractiva from "../../componentes/ModalGuiaInteractiva";
import CalculadoraPromedioModal from "../../componentes/CalculadoraPromedioModal";
import { supabase } from "../../lib/supabase";
import {
  obtenerCarreraActiva,
  obtenerIdentificadorEstudiante,
  obtenerPeriodoActivoLocal,
  cargarConfiguracionSistemaGlobal
} from "../../lib/sesion";

const NOMBRES_CICLO = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

export default function InicioEstudiante() {
  const { tema } = useTema();
  const [cursosAprobados, setCursosAprobados] = useState([]);
  const [cursosInscritos, setCursosInscritos] = useState([]);
  const [periodoActivo, setPeriodoActivo] = useState(() => obtenerPeriodoActivoLocal());
  const [mostrarGuia, setMostrarGuia] = useState(false);
  const [mostrarCalculadora, setMostrarCalculadora] = useState(false);

  const carreraKey = obtenerCarreraActiva();
  const planActual = obtenerPlanEstudiosActual();
  const nombreCarrera = obtenerNombreCarreraActual();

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
    return mapa;
  }, [planEstudiosCompleto]);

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

  const creditosAprobados = planEstudiosCompleto
    .filter((c) => cursosAprobados.includes(c.id))
    .reduce((acc, c) => acc + c.creditos, 0);

  const totalObligatoriosAprobados = planEstudiosCompleto.filter((c) =>
    cursosAprobados.includes(c.id)
  ).length;
  const porcentajeObligatorios = Math.round((totalObligatoriosAprobados / (totalCursosPlan || 1)) * 100);

  const calcularCicloEstimado = () => {
    if (totalObligatoriosAprobados === 0) return "Ciclo I";
    for (let c = 1; c <= 10; c++) {
      const obligatoriosDelCiclo = planEstudiosCompleto.filter(
        (curso) => curso.ciclo === c
      );
      const tienePendiente = obligatoriosDelCiclo.some(
        (curso) => !cursosAprobados.includes(curso.id)
      );
      if (tienePendiente) {
        return `Ciclo ${NOMBRES_CICLO[c - 1]}`;
      }
    }
    return "Ciclo X (Egreso)";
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
      <div className={`rounded-2xl border p-3.5 sm:p-5 transition-colors ${
        tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
      }`}>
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
            <button
              type="button"
              onClick={() => setMostrarCalculadora(true)}
              className={`flex-1 sm:flex-none px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer transition-colors ${
                tema === 'dark'
                  ? 'bg-[#161c29] border-white/10 text-slate-200 hover:bg-slate-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Calculator className="w-3.5 h-3.5 text-emerald-500" />
              <span>Promedio</span>
            </button>

            <button
              type="button"
              onClick={() => setMostrarGuia(true)}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center space-x-1.5 cursor-pointer transition-colors ${
                tema === 'dark'
                  ? 'bg-[#161c29] border-white/10 text-slate-200 hover:bg-slate-800'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Info className="w-3.5 h-3.5 text-blue-500" />
              <span className="hidden sm:inline">Guía</span>
            </button>

            <Link
              to="/estudiante/horario"
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors"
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
        <div className={`p-2.5 sm:p-4 rounded-xl border flex flex-col justify-between ${
          tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
        }`}>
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

            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} h-1.5 rounded-full overflow-hidden`}>
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-300"
                style={{ width: `${porcentajeProgreso}%` }}
              />
            </div>
          </div>
        </div>

        {/* Cursos Aprobados */}
        <div className={`p-2.5 sm:p-4 rounded-xl border flex flex-col justify-between ${
          tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
        }`}>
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

            <div className={`w-full ${tema === 'dark' ? 'bg-slate-800' : 'bg-slate-200'} h-1.5 rounded-full overflow-hidden`}>
              <div className="bg-emerald-500 h-full rounded-full transition-all duration-300" style={{ width: `${porcentajeObligatorios}%` }} />
            </div>
          </div>
        </div>

        {/* Ciclo Estimado */}
        <div className={`p-2.5 sm:p-4 rounded-xl border flex flex-col justify-between ${
          tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
        }`}>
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

      {/* Grid Principal: Cursos Matriculados + Accesos Rápidos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">

        {/* Columna Izquierda (2/3): Cursos Matriculados en el Semestre */}
        <div className="lg:col-span-2">
          <div className={`p-3.5 sm:p-5 rounded-2xl border space-y-3 ${
            tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
          }`}>
            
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {cursosInscritos.map((codigoCurso) => {
                  const infoCurso = planEstudiosCompleto.find((c) => c.id === codigoCurso) || { creditos: 4, ciclo: 4, nombre: codigoCurso };
                  const nombreCurso = infoCurso.nombre || mapaNombresCursos[codigoCurso] || codigoCurso;

                  return (
                    <div
                      key={codigoCurso}
                      className={`p-3 rounded-xl border transition-colors flex flex-col justify-between space-y-1.5 ${
                        tema === 'dark'
                          ? 'bg-[#0b0e14] border-white/[0.08] text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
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

        {/* Columna Derecha (1/3): Accesos Rápidos Hub (Grid 2x2 compacto en iPhone) */}
        <div>
          <div className={`p-3.5 sm:p-5 rounded-2xl border space-y-2.5 ${
            tema === 'dark' ? 'bg-[#121722] border-white/[0.08]' : 'bg-white border-slate-200'
          }`}>
            
            <h2 className={`text-xs font-bold uppercase tracking-wider ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              Accesos Rápidos
            </h2>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <Link
                to="/estudiante/malla"
                className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/[0.08] hover:border-white/20'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className={`text-xs font-semibold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                    Malla Curricular
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </Link>

              <Link
                to="/estudiante/horario"
                className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/[0.08] hover:border-white/20'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <span className={`text-xs font-semibold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                    Horario Semanal
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </Link>

              <Link
                to="/estudiante/simulador"
                className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/[0.08] hover:border-white/20'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <Sliders className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span className={`text-xs font-semibold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                    Simulador
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </Link>

              <Link
                to="/estudiante/perfil"
                className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl border transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/[0.08] hover:border-white/20'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2.5 min-w-0">
                  <UserCheck className="w-4 h-4 text-slate-500 dark:text-slate-300 shrink-0" />
                  <span className={`text-xs font-semibold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                    Mi Perfil
                  </span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
              </Link>
            </div>

          </div>
        </div>

      </div>

      {/* Modal Guía Interactiva Paso a Paso */}
      <ModalGuiaInteractiva
        abierto={mostrarGuia}
        alCerrar={() => setMostrarGuia(false)}
      />

      {/* Modal Calculadora de Promedio Ponderado UNP */}
      <CalculadoraPromedioModal
        abierto={mostrarCalculadora}
        alCerrar={() => setMostrarCalculadora(false)}
        periodoActivo={periodoActivo}
        carreraKey={carreraKey}
        cursosSemestre={cursosInscritos.map((codigo) => {
          const info = planEstudiosCompleto.find((c) => c.id === codigo);
          return {
            id: codigo,
            nombre: info?.nombre || mapaNombresCursos[codigo] || codigo,
            creditos: info?.creditos || 4
          };
        })}
      />

    </div>
  );
}
