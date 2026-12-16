// Pruebas de las reglas de funciones/divisas.js

prueba("extrae tasas COP desde Coinbase, ExchangeRate y TRM oficial de Colombia", () => {
  const r = reglasDe("divisas");
  igual(r.extraerTasaCoinbase({ data: { rates: { COP: "3488.8567" } } }), 3488.86);
  igual(r.extraerTasaCoinbase({ data: { rates: { COP: "0" } } }), null);
  igual(r.extraerTasaErApi({ rates: { COP: 3520.785 } }), 3520.79);

  const trm = r.extraerTrmColombia([{ valor: "3505.18", vigenciadesde: "2026-12-16T00:00:00.000" }]);
  verdadero(trm !== null, "debe extraer TRM válida");
  igual(trm.valor, 3505.18);
  igual(trm.fecha, "2026-12-16");
});

prueba("parsearMonto entiende formatos colombianos y estadounidenses", () => {
  const r = reglasDe("divisas");
  igual(r.parsearMonto("1.000.000"), 1000000);
  igual(r.parsearMonto("50.000"), 50000);
  igual(r.parsearMonto("$1,500.25"), 1500.25);
  igual(r.parsearMonto("100,50"), 100.5);
  igual(r.parsearMonto("0.500"), 0.5);
  igual(r.parsearMonto("abc"), 0);
});

prueba("convertir y formatearMoneda calculan USD a COP y COP a USD con precisión", () => {
  const r = reglasDe("divisas");
  igual(r.convertir(100, "USD_A_COP", 3500), 350000);
  igual(r.convertir(350000, "COP_A_USD", 3500), 100);
  igual(r.convertir(100000, "COP_A_USD", 3500), 28.57);
  igual(r.formatearMoneda(350000, "COP"), "$350.000 COP");
  igual(r.formatearMoneda(1250.5, "USD"), "$1,250.50 USD");
  igual(r.formatearTasaCorta(3505.18), "$3.505");
});
