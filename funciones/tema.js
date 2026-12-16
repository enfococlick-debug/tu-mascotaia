/*
 * Tema moderno para Sharkie (funciones/tema.js):
 *
 * - Convierte la barra de botones en un dock moderno y amigable con íconos
 *   vectoriales SVG (estilo Lucide), bordes suaves y estilo vidrio esmerilado.
 * - Mantiene las etiquetas dinámicas (temperatura, estrellas ✨, progreso del
 *   checklist, música sonando, etc.) con insignias limpias.
 * - Mantiene sólo un panel abierto a la vez para que la pantalla nunca se
 *   llene ni se encime sobre Sharkie.
 */
Mascota.agregarFuncion({
  nombre: "tema",

  iniciar(M) {
    const SVG_NS = "http://www.w3.org/2000/svg";

    // Íconos vectoriales minimalistas (estilo Lucide, 24x24, stroke 1.9)
    const ICONOS = {
      dormir: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
      despertar: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
      sonido: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
      silencio: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
      charla: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      foco: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5"/><path d="M9 2h6"/>',
      flotar: '<rect x="3" y="3" width="18" height="18" rx="3"/><rect x="12" y="12" width="7" height="6" rx="1.5"/>',
      conversar: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
      memoria: '<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/>',
      checklist: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m9 12 2 2 4-4"/>',
      calma: '<path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 17c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/><path d="M2 7c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
      premiar: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
      agenda: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
      musica: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
      clima: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
      notas: '<path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9Z"/><path d="M15 3v6h6"/><path d="M8 13h8M8 17h5"/>',
      recetas: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
      divisas: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
      mercados: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
      traducir: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
      poses: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    };

    const ESTILO = document.createElement("style");
    ESTILO.textContent = `
      :root {
        --vidrio: rgba(255, 255, 255, 0.8);
        --vidrio-fuerte: rgba(255, 255, 255, 0.9);
        --vidrio-borde: rgba(15, 23, 42, 0.12);
        --sombra-suave: 0 12px 34px rgba(15, 23, 42, 0.14), 0 2px 8px rgba(15, 23, 42, 0.08);
        --acento: #0ea5e9;
        font-family: "Segoe UI Variable", "Segoe UI", ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --vidrio: rgba(20, 29, 38, 0.78);
          --vidrio-fuerte: rgba(20, 29, 38, 0.9);
          --vidrio-borde: rgba(255, 255, 255, 0.15);
          --sombra-suave: 0 16px 40px rgba(0, 0, 0, 0.42), 0 2px 10px rgba(0, 0, 0, 0.25);
          --acento: #38bdf8;
        }
      }

      /* Barras de desplazamiento delgadas y modernas (clave en Windows Chrome/Edge) */
      * {
        scrollbar-width: thin;
        scrollbar-color: rgba(148, 163, 184, 0.45) transparent;
      }
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.42);
        border-radius: 999px;
      }
      ::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.68); }

      /* Evita opciones blancas ilegibles en <select> de Windows en modo oscuro */
      select option {
        background-color: var(--superficie);
        color: var(--tinta);
      }

      /* Animación feliz mejorada estilo Pixar 3D (squash & stretch + perspectiva suave) */
      .mascota.esta-feliz .dibujo {
        animation: feliz-pixar-3d 1.15s cubic-bezier(.22,1,.36,1) !important;
      }
      @keyframes feliz-pixar-3d {
        0%   { transform: translateY(0) scale(1, 1) rotateY(0deg); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.2)); }
        16%  { transform: translateY(4%) scale(1.09, 0.9) rotateY(-6deg); }
        42%  { transform: translateY(-15%) scale(0.95, 1.07) rotateY(12deg) rotateZ(-3deg); filter: drop-shadow(0 16px 22px rgba(56,189,248,0.34)); }
        66%  { transform: translateY(-4%) scale(1.03, 0.97) rotateY(-9deg) rotateZ(2.5deg); }
        84%  { transform: translateY(2%) scale(1.04, 0.96) rotateY(3deg); }
        100% { transform: translateY(0) scale(1, 1) rotateY(0deg); filter: drop-shadow(0 6px 10px rgba(0,0,0,0.2)); }
      }

      /* Burbuja moderna estilo vidrio */
      .burbuja {
        background: var(--vidrio-fuerte) !important;
        backdrop-filter: blur(18px) saturate(160%);
        -webkit-backdrop-filter: blur(18px) saturate(160%);
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 18px !important;
        box-shadow: var(--sombra-suave);
        padding: 0.62em 0.95em !important;
        font-size: 0.92rem !important;
        font-weight: 500;
      }
      .burbuja::after { border-top-color: var(--vidrio-fuerte) !important; }
      .burbuja.abajo::after { border-top-color: transparent !important; border-bottom-color: var(--vidrio-fuerte) !important; }

      /* Tarjetas de paneles estilo macOS glass */
      #paneles {
        width: min(350px, calc(100vw - 24px));
      }
      .panel {
        background: var(--vidrio-fuerte) !important;
        backdrop-filter: blur(22px) saturate(170%);
        -webkit-backdrop-filter: blur(22px) saturate(170%);
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 22px !important;
        padding: 14px 16px !important;
        box-shadow: var(--sombra-suave);
      }
      .panel header {
        padding-bottom: 8px;
        margin-bottom: 6px;
        border-bottom: 1px solid var(--vidrio-borde);
      }
      .panel h2 { font-size: 1rem; font-weight: 700; letter-spacing: -0.01em; }
      .panel .cerrar {
        width: 28px; height: 28px; padding: 0 !important; display: grid; place-items: center;
        border-radius: 999px !important; border: 1px solid var(--vidrio-borde) !important;
        background: rgba(127, 145, 165, 0.14) !important; font-size: 0.85rem !important;
      }
      .panel button {
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 12px !important;
        background: rgba(127, 145, 165, 0.13) !important;
        transition: transform .15s ease, background .15s ease, border-color .15s ease;
      }
      .panel button:hover:not(:disabled) {
        background: rgba(56, 189, 248, 0.2) !important;
        border-color: rgba(56, 189, 248, 0.45) !important;
        transform: translateY(-1px);
      }
      .panel input[type="text"],
      .panel input[type="password"],
      .panel input[type="datetime-local"],
      .panel select,
      .panel textarea {
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 12px !important;
        background: rgba(127, 145, 165, 0.1) !important;
      }

      /* Dock moderno flotante en #barra */
      #barra {
        display: grid !important;
        grid-template-columns: repeat(auto-fit, minmax(74px, 1fr));
        gap: 7px !important;
        width: min(680px, calc(100vw - 24px));
        padding: 10px !important;
        border-radius: 22px;
        background: var(--vidrio);
        backdrop-filter: blur(22px) saturate(170%);
        -webkit-backdrop-filter: blur(22px) saturate(170%);
        border: 1px solid var(--vidrio-borde);
        box-shadow: var(--sombra-suave);
      }

      #barra button[hidden] { display: none !important; }
      #barra button.btn-moderno {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        min-height: 54px;
        padding: 7px 6px !important;
        border-radius: 14px !important;
        border: 1px solid transparent !important;
        background: rgba(127, 145, 165, 0.1) !important;
        color: var(--tinta);
        font-size: 0.75rem !important;
        font-weight: 600;
        line-height: 1.1;
        transition: transform .16s cubic-bezier(.2,.8,.2,1), background .16s ease, border-color .16s ease, box-shadow .16s ease;
      }
      #barra button.btn-moderno:hover {
        transform: translateY(-2px);
        background: rgba(56, 189, 248, 0.18) !important;
        border-color: rgba(56, 189, 248, 0.35) !important;
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.16);
      }
      #barra button.btn-moderno:active { transform: translateY(0) scale(0.97); }

      #barra button.btn-moderno .ico-svg {
        width: 20px; height: 20px; flex: 0 0 auto;
        color: var(--ico-color, var(--acento));
        stroke: currentColor; fill: none; stroke-width: 1.9;
        stroke-linecap: round; stroke-linejoin: round;
      }
      #barra button.btn-moderno .lbl {
        max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }
      #barra button.btn-moderno .pill-badge {
        position: absolute; top: 4px; right: 5px;
        padding: 1px 5px; border-radius: 999px;
        font-size: 0.65rem; font-weight: 700;
        background: var(--ico-color, var(--acento)); color: #08131d;
        line-height: 1.25;
      }
      #barra button.btn-moderno[data-cat="alerta"] .pill-badge {
        background: #ef4444; color: #fff;
      }

      /* Ajuste cómodo para portátiles Windows (escala 125%/150% o ventanas angostas) */
      @media (max-height: 700px) {
        :root { --tam: 152px; }
        #paneles { max-height: calc(100vh - 150px); }
        #barra { padding: 8px !important; gap: 5px !important; bottom: 10px; }
        #barra button.btn-moderno { min-height: 46px; padding: 5px 4px !important; font-size: 0.72rem !important; }
      }
      @media (max-width: 680px) {
        #barra { grid-template-columns: repeat(4, minmax(0, 1fr)); width: calc(100vw - 16px); }
        #paneles { right: 8px; top: 8px; width: calc(100vw - 16px); }
      }
    `;
    document.head.append(ESTILO);

    function crearSvg(nombre) {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", "ico-svg");
      // Solo usa constantes SVG estáticas internas (nunca texto del usuario).
      svg.innerHTML = ICONOS[nombre] || ICONOS.poses;
      return svg;
    }

    function describirBoton(textoRaw) {
      const t = String(textoRaw || "").trim();
      const parentesis = /\(([^)]+)\)/.exec(t);
      const badge = parentesis ? parentesis[1].trim() : "";

      if (/Despertar/i.test(t)) return { ico: "despertar", lbl: "Despertar", color: "#fbbf24", badge: "" };
      if (/Dormir/i.test(t)) return { ico: "dormir", lbl: "Dormir", color: "#a78bfa", badge: "" };
      if (/Sin sonido/i.test(t)) return { ico: "silencio", lbl: "Silencio", color: "#94a3b8", badge: "" };
      if (/Con sonido/i.test(t)) return { ico: "sonido", lbl: "Sonido", color: "#38bdf8", badge: "" };
      if (/Charla/i.test(t)) {
        const niv = t.split(":")[1] ? t.split(":")[1].trim() : "";
        return { ico: "charla", lbl: "Charla", color: "#60a5fa", badge: niv };
      }
      if (/Detener pomodoro/i.test(t)) return { ico: "foco", lbl: "Parar", color: "#f87171", badge: "ON" };
      if (/Concentrarme/i.test(t)) return { ico: "foco", lbl: "Foco", color: "#fb7185", badge: "25m" };
      if (/Traer de vuelta/i.test(t)) return { ico: "flotar", lbl: "Volver", color: "#38bdf8", badge: "" };
      if (/Flotar/i.test(t)) return { ico: "flotar", lbl: "Flotar", color: "#38bdf8", badge: "" };
      if (/Conversar/i.test(t)) return { ico: "conversar", lbl: "Chat IA", color: "#38bdf8", badge };
      if (/Memoria/i.test(t)) return { ico: "memoria", lbl: "Memoria", color: "#c084fc", badge };
      if (/Checklist/i.test(t)) return { ico: "checklist", lbl: "Tareas", color: "#34d399", badge };
      if (/Notas/i.test(t)) return { ico: "notas", lbl: "Notas", color: "#facc15", badge };
      if (/Recetas/i.test(t)) return { ico: "recetas", lbl: "Recetas", color: "#a3e635", badge };
      if (/Divisas/i.test(t)) return { ico: "divisas", lbl: "Divisas", color: "#10b981", badge };
      if (/Mercados/i.test(t)) return { ico: "mercados", lbl: "Mercados", color: "#f59e0b", badge };
      if (/Calma/i.test(t)) return { ico: "calma", lbl: "Calma", color: "#2dd4bf", badge };
      if (/Premiar/i.test(t)) return { ico: "premiar", lbl: "Premiar", color: "#fbbf24", badge };
      if (/Cita ahora/i.test(t)) return { ico: "agenda", lbl: "¡Cita!", color: "#f87171", badge: "!", cat: "alerta" };
      if (/Agenda/i.test(t)) return { ico: "agenda", lbl: "Agenda", color: "#fb923c", badge };
      if (/Sonando/i.test(t)) return { ico: "musica", lbl: "Música", color: "#f472b6", badge: "▶" };
      if (/Música/i.test(t)) return { ico: "musica", lbl: "Música", color: "#f472b6", badge };
      if (/°C|Clima/i.test(t)) {
        const temp = /(-?\d+°C)/.exec(t);
        return { ico: "clima", lbl: "Clima", color: "#60a5fa", badge: temp ? temp[1] : "" };
      }
      if (/Traducir/i.test(t)) return { ico: "traducir", lbl: "Traducir", color: "#818cf8", badge: "EN⇄ES" };
      if (/Poses/i.test(t)) return { ico: "poses", lbl: "Poses", color: "#22d3ee", badge };
      return { ico: "poses", lbl: t.replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/, "").slice(0, 12) || "Más", color: "#38bdf8", badge };
    }

    function estilizarBoton(btn) {
      if (!btn || btn.dataset.temaEditando === "1") return;
      // Leer texto real (si ya fue estilizado, las funciones cambian btn.textContent
      // y reemplazan los nodos internos con texto plano: ahí lo volvemos a vestir).
      if (btn.querySelector(".ico-svg")) return;
      const texto = btn.textContent;
      const d = describirBoton(texto);
      btn.dataset.temaEditando = "1";
      btn.classList.add("btn-moderno");
      btn.style.setProperty("--ico-color", d.color);
      if (d.cat) btn.dataset.cat = d.cat;
      else delete btn.dataset.cat;

      btn.replaceChildren();
      btn.append(crearSvg(d.ico));
      const lbl = document.createElement("span");
      lbl.className = "lbl";
      lbl.textContent = d.lbl;
      btn.append(lbl);
      if (d.badge) {
        const b = document.createElement("span");
        b.className = "pill-badge";
        b.textContent = d.badge;
        btn.append(b);
      }
      delete btn.dataset.temaEditando;
    }

    const barra = document.getElementById("barra");
    if (barra) {
      for (const b of barra.querySelectorAll("button")) estilizarBoton(b);
      new MutationObserver(() => {
        for (const b of barra.querySelectorAll("button")) estilizarBoton(b);
      }).observe(barra, { childList: true, subtree: true, characterData: true });
    }

    // Mantener sólo un panel abierto a la vez para evitar desorden en pantalla.
    const paneles = document.getElementById("paneles");
    if (paneles) {
      let ultimoAbierto = null;
      new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === "attributes" && m.attributeName === "hidden" && m.target.classList.contains("panel")) {
            const p = m.target;
            if (!p.hidden) {
              if (ultimoAbierto && ultimoAbierto !== p && !ultimoAbierto.hidden) {
                ultimoAbierto.hidden = true;
              }
              ultimoAbierto = p;
            } else if (ultimoAbierto === p) {
              ultimoAbierto = null;
            }
          }
        }
      }).observe(paneles, { attributes: true, attributeFilter: ["hidden"], subtree: true });
    }
  },
});
