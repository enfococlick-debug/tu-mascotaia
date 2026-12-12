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

prueba("sistema incluye recuerdos guardados y citas pendientes de la agenda", () => {
  const r = reglasDe("conversar");
  const prompt = r.sistema(
    { nombre: "Sharkie", descripcion: "tiburón playero" },
    ["Estoy trabajando en un logo."],
    [{ titulo: "Llamada con diseño", horaMs: new Date(2026, 11, 20, 15, 30).getTime(), hecha: false }]
  );
  verdadero(prompt.includes("Estoy trabajando en un logo."), "debe incluir recuerdos");
  verdadero(prompt.includes("Llamada con diseño"), "debe incluir citas pendientes");
});
