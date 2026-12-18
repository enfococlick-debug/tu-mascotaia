// Pruebas de las reglas de funciones/noticias.js

prueba("limpiarTexto, esUrlSegura y clasificarTema procesan titulares de IA sin HTML", () => {
  const r = reglasDe("noticias");
  igual(r.limpiarTexto("<b>Nuevo&nbsp;modelo &amp; agente</b>"), "Nuevo modelo & agente");
  igual(r.esUrlSegura("https://www.xataka.com/ia"), true);
  igual(r.esUrlSegura("javascript:alert(1)"), false);
  igual(r.clasificarTema("OpenAI lanza nuevo modelo GPT"), "Modelos");
  igual(r.clasificarTema("Agentes autónomos de código en Cursor"), "Agentes");
  igual(r.clasificarTema("Nvidia presenta nuevo chip GPU"), "Industria");
  igual(r.clasificarTema("Nueva herramienta de video e imagen"), "Herramientas");
});

prueba("procesarRss2Json, procesarHackerNews y combinarYOrdenar deduplican y ordenan por fecha", () => {
  const r = reglasDe("noticias");
  const fuente = { id: "xataka", nombre: "Xataka IA", idioma: "es", color: "#22c55e" };
  const rss = r.procesarRss2Json(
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
    fuente
  );
  igual(rss.length, 1);
  igual(rss[0].fuente, "Xataka IA");
  igual(rss[0].extracto, "Resumen & detalles");

  const hn = r.procesarHackerNews({
    hits: [
      { objectID: "99", title: "OpenAI ships fast reasoning model", url: "https://openai.com/x", points: 240, num_comments: 80, created_at_i: 1797523200 },
      { objectID: "100", title: "Gemini actualiza sus agentes de IA", url: "https://dup.example/1", points: 50, num_comments: 10, created_at_i: 1797510000 },
    ],
  });
  igual(hn.length, 2);

  const comb = r.combinarYOrdenar([rss, hn], 10);
  igual(comb.length, 2); // deduplicó el titular repetido
  igual(comb[0].fuente, "Hacker News");
});

prueba("resumenLocalDiario, parsearResumenGroq y guardarEnHistorial gestionan el resumen diario", () => {
  const r = reglasDe("noticias");
  const muestra = [
    { titulo: "Novedad IA en español", fuente: "Xataka IA", idioma: "es", tema: "Modelos" },
    { titulo: "AI agents hit production", fuente: "TechCrunch AI", idioma: "en", tema: "Agentes" },
  ];
  const local = r.resumenLocalDiario(muestra, "2026-12-17");
  igual(local.fecha, "2026-12-17");
  igual(local.modo, "local");
  igual(local.puntos.length, 2);

  const groq = r.parsearResumenGroq(
    "Día clave en modelos y agentes IA\n• Google acelera sus agentes en la nube.\n• OpenAI mejora el razonamiento rápido.",
    "2026-12-17",
    12
  );
  verdadero(groq !== null, "parsea respuesta de Groq");
  igual(groq.modo, "groq");
  igual(groq.titular, "Día clave en modelos y agentes IA");
  igual(groq.puntos.length, 2);

  let hist = r.guardarEnHistorial([], local, 7);
  hist = r.guardarEnHistorial(hist, groq, 7); // reemplaza el mismo día
  igual(hist.length, 1);
  igual(hist[0].modo, "groq");
});
