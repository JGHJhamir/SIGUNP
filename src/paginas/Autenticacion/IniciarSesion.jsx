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
    <div className={`min-h-[100dvh] flex flex-col justify-between safe-screen ${
      tema === 'dark'
        ? 'bg-[#0b0e14] text-slate-100'
        : 'bg-[#f5f6f8] text-slate-900'
    } font-sans selection:bg-blue-600 selection:text-white transition-colors duration-200`}>

      {/* Barra Superior en Esquinas (debajo del área de Face ID / Dynamic Island) */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between pt-1 pb-2 shrink-0">
        <div className="flex items-center space-x-2">
          <div className={`w-7 h-7 rounded-lg p-0.5 border flex items-center justify-center overflow-hidden ${
            tema === 'dark' ? 'bg-[#121722] border-white/10' : 'bg-white border-slate-200'
          }`}>
            <img
              src="/sigunp-logo.png"
              alt="SIGUNP"
              style={{ clipPath: 'circle(49% at 50% 50%)' }}
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <span className={`text-xs font-extrabold tracking-tight ${tema === 'dark' ? 'text-slate-200' : 'text-slate-800'}`}>
            SIGUNP · UNP
          </span>
        </div>

        <button
          type="button"
          onClick={alternarTema}
          aria-label={tema === 'dark' ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          className={`h-9 px-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center space-x-1.5 ${
            tema === 'dark'
              ? "bg-[#121722] border-white/10 text-slate-200 active:bg-slate-800"
              : "bg-white border-slate-200 text-slate-700 active:bg-slate-100"
          }`}
        >
          {tema === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span>Claro</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-slate-600" />
              <span>Oscuro</span>
            </>
          )}
        </button>
      </div>

      {/* Tarjeta Central Compacta (ajustada para caber en iPhone sin scroll) */}
      <div className={`w-full max-w-md mx-auto my-auto rounded-2xl border p-5 sm:p-6 transition-colors duration-200 animate-fadeIn ${
        tema === 'dark'
          ? 'bg-[#121722] border-white/[0.08]'
          : 'bg-white border-slate-200 shadow-xs'
      }`}>

        {/* ── 1. PANTALLA DE BIENVENIDA ── */}
        {vista === "bienvenida" && (
          <div className="space-y-4 text-center animate-fadeIn">
            <div className="inline-flex items-center justify-center">
              <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1 ${
                tema === 'dark'
                  ? 'bg-[#0b0e14] border-white/10'
                  : 'bg-slate-50 border-slate-200'
              } border flex items-center justify-center overflow-hidden`}>
                <img
                  src="/sigunp-logo.png"
                  alt="SIGUNP Logo"
                  style={{ clipPath: 'circle(49% at 50% 50%)' }}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
            </div>

            <div className="space-y-1">
              <p className={`text-[10px] font-bold uppercase tracking-widest ${tema === 'dark' ? 'text-blue-400' : 'text-blue-700'}`}>
                Universidad Nacional de Piura
              </p>
              <h1 className={`text-xl sm:text-2xl font-extrabold tracking-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                Portal Académico SIGUNP
              </h1>
              <p className={`text-xs ${tema === 'dark' ? 'text-slate-400' : 'text-slate-600'} leading-relaxed`}>
                Organiza tu malla curricular, horario de matrícula y avance de créditos en un solo lugar.
              </p>
            </div>

            {/* Aviso Legal Compacto & Checkbox */}
            <div className={`p-3 rounded-xl border text-left space-y-2 ${
              tema === 'dark' ? 'bg-[#0b0e14] border-white/[0.08] text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              <p className="text-[11px] leading-snug">
                <strong className={tema === 'dark' ? 'text-slate-100' : 'text-slate-900'}>Proyecto independiente (JIAR):</strong> no es un portal oficial de la UNP; funciona como herramienta de apoyo académico.
              </p>

              <label className={`flex items-start space-x-2 cursor-pointer text-[11px] font-semibold pt-2 border-t select-none ${
                tema === 'dark' ? 'text-slate-200 border-white/[0.08]' : 'text-slate-800 border-slate-200'
              }`}>
                <input
                  type="checkbox"
                  checked={aceptaTerminos}
                  onChange={(e) => { setAceptaTerminos(e.target.checked); setMensaje(null); }}
                  className="mt-0.5 w-4 h-4 rounded border-slate-500 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                />
                <span className="leading-snug">
                  Acepto los términos de uso y entiendo que es una herramienta estudiantil independiente.
                </span>
              </label>
            </div>

            {/* Mensajes Error */}
            {mensaje && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs font-semibold flex items-center space-x-2 text-left">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{mensaje.texto}</span>
              </div>
            )}

            {/* Botones Principales */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!aceptaTerminos) {
                    setMensaje({ tipo: "error", texto: "Marca la casilla de términos para continuar." });
                    return;
                  }
                  setVista("login");
                  setMensaje(null);
                }}
                className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Iniciar Sesión</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!aceptaTerminos) {
                    setMensaje({ tipo: "error", texto: "Marca la casilla de términos para continuar." });
                    return;
                  }
                  setVista("registro_paso1");
                  setMensaje(null);
                }}
                className={`w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors border flex items-center justify-center space-x-2 cursor-pointer ${
                  tema === 'dark'
                    ? "bg-[#161c29] border-white/10 text-slate-200 hover:bg-slate-800"
                    : "bg-white border-slate-300 text-slate-800 hover:bg-slate-50"
                }`}
              >
                <UserPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Crear Cuenta Estudiantil</span>
              </button>
            </div>
          </div>
        )}

        {/* ── 2. PANTALLA: INICIAR SESIÓN ── */}
        {vista === "login" && (
          <form onSubmit={ejecutarLogin} className="space-y-3.5 animate-fadeIn">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => { setMensaje(null); setVista("bienvenida"); }}
                className={`text-xs font-semibold flex items-center space-x-1 cursor-pointer ${
                  tema === 'dark' ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver</span>
              </button>
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">Iniciar Sesión</span>
            </div>

            <div>
              <label className={`block text-[11px] font-semibold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                DNI, Código Universitario o Correo
              </label>
              <input
                type="text"
                value={identificadorLogin}
                onChange={(e) => setIdentificadorLogin(e.target.value)}
                placeholder="Ej. 70000000 o 0512000000"
                className={`w-full px-3.5 py-2.5 rounded-xl ${
                  tema === 'dark'
                    ? 'bg-[#0b0e14] border-white/10 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                } border text-xs font-medium focus:outline-none focus:border-blue-500`}
                required
              />
            </div>

            <div>
              <label className={`block text-[11px] font-semibold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'} mb-1`}>
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={mostrarPasswordLogin ? "text" : "password"}
                  value={passwordLogin}
                  onChange={(e) => setPasswordLogin(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full px-3.5 py-2.5 pr-10 rounded-xl ${
                    tema === 'dark'
                      ? 'bg-[#0b0e14] border-white/10 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  } border text-xs focus:outline-none focus:border-blue-500`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setMostrarPasswordLogin(!mostrarPasswordLogin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer p-1"
                >
                  {mostrarPasswordLogin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Selector Superusuario */}
            {esSuperusuario && (
              <div className="p-2.5 bg-blue-950/40 border border-blue-500/30 rounded-xl space-y-1">
                <label className="text-[10px] font-bold text-blue-300 uppercase tracking-wider flex items-center space-x-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>Modo Superusuario</span>
                </label>
                <select
                  value={modoIngreso}
                  onChange={(e) => setModoIngreso(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#0b0e14] text-blue-100 text-xs font-semibold border border-blue-500/30"
                >
                  <option value="Estudiante">Estudiante</option>
                  <option value="Administrador">Administrador</option>
                </select>
              </div>
            )}

            {/* Feedback Error */}
            {mensaje && (
              <div className={`p-2.5 rounded-xl border flex items-start space-x-2 text-xs font-semibold ${
                mensaje.tipo === "success" ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-500" : "bg-rose-500/10 border-rose-500/25 text-rose-500"
              }`}>
                {mensaje.tipo === "success" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                <span>{mensaje.texto}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
            >
              {cargando ? <span>Verificando...</span> : <><span>Ingresar</span><ArrowRight className="w-4 h-4" /></>}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  setMensaje(null);
                  setRecuperarIdentificador(identificadorLogin);
                  setVista("recuperar");
                }}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                ¿Olvidaste tu contraseña?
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
              className="w-full py-3 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-500 active:bg-amber-700 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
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
              className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
            >
              <span>Siguiente: Identificación</span>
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
              className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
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
              className="w-full py-3 rounded-xl font-bold text-white bg-blue-700 hover:bg-blue-600 active:bg-blue-800 transition-colors flex items-center justify-center space-x-2 text-xs sm:text-sm cursor-pointer"
            >
              <span>Revisar Ficha Académica</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>

      {/* Footer Legal Discreto */}
      <div className="w-full max-w-md mx-auto pt-2 pb-1 text-center shrink-0">
        <p className="text-[10px] text-slate-500 font-medium">
          © 2026 SIGUNP · Proyecto académico independiente (JIAR)
        </p>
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

            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/25 text-[11px] text-blue-400 leading-relaxed flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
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
