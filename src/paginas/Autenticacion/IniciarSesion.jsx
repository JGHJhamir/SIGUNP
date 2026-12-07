import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Lock,
  Building2,
  BookOpenCheck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Sun,
  Moon,
  Mail,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  IdCard,
  Hash,
  X
} from "lucide-react";
import { useTema } from "../../contexto/ContextoTema";
import { supabase } from "../../lib/supabase";
import {
  resolverCarreraKey,
  limpiarDatosSesionAnterior,
  cargarConfiguracionSistemaGlobal
} from "../../lib/sesion";
import { hashearPassword, verificarPassword } from "../../lib/seguridad";
import {
  ESTRUCTURA_FACULTADES_DISPONIBLES,
  cargarPlanEstudiosDesdeNube
} from "../../datos/planesEstudio";


export default function IniciarSesion() {
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();

  // Vista activa: 'bienvenida' | 'login' | 'registro_paso1' | 'registro_paso2' | 'registro_paso3'
  const [vista, setVista] = useState("bienvenida");

  // ── ESTADO DE ACEPTACIÓN DE TÉRMINOS ──
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  // ── ESTADOS DE INICIO DE SESIÓN ──
  const [identificadorLogin, setIdentificadorLogin] = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");
  const [mostrarPasswordLogin, setMostrarPasswordLogin] = useState(false);

  // ── ESTADOS DE RECUPERACIÓN DE CONTRASEÑA ──
  const [recuperarIdentificador, setRecuperarIdentificador] = useState("");
  const [recuperarApellidos, setRecuperarApellidos] = useState("");
  const [recuperarNuevaClave, setRecuperarNuevaClave] = useState("");
  const [recuperarConfirmarClave, setRecuperarConfirmarClave] = useState("");
  const [mostrarClaveRecuperar, setMostrarClaveRecuperar] = useState(false);

  // ── ESTADOS DE REGISTRO PASO A PASO ──
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  
  // Selección del método de identificación para el registro: 'dni', 'codigo', 'email'
  const [metodoRegistroPref, setMetodoRegistroPref] = useState("dni");
  const [dni, setDni] = useState("");
  const [codigoUni, setCodigoUni] = useState("");
  const [email, setEmail] = useState("");

  // Contraseñas
  const [passwordRegistro, setPasswordRegistro] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarPasswordRegistro, setMostrarPasswordRegistro] = useState(false);
  const [mostrarConfirmPassword, setMostrarConfirmPassword] = useState(false);

  // Datos Académicos
  const [facultad, setFacultad] = useState("");
  const [escuela, setEscuela] = useState("");

  // ── MODAL DE CONFIRMACIÓN ──
  const [mostrarModalConfirmacion, setMostrarModalConfirmacion] = useState(false);

  // Superusuario y Carga
  const [esSuperusuario, setEsSuperusuario] = useState(false);
  const [modoIngreso, setModoIngreso] = useState("Estudiante");
  const [cargando, setCargando] = useState(false);

  // Mensaje Feedback
  const [mensaje, setMensaje] = useState(null);

  // Escuchar nombres y apellidos para superusuario
  useEffect(() => {
    const esCoincidencia =
      nombres.trim().toLowerCase() === "admin superuser" &&
      apellidos.trim().toLowerCase() === "unp admin";
    setEsSuperusuario(esCoincidencia);
    if (!esCoincidencia) setModoIngreso("Estudiante");
  }, [nombres, apellidos]);

  const manejarCambioFacultad = (e) => {
    setFacultad(e.target.value);
    setEscuela("");
    setMensaje(null);
  };

  // ── EJECUTAR INICIO DE SESIÓN ──
  const ejecutarLogin = async (e) => {
    e.preventDefault();
    setMensaje(null);

    if (!aceptaTerminos) {
      setMensaje({
        tipo: "error",
        texto: "Debes marcar la casilla para aceptar los Términos de Uso y el aviso de proyecto independiente."
      });
      return;
    }

    setCargando(true);

    try {
      const idLimpio = identificadorLogin.trim();
      if (!idLimpio || !passwordLogin) {
        setMensaje({ tipo: "error", texto: "Por favor, ingresa tu identificador y contraseña." });
        setCargando(false);
        return;
      }

      // Consulta a Supabase
      const { data: usuarioBD, error } = await supabase
        .from("estudiantes")
        .select("*")
        .or(`dni.eq.${idLimpio},codigo_universitario.eq.${idLimpio},email.eq.${idLimpio}`)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        console.warn("Consulta Supabase:", error.message);
      }

      let usuario = usuarioBD;

      if (!usuario) {
        setMensaje({
          tipo: "error",
          texto: "Usuario no encontrado. Verifica tu DNI, Código o Correo, o registra tu cuenta si eres nuevo."
        });
        setCargando(false);
        return;
      }

      const { valida, requiereMigracion } = await verificarPassword(passwordLogin, usuario.password_hash);
      if (usuario.password_hash && !valida) {
        setMensaje({
          tipo: "error",
          texto: "Contraseña incorrecta. Por favor verifícala e inténtalo nuevamente."
        });
        setCargando(false);
        return;
      }

      if (passwordLogin.length < 6) {
        setMensaje({ tipo: "error", texto: "La contraseña debe tener al menos 6 caracteres." });
        setCargando(false);
        return;
      }

      // Migrar automáticamente cuentas legadas en texto plano a hash SHA-256
      if (requiereMigracion && usuario.id) {
        const hashNuevo = await hashearPassword(passwordLogin);
        await supabase
          .from("estudiantes")
          .update({ password_hash: hashNuevo })
          .eq("id", usuario.id);
      }

      const rolFinal = esSuperusuario ? modoIngreso : (usuario.rol || "Estudiante");
      const escuelaUsuario = usuario.escuela || "Ingeniería Informática";
      const facultadUsuario = usuario.facultad || "Facultad de Ingeniería Industrial";
      const carreraKey = resolverCarreraKey(escuelaUsuario);
      const idNube =
        (usuario.codigo_universitario || "").trim() ||
        (usuario.dni || "").trim() ||
        (usuario.email || "").trim().toLowerCase();

      // Verificar si el usuario ya completó calibración previa en este navegador o en la nube
      const mismoUsuarioPrevio =
        (localStorage.getItem("codigoUniversitario") && localStorage.getItem("codigoUniversitario") === (usuario.codigo_universitario || "")) ||
        (localStorage.getItem("dniEstudiante") && localStorage.getItem("dniEstudiante") === (usuario.dni || "")) ||
        (localStorage.getItem("emailEstudiante") && localStorage.getItem("emailEstudiante") === (usuario.email || ""));
      let tutorialCompletado = mismoUsuarioPrevio && localStorage.getItem("tutorialCompletado") === "true";

      if (!mismoUsuarioPrevio) {
        limpiarDatosSesionAnterior();
      }

      if (idNube) {
        const { data: aprobadosBD } = await supabase
          .from("estudiante_cursos_aprobados")
          .select("curso_id, carrera")
          .eq("codigo_universitario", idNube);

        if (aprobadosBD && aprobadosBD.length > 0) {
          const deEstaCarrera = aprobadosBD.filter((r) => !r.carrera || r.carrera === carreraKey);
          const ids = (deEstaCarrera.length > 0 ? deEstaCarrera : aprobadosBD).map((r) => r.curso_id);
          localStorage.setItem(`cursosAprobados_${carreraKey}`, JSON.stringify(ids));
          localStorage.setItem("cursosAprobados", JSON.stringify(ids));
          tutorialCompletado = true;
        }

        // También restaurar horarios guardados para determinar si ya usó el portal antes
        const { data: horariosBD } = await supabase
          .from("estudiante_horarios")
          .select("semestre, cursos, detalles")
          .eq("codigo_universitario", idNube)
          .eq("carrera", carreraKey);

        if (horariosBD && horariosBD.length > 0) {
          const mapaHorarios = {};
          horariosBD.forEach((row) => {
            mapaHorarios[row.semestre] = {
              cursos: row.cursos || [],
              detalles: row.detalles || {}
            };
          });
          localStorage.setItem(`horario_semestres_${carreraKey}`, JSON.stringify(mapaHorarios));
          tutorialCompletado = true;
        }
      }

      await Promise.all([
        cargarConfiguracionSistemaGlobal(),
        cargarPlanEstudiosDesdeNube(carreraKey)
      ]);

      localStorage.setItem("userRole", rolFinal);
      localStorage.setItem("carreraActiva", carreraKey);
      localStorage.setItem("codigoUniversitario", usuario.codigo_universitario || "");
      localStorage.setItem("dniEstudiante", usuario.dni || "");
      localStorage.setItem("emailEstudiante", usuario.email || "");
      localStorage.setItem("nombreEstudiante", `${usuario.nombres} ${usuario.apellidos}`);
      localStorage.setItem("facultadEstudiante", facultadUsuario);
      localStorage.setItem("escuelaEstudiante", escuelaUsuario);
      localStorage.setItem("storageVersion", "2");
      if (tutorialCompletado) {
        localStorage.setItem("tutorialCompletado", "true");
      }

      setMensaje({
        tipo: "success",
        texto: `¡Bienvenido(a) ${usuario.nombres}! Ingresando como ${rolFinal}...`
      });

      setTimeout(() => {
        if (rolFinal === "Administrador") {
          navegar("/admin/inicio");
        } else if (tutorialCompletado) {
          navegar("/estudiante/inicio");
        } else {
          navegar("/configuracion-inicial");
        }
      }, 600);

    } catch (err) {
      console.error("Error en login:", err);
      setMensaje({ tipo: "error", texto: "Ocurrió un error al iniciar sesión." });
    } finally {
      setCargando(false);
    }
  };

  // ── RECUPERAR CONTRASEÑA (VERIFICACIÓN DE IDENTIDAD) ──
  const ejecutarRecuperacion = async (e) => {
    e.preventDefault();
    setMensaje(null);

    const idLimpio = recuperarIdentificador.trim();
    const apellidosLimpio = recuperarApellidos.trim().toLowerCase();

    if (!idLimpio || !apellidosLimpio) {
      setMensaje({ tipo: "error", texto: "Ingresa tu DNI/Código/Correo y tus apellidos registrados." });
      return;
    }

    if (recuperarNuevaClave.length < 6) {
      setMensaje({ tipo: "error", texto: "La nueva contraseña debe tener al menos 6 caracteres." });
      return;
    }

    if (recuperarNuevaClave !== recuperarConfirmarClave) {
      setMensaje({ tipo: "error", texto: "Las contraseñas no coinciden." });
      return;
    }

    setCargando(true);
    try {
      const { data: usuarioBD, error } = await supabase
        .from("estudiantes")
        .select("id, apellidos")
        .or(`dni.eq.${idLimpio},codigo_universitario.eq.${idLimpio},email.eq.${idLimpio}`)
        .maybeSingle();

      if (error || !usuarioBD) {
        setMensaje({ tipo: "error", texto: "No encontramos una cuenta con ese identificador." });
        setCargando(false);
        return;
      }

      const apellidosBD = String(usuarioBD.apellidos || "").trim().toLowerCase();
      if (!apellidosBD || apellidosBD !== apellidosLimpio) {
        setMensaje({
          tipo: "error",
          texto: "Los apellidos ingresados no coinciden con los registrados en tu cuenta."
        });
        setCargando(false);
        return;
      }

      const hashSeguro = await hashearPassword(recuperarNuevaClave);
      const { error: errorUpdate } = await supabase
        .from("estudiantes")
        .update({ password_hash: hashSeguro })
        .eq("id", usuarioBD.id);

      if (errorUpdate) {
        setMensaje({ tipo: "error", texto: `No se pudo restablecer la contraseña: ${errorUpdate.message}` });
        setCargando(false);
        return;
      }

      setIdentificadorLogin(idLimpio);
      setPasswordLogin("");
      setRecuperarIdentificador("");
      setRecuperarApellidos("");
      setRecuperarNuevaClave("");
      setRecuperarConfirmarClave("");
      setMensaje({
        tipo: "success",
        texto: "¡Contraseña restablecida con éxito! Ahora puedes iniciar sesión con tu nueva clave."
      });
      setTimeout(() => setVista("login"), 1200);
    } catch (err) {
      console.error("Error recuperando contraseña:", err);
      setMensaje({ tipo: "error", texto: "Error de conexión al intentar recuperar la cuenta." });
    } finally {
      setCargando(false);
    }
  };

  // ── PASO 1 A PASO 2 ──
  const irPaso2 = (e) => {
    e.preventDefault();
    setMensaje(null);
    if (!nombres.trim() || !apellidos.trim()) {
      setMensaje({ tipo: "error", texto: "Ingresa tus nombres y apellidos para continuar." });
      return;
    }
    setVista("registro_paso2");
  };

  // ── PASO 2 A PASO 3 ──
  const irPaso3 = (e) => {
    e.preventDefault();
    setMensaje(null);

    if (metodoRegistroPref === "dni" && (!dni.trim() || dni.trim().length !== 8)) {
      setMensaje({ tipo: "error", texto: "Ingresa un número de DNI válido de 8 dígitos." });
      return;
    }

    if (metodoRegistroPref === "codigo" && (!codigoUni.trim() || codigoUni.trim().length < 6)) {
      setMensaje({ tipo: "error", texto: "Ingresa un Código Universitario válido." });
      return;
    }

    if (metodoRegistroPref === "email" && (!email.trim() || !email.includes("@"))) {
      setMensaje({ tipo: "error", texto: "Ingresa un correo electrónico válido." });
      return;
    }

    if (passwordRegistro.length < 6) {
      setMensaje({ tipo: "error", texto: "La contraseña debe tener al menos 6 caracteres." });
      return;
    }

    if (passwordRegistro !== confirmPassword) {
      setMensaje({ tipo: "error", texto: "Las contraseñas no coinciden. Verifícalas nuevamente." });
      return;
    }

    setVista("registro_paso3");
  };

  // ── PASO 3 A MODAL DE CONFIRMACIÓN ──
  const revisarRegistroPaso3 = (e) => {
    e.preventDefault();
    setMensaje(null);

    if (!facultad || !escuela) {
      setMensaje({ tipo: "error", texto: "Selecciona tu Facultad y Escuela Profesional." });
      return;
    }

    const facObj = ESTRUCTURA_FACULTADES_DISPONIBLES.find((f) => f.facultad === facultad);
    const escObj = facObj?.escuelas.find((e) => e.nombre === escuela);

    if (!escObj || !escObj.disponible) {
      setMensaje({
        tipo: "error",
        texto: "La malla curricular para esta escuela no está disponible por el momento (Próximamente). Selecciona una escuela habilitada."
      });
      return;
    }

    setMostrarModalConfirmacion(true);
  };

  // ── FINALIZAR REGISTRO ──
  const confirmarYRegistrar = async () => {
    setCargando(true);
    setMostrarModalConfirmacion(false);

    try {
      const dniLimpio = dni.trim() || null;
      const codigoLimpio = codigoUni.trim() || null;
      const emailLimpio = email.trim() ? email.trim().toLowerCase() : `${dniLimpio || codigoLimpio}@estudiante.unp.edu.pe`;
      const rolFinal = esSuperusuario ? modoIngreso : "Estudiante";

      const carreraKey = resolverCarreraKey(escuela);
      const passwordCifrado = await hashearPassword(passwordRegistro);

      const payload = {
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        dni: dniLimpio,
        codigo_universitario: codigoLimpio,
        email: emailLimpio,
        password_hash: passwordCifrado,
        facultad,
        escuela,
        rol: rolFinal
      };

      let onConflictTarget = "email";
      if (dniLimpio) onConflictTarget = "dni";
      else if (codigoLimpio) onConflictTarget = "codigo_universitario";

      const { error } = await supabase.from("estudiantes").upsert(payload, {
        onConflict: onConflictTarget
      });

      if (error) {
        console.error("Error al registrar en Supabase:", error.message);
        setMensaje({
          tipo: "error",
          texto: `No se pudo registrar en la base de datos: ${error.message}`
        });
        setCargando(false);
        return;
      }

      limpiarDatosSesionAnterior();
      await Promise.all([
        cargarConfiguracionSistemaGlobal(),
        cargarPlanEstudiosDesdeNube(carreraKey)
      ]);

      localStorage.setItem("userRole", rolFinal);
      localStorage.setItem("carreraActiva", carreraKey);
      localStorage.setItem("codigoUniversitario", codigoLimpio || "");
      localStorage.setItem("dniEstudiante", dniLimpio || "");
      localStorage.setItem("emailEstudiante", emailLimpio || "");
      localStorage.setItem("nombreEstudiante", `${nombres.trim()} ${apellidos.trim()}`);
      localStorage.setItem("facultadEstudiante", facultad);
      localStorage.setItem("escuelaEstudiante", escuela);
      localStorage.setItem("storageVersion", "2");

      setMensaje({
        tipo: "success",
        texto: "¡Registro exitoso! Redirigiendo para calibrar tu malla curricular..."
      });

      setTimeout(() => {
        if (rolFinal === "Administrador") {
          navegar("/admin/inicio");
        } else {
          navegar("/configuracion-inicial");
        }
      }, 700);

    } catch (err) {
      console.error("Error al registrar:", err);
      setMensaje({ tipo: "error", texto: "Error al procesar el registro." });
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className={`min-h-screen flex items-center justify-center ${
      tema === 'dark'
        ? 'bg-[#060911] text-slate-100'
        : 'bg-slate-50 text-slate-900'
    } p-4 md:p-8 font-sans relative overflow-hidden selection:bg-blue-600 selection:text-white transition-colors duration-200`}>

      {/* Background Glowing Ambient Orbs for Liquid Glass Refraction */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-20 -left-20 w-[600px] h-[600px] rounded-full bg-blue-600/20 dark:bg-blue-500/15 blur-[140px] animate-float-orb-1"></div>
        <div className="absolute -bottom-20 -right-20 w-[700px] h-[700px] rounded-full bg-indigo-600/20 dark:bg-indigo-500/15 blur-[160px] animate-float-orb-2"></div>
        <div className="absolute top-[40%] left-[35%] w-[450px] h-[450px] rounded-full bg-sky-500/15 dark:bg-purple-500/12 blur-[140px] animate-pulse-subtle"></div>
      </div>

      {/* Botón Tema */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={alternarTema}
          className={`px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-2xl border text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 shadow-md liquid-btn ${
            tema === 'dark'
              ? "bg-[#0e1526]/80 border-white/10 text-slate-200 hover:bg-slate-800"
              : "bg-white/80 border-slate-200 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {tema === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Modo Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">Modo Oscuro</span>
            </>
          )}
        </button>
      </div>

      <div className="w-full max-w-xl liquid-glass-modal rounded-3xl p-6 sm:p-8 md:p-10 relative overflow-hidden z-10 transition-all duration-300 shadow-2xl animate-scale-in">
        
        {/* Accent Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400"></div>

        {/* ── 1. PANTALLA DE BIENVENIDA ── */}
        {vista === "bienvenida" && (
          <div className="space-y-6 text-center animate-fadeIn">
            {/* Logo de SIGUNP */}
            <div className="inline-flex items-center justify-center mt-2">
              <div className={`w-28 h-28 sm:w-36 sm:h-36 rounded-full p-1 ${
                tema === 'dark'
                  ? 'bg-slate-900 border-slate-700'
                  : 'bg-white border-slate-200 shadow-md'
              } border flex items-center justify-center overflow-hidden`}>
                <img
                  src="/sigunp-logo.png"
                  alt="SIGUNP Logo"
                  style={{ clipPath: 'circle(49% at 50% 50%)' }}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
            </div>

            <div>
              <div className={`inline-flex items-center space-x-2 px-4 py-1.5 rounded-full ${
                tema === 'dark' ? 'bg-slate-950/80 border-amber-400/30 text-amber-400' : 'bg-amber-50/90 border-amber-300/80 text-amber-900'
              } border text-xs font-extrabold mb-3 backdrop-blur-md`}>
                <Sparkles className="w-4 h-4 text-amber-500 animate-pulse" />
                <span className="tracking-widest uppercase text-[11px] font-extrabold bg-gradient-to-r from-sky-500 via-amber-500 to-blue-600 dark:from-sky-400 dark:via-amber-300 dark:to-blue-400 bg-clip-text text-transparent">
                  UNIVERSIDAD NACIONAL DE PIURA
                </span>
              </div>

              <h1 className={`text-2xl sm:text-4xl font-black tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                ¡Hola, Estudiante de la UNP! 👋
              </h1>
              <p className={`text-xs md:text-sm ${tema === 'dark' ? 'text-slate-300' : 'text-slate-600'} mt-2 max-w-lg mx-auto leading-relaxed font-semibold`}>
                Bienvenido al <strong>Portal SIGUNP</strong>, la plataforma para simular y calcular tu avance académico, mallas curriculares y créditos.
              </p>
            </div>

            {/* Aviso Legal & Checkbox Términos */}
            <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-3 text-left ${
              tema === 'dark' ? 'bg-slate-950/80 border-sky-500/30 text-slate-300' : 'bg-sky-50/90 border-sky-200 text-slate-700 shadow-sm'
            }`}>
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sky-500 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Proyecto Independiente · Desarrollado por JIAR</span>
                </span>
                <span className="text-[9px] font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  No Oficial UNP
                </span>
              </div>
              <p className="text-[11px] leading-relaxed">
                <strong>Aviso Importante:</strong> Esta plataforma <strong>no es un sitio web oficial de la Universidad Nacional de Piura (UNP)</strong>. Es un proyecto académico creado por <strong>JIAR</strong> para brindar un simulador de mallas curriculares y gestión de créditos.
              </p>

              <label className={`flex items-start space-x-2.5 cursor-pointer text-[11px] font-bold ${
                tema === 'dark' ? 'text-sky-300 border-white/10' : 'text-sky-800 border-slate-200'
              } pt-2 border-t select-none`}>
                <input
                  type="checkbox"
                  checked={aceptaTerminos}
                  onChange={(e) => { setAceptaTerminos(e.target.checked); setMensaje(null); }}
                  className="mt-0.5 w-4 h-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <span className="leading-snug">
                  He leído y acepto los Términos de Uso y entiendo que SIGUNP es un proyecto académico independiente no oficial.
                </span>
              </label>
            </div>

            {/* Mensajes Error */}
            {mensaje && (
              <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{mensaje.texto}</span>
              </div>
            )}

            {/* Botones Principales */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!aceptaTerminos) {
                    setMensaje({ tipo: "error", texto: "Debes marcar la casilla para aceptar los Términos de Uso." });
                    return;
                  }
                  setVista("registro_paso1");
                  setMensaje(null);
                }}
                className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 active:scale-[0.99] shadow-purple-600/30 flex items-center justify-center space-x-2 text-sm cursor-pointer"
              >
                <UserPlus className="w-5 h-5 text-amber-300" />
                <span>Crear mi Cuenta Estudiantil</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!aceptaTerminos) {
                    setMensaje({ tipo: "error", texto: "Debes marcar la casilla para aceptar los Términos de Uso." });
                    return;
                  }
                  setVista("login");
                  setMensaje(null);
                }}
                className={`w-full py-3.5 rounded-2xl font-extrabold text-xs transition-all border flex items-center justify-center space-x-2 cursor-pointer ${
                  tema === 'dark'
                    ? "bg-slate-950/80 border-slate-800 text-slate-200 hover:bg-slate-900"
                    : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
              >
                <LogIn className="w-4 h-4 text-blue-500" />
                <span>Ya tengo una cuenta · Iniciar Sesión</span>
              </button>
            </div>
          </div>
        )}

        {/* ── 2. PANTALLA: INICIAR SESIÓN ── */}
        {vista === "login" && (
          <form onSubmit={ejecutarLogin} className="space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => setVista("bienvenida")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver al Inicio</span>
              </button>
              <span className="text-xs font-black text-blue-500 uppercase tracking-wider">Iniciar Sesión</span>
            </div>

            <div>
              <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                <User className="w-3.5 h-3.5 text-blue-500" />
                <span>Identificador (DNI, Código Universitario o Correo)</span>
              </label>
              <input
                type="text"
                value={identificadorLogin}
                onChange={(e) => setIdentificadorLogin(e.target.value)}
                placeholder="Ingresa tu DNI, Código UNP o Correo"
                className={`w-full px-4 py-3 rounded-2xl ${
                  tema === 'dark'
                    ? 'bg-slate-950/80 border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs font-semibold focus:outline-none focus:border-blue-500`}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                <Lock className="w-3.5 h-3.5 text-blue-500" />
                <span>Contraseña</span>
              </label>
              <div className="relative">
                <input
                  type={mostrarPasswordLogin ? "text" : "password"}
                  value={passwordLogin}
                  onChange={(e) => setPasswordLogin(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-4 py-3 pr-11 rounded-2xl ${
                    tema === 'dark'
                      ? 'bg-slate-950/80 border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs focus:outline-none focus:border-blue-500`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPasswordLogin(!mostrarPasswordLogin)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                >
                  {mostrarPasswordLogin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Selector Superusuario */}
            {esSuperusuario && (
              <div className="p-3 bg-blue-950/60 border border-blue-500/40 rounded-2xl space-y-1">
                <label className="text-[10px] font-extrabold text-blue-300 uppercase tracking-wider flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>Modo Superusuario</span>
                </label>
                <select
                  value={modoIngreso}
                  onChange={(e) => setModoIngreso(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 text-blue-100 text-xs font-bold border border-blue-500/40"
                >
                  <option value="Estudiante">Estudiante</option>
                  <option value="Administrador">Administrador</option>
                </select>
              </div>
            )}

            {/* Feedback Error */}
            {mensaje && (
              <div className={`p-3.5 rounded-2xl border flex items-start space-x-2 text-xs font-semibold ${
                mensaje.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}>
                {mensaje.tipo === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-blue-600 via-sky-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-50"
            >
              {cargando ? <span>Verificando...</span> : <><span>Ingresar al Portal Académico</span><ArrowRight className="w-4 h-4" /></>}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMensaje(null);
                  setRecuperarIdentificador(identificadorLogin);
                  setVista("recuperar");
                }}
                className="text-xs font-bold text-blue-500 hover:text-blue-400 underline underline-offset-4 cursor-pointer"
              >
                ¿Olvidaste tu contraseña? Recupérala aquí
              </button>
            </div>
          </form>
        )}

        {/* ── 2B. PANTALLA: RECUPERAR CONTRASEÑA ── */}
        {vista === "recuperar" && (
          <form onSubmit={ejecutarRecuperacion} className="space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() => { setMensaje(null); setVista("login"); }}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver a Iniciar Sesión</span>
              </button>
              <span className="text-xs font-black text-amber-500 uppercase tracking-wider">Recuperar Acceso</span>
            </div>

            <p className="text-xs text-slate-400">
              Verifica tu identidad con tu identificador registrado (DNI, Código UNP o Correo) y tus apellidos exactos para definir una nueva contraseña.
            </p>

            <div>
              <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
                DNI, Código Universitario o Correo
              </label>
              <input
                type="text"
                value={recuperarIdentificador}
                onChange={(e) => setRecuperarIdentificador(e.target.value)}
                placeholder="Ej. 70000000 o 0512000000"
                className={`w-full px-4 py-3 rounded-2xl ${
                  tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs font-semibold focus:outline-none focus:border-amber-500`}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
                Apellidos Registrados
              </label>
              <input
                type="text"
                value={recuperarApellidos}
                onChange={(e) => setRecuperarApellidos(e.target.value)}
                placeholder="Ej. Pérez Gómez"
                className={`w-full px-4 py-3 rounded-2xl ${
                  tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs font-semibold focus:outline-none focus:border-amber-500`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
                  Nueva Contraseña
                </label>
                <div className="relative">
                  <input
                    type={mostrarClaveRecuperar ? "text" : "password"}
                    value={recuperarNuevaClave}
                    onChange={(e) => setRecuperarNuevaClave(e.target.value)}
                    minLength={6}
                    placeholder="Mínimo 6 caracteres"
                    className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs focus:outline-none focus:border-amber-500`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarClaveRecuperar(!mostrarClaveRecuperar)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                  >
                    {mostrarClaveRecuperar ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5`}>
                  Confirmar Contraseña
                </label>
                <input
                  type={mostrarClaveRecuperar ? "text" : "password"}
                  value={recuperarConfirmarClave}
                  onChange={(e) => setRecuperarConfirmarClave(e.target.value)}
                  minLength={6}
                  placeholder="Repite tu contraseña"
                  className={`w-full px-3.5 py-2.5 rounded-xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs focus:outline-none focus:border-amber-500`}
                  required
                />
              </div>
            </div>

            {mensaje && (
              <div className={`p-3.5 rounded-2xl border flex items-start space-x-2 text-xs font-semibold ${
                mensaje.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
              }`}>
                {mensaje.tipo === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-amber-600 via-orange-500 to-rose-600 hover:from-amber-500 hover:to-rose-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-sm cursor-pointer disabled:opacity-50"
            >
              {cargando ? <span>Actualizando...</span> : <><span>Restablecer Contraseña</span><ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        )}

        {/* ── 3. REGISTRO PASO 1: DATOS PERSONALES BÁSICOS ── */}
        {vista === "registro_paso1" && (
          <form onSubmit={irPaso2} className="space-y-5 animate-fadeIn">
            <div className="flex items-center justify-between mb-1">
              <button
                type="button"
                onClick={() => setVista("bienvenida")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver</span>
              </button>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                Paso 1 de 3: Datos Personales
              </span>
            </div>

            <div className="text-left">
              <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                Ingresa tus Nombres y Apellidos Reales
              </h2>
              <p className="text-xs text-slate-400">
                Estos datos se usarán para la vinculación de tu ficha académica universitaria.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <User className="w-3.5 h-3.5 text-purple-500" />
                  <span>Nombres</span>
                </label>
                <input
                  type="text"
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  placeholder="Ej. Juan Carlos"
                  className={`w-full px-4 py-3 rounded-2xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs font-semibold focus:outline-none focus:border-purple-500`}
                  required
                />
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <User className="w-3.5 h-3.5 text-purple-500" />
                  <span>Apellidos</span>
                </label>
                <input
                  type="text"
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                  placeholder="Ej. Pérez Gómez"
                  className={`w-full px-4 py-3 rounded-2xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs font-semibold focus:outline-none focus:border-purple-500`}
                  required
                />
              </div>
            </div>

            {mensaje && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-sm cursor-pointer"
            >
              <span>Siguiente: Método de Identificación</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* ── 4. REGISTRO PASO 2: ELECCIÓN DEL MÉTODO DE REGISTRO ── */}
        {vista === "registro_paso2" && (
          <form onSubmit={irPaso3} className="space-y-5 animate-fadeIn">
            <div className="flex items-center justify-between mb-1">
              <button
                type="button"
                onClick={() => setVista("registro_paso1")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                Paso 2 de 3: Identificación y Clave
              </span>
            </div>

            <div className="text-left space-y-1">
              <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                ¿Cómo deseas identificarte para tu registro?
              </h2>
              <p className="text-xs text-slate-400">
                Selecciona tu método preferido de registro (DNI, Código UNP o Correo).
              </p>
            </div>

            {/* Selector de Método de Registro */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "dni", etiqueta: "DNI", icono: IdCard, colorGlow: "from-sky-500/20 to-blue-600/20", colorBorder: "border-sky-500", colorText: "text-sky-400", colorIcon: "text-sky-400" },
                { id: "codigo", etiqueta: "Código UNP", icono: Hash, colorGlow: "from-emerald-500/20 to-teal-600/20", colorBorder: "border-emerald-500", colorText: "text-emerald-400", colorIcon: "text-emerald-400" },
                { id: "email", etiqueta: "Correo", icono: Mail, colorGlow: "from-purple-500/20 to-indigo-600/20", colorBorder: "border-purple-500", colorText: "text-purple-400", colorIcon: "text-purple-400" }
              ].map((m) => {
                const IconoComp = m.icono;
                const estaSeleccionado = metodoRegistroPref === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMetodoRegistroPref(m.id)}
                    className={`py-3.5 px-3 rounded-2xl border text-xs font-extrabold transition-all flex flex-col items-center justify-center space-y-1.5 cursor-pointer relative overflow-hidden ${
                      estaSeleccionado
                        ? `bg-gradient-to-br ${m.colorGlow} ${m.colorBorder} ${m.colorText} shadow-lg scale-102`
                        : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                    }`}
                  >
                    <IconoComp className={`w-5 h-5 ${estaSeleccionado ? m.colorIcon : 'text-slate-500'}`} />
                    <span>{m.etiqueta}</span>
                    {estaSeleccionado && (
                      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse absolute top-2 right-2"></span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Campo dinámico según selección */}
            {metodoRegistroPref === "dni" && (
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                  <IdCard className="w-4 h-4 text-sky-400" />
                  <span>Número de DNI (8 dígitos)</span>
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
                  required
                />
              </div>
            )}

            {metodoRegistroPref === "codigo" && (
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                  <Hash className="w-4 h-4 text-emerald-400" />
                  <span>Código Universitario (10 dígitos)</span>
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
                  required
                />
              </div>
            )}

            {metodoRegistroPref === "email" && (
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1.5 flex items-center space-x-1.5`}>
                  <Mail className="w-4 h-4 text-purple-400" />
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
                  required
                />
              </div>
            )}

            {/* Contraseñas con ojito */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <Lock className="w-3.5 h-3.5 text-purple-500" />
                  <span>Contraseña (Mín. 6)</span>
                </label>
                <div className="relative">
                  <input
                    type={mostrarPasswordRegistro ? "text" : "password"}
                    value={passwordRegistro}
                    onChange={(e) => setPasswordRegistro(e.target.value)}
                    minLength={6}
                    placeholder="••••••••"
                    className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs focus:outline-none focus:border-purple-500`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPasswordRegistro(!mostrarPasswordRegistro)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                  >
                    {mostrarPasswordRegistro ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <Lock className="w-3.5 h-3.5 text-purple-500" />
                  <span>Confirmar Contraseña</span>
                </label>
                <div className="relative">
                  <input
                    type={mostrarConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={6}
                    placeholder="••••••••"
                    className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                      tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                    } border text-xs focus:outline-none focus:border-purple-500`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarConfirmPassword(!mostrarConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                  >
                    {mostrarConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {mensaje && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-sm cursor-pointer"
            >
              <span>Siguiente: Datos Académicos</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* ── 5. REGISTRO PASO 3: SELECCIÓN DE FACULTAD Y ESCUELA ── */}
        {vista === "registro_paso3" && (
          <form onSubmit={revisarRegistroPaso3} className="space-y-5 animate-fadeIn">
            <div className="flex items-center justify-between mb-1">
              <button
                type="button"
                onClick={() => setVista("registro_paso2")}
                className="text-xs font-bold text-slate-400 hover:text-white flex items-center space-x-1 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
              <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                Paso 3 de 3: Datos Académicos
              </span>
            </div>

            <div className="text-left space-y-1">
              <h2 className={`text-lg font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                Selecciona tu Facultad y Escuela Profesional
              </h2>
              <p className="text-xs text-slate-400">
                Con esta selección se cargará la malla curricular correspondiente a tu carrera.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <Building2 className="w-3.5 h-3.5 text-purple-500" />
                  <span>Facultad</span>
                </label>
                <select
                  value={facultad}
                  onChange={manejarCambioFacultad}
                  className={`w-full px-4 py-3 rounded-2xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs font-semibold focus:outline-none focus:border-purple-500 cursor-pointer`}
                  required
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
                <label className={`block text-[11px] font-bold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} uppercase tracking-wider mb-1 flex items-center space-x-1.5`}>
                  <BookOpenCheck className="w-3.5 h-3.5 text-purple-500" />
                  <span>Escuela Profesional</span>
                </label>
                <select
                  value={escuela}
                  onChange={(e) => setEscuela(e.target.value)}
                  className={`w-full px-4 py-3 rounded-2xl ${
                    tema === 'dark' ? 'bg-slate-950/80 border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs font-semibold focus:outline-none focus:border-purple-500 cursor-pointer disabled:opacity-40`}
                  disabled={!facultad}
                  required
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

            {mensaje && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 rounded-2xl font-black text-white tracking-wide transition-all shadow-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 active:scale-[0.99] flex items-center justify-center space-x-2 text-sm cursor-pointer"
            >
              <span>Revisar Ficha Académica</span>
              <Sparkles className="w-4 h-4 text-amber-300" />
            </button>
          </form>
        )}

        {/* Footer Legal */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800/80 text-center">
          <p className="text-[10px] text-slate-400 font-medium">
            © 2026 <strong>SIGUNP</strong> · Proyecto Académico Creado por <strong>JIAR</strong>.
          </p>
        </div>
      </div>

      {/* ── MODAL DE CONFIRMACIÓN ("¿ESTÁS SEGURO DE QUE TUS DATOS SON CORRECTOS?") ── */}
      {mostrarModalConfirmacion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
          <div className={`w-full max-w-lg ${
            tema === 'dark' ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xl'
          } border rounded-3xl p-6 relative overflow-hidden space-y-5 animate-scaleUp`}>
            
            <div className="flex justify-between items-start">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-500/20 border border-purple-500/30 text-purple-400 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h3 className={`text-base font-black ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    ¿Estás seguro de que tus datos son correctos?
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Verifica tus datos antes de crear tu cuenta académica en SIGUNP.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMostrarModalConfirmacion(false)}
                className="text-slate-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tabla Resumen */}
            <div className={`p-4 rounded-2xl border space-y-2.5 text-xs font-semibold ${
              tema === 'dark' ? 'bg-slate-950/90 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}>
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Nombres completos:</span>
                <span className="font-extrabold text-right">{nombres} {apellidos}</span>
              </div>
              {dni && (
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">DNI:</span>
                  <span className="font-extrabold font-mono text-right">{dni}</span>
                </div>
              )}
              {codigoUni && (
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">Código Universitario:</span>
                  <span className="font-extrabold font-mono text-right">{codigoUni}</span>
                </div>
              )}
              {email && (
                <div className="flex justify-between py-1 border-b border-slate-800/40">
                  <span className="text-slate-400">Correo Electrónico:</span>
                  <span className="font-extrabold text-right truncate max-w-[200px]">{email}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-slate-800/40">
                <span className="text-slate-400">Facultad:</span>
                <span className="font-extrabold text-right truncate max-w-[220px]">{facultad}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Escuela Profesional:</span>
                <span className="font-extrabold text-purple-400 text-right truncate max-w-[220px]">{escuela}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 text-[11px] text-purple-300 leading-relaxed flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-purple-400 shrink-0" />
              <span>Con esta escuela seleccionada se cargará automáticamente tu malla curricular correspondiente.</span>
            </div>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setMostrarModalConfirmacion(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer"
              >
                ✏️ Modificar
              </button>
              <button
                type="button"
                onClick={confirmarYRegistrar}
                disabled={cargando}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-black hover:opacity-90 transition-all cursor-pointer shadow-lg shadow-purple-600/30"
              >
                {cargando ? "Registrando..." : "🚀 Confirmar y Crear Cuenta"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
