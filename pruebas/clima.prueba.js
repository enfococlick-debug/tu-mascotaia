// Pruebas de las reglas de funciones/clima.js

prueba("urlPronostico apunta a Open-Meteo en America/Bogota con variables de lluvia", () => {
  const r = reglasDe("clima");
  const env = r.municipioPorId("envigado");
  igual(env.nombre, "Envigado");
  const url = r.urlPronostico(env);
  verdadero(url.startsWith("https://api.open-meteo.com/v1/forecast?"), "debe usar Open-Meteo HTTPS");
  verdadero(url.includes("precipitation_probability"), "debe pedir probabilidad de lluvia por hora");
  verdadero(url.includes("America%2FBogota"), "debe usar zona horaria de Colombia");
});

prueba("procesarPronostico detecta lluvia actual y próxima lluvia por horas", () => {
  const r = reglasDe("clima");
  const muestraSecaConLluviaPronto = {
    current: {
      time: "2026-12-11T14:00",
      temperature_2m: 25.4,
      apparent_temperature: 26.1,
      relative_humidity_2m: 62,
      precipitation: 0,
      weather_code: 2,
      wind_speed_10m: 9.2,
    },
    hourly: {
      time: ["2026-12-11T14:00", "2026-12-11T15:00", "2026-12-11T16:00"],
      temperature_2m: [25, 24, 21],
      precipitation_probability: [10, 20, 80],
      precipitation: [0, 0, 3.4],
      weather_code: [2, 3, 63],
    },
  };
  const p = r.procesarPronostico(muestraSecaConLluviaPronto, 12);
  verdadero(p !== null, "debe procesar el pronóstico");
  igual(p.actual.temp, 25);
  igual(p.actual.llueveAhora, false);
  igual(p.resumenLluvia.nivel, "aviso");
  igual(p.proximaLluvia.hora, "16:00");
  igual(p.proximaLluvia.prob, 80);

  const muestraLloviendo = {
    ...muestraSecaConLluviaPronto,
    current: { ...muestraSecaConLluviaPronto.current, precipitation: 2.5, weather_code: 63 },
  };
  const p2 = r.procesarPronostico(muestraLloviendo, 12);
  igual(p2.actual.llueveAhora, true);
  igual(p2.resumenLluvia.nivel, "lluvia");
});
