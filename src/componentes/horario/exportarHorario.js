// Utilidades nativas (sin dependencias externas) para exportar el Horario SIGUNP
// 1) Calendario estándar .ics (Apple Calendar, Google Calendar, Outlook)
// 2) Imagen HD PNG renderizada en Canvas 2D (lista para WhatsApp o fondo de pantalla)

const COLORES_CANVAS_DARK = [
  { bg: "rgba(37, 99, 235, 0.24)", border: "#3b82f6", accent: "#60a5fa", badge: "rgba(59, 130, 246, 0.30)" },
  { bg: "rgba(16, 185, 129, 0.22)", border: "#10b981", accent: "#34d399", badge: "rgba(16, 185, 129, 0.28)" },
  { bg: "rgba(245, 158, 11, 0.22)", border: "#f59e0b", accent: "#fbbf24", badge: "rgba(245, 158, 11, 0.28)" },
  { bg: "rgba(139, 92, 246, 0.24)", border: "#8b5cf6", accent: "#a78bfa", badge: "rgba(139, 92, 246, 0.30)" },
  { bg: "rgba(244, 63, 94, 0.22)", border: "#f43f5e", accent: "#fb7185", badge: "rgba(244, 63, 94, 0.28)" },
  { bg: "rgba(6, 182, 212, 0.22)", border: "#06b6d4", accent: "#22d3ee", badge: "rgba(6, 182, 212, 0.28)" }
];

const COLORES_CANVAS_LIGHT = [
  { bg: "#eff6ff", border: "#2563eb", accent: "#1d4ed8", badge: "#dbeafe" },
  { bg: "#ecfdf5", border: "#059669", accent: "#047857", badge: "#d1fae5" },
  { bg: "#fffbeb", border: "#d97706", accent: "#b45309", badge: "#fef3c7" },
  { bg: "#f5f3ff", border: "#7c3aed", accent: "#6d28d9", badge: "#ede9fe" },
  { bg: "#fff1f2", border: "#e11d48", accent: "#be123c", badge: "#ffe4e6" },
  { bg: "#ecfeff", border: "#0891b2", accent: "#0e7490", badge: "#cffafe" }
];

function descargarBlob(blob, nombreArchivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escaparICS(texto = "") {
  return String(texto)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatearFechaHoraICS(fecha, horaStr) {
  const limpio = String(horaStr || "").trim().toUpperCase();
  const esPM = limpio.includes("PM");
  const esAM = limpio.includes("AM");
  const soloHora = limpio.replace(/\s*(AM|PM)/g, "").trim();
  let [hh, mm] = soloHora.split(":").map((n) => parseInt(n, 10) || 0);
  if (esPM && hh < 12) hh += 12;
  if (esAM && hh === 12) hh = 0;
  return `${fecha.getFullYear()}${pad2(fecha.getMonth() + 1)}${pad2(fecha.getDate())}T${pad2(hh)}${pad2(mm)}00`;
}

function obtenerProximaFechaDiaSemana(diaJS) {
  // diaJS: 1 = Lunes ... 5 = Viernes
  const hoy = new Date();
  const actual = hoy.getDay();
  let diff = diaJS - actual;
  if (diff < 0) diff += 7;
  const destino = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + diff);
  return destino;
}

/**
 * Genera y descarga un archivo .ics (RFC 5545) con recurrencia semanal de 16 semanas
 * y recordatorio 15 minutos antes de cada clase.
 */
export function exportarHorarioICS({
  semestre,
  nombreCarrera,
  mapaGrupoActual,
  estructuraHorarioClases
}) {
  const ahora = new Date();
  const dtstamp = `${ahora.getUTCFullYear()}${pad2(ahora.getUTCMonth() + 1)}${pad2(ahora.getUTCDate())}T${pad2(ahora.getUTCHours())}${pad2(ahora.getUTCMinutes())}${pad2(ahora.getUTCSeconds())}Z`;

  const eventos = [];

  const agregarEvento = (curso, diaJS, byDay, rangoStr, sufijoId) => {
    if (!curso || !rangoStr || !rangoStr.includes("-")) return;
    const [inicio, fin] = rangoStr.split("-").map((s) => s.trim());
    const fechaBase = obtenerProximaFechaDiaSemana(diaJS);
    const dtStart = formatearFechaHoraICS(fechaBase, inicio);
    const dtEnd = formatearFechaHoraICS(fechaBase, fin);
    const uid = `sigunp-${semestre}-${curso.cursoId}-${byDay}-${sufijoId}@sigunp.vercel.app`;
    const resumen = `${curso.nombre} (${curso.cursoId})`;
    const ubicacion = `${curso.aula || "Aula por definir"} · ${curso.infoGrupo?.etiqueta || ""}`.trim();
    const descripcion = [
      `Carrera: ${nombreCarrera}`,
      `Semestre: ${semestre}`,
      `Grupo: ${curso.infoGrupo?.etiqueta || "-"}`,
      curso.docente ? `Docente: ${curso.docente}` : null,
      `Créditos: ${curso.creditos || 0} CR`,
      `Generado con SIGUNP (sigunp.vercel.app)`
    ]
      .filter(Boolean)
      .join("\n");

    eventos.push(
      [
        "BEGIN:VEVENT",
        `UID:${uid}`,
        `DTSTAMP:${dtstamp}`,
        `DTSTART;TZID=America/Lima:${dtStart}`,
        `DTEND;TZID=America/Lima:${dtEnd}`,
        `RRULE:FREQ=WEEKLY;COUNT=16;BYDAY=${byDay}`,
        `SUMMARY:${escaparICS(resumen)}`,
        `LOCATION:${escaparICS(ubicacion)}`,
        `DESCRIPTION:${escaparICS(descripcion)}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT15M",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escaparICS(`Clase en 15 min: ${curso.nombre} (${curso.aula || "UNP"})`)}`,
        "END:VALARM",
        "END:VEVENT"
      ].join("\r\n")
    );
  };

  estructuraHorarioClases.forEach((fila) => {
    if (fila.tipoFila !== "clase") return;
    if (mapaGrupoActual[fila.diaLunes]) {
      agregarEvento(mapaGrupoActual[fila.diaLunes], 1, "MO", fila.rangoHorario, fila.identificadorFila);
    }
    if (mapaGrupoActual[fila.diaMartes]) {
      agregarEvento(mapaGrupoActual[fila.diaMartes], 2, "TU", fila.rangoHorario, fila.identificadorFila);
    }
    if (mapaGrupoActual[fila.diaMiercolesPrimeraHora]) {
      agregarEvento(mapaGrupoActual[fila.diaMiercolesPrimeraHora], 3, "WE", fila.primeraHoraPedagogica, `${fila.identificadorFila}a`);
    }
    if (mapaGrupoActual[fila.diaMiercolesSegundaHora]) {
      agregarEvento(mapaGrupoActual[fila.diaMiercolesSegundaHora], 3, "WE", fila.segundaHoraPedagogica, `${fila.identificadorFila}b`);
    }
    if (mapaGrupoActual[fila.diaJueves]) {
      agregarEvento(mapaGrupoActual[fila.diaJueves], 4, "TH", fila.rangoHorario, fila.identificadorFila);
    }
    if (mapaGrupoActual[fila.diaViernes]) {
      agregarEvento(mapaGrupoActual[fila.diaViernes], 5, "FR", fila.rangoHorario, fila.identificadorFila);
    }
  });

  if (eventos.length === 0) return false;

  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SIGUNP//Horario Academico UNP//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escaparICS(`Horario UNP ${semestre}`)}`,
    "X-WR-TIMEZONE:America/Lima",
    ...eventos,
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const nombreLimpio = String(semestre || "UNP").replace(/[^a-zA-Z0-9_-]/g, "_");
  descargarBlob(blob, `Horario_SIGUNP_${nombreLimpio}.ics`);
  return true;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function dividirLineas(ctx, texto, maxWidth, maxLineas = 2) {
  const palabras = String(texto || "").split(/\s+/);
  const lineas = [];
  let actual = "";
  for (const pal of palabras) {
    const prueba = actual ? `${actual} ${pal}` : pal;
    if (ctx.measureText(prueba).width <= maxWidth) {
      actual = prueba;
    } else {
      if (actual) lineas.push(actual);
      actual = pal;
      if (lineas.length === maxLineas - 1) break;
    }
  }
  if (actual && lineas.length < maxLineas) lineas.push(actual);
  if (lineas.length === maxLineas && palabras.join(" ").length > lineas.join(" ").length) {
    let ultima = lineas[maxLineas - 1];
    while (ctx.measureText(`${ultima}…`).width > maxWidth && ultima.length > 3) {
      ultima = ultima.slice(0, -1);
    }
    lineas[maxLineas - 1] = `${ultima}…`;
  }
  return lineas;
}

/**
 * Renderiza el horario semanal en alta definición (1600px ancho) en Canvas 2D y lo descarga como PNG.
 */
export function exportarHorarioPNG({
  semestre,
  nombreCarrera,
  nombreEstudiante,
  isDark,
  estructuraHorarioFiltrada,
  mapaGrupoActual,
  cursosEnHorario,
  totalCreditosHorario
}) {
  const W = 1600;
  const padX = 48;
  const headerH = 140;
  const daysHeaderH = 52;
  const rowClaseH = 114;
  const rowPausaH = 38;
  const footerH = 54;

  const filas = estructuraHorarioFiltrada || [];
  let tablaH = daysHeaderH;
  filas.forEach((f) => {
    tablaH += f.tipoFila === "clase" ? rowClaseH : rowPausaH;
  });

  const H = headerH + tablaH + footerH + 36;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Fondo base con degradado elegante
  const grad = ctx.createLinearGradient(0, 0, W, H);
  if (isDark) {
    grad.addColorStop(0, "#050a18");
    grad.addColorStop(0.5, "#0b1630");
    grad.addColorStop(1, "#060b16");
  } else {
    grad.addColorStop(0, "#e2ecfc");
    grad.addColorStop(0.5, "#f3f7fe");
    grad.addColorStop(1, "#dbeafe");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Halo decorativo superior
  const halo = ctx.createRadialGradient(W * 0.2, 60, 20, W * 0.2, 60, 480);
  halo.addColorStop(0, isDark ? "rgba(37, 99, 235, 0.28)" : "rgba(59, 130, 246, 0.16)");
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, 420);

  // Cabecera
  ctx.fillStyle = isDark ? "#60a5fa" : "#1d4ed8";
  ctx.font = "700 15px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("SIGUNP · UNIVERSIDAD NACIONAL DE PIURA", padX, 46);

  ctx.fillStyle = isDark ? "#ffffff" : "#0f172a";
  ctx.font = "800 34px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(`Horario Semestral ${semestre}`, padX, 86);

  ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
  ctx.font = "600 17px 'Segoe UI', system-ui, sans-serif";
  const subtitulo = [nombreCarrera, nombreEstudiante].filter(Boolean).join("  ·  ");
  ctx.fillText(subtitulo, padX, 114);

  // Pastilla de resumen a la derecha
  const pillText = `${cursosEnHorario.length} cursos  ·  ${totalCreditosHorario} CR`;
  ctx.font = "700 17px 'Consolas', 'Courier New', monospace";
  const pillW = ctx.measureText(pillText).width + 44;
  drawRoundedRect(ctx, W - padX - pillW, 56, pillW, 44, 14);
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.85)";
  ctx.fill();
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.16)" : "rgba(37,99,235,0.22)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = isDark ? "#e2e8f0" : "#1e293b";
  ctx.fillText(pillText, W - padX - pillW + 22, 84);

  // Contenedor de la tabla
  const tableX = padX;
  const tableY = headerH;
  const tableW = W - padX * 2;
  const timeColW = 192;
  const dayColW = (tableW - timeColW) / 5;

  drawRoundedRect(ctx, tableX, tableY, tableW, tablaH, 20);
  ctx.fillStyle = isDark ? "rgba(13, 20, 36, 0.86)" : "rgba(255, 255, 255, 0.90)";
  ctx.fill();
  ctx.strokeStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(148,163,184,0.32)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Encabezado de días
  const dias = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES"];
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.04)" : "rgba(241,245,249,0.9)";
  ctx.fillRect(tableX + 1, tableY + 1, tableW - 2, daysHeaderH - 1);

  ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
  ctx.font = "700 13px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("HORA", tableX + 24, tableY + 31);

  dias.forEach((dia, idx) => {
    const cx = tableX + timeColW + idx * dayColW;
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(203,213,225,0.6)";
    ctx.beginPath();
    ctx.moveTo(cx, tableY);
    ctx.lineTo(cx, tableY + tablaH);
    ctx.stroke();

    ctx.fillStyle = isDark ? "#e2e8f0" : "#1e293b";
    ctx.font = "800 14px 'Segoe UI', system-ui, sans-serif";
    const tw = ctx.measureText(dia).width;
    ctx.fillText(dia, cx + (dayColW - tw) / 2, tableY + 32);
  });

  // Mapa de color consistente por cursoId
  const palette = isDark ? COLORES_CANVAS_DARK : COLORES_CANVAS_LIGHT;
  const colorIdxMap = {};
  cursosEnHorario.forEach((c, idx) => {
    colorIdxMap[c.cursoId] = idx % palette.length;
  });

  const dibujarTarjetaCurso = (curso, x, y, w, h, compacto = false) => {
    const col = palette[colorIdxMap[curso.cursoId] ?? 0];
    drawRoundedRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = col.bg;
    ctx.fill();
    ctx.strokeStyle = col.border;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Borde lateral izquierdo sólido
    drawRoundedRect(ctx, x, y, 5, h, 3);
    ctx.fillStyle = col.border;
    ctx.fill();

    // Código + Grupo
    const padInner = 13;
    ctx.font = `700 ${compacto ? 11 : 12}px 'Consolas', monospace`;
    ctx.fillStyle = col.accent;
    ctx.fillText(curso.cursoId, x + padInner, y + (compacto ? 16 : 22));

    const grupoTxt = curso.infoGrupo?.etiqueta || "";
    const gw = ctx.measureText(grupoTxt).width;
    ctx.fillStyle = isDark ? "#94a3b8" : "#64748b";
    ctx.fillText(grupoTxt, x + w - padInner - gw, y + (compacto ? 16 : 22));

    // Nombre del curso
    ctx.fillStyle = isDark ? "#f8fafc" : "#0f172a";
    ctx.font = `700 ${compacto ? 12 : 14}px 'Segoe UI', system-ui, sans-serif`;
    const lineas = dividirLineas(ctx, curso.nombre, w - padInner * 2, compacto ? 1 : 2);
    lineas.forEach((ln, i) => {
      ctx.fillText(ln, x + padInner, y + (compacto ? 34 : 44 + i * 19));
    });

    // Aula
    if (!compacto) {
      ctx.fillStyle = isDark ? "#94a3b8" : "#475569";
      ctx.font = "600 12px 'Segoe UI', system-ui, sans-serif";
      const aulaLine = dividirLineas(ctx, curso.aula || "Aula por definir", w - padInner * 2, 1)[0] || "";
      ctx.fillText(aulaLine, x + padInner, y + h - 13);
    }
  };

  // Filas del horario
  let curY = tableY + daysHeaderH;
  filas.forEach((fila) => {
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(203,213,225,0.6)";
    ctx.beginPath();
    ctx.moveTo(tableX, curY);
    ctx.lineTo(tableX + tableW, curY);
    ctx.stroke();

    if (fila.tipoFila !== "clase") {
      ctx.fillStyle = isDark ? "rgba(255,255,255,0.03)" : "rgba(241,245,249,0.75)";
      ctx.fillRect(tableX + 1, curY + 1, tableW - 2, rowPausaH - 1);

      ctx.fillStyle = isDark ? "#64748b" : "#64748b";
      ctx.font = "700 12px 'Consolas', monospace";
      ctx.fillText(fila.unicaHora, tableX + 18, curY + 23);

      const labelPausa = fila.tipoFila === "almuerzo" ? "RECESO DE ALMUERZO" : "RECESO INTERMEDIO";
      ctx.font = "700 11px 'Segoe UI', system-ui, sans-serif";
      const lw = ctx.measureText(labelPausa).width;
      ctx.fillText(labelPausa, tableX + timeColW + (tableW - timeColW - lw) / 2, curY + 23);

      curY += rowPausaH;
      return;
    }

    // Columna hora
    ctx.fillStyle = isDark ? "#cbd5e1" : "#334155";
    ctx.font = "700 13px 'Consolas', monospace";
    ctx.fillText(fila.rangoHorario, tableX + 18, curY + 46);
    ctx.fillStyle = isDark ? "#64748b" : "#94a3b8";
    ctx.font = "600 11px 'Consolas', monospace";
    ctx.fillText(`1ª: ${fila.horaCorta1}  ·  2ª: ${fila.horaCorta2}`, tableX + 14, curY + 68);

    const padCell = 8;
    const cellSlots = [
      { idx: 0, curso: mapaGrupoActual[fila.diaLunes] },
      { idx: 1, curso: mapaGrupoActual[fila.diaMartes] },
      { idx: 3, curso: mapaGrupoActual[fila.diaJueves] },
      { idx: 4, curso: mapaGrupoActual[fila.diaViernes] }
    ];

    cellSlots.forEach(({ idx, curso }) => {
      if (!curso) return;
      const cx = tableX + timeColW + idx * dayColW + padCell;
      dibujarTarjetaCurso(curso, cx, curY + padCell, dayColW - padCell * 2, rowClaseH - padCell * 2, false);
    });

    // Miércoles dividido en 1ª y 2ª hora pedagógica
    const mieX = tableX + timeColW + 2 * dayColW + padCell;
    const mieW = dayColW - padCell * 2;
    const halfH = (rowClaseH - padCell * 2 - 6) / 2;
    const mie1 = mapaGrupoActual[fila.diaMiercolesPrimeraHora];
    const mie2 = mapaGrupoActual[fila.diaMiercolesSegundaHora];
    if (mie1 && mie2 && mie1.cursoId === mie2.cursoId) {
      dibujarTarjetaCurso(mie1, mieX, curY + padCell, mieW, rowClaseH - padCell * 2, false);
    } else {
      if (mie1) dibujarTarjetaCurso(mie1, mieX, curY + padCell, mieW, halfH, true);
      if (mie2) dibujarTarjetaCurso(mie2, mieX, curY + padCell + halfH + 6, mieW, halfH, true);
    }

    curY += rowClaseH;
  });

  // Pie de página
  ctx.fillStyle = isDark ? "#64748b" : "#64748b";
  ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("Generado con SIGUNP · Portal Estudiantil UNP · sigunp.vercel.app", padX, H - 24);

  const fechaTxt = new Date().toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric" });
  const fw = ctx.measureText(fechaTxt).width;
  ctx.fillText(fechaTxt, W - padX - fw, H - 24);

  const nombreLimpio = String(semestre || "UNP").replace(/[^a-zA-Z0-9_-]/g, "_");
  canvas.toBlob((blob) => {
    if (blob) descargarBlob(blob, `Horario_SIGUNP_${nombreLimpio}.png`);
  }, "image/png");
  return true;
}
