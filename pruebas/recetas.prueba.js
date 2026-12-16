// Pruebas de las reglas de funciones/recetas.js

prueba("parsearIngredientes normaliza tildes, plurales y sinónimos", () => {
  const r = reglasDe("recetas");
  const lista = r.parsearIngredientes("Pechuga de pollo, palta, tomates y huevos");
  verdadero(lista.includes("pollo"), "pechuga de pollo -> pollo");
  verdadero(lista.includes("aguacate"), "palta -> aguacate");
  verdadero(lista.includes("tomate"), "tomates -> tomate");
  verdadero(lista.includes("huevo"), "huevos -> huevo");
});

prueba("buscarPorIngredientes ordena primero las recetas con mayor coincidencia", () => {
  const r = reglasDe("recetas");
  const res = r.buscarPorIngredientes("pollo, arroz, aguacate, tomate, limón", r.RECETAS_BASE);
  verdadero(res.length >= 2, "debe encontrar varias recetas");
  igual(res[0].receta.id, "bowl-pollo-arroz-aguacate");
  igual(res[0].porcentaje, 100);
  igual(res[0].faltan.length, 0);
});

prueba("crearRecetaPropia valida campos y guarda lista limpia de ingredientes", () => {
  const r = reglasDe("recetas");
  const propia = r.crearRecetaPropia({
    nombre: "Tacos rápidos",
    categoria: "cena",
    minutos: 15,
    ingredientes: "tortilla, pollo, aguacate",
    pasos: "Calienta la tortilla y rellena con pollo y aguacate.",
  });
  verdadero(propia !== null, "debe crear receta propia");
  igual(propia.ingredientes.length, 3);
  igual(r.crearRecetaPropia({ nombre: "Sin pasos", ingredientes: "huevo", pasos: "" }), null);
});
