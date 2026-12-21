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
  ShieldCheck,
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
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Carné / Tarjeta de Identificación Digital Universitaria (estilo Apple Wallet + Liquid Glass) */}
      <div
        className={`relative rounded-3xl overflow-hidden border transition-all duration-300 ${
          isDark
            ? "border-white/20 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.65)]"
            : "border-white/80 shadow-[0_18px_45px_-14px_rgba(15,23,42,0.22)]"
        }`}
      >
        {/* Fondo institucional degradado del carné */}
        <div
          className={`absolute inset-0 ${
            isDark
              ? "bg-gradient-to-br from-[#0b1f4b]/90 via-[#0f2c6b]/85 to-[#07122b]/95"
              : "bg-gradient-to-br from-[#1d4ed8]/92 via-[#1e40af]/88 to-[#0f172a]/94"
          }`}
          style={{ backdropFilter: "blur(20px) saturate(180%)", WebkitBackdropFilter: "blur(20px) saturate(180%)" }}
        />

        {/* Brillo especular diagonal tipo vidrio líquido */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 38%, transparent 55%, rgba(56,189,248,0.14) 100%)"
          }}
        />

        {/* Marca de agua sutil del logo SIGUNP */}
        <img
          src="/sigunp-logo.png"
          alt=""
          aria-hidden="true"
          style={{ clipPath: "circle(49% at 50% 50%)" }}
          className="absolute -right-10 -bottom-10 w-44 h-44 sm:w-52 sm:h-52 object-cover rounded-full opacity-[0.14] pointer-events-none select-none"
        />

        {/* Contenido del Carné */}
        <div className="relative z-10 p-4 sm:p-6 text-white space-y-4 sm:space-y-5">
          {/* Franja Superior Institucional */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/25 p-0.5 shrink-0 overflow-hidden backdrop-blur-md">
                <img
                  src="/sigunp-logo.png"
                  alt="SIGUNP"
                  style={{ clipPath: "circle(49% at 50% 50%)" }}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase text-white/95 truncate">
                  Universidad Nacional de Piura
                </div>
                <div className="text-[9px] sm:text-[10px] font-semibold tracking-widest uppercase text-blue-200/85 truncate">
                  Carné Digital Estudiantil · SIGUNP
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {infoCarrera?.siglaFacultad && (
                <span className="px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 font-mono text-[10px] font-extrabold tracking-wider text-white">
                  {infoCarrera.siglaFacultad}
                </span>
              )}
              <span className="px-2 py-0.5 rounded-lg bg-emerald-400/20 border border-emerald-300/35 text-[9px] font-extrabold uppercase tracking-wider text-emerald-200 inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Activo
              </span>
            </div>
          </div>

          {/* Cuerpo Central: Avatar + Nombre Real + Carrera */}
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 border border-white/30 backdrop-blur-md flex items-center justify-center font-black text-xl sm:text-2xl tracking-tight text-white shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]">
              {iniciales}
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200/80">
                Estudiante
              </div>
              <h1 className="text-base sm:text-xl font-black tracking-tight leading-tight text-white break-words">
                {`${nombres} ${apellidos}`.trim() || "ESTUDIANTE UNP"}
              </h1>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-blue-100/95">
                <BookOpenCheck className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span className="truncate">{escuela || infoCarrera?.nombre || "—"}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium text-blue-200/80">
                <Building2 className="w-3 h-3 text-blue-300 shrink-0" />
                <span className="truncate">{facultad || infoCarrera?.facultad || "—"}</span>
              </div>
            </div>
          </div>

          {/* Tira Inferior de Credenciales (Usuario, Código UNP, Plan) */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15">
            <div className="px-2.5 py-2 rounded-xl bg-black/20 border border-white/10 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200/75 flex items-center gap-1">
                <AtSign className="w-2.5 h-2.5" />
                Usuario
              </span>
              <div className="font-mono text-[11px] sm:text-xs font-extrabold text-white truncate mt-0.5">
                {username || "—"}
              </div>
            </div>

            <div className="px-2.5 py-2 rounded-xl bg-black/20 border border-white/10 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200/75 flex items-center gap-1">
                <IdCard className="w-2.5 h-2.5" />
                Código UNP
              </span>
              <div className={`font-mono text-[11px] sm:text-xs font-extrabold truncate mt-0.5 ${
                codigoUni ? "text-white" : "text-blue-200/60"
              }`}>
                {codigoUni || "OPCIONAL"}
              </div>
            </div>

            <div className="px-2.5 py-2 rounded-xl bg-black/20 border border-white/10 min-w-0">
              <span className="text-[9px] font-bold uppercase tracking-wider text-blue-200/75 flex items-center gap-1">
                <ShieldCheck className="w-2.5 h-2.5 text-emerald-300" />
                Plan Oficial
              </span>
              <div className="font-mono text-[11px] sm:text-xs font-extrabold text-white truncate mt-0.5">
                {infoCarrera?.planCodigo || "UNP"} · {infoCarrera?.duracionCiclos || 10}C
              </div>
            </div>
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
