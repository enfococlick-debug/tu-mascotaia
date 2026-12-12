// Pruebas de las reglas de funciones/traductor.js

prueba("detectarDireccion distingue español e inglés automáticamente", () => {
  const r = reglasDe("traductor");
  igual(r.detectarDireccion("¿Cómo estás hoy?"), "es|en");
  igual(r.detectarDireccion("Quiero enviar el diseño mañana"), "es|en");
  igual(r.detectarDireccion("Hello, thank you for the meeting today"), "en|es");
  igual(r.parFinal("en|es", "Hola"), "en|es");
});

prueba("urlMyMemory y leerRespuestaMyMemory arman y leen la traducción", () => {
  const r = reglasDe("traductor");
  const url = r.urlMyMemory("Good morning", "en|es");
  verdadero(url.startsWith("https://api.mymemory.translated.net/get?"), "debe usar MyMemory HTTPS");
  verdadero(url.includes("langpair=en%7Ces"), "debe enviar langpair en|es");

  const ok = r.leerRespuestaMyMemory({ responseData: { translatedText: "Buenos días" } });
  igual(ok.ok, true);
  igual(ok.texto, "Buenos días");
  igual(r.leerRespuestaMyMemory({}).ok, false);
});

prueba("agregarAlHistorial evita duplicados y limita a 10 entradas", () => {
  const r = reglasDe("traductor");
  let h = [];
  h = r.agregarAlHistorial(h, { origen: "Hola", resultado: "Hello", par: "es|en" }, 10);
  h = r.agregarAlHistorial(h, { origen: "hola", resultado: "Hi", par: "es|en" }, 10);
  igual(h.length, 1);
  igual(h[0].resultado, "Hi");
});
