import React, { useEffect, useState } from "react";
import { Delete, Eye, EyeOff, RotateCcw } from "lucide-react";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function TecladoPinVirtual({
  tema,
  valor = "",
  onChange,
  onCompleto,
  deshabilitado = false,
  etiqueta = "PIN de 6 dígitos",
  mostrarToggle = true,
  escucharTecladoFisico = true
}) {
  const isDark = tema === "dark";
  const [mostrarDigitos, setMostrarDigitos] = useState(false);

  const agregarDigito = (d) => {
    if (deshabilitado || valor.length >= 6) return;
    const siguiente = (valor + d).slice(0, 6);
    onChange(siguiente);
    if (siguiente.length === 6 && typeof onCompleto === "function") {
      onCompleto(siguiente);
    }
  };

  const borrarUltimo = () => {
    if (deshabilitado || valor.length === 0) return;
    onChange(valor.slice(0, -1));
  };

  const limpiarTodo = () => {
    if (deshabilitado || valor.length === 0) return;
    onChange("");
  };

  useEffect(() => {
    if (!escucharTecladoFisico || deshabilitado) return;
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        agregarDigito(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        borrarUltimo();
      } else if (e.key === "Escape") {
        e.preventDefault();
        limpiarTodo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valor, deshabilitado, escucharTecladoFisico]);

  const btnGlass = isDark
    ? "bg-white/[0.06] hover:bg-white/[0.13] active:scale-95 active:bg-blue-500/25 border-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
    : "bg-white/75 hover:bg-white active:scale-95 active:bg-blue-50 border-white/80 text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.06),inset_0_1px_0_rgba(255,255,255,0.95)]";

  return (
    <div className="space-y-3 select-none">
      {/* Cabecera de etiqueta + mostrar/ocultar */}
      <div className="flex items-center justify-between px-0.5">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? "text-slate-300" : "text-slate-600"}`}>
          {etiqueta}
        </span>
        {mostrarToggle && (
          <button
            type="button"
            onClick={() => setMostrarDigitos((v) => !v)}
            className={`text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
              isDark ? "text-slate-400 hover:text-blue-400" : "text-slate-500 hover:text-blue-700"
            }`}
          >
            {mostrarDigitos ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{mostrarDigitos ? "Ocultar" : "Ver"}</span>
          </button>
        )}
      </div>

      {/* 6 Celdas Visuales del PIN */}
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 6 }).map((_, idx) => {
          const digito = valor[idx];
          const lleno = digito !== undefined;
          const activo = idx === valor.length && !deshabilitado;
          return (
            <div
              key={idx}
              className={`h-11 sm:h-12 rounded-xl border flex items-center justify-center font-mono text-base font-extrabold transition-all duration-150 ${
                lleno
                  ? isDark
                    ? "bg-blue-500/20 border-blue-400/60 text-white shadow-[0_0_12px_rgba(59,130,246,0.22)]"
                    : "bg-blue-50/90 border-blue-500/70 text-blue-900 shadow-xs"
                  : activo
                    ? isDark
                      ? "bg-white/[0.08] border-blue-400/70 ring-2 ring-blue-500/25"
                      : "bg-white/90 border-blue-500 ring-2 ring-blue-500/20"
                    : isDark
                      ? "bg-white/[0.04] border-white/[0.10] text-slate-500"
                      : "bg-white/55 border-slate-200/90 text-slate-400"
              }`}
            >
              {lleno ? (
                mostrarDigitos ? (
                  <span>{digito}</span>
                ) : (
                  <span className={`w-2.5 h-2.5 rounded-full ${isDark ? "bg-blue-300" : "bg-blue-700"}`} />
                )
              ) : (
                <span className={`w-1.5 h-1.5 rounded-full ${isDark ? "bg-white/15" : "bg-slate-300"}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Teclado Numérico Virtual Liquid Glass (3x4) */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        {TECLAS.map((num) => (
          <button
            key={num}
            type="button"
            disabled={deshabilitado || valor.length >= 6}
            onClick={() => agregarDigito(num)}
            className={`h-11 sm:h-12 rounded-xl border font-mono text-base sm:text-lg font-extrabold transition-all cursor-pointer disabled:opacity-40 ${btnGlass}`}
          >
            {num}
          </button>
        ))}

        {/* Limpiar */}
        <button
          type="button"
          disabled={deshabilitado || valor.length === 0}
          onClick={limpiarTodo}
          title="Limpiar PIN"
          aria-label="Limpiar PIN"
          className={`h-11 sm:h-12 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-35 ${
            isDark
              ? "bg-white/[0.04] hover:bg-white/[0.10] active:scale-95 border-white/[0.10] text-slate-400 hover:text-white"
              : "bg-white/60 hover:bg-white active:scale-95 border-white/80 text-slate-500 hover:text-slate-900"
          }`}
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        {/* 0 */}
        <button
          type="button"
          disabled={deshabilitado || valor.length >= 6}
          onClick={() => agregarDigito("0")}
          className={`h-11 sm:h-12 rounded-xl border font-mono text-base sm:text-lg font-extrabold transition-all cursor-pointer disabled:opacity-40 ${btnGlass}`}
        >
          0
        </button>

        {/* Borrar */}
        <button
          type="button"
          disabled={deshabilitado || valor.length === 0}
          onClick={borrarUltimo}
          title="Borrar dígito"
          aria-label="Borrar dígito"
          className={`h-11 sm:h-12 rounded-xl border flex items-center justify-center transition-all cursor-pointer disabled:opacity-35 ${
            isDark
              ? "bg-rose-500/10 hover:bg-rose-500/20 active:scale-95 border-rose-500/25 text-rose-400"
              : "bg-rose-50/80 hover:bg-rose-100/90 active:scale-95 border-rose-200/80 text-rose-600"
          }`}
        >
          <Delete className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
