import React from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Calendar,
  GitFork,
  Sliders,
  LogOut,
  ChevronRight,
  User,
  ShieldAlert,
  Compass,
  Sun,
  Moon
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { obtenerCarreraActiva } from "../../lib/sesion";
import { obtenerFondoCarrera, obtenerInfoCarrera } from "../../datos/planesEstudio";

// Tinte ambiental sutil adaptado a la identidad cromática de cada facultad UNP
const ACENTO_POR_FACULTAD = {
  FII: { dark: "rgba(37, 99, 235, 0.24)", light: "rgba(37, 99, 235, 0.13)", dark2: "rgba(6, 182, 212, 0.14)", light2: "rgba(14, 165, 233, 0.09)" },
  FIC: { dark: "rgba(245, 158, 11, 0.20)", light: "rgba(217, 119, 6, 0.11)", dark2: "rgba(37, 99, 235, 0.15)", light2: "rgba(37, 99, 235, 0.08)" },
  FIM: { dark: "rgba(234, 88, 12, 0.20)", light: "rgba(234, 88, 12, 0.10)", dark2: "rgba(59, 130, 246, 0.14)", light2: "rgba(59, 130, 246, 0.08)" },
  FIP: { dark: "rgba(14, 165, 233, 0.24)", light: "rgba(14, 165, 233, 0.12)", dark2: "rgba(20, 184, 166, 0.15)", light2: "rgba(20, 184, 166, 0.09)" },
  FCS: { dark: "rgba(16, 185, 129, 0.22)", light: "rgba(16, 185, 129, 0.12)", dark2: "rgba(14, 165, 233, 0.15)", light2: "rgba(14, 165, 233, 0.08)" },
  FA:  { dark: "rgba(34, 197, 94, 0.22)", light: "rgba(22, 163, 74, 0.12)", dark2: "rgba(16, 185, 129, 0.14)", light2: "rgba(16, 185, 129, 0.08)" },
  FZ:  { dark: "rgba(34, 197, 94, 0.20)", light: "rgba(22, 163, 74, 0.11)", dark2: "rgba(245, 158, 11, 0.13)", light2: "rgba(245, 158, 11, 0.08)" },
  FDCP:{ dark: "rgba(99, 102, 241, 0.22)", light: "rgba(79, 70, 229, 0.11)", dark2: "rgba(245, 158, 11, 0.14)", light2: "rgba(217, 119, 6, 0.08)" },
  FCSE:{ dark: "rgba(139, 92, 246, 0.22)", light: "rgba(124, 58, 237, 0.11)", dark2: "rgba(59, 130, 246, 0.14)", light2: "rgba(59, 130, 246, 0.08)" },
  FAU: { dark: "rgba(168, 85, 247, 0.20)", light: "rgba(147, 51, 234, 0.10)", dark2: "rgba(14, 165, 233, 0.15)", light2: "rgba(14, 165, 233, 0.08)" },
  FC:  { dark: "rgba(59, 130, 246, 0.24)", light: "rgba(37, 99, 235, 0.12)", dark2: "rgba(139, 92, 246, 0.16)", light2: "rgba(139, 92, 246, 0.09)" },
  FCA: { dark: "rgba(37, 99, 235, 0.22)", light: "rgba(37, 99, 235, 0.11)", dark2: "rgba(16, 185, 129, 0.14)", light2: "rgba(16, 185, 129, 0.08)" },
  FCCF:{ dark: "rgba(37, 99, 235, 0.22)", light: "rgba(29, 78, 216, 0.11)", dark2: "rgba(245, 158, 11, 0.14)", light2: "rgba(217, 119, 6, 0.08)" },
  FE:  { dark: "rgba(14, 165, 233, 0.22)", light: "rgba(2, 132, 199, 0.11)", dark2: "rgba(99, 102, 241, 0.15)", light2: "rgba(79, 70, 229, 0.08)" }
};

export default function LayoutEstudiante() {
  const localizacion = useLocation();
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();

  const userRole = localStorage.getItem("userRole") || "Estudiante";
  const carreraKey = obtenerCarreraActiva();
  const infoCarrera = obtenerInfoCarrera(carreraKey);
  const fondoCarreraUrl = obtenerFondoCarrera(carreraKey);
  const acentoFacultad = ACENTO_POR_FACULTAD[infoCarrera?.siglaFacultad] || ACENTO_POR_FACULTAD.FII;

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
      descripcion: "Mis datos y código universitario",
      icono: <User className="w-4 h-4" />
    }
  ];

  const manejarCerrarSesion = () => {
    localStorage.clear();
    navegar("/");
  };

  const nombreCompleto = (localStorage.getItem("nombreEstudiante") || "Estudiante").trim();
  const partesNombre = nombreCompleto.split(/\s+/);
  const inicialesUsuario = `${(partesNombre[0] || "E").charAt(0)}${(partesNombre[1] || "U").charAt(0)}`.toUpperCase();
  const primerNombre = partesNombre[0] || "Estudiante";

  const itemActivo = menuItems.find((item) => item.ruta === localizacion.pathname) || menuItems[0];

  return (
    <div className={`min-h-[100dvh] ${tema === 'dark' ? 'bg-[#080c15] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'} flex flex-col md:flex-row font-sans selection:bg-blue-600 selection:text-white relative transition-colors duration-200`}>

      {/* Fondo Ambiental Profesional de la Carrera Activa (fijo, blur suave + degradados editoriales) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none"
      >
        <img
          key={fondoCarreraUrl}
          src={fondoCarreraUrl}
          alt=""
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover object-center scale-105 blur-[2px] sm:blur-[3px]"
        />
        {/* Degradado equilibrado: imagen claramente visible + contraste limpio */}
        <div
          className={`absolute inset-0 transition-colors duration-300 ${
            tema === 'dark'
              ? 'bg-gradient-to-br from-[#060a14]/56 via-[#0a101d]/44 to-[#050811]/70'
              : 'bg-gradient-to-br from-[#f8fafc]/52 via-[#eef4fb]/38 to-[#e2e8f0]/62'
          }`}
        />
        {/* Acento cromático dual adaptado a la facultad */}
        <div
          className="absolute inset-0"
          style={{
            background:
              tema === 'dark'
                ? `radial-gradient(ellipse 75% 50% at 80% 0%, ${acentoFacultad.dark}, transparent 62%), radial-gradient(ellipse 65% 45% at 15% 100%, ${acentoFacultad.dark2}, transparent 60%)`
                : `radial-gradient(ellipse 75% 50% at 80% 0%, ${acentoFacultad.light}, transparent 62%), radial-gradient(ellipse 65% 45% at 15% 100%, ${acentoFacultad.light2}, transparent 60%)`
          }}
        />
      </div>

      {/* Sidebar Lateral para Desktop (Liquid Glass) */}
      <aside className="hidden md:flex md:w-64 border-r liquid-glass-nav flex-col shrink-0 sticky top-0 h-screen z-30 transition-colors duration-200">
        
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

          {/* User Profile Card (Liquid Glass) */}
          <Link
            to="/estudiante/perfil"
            title="Mi Perfil"
            className="p-2.5 rounded-xl liquid-glass-subtle flex items-center justify-between transition-all hover:scale-[1.01] group cursor-pointer"
          >
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-blue-800 text-white flex items-center justify-center font-extrabold text-[11px] shrink-0 shadow-sm shadow-blue-600/30">
                {userRole === "Administrador" ? <ShieldAlert className="w-4 h-4 text-amber-300" /> : inicialesUsuario}
              </div>
              <div className="truncate">
                <div className={`text-xs font-extrabold truncate ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {primerNombre}
                </div>
                <div className={`text-[10px] font-semibold ${tema === 'dark' ? 'text-blue-400/90' : 'text-blue-700'} truncate`}>
                  {infoCarrera?.siglaFacultad ? `${infoCarrera.siglaFacultad} · Carné Digital` : "Mi Perfil"}
                </div>
              </div>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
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
            onClick={manejarCerrarSesion}
            className="w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-500 hover:bg-rose-500/12 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Header Móvil Flotante Liquid Glass (debajo de Dynamic Island / Face ID) */}
      <div className="md:hidden sticky top-0 z-40 px-3 pt-[calc(env(safe-area-inset-top,0px)+0.45rem)] pb-1 pointer-events-none">
        <header className="pointer-events-auto liquid-glass rounded-2xl px-3 py-2 flex items-center justify-between gap-2.5 transition-all">
          {/* Izquierda: Logo + Sección + Carrera */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-xl p-0.5 border flex items-center justify-center shrink-0 overflow-hidden ${
              tema === 'dark' ? 'bg-white/10 border-white/20' : 'bg-white/90 border-white shadow-xs'
            }`}>
              <img
                src="/sigunp-logo.png"
                alt="SIGUNP"
                style={{ clipPath: 'circle(49% at 50% 50%)' }}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-extrabold tracking-tight truncate ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {itemActivo.etiqueta}
                </span>
                {infoCarrera?.siglaFacultad && (
                  <span className={`px-1.5 py-0.5 rounded-md font-mono text-[9px] font-extrabold shrink-0 ${
                    tema === 'dark' ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-600/12 text-blue-700'
                  }`}>
                    {infoCarrera.siglaFacultad}
                  </span>
                )}
              </div>
              <span className={`text-[10px] font-semibold block truncate mt-0.5 ${tema === 'dark' ? 'text-slate-300/80' : 'text-slate-600'}`}>
                {infoCarrera?.nombre || "Portal UNP"}
              </span>
            </div>
          </div>

          {/* Derecha: Solo Tema + Cerrar Sesión (compactos y en cristal) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={alternarTema}
              aria-label={tema === 'dark' ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              title={tema === 'dark' ? "Modo Claro" : "Modo Oscuro"}
              className={`w-8 h-8 rounded-xl liquid-glass-subtle flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                tema === 'dark' ? "text-amber-400" : "text-slate-700"
              }`}
            >
              {tema === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={manejarCerrarSesion}
              title="Cerrar Sesión"
              aria-label="Cerrar Sesión"
              className={`w-8 h-8 rounded-xl liquid-glass-subtle flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                tema === 'dark' ? 'text-rose-400' : 'text-rose-600'
              }`}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
      </div>

      {/* Contenido Principal (sin z-index propio para que los modales z-[70] cubran header y dock en iPhone) */}
      <main className="flex-1 flex flex-col min-w-0 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] md:pb-0 relative transition-colors">
        {/* Top App Bar Header Desktop (Liquid Glass) */}
        <header className="hidden md:flex items-center justify-between px-6 py-3 border-b sticky top-0 z-20 transition-colors liquid-glass-nav">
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

      {/* Barra de Navegación Inferior Flotante Liquid Glass (estilo iOS 26) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-1 pointer-events-none">
        <nav className="pointer-events-auto liquid-glass rounded-2xl p-1.5">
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
                      ? "text-slate-300/80"
                      : "text-slate-600"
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

    </div>
  );
}

