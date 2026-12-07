import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Users,
  BookOpenCheck,
  GraduationCap,
  Calendar,
  ArrowUpRight,
  Activity,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  Database,
  Layers,
  Clock,
  RefreshCw
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import {
  ESTRUCTURA_FACULTADES_DISPONIBLES,
  CARRERAS_DISPONIBLES
} from "../../datos/planesEstudio";
import { cargarConfiguracionSistemaGlobal } from "../../lib/sesion";

function formatearTiempoRelativo(fechaIso) {
  if (!fechaIso) return "Reciente";
  const diffMs = Date.now() - new Date(fechaIso).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "Hace instantes";
  if (min < 60) return `Hace ${min} min`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `Hace ${hrs} h`;
  const dias = Math.floor(hrs / 24);
  return `Hace ${dias} d`;
}

export default function InicioAdmin() {
  const { tema } = useTema();

  const usuarioNombre = localStorage.getItem("nombreEstudiante") || "Administrador UNP";

  const [cargando, setCargando] = useState(true);
  const [conexionOk, setConexionOk] = useState(true);
  const [totalUsuarios, setTotalUsuarios] = useState(0);
  const [totalAprobados, setTotalAprobados] = useState(0);
  const [totalHorarios, setTotalHorarios] = useState(0);
  const [periodoActivo, setPeriodoActivo] = useState("2026-II");
  const [matriculaAbierta, setMatriculaAbierta] = useState(true);
  const [actividadesRecientes, setActividadesRecientes] = useState([]);

  const metricasPlan = useMemo(() => {
    const totalFacultades = ESTRUCTURA_FACULTADES_DISPONIBLES.length;
    const totalEscuelas = ESTRUCTURA_FACULTADES_DISPONIBLES.reduce(
      (acc, f) => acc + f.escuelas.length,
      0
    );
    const escuelasHabilitadas = ESTRUCTURA_FACULTADES_DISPONIBLES.reduce(
      (acc, f) => acc + f.escuelas.filter((e) => e.disponible).length,
      0
    );
    const totalCursos = CARRERAS_DISPONIBLES.reduce(
      (acc, c) => acc + c.plan.reduce((s, sem) => s + sem.cursos.length, 0),
      0
    );
    return { totalFacultades, totalEscuelas, escuelasHabilitadas, totalCursos };
  }, []);

  const cargarResumenReal = async () => {
    setCargando(true);
    try {
      const [
        resEstudiantes,
        resAprobados,
        resHorarios,
        resAuditoria,
        configGlobal
      ] = await Promise.all([
        supabase.from("estudiantes").select("id", { count: "exact", head: true }),
        supabase.from("estudiante_cursos_aprobados").select("id", { count: "exact", head: true }),
        supabase.from("estudiante_horarios").select("id", { count: "exact", head: true }),
        supabase
          .from("auditoria_sistema")
          .select("id, evento, detalle, tipo, usuario, created_at")
          .order("created_at", { ascending: false })
          .limit(5),
        cargarConfiguracionSistemaGlobal()
      ]);

      const hayError = Boolean(resEstudiantes.error);
      setConexionOk(!hayError);
      setTotalUsuarios(resEstudiantes.count ?? 0);
      setTotalAprobados(resAprobados.count ?? 0);
      setTotalHorarios(resHorarios.count ?? 0);
      setPeriodoActivo(configGlobal?.periodo_activo || "2026-II");
      setMatriculaAbierta(
        typeof configGlobal?.matricula_abierta === "boolean"
          ? configGlobal.matricula_abierta
          : true
      );

      if (!resAuditoria.error && Array.isArray(resAuditoria.data) && resAuditoria.data.length > 0) {
        setActividadesRecientes(
          resAuditoria.data.map((row) => ({
            id: row.id,
            evento: row.evento,
            detalle: row.detalle,
            tiempo: formatearTiempoRelativo(row.created_at),
            tipo: row.tipo || "info"
          }))
        );
      } else {
        setActividadesRecientes([]);
      }
    } catch (e) {
      console.warn("Error cargando resumen admin:", e);
      setConexionOk(false);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarResumenReal();
  }, []);

  // Estadísticas reales del sistema
  const stats = [
    {
      titulo: "Facultades UNP",
      valor: String(metricasPlan.totalFacultades),
      subtexto: `${metricasPlan.totalEscuelas} escuelas registradas`,
      icono: <Building2 className="w-5 h-5 text-purple-500" />,
      badge: `${metricasPlan.escuelasHabilitadas} carreras activas`,
      badgeColor: "bg-purple-500/10 text-purple-500 border-purple-500/20"
    },
    {
      titulo: "Escuelas Activas",
      valor: `${metricasPlan.escuelasHabilitadas}/${metricasPlan.totalEscuelas}`,
      subtexto: "Informática y Contabilidad",
      icono: <GraduationCap className="w-5 h-5 text-blue-500" />,
      badge: `Periodo ${periodoActivo}`,
      badgeColor: "bg-blue-500/10 text-blue-500 border-blue-500/20"
    },
    {
      titulo: "Usuarios en Nube",
      valor: cargando ? "..." : String(totalUsuarios),
      subtexto: "Estudiantes y administradores reales",
      icono: <Users className="w-5 h-5 text-emerald-500" />,
      badge: conexionOk ? "Supabase en vivo" : "Sin conexión",
      badgeColor: conexionOk
        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
        : "bg-rose-500/10 text-rose-500 border-rose-500/20"
    },
    {
      titulo: "Cursos en Mallas",
      valor: String(metricasPlan.totalCursos),
      subtexto: `${CARRERAS_DISPONIBLES.length} planes activos (Ciclos I a X)`,
      icono: <BookOpenCheck className="w-5 h-5 text-amber-500" />,
      badge: matriculaAbierta ? "Matrícula abierta" : "Matrícula cerrada",
      badgeColor: matriculaAbierta
        ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
        : "bg-rose-500/10 text-rose-500 border-rose-500/20"
    }
  ];

  // Acciones rápidas
  const accionesRapidas = [
    {
      titulo: "Registrar Nuevo Usuario",
      descripcion: "Crear un nuevo estudiante, docente o administrador con código de 10 dígitos.",
      ruta: "/admin/usuarios",
      icono: <UserPlus className="w-5 h-5 text-purple-500" />,
      btnTexto: "Añadir Usuario"
    },
    {
      titulo: "Gestionar Facultades y Escuelas",
      descripcion: "Habilitar carreras en desarrollo o modificar la estructura académica.",
      ruta: "/admin/facultades",
      icono: <Building2 className="w-5 h-5 text-blue-500" />,
      btnTexto: "Ver Facultades"
    },
    {
      titulo: "Editar Plan de Estudios",
      descripcion: "Agregar o modificar asignaturas, créditos y requisitos de la carrera.",
      ruta: "/admin/cursos",
      icono: <BookOpenCheck className="w-5 h-5 text-emerald-500" />,
      btnTexto: "Administrar Cursos"
    },
    {
      titulo: "Estado de Matrícula",
      descripcion: "Aperturar o cerrar procesos de matrícula y ajustar el semestre académico activo.",
      ruta: "/admin/configuracion",
      icono: <Calendar className="w-5 h-5 text-amber-500" />,
      btnTexto: "Ajustes Sistema"
    }
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Banner de Bienvenida Ejecutivo */}
      <div className="p-5 sm:p-6 md:p-8 rounded-3xl liquid-glass-card border relative overflow-hidden transition-all shadow-2xl glare-hover animate-scale-in">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="shrink-0 hidden sm:flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-purple-500/40 p-0.5 flex items-center justify-center overflow-hidden shadow-lg hover-pop">
                <img src="/sigunp-logo.png" alt="SIGUNP Logo" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30 text-[11px] font-extrabold uppercase tracking-wider shadow-sm">
                <span>SIGUNP — Administrador Principal</span>
              </div>
              <h2 className={`text-xl sm:text-2xl md:text-3xl font-black tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                ¡Bienvenido al Panel, {usuarioNombre.split(" ")[0]}!
              </h2>
              <p className={`text-xs sm:text-sm ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} max-w-2xl`}>
                Gestión centralizada del Sistema Integral de Gestión de la Universidad Nacional de Piura. Administra facultades, carreras, usuarios, mallas curriculares y periodos lectivos.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/admin/usuarios"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-500/25 transition-all flex items-center gap-2 liquid-btn"
            >
              <UserPlus className="w-4 h-4" /> Nuevo Usuario
            </Link>
            <Link
              to="/admin/configuracion"
              className={`px-4 py-2.5 rounded-xl border font-bold text-xs transition-all liquid-btn ${
                tema === 'dark'
                  ? 'bg-slate-800/80 border-white/10 text-slate-200 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm'
              }`}
            >
              Configurar Periodo
            </Link>
          </div>
        </div>
      </div>

      {/* Grid de Estadísticas Clave (Liquid Glass Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {stats.map((st, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl liquid-glass-card hover-pop glare-hover flex flex-col justify-between space-y-4 shadow-xl border"
          >
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  {st.titulo}
                </span>
                <div className={`text-3xl font-black tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {st.valor}
                </div>
              </div>
              <div className={`p-3 rounded-2xl ${tema === 'dark' ? 'bg-slate-800/80 border-white/10' : 'bg-slate-100 border-slate-200'} border shadow-sm`}>
                {st.icono}
              </div>
            </div>

            <div className="space-y-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${st.badgeColor}`}>
                {st.badge}
              </span>
              <div className={`text-[11px] font-medium ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                {st.subtexto}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Sección Doble: Acciones Rápidas + Registro de Actividad */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
        
        {/* Columna Izquierda: Acciones de Gestión (2 columnas) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className={`text-lg font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
              <Layers className="w-5 h-5 text-purple-500" /> Módulos de Administración Directa
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {accionesRapidas.map((acc, index) => (
              <div
                key={index}
                className={`p-5 rounded-2xl ${
                  tema === 'dark' ? 'app-surface-card' : 'app-surface-card app-surface-card-hover'
                } flex flex-col justify-between space-y-4 group`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${tema === 'dark' ? 'bg-slate-800' : 'bg-slate-100'} group-hover:scale-110 transition-transform duration-200`}>
                      {acc.icono}
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-purple-500 transition-colors duration-200" />
                  </div>
                  <h4 className={`font-bold text-sm ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                    {acc.titulo}
                  </h4>
                  <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} line-clamp-2`}>
                    {acc.descripcion}
                  </p>
                </div>
                <Link
                  to={acc.ruta}
                  className={`w-full text-center py-2 px-3 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                    tema === 'dark'
                      ? 'bg-slate-800/80 border-slate-700/80 text-purple-300 hover:bg-purple-600 hover:text-white hover:border-purple-600'
                      : 'bg-slate-50 border-slate-200 text-purple-700 hover:bg-purple-600 hover:text-white hover:border-purple-600'
                  }`}
                >
                  {acc.btnTexto}
                </Link>
              </div>
            ))}
          </div>

          {/* Tarjeta de Estado del Servidor & Supabase */}
          <div className={`p-6 rounded-2xl ${
            tema === 'dark' ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200'
          } border space-y-4`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center space-x-3">
                <Database className={`w-5 h-5 ${conexionOk ? 'text-emerald-500' : 'text-rose-500'}`} />
                <div>
                  <h4 className={`font-bold text-sm ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Integración Supabase Backend Cloud
                  </h4>
                  <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Sincronización en tiempo real de usuarios, mallas y horarios
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={cargarResumenReal}
                  disabled={cargando}
                  className={`p-1.5 rounded-lg border text-xs cursor-pointer transition-all ${
                    tema === 'dark'
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-slate-900'
                  }`}
                  title="Actualizar métricas"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cargando ? 'animate-spin' : ''}`} />
                </button>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                  conexionOk
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${conexionOk ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                  {conexionOk ? 'Conectado' : 'Sin conexión'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold">
              <div className={`p-3 rounded-xl ${tema === 'dark' ? 'bg-slate-950/60' : 'bg-slate-50'} border ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <span className={`text-[10px] block font-bold ${tema === 'dark' ? 'text-slate-500' : 'text-slate-600'}`}>ESTUDIANTES REGISTRADOS</span>
                <span className={tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}>{cargando ? "Cargando..." : `${totalUsuarios} cuentas`}</span>
              </div>
              <div className={`p-3 rounded-xl ${tema === 'dark' ? 'bg-slate-950/60' : 'bg-slate-50'} border ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <span className={`text-[10px] block font-bold ${tema === 'dark' ? 'text-slate-500' : 'text-slate-600'}`}>CURSOS APROBADOS</span>
                <span className={tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}>{cargando ? "Cargando..." : `${totalAprobados} registros`}</span>
              </div>
              <div className={`p-3 rounded-xl ${tema === 'dark' ? 'bg-slate-950/60' : 'bg-slate-50'} border ${tema === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
                <span className={`text-[10px] block font-bold ${tema === 'dark' ? 'text-slate-500' : 'text-slate-600'}`}>HORARIOS EN NUBE</span>
                <span className={tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}>{cargando ? "Cargando..." : `${totalHorarios} semestres`}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Registro de Actividad y Log de Auditoría */}
        <div className="space-y-6">
          <h3 className={`text-lg font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'} flex items-center gap-2`}>
            <Activity className="w-5 h-5 text-indigo-500" /> Registro de Actividad
          </h3>

          <div className={`p-5 rounded-2xl ${
            tema === 'dark' ? 'app-surface-card' : 'app-surface-card'
          } space-y-4`}>
            <div className="space-y-3">
              {actividadesRecientes.length === 0 ? (
                <div className={`p-4 rounded-xl border text-center text-xs ${
                  tema === 'dark' ? 'bg-slate-950/50 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}>
                  {cargando ? "Cargando registros de auditoría..." : "Aún no hay eventos registrados."}
                </div>
              ) : (
                actividadesRecientes.map((act) => (
                  <div
                    key={act.id}
                    className={`p-3.5 rounded-xl border transition-all duration-200 ${
                      tema === 'dark'
                        ? 'bg-slate-950/50 border-slate-800/80 hover:border-purple-500/40'
                        : 'bg-slate-50 border-slate-200 hover:border-purple-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        {act.tipo === "warning" ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                        <span className={`text-xs font-bold ${tema === 'dark' ? 'text-slate-200' : 'text-slate-900'}`}>
                          {act.evento}
                        </span>
                      </div>
                    </div>
                    <p className={`text-[11px] mt-1 ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                      {act.detalle}
                    </p>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-2 font-mono">
                      <Clock className="w-3 h-3" /> {act.tiempo}
                    </div>
                  </div>
                ))
              )}
            </div>

            <Link
              to="/admin/configuracion"
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                tema === 'dark'
                  ? 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Ver Auditoría Completa
            </Link>
          </div>
        </div>

      </div>

    </div>
  );
}
