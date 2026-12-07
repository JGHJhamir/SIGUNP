const PREFIJO_HASH = "sha256:";
const SALT_APP = "SIGUNP_UNP_2026_V2::";

/**
 * Genera un hash SHA-256 seguro usando Web Crypto API.
 * Devuelve formato "sha256:<hex>" para distinguir claves ya migradas de cuentas legadas.
 */
export async function hashearPassword(passwordPlano) {
  const texto = `${SALT_APP}${String(passwordPlano || "")}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(texto);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
    return `${PREFIJO_HASH}${hashHex}`;
  }
  return String(passwordPlano || "");
}

/**
 * Verifica una contraseña ingresada contra el valor almacenado en BD.
 * Soporta tanto hashes "sha256:..." como cuentas legadas en texto plano
 * e indica si requiere migración automática a hash.
 */
export async function verificarPassword(ingresada, almacenada) {
  if (!almacenada) {
    return { valida: false, requiereMigracion: false };
  }

  if (String(almacenada).startsWith(PREFIJO_HASH)) {
    const hashCalculado = await hashearPassword(ingresada);
    return { valida: hashCalculado === almacenada, requiereMigracion: false };
  }

  const coincideLegado = String(almacenada) === String(ingresada);
  return { valida: coincideLegado, requiereMigracion: coincideLegado };
}
