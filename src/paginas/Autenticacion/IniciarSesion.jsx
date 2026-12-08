import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Sun,
  Moon,
  Eye,
  EyeOff,
  UserPlus,
  LogIn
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
import FormularioRecuperacion from "../../componentes/autenticacion/FormularioRecuperacion";
import {
  FormularioRegistro,
  ModalConfirmacionRegistro
} from "../../componentes/autenticacion/FormularioRegistro";

export default function IniciarSesion() {
  const navegar = useNavigate();
  const { tema, alternarTema } = useTema();

  // Vista activa: 'login' | 'recuperar' | 'registro_paso1' | 'registro_paso2' | 'registro_paso3'
  const [vista, setVista] = useState("login");

  const [aceptaTerminos, setAceptaTerminos] = useState(
    () => localStorage.getItem("sigunp_terminos_aceptados") === "true"
  );

  // Estados de inicio de sesión
  const [identificadorLogin, setIdentificadorLogin] = useState("");
  const [passwordLogin, setPasswordLogin] = useState("");
  const [mostrarPasswordLogin, setMostrarPasswordLogin] = useState(false);

  // Estados de recuperación de contraseña
  const [recuperarIdentificador, setRecuperarIdentificador] = useState("");
  const [recuperarApellidos, setRecuperarApellidos] = useState("");
  const [recuperarNuevaClave, setRecuperarNuevaClave] = useState("");
  const [recuperarConfirmarClave, setRecuperarConfirmarClave] = useState("");
  const [mostrarClaveRecuperar, setMostrarClaveRecuperar] = useState(false);

  // Estados de registro paso a paso
  const [nombres, setNombres] = useState("");
  const [apellidos, setApellidos] = useState("");
  const [metodoRegistroPref, setMetodoRegistroPref] = useState("dni");
  const [dni, setDni] = useState("");
  const [codigoUni, setCodigoUni] = useState("");
  const [email, setEmail] = useState("");
  const [passwordRegistro, setPasswordRegistro] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarPasswordRegistro, setMostrarPasswordRegistro] = useState(false);
  const [mostrarConfirmPassword, setMostrarConfirmPassword] = useState(false);
  const [facultad, setFacultad] = useState("");
  const [escuela, setEscuela] = useState("");
  const [mostrarModalConfirmacion, setMostrarModalConfirmacion] = useState(false);

  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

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

      const { data: usuario, error } = await supabase
        .from("estudiantes")
        .select("*")
        .or(`dni.eq.${idLimpio},codigo_universitario.eq.${idLimpio},email.eq.${idLimpio}`)
        .maybeSingle();

      if (error && error.code !== "PGRST116") {
        console.warn("Consulta Supabase:", error.message);
      }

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

      const rolFinal = usuario.rol || "Estudiante";
      const escuelaUsuario = usuario.escuela || "Ingeniería Informática";
      const facultadUsuario = usuario.facultad || "Facultad de Ingeniería Industrial";
      const carreraKey = resolverCarreraKey(escuelaUsuario);
      const idNube =
        (usuario.codigo_universitario || "").trim() ||
        (usuario.dni || "").trim() ||
        (usuario.email || "").trim().toLowerCase();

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

      localStorage.setItem("sigunp_terminos_aceptados", "true");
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

  // ── RECUPERAR CONTRASEÑA ──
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

  // ── VALIDACIONES DE PASOS DE REGISTRO ──
  const irPaso2 = (e) => {
    e.preventDefault();
    setMensaje(null);
    if (!nombres.trim() || !apellidos.trim()) {
      setMensaje({ tipo: "error", texto: "Ingresa tus nombres y apellidos para continuar." });
      return;
    }
    setVista("registro_paso2");
  };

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

  const confirmarYRegistrar = async () => {
    setCargando(true);
    setMostrarModalConfirmacion(false);

    try {
      const dniLimpio = dni.trim() || null;
      const codigoLimpio = codigoUni.trim() || null;
      const emailLimpio = email.trim() ? email.trim().toLowerCase() : `${dniLimpio || codigoLimpio}@estudiante.unp.edu.pe`;
      const rolFinal = "Estudiante";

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

      localStorage.setItem("sigunp_terminos_aceptados", "true");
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
        navegar("/configuracion-inicial");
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

      {/* Tarjeta Central Compacta */}
      <div className={`w-full max-w-md mx-auto my-auto rounded-2xl border p-5 sm:p-6 transition-colors duration-200 animate-fadeIn ${
        tema === 'dark'
          ? 'bg-[#121722] border-white/[0.08]'
          : 'bg-white border-slate-200 shadow-xs'
      }`}>

        {(vista === "login" || vista === "registro_paso1") && (
          <div className="space-y-3 mb-4">
            <div className="flex items-center space-x-3">
              <div className={`w-11 h-11 rounded-xl p-0.5 border flex items-center justify-center shrink-0 overflow-hidden ${
                tema === 'dark' ? 'bg-[#0b0e14] border-white/10' : 'bg-slate-50 border-slate-200'
              }`}>
                <img
                  src="/sigunp-logo.png"
                  alt="SIGUNP Logo"
                  style={{ clipPath: 'circle(49% at 50% 50%)' }}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="min-w-0">
                <h1 className={`text-base sm:text-lg font-extrabold tracking-tight leading-tight ${tema === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Portal Académico SIGUNP
                </h1>
                <p className={`text-[11px] ${tema === 'dark' ? 'text-slate-400' : 'text-slate-500'} truncate`}>
                  Universidad Nacional de Piura · Gestión estudiantil
                </p>
              </div>
            </div>

            <div className={`grid grid-cols-2 p-1 rounded-xl border ${
              tema === 'dark' ? 'bg-[#0b0e14] border-white/[0.08]' : 'bg-slate-100 border-slate-200'
            }`}>
              <button
                type="button"
                onClick={() => { setMensaje(null); setVista("login"); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
                  vista === "login"
                    ? "bg-blue-700 text-white"
                    : tema === 'dark' ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Ingresar</span>
              </button>
              <button
                type="button"
                onClick={() => { setMensaje(null); setVista("registro_paso1"); }}
                className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer ${
                  vista === "registro_paso1"
                    ? "bg-blue-700 text-white"
                    : tema === 'dark' ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Crear Cuenta</span>
              </button>
            </div>
          </div>
        )}

        {vista === "login" && (
          <form onSubmit={ejecutarLogin} className="space-y-3 animate-fadeIn">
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
              <div className="flex items-center justify-between mb-1">
                <label className={`text-[11px] font-semibold ${tema === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                  Contraseña
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMensaje(null);
                    setRecuperarIdentificador(identificadorLogin);
                    setVista("recuperar");
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  ¿Olvidaste tu clave?
                </button>
              </div>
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

            <label className={`flex items-start space-x-2 cursor-pointer text-[11px] p-2.5 rounded-xl border select-none ${
              tema === 'dark' ? 'bg-[#0b0e14] border-white/[0.08] text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'
            }`}>
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => {
                  setAceptaTerminos(e.target.checked);
                  if (e.target.checked) localStorage.setItem("sigunp_terminos_aceptados", "true");
                  setMensaje(null);
                }}
                className="mt-0.5 w-4 h-4 rounded border-slate-500 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
              />
              <span className="leading-snug">
                Entiendo que SIGUNP es un proyecto estudiantil independiente (JIAR), no oficial de la UNP.
              </span>
            </label>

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
              {cargando ? <span>Verificando...</span> : <><span>Ingresar al Portal</span><ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        )}

        {vista === "recuperar" && (
          <FormularioRecuperacion
            tema={tema}
            cargando={cargando}
            mensaje={mensaje}
            recuperarIdentificador={recuperarIdentificador}
            setRecuperarIdentificador={setRecuperarIdentificador}
            recuperarApellidos={recuperarApellidos}
            setRecuperarApellidos={setRecuperarApellidos}
            recuperarNuevaClave={recuperarNuevaClave}
            setRecuperarNuevaClave={setRecuperarNuevaClave}
            recuperarConfirmarClave={recuperarConfirmarClave}
            setRecuperarConfirmarClave={setRecuperarConfirmarClave}
            mostrarClaveRecuperar={mostrarClaveRecuperar}
            setMostrarClaveRecuperar={setMostrarClaveRecuperar}
            alVolverLogin={() => { setMensaje(null); setVista("login"); }}
            alEnviar={ejecutarRecuperacion}
          />
        )}

        {(vista === "registro_paso1" || vista === "registro_paso2" || vista === "registro_paso3") && (
          <FormularioRegistro
            tema={tema}
            vista={vista}
            setVista={setVista}
            mensaje={mensaje}
            nombres={nombres}
            setNombres={setNombres}
            apellidos={apellidos}
            setApellidos={setApellidos}
            metodoRegistroPref={metodoRegistroPref}
            setMetodoRegistroPref={setMetodoRegistroPref}
            dni={dni}
            setDni={setDni}
            codigoUni={codigoUni}
            setCodigoUni={setCodigoUni}
            email={email}
            setEmail={setEmail}
            passwordRegistro={passwordRegistro}
            setPasswordRegistro={setPasswordRegistro}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            mostrarPasswordRegistro={mostrarPasswordRegistro}
            setMostrarPasswordRegistro={setMostrarPasswordRegistro}
            mostrarConfirmPassword={mostrarConfirmPassword}
            setMostrarConfirmPassword={setMostrarConfirmPassword}
            facultad={facultad}
            manejarCambioFacultad={manejarCambioFacultad}
            escuela={escuela}
            setEscuela={setEscuela}
            irPaso2={irPaso2}
            irPaso3={irPaso3}
            revisarRegistroPaso3={revisarRegistroPaso3}
          />
        )}
      </div>

      {/* Footer Legal Discreto */}
      <div className="w-full max-w-md mx-auto pt-2 pb-1 text-center shrink-0">
        <p className="text-[10px] text-slate-500 font-medium">
          © 2026 SIGUNP · Proyecto académico independiente (JIAR)
        </p>
      </div>

      {mostrarModalConfirmacion && (
        <ModalConfirmacionRegistro
          tema={tema}
          cargando={cargando}
          nombres={nombres}
          apellidos={apellidos}
          dni={dni}
          codigoUni={codigoUni}
          email={email}
          facultad={facultad}
          escuela={escuela}
          alCerrar={() => setMostrarModalConfirmacion(false)}
          alConfirmar={confirmarYRegistrar}
        />
      )}
    </div>
  );
}
