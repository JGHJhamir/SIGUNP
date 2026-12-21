// Capa oficial de Mallas Curriculares UNP conectada a Supabase
// Tablas: facultades (14), escuelas (36), malla_cursos (2,652), requisitos (2,602), fuentes_y_log (36)
import { supabase } from "../lib/supabase";

export const ROMANOS_CICLO = [
  "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV"
];

const PALABRAS_MENORES = new Set([
  "a", "al", "con", "de", "del", "e", "el", "en", "la", "las", "los", "o", "para", "por", "sin", "sobre", "u", "y"
]);

const SIGLAS_UPPER = new Set([
  "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII",
  "UNP", "TI", "TIC", "BD", "IA", "SIG", "GIS", "CAD", "CAM", "BIM", "SCADA", "S/C", "NIIF", "NIC", "ISO", "BPM"
]);

const CACHE_VERSION = "v3";

function normalizarTextoBusqueda(str = "") {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function formatearNombreCurso(raw = "") {
  const texto = String(raw || "").replace(/\s+/g, " ").trim();
  if (!texto) return "";
  // Si ya viene en formato mixto (no todo mayúsculas), respetarlo
  if (texto !== texto.toUpperCase()) return texto;

  return texto
    .split(" ")
    .map((palabra, idx) => {
      const limpia = palabra.replace(/[().,:;/-]/g, "");
      if (SIGLAS_UPPER.has(limpia.toUpperCase())) {
        return palabra.toUpperCase();
      }
      const lower = palabra.toLowerCase();
      if (idx > 0 && PALABRAS_MENORES.has(lower)) {
        return lower;
      }
      if (palabra.includes("-")) {
        return palabra
          .split("-")
          .map((seg) => (seg ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase() : ""))
          .join("-");
      }
      return palabra.charAt(0).toUpperCase() + palabra.slice(1).toLowerCase();
    })
    .join(" ");
}

// Catálogo maestro sincronizado con public.facultades (14) y public.escuelas (36) en Supabase
export const ESTRUCTURA_FACULTADES_DISPONIBLES = [
  {
    idFacultad: "FAC01",
    sigla: "FCA",
    facultad: "Facultad de Ciencias Administrativas",
    escuelas: [
      { idEscuela: "ESC01", nombre: "Ciencias Administrativas", alias: ["Administración"], duracionCiclos: 10, planCodigo: "010B7", disponible: true, carreraKey: "administracion" }
    ]
  },
  {
    idFacultad: "FAC02",
    sigla: "FA",
    facultad: "Facultad de Agronomía",
    escuelas: [
      { idEscuela: "ESC02", nombre: "Agronomía", duracionCiclos: 10, planCodigo: "020B3", disponible: true, carreraKey: "agronomia" },
      { idEscuela: "ESC03", nombre: "Ingeniería Agrícola", duracionCiclos: 10, planCodigo: "021B4", disponible: true, carreraKey: "ing_agricola" }
    ]
  },
  {
    idFacultad: "FAC03",
    sigla: "FCCF",
    facultad: "Facultad de Ciencias Contables y Financieras",
    escuelas: [
      { idEscuela: "ESC04", nombre: "Ciencias Contables y Financieras", alias: ["Contabilidad"], duracionCiclos: 10, planCodigo: "030B1", disponible: true, carreraKey: "contabilidad" }
    ]
  },
  {
    idFacultad: "FAC04",
    sigla: "FE",
    facultad: "Facultad de Economía",
    escuelas: [
      { idEscuela: "ESC05", nombre: "Economía", duracionCiclos: 10, planCodigo: "040A9", disponible: true, carreraKey: "economia" }
    ]
  },
  {
    idFacultad: "FAC05",
    sigla: "FII",
    facultad: "Facultad de Ingeniería Industrial",
    escuelas: [
      { idEscuela: "ESC08", nombre: "Ingeniería Informática", duracionCiclos: 10, planCodigo: "051B2", disponible: true, carreraKey: "informatica" },
      { idEscuela: "ESC07", nombre: "Ingeniería Industrial", duracionCiclos: 10, planCodigo: "050C3", disponible: true, carreraKey: "ing_industrial" },
      { idEscuela: "ESC06", nombre: "Ingeniería Agroindustrial e Industrias Alimentarias", duracionCiclos: 10, planCodigo: "052B3", disponible: true, carreraKey: "ing_agroindustrial" },
      { idEscuela: "ESC09", nombre: "Ingeniería Mecatrónica", duracionCiclos: 10, planCodigo: "053B4", disponible: true, carreraKey: "ing_mecatronica" }
    ]
  },
  {
    idFacultad: "FAC06",
    sigla: "FIM",
    facultad: "Facultad de Ingeniería de Minas",
    escuelas: [
      { idEscuela: "ESC10", nombre: "Ingeniería Ambiental y Seguridad Industrial", duracionCiclos: 10, planCodigo: "064A4", disponible: true, carreraKey: "ing_ambiental" },
      { idEscuela: "ESC11", nombre: "Ingeniería Geológica", duracionCiclos: 10, planCodigo: "061A6", disponible: true, carreraKey: "ing_geologica" },
      { idEscuela: "ESC12", nombre: "Ingeniería Química", duracionCiclos: 10, planCodigo: "063A6", disponible: true, carreraKey: "ing_quimica" },
      { idEscuela: "ESC13", nombre: "Ingeniería de Minas", duracionCiclos: 10, planCodigo: "060A9", disponible: true, carreraKey: "ing_minas" },
      { idEscuela: "ESC14", nombre: "Ingeniería de Petróleo", duracionCiclos: 10, planCodigo: "062A7", disponible: true, carreraKey: "ing_petroleo" }
    ]
  },
  {
    idFacultad: "FAC07",
    sigla: "FIP",
    facultad: "Facultad de Ingeniería Pesquera",
    escuelas: [
      { idEscuela: "ESC15", nombre: "Ingeniería Pesquera", duracionCiclos: 10, planCodigo: "070B6", disponible: true, carreraKey: "ing_pesquera" }
    ]
  },
  {
    idFacultad: "FAC08",
    sigla: "FZ",
    facultad: "Facultad de Zootecnia",
    escuelas: [
      { idEscuela: "ESC16", nombre: "Ingeniería Zootecnia", duracionCiclos: 10, planCodigo: "080A7", disponible: true, carreraKey: "zootecnia" },
      { idEscuela: "ESC17", nombre: "Medicina Veterinaria", duracionCiclos: 10, planCodigo: "081A6", disponible: true, carreraKey: "medicina_veterinaria" }
    ]
  },
  {
    idFacultad: "FAC09",
    sigla: "FCS",
    facultad: "Facultad de Ciencias de la Salud",
    escuelas: [
      { idEscuela: "ESC18", nombre: "Enfermería", duracionCiclos: 10, planCodigo: "091A4", disponible: true, carreraKey: "enfermeria" },
      { idEscuela: "ESC19", nombre: "Estomatología", duracionCiclos: 10, planCodigo: "094A2", disponible: true, carreraKey: "estomatologia" },
      { idEscuela: "ESC20", nombre: "Medicina Humana", duracionCiclos: 12, planCodigo: "090A4", disponible: true, carreraKey: "medicina_humana" },
      { idEscuela: "ESC21", nombre: "Obstetricia", duracionCiclos: 10, planCodigo: "093A2", disponible: true, carreraKey: "obstetricia" },
      { idEscuela: "ESC22", nombre: "Psicología", duracionCiclos: 10, planCodigo: "092A2", disponible: true, carreraKey: "psicologia" }
    ]
  },
  {
    idFacultad: "FAC10",
    sigla: "FCSE",
    facultad: "Facultad de Ciencias Sociales y Educación",
    escuelas: [
      { idEscuela: "ESC23", nombre: "Ciencias de la Comunicación", duracionCiclos: 10, planCodigo: "106A2", disponible: true, carreraKey: "comunicacion" },
      { idEscuela: "ESC24", nombre: "Educación Inicial", duracionCiclos: 10, planCodigo: "103A3", disponible: true, carreraKey: "educacion_inicial" },
      { idEscuela: "ESC25", nombre: "Educación Primaria", duracionCiclos: 10, planCodigo: "105A3", disponible: true, carreraKey: "educacion_primaria" },
      { idEscuela: "ESC26", nombre: "Historia y Geografía", duracionCiclos: 10, planCodigo: "101A7", disponible: true, carreraKey: "historia_geografia" },
      { idEscuela: "ESC27", nombre: "Lengua y Literatura", duracionCiclos: 10, planCodigo: "102A5", disponible: true, carreraKey: "lengua_literatura" }
    ]
  },
  {
    idFacultad: "FAC11",
    sigla: "FDCP",
    facultad: "Facultad de Derecho y Ciencias Políticas",
    escuelas: [
      { idEscuela: "ESC28", nombre: "Ciencia Política y Gobernabilidad", duracionCiclos: 10, planCodigo: "111A1", disponible: true, carreraKey: "ciencia_politica" },
      { idEscuela: "ESC29", nombre: "Derecho y Ciencias Políticas", alias: ["Derecho"], duracionCiclos: 12, planCodigo: "110AA", disponible: true, carreraKey: "derecho" }
    ]
  },
  {
    idFacultad: "FAC12",
    sigla: "FC",
    facultad: "Facultad de Ciencias",
    escuelas: [
      { idEscuela: "ESC30", nombre: "Biología", duracionCiclos: 10, planCodigo: "132A4", disponible: true, carreraKey: "biologia" },
      { idEscuela: "ESC31", nombre: "Estadística", duracionCiclos: 10, planCodigo: "134A4", disponible: true, carreraKey: "estadistica" },
      { idEscuela: "ESC32", nombre: "Física", duracionCiclos: 10, planCodigo: "131A6", disponible: true, carreraKey: "fisica" },
      { idEscuela: "ESC33", nombre: "Ingeniería Electrónica y Telecomunicaciones", duracionCiclos: 10, planCodigo: "133A4", disponible: true, carreraKey: "electronica" },
      { idEscuela: "ESC34", nombre: "Matemática", duracionCiclos: 10, planCodigo: "130A7", disponible: true, carreraKey: "matematica" }
    ]
  },
  {
    idFacultad: "FAC13",
    sigla: "FIC",
    facultad: "Facultad de Ingeniería Civil",
    escuelas: [
      { idEscuela: "ESC35", nombre: "Ingeniería Civil", duracionCiclos: 10, planCodigo: "140A4", disponible: true, carreraKey: "ing_civil" }
    ]
  },
  {
    idFacultad: "FAC14",
    sigla: "FAU",
    facultad: "Facultad de Arquitectura y Urbanismo",
    escuelas: [
      { idEscuela: "ESC36", nombre: "Arquitectura y Urbanismo", alias: ["Arquitectura"], duracionCiclos: 10, planCodigo: "150B2", disponible: true, carreraKey: "arquitectura" }
    ]
  }
];

export const CARRERAS_DISPONIBLES = ESTRUCTURA_FACULTADES_DISPONIBLES.flatMap((fac) =>
  fac.escuelas.map((esc) => ({
    key: esc.carreraKey,
    idEscuela: esc.idEscuela,
    idFacultad: fac.idFacultad,
    siglaFacultad: fac.sigla,
    nombre: esc.nombre,
    alias: esc.alias || [],
    facultad: fac.facultad,
    planCodigo: esc.planCodigo,
    duracionCiclos: esc.duracionCiclos
  }))
);

const MAPA_CARRERAS_POR_KEY = CARRERAS_DISPONIBLES.reduce((acc, c) => {
  acc[c.key] = c;
  return acc;
}, {});

const MAPA_CARRERAS_POR_ID = CARRERAS_DISPONIBLES.reduce((acc, c) => {
  acc[c.idEscuela] = c;
  return acc;
}, {});

export function obtenerInfoCarrera(valor = "") {
  const key = resolverCarreraKeyOficial(valor);
  return MAPA_CARRERAS_POR_KEY[key] || MAPA_CARRERAS_POR_KEY.informatica;
}

export function resolverCarreraKeyOficial(valor = "") {
  const raw = String(valor || "").trim();
  if (!raw) return "informatica";

  const rawUpper = raw.toUpperCase();
  if (MAPA_CARRERAS_POR_ID[rawUpper]) return MAPA_CARRERAS_POR_ID[rawUpper].key;

  const rawLower = raw.toLowerCase();
  if (MAPA_CARRERAS_POR_KEY[rawLower]) return rawLower;

  const norm = normalizarTextoBusqueda(raw);
  const exacta = CARRERAS_DISPONIBLES.find(
    (c) =>
      normalizarTextoBusqueda(c.nombre) === norm ||
      (c.alias || []).some((a) => normalizarTextoBusqueda(a) === norm)
  );
  if (exacta) return exacta.key;

  // Búsqueda parcial segura
  const parcial = CARRERAS_DISPONIBLES.find(
    (c) =>
      normalizarTextoBusqueda(c.nombre).includes(norm) ||
      norm.includes(normalizarTextoBusqueda(c.nombre))
  );
  if (parcial) return parcial.key;

  if (norm.includes("contab") || norm.includes("financier")) return "contabilidad";
  if (norm.includes("admin")) return "administracion";
  if (norm.includes("derecho")) return "derecho";
  if (norm.includes("medicina humana")) return "medicina_humana";
  if (norm.includes("veterin")) return "medicina_veterinaria";
  return "informatica";
}

function claveCacheMalla(carreraKey) {
  return `mallaOficialUNP_${CACHE_VERSION}_${carreraKey}`;
}

function agruparObligatoriosPorCiclos(listaObligatorios, duracionCiclos = 10) {
  const maxCiclo = Math.max(
    duracionCiclos || 10,
    ...listaObligatorios.map((c) => Math.min(14, Math.max(1, Number(c.ciclo) || 1)))
  );
  const porCiclo = Array.from({ length: maxCiclo }, (_, idx) => ({
    ciclo: `Ciclo ${ROMANOS_CICLO[idx] || idx + 1}`,
    numeroCiclo: idx + 1,
    cursos: []
  }));

  listaObligatorios.forEach((c) => {
    const num = Math.min(maxCiclo, Math.max(1, Number(c.ciclo) || 1));
    porCiclo[num - 1].cursos.push(c);
  });

  return porCiclo.filter((sem) => sem.cursos.length > 0);
}

/**
 * Lee del caché local la malla oficial previamente sincronizada desde Supabase.
 * Devuelve { plan, electivos, meta } o null si aún no ha sido descargada.
 */
export function obtenerMallaCacheLocal(carreraKey = "informatica") {
  const key = resolverCarreraKeyOficial(carreraKey);
  try {
    const raw = localStorage.getItem(claveCacheMalla(key));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.plan) && parsed.plan.length > 0) {
      return parsed;
    }
  } catch {
    // Ignorar caché corrupto
  }
  return null;
}

/**
 * Consulta en vivo las 5 tablas oficiales en Supabase:
 * escuelas -> facultades -> malla_cursos -> requisitos -> fuentes_y_log
 */
const cacheMemoriaMallas = new Map();
const promesasEnVuelo = new Map();

export async function cargarMallaCompletaDesdeNube(carreraKey = "informatica", forzarRefresco = false) {
  const key = resolverCarreraKeyOficial(carreraKey);
  const info = MAPA_CARRERAS_POR_KEY[key] || MAPA_CARRERAS_POR_KEY.informatica;

  if (!forzarRefresco && cacheMemoriaMallas.has(key)) {
    return cacheMemoriaMallas.get(key);
  }
  if (!forzarRefresco && promesasEnVuelo.has(key)) {
    return promesasEnVuelo.get(key);
  }

  const tarea = (async () => {
    try {
      const [{ data: escuelaRow }, { data: cursosRows, error: errCursos }, { data: fuenteRow }] =
        await Promise.all([
          supabase
            .from("escuelas")
            .select("id_escuela, nombre_escuela, duracion_ciclos, id_facultad, facultades(id_facultad, nombre_facultad, sigla)")
            .eq("id_escuela", info.idEscuela)
            .maybeSingle(),
          supabase
            .from("malla_cursos")
            .select("id_registro, id_escuela, facultad, escuela, plan, ciclo, codigo_curso, nombre_curso, creditos, tipo, req_cursos, req_creditos")
            .eq("id_escuela", info.idEscuela)
            .order("ciclo", { ascending: true })
            .order("codigo_curso", { ascending: true }),
          supabase
            .from("fuentes_y_log")
            .select("plan_detectado, estado, url_o_archivo_fuente, observaciones")
            .eq("escuela", info.nombre)
            .maybeSingle()
        ]);

      if (errCursos || !Array.isArray(cursosRows) || cursosRows.length === 0) {
        const local = obtenerMallaCacheLocal(key);
        if (local) return local;
        return {
          plan: [],
          electivos: [],
          meta: {
            ...info,
            totalObligatorios: 0,
            totalElectivos: 0,
            totalCreditosObligatorios: 0,
            urlFuente: null,
            observacionesFuente: null
          }
        };
      }

      // Cargar requisitos atómicos desde public.requisitos para mayor precisión
      const idsRegistro = cursosRows.map((r) => r.id_registro);
      const mapaReqs = {};
      if (idsRegistro.length > 0) {
        const { data: reqRows } = await supabase
          .from("requisitos")
          .select("id_registro, codigo_requisito")
          .in("id_registro", idsRegistro);

        if (Array.isArray(reqRows)) {
          reqRows.forEach((rq) => {
            if (!mapaReqs[rq.id_registro]) mapaReqs[rq.id_registro] = [];
            if (!mapaReqs[rq.id_registro].includes(rq.codigo_requisito)) {
              mapaReqs[rq.id_registro].push(rq.codigo_requisito);
            }
          });
        }
      }

      const obligatorios = [];
      const electivos = [];

      cursosRows.forEach((row) => {
        const reqsDesdeTabla = mapaReqs[row.id_registro];
        const reqsDesdeTexto = row.req_cursos
          ? String(row.req_cursos)
              .split(";")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        const requisitos = reqsDesdeTabla && reqsDesdeTabla.length > 0 ? reqsDesdeTabla : reqsDesdeTexto;

        const esElectivo = row.tipo === "Electivo" || row.tipo === "E";
        const cursoObj = {
          id: row.codigo_curso,
          idRegistro: row.id_registro,
          nombre: formatearNombreCurso(row.nombre_curso),
          nombreOficial: row.nombre_curso,
          creditos: Number(row.creditos) || 0,
          ciclo: Number(row.ciclo) || 1,
          tipo: esElectivo ? "E" : "O",
          requisitos,
          reqCreditos: row.req_creditos ? Number(row.req_creditos) : null
        };

        if (esElectivo) {
          electivos.push(cursoObj);
        } else {
          obligatorios.push(cursoObj);
        }
      });

      const duracionCiclos = escuelaRow?.duracion_ciclos || info.duracionCiclos || 10;
      const plan = agruparObligatoriosPorCiclos(obligatorios, duracionCiclos);
      const facObj = Array.isArray(escuelaRow?.facultades)
        ? escuelaRow.facultades[0]
        : escuelaRow?.facultades;

      const resultado = {
        plan,
        electivos,
        meta: {
          key,
          idEscuela: info.idEscuela,
          idFacultad: facObj?.id_facultad || info.idFacultad,
          siglaFacultad: facObj?.sigla || info.siglaFacultad,
          facultad: facObj?.nombre_facultad || cursosRows[0]?.facultad || info.facultad,
          nombre: escuelaRow?.nombre_escuela || cursosRows[0]?.escuela || info.nombre,
          planCodigo: cursosRows[0]?.plan || fuenteRow?.plan_detectado || info.planCodigo,
          duracionCiclos,
          totalObligatorios: obligatorios.length,
          totalElectivos: electivos.length,
          totalCreditosObligatorios: obligatorios.reduce((acc, c) => acc + c.creditos, 0),
          urlFuente: fuenteRow?.url_o_archivo_fuente || null,
          observacionesFuente: fuenteRow?.observaciones || null
        }
      };

      cacheMemoriaMallas.set(key, resultado);
      try {
        localStorage.setItem(claveCacheMalla(key), JSON.stringify(resultado));
      } catch {
        // Quota localStorage llena: mantener en memoria
      }
      return resultado;
    } catch (e) {
      console.warn("Fallback caché local malla oficial:", e);
      const local = obtenerMallaCacheLocal(key);
      if (local) return local;
      return {
        plan: [],
        electivos: [],
        meta: {
          ...info,
          totalObligatorios: 0,
          totalElectivos: 0,
          totalCreditosObligatorios: 0,
          urlFuente: null,
          observacionesFuente: null
        }
      };
    } finally {
      promesasEnVuelo.delete(key);
    }
  })();

  promesasEnVuelo.set(key, tarea);
  return tarea;
}

/**
 * Helpers sincrónicos (usan caché en memoria / localStorage para render instantáneo)
 */
export function obtenerPlanPorKey(carreraKey = "informatica") {
  const key = resolverCarreraKeyOficial(carreraKey);
  if (cacheMemoriaMallas.has(key)) return cacheMemoriaMallas.get(key).plan;
  const local = obtenerMallaCacheLocal(key);
  return local?.plan || [];
}

export function obtenerElectivosPorKey(carreraKey = "informatica") {
  const key = resolverCarreraKeyOficial(carreraKey);
  if (cacheMemoriaMallas.has(key)) return cacheMemoriaMallas.get(key).electivos;
  const local = obtenerMallaCacheLocal(key);
  return local?.electivos || [];
}

export function obtenerMetaCarreraPorKey(carreraKey = "informatica") {
  const key = resolverCarreraKeyOficial(carreraKey);
  if (cacheMemoriaMallas.has(key)) return cacheMemoriaMallas.get(key).meta;
  const local = obtenerMallaCacheLocal(key);
  if (local?.meta) return local.meta;
  return obtenerInfoCarrera(key);
}

export async function cargarPlanEstudiosDesdeNube(carreraKey = "informatica") {
  const res = await cargarMallaCompletaDesdeNube(carreraKey);
  return res.plan;
}

function obtenerKeyCarreraEnSesion() {
  const carreraActiva = localStorage.getItem("carreraActiva") || "";
  const escuela = localStorage.getItem("escuelaEstudiante") || "";
  if (carreraActiva && MAPA_CARRERAS_POR_KEY[carreraActiva]) {
    return carreraActiva;
  }
  return resolverCarreraKeyOficial(escuela || carreraActiva);
}

export function obtenerPlanEstudiosActual() {
  return obtenerPlanPorKey(obtenerKeyCarreraEnSesion());
}

export function obtenerElectivosActuales() {
  return obtenerElectivosPorKey(obtenerKeyCarreraEnSesion());
}

export function obtenerNombreCarreraActual() {
  const key = obtenerKeyCarreraEnSesion();
  const carrera = MAPA_CARRERAS_POR_KEY[key];
  if (carrera) return `${carrera.nombre.toUpperCase()} · UNP`;
  return "INGENIERÍA INFORMÁTICA · UNP";
}

export function obtenerFondoCarrera(carreraKey = "") {
  const key = carreraKey ? resolverCarreraKeyOficial(carreraKey) : obtenerKeyCarreraEnSesion();
  return `/fondos-carreras/${key}.webp`;
}
