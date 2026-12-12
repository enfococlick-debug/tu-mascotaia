/*
 * Poses animadas (stickers 8 a 15): aprovecha los 8 stickers libres de tu hoja
 * 5 × 3 sin modificar mascota/ ni personaje/.
 *
 * - Sube tu hoja de 15 stickers una vez en el panel "🦈 Poses 8–15".
 * - Usa Montaje.recortarHoja y Montaje.encuadre (mascota/montaje.js) para
 *   recortar y encuadrar los stickers 8 a 15 al mismo tamaño que la cara normal.
 * - Los anima automáticamente con CSS al terminar un pomodoro, sonar una alarma,
 *   hablar con Groq, hacer doble toque o decir palabras clave (agua, moto, playa,
 *   cuentas, diseño, IA, salto, celebrar).
 */
Mascota.agregarFuncion({
  nombre: "poses",

  reglas: {
    POSES: [
      { id: "salto", numero: 8, etiqueta: "Salto atrás", animacion: "salto", duracion: 2800 },
      { id: "moto", numero: 9, etiqueta: "Moto guiño", animacion: "moto", duracion: 4500 },
      { id: "agua", numero: 10, etiqueta: "Tomar agua", animacion: "beber", duracion: 4000 },
      { id: "playa", numero: 11, etiqueta: "Moto y mojito", animacion: "ola", duracion: 4500 },
      { id: "cuentas", numero: 12, etiqueta: "Hacer cuentas", animacion: "pensar", duracion: 4500 },
      { id: "diseno", numero: 13, etiqueta: "Diseñar", animacion: "crear", duracion: 4500 },
      { id: "ia", numero: 14, etiqueta: "Laptop IA", animacion: "teclear", duracion: 5000 },
      { id: "celebrar", numero: 15, etiqueta: "Moto caballito", animacion: "caballito", duracion: 4500 },
    ],

    normalizar(texto) {
      return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
    },

    detectarPose(texto) {
      const t = this.normalizar(texto);
      if (!t.trim()) return null;
      const patrones = [
        ["agua", /\b(agua|aguita|hidrat\w*|sed|beber|botella)\b/],
        ["salto", /\b(salto|bravo|genial|increible|me encanta|yuju|vuelta)\b/],
        ["celebrar", /\b(celebr\w*|fiesta|terminaste|lograste|exito|caballito|felicidades|pomodoro)\b/],
        ["playa", /\b(playa|mar|olas?|mojito|surf\w*|descans\w*|vacacion\w*|arena)\b/],
        ["moto", /\b(moto|cita|reunion|alarma|recordatorio|arranca\w*|paseo|salir)\b/],
        ["cuentas", /\b(cuentas?|calcul\w*|presupuesto|dinero|gastos?|factura\w*|numeros?|excel|finanzas)\b/],
        ["diseno", /\b(disen\w*|color\w*|logo|dibuj\w*|paleta|creativ\w*|imagen|sticker\w*|interfaz)\b/],
        ["ia", /\b(ia|inteligencia artificial|groq|codigo|program\w*|prompt|laptop|computador)\b/],
      ];
      for (const [id, re] of patrones) {
        if (re.test(t)) return id;
      }
      return null;
    },

    posePorId(id) {
      return this.POSES.find((p) => p.id === id) || null;
    },

    poseAleatoria(disponibles, ultima, azar = Math.random) {
      if (!Array.isArray(disponibles) || !disponibles.length) return null;
      if (disponibles.length === 1) return disponibles[0];
      const sinRepetir = disponibles.filter((id) => id !== ultima);
      const lista = sinRepetir.length ? sinRepetir : disponibles;
      return lista[Math.floor(azar() * lista.length) % lista.length];
    },

    contarCargadas(mapa) {
      if (!mapa || typeof mapa !== "object") return 0;
      return this.POSES.filter((p) => typeof mapa[p.id] === "string" && mapa[p.id].startsWith("data:image/")).length;
    },
  },

  iniciar(M, reglas) {
    const preCargadas = typeof POSES_EXTRA !== "undefined" && POSES_EXTRA && typeof POSES_EXTRA === "object" ? POSES_EXTRA : {};
    const guardadas = M.leer("stickers-extra", null);
    let extras = reglas.contarCargadas(guardadas) > 0 ? guardadas : { ...preCargadas };
    let espontaneas = M.leer("poses-espontaneas", true);
    let temporizadorPose = null;
    let temporizadorOcio = null;
    let ultimaPose = null;
    let ultimoToque = 0;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > img:not(.pose-extra),
      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > svg { display: none; }
      .mascota .dibujo > img.pose-extra { display: none; width: 100%; height: auto; pointer-events: none; -webkit-user-drag: none; }
      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > img.pose-extra { display: block; }

      .mascota.tiene-pose-extra.pose-salto .dibujo { animation: pose-salto 0.95s ease-in-out 2; }
      .mascota.tiene-pose-extra.pose-moto .dibujo { animation: pose-moto 0.35s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-beber .dibujo { animation: pose-beber 1.1s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-ola .dibujo { animation: pose-ola 1.8s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-pensar .dibujo { animation: pose-pensar 1.5s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-crear .dibujo { animation: pose-crear 0.8s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-teclear .dibujo { animation: pose-teclear 0.45s ease-in-out infinite; }
      .mascota.tiene-pose-extra.pose-caballito .dibujo { animation: pose-caballito 0.9s ease-in-out infinite; }

      @keyframes pose-salto {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        45% { transform: translateY(-28%) rotate(-180deg); }
        90% { transform: translateY(0) rotate(-360deg); }
      }
      @keyframes pose-moto {
        0%, 100% { transform: translate(0, 0) rotate(-2deg); }
        50% { transform: translate(2px, -3px) rotate(1deg); }
      }
      @keyframes pose-beber {
        0%, 100% { transform: rotate(0deg) scale(1); }
        50% { transform: rotate(-6deg) scale(1.03, 0.98); }
      }
      @keyframes pose-ola {
        0%, 100% { transform: translateY(0) rotate(-4deg); }
        50% { transform: translateY(-6%) rotate(4deg); }
      }
      @keyframes pose-pensar {
        0%, 100% { transform: rotate(-3deg); }
        50% { transform: rotate(4deg) translateY(-2%); }
      }
      @keyframes pose-crear {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        50% { transform: translateY(-5%) rotate(-4deg); }
      }
      @keyframes pose-teclear {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-4px) scale(1.02, 0.98); }
      }
      @keyframes pose-caballito {
        0%, 100% { transform: translateY(0) rotate(0deg); }
        40% { transform: translateY(-14%) rotate(-14deg); }
        70% { transform: translateY(-6%) rotate(-8deg); }
      }

      .poses .nota { font-size: .85rem; color: var(--tinta-suave); margin: .35rem 0; }
      .poses .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .poses .cuadricula {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: .6rem;
      }
      .poses .tarjeta {
        display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px;
        border-radius: 12px; border: 2px solid var(--borde); background: var(--superficie);
      }
      .poses .tarjeta img { width: 72px; height: 72px; object-fit: contain; pointer-events: none; }
      .poses .tarjeta span { font-size: .8rem; text-align: center; }
    `;
    document.head.append(estilo);

    // ── Imagen superpuesta en .dibujo (no modifica mascota.js) ──────────────
    const dibujo = M.elemento.querySelector(".dibujo");
    const imgExtra = document.createElement("img");
    imgExtra.className = "pose-extra";
    imgExtra.alt = "";
    imgExtra.draggable = false;
    if (dibujo) dibujo.append(imgExtra);

    const clasesAnimacion = reglas.POSES.map((p) => `pose-${p.animacion}`);

    function quitarPose() {
      clearTimeout(temporizadorPose);
      temporizadorPose = null;
      const presentes = ["tiene-pose-extra", ...clasesAnimacion].filter((c) => M.elemento.classList.contains(c));
      if (presentes.length) M.elemento.classList.remove(...presentes);
    }

    function mostrarPose(id, msPersonalizado) {
      if (!dibujo || M.estaDormida() || M.elemento.classList.contains("esta-arrastrada")) return false;
      const pose = reglas.posePorId(id);
      const ruta = pose && extras[pose.id];
      if (!pose || !ruta) return false;

      clearTimeout(temporizadorPose);
      temporizadorPose = null;
      const claseNueva = `pose-${pose.animacion}`;
      const sobran = clasesAnimacion.filter((c) => c !== claseNueva && M.elemento.classList.contains(c));
      if (sobran.length) M.elemento.classList.remove(...sobran);
      if (imgExtra.getAttribute("src") !== ruta) imgExtra.src = ruta;
      if (!M.elemento.classList.contains("tiene-pose-extra")) M.elemento.classList.add("tiene-pose-extra");
      if (!M.elemento.classList.contains(claseNueva)) M.elemento.classList.add(claseNueva);
      ultimaPose = pose.id;

      const ms = msPersonalizado === 0 ? 0 : msPersonalizado || pose.duracion;
      if (ms > 0) temporizadorPose = setTimeout(quitarPose, ms);
      return true;
    }

    // Si duermen o arrastran a la mascota, se quita la pose extra sin MutationObserver en M.elemento.
    M.en("duerme", quitarPose);
    M.elemento.addEventListener("pointermove", () => {
      if (M.elemento.classList.contains("tiene-pose-extra") && M.elemento.classList.contains("esta-arrastrada")) {
        quitarPose();
      }
    }, { passive: true });

    // ── Panel para cargar la hoja 5×3 y probar los 8 stickers ───────────────
    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Poses 8–15 animadas");
    panel.cuerpo.classList.add("poses");

    const estadoTexto = crear("p", { className: "nota" });
    const inputHoja = crear("input", { type: "file", accept: "image/*", hidden: true });
    const btnCargar = crear("button", { type: "button", textContent: "🖼️ Cargar hoja de 15 stickers" });
    const btnQuitar = crear("button", { type: "button", textContent: "🗑️ Borrar" });
    const checkEsp = crear("input", { type: "checkbox", checked: Boolean(espontaneas) });
    const labelEsp = crear("label", { className: "nota" });
    labelEsp.append(checkEsp, " Hacer poses animadas espontáneas");
    const cuadricula = crear("div", { className: "cuadricula" });

    const filaBotones = crear("div", { className: "fila" });
    filaBotones.append(btnCargar, btnQuitar, inputHoja);
    panel.cuerpo.append(estadoTexto, filaBotones, labelEsp, cuadricula);

    M.boton({
      etiqueta: "🦈 Poses",
      titulo: "Stickers 8 a 15 animados",
      alPulsar: () => panel.alternar(),
    });

    function pintarPanel() {
      const total = reglas.contarCargadas(extras);
      estadoTexto.textContent = total
        ? `${total} de 8 stickers extra listos. Pulsa cualquiera para animar a ${M.nombre}:`
        : "Sube tu hoja 5×3 de 15 stickers para activar los stickers 8 a 15 con animaciones.";
      btnQuitar.hidden = total === 0;
      cuadricula.replaceChildren();
      for (const pose of reglas.POSES) {
        const ruta = extras[pose.id];
        const b = crear("button", { type: "button", className: "tarjeta", disabled: !ruta });
        if (ruta) {
          const thumb = crear("img", { src: ruta, alt: pose.etiqueta });
          b.append(thumb);
        }
        b.append(crear("span", { textContent: `#${pose.numero} ${pose.etiqueta}` }));
        b.addEventListener("click", () => {
          M.despertar({ silencioso: true });
          mostrarPose(pose.id);
          M.sonar("toque");
        });
        cuadricula.append(b);
      }
    }

    function aLienzo(celda) {
      const l = document.createElement("canvas");
      l.width = celda.ancho;
      l.height = celda.alto;
      l.getContext("2d").putImageData(new ImageData(celda.datos, celda.ancho, celda.alto), 0, 0);
      return l;
    }

    function procesarHoja(imagen) {
      if (!window.Montaje || typeof window.Montaje.recortarHoja !== "function") {
        estadoTexto.textContent = "Falta cargar mascota/montaje.js en index.html antes de funciones/poses.js.";
        M.decir("Agrega mascota/montaje.js en index.html para poder recortar la hoja.");
        return;
      }
      const k = Math.min(1, 2400 / Math.max(imagen.naturalWidth, imagen.naturalHeight));
      const ancho = Math.round(imagen.naturalWidth * k);
      const alto = Math.round(imagen.naturalHeight * k);
      const lienzo = document.createElement("canvas");
      lienzo.width = ancho;
      lienzo.height = alto;
      const ctx = lienzo.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(imagen, 0, 0, ancho, alto);

      const { celdas } = window.Montaje.recortarHoja({
        datos: ctx.getImageData(0, 0, ancho, alto).data,
        ancho,
        alto,
      });

      const base = celdas[0];
      if (!base) {
        estadoTexto.textContent = "No pude recortar la hoja. Asegúrate de subir la imagen 5×3 con fondo blanco.";
        return;
      }

      const cajas = { normal: { ancho: base.ancho, alto: base.alto } };
      const lienzos = {};
      for (const pose of reglas.POSES) {
        const celda = celdas[pose.numero - 1];
        if (!celda) continue;
        lienzos[pose.id] = aLienzo(celda);
        cajas[pose.id] = { ancho: celda.ancho, alto: celda.alto };
      }

      const enc = window.Montaje.encuadre(cajas, { lado: 320 });
      const nuevoMapa = {};
      for (const [id, c] of Object.entries(lienzos)) {
        const p = enc.posiciones[id];
        const out = document.createElement("canvas");
        out.width = enc.ancho;
        out.height = enc.alto;
        const octx = out.getContext("2d");
        octx.imageSmoothingQuality = "high";
        octx.drawImage(c, p.x, p.y, p.ancho, p.alto);
        const webp = out.toDataURL("image/webp", 0.85);
        nuevoMapa[id] = webp.startsWith("data:image/webp") ? webp : out.toDataURL("image/png");
      }

      extras = nuevoMapa;
      const guardado = M.guardar("stickers-extra", extras);
      pintarPanel();
      const total = reglas.contarCargadas(extras);
      if (guardado) {
        M.decir(`¡Listo! Activé ${total} stickers extra animados.`);
        mostrarPose("celebrar", 4000);
      } else {
        M.decir("Cargué los stickers para esta sesión, pero el navegador no dejó guardarlos (memoria llena o modo privado).");
      }
    }

    btnCargar.addEventListener("click", () => inputHoja.click());
    inputHoja.addEventListener("change", (e) => {
      const f = e.target.files[0];
      inputHoja.value = "";
      if (!f) return;
      estadoTexto.textContent = "Recortando stickers 8 a 15…";
      const url = URL.createObjectURL(f);
      const im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        setTimeout(() => procesarHoja(im), 30);
      };
      im.onerror = () => {
        URL.revokeObjectURL(url);
        estadoTexto.textContent = "No pude abrir esa imagen.";
      };
      im.src = url;
    });

    btnQuitar.addEventListener("click", () => {
      quitarPose();
      extras = {};
      M.guardar("stickers-extra", {});
      pintarPanel();
      M.decir("Stickers extra borrados.");
    });

    checkEsp.addEventListener("change", () => {
      espontaneas = checkEsp.checked;
      M.guardar("poses-espontaneas", espontaneas);
      programarEspontanea();
    });

    // ── Disparadores automáticos ────────────────────────────────────────────
    M.en("pomodoro:fin", () => mostrarPose("celebrar", 5500));
    M.en("agenda:alarma", () => mostrarPose("moto", 7000));
    M.en("agenda:hecha", () => mostrarPose("salto", 3200));
    M.en("agenda:nueva", () => mostrarPose("moto", 2800));
    M.en("checklist:hecha", () => mostrarPose("salto", 2800));
    M.en("checklist:todasHechas", () => mostrarPose("celebrar", 5500));
    M.en("mindfulness:pausa", () => mostrarPose("playa", 4500));
    M.en("mindfulness:gratitud", () => mostrarPose("salto", 2800));
    M.en("pose:mostrar", (dato) => dato && mostrarPose(dato.id, dato.ms));
    M.en("pose:aleatoria", () => {
      const disponibles = reglas.POSES.map((p) => p.id).filter((id) => Boolean(extras[id]));
      const elegida = reglas.poseAleatoria(disponibles, ultimaPose);
      if (elegida) {
        M.despertar({ silencioso: true });
        mostrarPose(elegida, 4200);
      }
    });
    let musicaAntes = false;
    M.en("musica:estado", (dato) => {
      const sonando = Boolean(dato && dato.sonando);
      if (sonando && !musicaAntes) mostrarPose("playa", 4500);
      musicaAntes = sonando;
    });

    M.en("dice", (texto) => {
      if (M.elemento.classList.contains("esta-concentrada")) return;
      const id = reglas.detectarPose(texto);
      if (id) mostrarPose(id);
    });

    // Doble toque rápido → su manía (salto hacia atrás, sticker #8).
    M.en("toque", () => {
      const ahora = Date.now();
      if (ahora - ultimoToque < 1200) mostrarPose("salto", 2800);
      ultimoToque = ahora;
    });

    // Si existe el panel de Conversar (Groq), muestra el sticker #14 (Laptop IA)
    // mientras está pensando la respuesta.
    const listaChat = document.querySelector("#paneles .conversar .mensajes");
    if (listaChat) {
      new MutationObserver(() => {
        const pensando = listaChat.querySelector(".pensando");
        if (pensando) {
          if (!M.elemento.classList.contains("pose-teclear")) mostrarPose("ia", 0);
        } else if (M.elemento.classList.contains("pose-teclear") && temporizadorPose === null) {
          quitarPose();
        }
      }).observe(listaChat, { childList: true });
    }

    // Poses espontáneas cada 2 a 4 minutos si está despierta y libre.
    function programarEspontanea() {
      clearTimeout(temporizadorOcio);
      if (!espontaneas) return;
      const espera = Math.round((120 + Math.random() * 120) * 1000);
      temporizadorOcio = setTimeout(() => {
        const disponibles = reglas.POSES.map((p) => p.id).filter((id) => Boolean(extras[id]));
        const visible = !document.hidden || document.body.classList.contains("mascota-flotando");
        if (
          disponibles.length &&
          visible &&
          !M.estaDormida() &&
          !M.elemento.classList.contains("esta-concentrada") &&
          !M.elemento.classList.contains("tiene-pose-extra")
        ) {
          const elegida = reglas.poseAleatoria(disponibles, ultimaPose);
          if (elegida) mostrarPose(elegida, 4200);
        }
        programarEspontanea();
      }, espera);
    }

    pintarPanel();
    programarEspontanea();
  },
});
