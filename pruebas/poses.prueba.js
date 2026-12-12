// Pruebas de las reglas de funciones/poses.js

prueba("detectarPose relaciona frases con cada sticker extra", () => {
  const r = reglasDe("poses");
  igual(r.detectarPose("¡Agüita, crack! Toma agua"), "agua");
  igual(r.detectarPose("¡Salto atrás de emoción!"), "salto");
  igual(r.detectarPose("¡Lo lograste, vamos a celebrar!"), "celebrar");
  igual(r.detectarPose("Qué rico un mojito en la playa"), "playa");
  igual(r.detectarPose("Arranca la moto que tienes cita"), "moto");
  igual(r.detectarPose("Vamos a hacer cuentas y revisar gastos"), "cuentas");
  igual(r.detectarPose("Probemos esta paleta de colores para el diseño"), "diseno");
  igual(r.detectarPose("Conectando con Groq e IA"), "ia");
  igual(r.detectarPose("Hola buenos días"), null);
});

prueba("poseAleatoria no repite la última pose si hay más opciones", () => {
  const r = reglasDe("poses");
  const elegida = r.poseAleatoria(["moto", "playa"], "moto", () => 0);
  igual(elegida, "playa");
});

prueba("contarCargadas cuenta sólo imágenes válidas en data URL", () => {
  const r = reglasDe("poses");
  igual(
    r.contarCargadas({
      salto: "data:image/webp;base64,AAA",
      moto: "data:image/png;base64,BBB",
      agua: "",
      desconocida: "data:image/png;base64,CCC",
    }),
    2
  );
});
