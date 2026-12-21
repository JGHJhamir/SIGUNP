import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  AtSign,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  LogIn,
  Sun,
  Moon,
  ShieldCheck,
  Loader2
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import {
  resolverCarreraKey,
  limpiarDatosSesionAnterior
} from "../../lib/sesion";
import {
  ESTRUCTURA_FACULTADES_DISPONIBLES,
  obtenerFondoCarrera,
  cargarMallaCompletaDesdeNube
} from "../../datos/planesEstudio";
import { TecladoPinVirtual } from "../../componentes/autenticacion/TecladoPinVirtual";
import { FormularioRegistro } from "../../componentes/autenticacion/FormularioRegistro";
import { FormularioRecuperacion } from "../../componentes/autenticacion/FormularioRecuperacion";

export default function IniciarSesion() {
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();
  const isDark = tema === "dark";

  // Vistas: "login" | "registro" | "recuperar"
  const [vista, setVista] = useState("login");
  const [pasoRegistro, setPasoRegistro] = useState(1); // 1..5

  // Login
  const [usuarioLogin, setUsuarioLogin] = useState("");
  const [pinLogin, setPinLogin] = useState("");

  // Registro
  const [facultad, setFacultad] = useState("");
  const [escuela, setEscuela] = useState("");
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [username, setUsername] = useState("");
  const [usarCodigoComoUsuario, setUsarCodigoComoUsuario] = useState(false);
  const [pinRegistro, setPinRegistro] = useState("");
  const [confirmarPinRegistro, setConfirmarPinRegistro] = useState("");
  const [llaveRecuperacionGenerada, setLlaveRecuperacionGenerada] = useState("");
  const [estudiantePendienteEntrar, setEstudiantePendienteEntrar] = useState(null);

  // Recuperación
  const [usuarioRec, setUsuarioRec] = useState("");
  const [llaveRec, setLlaveRec] = useState("");
  const [nuevoPinRec, setNuevoPinRec] = useState("");
  const [nuevaLlaveRotada, setNuevaLlaveRotada] = useState("");

  // Feedback
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  // Fondo dinámico: en Login/Recuperación (y antes de elegir carrera) SIEMPRE va el fondo degradado con el logo SIGUNP;
  // en Registro, apenas designa su escuela, transiciona a la imagen de esa carrera.
  const mostrarFondoCarrera = vista === "registro" && Boolean(escuela);
  const fondoUrl = mostrarFondoCarrera ? obtenerFondoCarrera(resolverCarreraKey(escuela)) : null;

  // Redirigir si ya hay sesión activa
  useEffect(() => {
    const auth = localStorage.getItem("estaAutenticado") === "true";
    const rol = localStorage.getItem("userRole");
    if (auth) {
      if (rol === "Administrador") navegar("/admin/inicio", { replace: true });
      else navegar("/estudiante/inicio", { replace: true });
    }
  }, [navegar]);

  const abrirSesionEstudiante = (est, esNuevo = false) => {
    limpiarDatosSesionAnterior();
    const cKey = resolverCarreraKey(est.id_escuela || est.escuela || "informatica");
    const nombreCompleto = `${est.nombres || ""} ${est.apellidos || ""}`.trim() || "Estudiante UNP";

    localStorage.setItem("estaAutenticado", "true");
    localStorage.setItem("userRole", est.rol || "Estudiante");
    localStorage.setItem("nombreEstudiante", nombreCompleto);
    localStorage.setItem("usernameEstudiante", (est.username || "").toUpperCase());
    if (est.codigo_universitario) {
      localStorage.setItem("codigoUniversitario", est.codigo_universitario);
    }
    localStorage.setItem("facultadEstudiante", est.facultad || "");
    localStorage.setItem("escuelaEstudiante", est.escuela || "");
    localStorage.setItem("carreraActiva", cKey);
    if (!esNuevo) {
      localStorage.setItem("tutorialCompletado", "true");
    }

    // Precargar la malla oficial de la carrera elegida en segundo plano
    cargarMallaCompletaDesdeNube(cKey);

    if ((est.rol || "Estudiante") === "Administrador") {
      navegar("/admin/inicio", { replace: true });
    } else if (esNuevo) {
      navegar("/configuracion-inicial", { replace: true });
    } else {
      navegar("/estudiante/inicio", { replace: true });
    }
  };

  // ── INICIAR SESIÓN CON USUARIO (case-insensitive) + PIN DE 6 DÍGITOS ──
  const ejecutarLogin = async (pinOverride) => {
    const pinAUsar = typeof pinOverride === "string" ? pinOverride : pinLogin;
    const usuarioLimpio = usuarioLogin.trim().toLowerCase();
    setMensaje(null);

    if (!usuarioLimpio) {
      setMensaje({ tipo: "error", texto: "Ingresa tu nombre de usuario o código universitario." });
      return;
    }
    if (pinAUsar.length !== 6) {
      setMensaje({ tipo: "error", texto: "Ingresa tu PIN completo de 6 dígitos." });
      return;
    }

    setCargando(true);
    try {
      const { data, error } = await supabase.rpc("iniciar_sesion_pin", {
        p_identificador: usuarioLimpio,
        p_pin: pinAUsar
      });

      if (error) {
        setMensaje({ tipo: "error", texto: "No se pudo conectar con el servidor. Intenta de nuevo." });
        setPinLogin("");
        return;
      }

      if (!data?.ok) {
        setMensaje({ tipo: "error", texto: data?.error || "Usuario o PIN incorrectos." });
        setPinLogin("");
        return;
      }

      setMensaje({ tipo: "success", texto: `¡Bienvenido, ${data.estudiante.nombres}!` });
      setTimeout(() => abrirSesionEstudiante(data.estudiante, false), 350);
    } catch (err) {
      console.error("Error en login:", err);
      setMensaje({ tipo: "error", texto: "Ocurrió un error al iniciar sesión." });
      setPinLogin("");
    } finally {
      setCargando(false);
    }
  };

  // ── REGISTRAR NUEVA CUENTA SEGURA (sin DNI ni Términos y Condiciones) ──
  const finalizarRegistroSeguro = async (pinConfirmado) => {
    setMensaje(null);
    setCargando(true);
    try {
      const facObj = ESTRUCTURA_FACULTADES_DISPONIBLES.find((f) => f.facultad === facultad);
      const escObj = facObj?.escuelas.find((e) => e.nombre === escuela);
      const userLimpio = username.trim().toUpperCase();

      const { data, error } = await supabase.rpc("registrar_estudiante_seguro", {
        p_nombres: nombres.trim().toUpperCase(),
        p_apellidos: apellidos.trim().toUpperCase(),
        p_username: userLimpio,
        p_pin: pinConfirmado,
        p_facultad: facultad,
        p_escuela: escuela,
        p_id_facultad: facObj?.idFacultad || null,
        p_id_escuela: escObj?.idEscuela || null,
        p_codigo_universitario: usarCodigoComoUsuario ? userLimpio : null
      });

      if (error) {
        setMensaje({ tipo: "error", texto: `Error al registrar: ${error.message}` });
        setConfirmarPinRegistro("");
        return;
      }

      if (!data?.ok) {
        setMensaje({ tipo: "error", texto: data?.error || "No se pudo crear la cuenta." });
        setPinRegistro("");
        setConfirmarPinRegistro("");
        return;
      }

      setLlaveRecuperacionGenerada(data.recovery_key);
      setEstudiantePendienteEntrar(data.estudiante);
      setPasoRegistro(5);
    } catch (err) {
      console.error("Error registro:", err);
      setMensaje({ tipo: "error", texto: "Error de conexión al crear la cuenta." });
      setConfirmarPinRegistro("");
    } finally {
      setCargando(false);
    }
  };

  // ── RECUPERAR PIN CON LLAVE SECRETA ÚNICA ──
  const ejecutarRecuperacion = async (e) => {
    e.preventDefault();
    setMensaje(null);

    if (!usuarioRec.trim() || !llaveRec.trim() || nuevoPinRec.length !== 6) {
      setMensaje({ tipo: "error", texto: "Completa tu usuario, tu llave de recuperación y el nuevo PIN de 6 dígitos." });
      return;
    }

    setCargando(true);
    try {
      const { data, error } = await supabase.rpc("recuperar_pin_seguro", {
        p_username: usuarioRec.trim().toLowerCase(),
        p_recovery_key: llaveRec.trim().toUpperCase(),
        p_nuevo_pin: nuevoPinRec
      });

      if (error) {
        setMensaje({ tipo: "error", texto: "Error de conexión al verificar tu llave." });
        return;
      }

      if (!data?.ok) {
        setMensaje({ tipo: "error", texto: data?.error || "No se pudo restablecer el PIN." });
        setNuevoPinRec("");
        return;
      }

      setNuevaLlaveRotada(data.nueva_recovery_key);
      setUsuarioLogin(usuarioRec.trim().toLowerCase());
      setPinLogin("");
    } catch (err) {
      console.error("Error recuperación:", err);
      setMensaje({ tipo: "error", texto: "Ocurrió un error al restablecer el PIN." });
    } finally {
      setCargando(false);
    }
  };

  const irALogin = () => {
    setMensaje(null);
    setVista("login");
    setPasoRegistro(1);
    setPinLogin("");
    setNuevaLlaveRotada("");
    setNuevoPinRec("");
    setLlaveRec("");
  };

  const iniciarRegistro = () => {
    setMensaje(null);
    setVista("registro");
    setPasoRegistro(1);
    setPinRegistro("");
    setConfirmarPinRegistro("");
    setLlaveRecuperacionGenerada("");
  };

  return (
    <div
      className={`min-h-[100dvh] relative flex flex-col items-center justify-center p-4 sm:p-6 safe-screen overflow-hidden transition-colors duration-300 ${
        isDark ? "bg-[#070b14] text-slate-100" : "bg-[#eaf0f8] text-slate-900"
      }`}
    >
      {/* Fondo Ambiental: Logo SIGUNP degradado por defecto; foto de carrera solo al elegir escuela en registro */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none">
        {mostrarFondoCarrera ? (
          <>
            <img
              key={fondoUrl}
              src={fondoUrl}
              alt=""
              loading="eager"
              decoding="async"
              className="w-full h-full object-cover object-center scale-105 blur-[3px] sm:blur-[4px] transition-all duration-700"
            />
            <div
              className={`absolute inset-0 transition-colors duration-300 ${
                isDark
                  ? "bg-gradient-to-br from-[#060a14]/65 via-[#0a1224]/52 to-[#050811]/78"
                  : "bg-gradient-to-br from-[#f8fafc]/58 via-[#eef4fc]/45 to-[#dce7f5]/68"
              }`}
            />
          </>
        ) : (
          <>
            {/* Fondo institucional estilo Aurora (limpio y luminoso en Modo Oscuro y Modo Claro) */}
            <div
              className={`absolute inset-0 transition-colors duration-500 ${
                isDark
                  ? "bg-gradient-to-br from-[#040814] via-[#0a1733] to-[#040915]"
                  : "bg-gradient-to-br from-[#dbeafe] via-[#eff6ff] to-[#cfe2ff]"
              }`}
            />
            {/* Orbes Aurora institucionales (Azul UNP + Cian + Destello Dorado sutil) */}
            <div
              className="absolute -top-28 -left-24 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full blur-[95px]"
              style={{
                background: isDark
                  ? "radial-gradient(circle, rgba(37, 99, 235, 0.48) 0%, rgba(37, 99, 235, 0.14) 50%, transparent 72%)"
                  : "radial-gradient(circle, rgba(59, 130, 246, 0.36) 0%, rgba(96, 165, 250, 0.14) 52%, transparent 72%)"
              }}
            />
            <div
              className="absolute -top-16 -right-24 w-[360px] h-[360px] sm:w-[500px] sm:h-[500px] rounded-full blur-[100px]"
              style={{
                background: isDark
                  ? "radial-gradient(circle, rgba(245, 158, 11, 0.20) 0%, rgba(56, 189, 248, 0.16) 48%, transparent 72%)"
                  : "radial-gradient(circle, rgba(251, 191, 36, 0.24) 0%, rgba(147, 197, 253, 0.22) 50%, transparent 72%)"
              }}
            />
            <div
              className="absolute -bottom-32 left-1/2 -translate-x-1/2 w-[480px] h-[380px] sm:w-[700px] sm:h-[460px] rounded-full blur-[110px]"
              style={{
                background: isDark
                  ? "radial-gradient(circle, rgba(14, 165, 233, 0.32) 0%, rgba(30, 64, 175, 0.20) 52%, transparent 75%)"
                  : "radial-gradient(circle, rgba(14, 165, 233, 0.26) 0%, rgba(99, 102, 241, 0.12) 55%, transparent 75%)"
              }}
            />
            {/* Textura geométrica ultra sutil para profundidad del vidrio */}
            <div
              className="absolute inset-0"
              style={{
                backgroundImage: isDark
                  ? "radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)"
                  : "radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)",
                backgroundSize: "26px 26px",
                WebkitMaskImage: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0.7), transparent 80%)",
                maskImage: "radial-gradient(circle at 50% 45%, rgba(0,0,0,0.7), transparent 80%)"
              }}
            />
          </>
        )}
      </div>

      {/* Botón flotante de cambio de tema */}
      <div className="fixed top-4 right-4 z-20 safe-top">
        <button
          type="button"
          onClick={alternarTema}
          title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          aria-label="Cambiar tema"
          className="w-10 h-10 rounded-xl liquid-glass flex items-center justify-center cursor-pointer transition-transform active:scale-95"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>
      </div>

      {/* Tarjeta Central Liquid Glass */}
      <div className="relative z-10 w-full max-w-md liquid-glass rounded-3xl p-5 sm:p-7 space-y-4 sm:space-y-5">
        {/* Identidad SIGUNP Protagonista */}
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="relative">
            <div
              aria-hidden="true"
              className={`absolute -inset-2.5 rounded-full blur-xl pointer-events-none ${
                isDark ? "bg-blue-500/30" : "bg-blue-500/20"
              }`}
            />
            <div
              className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1.5 border shadow-2xl overflow-hidden ${
                isDark
                  ? "bg-white/[0.10] border-white/25 shadow-blue-950/70"
                  : "bg-white/95 border-white shadow-blue-900/15"
              }`}
            >
              <img
                src="/sigunp-logo.png"
                alt="SIGUNP"
                style={{ clipPath: "circle(49% at 50% 50%)" }}
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>
          <div>
            <h1 className={`text-2xl sm:text-[26px] font-black tracking-tight leading-none ${isDark ? "text-white" : "text-slate-900"}`}>
              SIGUNP
            </h1>
            <p className={`text-[11px] font-semibold mt-1.5 ${isDark ? "text-blue-200/90" : "text-blue-700"}`}>
              Universidad Nacional de Piura · Portal Estudiantil
            </p>
          </div>
        </div>

        {/* ── VISTA LOGIN ── */}
        {vista === "login" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ejecutarLogin();
            }}
            className="space-y-4 animate-fadeIn"
          >
            <div>
              <label
                className={`text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
                  isDark ? "text-slate-300" : "text-slate-700"
                }`}
              >
                <AtSign className="w-3.5 h-3.5 text-blue-500" />
                <span>Usuario o Código UNP</span>
              </label>
              <input
                type="text"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                value={usuarioLogin}
                onChange={(e) => {
                  setMensaje(null);
                  setUsuarioLogin(
                    e.target.value
                      .replace(/[ñÑ]/g, "__ENIE__")
                      .normalize("NFD")
                      .replace(/[\u0300-\u036f]/g, "")
                      .replace(/__ENIE__/g, "Ñ")
                      .replace(/\s+/g, "")
                      .toUpperCase()
                  );
                }}
                placeholder="EJ. JGARCIAH"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-mono uppercase font-semibold outline-none transition-all ${
                  isDark
                    ? "bg-white/[0.06] border-white/[0.12] text-white placeholder-slate-400 focus:border-blue-400 focus:bg-white/[0.10]"
                    : "bg-white/75 border-white/80 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white"
                }`}
                required
              />
            </div>

            <TecladoPinVirtual
              tema={tema}
              valor={pinLogin}
              onChange={(val) => {
                setMensaje(null);
                setPinLogin(val);
              }}
              onCompleto={(pinCompleto) => {
                if (usuarioLogin.trim()) {
                  ejecutarLogin(pinCompleto);
                }
              }}
              deshabilitado={cargando}
              etiqueta="Tu PIN de 6 dígitos"
            />

            {mensaje && (
              <div
                className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                  mensaje.tipo === "error"
                    ? "bg-rose-500/15 border-rose-500/30 text-rose-400"
                    : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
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

            <div className="space-y-2 pt-0.5">
              <button
                type="submit"
                disabled={cargando || pinLogin.length !== 6 || !usuarioLogin.trim()}
                className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
              >
                {cargando ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                <span>{cargando ? "Verificando..." : "Ingresar"}</span>
              </button>

              <button
                type="button"
                onClick={iniciarRegistro}
                className={`w-full py-2.5 rounded-xl font-bold border transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer ${
                  isDark
                    ? "bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.14] text-white"
                    : "bg-white/75 hover:bg-white border-white/85 text-slate-800"
                }`}
              >
                <UserPlus className="w-4 h-4 text-blue-500" />
                <span>Crear cuenta nueva</span>
              </button>
            </div>

            <div className="flex items-center justify-between pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setMensaje(null);
                  setUsuarioRec(usuarioLogin.trim().toLowerCase());
                  setNuevaLlaveRotada("");
                  setVista("recuperar");
                }}
                className={`font-semibold cursor-pointer transition-colors ${
                  isDark ? "text-slate-400 hover:text-blue-400" : "text-slate-600 hover:text-blue-700"
                }`}
              >
                ¿Olvidaste tu PIN?
              </button>
              <span className={`inline-flex items-center gap-1 font-medium ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Acceso encriptado</span>
              </span>
            </div>
          </form>
        )}

        {/* ── VISTA REGISTRO ── */}
        {vista === "registro" && (
          <FormularioRegistro
            tema={tema}
            paso={pasoRegistro}
            setPaso={setPasoRegistro}
            volverALogin={irALogin}
            mensaje={mensaje}
            setMensaje={setMensaje}
            facultad={facultad}
            manejarCambioFacultad={(e) => {
              setFacultad(e.target.value);
              setEscuela("");
              setMensaje(null);
            }}
            escuela={escuela}
            manejarCambioEscuela={(val) => {
              setEscuela(val);
              setMensaje(null);
            }}
            nombres={nombres}
            setNombres={setNombres}
            apellidos={apellidos}
            setApellidos={setApellidos}
            username={username}
            setUsername={setUsername}
            usarCodigoComoUsuario={usarCodigoComoUsuario}
            setUsarCodigoComoUsuario={setUsarCodigoComoUsuario}
            pin={pinRegistro}
            setPin={setPinRegistro}
            confirmarPin={confirmarPinRegistro}
            setConfirmarPin={setConfirmarPinRegistro}
            cargando={cargando}
            onFinalizarRegistro={finalizarRegistroSeguro}
            llaveRecuperacionGenerada={llaveRecuperacionGenerada}
            onEntrarAlPortal={() => {
              if (estudiantePendienteEntrar) {
                abrirSesionEstudiante(estudiantePendienteEntrar, true);
              }
            }}
          />
        )}

        {/* ── VISTA RECUPERACIÓN ── */}
        {vista === "recuperar" && (
          <FormularioRecuperacion
            tema={tema}
            volverALogin={irALogin}
            mensaje={mensaje}
            cargando={cargando}
            usuarioRec={usuarioRec}
            setUsuarioRec={setUsuarioRec}
            llaveRec={llaveRec}
            setLlaveRec={setLlaveRec}
            nuevoPinRec={nuevoPinRec}
            setNuevoPinRec={setNuevoPinRec}
            nuevaLlaveRotada={nuevaLlaveRotada}
            ejecutarRecuperacion={ejecutarRecuperacion}
          />
        )}
      </div>
    </div>
  );
}
