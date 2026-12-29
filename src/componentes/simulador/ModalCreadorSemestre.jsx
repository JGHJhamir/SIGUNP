import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Calendar,
  Sun,
  Snowflake,
  BookOpen,
  Check,
  Search,
  ArrowRight,
  ArrowLeft,
  Minus,
  Plus,
  AlertTriangle,
  TrendingUp,
  Layers
} from "lucide-react";

const ROMANOS = { 1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI", 7: "VII", 8: "VIII", 9: "IX", 10: "X", 11: "XI", 12: "XII", 13: "XIII", 14: "XIV" };

const OPCIONES_CICLO = [
  { id: "I", titulo: "Ciclo I", subtitulo: "Mar – Jul", etiqueta: "Regular", icono: BookOpen, creditosSugeridos: 26 },
  { id: "II", titulo: "Ciclo II", subtitulo: "Ago – Dic", etiqueta: "Regular", icono: Calendar, creditosSugeridos: 26 },
  { id: "0", titulo: "Ciclo 0", subtitulo: "Ene – Feb", etiqueta: "Verano", icono: Sun, creditosSugeridos: 11 }
];

export default function ModalCreadorSemestre({
  tema,
  modo = "crear", // "crear" | "editar_cursos"
  semestreEditando = null,
  semestresExistentes = [],
  anioInicial,
  cicloInicial,
  cursosPendientes = [],
  asignacionCursos = {},
  cursosAprobadosReales = [],
  creditosRealesBase = 0,
  aprobadosSimulacion = [],
  planEstudiosCompleto = [],
  onConfirmarCrear,
  onConfirmarCursos,
  onCerrar
}) {
  const esModoCursos = modo === "editar_cursos" && Boolean(semestreEditando);
  const [paso, setPaso] = useState(esModoCursos ? 2 : 1);

  const [anio, setAnio] = useState(String(anioInicial || new Date().getFullYear()));
  const [ciclo, setCiclo] = useState(cicloInicial || "I");
  const [limiteCreditos, setLimiteCreditos] = useState(() =>
    esModoCursos && semestreEditando?.limiteCreditos
      ? Math.min(26, semestreEditando.limiteCreditos)
      : cicloInicial === "0"
        ? 11
        : 26
  );

  useEffect(() => {
    const manejarEsc = (e) => {
      if (e.key === "Escape") onCerrar?.();
    };
    window.addEventListener("keydown", manejarEsc);
    return () => window.removeEventListener("keydown", manejarEsc);
  }, [onCerrar]);

  // Cursos seleccionados en el paso 2
  const [seleccionados, setSeleccionados] = useState(() => {
    if (esModoCursos && semestreEditando) {
      return Object.keys(asignacionCursos).filter((cId) => asignacionCursos[cId] === semestreEditando.id);
    }
    return [];
  });

  const [busqueda, setBusqueda] = useState("");
  const [filtroCiclo, setFiltroCiclo] = useState("todos");

  const idSemestreActual = esModoCursos ? semestreEditando.id : `${anio}-${ciclo}`;
  const limiteActual = limiteCreditos;
  const yaExiste = !esModoCursos && semestresExistentes.some((s) => s.id === idSemestreActual);

  const aniosRapidos = useMemo(() => {
    const base = Math.max(new Date().getFullYear(), parseInt(anioInicial || new Date().getFullYear(), 10) - 1);
    return [base, base + 1, base + 2, base + 3].map(String);
  }, [anioInicial]);

  // Calcular cuántos cursos desbloquea cada asignatura
  const mapaDesbloqueo = useMemo(() => {
    const mapa = {};
    planEstudiosCompleto.forEach((c) => {
      mapa[c.id] = planEstudiosCompleto.filter((otro) => otro.requisitos.includes(c.id)).length;
    });
    return mapa;
  }, [planEstudiosCompleto]);

  // Determinar semestres previos cronológicamente al semestre que se está creando/editando
  const idsSemestresPrevios = useMemo(() => {
    const pesos = { "0": 0, I: 1, II: 2 };
    const [anioObjStr, cicloObj] = idSemestreActual.split("-");
    const anioObj = parseInt(anioObjStr, 10);
    const pesoObj = pesos[cicloObj] ?? 1;

    return semestresExistentes
      .filter((s) => {
        const a = parseInt(s.año, 10);
        const p = pesos[s.ciclo] ?? 1;
        return a < anioObj || (a === anioObj && p < pesoObj);
      })
      .map((s) => s.id);
  }, [semestresExistentes, idSemestreActual]);

  // Créditos acumulados antes de este semestre (reales + simulados previos aprobados)
  const creditosAcumuladosAntes = useMemo(() => {
    const crSimPrevios = planEstudiosCompleto.reduce((acc, c) => {
      if (cursosAprobadosReales.includes(c.id)) return acc;
      const semAsig = asignacionCursos[c.id];
      if (semAsig && idsSemestresPrevios.includes(semAsig) && aprobadosSimulacion.includes(c.id)) {
        return acc + (c.creditos || 0);
      }
      return acc;
    }, 0);
    return creditosRealesBase + crSimPrevios;
  }, [planEstudiosCompleto, cursosAprobadosReales, asignacionCursos, idsSemestresPrevios, aprobadosSimulacion, creditosRealesBase]);

  // Cursos habilitados para este semestre (respetando prerrequisitos, reqCreditos y excluyendo asignados en OTROS semestres)
  const cursosHabilitados = useMemo(() => {
    return cursosPendientes
      .filter((curso) => {
        const asignadoA = asignacionCursos[curso.id];
        if (asignadoA && asignadoA !== idSemestreActual) return false;
        if (curso.reqCreditos > 0 && creditosAcumuladosAntes < curso.reqCreditos) return false;
        if (!curso.requisitos || curso.requisitos.length === 0) return true;
        return curso.requisitos.every((reqId) => {
          if (cursosAprobadosReales.includes(reqId)) return true;
          const semReq = asignacionCursos[reqId];
          return Boolean(semReq && idsSemestresPrevios.includes(semReq) && aprobadosSimulacion.includes(reqId));
        });
      })
      .sort((a, b) => a.ciclo - b.ciclo || (mapaDesbloqueo[b.id] || 0) - (mapaDesbloqueo[a.id] || 0));
  }, [
    cursosPendientes,
    asignacionCursos,
    idSemestreActual,
    cursosAprobadosReales,
    idsSemestresPrevios,
    aprobadosSimulacion,
    mapaDesbloqueo,
    creditosAcumuladosAntes
  ]);

  const ciclosDisponibles = useMemo(() => {
    const unicos = Array.from(new Set(cursosHabilitados.map((c) => c.ciclo))).sort((a, b) => a - b);
    return unicos;
  }, [cursosHabilitados]);

  const cursosFiltrados = useMemo(() => {
    return cursosHabilitados.filter((c) => {
      if (filtroCiclo !== "todos" && c.ciclo !== filtroCiclo) return false;
      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase();
      return c.nombre.toLowerCase().includes(q) || c.id.toLowerCase().includes(q);
    });
  }, [cursosHabilitados, filtroCiclo, busqueda]);

  const creditosSeleccionados = useMemo(() => {
    return seleccionados.reduce((acc, id) => {
      const c = planEstudiosCompleto.find((item) => item.id === id);
      return acc + (c?.creditos || 0);
    }, 0);
  }, [seleccionados, planEstudiosCompleto]);

  const pctCreditos = Math.min(100, Math.round((creditosSeleccionados / (limiteActual || 22)) * 100));
  const excedido = creditosSeleccionados > limiteActual;

  const toggleCurso = (cursoId) => {
    setSeleccionados((prev) =>
      prev.includes(cursoId) ? prev.filter((id) => id !== cursoId) : [...prev, cursoId]
    );
  };

  const cambiarTipoCiclo = (nuevoTipo) => {
    setCiclo(nuevoTipo);
    const cfg = OPCIONES_CICLO.find((o) => o.id === nuevoTipo);
    if (cfg) setLimiteCreditos(cfg.creditosSugeridos);
  };

  const finalizar = (crearVacio = false) => {
    const topeSeguro = Math.max(1, Math.min(26, parseInt(limiteCreditos, 10) || 26));
    if (esModoCursos) {
      onConfirmarCursos(semestreEditando.id, seleccionados, topeSeguro);
    } else {
      onConfirmarCrear(
        {
          id: idSemestreActual,
          año: String(anio),
          ciclo,
          limiteCreditos: topeSeguro
        },
        crearVacio ? [] : seleccionados
      );
    }
  };

  const isDark = tema === "dark";
  const surface = `liquid-glass-modal ${isDark ? "text-slate-100" : "text-slate-900"}`;
  const subSurface = "liquid-glass-subtle";

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-xs sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div
        className={`w-full sm:max-w-xl max-h-[90dvh] rounded-t-3xl sm:rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${surface}`}
      >
        {/* Indicador táctil móvil */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className={`w-10 h-1 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
        </div>

        {/* Cabecera del Asistente */}
        <div className={`px-4 sm:px-5 pt-2 sm:pt-4 pb-3 border-b shrink-0 ${isDark ? "border-white/[0.08]" : "border-slate-200"}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {!esModoCursos && (
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono ${
                    paso === 1
                      ? "bg-blue-600 text-white"
                      : "bg-emerald-500/15 text-emerald-500"
                  }`}>
                    1. Periodo
                  </span>
                  <span className="text-slate-400 text-[10px]">→</span>
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold font-mono ${
                    paso === 2
                      ? "bg-blue-600 text-white"
                      : isDark ? "bg-white/[0.06] text-slate-400" : "bg-slate-100 text-slate-500"
                  }`}>
                    2. Cursos
                  </span>
                </div>
              )}
              <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                {esModoCursos
                  ? `Cursos de ${semestreEditando.id}`
                  : paso === 1
                    ? "Nuevo Semestre"
                    : `Elegir cursos · ${idSemestreActual}`}
              </h2>
              <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                {paso === 1
                  ? "Define el periodo y tu tope de créditos en un toque."
                  : `${cursosHabilitados.length} asignaturas cumplen prerrequisitos para este ciclo.`}
              </p>
            </div>

            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className={`p-2 rounded-xl border cursor-pointer transition-colors shrink-0 ${
                isDark
                  ? "bg-[#161c29] border-white/10 text-slate-400 hover:text-white"
                  : "bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── PASO 1: CONFIGURACIÓN VISUAL DEL SEMESTRE ── */}
        {paso === 1 && (
          <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
            {/* Tarjeta Vista Previa en Vivo */}
            <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
              yaExiste
                ? "bg-amber-500/10 border-amber-500/30"
                : isDark
                  ? "bg-blue-600/10 border-blue-500/25"
                  : "bg-blue-50/80 border-blue-200"
            }`}>
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-mono font-extrabold text-sm ${
                  yaExiste
                    ? "bg-amber-500/20 text-amber-500"
                    : "bg-blue-700 text-white"
                }`}>
                  {ciclo === "0" ? <Sun className="w-5 h-5" /> : <Layers className="w-5 h-5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                    {yaExiste ? "Este semestre ya existe" : "Vista previa del periodo"}
                  </div>
                  <div className={`text-base font-extrabold font-mono tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                    Semestre {idSemestreActual}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className={`text-[10px] block font-semibold ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Tope
                </span>
                <span className={`text-sm font-extrabold font-mono ${isDark ? "text-white" : "text-slate-900"}`}>
                  {limiteCreditos} CR
                </span>
              </div>
            </div>

            {/* Selector de Año */}
            <div className="space-y-2">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Año académico
              </label>
              <div className="grid grid-cols-4 gap-2">
                {aniosRapidos.map((a) => {
                  const activo = String(anio) === a;
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => setAnio(a)}
                      className={`py-2.5 rounded-xl border text-xs font-extrabold font-mono cursor-pointer transition-colors ${
                        activo
                          ? "bg-blue-700 border-blue-700 text-white"
                          : isDark
                            ? "bg-[#0b0e14] border-white/10 text-slate-300 hover:border-white/25"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      {a}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selector de Tipo de Ciclo (3 Tarjetas Visuales) */}
            <div className="space-y-2">
              <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                Tipo de ciclo
              </label>
              <div className="grid grid-cols-3 gap-2">
                {OPCIONES_CICLO.map((op) => {
                  const Icono = op.icono;
                  const activo = ciclo === op.id;
                  return (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => cambiarTipoCiclo(op.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                        activo
                          ? isDark
                            ? "bg-blue-600/15 border-blue-500 text-white"
                            : "bg-blue-50 border-blue-600 text-slate-900"
                          : `${subSurface} ${isDark ? "text-slate-300 hover:border-white/20" : "text-slate-700 hover:border-slate-300"}`
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icono className={`w-4 h-4 ${activo ? "text-blue-500" : "text-slate-400"}`} />
                        {activo && (
                          <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-extrabold">{op.titulo}</div>
                      <div className={`text-[10px] ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                        {op.subtitulo}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selector de Tope de Créditos (Máx. oficial UNP: 26 CR) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                  Límite de créditos (máx. 26 CR)
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLimiteCreditos((v) => Math.max(4, v - 1))}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${subSurface}`}
                    aria-label="Reducir créditos"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono text-xs font-extrabold w-12 text-center">
                    {limiteCreditos} CR
                  </span>
                  <button
                    type="button"
                    onClick={() => setLimiteCreditos((v) => Math.min(26, v + 1))}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${subSurface}`}
                    aria-label="Aumentar créditos"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {yaExiste && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-500 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>El semestre {idSemestreActual} ya está en tu plan. Elige otro año o ciclo.</span>
              </div>
            )}
          </div>
        )}

        {/* ── PASO 2: SELECCIÓN VISUAL DE CURSOS HABILITADOS ── */}
        {paso === 2 && (
          <div className="flex flex-col flex-1 min-h-0">
            {/* Barra Viva de Créditos + Buscador + Filtros de Ciclo */}
            <div className={`px-4 sm:px-5 py-3 border-b space-y-2.5 shrink-0 ${isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50/80"}`}>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-bold ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                    {seleccionados.length} {seleccionados.length === 1 ? "curso seleccionado" : "cursos seleccionados"}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-extrabold ${
                      excedido
                        ? "text-rose-500"
                        : creditosSeleccionados >= limiteActual * 0.85
                          ? "text-amber-500"
                          : "text-blue-600 dark:text-blue-400"
                    }`}>
                      {creditosSeleccionados} / {limiteActual} CR
                    </span>
                    {esModoCursos && (
                      <div className={`inline-flex items-center rounded-lg border overflow-hidden ${subSurface}`}>
                        <button
                          type="button"
                          onClick={() => setLimiteCreditos((v) => Math.max(6, v - 1))}
                          aria-label="Reducir tope de créditos"
                          className="px-1.5 py-0.5 text-slate-400 hover:text-blue-500 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setLimiteCreditos((v) => Math.min(26, v + 1))}
                          aria-label="Aumentar tope de créditos"
                          className="px-1.5 py-0.5 text-slate-400 hover:text-blue-500 cursor-pointer border-l border-white/10"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <div className={`w-full h-1.5 rounded-full overflow-hidden ${isDark ? "bg-slate-800" : "bg-slate-200"}`}>
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      excedido ? "bg-rose-500" : "bg-blue-600"
                    }`}
                    style={{ width: `${pctCreditos}%` }}
                  />
                </div>
                {excedido && (
                  <p className="text-[11px] font-semibold text-rose-500 flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Superas el límite de {limiteActual} créditos por {creditosSeleccionados - limiteActual} CR.
                  </p>
                )}
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar por nombre o código..."
                  className={`w-full pl-8 pr-8 py-2 rounded-xl border text-xs outline-none focus:border-blue-500 ${
                    isDark ? "bg-[#0b0e14] border-white/10 text-white placeholder-slate-500" : "bg-white border-slate-200 text-slate-900 placeholder-slate-400"
                  }`}
                />
                {busqueda && (
                  <button
                    type="button"
                    onClick={() => setBusqueda("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {ciclosDisponibles.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setFiltroCiclo("todos")}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 cursor-pointer transition-colors border ${
                      filtroCiclo === "todos"
                        ? "bg-blue-700 border-blue-700 text-white"
                        : `${surface} text-slate-400`
                    }`}
                  >
                    Todos ({cursosHabilitados.length})
                  </button>
                  {ciclosDisponibles.map((cNum) => (
                    <button
                      key={cNum}
                      type="button"
                      onClick={() => setFiltroCiclo(cNum)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono shrink-0 cursor-pointer transition-colors border ${
                        filtroCiclo === cNum
                          ? "bg-blue-700 border-blue-700 text-white"
                          : `${surface} text-slate-400`
                      }`}
                    >
                      C-{ROMANOS[cNum] || cNum}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Lista Táctil de Cursos Habilitados */}
            <div className="p-3.5 sm:p-4 overflow-y-auto space-y-2 flex-1">
              {cursosFiltrados.length === 0 ? (
                <div className="py-8 text-center space-y-1.5">
                  <Snowflake className="w-6 h-6 mx-auto text-slate-400 opacity-60" />
                  <p className={`text-xs font-bold ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                    No hay cursos disponibles con este filtro
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Verifica los prerrequisitos en ciclos anteriores o prueba otra búsqueda.
                  </p>
                </div>
              ) : (
                cursosFiltrados.map((curso) => {
                  const estaSel = seleccionados.includes(curso.id);
                  const abreCount = mapaDesbloqueo[curso.id] || 0;

                  return (
                    <button
                      key={curso.id}
                      type="button"
                      onClick={() => toggleCurso(curso.id)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        estaSel
                          ? isDark
                            ? "bg-blue-600/15 border-blue-500 text-white"
                            : "bg-blue-50 border-blue-600 text-slate-900"
                          : `${subSurface} ${isDark ? "hover:border-white/20" : "hover:border-slate-300"}`
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span className="font-bold text-blue-600 dark:text-blue-400">{curso.id}</span>
                          <span className="text-slate-400">·</span>
                          <span className={`font-semibold ${isDark ? "text-slate-300" : "text-slate-600"}`}>
                            {curso.creditos} CR
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-400">C-{ROMANOS[curso.ciclo] || curso.ciclo}</span>
                          {abreCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-sans font-bold text-[9px]">
                              <TrendingUp className="w-2.5 h-2.5" /> Abre {abreCount}
                            </span>
                          )}
                        </div>
                        <div className={`text-xs font-bold leading-snug ${isDark ? "text-slate-100" : "text-slate-900"}`}>
                          {curso.nombre}
                        </div>
                      </div>

                      <div className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        estaSel
                          ? "bg-blue-700 border-blue-700 text-white"
                          : isDark
                            ? "border-white/15 bg-[#121722]"
                            : "border-slate-300 bg-white"
                      }`}>
                        {estaSel ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5 text-slate-400" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Footer de Acciones */}
        <div className={`px-4 sm:px-5 py-3 border-t flex items-center justify-between gap-2 shrink-0 safe-bottom ${
          isDark ? "border-white/[0.08] bg-[#0e131d]" : "border-slate-200 bg-slate-50"
        }`}>
          {paso === 1 ? (
            <>
              <button
                type="button"
                disabled={yaExiste}
                onClick={() => finalizar(true)}
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer disabled:opacity-40 transition-colors ${
                  isDark
                    ? "bg-[#121722] border-white/10 text-slate-300 hover:text-white"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                Crear vacío
              </button>
              <button
                type="button"
                disabled={yaExiste}
                onClick={() => setPaso(2)}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Elegir cursos</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              {!esModoCursos ? (
                <button
                  type="button"
                  onClick={() => setPaso(1)}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                    isDark
                      ? "bg-[#121722] border-white/10 text-slate-300 hover:text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Atrás</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCerrar}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    isDark
                      ? "bg-[#121722] border-white/10 text-slate-300 hover:text-white"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  Cancelar
                </button>
              )}

              <button
                type="button"
                onClick={() => finalizar(false)}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>
                  {esModoCursos
                    ? `Guardar (${seleccionados.length} cursos · ${creditosSeleccionados} CR)`
                    : seleccionados.length > 0
                      ? `Crear ${idSemestreActual} (${seleccionados.length} · ${creditosSeleccionados} CR)`
                      : `Crear ${idSemestreActual}`}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
