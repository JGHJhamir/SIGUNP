import React, { useState, useEffect } from "react";
import {
  User,
  AtSign,
  IdCard,
  Building2,
  BookOpenCheck,
  Save,
  CheckCircle2,
  AlertCircle,
  GraduationCap,
  Loader2
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import { obtenerIdentificadorEstudiante, obtenerCarreraActiva } from "../../lib/sesion";
import { obtenerInfoCarrera } from "../../datos/planesEstudio";

function aMayusculasSinTildes(str = "", permitirEspacios = true) {
  const conMarca = String(str || "").replace(/[ñÑ]/g, "__ENIE__");
  const sinTildes = conMarca
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/__ENIE__/g, "Ñ")
    .toUpperCase();
  if (permitirEspacios) {
    return sinTildes.replace(/[^A-ZÑ\s]/g, "");
  }
  return sinTildes.replace(/[^A-Z0-9-]/g, "");
}

export default function PerfilEstudiante() {
  const { tema } = useTema();
  const isDark = tema === "dark";

  const [username, setUsername] = useState(() => (localStorage.getItem("usernameEstudiante") || "").toUpperCase());
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [codigoUni, setCodigoUni] = useState(() => (localStorage.getItem("codigoUniversitario") || "").toUpperCase());
  const [facultad, setFacultad] = useState(() => localStorage.getItem("facultadEstudiante") || "");
  const [escuela, setEscuela] = useState(() => localStorage.getItem("escuelaEstudiante") || "");

  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const identificador = obtenerIdentificadorEstudiante();
  const infoCarrera = obtenerInfoCarrera(obtenerCarreraActiva());

  useEffect(() => {
    let activo = true;
    const cargarPerfil = async () => {
      const nombreGuardado = (localStorage.getItem("nombreEstudiante") || "").trim();
      if (nombreGuardado) {
        const partes = nombreGuardado.split(/\s+/);
        setNombres(partes[0] || "");
        setApellidos(partes.slice(1).join(" ") || "");
      }

      if (!identificador) return;
      setCargando(true);
      try {
        const { data, error } = await supabase.rpc("obtener_perfil_estudiante", {
          p_identificador: identificador
        });
        if (!activo) return;
        if (!error && data?.ok && data.estudiante) {
          const est = data.estudiante;
          setUsername((est.username || "").toUpperCase());
          setNombres(est.nombres || "");
          setApellidos(est.apellidos || "");
          setCodigoUni((est.codigo_universitario || "").toUpperCase());
          if (est.facultad) setFacultad(est.facultad);
          if (est.escuela) setEscuela(est.escuela);

          const nombreCompleto = `${est.nombres || ""} ${est.apellidos || ""}`.trim();
          if (nombreCompleto) localStorage.setItem("nombreEstudiante", nombreCompleto);
          if (est.username) localStorage.setItem("usernameEstudiante", est.username.toUpperCase());
          if (est.codigo_universitario) {
            localStorage.setItem("codigoUniversitario", est.codigo_universitario.toUpperCase());
          } else {
            localStorage.removeItem("codigoUniversitario");
          }
        }
      } catch (e) {
        console.warn("Error cargando perfil:", e);
      } finally {
        if (activo) setCargando(false);
      }
    };

    cargarPerfil();
    return () => {
      activo = false;
    };
  }, [identificador]);

  const guardarPerfil = async (e) => {
    e.preventDefault();
    setMensaje(null);

    const nomLimpio = aMayusculasSinTildes(nombres, true).trim();
    const apeLimpio = aMayusculasSinTildes(apellidos, true).trim();
    const codLimpio = aMayusculasSinTildes(codigoUni, false).trim();

    if (nomLimpio.length < 2 || apeLimpio.length < 2) {
      setMensaje({ tipo: "error", texto: "Ingresa tus nombres y apellidos completos." });
      return;
    }

    setGuardando(true);
    try {
      const { data, error } = await supabase.rpc("actualizar_perfil_estudiante", {
        p_username: username || identificador,
        p_nombres: nomLimpio,
        p_apellidos: apeLimpio,
        p_codigo_universitario: codLimpio || null
      });

      if (error || !data?.ok) {
        setMensaje({
          tipo: "error",
          texto: data?.error || "No se pudieron guardar los cambios."
        });
        return;
      }

      const nombreCompleto = `${nomLimpio} ${apeLimpio}`.trim();
      setNombres(nomLimpio);
      setApellidos(apeLimpio);
      setCodigoUni(codLimpio);

      localStorage.setItem("nombreEstudiante", nombreCompleto);
      if (codLimpio) {
        localStorage.setItem("codigoUniversitario", codLimpio);
      } else {
        localStorage.removeItem("codigoUniversitario");
      }

      setMensaje({ tipo: "success", texto: "Perfil actualizado correctamente." });
    } catch (err) {
      console.error("Error guardando perfil:", err);
      setMensaje({ tipo: "error", texto: "Error de conexión al guardar tu perfil." });
    } finally {
      setGuardando(false);
    }
  };

  const iniciales = `${(nombres || "E").charAt(0)}${(apellidos || "U").charAt(0)}`.toUpperCase();

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold uppercase outline-none transition-all ${
    isDark
      ? "bg-white/[0.06] border-white/[0.12] text-white placeholder-slate-400 focus:border-blue-400 focus:bg-white/[0.10]"
      : "bg-white/75 border-white/85 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white"
  }`;

  const labelClass = `text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
    isDark ? "text-slate-300" : "text-slate-700"
  }`;

  return (
    <div className="max-w-2xl mx-auto space-y-3 sm:space-y-4">
      {/* Tarjeta de Identidad del Estudiante */}
      <div className="rounded-2xl liquid-glass p-4 sm:p-5 flex items-center gap-3.5">
        <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 text-white font-black text-lg flex items-center justify-center shrink-0 shadow-lg shadow-blue-600/25">
          {iniciales}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {username && (
              <span className="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold bg-blue-500/15 text-blue-500 dark:text-blue-400 inline-flex items-center gap-1">
                <AtSign className="w-2.5 h-2.5" />
                {username}
              </span>
            )}
            {infoCarrera?.siglaFacultad && (
              <span className={`px-2 py-0.5 rounded-md font-mono text-[10px] font-bold ${
                isDark ? "bg-white/[0.08] text-slate-300" : "bg-white/80 text-slate-600"
              }`}>
                {infoCarrera.siglaFacultad} · Plan {infoCarrera.planCodigo}
              </span>
            )}
          </div>
          <h1 className={`text-base sm:text-xl font-extrabold tracking-tight truncate mt-1 ${
            isDark ? "text-white" : "text-slate-900"
          }`}>
            {`${nombres} ${apellidos}`.trim() || "MI PERFIL"}
          </h1>
          <p className={`text-xs truncate ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
            {escuela || infoCarrera?.nombre}
          </p>
        </div>
      </div>

      {/* Ficha Académica (Solo lectura) */}
      <div className="rounded-2xl liquid-glass p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
          <GraduationCap className="w-4 h-4" />
          <span>Datos Académicos</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl liquid-glass-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <Building2 className="w-3 h-3 text-blue-500" />
              Facultad
            </span>
            <p className={`text-xs font-bold leading-snug ${isDark ? "text-slate-100" : "text-slate-900"}`}>
              {facultad || infoCarrera?.facultad || "—"}
            </p>
          </div>

          <div className="p-3 rounded-xl liquid-glass-subtle space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <BookOpenCheck className="w-3 h-3 text-emerald-500" />
              Escuela Profesional
            </span>
            <p className={`text-xs font-bold leading-snug ${isDark ? "text-slate-100" : "text-slate-900"}`}>
              {escuela || infoCarrera?.nombre || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Formulario Editable: Solo Nombres, Apellidos y Código Universitario (opcional) */}
      <form onSubmit={guardarPerfil} className="rounded-2xl liquid-glass p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className={`text-sm sm:text-base font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Editar información
            </h2>
            <p className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Puedes actualizar tus nombres o vincular tu código universitario cuando desees.
            </p>
          </div>
          {cargando && <Loader2 className="w-4 h-4 text-blue-500 animate-spin shrink-0" />}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Nombres</span>
            </label>
            <input
              type="text"
              value={nombres}
              onChange={(e) => {
                setMensaje(null);
                setNombres(aMayusculasSinTildes(e.target.value, true));
              }}
              placeholder="EJ. JHAMIR ALEXIS"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className={labelClass}>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Apellidos</span>
            </label>
            <input
              type="text"
              value={apellidos}
              onChange={(e) => {
                setMensaje(null);
                setApellidos(aMayusculasSinTildes(e.target.value, true));
              }}
              placeholder="EJ. GARCIA HUAMAN"
              className={inputClass}
              required
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
              isDark ? "text-slate-300" : "text-slate-700"
            }`}>
              <IdCard className="w-3.5 h-3.5 text-emerald-500" />
              <span>Código Universitario</span>
            </label>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
              isDark ? "bg-white/[0.06] text-slate-400" : "bg-slate-200/70 text-slate-600"
            }`}>
              Opcional
            </span>
          </div>
          <input
            type="text"
            value={codigoUni}
            onChange={(e) => {
              setMensaje(null);
              setCodigoUni(aMayusculasSinTildes(e.target.value, false).slice(0, 15));
            }}
            placeholder="EJ. 0512023045 (OPCIONAL)"
            className={`${inputClass} font-mono`}
          />
        </div>

        {mensaje && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
              mensaje.tipo === "error"
                ? "bg-rose-500/15 border-rose-500/30 text-rose-500"
                : "bg-emerald-500/15 border-emerald-500/30 text-emerald-500"
            }`}
          >
            {mensaje.tipo === "error" ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={guardando}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg shadow-blue-600/25"
        >
          {guardando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>{guardando ? "Guardando..." : "Guardar cambios"}</span>
        </button>
      </form>
    </div>
  );
}
