// Pruebas de las reglas de funciones/mindfulness.js

prueba("elegirFrase devuelve frases de presencia, salud mental o gratitud sin repetir", () => {
  const r = reglasDe("mindfulness");
  const f1 = r.elegirFrase("presencia", null, () => 0);
  verdadero(f1 !== null && f1.categoria === "presencia", "debe elegir frase de presencia");
  const f2 = r.elegirFrase("presencia", f1.texto, () => 0);
  verdadero(f2.texto !== f1.texto, "no debe repetir la última frase");
});

prueba("faseRespiracionEn recorre inhala (4s), sostén (4s) y exhala (6s)", () => {
  const r = reglasDe("mindfulness");
  igual(r.faseRespiracionEn(0).clase, "inhala");
  igual(r.faseRespiracionEn(3).restante, 1);
  igual(r.faseRespiracionEn(4).clase, "sosten");
  igual(r.faseRespiracionEn(8).clase, "exhala");
  igual(r.faseRespiracionEn(14).clase, "inhala");
});

prueba("crearGratitud y gratitudesDeHoy filtran por la fecha actual", () => {
  const r = reglasDe("mindfulness");
  const hoy = new Date(2026, 11, 12, 9, 0, 0).getTime();
  const ayer = new Date(2026, 11, 11, 19, 0, 0).getTime();
  const g1 = r.crearGratitud("Un café rico en la mañana", hoy);
  const g2 = r.crearGratitud("Buena charla", ayer);
  igual(r.crearGratitud("   "), null);
  igual(r.gratitudesDeHoy([g1, g2], hoy).length, 1);
});
