// Pruebas de las reglas de funciones/mercados.js

prueba("procesarCoinGecko mapea BTC y acciones US con sparklines muestreados", () => {
  const r = reglasDe("mercados");
  const url = r.urlCoinGecko();
  verdadero(url.startsWith("https://api.coingecko.com/api/v3/coins/markets?"), "usa CoinGecko HTTPS");
  verdadero(url.includes("bitcoin") && url.includes("nvidia-xstock"), "incluye BTC y acciones");

  const serieLarga = Array.from({ length: 60 }, (_, i) => 100 + i);
  const res = r.procesarCoinGecko([
    {
      id: "bitcoin",
      current_price: 42548,
      price_change_percentage_24h: -2.15,
      high_24h: 45000,
      low_24h: 42000,
      sparkline_in_7d: { price: serieLarga },
    },
    {
      id: "nvidia-xstock",
      current_price: 118.97,
      price_change_percentage_24h: 3.42,
      high_24h: 121,
      low_24h: 115,
      sparkline_in_7d: { price: serieLarga },
    },
  ]);

  verdadero(Boolean(res.BTC) && Boolean(res.NVDA), "extrae BTC y NVDA");
  igual(res.BTC.precio, 42548);
  igual(res.NVDA.precio, 118.97);
  verdadero(res.BTC.serie.length <= 26 && res.BTC.serie.length >= 2, "muestrea la serie para SVG");
});

prueba("procesarBinanceBtc, direccionTick y formateadores de precios", () => {
  const r = reglasDe("mercados");
  const btc = r.procesarBinanceBtc(
    { lastPrice: "42600.50", priceChangePercent: "1.85", highPrice: "43100", lowPrice: "41500" },
    [[0, 0, 0, 0, "41800"], [0, 0, 0, 0, "42600.50"]]
  );
  verdadero(btc !== null, "parsea ticker de Binance");
  igual(btc.precio, 42600.5);
  igual(btc.cambioPct, 1.85);
  igual(btc.serie.length, 2);

  igual(r.direccionTick(100, 102), "sube");
  igual(r.direccionTick(102, 99), "baja");
  igual(r.direccionTick(100, 100), "igual");
  igual(r.formatearUsd(42548), "$42,548");
  igual(r.formatearUsd(118.97), "$118.97");
  igual(r.formatearUsdCompacto(42548), "$42.5k");
  igual(r.formatearPorcentaje(2.5), "▲ +2.50%");
  igual(r.formatearPorcentaje(-1.2), "▼ -1.20%");
  igual(r.formatearCopAprox(100, 3500), "≈ $350.000 COP");
});

prueba("geometriaSparkline y filtrarYOrdenarAcciones generan rutas SVG y filtros válidos", () => {
  const r = reglasDe("mercados");
  const geo = r.geometriaSparkline([100, 110, 105, 120], 100, 30, 2);
  verdadero(geo !== null, "genera geometría válida");
  verdadero(geo.linea.startsWith("M"), "ruta inicia con M");
  verdadero(geo.area.endsWith("Z"), "área cierra con Z");
  igual(r.geometriaSparkline([100]), null);
  igual(r.posicionEnRango(110, 100, 120), 50);

  const cots = {
    NVDA: { simbolo: "NVDA", precio: 120, cambioPct: 3.1 },
    AAPL: { simbolo: "AAPL", precio: 320, cambioPct: -1.4 },
    MSFT: { simbolo: "MSFT", precio: 420, cambioPct: 1.2 },
  };
  const soloAlza = r.filtrarYOrdenarAcciones(cots, "alza", "cambio");
  igual(soloAlza.length, 2);
  igual(soloAlza[0].simbolo, "NVDA");
  igual(soloAlza[1].simbolo, "MSFT");

  const soloBaja = r.filtrarYOrdenarAcciones(cots, "baja", "defecto");
  igual(soloBaja.length, 1);
  igual(soloBaja[0].simbolo, "AAPL");
});
