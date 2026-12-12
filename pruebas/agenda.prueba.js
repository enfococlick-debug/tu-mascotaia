// Pruebas de las reglas de funciones/agenda.js

prueba("crearCita valida título y fecha y calcula el aviso antes", () => {
  const r = reglasDe("agenda");
  const base = new Date(2026, 11, 15, 10, 0, 0).getTime();
  const c = r.crearCita({ titulo: "Reunión de diseño", fechaHora: base, avisoMin: 15 }, base - 1000);
  verdadero(c !== null, "debe crear la cita");
  igual(c.titulo, "Reunión de diseño");
  igual(r.momentoAvisoMs(c), base - 15 * 60 * 1000);
  igual(r.crearCita({ titulo: "   ", fechaHora: base }), null);
});

prueba("citasParaAvisar detecta sólo las citas pendientes cuyo aviso ya llegó", () => {
  const r = reglasDe("agenda");
  const ahora = new Date(2026, 11, 15, 9, 50, 0).getTime();
  const c1 = r.crearCita({ titulo: "Pronto", fechaHora: ahora + 10 * 60 * 1000, avisoMin: 15 }, ahora);
  const c2 = r.crearCita({ titulo: "Más tarde", fechaHora: ahora + 60 * 60 * 1000, avisoMin: 10 }, ahora);
  const c3 = { ...r.crearCita({ titulo: "Ya hecha", fechaHora: ahora + 5 * 60 * 1000, avisoMin: 10 }, ahora), hecha: true };
  const avisar = r.citasParaAvisar([c1, c2, c3], ahora);
  igual(avisar.length, 1);
  igual(avisar[0].titulo, "Pronto");
});

prueba("posponerCita mueve la alarma a los minutos pedidos y la reactiva", () => {
  const r = reglasDe("agenda");
  const ahora = new Date(2026, 11, 15, 10, 0, 0).getTime();
  const original = { ...r.crearCita({ titulo: "Llamada", fechaHora: ahora, avisoMin: 5 }, ahora), avisada: true };
  const nueva = r.posponerCita(original, 5, ahora);
  igual(nueva.avisada, false);
  igual(nueva.avisoMin, 0);
  igual(nueva.horaMs, ahora + 5 * 60 * 1000);
});

prueba("parsearICS lee eventos con hora local, UTC y todo el día", () => {
  const r = reglasDe("agenda");
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "SUMMARY:Reunión\\, con equipo",
    "DTSTART:20270120T143000",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "SUMMARY:Cita UTC",
    "DTSTART:20270121T150000Z",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "SUMMARY:Día completo",
    "DTSTART;VALUE=DATE:20270122",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const lista = r.parsearICS(ics, new Date(2026, 0, 1).getTime(), 10);
  igual(lista.length, 3);
  igual(lista[0].titulo, "Reunión, con equipo");
  igual(lista[1].horaMs, Date.UTC(2027, 0, 21, 15, 0, 0));
  igual(new Date(lista[2].horaMs).getHours(), 9);
});

prueba("combinarCitas evita duplicados al importar el mismo calendario", () => {
  const r = reglasDe("agenda");
  const t = new Date(2027, 2, 10, 11, 0, 0).getTime();
  const c1 = r.crearCita({ titulo: "Dentista", fechaHora: t, avisoMin: 10 }, t);
  const c2 = r.crearCita({ titulo: "dentista", fechaHora: t, avisoMin: 5 }, t);
  const c3 = r.crearCita({ titulo: "Entrega", fechaHora: t + 3600000, avisoMin: 10 }, t);
  const res = r.combinarCitas([c1], [c2, c3]);
  igual(res.agregadas, 1);
  igual(res.citas.length, 2);
});

prueba("interpretarComandoAlarma entiende frases naturales con minutos, horas y reloj", () => {
  const r = reglasDe("agenda");
  const base = new Date(2026, 11, 15, 10, 0, 0).getTime();

  const c1 = r.interpretarComandoAlarma("recuérdame en 15 min enviar el diseño", base);
  verdadero(c1 !== null, "debe detectar alarma relativa en minutos");
  igual(c1.titulo, "enviar el diseño");
  igual(c1.horaMs, base + 15 * 60 * 1000);

  const c2 = r.interpretarComandoAlarma("pon una alarma a las 4:30 pm para reunión con cliente", base);
  verdadero(c2 !== null, "debe detectar hora con pm");
  igual(c2.titulo, "reunión con cliente");
  igual(new Date(c2.horaMs).getHours(), 16);
  igual(new Date(c2.horaMs).getMinutes(), 30);

  const c3 = r.interpretarComandoAlarma("avísame mañana a las 9 revisar cuentas", base);
  verdadero(c3 !== null, "debe detectar mañana");
  igual(new Date(c3.horaMs).getDate(), 16);
  igual(new Date(c3.horaMs).getHours(), 9);

  igual(r.interpretarComandoAlarma("hola sharkie como estas en 10 min", base), null);
});
