// Pruebas de las reglas de funciones/notas.js

prueba("crearNota y editarNota validan contenido y conservan categoría", () => {
  const r = reglasDe("notas");
  const n = r.crearNota({ titulo: "Paleta web", texto: "Azul marino y blanco hueso", categoria: "diseno", id: "n1" }, 1000);
  verdadero(n !== null, "debe crear la nota");
  igual(n.titulo, "Paleta web");
  igual(n.categoria, "diseno");
  igual(r.crearNota({ titulo: " ", texto: " " }), null);

  const editadas = r.editarNota([n], "n1", { titulo: "Paleta final", texto: "Azul y crema", categoria: "trabajo" }, 2000);
  igual(editadas[0].titulo, "Paleta final");
  igual(editadas[0].categoria, "trabajo");
  igual(editadas[0].actualizadaMs, 2000);
});

prueba("alternarFijada y filtrarNotas ordenan fijadas primero y buscan sin tildes", () => {
  const r = reglasDe("notas");
  const a = r.crearNota({ titulo: "Diseño", texto: "Cambiar íconos", id: "a" }, 1000);
  const b = r.crearNota({ titulo: "Reunión", texto: "Revisar presupuesto", id: "b" }, 2000);
  const fijadas = r.alternarFijada([a, b], "a");
  const ord = r.ordenarNotas(fijadas);
  igual(ord[0].id, "a");

  const buscadas = r.filtrarNotas(ord, "reunion");
  igual(buscadas.length, 1);
  igual(buscadas[0].id, "b");
});
