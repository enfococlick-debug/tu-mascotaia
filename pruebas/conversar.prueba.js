// Pruebas de la memoria mejorada de funciones/conversar.js

prueba("extraerRecuerdos guarda pedidos explícitos, nombre y datos de proyecto", () => {
  const r = reglasDe("conversar");
  const r1 = r.extraerRecuerdos("recuerda que mi cliente prefiere tonos azul marino");
  igual(r1, ["Mi cliente prefiere tonos azul marino."]);

  const r2 = r.extraerRecuerdos("Estoy trabajando en el rediseño de mi web");
  igual(r2, ["Estoy trabajando en el rediseño de mi web."]);

  const r3 = r.extraerRecuerdos("Me llamo Fede");
  igual(r3, ["El nombre de mi humano es Fede."]);

  const r4 = r.extraerRecuerdos("Hola Sharkie, cómo vas?");
  igual(r4, []);
});

prueba("sistema incluye recuerdos, citas, checklist y lo hablado ayer", () => {
  const r = reglasDe("conversar");
  const prompt = r.sistema(
    { nombre: "Sharkie", descripcion: "tiburón playero" },
    ["Estoy trabajando en un logo."],
    [{ titulo: "Llamada con diseño", horaMs: new Date(2026, 11, 20, 15, 30).getTime(), hecha: false }],
    [{ texto: "Entregar banners", prioridad: "urgente", top3: true, hecha: false }],
    [{ role: "user", content: "Ayer definimos la paleta de colores" }],
    { animo: "saturado", intencion: "ir paso a paso" }
  );
  verdadero(prompt.includes("Estoy trabajando en un logo."), "debe incluir recuerdos");
  verdadero(prompt.includes("Llamada con diseño"), "debe incluir citas pendientes");
  verdadero(prompt.includes("Entregar banners"), "debe incluir tareas del checklist");
  verdadero(prompt.includes("paleta de colores"), "debe incluir lo hablado ayer");
  verdadero(prompt.includes("saturado"), "debe adaptar tono al estado de ánimo de hoy");

  const limpio = r.recortarHistorial([{ role: "user", content: "Hola", fecha: "2026-12-12", hora: "08:00" }]);
  igual(limpio, [{ role: "user", content: "Hola" }]);
});
