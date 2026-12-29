import { supabase } from "./supabase";
import { resolverCarreraKeyOficial } from "../datos/planesEstudio";

export function resolverCarreraKey(valor = "") {
  return resolverCarreraKeyOficial(valor);
}

export function obtenerCarreraActiva() {
  const carrera = localStorage.getItem("carreraActiva") || "";
  const escuela = localStorage.getItem("escuelaEstudiante") || "";
  return resolverCarreraKeyOficial(carrera || escuela);
}

/**
 * Devuelve un identificador único y estable del estudiante para sincronizar
 * tablas en Supabase (funciona tanto si se registró con Código, DNI o Correo).
 */
export function obtenerIdentificadorEstudiante() {
  const username = (localStorage.getItem("usernameEstudiante") || "").trim().toLowerCase();
  if (username) return username;
  const codigo = (localStorage.getItem("codigoUniversitario") || "").trim();
  if (codigo) return codigo;
  const dni = (localStorage.getItem("dniEstudiante") || "").trim();
  if (dni) return dni;
  const email = (localStorage.getItem("emailEstudiante") || "").trim().toLowerCase();
  if (email) return email;
  return "";
}

export const EVENTO_PERFIL_ACTUALIZADO = "sigunp:perfil-actualizado";

export function notificarActualizacionPerfil() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(EVENTO_PERFIL_ACTUALIZADO));
  }
}

/**
 * Limpia datos locales de una sesión estudiantil anterior para evitar
 * mezclar cursos, horarios o simulaciones entre dos cuentas en el mismo navegador.
 */
export function limpiarDatosSesionAnterior() {
  const temaActual = localStorage.getItem("theme");
  const periodoActual = localStorage.getItem("unpPeriodoActivo");
  const matriculaActual = localStorage.getItem("unpMatriculaAbierta");
  const storageVersion = localStorage.getItem("storageVersion");

  localStorage.clear();

  if (temaActual) localStorage.setItem("theme", temaActual);
  if (periodoActual) localStorage.setItem("unpPeriodoActivo", periodoActual);
  if (matriculaActual) localStorage.setItem("unpMatriculaAbierta", matriculaActual);
  if (storageVersion) localStorage.setItem("storageVersion", storageVersion);
}

export function obtenerPeriodoActivoLocal() {
  const guardado = localStorage.getItem("unpPeriodoActivo");
  if (!guardado || guardado === "2026-I" || guardado === "2026-II") {
    return "2027-0";
  }
  return guardado;
}

/**
 * Consulta la configuración global del sistema (periodo activo y estado de matrícula)
 * desde Supabase, con fallback seguro a localStorage.
 */
export async function cargarConfiguracionSistemaGlobal() {
  const fallback = {
    periodo_activo: obtenerPeriodoActivoLocal(),
    matricula_abierta: localStorage.getItem("unpMatriculaAbierta") !== "false"
  };

  try {
    const { data, error } = await supabase
      .from("configuracion_sistema")
      .select("periodo_activo, matricula_abierta, updated_at")
      .eq("id", 1)
      .maybeSingle();

    if (!error && data) {
      if (data.periodo_activo) {
        localStorage.setItem("unpPeriodoActivo", data.periodo_activo);
      }
      if (typeof data.matricula_abierta === "boolean") {
        localStorage.setItem("unpMatriculaAbierta", String(data.matricula_abierta));
      }
      return data;
    }
  } catch (e) {
    console.warn("Configuración global fallback local:", e);
  }

  return fallback;
}
