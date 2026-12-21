import React, { useState, useEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  GitFork,
  Sliders,
  LogOut,
  RotateCcw,
  ChevronRight,
  UserCheck,
  User,
  ShieldAlert,
  Compass,
  Sun,
  Moon
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { obtenerCarreraActiva } from "../../lib/sesion";
import { obtenerFondoCarrera, obtenerInfoCarrera } from "../../datos/planesEstudio";

export default function LayoutEstudiante() {
  const localizacion = useLocation();
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();

  const userRole = localStorage.getItem("userRole") || "Estudiante";
  const carreraKey = obtenerCarreraActiva();
  const infoCarrera = obtenerInfoCarrera(carreraKey);
  const fondoCarreraUrl = obtenerFondoCarrera(carreraKey);
  const [fondoCargado, setFondoCargado] = useState(false);
  const fondoImgRef = useRef(null);

  useEffect(() => {
    if (fondoImgRef.current?.complete && fondoImgRef.current?.naturalWidth > 0) {
      setFondoCargado(true);
    } else {
      setFondoCargado(false);
    }
  }, [fondoCarreraUrl]);

  const menuItems = [
    {
      ruta: "/estudiante/inicio",
      etiqueta: "Inicio",
      etiquetaCorta: "Inicio",
      descripcion: "Resumen y notificaciones",
      icono: <LayoutDashboard className="w-4 h-4" />
    },
    {
      ruta: "/estudiante/horario",
      etiqueta: "Horario",
      etiquetaCorta: "Horario",
      descripcion: "Grilla semanal de clases",
      icono: <Calendar className="w-4 h-4" />
    },
    {
      ruta: "/estudiante/malla",
      etiqueta: "Malla Curricular",
      etiquetaCorta: "Malla",
      descripcion: "Plan de estudios y requisitos",
      icono: <GitFork className="w-4 h-4" />
    },
    {
      ruta: "/estudiante/simulador",
      etiqueta: "Simulador",
      etiquetaCorta: "Simulador",
      descripcion: "Planificación de ciclos",
      icono: <Sliders className="w-4 h-4" />
    },
    {
      ruta: "/estudiante/perfil",
      etiqueta: "Mi Perfil",
      etiquetaCorta: "Perfil",
      descripcion: "Editar datos y contraseña",
      icono: <User className="w-4 h-4" />
    }
  ];

  const manejarCerrarSesion = () => {
    localStorage.clear();
    navegar("/");
  };

  const manejarReconfigurar = () => {
    navegar("/configuracion-inicial");
  };

  const itemActivo = menuItems.find((item) => item.ruta === localizacion.pathname) || menuItems[0];

  return (
    <div className={`min-h-[100dvh] ${tema === 'dark' ? 'bg-[#080c15] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'} flex flex-col md:flex-row font-sans selection:bg-blue-600 selection:text-white relative transition-colors duration-200`}>

      {/* Fondo Ambiental Profesional de la Carrera Activa (fijo, blur sutil + degradados editoriales) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      >
        <img
          ref={fondoImgRef}
          key={fondoCarreraUrl}
          src={fondoCarreraUrl}
          alt=""
          loading="eager"
          decoding="async"
          onLoad={() => setFondoCargado(true)}
          className={`w-full h-full object-cover object-center scale-105 blur-[4px] sm:blur-[5px] transition-opacity duration-700 ${
            fondoCargado
              ? tema === 'dark'
                ? 'opacity-45'
                : 'opacity-35'
              : 'opacity-0'
          }`}
        />
        {/* Degradado base para legibilidad AAA en móvil y escritorio */}
        <div
          className={`absolute inset-0 transition-colors duration-300 ${
            tema === 'dark'
              ? 'bg-gradient-to-br from-[#070b14]/82 via-[#0b101c]/74 to-[#060911]/92'
              : 'bg-gradient-to-br from-[#f8fafc]/80 via-[#f1f5f9]/72 to-[#e8eef7]/90'
          }`}
        />
        {/* Acento radial institucional sutil */}
        <div
          className="absolute inset-0"
          style={{
            background:
              tema === 'dark'
                ? 'radial-gradient(ellipse 80% 55% at 75% 0%, rgba(37, 99, 235, 0.16), transparent 65%)'
                : 'radial-gradient(ellipse 80% 55% at 75% 0%, rgba(37, 99, 235, 0.08), transparent 65%)'
          }}
        />
      </div>

      {/* Sidebar Lateral para Desktop */}
      <aside className={`hidden md:flex md:w-64 border-r backdrop-blur-xl ${tema === 'dark' ? 'bg-[#0e131e]/85 border-white/[0.08]' : 'bg-white/84 border-slate-200/80'} flex-col shrink-0 sticky top-0 h-screen z-30 transition-colors duration-200`}>
        
        {/* Header del Sidebar */}
        <div className={`p-4 border-b ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-3`}>
          <div className="flex items-center space-x-3">
            <div className={`w-9 h-9 rounded-lg ${tema === 'dark' ? 'bg-[#0b0e14] border-white/10' : 'bg-slate-50 border-slate-200'} p-0.5 border flex items-center justify-center shrink-0 overflow-hidden`}>
              <img src="/sigunp-logo.png" alt="SIGUNP Logo" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
            </div>
            <div>
              <h2 className={`text-sm font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'} leading-none`}>SIGUNP</h2>
              <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} font-medium mt-0.5`}>Portal Académico UNP</p>
            </div>
          </div>

          {/* User Profile Card */}
          <Link
            to="/estudiante/perfil"
            title="Editar Mi Perfil y Cambiar Contraseña"
            className={`p-2.5 rounded-xl ${
              tema === 'dark' ? 'bg-[#161c29] border-white/[0.08] hover:border-white/20' : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            } border flex items-center justify-between transition-colors group cursor-pointer`}
          >
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className={`w-8 h-8 rounded-lg ${tema === 'dark' ? 'bg-slate-800 text-slate-200' : 'bg-white text-slate-700 border border-slate-200'} flex items-center justify-center font-bold text-xs shrink-0`}>
                {userRole === "Administrador" ? <ShieldAlert className="w-4 h-4 text-amber-500" /> : <UserCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />}
              </div>
              <div className="truncate">
                <div className={`text-xs font-bold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}`}>
                  {localStorage.getItem("nombreEstudiante") ? localStorage.getItem("nombreEstudiante").split(" ")[0] : "Estudiante"}
                </div>
                <div className={`text-[10px] font-medium ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} truncate`}>
                  Mi Perfil
                </div>
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" />
          </Link>
        </div>

        {/* Links de Navegación Lateral */}
        <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          <div className={`px-2.5 mb-1.5 text-[10px] font-bold ${tema === 'dark' ? 'text-slate-500' : 'text-slate-400'} uppercase tracking-wider flex items-center space-x-1.5`}>
            <Compass className="w-3 h-3" />
            <span>Navegación</span>
          </div>

          {menuItems.map((item) => {
            const estaActivo = localizacion.pathname === item.ruta;
            return (
              <Link
                key={item.ruta}
                to={item.ruta}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  estaActivo
                    ? tema === 'dark'
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/25 font-bold"
                      : "bg-blue-50 text-blue-700 border border-blue-200 font-bold"
                    : tema === 'dark'
                    ? "text-slate-300 hover:bg-white/[0.05] hover:text-white border border-transparent"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
                }`}
              >
                <div className="flex items-center space-x-3">
                  <span className={estaActivo ? "text-blue-600 dark:text-blue-400" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200"}>
                    {item.icono}
                  </span>
                  <span>{item.etiqueta}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer Sidebar */}
        <div className={`p-3 border-t ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-1.5`}>
          <button
            type="button"
            onClick={alternarTema}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
              tema === 'dark'
                ? "bg-[#161c29] text-slate-200 hover:bg-slate-800 border-white/[0.08]"
                : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
            }`}
          >
            <div className="flex items-center space-x-2">
              {tema === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-600" />}
              <span>{tema === 'dark' ? "Modo Claro" : "Modo Oscuro"}</span>
            </div>
          </button>

          {userRole === "Administrador" && (
            <button
              type="button"
              onClick={() => navegar("/admin/inicio")}
              className={`w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                tema === 'dark'
                  ? "text-slate-200 bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.08]"
                  : "text-slate-700 bg-slate-50 hover:bg-slate-100 border-slate-200"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-500" />
              <span>Panel Administrador</span>
            </button>
          )}

          <button
            type="button"
            onClick={manejarReconfigurar}
            className={`w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium ${
              tema === 'dark' ? 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-200' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            } transition-colors cursor-pointer`}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span>Reconfigurar Malla</span>
          </button>
          
          <button
            type="button"
            onClick={manejarCerrarSesion}
            className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Header Móvil con Zona Segura iPhone (debajo de Dynamic Island / Face ID) */}
      <header className="md:hidden w-full iphone-glass-header safe-header flex items-center justify-between sticky top-0 z-40 transition-colors">
        {/* Esquina Izquierda: Identidad y Sección */}
        <div className="flex items-center space-x-2 min-w-0">
          <div className={`w-7 h-7 rounded-lg ${tema === 'dark' ? 'bg-[#121722] border-white/10' : 'bg-white border-slate-200'} p-0.5 border flex items-center justify-center shrink-0 overflow-hidden`}>
            <img src="/sigunp-logo.png" alt="SIGUNP" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
          </div>
          <div className="min-w-0 leading-tight">
            <span className={`text-xs font-extrabold ${tema === 'dark' ? 'text-white' : 'text-slate-900'} block truncate`}>
              {itemActivo.etiqueta}
            </span>
            <span className={`text-[10px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} font-medium block truncate`}>
              {infoCarrera?.siglaFacultad ? `${infoCarrera.siglaFacultad} · ${infoCarrera.nombre}` : "SIGUNP · UNP"}
            </span>
          </div>
        </div>

        {/* Esquina Derecha: Controles táctiles amplios debajo del área de Face ID */}
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            type="button"
            onClick={manejarReconfigurar}
            title="Reconfigurar Malla"
            aria-label="Reconfigurar Malla"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              tema === 'dark'
                ? 'bg-[#161c29] border-white/10 text-amber-400 active:bg-slate-800'
                : 'bg-slate-50 border-slate-200 text-amber-600 active:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={alternarTema}
            aria-label={tema === 'dark' ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
            title={tema === 'dark' ? "Modo Claro" : "Modo Oscuro"}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              tema === 'dark'
                ? "bg-[#161c29] border-white/10 text-amber-400 active:bg-slate-800"
                : "bg-slate-50 border-slate-200 text-slate-700 active:bg-slate-100"
            }`}
          >
            {tema === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={manejarCerrarSesion}
            title="Cerrar Sesión"
            aria-label="Cerrar Sesión"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              tema === 'dark'
                ? 'bg-[#161c29] border-white/10 text-rose-400 active:bg-rose-500/20'
                : 'bg-slate-50 border-slate-200 text-rose-600 active:bg-rose-50'
            }`}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="flex-1 flex flex-col min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0 relative z-10 transition-colors">
        {/* Top App Bar Header Desktop */}
        <header className={`hidden md:flex items-center justify-between px-6 py-3 border-b sticky top-0 z-20 transition-colors ${
          tema === 'dark' ? 'bg-[#0b0e14]/75 border-white/[0.08] backdrop-blur-xl' : 'bg-white/78 border-slate-200/80 backdrop-blur-xl'
        }`}>
          <div className="flex items-center space-x-2 text-xs">
            <span className={tema === 'dark' ? 'text-slate-400 font-medium' : 'text-slate-500 font-medium'}>Estudiante</span>
            <span className={tema === 'dark' ? 'text-slate-700' : 'text-slate-300'}>/</span>
            <span className={`font-bold ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {itemActivo.etiqueta}
            </span>
          </div>

          <div className="flex items-center space-x-2.5">
            <Link
              to="/estudiante/perfil"
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                tema === 'dark' ? 'bg-[#121722] border-white/10 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <User className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Mi Perfil</span>
            </Link>

            <button
              type="button"
              onClick={alternarTema}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
                tema === 'dark'
                  ? "bg-[#121722] border-white/10 text-slate-200 hover:bg-slate-800"
                  : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tema === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span>Oscuro</span>
                </>
              )}
            </button>
          </div>
        </header>

        <div className="p-3 sm:p-5 md:p-6 max-w-7xl w-full mx-auto animate-fadeIn">
          <Outlet />
        </div>
      </main>

      {/* Barra de Navegación Inferior Nativa iOS (Edge-to-Edge con Safe Area) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 iphone-glass-dock safe-dock pt-1.5 z-50">
        <div className="w-full flex items-center justify-around gap-1">
          {menuItems.map((item) => {
            const estaActivo = localizacion.pathname === item.ruta;
            return (
              <Link
                key={item.ruta}
                to={item.ruta}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl iphone-tab-item flex-1 min-w-0 ${
                  estaActivo
                    ? "iphone-active-pill font-bold"
                    : tema === 'dark'
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                <div className="shrink-0">
                  {React.cloneElement(item.icono, { className: "w-4.5 h-4.5" })}
                </div>
                <span className="text-[10px] font-semibold tracking-tight truncate w-full text-center mt-0.5">
                  {item.etiquetaCorta}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

    </div>
  );
}

