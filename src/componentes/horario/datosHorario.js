export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
export const DIAS_CORTOS = {
  Lunes: "Lun",
  Martes: "Mar",
  Miércoles: "Mié",
  Jueves: "Jue",
  Viernes: "Vie"
};

export const informacionGrupos = {
  grupo01: { etiqueta: "G-01", horario: "7:00 AM - 8:40 AM", diasTexto: "Lun · Mar · Mié₁" },
  grupo02: { etiqueta: "G-02", horario: "7:00 AM - 8:40 AM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo03: { etiqueta: "G-03", horario: "8:50 AM - 10:30 AM", diasTexto: "Lun · Mar · Mié₁" },
  grupo04: { etiqueta: "G-04", horario: "8:50 AM - 10:30 AM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo05: { etiqueta: "G-05", horario: "10:40 AM - 12:20 PM", diasTexto: "Lun · Mar · Mié₁" },
  grupo06: { etiqueta: "G-06", horario: "10:40 AM - 12:20 PM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo07: { etiqueta: "G-07", horario: "1:50 PM - 3:30 PM", diasTexto: "Lun · Mar · Mié₁" },
  grupo08: { etiqueta: "G-08", horario: "1:50 PM - 3:30 PM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo09: { etiqueta: "G-09", horario: "3:40 PM - 5:20 PM", diasTexto: "Lun · Mar · Mié₁" },
  grupo10: { etiqueta: "G-10", horario: "3:40 PM - 5:20 PM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo11: { etiqueta: "G-11", horario: "5:30 PM - 7:10 PM", diasTexto: "Lun · Mar · Mié₁" },
  grupo12: { etiqueta: "G-12", horario: "5:30 PM - 7:10 PM", diasTexto: "Mié₂ · Jue · Vie" },
  grupo13: { etiqueta: "G-13", horario: "7:20 PM - 9:00 PM", diasTexto: "Lun · Mar · Mié₁" },
  grupo14: { etiqueta: "G-14", horario: "7:20 PM - 9:00 PM", diasTexto: "Mié₂ · Jue · Vie" }
};

export const estructuraHorarioClases = [
  {
    identificadorFila: "bloque01",
    tipoFila: "clase",
    rangoHorario: "7:00 AM - 8:40 AM",
    horaCorta1: "7:00 AM",
    horaCorta2: "7:50 AM",
    primeraHoraPedagogica: "7:00 AM - 7:50 AM",
    segundaHoraPedagogica: "7:50 AM - 8:40 AM",
    diaLunes: "grupo01",
    diaMartes: "grupo01",
    diaMiercolesPrimeraHora: "grupo01",
    diaMiercolesSegundaHora: "grupo02",
    diaJueves: "grupo02",
    diaViernes: "grupo02"
  },
  { identificadorFila: "receso01", tipoFila: "recreo", unicaHora: "8:40 AM - 8:50 AM" },
  {
    identificadorFila: "bloque02",
    tipoFila: "clase",
    rangoHorario: "8:50 AM - 10:30 AM",
    horaCorta1: "8:50 AM",
    horaCorta2: "9:40 AM",
    primeraHoraPedagogica: "8:50 AM - 9:40 AM",
    segundaHoraPedagogica: "9:40 AM - 10:30 AM",
    diaLunes: "grupo03",
    diaMartes: "grupo03",
    diaMiercolesPrimeraHora: "grupo03",
    diaMiercolesSegundaHora: "grupo04",
    diaJueves: "grupo04",
    diaViernes: "grupo04"
  },
  { identificadorFila: "receso02", tipoFila: "recreo", unicaHora: "10:30 AM - 10:40 AM" },
  {
    identificadorFila: "bloque03",
    tipoFila: "clase",
    rangoHorario: "10:40 AM - 12:20 PM",
    horaCorta1: "10:40 AM",
    horaCorta2: "11:30 AM",
    primeraHoraPedagogica: "10:40 AM - 11:30 AM",
    segundaHoraPedagogica: "11:30 AM - 12:20 PM",
    diaLunes: "grupo05",
    diaMartes: "grupo05",
    diaMiercolesPrimeraHora: "grupo05",
    diaMiercolesSegundaHora: "grupo06",
    diaJueves: "grupo06",
    diaViernes: "grupo06"
  },
  { identificadorFila: "almuerzo", tipoFila: "almuerzo", unicaHora: "12:20 PM - 1:50 PM" },
  {
    identificadorFila: "bloque04",
    tipoFila: "clase",
    rangoHorario: "1:50 PM - 3:30 PM",
    horaCorta1: "1:50 PM",
    horaCorta2: "2:40 PM",
    primeraHoraPedagogica: "1:50 PM - 2:40 PM",
    segundaHoraPedagogica: "2:40 PM - 3:30 PM",
    diaLunes: "grupo07",
    diaMartes: "grupo07",
    diaMiercolesPrimeraHora: "grupo07",
    diaMiercolesSegundaHora: "grupo08",
    diaJueves: "grupo08",
    diaViernes: "grupo08"
  },
  { identificadorFila: "receso03", tipoFila: "recreo", unicaHora: "3:30 PM - 3:40 PM" },
  {
    identificadorFila: "bloque05",
    tipoFila: "clase",
    rangoHorario: "3:40 PM - 5:20 PM",
    horaCorta1: "3:40 PM",
    horaCorta2: "4:30 PM",
    primeraHoraPedagogica: "3:40 PM - 4:30 PM",
    segundaHoraPedagogica: "4:30 PM - 5:20 PM",
    diaLunes: "grupo09",
    diaMartes: "grupo09",
    diaMiercolesPrimeraHora: "grupo09",
    diaMiercolesSegundaHora: "grupo10",
    diaJueves: "grupo10",
    diaViernes: "grupo10"
  },
  { identificadorFila: "receso04", tipoFila: "recreo", unicaHora: "5:20 PM - 5:30 PM" },
  {
    identificadorFila: "bloque06",
    tipoFila: "clase",
    rangoHorario: "5:30 PM - 7:10 PM",
    horaCorta1: "5:30 PM",
    horaCorta2: "6:20 PM",
    primeraHoraPedagogica: "5:30 PM - 6:20 PM",
    segundaHoraPedagogica: "6:20 PM - 7:10 PM",
    diaLunes: "grupo11",
    diaMartes: "grupo11",
    diaMiercolesPrimeraHora: "grupo11",
    diaMiercolesSegundaHora: "grupo12",
    diaJueves: "grupo12",
    diaViernes: "grupo12"
  },
  { identificadorFila: "receso05", tipoFila: "recreo", unicaHora: "7:10 PM - 7:20 PM" },
  {
    identificadorFila: "bloque07",
    tipoFila: "clase",
    rangoHorario: "7:20 PM - 9:00 PM",
    horaCorta1: "7:20 PM",
    horaCorta2: "8:10 PM",
    primeraHoraPedagogica: "7:20 PM - 8:10 PM",
    segundaHoraPedagogica: "8:10 PM - 9:00 PM",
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
