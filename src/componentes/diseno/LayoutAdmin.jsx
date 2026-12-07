import React, { useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  BookOpenCheck,
  Settings,
  LogOut,
  Sun,
  Moon,
  ShieldCheck,
  ChevronRight,
  GraduationCap,
  Search,
  Menu,
  X,
  ExternalLink
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";

export default function LayoutAdmin() {
  const localizacion = useLocation();
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);

  const nombreUsuario = localStorage.getItem("nombreEstudiante") || "Administrador UNP";
  const codigoUsuario = localStorage.getItem("codigoUniversitario") || "0512000001";

  const menuItems = [
    {
      ruta: "/admin/inicio",
      etiqueta: "Resumen General",
      descripcion: "Dashboard ejecutivo y estadísticas",
      icono: <LayoutDashboard className="w-4 h-4" />
    },
    {
      ruta: "/admin/facultades",
      etiqueta: "Facultades y Escuelas",
      descripcion: "Gestión de la estructura UNP",
      icono: <Building2 className="w-4 h-4" />
    },
    {
      ruta: "/admin/usuarios",
      etiqueta: "Usuarios del Sistema",
      descripcion: "Estudiantes y administradores",
      icono: <Users className="w-4 h-4" />
    },
    {
      ruta: "/admin/cursos",
      etiqueta: "Cursos y Mallas",
      descripcion: "Planes de estudio y prerrequisitos",
      icono: <BookOpenCheck className="w-4 h-4" />
    },
    {
      ruta: "/admin/configuracion",
      etiqueta: "Configuración",
      descripcion: "Periodos lectivos y matrícula",
      icono: <Settings className="w-4 h-4" />
    }
  ];

  const manejarCerrarSesion = () => {
    localStorage.clear();
    navegar("/");
  };

  const irAVistaEstudiante = () => {
    navegar("/estudiante/inicio");
  };

  const itemActivo = menuItems.find((item) => item.ruta === localizacion.pathname) || menuItems[0];

  return (
    <div className={`min-h-[100dvh] ${tema === 'dark' ? 'bg-[#0b0e14] text-slate-100' : 'bg-[#f5f6f8] text-slate-900'} flex flex-col md:flex-row font-sans selection:bg-blue-600 selection:text-white relative transition-colors duration-200`}>

      {/* Sidebar Lateral para Desktop */}
      <aside className={`hidden md:flex md:w-64 border-r ${tema === 'dark' ? 'bg-[#101520] border-white/[0.08]' : 'bg-white border-slate-200'} flex-col shrink-0 sticky top-0 h-screen z-30 transition-colors duration-200`}>
        
        {/* Header del Sidebar */}
        <div className={`p-4 border-b ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-3`}>
          <div className="flex items-center space-x-3">
            <div className={`w-9 h-9 rounded-lg ${tema === 'dark' ? 'bg-[#0b0e14] border-white/10' : 'bg-slate-50 border-slate-200'} p-0.5 border flex items-center justify-center shrink-0 overflow-hidden`}>
              <img src="/sigunp-logo.png" alt="SIGUNP Logo" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <span className={`font-extrabold tracking-tight text-sm ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  SIGUNP
                </span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                  tema === 'dark' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  Admin
                </span>
              </div>
              <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} font-medium mt-0.5`}>
                Universidad Nacional de Piura
              </p>
            </div>
          </div>

          {/* Tarjeta de Estado del Administrador */}
          <div className={`p-2.5 rounded-xl ${tema === 'dark' ? 'bg-[#161c29] border-white/[0.08]' : 'bg-slate-50 border-slate-200'} border space-y-1`}>
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} flex items-center gap-1`}>
                <ShieldCheck className="w-3.5 h-3.5 text-blue-500" /> Administrador
              </span>
            </div>
            <p className={`text-xs font-bold truncate ${tema === 'dark' ? 'text-slate-100' : 'text-slate-800'}`}>
              {nombreUsuario}
            </p>
            <p className={`text-[10px] font-mono ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
              Cód: {codigoUsuario}
            </p>
          </div>
        </div>

        {/* Links del Menú Lateral */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <div className={`px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase ${tema === 'dark' ? 'text-slate-500' : 'text-slate-400'}`}>
            Administración
          </div>
          {menuItems.map((item) => {
            const estaActivo = localizacion.pathname === item.ruta;
            return (
              <Link
                key={item.ruta}
                to={item.ruta}
                className={`group flex items-center space-x-3 px-3 py-2.5 rounded-xl transition-colors text-xs font-semibold ${
                  estaActivo
                    ? tema === 'dark'
                      ? "bg-blue-600/15 text-blue-400 border border-blue-500/25 font-bold"
                      : "bg-blue-50 text-blue-700 border border-blue-200 font-bold"
                    : tema === 'dark'
                      ? "text-slate-300 hover:text-white hover:bg-white/[0.05] border border-transparent"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
                }`}
              >
                <div className={estaActivo ? "text-blue-600 dark:text-blue-400" : "text-slate-400"}>
                  {item.icono}
                </div>
                <div className="flex-1 truncate">
                  <div className="truncate">{item.etiqueta}</div>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer del Sidebar */}
        <div className={`p-3 border-t ${tema === 'dark' ? 'border-white/[0.08]' : 'border-slate-200'} space-y-1.5`}>
          <button
            onClick={irAVistaEstudiante}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
              tema === 'dark'
                ? 'bg-[#161c29] border-white/[0.08] text-slate-300 hover:bg-slate-800 hover:text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-blue-500" /> Vista Estudiante
            </span>
            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
          </button>

          <button
            onClick={manejarCerrarSesion}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      {/* Menú Móvil con Zona Segura iPhone */}
      <div className="md:hidden flex items-center justify-between iphone-glass-header safe-header sticky top-0 z-40">
        <div className="flex items-center space-x-2.5">
          <div className={`w-8 h-8 rounded-lg ${tema === 'dark' ? 'bg-[#121722] border-white/10' : 'bg-white border-slate-200'} p-0.5 border flex items-center justify-center shrink-0 overflow-hidden`}>
            <img src="/sigunp-logo.png" alt="SIGUNP" style={{ clipPath: 'circle(49% at 50% 50%)' }} className="w-full h-full object-cover rounded-full" />
          </div>
          <div>
            <span className={`font-extrabold text-xs block ${tema === 'dark' ? 'text-white' : 'text-slate-900'} leading-none`}>
              SIGUNP Admin
            </span>
            <span className={`text-[10px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} block font-medium mt-0.5`}>
              {itemActivo.etiqueta}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-1.5">
          <button
            type="button"
            onClick={alternarTema}
            aria-label="Cambiar tema"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              tema === 'dark' ? 'bg-[#161c29] border-white/10 text-amber-400' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {tema === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
            aria-label="Menú"
            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
              tema === 'dark' ? 'bg-[#161c29] border-white/10 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {menuMovilAbierto ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Drawer Móvil desplegable */}
      {menuMovilAbierto && (
        <div className={`md:hidden fixed inset-0 z-50 safe-screen ${tema === 'dark' ? 'bg-[#0b0e14]/98' : 'bg-white/98'} backdrop-blur-md flex flex-col justify-between overflow-y-auto animate-fadeIn`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/30">
              <span className="font-extrabold text-sm">Menú Administración</span>
              <button
                type="button"
                onClick={() => setMenuMovilAbierto(false)}
                className="w-9 h-9 rounded-xl border border-slate-700/40 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="space-y-1.5">
              {menuItems.map((item) => {
                const estaActivo = localizacion.pathname === item.ruta;
                return (
                  <Link
                    key={item.ruta}
                    to={item.ruta}
                    onClick={() => setMenuMovilAbierto(false)}
                    className={`flex items-center space-x-3 p-3 rounded-xl text-xs font-semibold ${
                      estaActivo
                        ? "bg-blue-700 text-white"
                        : tema === 'dark'
                          ? "text-slate-300 bg-[#121722]"
                          : "text-slate-700 bg-slate-100"
                    }`}
                  >
                    {item.icono}
                    <span>{item.etiqueta}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
          <div className="pt-4 border-t border-slate-800/30 space-y-2">
            <button
              onClick={() => { setMenuMovilAbierto(false); irAVistaEstudiante(); }}
              className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-blue-600/10 text-blue-500 border border-blue-500/20 font-semibold text-xs"
            >
              <GraduationCap className="w-4 h-4" /> Ir a Vista Estudiante
            </button>
            <button
              onClick={manejarCerrarSesion}
              className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 font-semibold text-xs"
            >
              <LogOut className="w-4 h-4" /> Cerrar Sesión
            </button>
          </div>
        </div>
      )}

      {/* Área Principal de Contenido */}
      <main className="flex-1 flex flex-col min-w-0 relative z-10">
        
        {/* Header Superior Desktop */}
        <header className={`hidden md:flex items-center justify-between px-6 py-3 border-b ${tema === 'dark' ? 'bg-[#0b0e14]/90 border-white/[0.08]' : 'bg-white/90 border-slate-200'} backdrop-blur-md sticky top-0 z-20`}>
          <div>
            <div className="flex items-center space-x-1.5 text-[11px] font-medium text-slate-400">
              <span>Administración</span>
              <ChevronRight className="w-3 h-3" />
              <span className={tema === 'dark' ? 'text-slate-200 font-semibold' : 'text-slate-800 font-semibold'}>{itemActivo.etiqueta}</span>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            <div className="relative hidden lg:block">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar..."
                className={`w-56 pl-8 pr-3 py-1.5 text-xs rounded-lg border outline-none transition-colors ${
                  tema === 'dark'
                    ? 'bg-[#121722] border-white/10 text-slate-200 focus:border-blue-500'
                    : 'bg-slate-50 border-slate-200 text-slate-800 focus:border-blue-600'
                }`}
              />
            </div>

            <button
              onClick={alternarTema}
              title={tema === 'dark' ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                tema === 'dark'
                  ? 'bg-[#121722] border-white/10 text-amber-400 hover:bg-slate-800'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tema === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Vista hija (Outlet) */}
        <div className="p-3 sm:p-5 md:p-6 max-w-7xl w-full mx-auto animate-fadeIn">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

