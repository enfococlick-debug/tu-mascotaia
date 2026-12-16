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

    normalizarSecuencia(pasos) {
      if (!Array.isArray(pasos)) return [];
      return pasos
        .filter((p) => p && typeof p.id === "string" && (p.id === "feliz" || this.posePorId(p.id)))
        .map((p) => ({
          id: p.id,
          ms: Math.max(350, Math.min(8000, Math.round(Number(p.ms) || 1400))),
        }));
    },
  },

  iniciar(M, reglas) {
    const preCargadas = typeof POSES_EXTRA !== "undefined" && POSES_EXTRA && typeof POSES_EXTRA === "object" ? POSES_EXTRA : {};
    const guardadas = M.leer("stickers-extra", null);
    let extras = reglas.contarCargadas(guardadas) > 0 ? guardadas : { ...preCargadas };
    let espontaneas = M.leer("poses-espontaneas", true);
    let temporizadorPose = null;
    let timersSecuencia = [];
    let temporizadorOcio = null;
    let ultimaPose = null;
    let ultimoToque = 0;

    const estilo = document.createElement("style");
    estilo.textContent = `
      /* Profundidad 3D real y sombra de contacto suave bajo Sharkie */
      .mascota {
        perspective: 720px;
      }
      .mascota .dibujo {
        transform-style: preserve-3d;
        will-change: transform, filter;
      }
      .mascota::after {
        content: "";
        position: absolute;
        left: 50%;
        bottom: -4px;
        width: 68%;
        height: 16px;
        transform: translateX(-50%);
        border-radius: 50%;
        background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.34) 0%, rgba(0, 0, 0, 0.12) 50%, transparent 76%);
        pointer-events: none;
        z-index: -1;
        transition: transform 0.35s ease, opacity 0.35s ease;
      }
      .mascota.esta-arrastrada::after { opacity: 0.18; transform: translateX(-50%) scale(0.72); }
      .mascota.tiene-pose-extra.pose-salto::after { animation: sombra-salto 1.35s cubic-bezier(.22,1,.36,1) infinite; }
      .mascota.tiene-pose-extra.pose-caballito::after { animation: sombra-caballito 1.4s ease-in-out infinite; }

      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > img:not(.pose-extra),
      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > svg { display: none; }
      .mascota .dibujo > img.pose-extra {
        display: none; width: 100%; height: auto; pointer-events: none; -webkit-user-drag: none;
        animation: pose-entrar 0.24s cubic-bezier(.22,1,.36,1);
      }
      .mascota.tiene-pose-extra:not(.esta-arrastrada):not(.esta-dormida) .dibujo > img.pose-extra { display: block; }

      /* Animaciones 3D estilo Pixar: squash & stretch, anticipación y perspectiva (cero giros planos 2D) */
      .mascota.tiene-pose-extra.pose-salto .dibujo {
        animation: pose-salto-3d 1.35s cubic-bezier(.22,1,.36,1) infinite;
      }
      .mascota.tiene-pose-extra.pose-moto .dibujo {
        animation: pose-moto-3d 1.15s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-beber .dibujo {
        animation: pose-beber-3d 1.5s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-ola .dibujo {
        animation: pose-ola-3d 2.4s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-pensar .dibujo {
        animation: pose-pensar-3d 2.1s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-crear .dibujo {
        animation: pose-crear-3d 1.35s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-teclear .dibujo {
        animation: pose-teclear-3d 0.7s ease-in-out infinite;
      }
      .mascota.tiene-pose-extra.pose-caballito .dibujo {
        animation: pose-caballito-3d 1.4s cubic-bezier(.22,1,.36,1) infinite;
      }

      @keyframes pose-entrar {
        0% { opacity: 0.35; transform: scale(0.92); }
        100% { opacity: 1; transform: scale(1); }
      }
      @keyframes sombra-salto {
        0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.9; }
        16% { transform: translateX(-50%) scale(1.12); opacity: 1; }
        52% { transform: translateX(-50%) scale(0.55); opacity: 0.32; }
        84% { transform: translateX(-50%) scale(1.08); opacity: 0.95; }
      }
      @keyframes sombra-caballito {
        0%, 100% { transform: translateX(-50%) scale(1); opacity: 0.9; }
        42% { transform: translateX(-42%) scale(0.76); opacity: 0.55; }
      }

      /* Salto parabólico con profundidad 3D y aterrizaje elástico (sin girar el PNG 360°) */
      @keyframes pose-salto-3d {
        0%   { transform: translateY(0) scale(1, 1) rotateX(0deg) rotateY(0deg); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.22)); }
        16%  { transform: translateY(4%) scale(1.09, 0.89) rotateX(10deg) rotateY(-5deg); }
        48%  { transform: translateY(-22%) scale(0.95, 1.07) rotateX(-14deg) rotateY(12deg) rotateZ(-4deg); filter: drop-shadow(0 18px 20px rgba(56,189,248,0.28)); }
        76%  { transform: translateY(2%) scale(1.06, 0.93) rotateX(6deg) rotateY(-4deg); }
        90%  { transform: translateY(-3%) scale(0.99, 1.02) rotateX(0deg) rotateY(2deg); }
        100% { transform: translateY(0) scale(1, 1) rotateX(0deg) rotateY(0deg); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.22)); }
      }
      /* Moto con guiño: balanceo de suspensión realista + inclinación 3D */
      @keyframes pose-moto-3d {
        0%, 100% { transform: translateY(0) rotateY(-6deg) rotateZ(-1.2deg) scale(1, 1); filter: drop-shadow(0 8px 14px rgba(0,0,0,0.26)); }
        35% { transform: translateY(-3px) rotateY(5deg) rotateZ(1deg) scale(1.01, 0.99); }
        70% { transform: translateY(-1px) rotateY(-3deg) rotateZ(-0.6deg) scale(1.015, 0.985); }
      }
      /* Beber agua: inclinación suave con volumen 3D */
      @keyframes pose-beber-3d {
        0%, 100% { transform: rotateY(0deg) rotateZ(0deg) scale(1, 1); }
        45% { transform: rotateY(-10deg) rotateZ(-5deg) translateY(-3px) scale(0.98, 1.03); }
      }
      /* Moto y mojito playero: mecido suave en perspectiva 3D + halo tropical */
      @keyframes pose-ola-3d {
        0%, 100% { transform: translateY(0) rotateY(-9deg) rotateZ(-2.5deg); filter: drop-shadow(0 10px 18px rgba(45,212,191,0.22)); }
        50% { transform: translateY(-7px) rotateY(9deg) rotateZ(2.5deg); filter: drop-shadow(0 14px 22px rgba(56,189,248,0.28)); }
      }
      /* Pensar cuentas: giro sutil 3D de cabeza */
      @keyframes pose-pensar-3d {
        0%, 100% { transform: rotateY(-7deg) rotateZ(-2deg); }
        50% { transform: rotateY(8deg) rotateZ(2.5deg) translateY(-3px); }
      }
      /* Diseñar: ritmo creativo elástico */
      @keyframes pose-crear-3d {
        0%, 100% { transform: translateY(0) rotateY(-5deg) scale(1, 1); }
        45% { transform: translateY(-5px) rotateY(7deg) rotateZ(-2deg) scale(0.99, 1.02); }
      }
      /* Laptop IA: impulso suave concentrado */
      @keyframes pose-teclear-3d {
        0%, 100% { transform: translateY(0) rotateX(0deg) scale(1, 1); filter: drop-shadow(0 8px 16px rgba(56,189,248,0.22)); }
        50% { transform: translateY(-3px) rotateX(5deg) scale(1.015, 0.985); filter: drop-shadow(0 10px 20px rgba(129,140,248,0.32)); }
      }
      /* Caballito en moto: anticipación -> elevación con profundidad 3D -> aterrizaje amortiguado */
      @keyframes pose-caballito-3d {
        0%   { transform: translateY(0) rotateY(0deg) rotateZ(0deg) scale(1, 1); filter: drop-shadow(0 8px 14px rgba(0,0,0,0.26)); }
        18%  { transform: translateY(3px) rotateY(-4deg) rotateZ(2deg) scale(1.04, 0.95); }
        48%  { transform: translateY(-14px) rotateY(-12deg) rotateZ(-9deg) scale(0.98, 1.03); filter: drop-shadow(0 18px 22px rgba(251,191,36,0.3)); }
        74%  { transform: translateY(-8px) rotateY(-8deg) rotateZ(-6deg) scale(1, 1.01); }
        90%  { transform: translateY(2px) rotateY(2deg) rotateZ(1deg) scale(1.03, 0.97); }
        100% { transform: translateY(0) rotateY(0deg) rotateZ(0deg) scale(1, 1); filter: drop-shadow(0 8px 14px rgba(0,0,0,0.26)); }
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

    function limpiarSecuencia() {
      for (const t of timersSecuencia) clearTimeout(t);
      timersSecuencia = [];
    }

    function quitarPose() {
      limpiarSecuencia();
      clearTimeout(temporizadorPose);
      temporizadorPose = null;
      const presentes = ["tiene-pose-extra", ...clasesAnimacion].filter((c) => M.elemento.classList.contains(c));
      if (presentes.length) M.elemento.classList.remove(...presentes);
    }

    function mostrarPose(id, msPersonalizado, desdeSecuencia = false) {
      if (!dibujo || M.estaDormida() || M.elemento.classList.contains("esta-arrastrada")) return false;
      if (!desdeSecuencia) limpiarSecuencia();
      if (id === "feliz") {
        clearTimeout(temporizadorPose);
        temporizadorPose = null;
        const presentes = ["tiene-pose-extra", ...clasesAnimacion].filter((c) => M.elemento.classList.contains(c));
        if (presentes.length) M.elemento.classList.remove(...presentes);
        M.reaccionar("feliz", msPersonalizado || 1200);
        return true;
      }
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

    // Coreografía multi-pose: encadena 2 o 3 poses 3D fluidas (ej. feliz -> salto -> moto guiño)
    function reproducirSecuencia(pasosRaw) {
      const pasos = reglas.normalizarSecuencia(pasosRaw);
      if (!pasos.length || M.estaDormida() || M.elemento.classList.contains("esta-arrastrada")) return false;
      limpiarSecuencia();
      let acumulado = 0;
      pasos.forEach((paso, idx) => {
        const esFinal = idx === pasos.length - 1;
        const t = setTimeout(() => {
          mostrarPose(paso.id, esFinal ? paso.ms : paso.ms + 80, true);
        }, acumulado);
        timersSecuencia.push(t);
        acumulado += paso.ms;
      });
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

    // Las 15 poses 3D siguen activas automáticamente en reacciones, premios y charlas,
    // pero mantenemos su botón oculto en la barra para dejar el menú limpio.
    const btnPoses = M.boton({
      etiqueta: "🦈 Poses",
      titulo: "Stickers 8 a 15 animados",
      alPulsar: () => panel.alternar(),
    });
    btnPoses.hidden = true;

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
    M.en("pomodoro:fin", () => reproducirSecuencia([{ id: "feliz", ms: 900 }, { id: "celebrar", ms: 3800 }]));
    M.en("agenda:alarma", () => mostrarPose("moto", 7000));
    M.en("agenda:hecha", () => reproducirSecuencia([{ id: "feliz", ms: 700 }, { id: "salto", ms: 1600 }, { id: "moto", ms: 1500 }]));
    M.en("agenda:nueva", () => mostrarPose("moto", 2800));
    M.en("checklist:hecha", () => reproducirSecuencia([{ id: "feliz", ms: 650 }, { id: "salto", ms: 1450 }]));
    M.en("checklist:todasHechas", () => reproducirSecuencia([{ id: "feliz", ms: 750 }, { id: "moto", ms: 1100 }, { id: "celebrar", ms: 3400 }]));
    M.en("mindfulness:pausa", () => mostrarPose("playa", 4500));
    M.en("mindfulness:gratitud", () => reproducirSecuencia([{ id: "feliz", ms: 900 }, { id: "playa", ms: 2400 }]));
    M.en("pose:mostrar", (dato) => dato && mostrarPose(dato.id, dato.ms));
    M.en("pose:secuencia", (pasos) => reproducirSecuencia(pasos));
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
