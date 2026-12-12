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

prueba("alternarTop3 limita a 3 prioridades activas y las ordena primero", () => {
  const r = reglasDe("checklist");
  let lista = [
    r.crearTarea({ texto: "Uno", id: "1", top3: true }, 1000),
    r.crearTarea({ texto: "Dos", id: "2", top3: true }, 2000),
    r.crearTarea({ texto: "Tres", id: "3", top3: true }, 3000),
    r.crearTarea({ texto: "Cuatro", id: "4", top3: false }, 4000),
  ];
  const intento = r.alternarTop3(lista, "4", 3);
  igual(intento.llena, true);
  igual(r.filtrarTareas(lista, "top3").length, 3);

  const quitar = r.alternarTop3(lista, "1", 3);
  igual(quitar.llena, false);
  const agregar = r.alternarTop3(quitar.tareas, "4", 3);
  igual(agregar.llena, false);
  igual(r.filtrarTareas(agregar.tareas, "top3").length, 3);
});
