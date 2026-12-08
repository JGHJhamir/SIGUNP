export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
export const DIAS_CORTOS = {
  Lunes: "Lun",
  Martes: "Mar",
  Miércoles: "Mié",
  Jueves: "Jue",
  Viernes: "Vie"
};

export const informacionGrupos = {
  grupo01: { etiqueta: "G-01", horario: "07:00 - 08:40", diasTexto: "Lun · Mar · Mié₁" },
  grupo02: { etiqueta: "G-02", horario: "07:00 - 08:40", diasTexto: "Mié₂ · Jue · Vie" },
  grupo03: { etiqueta: "G-03", horario: "08:50 - 10:30", diasTexto: "Lun · Mar · Mié₁" },
  grupo04: { etiqueta: "G-04", horario: "08:50 - 10:30", diasTexto: "Mié₂ · Jue · Vie" },
  grupo05: { etiqueta: "G-05", horario: "10:40 - 12:20", diasTexto: "Lun · Mar · Mié₁" },
  grupo06: { etiqueta: "G-06", horario: "10:40 - 12:20", diasTexto: "Mié₂ · Jue · Vie" },
  grupo07: { etiqueta: "G-07", horario: "13:50 - 15:30", diasTexto: "Lun · Mar · Mié₁" },
  grupo08: { etiqueta: "G-08", horario: "13:50 - 15:30", diasTexto: "Mié₂ · Jue · Vie" },
  grupo09: { etiqueta: "G-09", horario: "15:40 - 17:20", diasTexto: "Lun · Mar · Mié₁" },
  grupo10: { etiqueta: "G-10", horario: "15:40 - 17:20", diasTexto: "Mié₂ · Jue · Vie" },
  grupo11: { etiqueta: "G-11", horario: "17:30 - 19:10", diasTexto: "Lun · Mar · Mié₁" },
  grupo12: { etiqueta: "G-12", horario: "17:30 - 19:10", diasTexto: "Mié₂ · Jue · Vie" },
  grupo13: { etiqueta: "G-13", horario: "19:20 - 21:00", diasTexto: "Lun · Mar · Mié₁" },
  grupo14: { etiqueta: "G-14", horario: "19:20 - 21:00", diasTexto: "Mié₂ · Jue · Vie" }
};

export const estructuraHorarioClases = [
  {
    identificadorFila: "bloque01",
    tipoFila: "clase",
    rangoHorario: "07:00 - 08:40",
    horaCorta1: "07:00",
    horaCorta2: "07:50",
    primeraHoraPedagogica: "07:00 - 07:50",
    segundaHoraPedagogica: "07:50 - 08:40",
    diaLunes: "grupo01",
    diaMartes: "grupo01",
    diaMiercolesPrimeraHora: "grupo01",
    diaMiercolesSegundaHora: "grupo02",
    diaJueves: "grupo02",
    diaViernes: "grupo02"
  },
  { identificadorFila: "receso01", tipoFila: "recreo", unicaHora: "08:40 - 08:50" },
  {
    identificadorFila: "bloque02",
    tipoFila: "clase",
    rangoHorario: "08:50 - 10:30",
    horaCorta1: "08:50",
    horaCorta2: "09:40",
    primeraHoraPedagogica: "08:50 - 09:40",
    segundaHoraPedagogica: "09:40 - 10:30",
    diaLunes: "grupo03",
    diaMartes: "grupo03",
    diaMiercolesPrimeraHora: "grupo03",
    diaMiercolesSegundaHora: "grupo04",
    diaJueves: "grupo04",
    diaViernes: "grupo04"
  },
  { identificadorFila: "receso02", tipoFila: "recreo", unicaHora: "10:30 - 10:40" },
  {
    identificadorFila: "bloque03",
    tipoFila: "clase",
    rangoHorario: "10:40 - 12:20",
    horaCorta1: "10:40",
    horaCorta2: "11:30",
    primeraHoraPedagogica: "10:40 - 11:30",
    segundaHoraPedagogica: "11:30 - 12:20",
    diaLunes: "grupo05",
    diaMartes: "grupo05",
    diaMiercolesPrimeraHora: "grupo05",
    diaMiercolesSegundaHora: "grupo06",
    diaJueves: "grupo06",
    diaViernes: "grupo06"
  },
  { identificadorFila: "almuerzo", tipoFila: "almuerzo", unicaHora: "12:20 - 13:50" },
  {
    identificadorFila: "bloque04",
    tipoFila: "clase",
    rangoHorario: "13:50 - 15:30",
    horaCorta1: "13:50",
    horaCorta2: "14:40",
    primeraHoraPedagogica: "13:50 - 14:40",
    segundaHoraPedagogica: "14:40 - 15:30",
    diaLunes: "grupo07",
    diaMartes: "grupo07",
    diaMiercolesPrimeraHora: "grupo07",
    diaMiercolesSegundaHora: "grupo08",
    diaJueves: "grupo08",
    diaViernes: "grupo08"
  },
  { identificadorFila: "receso03", tipoFila: "recreo", unicaHora: "15:30 - 15:40" },
  {
    identificadorFila: "bloque05",
    tipoFila: "clase",
    rangoHorario: "15:40 - 17:20",
    horaCorta1: "15:40",
    horaCorta2: "16:30",
    primeraHoraPedagogica: "15:40 - 16:30",
    segundaHoraPedagogica: "16:30 - 17:20",
    diaLunes: "grupo09",
    diaMartes: "grupo09",
    diaMiercolesPrimeraHora: "grupo09",
    diaMiercolesSegundaHora: "grupo10",
    diaJueves: "grupo10",
    diaViernes: "grupo10"
  },
  { identificadorFila: "receso04", tipoFila: "recreo", unicaHora: "17:20 - 17:30" },
  {
    identificadorFila: "bloque06",
    tipoFila: "clase",
    rangoHorario: "17:30 - 19:10",
    horaCorta1: "17:30",
    horaCorta2: "18:20",
    primeraHoraPedagogica: "17:30 - 18:20",
    segundaHoraPedagogica: "18:20 - 19:10",
    diaLunes: "grupo11",
    diaMartes: "grupo11",
    diaMiercolesPrimeraHora: "grupo11",
    diaMiercolesSegundaHora: "grupo12",
    diaJueves: "grupo12",
    diaViernes: "grupo12"
  },
  { identificadorFila: "receso05", tipoFila: "recreo", unicaHora: "19:10 - 19:20" },
  {
    identificadorFila: "bloque07",
    tipoFila: "clase",
    rangoHorario: "19:20 - 21:00",
    horaCorta1: "19:20",
    horaCorta2: "20:10",
    primeraHoraPedagogica: "19:20 - 20:10",
    segundaHoraPedagogica: "20:10 - 21:00",
    diaLunes: "grupo13",
    diaMartes: "grupo13",
    diaMiercolesPrimeraHora: "grupo13",
    diaMiercolesSegundaHora: "grupo14",
    diaJueves: "grupo14",
    diaViernes: "grupo14"
  }
];

// Paleta editorial limpia estilo calendario nativo (borde lateral sólido + tinte sutil)
export const paletaColoresNuevos = [
  {
    badge: "bg-blue-600/12 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300 font-bold",
    card: "bg-blue-50/85 dark:bg-blue-500/[0.11] border-blue-200/90 dark:border-blue-500/30 border-l-[3px] border-l-blue-600 dark:border-l-blue-400 text-slate-900 dark:text-slate-100 hover:border-blue-400",
    accentText: "text-blue-700 dark:text-blue-400",
    dot: "bg-blue-600",
    glow: "ring-1 ring-blue-500"
  },
  {
    badge: "bg-emerald-600/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300 font-bold",
    card: "bg-emerald-50/85 dark:bg-emerald-500/[0.11] border-emerald-200/90 dark:border-emerald-500/30 border-l-[3px] border-l-emerald-600 dark:border-l-emerald-400 text-slate-900 dark:text-slate-100 hover:border-emerald-400",
    accentText: "text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-600",
    glow: "ring-1 ring-emerald-500"
  },
  {
    badge: "bg-amber-600/12 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 font-bold",
    card: "bg-amber-50/85 dark:bg-amber-500/[0.11] border-amber-200/90 dark:border-amber-500/30 border-l-[3px] border-l-amber-500 dark:border-l-amber-400 text-slate-900 dark:text-slate-100 hover:border-amber-400",
    accentText: "text-amber-700 dark:text-amber-400",
    dot: "bg-amber-500",
    glow: "ring-1 ring-amber-500"
  },
  {
    badge: "bg-violet-600/12 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 font-bold",
    card: "bg-violet-50/85 dark:bg-violet-500/[0.11] border-violet-200/90 dark:border-violet-500/30 border-l-[3px] border-l-violet-600 dark:border-l-violet-400 text-slate-900 dark:text-slate-100 hover:border-violet-400",
    accentText: "text-violet-700 dark:text-violet-400",
    dot: "bg-violet-600",
    glow: "ring-1 ring-violet-500"
  },
  {
    badge: "bg-rose-600/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 font-bold",
    card: "bg-rose-50/85 dark:bg-rose-500/[0.11] border-rose-200/90 dark:border-rose-500/30 border-l-[3px] border-l-rose-600 dark:border-l-rose-400 text-slate-900 dark:text-slate-100 hover:border-rose-400",
    accentText: "text-rose-700 dark:text-rose-400",
    dot: "bg-rose-600",
    glow: "ring-1 ring-rose-500"
  },
  {
    badge: "bg-cyan-600/12 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-300 font-bold",
    card: "bg-cyan-50/85 dark:bg-cyan-500/[0.11] border-cyan-200/90 dark:border-cyan-500/30 border-l-[3px] border-l-cyan-600 dark:border-l-cyan-400 text-slate-900 dark:text-slate-100 hover:border-cyan-400",
    accentText: "text-cyan-700 dark:text-cyan-400",
    dot: "bg-cyan-600",
    glow: "ring-1 ring-cyan-500"
  }
];
