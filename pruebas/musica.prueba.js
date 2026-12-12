// Pruebas de las reglas de funciones/musica.js

prueba("esArchivoAudio acepta tipos audio/* y extensiones comunes", () => {
  const r = reglasDe("musica");
  igual(r.esArchivoAudio("playa.mp3", ""), true);
  igual(r.esArchivoAudio("cumbia.M4A", ""), true);
  igual(r.esArchivoAudio("tema.mp4", "video/mp4"), true);
  igual(r.esArchivoAudio("pista", "audio/mpeg"), true);
  igual(r.esArchivoAudio(".cancion.mp3.icloud", ""), false);
  igual(r.esArchivoAudio("foto.jpg", "image/jpeg"), false);
});

prueba("filtrarArchivos acepta selección manual aunque falte extensión y detecta iCloud", () => {
  const r = reglasDe("musica");
  const manual = r.filtrarArchivos([{ name: "mi-pista-sin-ext", type: "" }], { desdeCarpeta: false });
  igual(manual.validos.length, 1);

  const carpeta = r.filtrarArchivos(
    [{ name: "playa.mp3", type: "" }, { name: "portada.jpg", type: "image/jpeg" }, { name: ".otra.mp3.icloud", type: "" }],
    { desdeCarpeta: true }
  );
  igual(carpeta.validos.length, 1);
  igual(carpeta.icloud, 1);
});

prueba("limpiarNombreArchivo quita carpeta, extensión y guiones bajos", () => {
  const r = reglasDe("musica");
  igual(r.limpiarNombreArchivo("mi_cancion_playera.mp3"), "mi cancion playera");
  igual(r.limpiarNombreArchivo("Carpeta/01 - Verano.m4a"), "01 - Verano");
});

prueba("formatearDuracion muestra minutos y segundos seguros", () => {
  const r = reglasDe("musica");
  igual(r.formatearDuracion(0), "00:00");
  igual(r.formatearDuracion(125), "02:05");
  igual(r.formatearDuracion(NaN), "00:00");
});

prueba("siguienteIndice y anteriorIndice respetan repetir, aleatorio y ciclo", () => {
  const r = reglasDe("musica");
  igual(r.siguienteIndice({ actual: 0, total: 3 }), 1);
  igual(r.siguienteIndice({ actual: 2, total: 3 }), 0);
  igual(r.siguienteIndice({ actual: 1, total: 3, repetir: true }), 1);
  igual(r.siguienteIndice({ actual: 1, total: 3, aleatorio: true, azar: () => 0 }), 0);
  igual(r.anteriorIndice({ actual: 0, total: 3 }), 2);
});
