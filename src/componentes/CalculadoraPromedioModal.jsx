import React, { useState, useEffect, useMemo } from "react";
import { X, Calculator, Plus, Trash2, RotateCcw, Award } from "lucide-react";
import { useTema } from "../contexto/ContextoTema";

export default function CalculadoraPromedioModal({
  abierto,
  alCerrar,
  cursosSemestre = [],
  periodoActivo = "2026-II",
  carreraKey = "informatica"
}) {
  const { tema } = useTema();
  const storageKey = `calc_promedio_${carreraKey}_${periodoActivo}`;

  const [filas, setFilas] = useState([]);
  const [metaPromedio, setMetaPromedio] = useState(14);

  useEffect(() => {
    if (!abierto) return;
    try {
      const guardado = localStorage.getItem(storageKey);
      if (guardado) {
        const parsed = JSON.parse(guardado);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setFilas(parsed);
          return;
        }
      }
    } catch {
      // continuar con inicialización por cursos inscritos
    }

    if (cursosSemestre.length > 0) {
      setFilas(
        cursosSemestre.map((c) => ({
          id: c.id,
          nombre: c.nombre,
          creditos: Number(c.creditos) || 4,
          nota: ""
        }))
      );
    } else {
      setFilas([
        { id: "C1", nombre: "Curso 1", creditos: 4, nota: "" },
        { id: "C2", nombre: "Curso 2", creditos: 4, nota: "" },
        { id: "C3", nombre: "Curso 3", creditos: 3, nota: "" },
        { id: "C4", nombre: "Curso 4", creditos: 3, nota: "" }
      ]);
    }
  }, [abierto, cursosSemestre, storageKey]);

  const actualizarFilas = (nuevas) => {
    setFilas(nuevas);
    localStorage.setItem(storageKey, JSON.stringify(nuevas));
  };

  const cambiarCampo = (idx, campo, valor) => {
    const copia = filas.map((f, i) => {
      if (i !== idx) return f;
      if (campo === "nota") {
        if (valor === "") return { ...f, nota: "" };
        const num = Math.max(0, Math.min(20, Number(valor)));
        return { ...f, nota: Number.isNaN(num) ? "" : num };
      }
      if (campo === "creditos") {
        return { ...f, creditos: Math.max(1, Math.min(10, Number(valor) || 1)) };
      }
      return { ...f, [campo]: valor };
    });
    actualizarFilas(copia);
  };

  const agregarFila = () => {
    actualizarFilas([
      ...filas,
      { id: `C-${Date.now()}`, nombre: `Curso ${filas.length + 1}`, creditos: 3, nota: "" }
    ]);
  };

  const eliminarFila = (idx) => {
    actualizarFilas(filas.filter((_, i) => i !== idx));
  };

  const limpiarNotas = () => {
    actualizarFilas(filas.map((f) => ({ ...f, nota: "" })));
  };

  const resumen = useMemo(() => {
    let crTotales = 0;
    let crConNota = 0;
    let sumaPonderada = 0;

    filas.forEach((f) => {
      const cr = Number(f.creditos) || 0;
      crTotales += cr;
      if (f.nota !== "" && !Number.isNaN(Number(f.nota))) {
        crConNota += cr;
        sumaPonderada += Number(f.nota) * cr;
      }
    });

    const promedioActual = crConNota > 0 ? sumaPonderada / crConNota : 0;
    const crRestantes = crTotales - crConNota;
    let notaNecesaria = null;
    if (crRestantes > 0 && crTotales > 0) {
      notaNecesaria = (metaPromedio * crTotales - sumaPonderada) / crRestantes;
    }

    return { crTotales, crConNota, crRestantes, promedioActual, notaNecesaria };
  }, [filas, metaPromedio]);

  if (!abierto) return null;

  const estadoTexto =
    resumen.crConNota === 0
      ? "Ingresa notas (0–20)"
      : resumen.promedioActual >= 14
        ? "Tercio Superior"
        : resumen.promedioActual >= 10.5
          ? "Aprobado"
          : "En riesgo";

  const estadoColor =
    resumen.crConNota === 0
      ? "text-slate-400"
      : resumen.promedioActual >= 14
        ? "text-emerald-500"
        : resumen.promedioActual >= 10.5
          ? "text-blue-500"
          : "text-rose-500";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-fadeIn">
      <div className={`w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl border overflow-hidden ${
        tema === "dark" ? "bg-[#121722] border-white/10 text-slate-100" : "bg-white border-slate-200 text-slate-900 shadow-xl"
      }`}>
        {/* Header */}
        <div className={`px-4 py-3.5 border-b flex items-center justify-between ${
          tema === "dark" ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-blue-500" />
            <div>
              <h3 className="text-sm font-extrabold">Calculadora de Promedio Ponderado</h3>
              <p className="text-[10px] text-slate-400">Escala vigesimal UNP (0–20) · {periodoActivo}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* KPI Promedio + Meta */}
        <div className={`px-4 py-3 border-b grid grid-cols-2 gap-2.5 ${
          tema === "dark" ? "bg-[#0b0e14] border-white/[0.08]" : "bg-slate-50 border-slate-200"
        }`}>
          <div>
            <span className="text-[10px] font-semibold text-slate-400 block">Promedio Ponderado</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-extrabold font-mono">
                {resumen.crConNota > 0 ? resumen.promedioActual.toFixed(2) : "--"}
              </span>
              <span className={`text-[11px] font-bold ${estadoColor}`}>{estadoTexto}</span>
            </div>
          </div>

          <div className="flex flex-col justify-between items-end">
            <div className="flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-[10px] font-semibold text-slate-400">Meta:</span>
              <select
                value={metaPromedio}
                onChange={(e) => setMetaPromedio(Number(e.target.value))}
                className={`px-1.5 py-0.5 rounded-md border text-[11px] font-mono font-bold ${
                  tema === "dark" ? "bg-[#121722] border-white/10 text-white" : "bg-white border-slate-200"
                }`}
              >
                <option value={11}>11</option>
                <option value={13}>13</option>
                <option value={14}>14</option>
                <option value={16}>16</option>
              </select>
            </div>
            {resumen.notaNecesaria !== null && (
              <span className={`text-[10px] font-semibold text-right ${
                resumen.notaNecesaria > 20 ? "text-rose-500" : "text-slate-400"
              }`}>
                {resumen.notaNecesaria > 20
                  ? "Meta inalcanzable (>20)"
                  : resumen.notaNecesaria <= 0
                    ? "Meta ya asegurada"
                    : `Necesitas ${resumen.notaNecesaria.toFixed(1)} en faltantes`}
              </span>
            )}
          </div>
        </div>

        {/* Lista de cursos */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filas.map((fila, idx) => (
            <div
              key={fila.id || idx}
              className={`p-2.5 rounded-xl border flex items-center gap-2 ${
                tema === "dark" ? "bg-[#0b0e14] border-white/[0.08]" : "bg-slate-50 border-slate-200"
              }`}
            >
              <input
                type="text"
                value={fila.nombre}
                onChange={(e) => cambiarCampo(idx, "nombre", e.target.value)}
                className="flex-1 min-w-0 bg-transparent text-xs font-semibold outline-none truncate"
              />
              <div className="flex items-center gap-1 shrink-0">
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={fila.creditos}
                  onChange={(e) => cambiarCampo(idx, "creditos", e.target.value)}
                  className={`w-11 px-1.5 py-1 rounded-lg border text-center font-mono text-xs ${
                    tema === "dark" ? "bg-[#121722] border-white/10" : "bg-white border-slate-200"
                  }`}
                  title="Créditos"
                />
                <span className="text-[10px] text-slate-400">CR</span>
              </div>
              <input
                type="number"
                min={0}
                max={20}
                step="0.5"
                placeholder="Nota"
                value={fila.nota}
                onChange={(e) => cambiarCampo(idx, "nota", e.target.value)}
                className={`w-16 px-2 py-1 rounded-lg border text-center font-mono text-xs font-bold outline-none focus:border-blue-500 ${
                  tema === "dark" ? "bg-[#121722] border-white/10 text-white" : "bg-white border-slate-300 text-slate-900"
                }`}
              />
              <button
                type="button"
                onClick={() => eliminarFila(idx)}
                className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                title="Quitar"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Footer Acciones */}
        <div className={`px-4 py-3 border-t flex items-center justify-between gap-2 ${
          tema === "dark" ? "border-white/[0.08]" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={agregarFila}
              className="px-3 py-1.5 rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Curso
            </button>
            <button
              type="button"
              onClick={limpiarNotas}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Limpiar
            </button>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            Total: {resumen.crTotales} CR
          </span>
        </div>
      </div>
    </div>
  );
}
