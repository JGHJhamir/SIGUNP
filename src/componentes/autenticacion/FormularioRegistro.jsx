import React, { useEffect, useMemo, useState } from "react";
import {
  User,
  Building2,
  BookOpenCheck,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  AtSign,
  IdCard,
  Copy,
  Check,
  KeyRound,
  Loader2
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { ESTRUCTURA_FACULTADES_DISPONIBLES } from "../../datos/planesEstudio";
import { TecladoPinVirtual } from "./TecladoPinVirtual";

// Convierte a MAYÚSCULAS eliminando tildes pero conservando la Ñ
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
  return sinTildes.replace(/[^A-ZÑ0-9._-]/g, "");
}

function limpiarSlug(str = "") {
  return aMayusculasSinTildes(str, false).replace(/[^A-ZÑ0-9]/g, "");
}

function generarSugerenciasUsuario(nombres = "", apellidos = "") {
  const partesNom = String(nombres).trim().split(/\s+/).filter(Boolean).map(limpiarSlug).filter(Boolean);
  const partesApe = String(apellidos).trim().split(/\s+/).filter(Boolean).map(limpiarSlug).filter(Boolean);
  const nom1 = partesNom[0] || "";
  const ape1 = partesApe[0] || "";
  const ape2 = partesApe[1] || "";

  const candidatos = [];
  if (nom1 && ape1 && ape2) {
    // 1) Primera letra del nombre + primer apellido + inicial del segundo apellido (ej. JGARCIAH)
    candidatos.push(`${nom1[0]}${ape1}${ape2[0]}`);
  }
  if (nom1 && ape1) {
    // 2) Primera letra del nombre + primer apellido (ej. JGARCIA)
    candidatos.push(`${nom1[0]}${ape1}`);
    // 3) Nombre + inicial(es) de apellidos (ej. JHAMIRGH)
    candidatos.push(`${nom1}${ape1[0]}${ape2 ? ape2[0] : ""}`);
  }
  if (ape1 && ape2 && nom1) {
    candidatos.push(`${nom1[0]}.${ape1}.${ape2[0]}`);
  }

  return Array.from(new Set(candidatos.filter((c) => c.length >= 4 && c.length <= 24))).slice(0, 3);
}

export function FormularioRegistro({
  tema,
  paso,
  setPaso,
  volverALogin,
  mensaje,
  setMensaje,
  facultad,
  manejarCambioFacultad,
  escuela,
  manejarCambioEscuela,
  nombres,
  setNombres,
  apellidos,
  setApellidos,
  username,
  setUsername,
  usarCodigoComoUsuario,
  setUsarCodigoComoUsuario,
  pin,
  setPin,
  confirmarPin,
  setConfirmarPin,
  cargando,
  onFinalizarRegistro,
  llaveRecuperacionGenerada,
  onEntrarAlPortal
}) {
  const isDark = tema === "dark";
  const [estadoDisp, setEstadoDisp] = useState("idle"); // idle | checking | available | taken | invalid
  const [llaveCopiada, setLlaveCopiada] = useState(false);

  const sugerencias = useMemo(() => generarSugerenciasUsuario(nombres, apellidos), [nombres, apellidos]);

  const facSeleccionada = useMemo(
    () => ESTRUCTURA_FACULTADES_DISPONIBLES.find((f) => f.facultad === facultad),
    [facultad]
  );

  // Verificar disponibilidad en vivo contra Supabase (case-insensitive)
  useEffect(() => {
    if (paso !== 3) return;
    const limpio = aMayusculasSinTildes(username, false).trim();
    if (!limpio) {
      setEstadoDisp("idle");
      return;
    }
    if (limpio.length < 4 || limpio.length > 24 || !/^[A-ZÑ0-9._-]+$/.test(limpio)) {
      setEstadoDisp("invalid");
      return;
    }

    setEstadoDisp("checking");
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc("verificar_usuario_disponible", {
          p_username: limpio
        });
        if (error) {
          setEstadoDisp("idle");
        } else {
          setEstadoDisp(data ? "available" : "taken");
        }
      } catch {
        setEstadoDisp("idle");
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [username, paso]);

  // Pre-sugerir el primer alias al entrar al Paso 3 si el campo está vacío
  useEffect(() => {
    if (paso === 3 && !username && sugerencias.length > 0) {
      setUsername(sugerencias[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border text-xs font-semibold outline-none transition-all ${
    isDark
      ? "bg-white/[0.06] border-white/[0.12] text-white placeholder-slate-400 focus:border-blue-400 focus:bg-white/[0.09]"
      : "bg-white/75 border-white/80 text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:bg-white"
  }`;

  const labelClass = `text-[11px] font-bold uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${
    isDark ? "text-slate-300" : "text-slate-700"
  }`;

  const renderIndicadorPasos = () => (
    <div className="flex items-center justify-between gap-2 mb-1">
      <button
        type="button"
        onClick={() => {
          setMensaje(null);
          if (paso <= 1) volverALogin();
          else if (paso === 4 && pin.length === 6 && confirmarPin.length > 0) {
            setConfirmarPin("");
          } else {
            setPaso(paso - 1);
          }
        }}
        className={`text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
          isDark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{paso <= 1 ? "Volver al login" : "Atrás"}</span>
      </button>

      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              n === paso
                ? "w-6 bg-blue-500"
                : n < paso
                  ? "w-2.5 bg-emerald-500"
                  : isDark
                    ? "w-2.5 bg-white/15"
                    : "w-2.5 bg-slate-300"
            }`}
          />
        ))}
        <span className={`text-[10px] font-mono font-bold ml-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {paso}/4
        </span>
      </div>
    </div>
  );

  // ── PASO 1: FACULTAD Y ESCUELA (el fondo cambia en vivo a la foto de la carrera) ──
  if (paso === 1) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMensaje(null);
          if (!facultad || !escuela) {
            setMensaje({ tipo: "error", texto: "Selecciona tu Facultad y Escuela Profesional." });
            return;
          }
          setPaso(2);
        }}
        className="space-y-3.5 animate-fadeIn"
      >
        {renderIndicadorPasos()}

        <div>
          <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
            Elige tu Facultad y Carrera
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
            Cargaremos tu malla oficial de la UNP y personalizaremos tu portal.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className={labelClass}>
              <Building2 className="w-3.5 h-3.5 text-blue-500" />
              <span>Facultad</span>
            </label>
            <select
              value={facultad}
              onChange={manejarCambioFacultad}
              className={inputClass}
              required
            >
              <option value="" className={isDark ? "bg-slate-900 text-slate-300" : ""}>
                Selecciona tu facultad...
              </option>
              {ESTRUCTURA_FACULTADES_DISPONIBLES.map((f) => (
                <option key={f.idFacultad} value={f.facultad} className={isDark ? "bg-slate-900 text-white" : ""}>
                  {f.sigla} · {f.facultad}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass}>
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Escuela Profesional</span>
            </label>
            <select
              value={escuela}
              onChange={(e) => manejarCambioEscuela(e.target.value)}
              disabled={!facultad}
              className={`${inputClass} disabled:opacity-50`}
              required
            >
              <option value="" className={isDark ? "bg-slate-900 text-slate-300" : ""}>
                {facultad ? "Selecciona tu escuela..." : "Primero elige una facultad"}
              </option>
              {(facSeleccionada?.escuelas || []).map((e) => (
                <option key={e.idEscuela} value={e.nombre} className={isDark ? "bg-slate-900 text-white" : ""}>
                  {e.nombre} ({e.duracionCiclos} ciclos)
                </option>
              ))}
            </select>
          </div>
        </div>

        {mensaje && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
        >
          <span>Continuar</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  // ── PASO 2: NOMBRES Y APELLIDOS (Cero DNI, cero correo obligatorio) ──
  if (paso === 2) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMensaje(null);
          if (nombres.trim().length < 2 || apellidos.trim().length < 2) {
            setMensaje({ tipo: "error", texto: "Ingresa tus nombres y apellidos completos." });
            return;
          }
          setPaso(3);
        }}
        className="space-y-3.5 animate-fadeIn"
      >
        {renderIndicadorPasos()}

        <div>
          <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
            ¿Cómo te llamas?
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
            Personalizaremos tu bienvenida y te sugeriremos un alias único.
          </p>
        </div>

        <div className="space-y-3">
          <div>
            <label className={labelClass}>
              <User className="w-3.5 h-3.5 text-blue-500" />
              <span>Nombres</span>
            </label>
            <input
              type="text"
              autoFocus
              value={nombres}
              onChange={(e) => setNombres(aMayusculasSinTildes(e.target.value, true))}
              placeholder="EJ. JHAMIR ALEXIS"
              className={`${inputClass} uppercase`}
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
              onChange={(e) => setApellidos(aMayusculasSinTildes(e.target.value, true))}
              placeholder="EJ. GARCIA HUAMAN"
              className={`${inputClass} uppercase`}
              required
            />
          </div>
        </div>

        {mensaje && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
        >
          <span>Elegir mi Usuario</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  // ── PASO 3: CREA TU USUARIO / ALIAS (Case-insensitive + Sugerencias + Opción Código UNP) ──
  if (paso === 3) {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setMensaje(null);
          const limpio = aMayusculasSinTildes(username, false).trim();
          if (limpio.length < 4 || limpio.length > 24 || !/^[A-ZÑ0-9._-]+$/.test(limpio)) {
            setMensaje({ tipo: "error", texto: "Usa entre 4 y 24 caracteres (solo letras, números, punto o guion)." });
            return;
          }
          if (estadoDisp === "taken") {
            setMensaje({ tipo: "error", texto: "Ese usuario ya existe. Elige otra sugerencia o añade un número." });
            return;
          }
          setUsername(limpio);
          setPin("");
          setConfirmarPin("");
          setPaso(4);
        }}
        className="space-y-3.5 animate-fadeIn"
      >
        {renderIndicadorPasos()}

        <div>
          <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
            Crea tu nombre de usuario
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
            Mayúsculas y minúsculas funcionan igual. Elige una sugerencia o usa tu código universitario.
          </p>
        </div>

        {/* Sugerencias en 1 toque */}
        <div className="space-y-1.5">
          <span className={`text-[10px] font-bold uppercase tracking-wider block ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            Sugerencias
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sugerencias.map((sug) => {
              const activo = username.toUpperCase() === sug;
              return (
                <button
                  key={sug}
                  type="button"
                  onClick={() => {
                    setUsarCodigoComoUsuario(false);
                    setUsername(sug);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all cursor-pointer ${
                    activo
                      ? "bg-blue-600 border-blue-500 text-white shadow-sm"
                      : isDark
                        ? "bg-white/[0.06] border-white/[0.12] text-slate-200 hover:bg-white/[0.12]"
                        : "bg-white/75 border-white/80 text-slate-700 hover:bg-white"
                  }`}
                >
                  {sug}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setUsarCodigoComoUsuario(true);
                setUsername("");
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                usarCodigoComoUsuario
                  ? "bg-emerald-600 border-emerald-500 text-white"
                  : isDark
                    ? "bg-white/[0.06] border-white/[0.12] text-emerald-400 hover:bg-white/[0.12]"
                    : "bg-white/75 border-white/80 text-emerald-700 hover:bg-white"
              }`}
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>Usar código universitario</span>
            </button>
          </div>
        </div>

        {/* Campo editable de usuario */}
        <div>
          <label className={labelClass}>
            {usarCodigoComoUsuario ? (
              <>
                <IdCard className="w-3.5 h-3.5 text-emerald-500" />
                <span>Tu código universitario</span>
              </>
            ) : (
              <>
                <AtSign className="w-3.5 h-3.5 text-blue-500" />
                <span>Nombre de usuario (Alias)</span>
              </>
            )}
          </label>
          <div className="relative">
            <input
              type="text"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(aMayusculasSinTildes(e.target.value, false).slice(0, 24))}
              placeholder={usarCodigoComoUsuario ? "EJ. 0512023045" : "EJ. JGARCIAH"}
              className={`${inputClass} font-mono uppercase pr-9`}
              required
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              {estadoDisp === "checking" && <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />}
              {estadoDisp === "available" && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
              {(estadoDisp === "taken" || estadoDisp === "invalid") && <AlertCircle className="w-4 h-4 text-rose-500" />}
            </div>
          </div>

          <div className="mt-1 min-h-[16px]">
            {estadoDisp === "available" && (
              <p className="text-[11px] font-semibold text-emerald-500">
                ✓ Usuario disponible
              </p>
            )}
            {estadoDisp === "taken" && (
              <p className="text-[11px] font-semibold text-rose-500">
                ✗ Este usuario ya está registrado. Prueba agregar un número.
              </p>
            )}
            {estadoDisp === "invalid" && (
              <p className="text-[11px] font-semibold text-amber-500">
                Mínimo 4 caracteres: letras, números, punto o guion.
              </p>
            )}
          </div>
        </div>

        {mensaje && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{mensaje.texto}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={estadoDisp === "taken" || estadoDisp === "invalid" || estadoDisp === "checking"}
          className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
        >
          <span>Crear mi PIN de 6 dígitos</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    );
  }

  // ── PASO 4: CREAR Y CONFIRMAR PIN DE 6 DÍGITOS CON TECLADO VIRTUAL ──
  if (paso === 4) {
    const estaConfirmando = pin.length === 6;
    return (
      <div className="space-y-3.5 animate-fadeIn">
        {renderIndicadorPasos()}

        <div>
          <h2 className={`text-base sm:text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
            {estaConfirmando ? "Confirma tu PIN de 6 dígitos" : "Crea tu PIN secreto"}
          </h2>
          <p className={`text-xs mt-0.5 ${isDark ? "text-slate-300/80" : "text-slate-600"}`}>
            {estaConfirmando
              ? `Vuelve a ingresar los 6 dígitos para asegurar tu cuenta @${username}.`
              : "Evita combinaciones obvias como 123456 o dígitos repetidos."}
          </p>
        </div>

        {!estaConfirmando ? (
          <TecladoPinVirtual
            tema={tema}
            valor={pin}
            onChange={(val) => {
              setMensaje(null);
              setPin(val);
            }}
            etiqueta="Nuevo PIN (6 dígitos)"
            deshabilitado={cargando}
          />
        ) : (
          <TecladoPinVirtual
            tema={tema}
            valor={confirmarPin}
            onChange={(val) => {
              setMensaje(null);
              setConfirmarPin(val);
            }}
            onCompleto={(pinConfirmado) => {
              if (pinConfirmado !== pin) {
                setMensaje({ tipo: "error", texto: "Los PIN no coinciden. Inténtalo de nuevo." });
                setConfirmarPin("");
                return;
              }
              onFinalizarRegistro(pinConfirmado);
            }}
            etiqueta="Repite tu PIN para confirmar"
            deshabilitado={cargando}
          />
        )}

        {estaConfirmando && (
          <button
            type="button"
            disabled={cargando}
            onClick={() => {
              setPin("");
              setConfirmarPin("");
              setMensaje(null);
            }}
            className={`w-full py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Cambiar primer PIN
          </button>
        )}

        {cargando && (
          <div className="p-2.5 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400 text-xs font-semibold flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Creando cuenta segura...</span>
          </div>
        )}

        {mensaje && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{mensaje.texto}</span>
          </div>
        )}
      </div>
    );
  }

  // ── PASO 5: CUENTA CREADA + LLAVE DE RECUPERACIÓN ÚNICA ──
  return (
    <div className="space-y-4 animate-fadeIn text-center">
      <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 flex items-center justify-center mx-auto">
        <ShieldCheck className="w-6 h-6" />
      </div>

      <div>
        <h2 className={`text-lg font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
          ¡Cuenta creada con éxito!
        </h2>
        <p className={`text-xs mt-1 leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>
          Guarda esta <strong>llave única de recuperación</strong>. Es la única forma de restablecer tu PIN si lo olvidas y nadie más puede verla.
        </p>
      </div>

      <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
        isDark ? "bg-white/[0.06] border-amber-400/30" : "bg-amber-50/80 border-amber-300/70"
      }`}>
        <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-500">
          <KeyRound className="w-3.5 h-3.5" />
          <span>Tu llave secreta única</span>
        </div>
        <div className={`font-mono text-lg sm:text-xl font-black tracking-widest ${isDark ? "text-white" : "text-slate-900"}`}>
          {llaveRecuperacionGenerada}
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(llaveRecuperacionGenerada);
            setLlaveCopiada(true);
            setTimeout(() => setLlaveCopiada(false), 2500);
          }}
          className={`w-full py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
            llaveCopiada
              ? "bg-emerald-600 border-emerald-500 text-white"
              : isDark
                ? "bg-white/[0.08] hover:bg-white/[0.14] border-white/15 text-white"
                : "bg-white hover:bg-slate-50 border-slate-200 text-slate-800"
          }`}
        >
          {llaveCopiada ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{llaveCopiada ? "Llave copiada" : "Copiar llave para guardarla"}</span>
        </button>
      </div>

      <button
        type="button"
        onClick={onEntrarAlPortal}
        className="w-full py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm cursor-pointer shadow-lg shadow-blue-600/25"
      >
        <span>Entrar a mi portal SIGUNP</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
