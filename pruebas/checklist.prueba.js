// Pruebas de las reglas de funciones/checklist.js

prueba("crearTarea valida texto y asigna prioridad y fecha", () => {
  const r = reglasDe("checklist");
  const base = new Date(2026, 11, 12, 8, 30, 0).getTime();
  const t = r.crearTarea({ texto: "Enviar propuesta", prioridad: "urgente" }, base);
  verdadero(t !== null, "debe crear la tarea");
  igual(t.texto, "Enviar propuesta");
  igual(t.prioridad, "urgente");
  igual(t.hecha, false);
  igual(t.fecha, "2026-12-12");
  igual(r.crearTarea({ texto: "   " }), null);
});

prueba("alternarTarea, resumenProgreso y limpiarHechas calculan avance correctamente", () => {
  const r = reglasDe("checklist");
  const t1 = r.crearTarea({ texto: "A", id: "1" }, 1000);
  const t2 = r.crearTarea({ texto: "B", id: "2" }, 2000);
  let lista = [t1, t2];
  lista = r.alternarTarea(lista, "1");
  const prog = r.resumenProgreso(lista);
  igual(prog.total, 2);
  igual(prog.hechas, 1);
  igual(prog.pendientes, 1);
  igual(prog.porcentaje, 50);

  igual(r.filtrarTareas(lista, "pendientes").length, 1);
  igual(r.filtrarTareas(lista, "hechas").length, 1);

  const limpia = r.limpiarHechas(lista);
  igual(limpia.length, 1);
  igual(limpia[0].id, "2");
});
