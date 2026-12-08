export const DIAS_SEMANA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];

export const informacionGrupos = {
  grupo01: { etiqueta: "G-01", horario: "07:00 - 08:40 (Mié₁ 7:00-7:50)", diasTexto: "Lun · Mar · Mié₁" },
  grupo02: { etiqueta: "G-02", horario: "07:00 - 08:40 (Mié₂ 7:50-8:40)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo03: { etiqueta: "G-03", horario: "08:50 - 10:30 (Mié₁ 8:50-9:40)", diasTexto: "Lun · Mar · Mié₁" },
  grupo04: { etiqueta: "G-04", horario: "08:50 - 10:30 (Mié₂ 9:40-10:30)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo05: { etiqueta: "G-05", horario: "10:40 - 12:20 (Mié₁ 10:40-11:30)", diasTexto: "Lun · Mar · Mié₁" },
  grupo06: { etiqueta: "G-06", horario: "10:40 - 12:20 (Mié₂ 11:30-12:20)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo07: { etiqueta: "G-07", horario: "01:50 - 03:30 (Mié₁ 1:50-2:40)", diasTexto: "Lun · Mar · Mié₁" },
  grupo08: { etiqueta: "G-08", horario: "01:50 - 03:30 (Mié₂ 2:40-3:30)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo09: { etiqueta: "G-09", horario: "03:40 - 05:20 (Mié₁ 3:40-4:30)", diasTexto: "Lun · Mar · Mié₁" },
  grupo10: { etiqueta: "G-10", horario: "03:40 - 05:20 (Mié₂ 4:30-5:20)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo11: { etiqueta: "G-11", horario: "05:30 - 07:10 (Mié₁ 5:30-6:20)", diasTexto: "Lun · Mar · Mié₁" },
  grupo12: { etiqueta: "G-12", horario: "05:30 - 07:10 (Mié₂ 6:20-7:10)", diasTexto: "Mié₂ · Jue · Vie" },
  grupo13: { etiqueta: "G-13", horario: "07:20 - 09:00 (Mié₁ 7:20-8:10)", diasTexto: "Lun · Mar · Mié₁" },
  grupo14: { etiqueta: "G-14", horario: "07:20 - 09:00 (Mié₂ 8:10-9:00)", diasTexto: "Mié₂ · Jue · Vie" }
};

export const estructuraHorarioClases = [
  {
    identificadorFila: "bloque01",
    tipoFila: "clase",
    rangoHorario: "07:00 - 08:40",
    primeraHoraPedagogica: "7:00 a.m. - 7:50 a.m.",
    segundaHoraPedagogica: "7:50 a.m. - 8:40 a.m.",
    diaLunes: "grupo01",
    diaMartes: "grupo01",
    diaMiercolesPrimeraHora: "grupo01",
    diaMiercolesSegundaHora: "grupo02",
    diaJueves: "grupo02",
    diaViernes: "grupo02"
  },
  { identificadorFila: "receso01", tipoFila: "recreo", unicaHora: "08:40 a.m. - 08:50 a.m." },
  {
    identificadorFila: "bloque02",
    tipoFila: "clase",
    rangoHorario: "08:50 - 10:30",
    primeraHoraPedagogica: "8:50 a.m. - 9:40 a.m.",
    segundaHoraPedagogica: "9:40 a.m. - 10:30 a.m.",
    diaLunes: "grupo03",
    diaMartes: "grupo03",
    diaMiercolesPrimeraHora: "grupo03",
    diaMiercolesSegundaHora: "grupo04",
    diaJueves: "grupo04",
    diaViernes: "grupo04"
  },
  { identificadorFila: "receso02", tipoFila: "recreo", unicaHora: "10:30 a.m. - 10:40 a.m." },
  {
    identificadorFila: "bloque03",
    tipoFila: "clase",
    rangoHorario: "10:40 - 12:20",
    primeraHoraPedagogica: "10:40 a.m. - 11:30 a.m.",
    segundaHoraPedagogica: "11:30 a.m. - 12:20 p.m.",
    diaLunes: "grupo05",
    diaMartes: "grupo05",
    diaMiercolesPrimeraHora: "grupo05",
    diaMiercolesSegundaHora: "grupo06",
    diaJueves: "grupo06",
    diaViernes: "grupo06"
  },
  { identificadorFila: "almuerzo", tipoFila: "almuerzo", unicaHora: "12:20 p.m. - 01:50 p.m." },
  {
    identificadorFila: "bloque04",
    tipoFila: "clase",
    rangoHorario: "01:50 - 03:30",
    primeraHoraPedagogica: "1:50 p.m. - 2:40 p.m.",
    segundaHoraPedagogica: "2:40 p.m. - 3:30 p.m.",
    diaLunes: "grupo07",
    diaMartes: "grupo07",
    diaMiercolesPrimeraHora: "grupo07",
    diaMiercolesSegundaHora: "grupo08",
    diaJueves: "grupo08",
    diaViernes: "grupo08"
  },
  { identificadorFila: "receso03", tipoFila: "recreo", unicaHora: "03:30 p.m. - 03:40 p.m." },
  {
    identificadorFila: "bloque05",
    tipoFila: "clase",
    rangoHorario: "03:40 - 05:20",
    primeraHoraPedagogica: "3:40 p.m. - 4:30 p.m.",
    segundaHoraPedagogica: "4:30 p.m. - 5:20 p.m.",
    diaLunes: "grupo09",
    diaMartes: "grupo09",
    diaMiercolesPrimeraHora: "grupo09",
    diaMiercolesSegundaHora: "grupo10",
    diaJueves: "grupo10",
    diaViernes: "grupo10"
  },
  { identificadorFila: "receso04", tipoFila: "recreo", unicaHora: "05:20 p.m. - 05:30 p.m." },
  {
    identificadorFila: "bloque06",
    tipoFila: "clase",
    rangoHorario: "05:30 - 07:10",
    primeraHoraPedagogica: "5:30 p.m. - 6:20 p.m.",
    segundaHoraPedagogica: "6:20 p.m. - 7:10 p.m.",
    diaLunes: "grupo11",
    diaMartes: "grupo11",
    diaMiercolesPrimeraHora: "grupo11",
    diaMiercolesSegundaHora: "grupo12",
    diaJueves: "grupo12",
    diaViernes: "grupo12"
  },
  { identificadorFila: "receso05", tipoFila: "recreo", unicaHora: "07:10 p.m. - 07:20 p.m." },
  {
    identificadorFila: "bloque07",
    tipoFila: "clase",
    rangoHorario: "07:20 - 09:00",
    primeraHoraPedagogica: "7:20 p.m. - 8:10 p.m.",
    segundaHoraPedagogica: "8:10 p.m. - 9:00 p.m.",
    diaLunes: "grupo13",
    diaMartes: "grupo13",
    diaMiercolesPrimeraHora: "grupo13",
    diaMiercolesSegundaHora: "grupo14",
    diaJueves: "grupo14",
    diaViernes: "grupo14"
  }
];

export const paletaColoresNuevos = [
  {
    badge: "bg-blue-600 text-white border-blue-700 dark:bg-blue-500/25 dark:text-blue-300 dark:border-blue-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-blue-100/90 via-blue-50 to-sky-100/80 dark:from-blue-950/90 dark:via-blue-900/50 dark:to-slate-950/90 border-blue-300 dark:border-blue-500/50 text-blue-950 dark:text-blue-100 hover:border-blue-500 dark:hover:border-blue-400 shadow-md shadow-blue-500/10",
    solido: "bg-blue-600 text-white",
    glow: "shadow-blue-500/40 border-blue-500 ring-2 ring-blue-500/60 scale-[1.02]"
  },
  {
    badge: "bg-emerald-600 text-white border-emerald-700 dark:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-emerald-100/90 via-emerald-50 to-teal-100/80 dark:from-emerald-950/90 dark:via-teal-900/50 dark:to-slate-950/90 border-emerald-300 dark:border-emerald-500/50 text-emerald-950 dark:text-emerald-100 hover:border-emerald-500 dark:hover:border-emerald-400 shadow-md shadow-emerald-500/10",
    solido: "bg-emerald-600 text-white",
    glow: "shadow-emerald-500/40 border-emerald-500 ring-2 ring-emerald-500/60 scale-[1.02]"
  },
  {
    badge: "bg-purple-600 text-white border-purple-700 dark:bg-purple-500/25 dark:text-purple-300 dark:border-purple-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-purple-100/90 via-purple-50 to-violet-100/80 dark:from-purple-950/90 dark:via-violet-900/50 dark:to-slate-950/90 border-purple-300 dark:border-purple-500/50 text-purple-950 dark:text-purple-100 hover:border-purple-500 dark:hover:border-purple-400 shadow-md shadow-purple-500/10",
    solido: "bg-purple-600 text-white",
    glow: "shadow-purple-500/40 border-purple-500 ring-2 ring-purple-500/60 scale-[1.02]"
  },
  {
    badge: "bg-amber-600 text-white border-amber-700 dark:bg-amber-500/25 dark:text-amber-300 dark:border-amber-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-amber-100/90 via-amber-50 to-orange-100/80 dark:from-amber-950/90 dark:via-orange-900/50 dark:to-slate-950/90 border-amber-300 dark:border-amber-500/50 text-amber-950 dark:text-amber-100 hover:border-amber-500 dark:hover:border-amber-400 shadow-md shadow-amber-500/10",
    solido: "bg-amber-600 text-white",
    glow: "shadow-amber-500/40 border-amber-500 ring-2 ring-amber-500/60 scale-[1.02]"
  },
  {
    badge: "bg-rose-600 text-white border-rose-700 dark:bg-rose-500/25 dark:text-rose-300 dark:border-rose-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-rose-100/90 via-rose-50 to-pink-100/80 dark:from-rose-950/90 dark:via-red-900/50 dark:to-slate-950/90 border-rose-300 dark:border-rose-500/50 text-rose-950 dark:text-rose-100 hover:border-rose-500 dark:hover:border-rose-400 shadow-md shadow-rose-500/10",
    solido: "bg-rose-600 text-white",
    glow: "shadow-rose-500/40 border-rose-500 ring-2 ring-rose-500/60 scale-[1.02]"
  },
  {
    badge: "bg-cyan-600 text-white border-cyan-700 dark:bg-sky-500/25 dark:text-sky-300 dark:border-sky-500/40 border shadow-xs font-extrabold",
    card: "bg-gradient-to-br from-cyan-100/90 via-sky-50 to-teal-100/80 dark:from-sky-950/90 dark:via-cyan-900/50 dark:to-slate-950/90 border-cyan-300 dark:border-sky-500/50 text-cyan-950 dark:text-sky-100 hover:border-cyan-500 dark:hover:border-sky-400 shadow-md shadow-cyan-500/10",
    solido: "bg-cyan-600 text-white",
    glow: "shadow-cyan-500/40 border-cyan-500 ring-2 ring-cyan-500/60 scale-[1.02]"
  }
];
