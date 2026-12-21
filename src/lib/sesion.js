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

/**
 * Limpia datos locales de una sesión estudiantil anterior para evitar
 * mezclar cursos, horarios o simulaciones entre dos cuentas en el mismo navegador.
 */
export function limpiarDatosSesionAnterior() {
  const temaActual = localStorage.getItem("theme");
  const periodoActual = localStorage.getItem("unpPeriodoActivo");
  const matriculaActual = localStorage.getItem("unpMatriculaAbierta");

  localStorage.clear();

  if (temaActual) localStorage.setItem("theme", temaActual);
  if (periodoActual) localStorage.setItem("unpPeriodoActivo", periodoActual);
  if (matriculaActual) localStorage.setItem("unpMatriculaAbierta", matriculaActual);
}

export function obtenerPeriodoActivoLocal() {
  return localStorage.getItem("unpPeriodoActivo") || "2026-II";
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
