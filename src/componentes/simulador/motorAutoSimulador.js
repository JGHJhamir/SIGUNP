import { supabase } from "../../lib/supabase";

const ROMANOS = {
  1: "I", 2: "II", 3: "III", 4: "IV", 5: "V", 6: "VI",
  7: "VII", 8: "VIII", 9: "IX", 10: "X", 11: "XI", 12: "XII"
};

const PESO_CICLO = { "0": 0, I: 1, II: 2 };

export function ordenarSemestresCronologico(lista) {
  return [...lista].sort((a, b) => {
    const anioA = parseInt(a.año, 10);
    const anioB = parseInt(b.año, 10);
    if (anioA !== anioB) return anioA - anioB;
    return (PESO_CICLO[a.ciclo] ?? 1) - (PESO_CICLO[b.ciclo] ?? 1);
  });
}

/**
 * Consulta en Supabase todos los cursos con el MISMO codigo_curso en otras escuelas
 * de la MISMA facultad para detectar en qué escuela abre en ciclo par o impar.
 */
export async function cargarCrucesFacultad(metaCarrera) {
  if (!metaCarrera?.facultad || !metaCarrera?.idEscuela) return {};
  try {
    const { data, error } = await supabase
      .from("malla_cursos")
      .select("codigo_curso, escuela, ciclo")
      .eq("facultad", metaCarrera.facultad)
      .neq("id_escuela", metaCarrera.idEscuela);

    if (error || !Array.isArray(data)) return {};

    const mapa = {};
    data.forEach((row) => {
      const cod = String(row.codigo_curso || "").trim();
      const cicloNum = Number(row.ciclo) || 0;
      const escuela = String(row.escuela || "").trim();
      if (!cod || !cicloNum || !escuela) return;
      if (!mapa[cod]) mapa[cod] = { impar: [], par: [] };
      const bucket = cicloNum % 2 === 1 ? mapa[cod].impar : mapa[cod].par;
      if (!bucket.some((x) => x.escuela === escuela && x.ciclo === cicloNum)) {
        bucket.push({ escuela, ciclo: cicloNum });
      }
    });

    Object.values(mapa).forEach((entry) => {
      entry.impar.sort((a, b) => a.ciclo - b.ciclo);
      entry.par.sort((a, b) => a.ciclo - b.ciclo);
    });

    return mapa;
  } catch (e) {
    console.warn("Aviso cargando cruces de facultad:", e);
    return {};
  }
}

/**
 * Calcula impacto en cadena (Ruta Crítica) para cada curso del plan:
 * - desbloqueaDirecto: cursos que lo tienen como requisito inmediato
 * - desbloqueaTotal: total de cursos en cascada (directos + indirectos)
 * - profundidadCadena: longitud máxima de cadena hacia el egreso
 * - abreImpar: si desbloquea al menos un curso de ciclo impar
 */
export function calcularImpactoCadena(planEstudiosCompleto) {
  const mapaHijos = {};
  const mapaCurso = {};
  planEstudiosCompleto.forEach((c) => {
    mapaCurso[c.id] = c;
    mapaHijos[c.id] = [];
  });

  planEstudiosCompleto.forEach((c) => {
    (c.requisitos || []).forEach((reqId) => {
      if (mapaHijos[reqId]) mapaHijos[reqId].push(c.id);
    });
  });

  const memoProf = {};
  const calcProf = (id, visitados = new Set()) => {
    if (memoProf[id] !== undefined) return memoProf[id];
    if (visitados.has(id)) return 0;
    const hijos = mapaHijos[id] || [];
    if (hijos.length === 0) {
      memoProf[id] = 0;
      return 0;
    }
    const nextVis = new Set(visitados);
    nextVis.add(id);
    let maxHijo = 0;
    for (const h of hijos) {
      maxHijo = Math.max(maxHijo, 1 + calcProf(h, nextVis));
    }
    memoProf[id] = maxHijo;
    return maxHijo;
  };

  const resultado = {};
  planEstudiosCompleto.forEach((c) => {
    const descendientes = new Set();
    const cola = [...(mapaHijos[c.id] || [])];
    while (cola.length > 0) {
      const actual = cola.shift();
      if (descendientes.has(actual)) continue;
      descendientes.add(actual);
      (mapaHijos[actual] || []).forEach((h) => {
        if (!descendientes.has(h)) cola.push(h);
      });
    }

    const hijosDirectos = mapaHijos[c.id] || [];
    const abreImpar = hijosDirectos.some((hId) => (mapaCurso[hId]?.ciclo || 0) % 2 === 1);

    resultado[c.id] = {
      desbloqueaDirecto: hijosDirectos.length,
      desbloqueaTotal: descendientes.size,
      profundidadCadena: calcProf(c.id),
      abreImpar
    };
  });

  return resultado;
}

function siguientePeriodo(anio, ciclo, incluirVerano) {
  if (ciclo === "0") return { año: anio, ciclo: "I" };
  if (ciclo === "I") return { año: anio, ciclo: "II" };
  // Después de II: si incluirVerano, evaluamos Verano (0) del año siguiente; si no, I del año siguiente
  return { año: anio + 1, ciclo: incluirVerano ? "0" : "I" };
}

/**
 * Motor de Simulación Automática UNP:
 * - Semestre I: cursos de ciclo IMPAR (o cruce de misma facultad que abra en impar)
 * - Semestre II: cursos de ciclo PAR (o cruce de misma facultad que abra en par)
 * - Verano (0): 1 solo curso (el más atrasado / mayor impacto en cadena)
 */
export function generarProyeccionAutomatica({
  planEstudiosCompleto,
  cursosAprobadosReales,
  creditosRealesBase,
  semestresBase = [],
  asignacionBase = {},
  aprobadosBase = [],
  opciones = {},
  crucesFacultad = {}
}) {
  const {
    anioInicio = new Date().getFullYear(),
    cicloInicio = "I",
    limiteCreditos = 26,
    incluirVerano = true,
    usarCrucesFacultad = true,
    reemplazarActual = true
  } = opciones;

  const impacto = calcularImpactoCadena(planEstudiosCompleto);

  let semestresWork = reemplazarActual ? [] : [...semestresBase];
  const asigWork = reemplazarActual ? {} : { ...asignacionBase };
  const aprobWork = new Set(reemplazarActual ? [] : aprobadosBase);

  const aprobadosTotales = new Set([
    ...cursosAprobadosReales,
    ...Object.keys(asigWork).filter((id) => aprobWork.has(id))
  ]);

  let creditosAcum =
    creditosRealesBase +
    planEstudiosCompleto.reduce(
      (acc, c) =>
        acc + (!cursosAprobadosReales.includes(c.id) && aprobadosTotales.has(c.id) ? (c.creditos || 0) : 0),
      0
    );

  const restantes = new Set(
    planEstudiosCompleto
      .filter((c) => !cursosAprobadosReales.includes(c.id) && !asigWork[c.id])
      .map((c) => c.id)
  );

  const notasAuto = {};
  let periodoActual = { año: parseInt(anioInicio, 10) || new Date().getFullYear(), ciclo: cicloInicio };

  if (!reemplazarActual && semestresWork.length > 0) {
    const ordenados = ordenarSemestresCronologico(semestresWork);
    const ultimo = ordenados[ordenados.length - 1];
    periodoActual = siguientePeriodo(parseInt(ultimo.año, 10), ultimo.ciclo, incluirVerano);
  }

  let semestresRegularesAgregados = 0;
  let veranosAgregados = 0;
  let crucesUsados = 0;
  let vaciosConsecutivos = 0;
  const MAX_PASOS = 24;

  const estaHabilitado = (c) => {
    if (!restantes.has(c.id)) return false;
    const reqOk = (c.requisitos || []).every((reqId) => aprobadosTotales.has(reqId));
    const crOk = !c.reqCreditos || creditosAcum >= c.reqCreditos;
    return reqOk && crOk;
  };

  for (let paso = 0; paso < MAX_PASOS && restantes.size > 0; paso++) {
    const { año, ciclo } = periodoActual;
    const semId = `${año}-${ciclo}`;

    // Evitar colisión si ya existe ese semestre
    if (semestresWork.some((s) => s.id === semId)) {
      periodoActual = siguientePeriodo(año, ciclo, incluirVerano);
      continue;
    }

    const habilitadosTodos = planEstudiosCompleto.filter(estaHabilitado);
    if (habilitadosTodos.length === 0) break;

    const cicloMinPendiente = Math.min(...habilitadosTodos.map((c) => c.ciclo));
    const cicloMaxAprobado = Math.max(
      1,
      ...planEstudiosCompleto.filter((c) => aprobadosTotales.has(c.id)).map((c) => c.ciclo)
    );

    // ── CASO 1: CICLO DE VERANO (0) → 1 SOLO CURSO MÁS PRIORITARIO ──
    if (ciclo === "0") {
      // Solo creamos verano si hay un curso claramente prioritario (atrasado o abre cadenas)
      const candidatosVerano = habilitadosTodos
        .map((c) => {
          const imp = impacto[c.id] || { desbloqueaDirecto: 0, desbloqueaTotal: 0, profundidadCadena: 0, abreImpar: false };
          const atraso = Math.max(0, cicloMaxAprobado - c.ciclo);
          const esAtrasado = c.ciclo <= cicloMinPendiente || atraso > 0;
          const esCadena = imp.desbloqueaTotal > 0;
          const puntaje =
            atraso * 120 +
            (imp.abreImpar ? 95 : 0) +
            imp.profundidadCadena * 60 +
            imp.desbloqueaTotal * 25 +
            imp.desbloqueaDirecto * 15 -
            c.ciclo * 10;

          let motivo = `Nivelación Ciclo ${ROMANOS[c.ciclo] || c.ciclo}`;
          if (imp.desbloqueaTotal >= 2) {
            motivo = `Prioridad: abre ${imp.desbloqueaTotal} cursos en cadena`;
          } else if (imp.desbloqueaDirecto === 1) {
            motivo = `Destraba curso del siguiente ciclo`;
          } else if (atraso > 0) {
            motivo = `Curso más atrasado (Ciclo ${ROMANOS[c.ciclo] || c.ciclo})`;
          }

          return { curso: c, puntaje, esAtrasado, esCadena, motivo };
        })
        .filter((x) => x.esCadena || x.esAtrasado)
        .sort((a, b) => b.puntaje - a.puntaje);

      if (candidatosVerano.length > 0 && restantes.size > 1) {
        const ganador = candidatosVerano[0];
        const c = ganador.curso;
        semestresWork = ordenarSemestresCronologico([
          ...semestresWork,
          { id: semId, año: String(año), ciclo: "0", limiteCreditos: Math.max(5, c.creditos || 4) }
        ]);
        asigWork[c.id] = semId;
        aprobWork.add(c.id);
        aprobadosTotales.add(c.id);
        creditosAcum += c.creditos || 0;
        restantes.delete(c.id);
        notasAuto[c.id] = { tipo: "verano", motivo: ganador.motivo };
        veranosAgregados++;
        vaciosConsecutivos = 0;
      }

      periodoActual = siguientePeriodo(año, "0", incluirVerano);
      continue;
    }

    // ── CASO 2: SEMESTRE REGULAR I (IMPAR) O II (PAR) ──
    const buscaImpar = ciclo === "I";
    const candidatosRegulares = [];

    habilitadosTodos.forEach((c) => {
      const esMismaParidad = buscaImpar ? c.ciclo % 2 === 1 : c.ciclo % 2 === 0;
      const imp = impacto[c.id] || { desbloqueaDirecto: 0, desbloqueaTotal: 0, profundidadCadena: 0 };

      if (esMismaParidad) {
        const puntaje =
          (14 - c.ciclo) * 100 +
          imp.profundidadCadena * 55 +
          imp.desbloqueaTotal * 20 +
          (c.creditos || 0) * 2;
        candidatosRegulares.push({ curso: c, puntaje, cruce: null });
      } else if (usarCrucesFacultad) {
        const listaCruces = buscaImpar ? crucesFacultad[c.id]?.impar : crucesFacultad[c.id]?.par;
        if (Array.isArray(listaCruces) && listaCruces.length > 0) {
          const mejorCruce = listaCruces[0];
          // Priorizamos ligeramente cursos de propia escuela a igual ciclo, pero aprovechamos cruces atrasados o críticos
          const puntaje =
            (14 - c.ciclo) * 95 +
            imp.profundidadCadena * 50 +
            imp.desbloqueaTotal * 18;
          candidatosRegulares.push({ curso: c, puntaje, cruce: mejorCruce });
        }
      }
    });

    candidatosRegulares.sort((a, b) => b.puntaje - a.puntaje);

    if (candidatosRegulares.length === 0) {
      vaciosConsecutivos++;
      if (vaciosConsecutivos >= 2) break;
      periodoActual = siguientePeriodo(año, ciclo, incluirVerano);
      continue;
    }

    vaciosConsecutivos = 0;
    const elegidos = [];
    let crSem = 0;
    for (const item of candidatosRegulares) {
      const crCurso = item.curso.creditos || 0;
      if (crSem + crCurso <= limiteCreditos || elegidos.length === 0) {
        elegidos.push(item);
        crSem += crCurso;
      }
    }

    semestresWork = ordenarSemestresCronologico([
      ...semestresWork,
      { id: semId, año: String(año), ciclo, limiteCreditos }
    ]);

    elegidos.forEach(({ curso, cruce }) => {
      asigWork[curso.id] = semId;
      aprobWork.add(curso.id);
      aprobadosTotales.add(curso.id);
      creditosAcum += curso.creditos || 0;
      restantes.delete(curso.id);
      if (cruce) {
        notasAuto[curso.id] = {
          tipo: "cruce",
          escuela: cruce.escuela,
          cicloOtro: cruce.ciclo
        };
        crucesUsados++;
      }
    });

    semestresRegularesAgregados++;
    periodoActual = siguientePeriodo(año, ciclo, incluirVerano);
  }

  return {
    semestres: semestresWork,
    asignacion: asigWork,
    aprobados: Array.from(aprobWork),
    notasAuto,
    restantesCount: restantes.size,
    resumen: {
      regulares: semestresRegularesAgregados,
      veranos: veranosAgregados,
      crucesUsados,
      egreso: semestresWork[semestresWork.length - 1]?.id || null
    }
  };
}
