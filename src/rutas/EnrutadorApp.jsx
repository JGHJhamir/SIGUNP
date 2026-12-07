import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

const IniciarSesion = lazy(() => import("../paginas/Autenticacion/IniciarSesion"));
const ConfiguracionInicial = lazy(() => import("../paginas/ConfiguracionInicial"));

// Módulo Estudiante
const LayoutEstudiante = lazy(() => import("../componentes/diseno/LayoutEstudiante"));
const InicioEstudiante = lazy(() => import("../paginas/Estudiante/InicioEstudiante"));
const HorarioMatricula = lazy(() => import("../paginas/Estudiante/HorarioMatricula"));
const MallaCurricular = lazy(() => import("../paginas/Estudiante/MallaCurricular"));
const SimuladorSemestres = lazy(() => import("../paginas/Estudiante/SimuladorSemestres"));
const PerfilEstudiante = lazy(() => import("../paginas/Estudiante/PerfilEstudiante"));

// Módulo Administrador
const LayoutAdmin = lazy(() => import("../componentes/diseno/LayoutAdmin"));
const InicioAdmin = lazy(() => import("../paginas/Admin/InicioAdmin"));
const GestionFacultades = lazy(() => import("../paginas/Admin/GestionFacultades"));
const GestionUsuarios = lazy(() => import("../paginas/Admin/GestionUsuarios"));
const GestionCursos = lazy(() => import("../paginas/Admin/GestionCursos"));
const ConfiguracionSistema = lazy(() => import("../paginas/Admin/ConfiguracionSistema"));

function PantallaCarga() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#060911] text-slate-200">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
        <span className="text-xs font-bold tracking-wider uppercase text-slate-400">
          Cargando SIGUNP...
        </span>
      </div>
    </div>
  );
}

// Controla el acceso a la configuración / calibración de malla inicial o reconfiguración
function RutaOnboarding({ children }) {
  const rol = localStorage.getItem("userRole");

  if (!rol) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Protege los módulos del estudiante. Exige autenticación y haber completado la configuración inicial.
function RutaEstudiante({ children }) {
  const rol = localStorage.getItem("userRole");
  const tutorialCompletado = localStorage.getItem("tutorialCompletado") === "true";

  if (!rol) {
    return <Navigate to="/" replace />;
  }

  if (rol === "Administrador") {
    // Si un administrador desea ver la interfaz estudiante, permitimos el acceso
    return children;
  }

  if (!tutorialCompletado) {
    return <Navigate to="/configuracion-inicial" replace />;
  }

  return children;
}

// Protege los módulos del Administrador. Exige que el rol sea 'Administrador'.
function RutaAdmin({ children }) {
  const rol = localStorage.getItem("userRole");

  if (rol !== "Administrador") {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Redirige al dashboard correspondiente si ya inició sesión al entrar a la raíz
function RutaRaiz() {
  const rol = localStorage.getItem("userRole");
  const tutorialCompletado = localStorage.getItem("tutorialCompletado") === "true";

  if (rol) {
    if (rol === "Administrador") {
      return <Navigate to="/admin/inicio" replace />;
    }
    if (tutorialCompletado) {
      return <Navigate to="/estudiante/inicio" replace />;
    }
    return <Navigate to="/configuracion-inicial" replace />;
  }

  return <IniciarSesion />;
}

export default function EnrutadorApp() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PantallaCarga />}>
        <Routes>
          {/* Ruta de Inicio de Sesión y Control de Raíz */}
          <Route path="/" element={<RutaRaiz />} />

          {/* Ruta del Tutorial de Onboarding */}
          <Route
            path="/configuracion-inicial"
            element={
              <RutaOnboarding>
                <ConfiguracionInicial />
              </RutaOnboarding>
            }
          />

          {/* Módulo del Estudiante (Rutas Hijas) */}
          <Route
            path="/estudiante"
            element={
              <RutaEstudiante>
                <LayoutEstudiante />
              </RutaEstudiante>
            }
          >
            <Route index element={<Navigate to="inicio" replace />} />
            <Route path="inicio" element={<InicioEstudiante />} />
            <Route path="horario" element={<HorarioMatricula />} />
            <Route path="malla" element={<MallaCurricular />} />
            <Route path="simulador" element={<SimuladorSemestres />} />
            <Route path="perfil" element={<PerfilEstudiante />} />
          </Route>

          {/* Módulo del Administrador (Rutas Hijas) */}
          <Route
            path="/admin"
            element={
              <RutaAdmin>
                <LayoutAdmin />
              </RutaAdmin>
            }
          >
            <Route index element={<Navigate to="inicio" replace />} />
            <Route path="inicio" element={<InicioAdmin />} />
            <Route path="facultades" element={<GestionFacultades />} />
            <Route path="usuarios" element={<GestionUsuarios />} />
            <Route path="cursos" element={<GestionCursos />} />
            <Route path="configuracion" element={<ConfiguracionSistema />} />
          </Route>

          {/* Comportamiento de comodín para rutas inexistentes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

