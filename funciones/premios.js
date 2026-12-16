/*
 * Premios y cariño para Sharkie (🍹 Premiar):
 *
 * - Ganas estrellas de buena vibra (✨) cada vez que completas una buena acción
 *   (tachar tareas, terminar un Pomodoro, agradecer, hacer una pausa consciente
 *   o cumplir una cita).
 * - Úsalas para consentir a Sharkie con pescado fresco (🐟), mojito playero (🍹),
 *   un paseo en moto (🏍️) o una caricia gratis en la aleta (🤗).
 * - El vínculo sólo sube (cero castigos ni culpa): la idea es cogerle cariño y
 *   celebrar juntos cada paso del día.
 */
Mascota.agregarFuncion({
  nombre: "premios",

  reglas: {
    PREMIOS: [
      {
        id: "caricia",
        icono: "🤗",
        nombre: "Caricia en la aleta",
        costo: 0,
        carino: 3,
        colorChispa: "#38bdf8",
        secuencia: [{ id: "feliz", ms: 1350 }, { id: "moto", ms: 1450 }],
        frases: [
          "¡Ayyy, justo detrás de la aleta! Gracias por el cariño, crack.",
          "¡Qué buena vibra! Me encanta acompañarte hoy.",
        ],
      },
      {
        id: "pescado",
        icono: "🐟",
        nombre: "Pescado fresco",
        costo: 1,
        carino: 10,
        colorChispa: "#34d399",
        secuencia: [{ id: "feliz", ms: 750 }, { id: "salto", ms: 1550 }, { id: "moto", ms: 1600 }],
        frases: [
          "¡Ñam! ¡El mejor pescado del océano! ¡Salto atrás por ti!",
          "¡Delicioso! Con este pescado tengo aletas para todo el día.",
        ],
      },
      {
        id: "mojito",
        icono: "🍹",
        nombre: "Mojito playero",
        costo: 2,
        carino: 18,
        colorChispa: "#2dd4bf",
        secuencia: [{ id: "feliz", ms: 700 }, { id: "playa", ms: 3400 }],
        frases: [
          "¡Salud! Menta, limón y pura buena vibra contigo.",
          "¡Brindo por lo bien que lo estás haciendo hoy, jefe!",
        ],
      },
      {
        id: "moto",
        icono: "🏍️",
        nombre: "Paseo en moto",
        costo: 3,
        carino: 28,
        colorChispa: "#fbbf24",
        secuencia: [{ id: "moto", ms: 950 }, { id: "celebrar", ms: 3250 }],
        frases: [
          "¡Vrum vrum! ¡Caballito en moto de pura felicidad contigo!",
          "¡Nada como rodar juntos después de avanzar en tus metas!",
        ],
      },
    ],

    NIVELES: [
      { nivel: 1, min: 0, titulo: "🌊 Conociéndonos" },
      { nivel: 2, min: 25, titulo: "🤙 Buenos panas" },
      { nivel: 3, min: 60, titulo: "🏄 Cómplices de olas" },
      { nivel: 4, min: 120, titulo: "🏍️ Dúo imparable" },
      { nivel: 5, min: 200, titulo: "💙 Mejores amigos" },
    ],

    estadoInicial() {
      return {
        estrellas: 5, // Bienvenida para poder consentir a Sharkie desde el inicio
        carino: 0,
        conteo: { caricia: 0, pescado: 0, mojito: 0, moto: 0 },
      };
    },

    normalizarEstado(raw) {
      const base = this.estadoInicial();
      if (!raw || typeof raw !== "object") return base;
      return {
        estrellas: Math.max(0, Math.floor(Number(raw.estrellas ?? base.estrellas) || 0)),
        carino: Math.max(0, Math.floor(Number(raw.carino ?? 0) || 0)),
        conteo: {
          caricia: Math.max(0, Math.floor(Number(raw.conteo && raw.conteo.caricia) || 0)),
          pescado: Math.max(0, Math.floor(Number(raw.conteo && raw.conteo.pescado) || 0)),
          mojito: Math.max(0, Math.floor(Number(raw.conteo && raw.conteo.mojito) || 0)),
          moto: Math.max(0, Math.floor(Number(raw.conteo && raw.conteo.moto) || 0)),
        },
      };
    },

    nivelDeCarino(carino) {
      const puntos = Math.max(0, Number(carino) || 0);
      let actual = this.NIVELES[0];
      let siguiente = this.NIVELES[1] || null;
      for (let i = 0; i < this.NIVELES.length; i++) {
        if (puntos >= this.NIVELES[i].min) {
          actual = this.NIVELES[i];
          siguiente = this.NIVELES[i + 1] || null;
        }
      }
      const progreso = siguiente
        ? Math.min(100, Math.round(((puntos - actual.min) / (siguiente.min - actual.min)) * 100))
        : 100;
      return { ...actual, siguiente, progreso, faltan: siguiente ? siguiente.min - puntos : 0 };
    },

    ganarEstrellas(estado, cantidad) {
      const e = this.normalizarEstado(estado);
      const suma = Math.max(0, Math.floor(Number(cantidad) || 0));
      return { ...e, estrellas: e.estrellas + suma };
    },

    darPremio(estado, idPremio) {
      const e = this.normalizarEstado(estado);
      const premio = this.PREMIOS.find((p) => p.id === idPremio);
      if (!premio) return { ok: false, motivo: "desconocido", estado: e };
      if (e.estrellas < premio.costo) return { ok: false, motivo: "sin-estrellas", premio, estado: e };
      const antes = this.nivelDeCarino(e.carino).nivel;
      const nuevo = {
        estrellas: e.estrellas - premio.costo,
        carino: e.carino + premio.carino,
        conteo: { ...e.conteo, [premio.id]: (e.conteo[premio.id] || 0) + 1 },
      };
      const despues = this.nivelDeCarino(nuevo.carino);
      return {
        ok: true,
        premio,
        estado: nuevo,
        subioNivel: despues.nivel > antes,
        nivelInfo: despues,
      };
    },
  },

  iniciar(M, reglas) {
    let estado = reglas.normalizarEstado(M.leer("premios-estado", null));

    const estilo = document.createElement("style");
    estilo.textContent = `
      .premios .nota { font-size: .84rem; color: var(--tinta-suave); margin: .35rem 0; }
      .premios .tarjeta {
        border: 2px solid var(--borde); border-radius: 14px; padding: .6rem .75rem;
        background: var(--fondo);
      }
      .premios .encabezado-nivel { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 700; }
      .premios .barra-vinculo {
        height: 10px; border-radius: 999px; background: rgba(127, 150, 170, 0.25); overflow: hidden; margin-top: .35rem;
      }
      .premios .barra-vinculo > span {
        display: block; height: 100%; border-radius: 999px; background: #f59e0b; transition: width .3s ease;
      }
      .premios .grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: .6rem;
      }
      .premios .btn-premio {
        display: flex; flex-direction: column; align-items: center; gap: 3px;
        padding: .55rem .45rem; border-radius: 14px; text-align: center;
      }
      .premios .btn-premio .ico { font-size: 1.55rem; line-height: 1.1; }
      .premios .btn-premio .nom { font-weight: 700; font-size: .88rem; }
      .premios .btn-premio .meta { font-size: .78rem; color: var(--tinta-suave); }
      .premios .resumen-premios { font-size: .82rem; color: var(--tinta-suave); margin-top: .55rem; text-align: center; }

      .mascota .chispa-svg {
        position: absolute;
        left: 50%;
        top: 32%;
        width: 18px;
        height: 18px;
        pointer-events: none;
        filter: drop-shadow(0 0 8px currentColor);
        animation: chispa-volar 1.15s cubic-bezier(.16,1,.3,1) var(--delay, 0s) forwards;
        opacity: 0;
      }
      .mascota .pill-carino {
        position: absolute;
        left: 50%;
        top: 6%;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 0.78rem;
        font-weight: 800;
        letter-spacing: 0.01em;
        background: rgba(15, 23, 42, 0.82);
        color: #f8fafc;
        border: 1px solid rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(10px);
        pointer-events: none;
        white-space: nowrap;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);
        animation: pill-subir 1.45s cubic-bezier(.22,1,.36,1) forwards;
      }
      @keyframes chispa-volar {
        0% { transform: translate(-50%, 0) scale(0.3) rotate(0deg); opacity: 0; }
        20% { opacity: 1; }
        100% { transform: translate(calc(-50% + var(--dx, 0px)), var(--dy, -65px)) scale(1.15) rotate(45deg); opacity: 0; }
      }
      @keyframes pill-subir {
        0% { transform: translate(-50%, 10px) scale(0.8); opacity: 0; }
        18% { transform: translate(-50%, -4px) scale(1.04); opacity: 1; }
        78% { transform: translate(-50%, -22px) scale(1); opacity: 1; }
        100% { transform: translate(-50%, -34px) scale(0.95); opacity: 0; }
      }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel(`Consentir a ${M.nombre}`);
    panel.cuerpo.classList.add("premios");

    const tarjetaNivel = crear("div", { className: "tarjeta" });
    const filaNivel = crear("div", { className: "encabezado-nivel" });
    const tituloNivel = crear("span");
    const badgeEstrellas = crear("span");
    filaNivel.append(tituloNivel, badgeEstrellas);
    const barra = crear("div", { className: "barra-vinculo" });
    const relleno = crear("span");
    barra.append(relleno);
    const textoFaltan = crear("div", { className: "nota" });
    tarjetaNivel.append(filaNivel, barra, textoFaltan);

    const grid = crear("div", { className: "grid" });
    const resumen = crear("p", { className: "resumen-premios" });
    const ayuda = crear("p", {
      className: "nota",
      textContent: "Ganas ✨ automáticamente al tachar tareas (+1), terminar un Pomodoro (+3), agradecer (+2), hacer un ejercicio de calma (+2) o cumplir una cita (+1).",
    });

    panel.cuerpo.append(tarjetaNivel, grid, resumen, ayuda);

    const botonBarra = M.boton({
      etiqueta: "🍹 Premiar",
      titulo: "Dale pescado, mojito o cariño a Sharkie",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) pintar();
      },
    });

    function guardar() {
      M.guardar("premios-estado", estado);
      M.emitir("premios:actualizado", estado);
      pintar();
    }

    function soltarDestellos(color, etiquetaPill) {
      const SVG_NS = "http://www.w3.org/2000/svg";
      const puntos = [
        { dx: -48, dy: -56, delay: "0s" },
        { dx: -22, dy: -78, delay: "0.08s" },
        { dx: 24, dy: -74, delay: "0.05s" },
        { dx: 50, dy: -52, delay: "0.12s" },
        { dx: 0, dy: -86, delay: "0.16s" },
      ];
      for (const p of puntos) {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", "chispa-svg");
        svg.style.color = color || "#38bdf8";
        svg.style.setProperty("--dx", `${p.dx}px`);
        svg.style.setProperty("--dy", `${p.dy}px`);
        svg.style.setProperty("--delay", p.delay);
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", "M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4Z");
        path.setAttribute("fill", "currentColor");
        svg.append(path);
        M.elemento.append(svg);
        setTimeout(() => svg.remove(), 1400);
      }
      if (etiquetaPill) {
        const pill = document.createElement("span");
        pill.className = "pill-carino";
        pill.setAttribute("aria-hidden", "true");
        pill.textContent = etiquetaPill;
        M.elemento.append(pill);
        setTimeout(() => pill.remove(), 1500);
      }
    }

    function dar(idPremio) {
      const res = reglas.darPremio(estado, idPremio);
      if (!res.ok) {
        if (res.motivo === "sin-estrellas") {
          M.decir(`Te faltan ✨ para ${res.premio.nombre}. Tacha una tarea, agradece o haz 1 min de respiración para ganar más.`, { ms: 6000 });
        }
        return;
      }
      estado = res.estado;
      guardar();
      M.despertar({ silencioso: true });
      M.sonar("fin");
      soltarDestellos(res.premio.colorChispa, `${res.premio.icono} +${res.premio.carino} cariño`);
      M.emitir("pose:secuencia", res.premio.secuencia);
      const frase = res.premio.frases[Math.floor(Math.random() * res.premio.frases.length)];
      if (res.subioNivel) {
        M.decir(`🎉 ¡Subimos de vínculo a ${res.nivelInfo.titulo}! ${frase}`, { ms: 8000 });
      } else {
        M.decir(`${res.premio.icono} ${frase}`, { ms: 5500 });
      }
    }

    function premiarAccion(puntos, motivo) {
      estado = reglas.ganarEstrellas(estado, puntos);
      guardar();
      soltarDestellos("#fbbf24", `+${puntos} ✨`);
      if (motivo) {
        M.emitir("premios:ganadas", { puntos, motivo, total: estado.estrellas });
      }
    }

    function pintar() {
      const info = reglas.nivelDeCarino(estado.carino);
      botonBarra.textContent = `🍹 Premiar (${estado.estrellas}✨)`;
      tituloNivel.textContent = `Nv.${info.nivel} · ${info.titulo}`;
      badgeEstrellas.textContent = `✨ ${estado.estrellas}`;
      relleno.style.width = `${info.progreso}%`;
      textoFaltan.textContent = info.siguiente
        ? `Cariño: ${estado.carino} pts · Faltan ${info.faltan} pts para «${info.siguiente.titulo}»`
        : `Cariño: ${estado.carino} pts · ¡Nivel máximo de amistad alcanzado! 💙`;

      grid.replaceChildren();
      for (const p of reglas.PREMIOS) {
        const b = crear("button", {
          type: "button",
          className: "btn-premio",
          disabled: estado.estrellas < p.costo,
        });
        b.append(
          crear("span", { className: "ico", textContent: p.icono }),
          crear("span", { className: "nom", textContent: p.nombre }),
          crear("span", { className: "meta", textContent: `${p.costo === 0 ? "Gratis" : `${p.costo} ✨`} · +${p.carino} 💙` })
        );
        b.addEventListener("click", () => dar(p.id));
        grid.append(b);
      }

      const c = estado.conteo;
      resumen.textContent = `Dados a ${M.nombre}: 🐟 ${c.pescado} · 🍹 ${c.mojito} · 🏍️ ${c.moto} · 🤗 ${c.caricia}`;
    }

    // Recompensas automáticas por buenas acciones del usuario.
    M.en("checklist:hecha", () => premiarAccion(1, "tarea tachada"));
    M.en("checklist:todasHechas", () => premiarAccion(2, "checklist completo"));
    M.en("pomodoro:fin", () => premiarAccion(3, "pomodoro terminado"));
    M.en("mindfulness:gratitud", () => premiarAccion(2, "agradecimiento"));
    M.en("mindfulness:ejercicioFin", () => premiarAccion(2, "ejercicio de calma"));
    M.en("agenda:hecha", () => premiarAccion(1, "cita cumplida"));

    pintar();
  },
});
