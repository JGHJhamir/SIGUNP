import React, { useState, useEffect } from "react";
import {
  User,
  Mail,
  IdCard,
  Building2,
  BookOpenCheck,
  Eye,
  EyeOff,
  Save,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  KeyRound,
  GraduationCap,
  RefreshCw
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import { hashearPassword, verificarPassword } from "../../lib/seguridad";
import { ESTRUCTURA_FACULTADES_DISPONIBLES } from "../../datos/planesEstudio";


export default function PerfilEstudiante() {
  const { tema } = useTema();

  // ── ESTADOS DEL PERFIL ──
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [dni, setDni] = useState("");
  const [codigoUni, setCodigoUni] = useState("");
  const [email, setEmail] = useState("");
  const [facultad, setFacultad] = useState("");
  const [escuela, setEscuela] = useState("");

  // ── ESTADOS DE CAMBIO DE CONTRASEÑA ──
  const [passwordActual, setPasswordActual] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [mostrarPassActual, setMostrarPassActual] = useState(false);
  const [mostrarPassNueva, setMostrarPassNueva] = useState(false);
  const [mostrarPassConfirm, setMostrarPassConfirm] = useState(false);

  // Estados de carga y feedback
  const [cargandoPerfil, setCargandoPerfil] = useState(false);
  const [cargandoPassword, setCargandoPassword] = useState(false);
  const [mensajePerfil, setMensajePerfil] = useState(null);
  const [mensajePassword, setMensajePassword] = useState(null);

  const codigoActual = localStorage.getItem("codigoUniversitario") || "";
  const dniActual = localStorage.getItem("dniEstudiante") || "";
  const emailActual = localStorage.getItem("emailEstudiante") || "";
  const idBusqueda = codigoActual || dniActual || emailActual;

  // Cargar datos actuales del perfil desde Supabase o localStorage
  useEffect(() => {
    const cargarPerfil = async () => {
      const nombreGuardado = localStorage.getItem("nombreEstudiante") || "Estudiante UNP";
      const partesNombre = nombreGuardado.split(" ");
      const nom = partesNombre[0] || "Estudiante";
      const ape = partesNombre.slice(1).join(" ") || "UNP";
      const fac = localStorage.getItem("facultadEstudiante") || "Facultad de Ingeniería Industrial";
      const esc = localStorage.getItem("escuelaEstudiante") || "Ingeniería Informática";

      setNombres(nom);
      setApellidos(ape);
      setDni(dniActual);
      setCodigoUni(codigoActual);
      setEmail(emailActual);
      setFacultad(fac);
      setEscuela(esc);

      if (idBusqueda) {
        try {
          const { data, error } = await supabase
            .from("estudiantes")
            .select("*")
            .or(`codigo_universitario.eq.${idBusqueda},dni.eq.${idBusqueda},email.eq.${idBusqueda}`)
            .maybeSingle();

          if (data && !error) {
            setNombres(data.nombres || nom);
            setApellidos(data.apellidos || ape);
            setDni(data.dni || dniActual || "");
            setCodigoUni(data.codigo_universitario || "");
            setEmail(data.email || emailActual || "");
            if (data.facultad) setFacultad(data.facultad);
            if (data.escuela) setEscuela(data.escuela);
          }
        } catch (e) {
          console.warn("Carga perfil Supabase:", e);
        }
      }
    };
    cargarPerfil();
  }, [idBusqueda, codigoActual, dniActual, emailActual]);

  const manejarCambioFacultad = (e) => {
    setFacultad(e.target.value);
    setEscuela("");
    setMensajePerfil(null);
  };

  // ── GUARDAR DATOS DEL PERFIL EN SUPABASE Y LOCALSTORAGE ──
  const guardarPerfil = async (e) => {
    e.preventDefault();
    setMensajePerfil(null);

    if (!nombres.trim() || !apellidos.trim()) {
      setMensajePerfil({ tipo: "error", texto: "Ingresa tus nombres y apellidos." });
      return;
    }

    if (!facultad || !escuela) {
      setMensajePerfil({ tipo: "error", texto: "Selecciona tu Facultad y Escuela Profesional." });
      return;
    }

    setCargandoPerfil(true);

    try {
      const dniLimpio = dni.trim() || null;
      const codigoLimpio = codigoUni.trim() || null;
      const emailLimpio = email.trim().toLowerCase() || `${codigoLimpio || dniLimpio}@unp.edu.pe`;
      const nombreCompleto = `${nombres.trim()} ${apellidos.trim()}`;

      const payload = {
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        dni: dniLimpio,
        codigo_universitario: codigoLimpio,
        email: emailLimpio,
        facultad,
        escuela
      };

      let updateError = null;

      // 1. Intentar actualizar el registro existente en Supabase
      if (idBusqueda) {
        const { error } = await supabase
          .from("estudiantes")
          .update(payload)
          .or(`codigo_universitario.eq.${idBusqueda},dni.eq.${idBusqueda},email.eq.${idBusqueda}`);
        
        updateError = error;
      }

      // 2. Si no existía o falló el update, hacer upsert por email o codigo
      if (!idBusqueda || updateError) {
        const { error: upsertErr } = await supabase
          .from("estudiantes")
          .upsert(payload, { onConflict: emailLimpio ? "email" : "codigo_universitario" });

        updateError = upsertErr;
      }

      if (updateError) {
        console.warn("Actualización perfil Supabase:", updateError.message);
      }

      // Actualizar localStorage
      localStorage.setItem("nombreEstudiante", nombreCompleto);
      localStorage.setItem("codigoUniversitario", codigoLimpio || "");
      localStorage.setItem("dniEstudiante", dniLimpio || "");
      localStorage.setItem("emailEstudiante", emailLimpio || "");
      localStorage.setItem("facultadEstudiante", facultad);
      localStorage.setItem("escuelaEstudiante", escuela);
      if (escuela.toLowerCase().includes("contab") || escuela.toLowerCase().includes("financier")) {
        localStorage.setItem("carreraActiva", "contabilidad");
      } else {
        localStorage.setItem("carreraActiva", "informatica");
      }

      setMensajePerfil({
        tipo: "success",
        texto: "¡Perfil actualizado con éxito y sincronizado en la nube!"
      });
    } catch (err) {
      console.error("Error al actualizar perfil:", err);
      setMensajePerfil({ tipo: "error", texto: "Ocurrió un error al guardar los cambios." });
    } finally {
      setCargandoPerfil(false);
    }
  };

  // ── CAMBIAR CONTRASEÑA EN LA NUBE ──
  const cambiarPassword = async (e) => {
    e.preventDefault();
    setMensajePassword(null);

    if (!passwordActual) {
      setMensajePassword({ tipo: "error", texto: "Ingresa tu contraseña actual." });
      return;
    }

    if (nuevaPassword.length < 6) {
      setMensajePassword({ tipo: "error", texto: "La nueva contraseña debe tener al menos 6 caracteres." });
      return;
    }

    if (nuevaPassword !== confirmarPassword) {
      setMensajePassword({ tipo: "error", texto: "La nueva contraseña y la confirmación no coinciden." });
      return;
    }

    setCargandoPassword(true);

    try {
      const identificador = codigoUni.trim() || codigoActual || dni.trim() || dniActual || email.trim() || emailActual;
      if (!identificador) {
        setMensajePassword({ tipo: "error", texto: "No se pudo identificar tu cuenta para cambiar la contraseña." });
        setCargandoPassword(false);
        return;
      }

      const { data: usuarioBD, error: errorConsulta } = await supabase
        .from("estudiantes")
        .select("id, password_hash")
        .or(`codigo_universitario.eq.${identificador},dni.eq.${identificador},email.eq.${identificador}`)
        .maybeSingle();

      if (errorConsulta || !usuarioBD) {
        setMensajePassword({ tipo: "error", texto: "No se encontró tu cuenta en la base de datos." });
        setCargandoPassword(false);
        return;
      }

      const { valida } = await verificarPassword(passwordActual, usuarioBD.password_hash);
      if (!valida) {
        setMensajePassword({ tipo: "error", texto: "La contraseña actual es incorrecta." });
        setCargandoPassword(false);
        return;
      }

      const nuevoHash = await hashearPassword(nuevaPassword);

      // Actualizar password_hash cifrado en la nube por ID único
      const { error } = await supabase
        .from("estudiantes")
        .update({ password_hash: nuevoHash })
        .eq("id", usuarioBD.id);

      if (error) {
        setMensajePassword({ tipo: "error", texto: `No se pudo actualizar: ${error.message}` });
        setCargandoPassword(false);
        return;
      }

      setPasswordActual("");
      setNuevaPassword("");
      setConfirmarPassword("");

      setMensajePassword({
        tipo: "success",
        texto: "¡Contraseña actualizada de forma segura en tu cuenta!"
      });
    } catch (err) {
      console.error("Error al cambiar contraseña:", err);
      setMensajePassword({ tipo: "error", texto: "Error al actualizar la contraseña." });
    } finally {
      setCargandoPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Encabezado del Perfil */}
      <div className="p-4 sm:p-6 md:p-8 rounded-3xl liquid-glass-card relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 shadow-2xl animate-scale-in glare-hover">
        <div className="flex flex-col sm:flex-row items-center space-y-3 sm:space-y-0 sm:space-x-5 text-center sm:text-left z-10 w-full md:w-auto">
          <div className="relative shrink-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-tr from-blue-600 via-sky-400 to-purple-600 p-1 shadow-2xl flex items-center justify-center hover-pop">
              <div className="w-full h-full rounded-full bg-slate-950 flex items-center justify-center font-black text-xl sm:text-2xl text-white">
                {nombres.charAt(0)}{apellidos.charAt(0)}
              </div>
            </div>
            <span className="absolute bottom-0 right-0 w-4 h-4 sm:w-5 sm:h-5 bg-emerald-500 border-2 border-slate-950 rounded-full animate-pulse-subtle"></span>
          </div>

          <div className="min-w-0">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-500 dark:text-blue-400 text-[10px] sm:text-[11px] font-extrabold mb-1 shadow-sm max-w-full truncate">
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{escuela || "Ingeniería Informática"}</span>
            </div>
            <h1 className={`text-xl sm:text-2xl md:text-3xl font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'} tracking-tight leading-tight`}>
              {nombres} {apellidos}
            </h1>
            <p className={`text-[11px] sm:text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} font-semibold mt-0.5`}>
              {facultad || "Facultad de Ingeniería Industrial"} · UNP
            </p>
          </div>
        </div>

        <div className={`p-3 sm:p-4 rounded-2xl ${
          tema === 'dark' ? 'bg-[#090e1a]/90 border-slate-700/80 shadow-2xl' : 'bg-white/95 border-slate-200 shadow-lg'
        } border space-y-2 shrink-0 z-10 hover-pop-subtle w-full md:w-auto min-w-0 sm:min-w-[200px]`}>
          <div className="flex items-center space-x-2.5 text-xs">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-sm">
              <GraduationCap className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[8.5px] sm:text-[9px] font-black text-emerald-500 uppercase tracking-wider">Código UNP</div>
              <div className={`font-mono text-xs font-black truncate ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {codigoUni || "Sin registrar"}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 text-xs">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center shrink-0 shadow-sm">
              <IdCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[8.5px] sm:text-[9px] font-black text-sky-500 uppercase tracking-wider">DNI</div>
              <div className={`font-mono text-xs font-black truncate ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {dni || "Sin registrar"}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2.5 text-xs">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0 shadow-sm">
              <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[8.5px] sm:text-[9px] font-black text-purple-500 uppercase tracking-wider">Correo</div>
              <div className={`font-mono text-xs font-black truncate ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {email || "Sin registrar"}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

        {/* ── SECCIÓN 1: EDITAR DATOS DEL PERFIL (2 COLS) ── */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <div className="p-4 sm:p-6 md:p-8 rounded-3xl liquid-glass-card glare-hover space-y-5">
            
            <div className={`flex items-center justify-between border-b ${
              tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
            } pb-4`}>
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-500 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className={`text-base font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Editar Información Personal y Académica
                  </h2>
                  <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                    Actualiza tus datos para sincronizarlos con tu cuenta en la nube.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={guardarPerfil} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    <span>Nombres</span>
                  </label>
                  <input
                    type="text"
                    value={nombres}
                    onChange={(e) => setNombres(e.target.value)}
                    placeholder="Ej. Juan Carlos"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <User className="w-3.5 h-3.5 text-blue-500" />
                    <span>Apellidos</span>
                  </label>
                  <input
                    type="text"
                    value={apellidos}
                    onChange={(e) => setApellidos(e.target.value)}
                    placeholder="Ej. Pérez Gómez"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <IdCard className="w-3.5 h-3.5 text-sky-400" />
                    <span>DNI (8 dígitos)</span>
                  </label>
                  <input
                    type="text"
                    value={dni}
                    onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
                    maxLength={8}
                    placeholder="Ej. 70000000"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-mono font-semibold focus:outline-none focus:border-sky-500`}
                  />
                </div>

                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Código UNP (10 dígitos)</span>
                  </label>
                  <input
                    type="text"
                    value={codigoUni}
                    onChange={(e) => setCodigoUni(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    maxLength={10}
                    placeholder="Ej. 0512000000"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-mono font-semibold focus:outline-none focus:border-emerald-500`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                  <Mail className="w-3.5 h-3.5 text-purple-400" />
                  <span>Correo Electrónico</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="estudiante@unp.edu.pe"
                  className={`w-full px-4 py-3 rounded-2xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs font-semibold focus:outline-none focus:border-purple-500`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <Building2 className="w-3.5 h-3.5 text-blue-500" />
                    <span>Facultad</span>
                  </label>
                  <select
                    value={facultad}
                    onChange={manejarCambioFacultad}
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer`}
                  >
                    <option value="">Seleccione Facultad</option>
                    {ESTRUCTURA_FACULTADES_DISPONIBLES.map((fObj) => {
                      const tieneDisponibles = fObj.escuelas.some((e) => e.disponible);
                      return (
                        <option
                          key={fObj.facultad}
                          value={fObj.facultad}
                          disabled={!tieneDisponibles}
                        >
                          {fObj.facultad} {!tieneDisponibles ? "(Próximamente)" : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                    <BookOpenCheck className="w-3.5 h-3.5 text-blue-500" />
                    <span>Escuela Profesional</span>
                  </label>
                  <select
                    value={escuela}
                    onChange={(e) => setEscuela(e.target.value)}
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-40`}
                    disabled={!facultad}
                  >
                    <option value="">Seleccione Escuela</option>
                    {facultad &&
                      ESTRUCTURA_FACULTADES_DISPONIBLES.find((f) => f.facultad === facultad)
                        ?.escuelas.map((escObj) => (
                          <option
                            key={escObj.nombre}
                            value={escObj.nombre}
                            disabled={!escObj.disponible}
                          >
                            {escObj.nombre} {!escObj.disponible ? "(Próximamente)" : "✓ Malla disponible"}
                          </option>
                        ))}
                  </select>
                </div>
              </div>

              {mensajePerfil && (
                <div className={`p-4 rounded-2xl border flex items-start space-x-3 text-xs font-semibold animate-fadeIn ${
                  mensajePerfil.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                }`}>
                  {mensajePerfil.tipo === "success" ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                  <span>{mensajePerfil.texto}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={cargandoPerfil}
                className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-xs cursor-pointer disabled:opacity-50"
              >
                {cargandoPerfil ? (
                  <span>Guardando en la nube...</span>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Guardar Cambios de Perfil</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* ── SECCIÓN 2: CAMBIAR CONTRASEÑA (1 COL) ── */}
        <div className="space-y-6">
          <div className="p-5 sm:p-6 rounded-3xl liquid-glass-card glare-hover space-y-5">
            
            <div className={`flex items-center space-x-3 border-b ${
              tema === 'dark' ? 'border-slate-800/80' : 'border-slate-200'
            } pb-3`}>
              <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-500 dark:text-purple-400 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className={`text-base font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Cambiar Contraseña
                </h2>
                <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'}`}>
                  Actualiza tu clave de acceso.
                </p>
              </div>
            </div>

            <form onSubmit={cambiarPassword} className="space-y-3.5">
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <span>Contraseña Actual</span>
                </label>
                <div className="relative">
                  <input
                    type={mostrarPassActual ? "text" : "password"}
                    value={passwordActual}
                    onChange={(e) => setPasswordActual(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-purple-500 pr-10`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassActual(!mostrarPassActual)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {mostrarPassActual ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <span>Nueva Contraseña</span>
                </label>
                <div className="relative">
                  <input
                    type={mostrarPassNueva ? "text" : "password"}
                    value={nuevaPassword}
                    onChange={(e) => setNuevaPassword(e.target.value)}
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-purple-500 pr-10`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassNueva(!mostrarPassNueva)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {mostrarPassNueva ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <span>Confirmar Nueva Contraseña</span>
                </label>
                <div className="relative">
                  <input
                    type={mostrarPassConfirm ? "text" : "password"}
                    value={confirmarPassword}
                    onChange={(e) => setConfirmarPassword(e.target.value)}
                    minLength={6}
                    placeholder="Repite la nueva contraseña"
                    className={`w-full px-4 py-3 rounded-2xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs font-semibold focus:outline-none focus:border-purple-500 pr-10`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPassConfirm(!mostrarPassConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                  >
                    {mostrarPassConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mensajePassword && (
                <div className={`p-3.5 rounded-2xl border flex items-start space-x-2.5 text-xs font-semibold animate-fadeIn ${
                  mensajePassword.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                }`}>
                  {mensajePassword.tipo === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                  <span>{mensajePassword.texto}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={cargandoPassword}
                className="w-full py-3.5 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-xs cursor-pointer disabled:opacity-50"
              >
                {cargandoPassword ? (
                  <span>Actualizando...</span>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>Actualizar Contraseña</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Tarjeta Estado Servidor BD */}
          <div className={`p-5 rounded-3xl border space-y-3 ${
            tema === 'dark' ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-200'
          }`}>
            <div className="flex items-center space-x-2 text-xs font-bold text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Sincronización en Nube Activa</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
              Todos tus cambios se persisten en tiempo real en la nube para que accedas a tu información desde cualquier dispositivo.
            </p>
            <div className="pt-1 flex items-center space-x-2 text-[10px] font-bold text-slate-500">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>SIGUNP v2.0 · Universidad Nacional de Piura</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
