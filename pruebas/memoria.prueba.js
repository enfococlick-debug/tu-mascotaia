// Pruebas de las reglas de funciones/memoria.js

prueba("agruparPorDia separa mensajes de Hoy, Ayer y días anteriores", () => {
  const r = reglasDe("memoria");
  const hoy = new Date(2026, 11, 12, 10, 0, 0).getTime();
  const grupos = r.agruparPorDia(
    [
      { role: "user", content: "Hola ayer", fecha: "2026-12-11" },
      { role: "assistant", content: "¡Ey!", fecha: "2026-12-11" },
      { role: "user", content: "Hola hoy", fecha: "2026-12-12" },
    ],
    hoy
  );
  igual(grupos.length, 2);
  igual(grupos[0].etiqueta, "Hoy");
  igual(grupos[1].etiqueta, "Ayer");
  igual(grupos[1].mensajes.length, 2);
});

prueba("resumirConversacionDia incluye los temas del día y última respuesta", () => {
  const r = reglasDe("memoria");
  const texto = r.resumirConversacionDia(
    [
      { role: "user", content: "Vamos a rediseñar la portada" },
      { role: "assistant", content: "¡De una! Usemos azul marino y blanco hueso." },
    ],
    "Ayer"
  );
  verdadero(texto.includes("Resumen de Ayer"), "debe mencionar el día");
  verdadero(texto.includes("rediseñar la portada"), "debe incluir tema del usuario");
});

prueba("resumirPendientes combina tareas sin tachar del checklist y citas pendientes", () => {
  const r = reglasDe("memoria");
  const resumen = r.resumirPendientes({
    tareas: [
      { texto: "Enviar facturas", prioridad: "urgente", hecha: false },
      { texto: "Ya hecha", prioridad: "normal", hecha: true },
    ],
    citas: [{ titulo: "Reunión", horaMs: new Date(2026, 11, 12, 15, 0).getTime(), hecha: false }],
  });
  verdadero(resumen.includes("Enviar facturas"), "debe incluir tarea pendiente");
  verdadero(!resumen.includes("Ya hecha"), "no debe incluir tarea tachada");
  verdadero(resumen.includes("Reunión"), "debe incluir cita pendiente");
});
