// Pruebas de las reglas de funciones/noticias.js

prueba("limpiarTexto, esUrlSegura, esNoticiaIA y clasificarTema procesan titulares en español", () => {
  const r = reglasDe("noticias");
  igual(r.limpiarTexto("<b>Nuevo&nbsp;modelo &amp; agente</b>"), "Nuevo modelo & agente");
  igual(r.esUrlSegura("https://www.xataka.com/ia"), true);
  igual(r.esUrlSegura("javascript:alert(1)"), false);
  igual(r.esNoticiaIA("OpenAI lanza nuevo modelo de inteligencia artificial"), true);
  igual(r.esNoticiaIA("Receta tradicional de paella valenciana"), false);
  igual(r.clasificarTema("Mistral lanza nuevo modelo de IA abierta"), "Modelos");
  igual(r.clasificarTema("Agentes autónomos de código en Cursor"), "Agentes");
  igual(r.clasificarTema("Cuatro estados demandan a empresas de IA"), "Industria");
  igual(r.clasificarTema("Nueva herramienta de vídeo e imagen"), "Herramientas");
});

prueba("procesarRss2Json filtra soloIA y combinarYOrdenar deduplica medios en español", () => {
  const r = reglasDe("noticias");
  const xataka = { id: "xataka", nombre: "Xataka IA", color: "#22c55e", soloIA: false };
  const hiper = { id: "hipertextual", nombre: "Hipertextual", color: "#facc15", soloIA: true };

  const rss1 = r.procesarRss2Json(
    {
      status: "ok",
      items: [
        {
          title: "Gemini actualiza sus agentes de IA",
          link: "https://xataka.com/1",
          pubDate: "2026-12-17 15:00:00",
          description: "<p>Resumen &amp; detalles</p>",
        },
        {
          title: "Enlace inseguro",
          link: "javascript:void(0)",
          pubDate: "2026-12-17 16:00:00",
        },
      ],
    },
    xataka
  );
  igual(rss1.length, 1);
  igual(rss1[0].fuente, "Xataka IA");
  igual(rss1[0].extracto, "Resumen & detalles");

  const rss2 = r.procesarRss2Json(
    {
      status: "ok",
      items: [
        { title: "Sony no tiene prisa por lanzar la PS6", link: "https://hiper.com/ps6", pubDate: "2026-12-17 18:00:00" },
        { title: "Claude mejora su memoria de IA para equipos", link: "https://hiper.com/claude", pubDate: "2026-12-17 17:00:00" },
        { title: "Gemini actualiza sus agentes de IA", link: "https://hiper.com/dup", pubDate: "2026-12-17 14:00:00" },
      ],
    },
    hiper
  );
  igual(rss2.length, 2); // filtró PS6 que no es de IA

  const comb = r.combinarYOrdenar([rss1, rss2], 10);
  igual(comb.length, 2); // deduplicó titular repetido
  igual(comb[0].fuente, "Hipertextual");
});

prueba("resumenLocalDiario, filtrarNoticias, parsearResumenGroq y guardarEnHistorial funcionan en español", () => {
  const r = reglasDe("noticias");
  const muestra = [
    { titulo: "Mistral lanza nuevos modelos abiertos", fuente: "Xataka IA", fuenteId: "xataka", tema: "Modelos" },
    { titulo: "Empresas de IA enfrentan nueva regulación", fuente: "WWWhatsnew IA", fuenteId: "wwwhatsnew", tema: "Industria" },
  ];
  const local = r.resumenLocalDiario(muestra, "2026-12-17");
  igual(local.fecha, "2026-12-17");
  igual(local.modo, "local");
  igual(local.puntos.length, 2);
  igual(r.filtrarNoticias(muestra, "Modelos").length, 1);
  igual(r.filtrarNoticias(muestra, "Industria").length, 1);

  const groq = r.parsearResumenGroq(
    "Día clave en modelos abiertos y regulación IA\n• Mistral y NVIDIA aceleran la IA abierta.\n• Crece la presión regulatoria sobre grandes modelos.",
    "2026-12-17",
    12
  );
  verdadero(groq !== null, "parsea respuesta de Groq");
  igual(groq.modo, "groq");
  igual(groq.puntos.length, 2);

  let hist = r.guardarEnHistorial([], local, 7);
  hist = r.guardarEnHistorial(hist, groq, 7);
  igual(hist.length, 1);
  igual(hist[0].modo, "groq");
});
