// Pruebas de las reglas de funciones/premios.js

prueba("ganarEstrellas suma puntos de buena vibra por buenas acciones", () => {
  const r = reglasDe("premios");
  const e0 = r.estadoInicial();
  igual(e0.estrellas, 5);
  const e1 = r.ganarEstrellas(e0, 3);
  igual(e1.estrellas, 8);
});

prueba("darPremio descuenta estrellas, sube cariño y detecta subida de nivel", () => {
  const r = reglasDe("premios");
  const e0 = { estrellas: 4, carino: 20, conteo: { caricia: 0, pescado: 0, mojito: 0, moto: 0 } };
  const res = r.darPremio(e0, "pescado");
  igual(res.ok, true);
  igual(res.estado.estrellas, 3);
  igual(res.estado.carino, 30);
  igual(res.estado.conteo.pescado, 1);
  igual(res.subioNivel, true);
  igual(res.nivelInfo.nivel, 2);

  const sinPuntos = r.darPremio({ estrellas: 0, carino: 0, conteo: {} }, "mojito");
  igual(sinPuntos.ok, false);
  igual(sinPuntos.motivo, "sin-estrellas");

  const gratis = r.darPremio({ estrellas: 0, carino: 0, conteo: {} }, "caricia");
  igual(gratis.ok, true);
  igual(gratis.estado.carino, 3);
});
