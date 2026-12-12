/*
 * Música local: reproduce canciones o carpetas de audio desde tu ordenador
 * directamente en el navegador, sin subir archivos a ningún servidor.
 *
 * - Soporta selección múltiple de canciones y selección de carpetas completas.
 * - Incluye play/pausa, anterior, siguiente, aleatorio, repetir, barra de
 *   progreso y volumen (recordado en localStorage).
 * - Se integra con el modo flotante (flotar.js) y las poses animadas (poses.js)
 *   mediante eventos: "musica:estado", "musica:alternar", "musica:siguiente",
 *   "musica:anterior".
 */
Mascota.agregarFuncion({
  nombre: "musica",

  reglas: {
    EXTENSIONES: /\.(mp3|mp4|m4a|m4b|m4r|wav|wave|ogg|oga|opus|flac|aac|aif|aiff|caf|webm|mpeg|mpga|mp2|3gp)$/i,

    esArchivoAudio(nombre, tipo = "") {
      if (typeof tipo === "string" && (/^audio\//i.test(tipo) || /^video\/(mp4|webm|ogg)$/i.test(tipo))) return true;
      const limpio = String(nombre || "").trim();
      if (/\.icloud$/i.test(limpio)) return false;
      return this.EXTENSIONES.test(limpio);
    },

    esPlaceholderICloud(nombre) {
      return /\.icloud$/i.test(String(nombre || "").trim());
    },

    filtrarArchivos(lista, { desdeCarpeta = false } = {}) {
      const todos = Array.from(lista || []);
      const icloud = todos.filter((f) => this.esPlaceholderICloud(f && f.name));
      const sinIcloud = todos.filter((f) => f && !this.esPlaceholderICloud(f.name));
      // Si la persona eligió archivos puntuales a mano, los aceptamos todos
      // (aunque macOS haya ocultado o variado la extensión o el tipo MIME).
      // Si eligió una carpeta entera, filtramos sólo los archivos de audio.
      const validos = desdeCarpeta
        ? sinIcloud.filter((f) => this.esArchivoAudio(f.name, f.type))
        : sinIcloud;
      return { validos, icloud: icloud.length, total: todos.length };
    },

    limpiarNombreArchivo(nombre) {
      const base = String(nombre || "").split(/[\\/]/).pop() || "";
      const sinExt = base.replace(/\.[^.]+$/, "");
      return sinExt.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim() || "Canción";
    },

    formatearDuracion(segundos) {
      if (typeof segundos !== "number" || !Number.isFinite(segundos) || segundos < 0) return "00:00";
      const total = Math.floor(segundos);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    },

    siguienteIndice({ actual, total, aleatorio = false, repetir = false, azar = Math.random } = {}) {
      if (!Number.isFinite(total) || total <= 0) return -1;
      if (repetir && actual >= 0 && actual < total) return actual;
      if (total === 1) return 0;
      if (aleatorio) {
        const opciones = [];
        for (let i = 0; i < total; i++) if (i !== actual) opciones.push(i);
        return opciones[Math.floor(azar() * opciones.length) % opciones.length];
      }
      if (actual < 0 || actual >= total - 1) return 0;
      return actual + 1;
    },

    anteriorIndice({ actual, total } = {}) {
      if (!Number.isFinite(total) || total <= 0) return -1;
      if (actual <= 0 || actual >= total) return total - 1;
      return actual - 1;
    },
  },

  iniciar(M, reglas) {
    let pistas = []; // { titulo, url }
    let indice = -1;
    let aleatorio = Boolean(M.leer("musica-aleatorio", false));
    let repetir = Boolean(M.leer("musica-repetir", false));
    let volumen = Number(M.leer("musica-volumen", 0.8));
    if (!Number.isFinite(volumen) || volumen < 0 || volumen > 1) volumen = 0.8;

    const audio = document.createElement("audio");
    audio.preload = "metadata";
    audio.volume = volumen;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .musica .nota { font-size: .85rem; color: var(--tinta-suave); margin: .35rem 0; }
      .musica .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .musica .actual {
        border: 2px solid var(--borde); border-radius: 12px; padding: .55rem .7rem;
        margin-top: .5rem; background: var(--fondo);
      }
      .musica .titulo { font-weight: 700; display: block; overflow-wrap: anywhere; }
      .musica .tiempos { display: flex; justify-content: space-between; font-size: .8rem; color: var(--tinta-suave); font-variant-numeric: tabular-nums; }
      .musica input[type="range"] { width: 100%; accent-color: var(--acento); cursor: pointer; }
      .musica .controles { display: flex; justify-content: center; flex-wrap: wrap; gap: .35rem; margin-top: .4rem; }
      .musica .controles button { padding: .35em .7em; }
      .musica .controles button.activo { background: var(--acento); color: #ffffff; border-color: var(--acento); }
      .musica .lista {
        list-style: none; padding: 0; margin: .6rem 0 0; max-height: 210px; overflow: auto;
        display: flex; flex-direction: column; gap: .3rem;
      }
      .musica .lista li { display: flex; align-items: center; gap: .35rem; }
      .musica .lista li .pista {
        flex: 1; text-align: left; border-radius: 10px; padding: .35em .65em; font-size: .88rem;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      .musica .lista li.sonando .pista { border-color: var(--acento); font-weight: 700; background: var(--fondo); }
      .musica .lista li .quitar { padding: .25em .55em; font-size: .8rem; }

      .mascota .nota-musica {
        position: absolute; left: 4%; top: 4%; font-size: 1.25rem; display: none; pointer-events: none;
        animation: musica-bailar 1.1s ease-in-out infinite;
      }
      .mascota.esta-con-musica .nota-musica { display: block; }
      @keyframes musica-bailar {
        0%, 100% { transform: translateY(0) rotate(-8deg); }
        50% { transform: translateY(-7px) rotate(10deg); }
      }
    `;
    document.head.append(estilo);

    // Insignia musical sobre Sharkie cuando hay música sonando.
    const insignia = document.createElement("span");
    insignia.className = "nota-musica";
    insignia.setAttribute("aria-hidden", "true");
    insignia.textContent = "🎶";
    M.elemento.append(insignia);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel(`Música de ${M.nombre}`);
    panel.cuerpo.classList.add("musica");

    const ACCEPT = "audio/*,.mp3,.m4a,.mp4,.wav,.ogg,.flac,.aac,.opus,.webm,.aiff,.aif,.mpeg";
    const inputArchivos = crear("input", { type: "file", accept: ACCEPT, multiple: true, hidden: true });
    const inputCarpeta = crear("input", { type: "file", multiple: true, hidden: true });
    inputCarpeta.setAttribute("webkitdirectory", "");

    const btnArchivos = crear("button", { type: "button", textContent: "🎧 Elegir canciones" });
    const btnCarpeta = crear("button", { type: "button", textContent: "📂 Elegir carpeta" });
    const btnVaciar = crear("button", { type: "button", textContent: "🗑️ Vaciar", hidden: true });
    const filaCarga = crear("div", { className: "fila" });
    filaCarga.append(btnArchivos, btnCarpeta, btnVaciar, inputArchivos, inputCarpeta);

    const cajaActual = crear("div", { className: "actual" });
    const tituloActual = crear("span", { className: "titulo", textContent: "Sin canciones cargadas" });
    const barraProgreso = crear("input", { type: "range", min: 0, max: 100, value: 0, step: 0.1, disabled: true });
    barraProgreso.setAttribute("aria-label", "Progreso de la canción");
    const filaTiempos = crear("div", { className: "tiempos" });
    const tActual = crear("span", { textContent: "00:00" });
    const tTotal = crear("span", { textContent: "00:00" });
    filaTiempos.append(tActual, tTotal);

    const controles = crear("div", { className: "controles" });
    const btnAnt = crear("button", { type: "button", textContent: "⏮", title: "Anterior", disabled: true });
    const btnPlay = crear("button", { type: "button", textContent: "▶️", title: "Reproducir / Pausar", disabled: true });
    const btnSig = crear("button", { type: "button", textContent: "⏭", title: "Siguiente", disabled: true });
    const btnAle = crear("button", { type: "button", textContent: "🔀", title: "Aleatorio", className: aleatorio ? "activo" : "" });
    const btnRep = crear("button", { type: "button", textContent: "🔁", title: "Repetir canción", className: repetir ? "activo" : "" });
    controles.append(btnAnt, btnPlay, btnSig, btnAle, btnRep);

    const filaVol = crear("div", { className: "fila" });
    const labelVol = crear("span", { className: "nota", textContent: "🔊" });
    const barraVol = crear("input", { type: "range", min: 0, max: 1, step: 0.05, value: volumen });
    barraVol.style.flex = "1";
    barraVol.setAttribute("aria-label", "Volumen");
    filaVol.append(labelVol, barraVol);

    cajaActual.append(tituloActual, barraProgreso, filaTiempos, controles, filaVol);

    const lista = crear("ul", { className: "lista" });
    const notaPriv = crear("p", {
      className: "nota",
      textContent: "Tu música se reproduce directo desde tu ordenador (no se sube a internet). Al recargar la página, elige tus canciones de nuevo.",
    });

    panel.cuerpo.append(filaCarga, cajaActual, lista, notaPriv);

    const botonBarra = M.boton({
      etiqueta: "🎵 Música",
      titulo: "Reproducir música desde tu ordenador",
      alPulsar: () => panel.alternar(),
    });

    function emitirEstado() {
      const sonando = !audio.paused && indice >= 0 && Boolean(pistas[indice]);
      const titulo = indice >= 0 && pistas[indice] ? pistas[indice].titulo : "";
      M.elemento.classList.toggle("esta-con-musica", sonando);
      btnPlay.textContent = sonando ? "⏸️" : "▶️";
      botonBarra.textContent = sonando ? "🎶 Sonando" : pistas.length ? `🎵 Música (${pistas.length})` : "🎵 Música";
      M.emitir("musica:estado", { sonando, titulo, total: pistas.length });
    }

    function pintarLista() {
      lista.replaceChildren();
      const hay = pistas.length > 0;
      btnVaciar.hidden = !hay;
      btnAnt.disabled = btnPlay.disabled = btnSig.disabled = barraProgreso.disabled = !hay;
      if (!hay) {
        tituloActual.textContent = "Sin canciones cargadas";
        tActual.textContent = "00:00";
        tTotal.textContent = "00:00";
        barraProgreso.value = 0;
      }
      pistas.forEach((pista, i) => {
        const li = crear("li", { className: i === indice ? "sonando" : "" });
        const b = crear("button", { type: "button", className: "pista", textContent: `${i === indice && !audio.paused ? "▶ " : ""}${pista.titulo}` });
        b.addEventListener("click", () => reproducir(i));
        const q = crear("button", { type: "button", className: "quitar", textContent: "✕", title: "Quitar canción" });
        q.addEventListener("click", () => quitarPista(i));
        li.append(b, q);
        lista.append(li);
      });
      emitirEstado();
    }

    function reproducir(i) {
      if (i < 0 || i >= pistas.length) return;
      indice = i;
      const pista = pistas[indice];
      audio.src = pista.url;
      tituloActual.textContent = pista.titulo;
      audio
        .play()
        .then(() => {
          M.decir(`🎶 Poniendo: ${pista.titulo}`, { ms: 4000 });
          pintarLista();
        })
        .catch(() => {
          M.decir("No pude reproducir ese archivo de audio. Prueba con otro MP3 o M4A.");
          pintarLista();
        });
    }

    function alternar() {
      if (!pistas.length) {
        panel.abrir();
        M.decir("Primero elige canciones o una carpeta desde tu ordenador.");
        return;
      }
      if (indice < 0) {
        reproducir(0);
        return;
      }
      if (audio.paused) {
        audio.play().then(pintarLista).catch(() => {});
      } else {
        audio.pause();
        pintarLista();
      }
    }

    function siguiente() {
      if (!pistas.length) return;
      const prox = reglas.siguienteIndice({ actual: indice, total: pistas.length, aleatorio, repetir: false });
      if (prox >= 0) reproducir(prox);
    }

    function anterior() {
      if (!pistas.length) return;
      if (audio.currentTime > 3) {
        audio.currentTime = 0;
        return;
      }
      const prev = reglas.anteriorIndice({ actual: indice, total: pistas.length });
      if (prev >= 0) reproducir(prev);
    }

    function quitarPista(i) {
      const quitada = pistas[i];
      if (!quitada) return;
      URL.revokeObjectURL(quitada.url);
      pistas.splice(i, 1);
      if (i === indice) {
        audio.pause();
        audio.removeAttribute("src");
        indice = -1;
        if (pistas.length) reproducir(Math.min(i, pistas.length - 1));
      } else if (i < indice) {
        indice--;
      }
      pintarLista();
    }

    function agregarArchivos(fileList, desdeCarpeta = false) {
      const { validos, icloud, total } = reglas.filtrarArchivos(fileList, { desdeCarpeta });
      if (!validos.length) {
        if (icloud > 0) {
          M.decir("Esa canción está en iCloud sin descargar. Descárgala primero en el Finder (clic en la nubecita) y vuelve a elegirla.", { ms: 8000 });
        } else if (total > 0) {
          const ej = (fileList[0] && fileList[0].name) || "";
          M.decir(`No encontré audio compatible${ej ? ` (vi: ${ej})` : ""}. Prueba con Elegir canciones o arrastra tu MP3 aquí.`, { ms: 7000 });
        } else {
          M.decir("No se recibió ningún archivo. Prueba arrastrando tu canción MP3 sobre el panel de Música.", { ms: 7000 });
        }
        return;
      }
      validos.sort((a, b) => a.name.localeCompare(b.name));
      const estabaVacia = pistas.length === 0;
      for (const f of validos) {
        pistas.push({ titulo: reglas.limpiarNombreArchivo(f.name), url: URL.createObjectURL(f) });
      }
      pintarLista();
      if (estabaVacia) {
        reproducir(0);
      } else {
        M.decir(`🎶 Agregué ${validos.length} ${validos.length === 1 ? "canción" : "canciones"} a tu lista.`);
      }
    }

    btnArchivos.addEventListener("click", () => inputArchivos.click());
    btnCarpeta.addEventListener("click", () => inputCarpeta.click());
    inputArchivos.addEventListener("change", (e) => {
      agregarArchivos(e.target.files, false);
      inputArchivos.value = "";
    });
    inputCarpeta.addEventListener("change", (e) => {
      agregarArchivos(e.target.files, true);
      inputCarpeta.value = "";
    });
    // También permite arrastrar y soltar canciones directo sobre el panel de Música.
    panel.cuerpo.addEventListener("dragover", (e) => {
      e.preventDefault();
    });
    panel.cuerpo.addEventListener("drop", (e) => {
      e.preventDefault();
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        agregarArchivos(e.dataTransfer.files, false);
      }
    });
    btnVaciar.addEventListener("click", () => {
      audio.pause();
      audio.removeAttribute("src");
      for (const p of pistas) URL.revokeObjectURL(p.url);
      pistas = [];
      indice = -1;
      pintarLista();
    });

    btnPlay.addEventListener("click", alternar);
    btnSig.addEventListener("click", siguiente);
    btnAnt.addEventListener("click", anterior);
    btnAle.addEventListener("click", () => {
      aleatorio = !aleatorio;
      btnAle.classList.toggle("activo", aleatorio);
      M.guardar("musica-aleatorio", aleatorio);
    });
    btnRep.addEventListener("click", () => {
      repetir = !repetir;
      btnRep.classList.toggle("activo", repetir);
      M.guardar("musica-repetir", repetir);
    });
    barraVol.addEventListener("input", () => {
      volumen = Number(barraVol.value);
      audio.volume = volumen;
      M.guardar("musica-volumen", volumen);
    });
    barraProgreso.addEventListener("input", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(barraProgreso.value) / 100) * audio.duration;
      }
    });

    audio.addEventListener("timeupdate", () => {
      tActual.textContent = reglas.formatearDuracion(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        tTotal.textContent = reglas.formatearDuracion(audio.duration);
        barraProgreso.value = (audio.currentTime / audio.duration) * 100;
      }
    });
    audio.addEventListener("loadedmetadata", () => {
      tTotal.textContent = reglas.formatearDuracion(audio.duration);
    });
    audio.addEventListener("ended", () => {
      const prox = reglas.siguienteIndice({ actual: indice, total: pistas.length, aleatorio, repetir });
      if (prox >= 0) reproducir(prox);
      else emitirEstado();
    });
    audio.addEventListener("pause", emitirEstado);
    audio.addEventListener("play", emitirEstado);

    // Eventos para controlar desde la ventana flotante u otras funciones.
    M.en("musica:alternar", alternar);
    M.en("musica:siguiente", siguiente);
    M.en("musica:anterior", anterior);

    pintarLista();
  },
});
