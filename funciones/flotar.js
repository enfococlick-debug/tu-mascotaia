/*
 * Flotar siempre visible: saca a tu mascota a una ventanita que queda ENCIMA de
 * todas las demás aplicaciones y ventanas (Document Picture-in-Picture).
 *
 * - Funciona en Chrome y Edge 116+ y en Firefox 151+. Si el navegador no lo
 *   soporta (como Safari), lo explica con la burbuja de tu mascota.
 * - Incluye mini controles dentro de la ventana flotante para pausar/cambiar
 *   música, activar una pose divertida o traer a tu mascota de vuelta.
 */
Mascota.agregarFuncion({
  nombre: "flotar",
  iniciar(M) {
    let ventana = null;
    let btnMusicaMini = null;
    let estadoMusica = { sonando: false, total: 0 };
    const lugar = document.createComment("aquí vive la mascota cuando está en la página");

    const estilo = document.createElement("style");
    estilo.textContent = `
      body.ventana-flotante {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 68px 10px 10px;
        --tam: 150px;
      }
      body.ventana-flotante .barra-flotante {
        display: flex;
        gap: 6px;
        justify-content: center;
        flex-wrap: wrap;
        z-index: 5;
      }
      body.ventana-flotante .barra-flotante button {
        font: inherit;
        font-size: 0.85rem;
        padding: 0.3em 0.65em;
        border-radius: 999px;
        border: 2px solid var(--borde);
        background: var(--superficie);
        color: var(--tinta);
        cursor: pointer;
      }
      body.ventana-flotante .barra-flotante button:hover { background: var(--fondo); }
    `;
    document.head.append(estilo);

    const boton = M.boton({
      etiqueta: "📌 Flotar siempre visible",
      titulo: "Ventanita encima de todas las apps",
      alPulsar: () => (ventana ? ventana.close() : flotar()),
    });

    M.en("musica:estado", (dato) => {
      estadoMusica = dato || { sonando: false, total: 0 };
      if (btnMusicaMini) {
        btnMusicaMini.textContent = estadoMusica.sonando ? "⏸️" : "▶️";
        btnMusicaMini.title = estadoMusica.sonando ? "Pausar música" : "Reproducir música";
      }
    });

    async function flotar() {
      if (!("documentPictureInPicture" in window)) {
        M.decir("Para flotar siempre encima de otras apps, ábreme en Chrome o Edge (este navegador no soporta ventana flotante).");
        return;
      }
      try {
        // Tiene que llamarse justo después del clic: el navegador lo exige.
        ventana = await documentPictureInPicture.requestWindow({ width: 280, height: 340 });
      } catch (e) {
        M.decir(`No pude flotar: ${e.message}`);
        return;
      }
      const cargas = copiarEstilos(ventana.document);
      ventana.document.title = `${M.nombre} · Siempre visible`;
      ventana.document.body.classList.add("ventana-flotante");
      // Si hubo que enlazar archivos CSS, se espera a que carguen (máximo 2 s):
      // si no, la mascota se ve un instante sin estilos, gigante, en la ventanita.
      await Promise.race([Promise.all(cargas), new Promise((listo) => setTimeout(listo, 2000))]);
      if (!ventana || ventana.closed) {
        ventana = null;
        return;
      }

      const miniBarra = ventana.document.createElement("div");
      miniBarra.className = "barra-flotante";
      const crearB = (texto, titulo, fn) => {
        const b = ventana.document.createElement("button");
        b.type = "button";
        b.textContent = texto;
        b.title = titulo;
        b.addEventListener("click", fn);
        return b;
      };
      btnMusicaMini = crearB(estadoMusica.sonando ? "⏸️" : "▶️", "Reproducir / Pausar música", () => M.emitir("musica:alternar"));
      const btnSig = crearB("⏭", "Siguiente canción", () => M.emitir("musica:siguiente"));
      const btnPose = crearB("🦈", "Pose animada", () => M.emitir("pose:aleatoria"));
      const btnVolver = crearB("↩️", "Volver a la pestaña", () => ventana && ventana.close());
      miniBarra.append(btnMusicaMini, btnSig, btnPose, btnVolver);

      M.elemento.before(lugar);
      ventana.document.body.append(M.elemento, miniBarra);
      M.flotando(true);
      M.vigilarActividad(ventana.document);
      M.emitir("flotar:cambio", { flotando: true });
      boton.textContent = "↩️ Traer de vuelta";

      // Al cerrar la ventanita (con su X o con el botón), la mascota vuelve.
      ventana.addEventListener("pagehide", () => {
        lugar.replaceWith(M.elemento);
        M.flotando(false);
        M.emitir("flotar:cambio", { flotando: false });
        ventana = null;
        btnMusicaMini = null;
        boton.textContent = "📌 Flotar siempre visible";
      });
    }

    // La ventanita nace sin estilos: se copian los de esta página. Devuelve las
    // cargas pendientes de los archivos que hubo que enlazar.
    function copiarEstilos(doc) {
      const cargas = [];
      for (const hoja of document.styleSheets) {
        try {
          const estiloHoja = doc.createElement("style");
          estiloHoja.textContent = [...hoja.cssRules].map((r) => r.cssText).join("\n");
          doc.head.append(estiloHoja);
        } catch (e) {
          if (hoja.href) {
            const enlace = doc.createElement("link");
            enlace.rel = "stylesheet";
            enlace.href = hoja.href;
            cargas.push(new Promise((listo) => (enlace.onload = enlace.onerror = listo)));
            doc.head.append(enlace);
          }
        }
      }
      return cargas;
    }
  },
});
