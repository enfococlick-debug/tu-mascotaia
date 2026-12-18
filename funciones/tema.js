/*
 * Tema moderno y dinámico para Sharkie (funciones/tema.js):
 *
 * - Convierte la barra de botones en un dock moderno con íconos vectoriales SVG
 *   (estilo Lucide), bordes suaves y vidrio esmerilado.
 * - Unifica TODAS las ventanas emergentes (#paneles .panel) con la misma calidad
 *   visual, dinamismo, micro-animaciones y color por categoría que Divisas y Mercados:
 *   cabeceras con ícono luminoso, barra de acento superior, animación de entrada 3D,
 *   tarjetas de vidrio interactivas, pestañas segmentadas, barras con brillo y
 *   cierre rápido con Escape.
 * - Mantiene sólo un panel abierto a la vez y asegura que el panel quede por encima
 *   del dock para que nunca se corte ni quede tapado.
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
      noticias: '<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/>',
      traducir: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
      poses: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    };

    // Identidad visual de cada ventana emergente (color, degradado, ícono y etiqueta)
    const TEMAS_PANEL = [
      { clase: "conversar", ico: "conversar", pa: "#38bdf8", pa2: "#818cf8", tag: "Groq IA" },
      { clase: "memoria-panel", ico: "memoria", pa: "#c084fc", pa2: "#f472b6", tag: "Memoria" },
      { clase: "checklist", ico: "checklist", pa: "#34d399", pa2: "#0ea5e9", tag: "Hoy" },
      { clase: "notas-panel", ico: "notas", pa: "#facc15", pa2: "#fb923c", tag: "Rápidas" },
      { clase: "calma", ico: "calma", pa: "#2dd4bf", pa2: "#38bdf8", tag: "Zen" },
      { clase: "premios", ico: "premiar", pa: "#fbbf24", pa2: "#fb7185", tag: "Vínculo" },
      { clase: "agenda", ico: "agenda", pa: "#fb923c", pa2: "#f87171", tag: "Alarmas" },
      { clase: "musica", ico: "musica", pa: "#f472b6", pa2: "#c084fc", tag: "Audio" },
      { clase: "clima", ico: "clima", pa: "#60a5fa", pa2: "#22d3ee", tag: "En vivo" },
      { clase: "traductor", ico: "traducir", pa: "#818cf8", pa2: "#38bdf8", tag: "EN⇄ES" },
      { clase: "recetas-panel", ico: "recetas", pa: "#a3e635", pa2: "#22c55e", tag: "Chef" },
      { clase: "divisas", ico: "divisas", pa: "#10b981", pa2: "#0ea5e9", tag: "En vivo" },
      { clase: "mercados", ico: "mercados", pa: "#f59e0b", pa2: "#34d399", tag: "En vivo" },
      { clase: "noticias-panel", ico: "noticias", pa: "#a855f7", pa2: "#38bdf8", tag: "Diario" },
    ];

    const ESTILO = document.createElement("style");
    ESTILO.textContent = `
      :root {
        --vidrio: rgba(255, 255, 255, 0.82);
        --vidrio-fuerte: rgba(255, 255, 255, 0.92);
        --vidrio-borde: rgba(15, 23, 42, 0.12);
        --sombra-suave: 0 14px 36px rgba(15, 23, 42, 0.16), 0 2px 10px rgba(15, 23, 42, 0.08);
        --acento: #0ea5e9;
        font-family: "Segoe UI Variable", "Segoe UI", ui-rounded, "SF Pro Rounded", "Nunito", system-ui, sans-serif;
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --vidrio: rgba(18, 26, 36, 0.8);
          --vidrio-fuerte: rgba(18, 26, 36, 0.92);
          --vidrio-borde: rgba(255, 255, 255, 0.14);
          --sombra-suave: 0 20px 48px rgba(0, 0, 0, 0.48), 0 2px 12px rgba(0, 0, 0, 0.28);
          --acento: #38bdf8;
        }
      }

      /* Barras de desplazamiento delgadas y modernas */
      * {
        scrollbar-width: thin;
        scrollbar-color: rgba(148, 163, 184, 0.42) transparent;
      }
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.38);
        border-radius: 999px;
      }
      ::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.68); }

      select option {
        background-color: var(--superficie);
        color: var(--tinta);
      }

      /* Animación feliz estilo Pixar 3D */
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

      /* ═══════════════════════════════════════════════════════════════════
       * SISTEMA UNIFICADO DE VENTANAS EMERGENTES MODERNAS Y DINÁMICAS
       * ═══════════════════════════════════════════════════════════════════ */
      #paneles {
        width: min(376px, calc(100vw - 24px));
        max-height: calc(100vh - 28px);
        z-index: 30;
        padding-bottom: 4px;
      }
      .panel {
        position: relative;
        overflow: hidden;
        --pa: #38bdf8;
        --pa2: #818cf8;
        background: var(--vidrio-fuerte) !important;
        backdrop-filter: blur(26px) saturate(180%);
        -webkit-backdrop-filter: blur(26px) saturate(180%);
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 24px !important;
        padding: 15px 16px 16px !important;
        box-shadow: var(--sombra-suave), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
      }
      /* Barra superior luminosa con el color temático de cada panel */
      .panel::before {
        content: "";
        position: absolute;
        top: 0; left: 0; right: 0;
        height: 3px;
        background: linear-gradient(90deg, var(--pa), var(--pa2), var(--pa));
        background-size: 200% 100%;
        animation: tema-borde-flujo 6s linear infinite;
        pointer-events: none;
      }
      /* Aura ambiental suave en la cabecera */
      .panel::after {
        content: "";
        position: absolute;
        top: -48px; left: 50%;
        width: 240px; height: 96px;
        transform: translateX(-50%);
        background: radial-gradient(ellipse at center, var(--pa) 0%, transparent 72%);
        opacity: 0.14;
        pointer-events: none;
      }
      @keyframes tema-borde-flujo {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }

      /* Animación 3D elástica al abrir cualquier ventana */
      .panel.panel-entrando {
        animation: panel-abrir .34s cubic-bezier(.22, 1, .36, 1) both;
      }
      @keyframes panel-abrir {
        0% { opacity: 0; transform: translateY(14px) scale(0.96); filter: blur(4px); }
        100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
      }
      @keyframes item-subir {
        from { opacity: 0; transform: translateY(8px) scale(0.985); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @keyframes brillo-suave {
        0%, 62% { transform: translateX(-125%); }
        100% { transform: translateX(135%); }
      }
      @keyframes barra-brillo {
        0% { background-position: 0% 50%; }
        100% { background-position: 200% 50%; }
      }

      /* Cabecera con ícono vectorial luminoso + etiqueta */
      .panel header {
        position: relative;
        z-index: 1;
        padding-bottom: 10px;
        margin-bottom: 10px;
        border-bottom: 1px solid var(--vidrio-borde);
      }
      .panel .panel-tit-wrap {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
      }
      .panel .panel-ico {
        width: 30px; height: 30px; flex: 0 0 auto;
        border-radius: 10px;
        display: grid; place-items: center;
        background: linear-gradient(135deg, var(--pa), var(--pa2));
        color: #07131d;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.22);
      }
      .panel .panel-ico svg {
        width: 16px; height: 16px;
        stroke: currentColor; fill: none; stroke-width: 2.1;
        stroke-linecap: round; stroke-linejoin: round;
      }
      .panel h2 {
        font-size: 0.98rem; font-weight: 800; letter-spacing: -0.015em;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .panel .panel-tag {
        font-size: 0.65rem; font-weight: 800; letter-spacing: 0.02em;
        padding: 2px 7px; border-radius: 999px;
        background: rgba(127, 145, 165, 0.16);
        color: var(--pa);
        border: 1px solid rgba(148, 163, 184, 0.22);
        flex: 0 0 auto;
      }
      .panel .cerrar {
        width: 30px; height: 30px; padding: 0 !important;
        display: grid; place-items: center; flex: 0 0 auto;
        border-radius: 999px !important;
        border: 1px solid var(--vidrio-borde) !important;
        background: rgba(127, 145, 165, 0.14) !important;
        font-size: 0.85rem !important;
        transition: transform .22s cubic-bezier(.22,1,.36,1), background .18s ease !important;
      }
      .panel .cerrar:hover {
        transform: rotate(90deg) scale(1.06) !important;
        background: rgba(239, 68, 68, 0.2) !important;
        border-color: rgba(239, 68, 68, 0.45) !important;
      }

      /* Controles interactivos modernos dentro de TODOS los paneles */
      .panel button {
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 12px !important;
        background: rgba(127, 145, 165, 0.12) !important;
        font-weight: 600;
        transition: transform .18s cubic-bezier(.22,1,.36,1), background .18s ease, border-color .18s ease, box-shadow .18s ease;
      }
      .panel button:hover:not(:disabled) {
        background: rgba(127, 145, 165, 0.22) !important;
        border-color: var(--pa) !important;
        transform: translateY(-1.5px);
        box-shadow: 0 6px 14px rgba(0, 0, 0, 0.14);
      }
      .panel button:active:not(:disabled) {
        transform: translateY(0) scale(0.96);
      }
      .panel button[type="submit"],
      .panel button.primario {
        background: linear-gradient(135deg, var(--pa), var(--pa2)) !important;
        color: #06131d !important;
        border-color: transparent !important;
        font-weight: 800;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.18);
      }
      .panel button[type="submit"]:hover:not(:disabled),
      .panel button.primario:hover:not(:disabled) {
        filter: brightness(1.08);
        transform: translateY(-1.5px);
      }

      .panel input[type="text"],
      .panel input[type="password"],
      .panel input[type="search"],
      .panel input[type="datetime-local"],
      .panel select,
      .panel textarea {
        border: 1px solid var(--vidrio-borde) !important;
        border-radius: 13px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        padding: 8px 11px;
        transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
      }
      .panel input[type="text"]:focus,
      .panel input[type="password"]:focus,
      .panel input[type="search"]:focus,
      .panel input[type="datetime-local"]:focus,
      .panel select:focus,
      .panel textarea:focus {
        outline: none;
        border-color: var(--pa) !important;
        background: rgba(127, 145, 165, 0.15) !important;
        box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.16);
      }
      .panel input[type="range"] {
        accent-color: var(--pa);
        cursor: pointer;
      }
      .panel input[type="checkbox"] {
        accent-color: var(--pa);
        cursor: pointer;
        width: 16px; height: 16px;
      }

      /* Pestañas segmentadas modernas (Calma, Recetas, etc.) */
      .panel .tabs {
        display: flex !important;
        gap: 4px !important;
        padding: 4px !important;
        border-radius: 14px !important;
        background: rgba(127, 145, 165, 0.12) !important;
        border: 1px solid var(--vidrio-borde);
      }
      .panel .tabs button {
        flex: 1 1 auto;
        border: none !important;
        background: transparent !important;
        border-radius: 10px !important;
        font-size: 0.78rem !important;
        font-weight: 700 !important;
        padding: 6px 8px !important;
        box-shadow: none !important;
      }
      .panel .tabs button.activo,
      .panel .tabs button[aria-selected="true"] {
        background: linear-gradient(135deg, var(--pa), var(--pa2)) !important;
        color: #06131d !important;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.2) !important;
      }

      /* ── 1. CHAT IA (.conversar) ─────────────────────────────────────── */
      .panel .conversar .mensajes {
        display: flex; flex-direction: column; gap: 8px;
        padding: 6px 2px;
      }
      .panel .conversar .mensajes li {
        border-radius: 16px !important;
        padding: 9px 12px !important;
        line-height: 1.38;
        animation: item-subir .26s cubic-bezier(.22,1,.36,1) both;
      }
      .panel .conversar .mensajes li.usuario {
        background: linear-gradient(135deg, rgba(56, 189, 248, 0.28), rgba(129, 140, 248, 0.24)) !important;
        border: 1px solid rgba(56, 189, 248, 0.35) !important;
        border-bottom-right-radius: 5px !important;
      }
      .panel .conversar .mensajes li.mascota {
        background: rgba(127, 145, 165, 0.13) !important;
        border: 1px solid var(--vidrio-borde) !important;
        border-left: 3px solid #38bdf8 !important;
        border-bottom-left-radius: 5px !important;
      }
      .panel .conversar .mensajes li.pensando {
        animation: pulso-pensando 1.3s ease-in-out infinite !important;
      }
      @keyframes pulso-pensando {
        0%, 100% { opacity: 0.55; transform: scale(0.99); }
        50% { opacity: 1; transform: scale(1.01); }
      }

      /* ── 2. MEMORIA (.memoria-panel) ─────────────────────────────────── */
      .panel .memoria-panel .resumen-caja {
        border-radius: 16px !important;
        padding: 11px 13px !important;
        background: linear-gradient(135deg, rgba(192, 132, 252, 0.16), rgba(244, 114, 182, 0.08)) !important;
        border: 1px solid rgba(192, 132, 252, 0.36) !important;
        animation: item-subir .3s ease both;
      }
      .panel .memoria-panel .dias details,
      .panel .memoria-panel .lista li {
        border-radius: 14px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        padding: 8px 11px !important;
        transition: transform .18s ease, border-color .18s ease;
        animation: item-subir .26s ease both;
      }
      .panel .memoria-panel .lista li:hover,
      .panel .memoria-panel .dias details:hover {
        border-color: rgba(192, 132, 252, 0.45) !important;
        transform: translateY(-1px);
      }

      /* ── 3. CHECKLIST / TAREAS (.checklist) ──────────────────────────── */
      .panel .checklist .progreso-caja {
        border-radius: 16px !important;
        padding: 11px 12px !important;
        background: linear-gradient(135deg, rgba(52, 211, 153, 0.15), rgba(14, 165, 233, 0.09)) !important;
        border: 1px solid rgba(52, 211, 153, 0.32) !important;
      }
      .panel .checklist .barra-prog {
        height: 9px !important;
        border-radius: 999px !important;
        background: rgba(127, 145, 165, 0.22) !important;
        overflow: hidden;
      }
      .panel .checklist .barra-prog > div {
        background: linear-gradient(90deg, #10b981, #34d399, #38bdf8, #10b981) !important;
        background-size: 200% 100%;
        animation: barra-brillo 3.2s linear infinite;
        border-radius: 999px !important;
        transition: width .45s cubic-bezier(.22,1,.36,1) !important;
      }
      .panel .checklist .lista li {
        border-radius: 14px !important;
        padding: 8px 10px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        border-left: 3.5px solid #34d399 !important;
        transition: transform .2s cubic-bezier(.22,1,.36,1), background .2s ease, opacity .2s ease;
        animation: item-subir .25s ease both;
      }
      .panel .checklist .lista li.alta { border-left-color: #f87171 !important; }
      .panel .checklist .lista li.media { border-left-color: #fbbf24 !important; }
      .panel .checklist .lista li.baja { border-left-color: #38bdf8 !important; }
      .panel .checklist .lista li.es-top3 {
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.14), rgba(52, 211, 153, 0.08)) !important;
        border-color: rgba(251, 191, 36, 0.4) !important;
      }
      .panel .checklist .lista li:hover { transform: translateY(-1.5px); }
      .panel .checklist .lista li.hecha { opacity: 0.62; }
      .panel .checklist .filtros button.activo {
        background: rgba(52, 211, 153, 0.24) !important;
        border-color: rgba(52, 211, 153, 0.55) !important;
      }

      /* ── 4. NOTAS RÁPIDAS (.notas-panel) ─────────────────────────────── */
      .panel .notas-panel .tarjeta-nota {
        position: relative; overflow: hidden;
        border-radius: 15px !important;
        padding: 10px 12px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        transition: transform .2s cubic-bezier(.22,1,.36,1), border-color .2s ease, box-shadow .2s ease;
        animation: item-subir .28s ease both;
      }
      .panel .notas-panel .tarjeta-nota:hover {
        transform: translateY(-2px);
        border-color: rgba(250, 204, 21, 0.48) !important;
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.15);
      }
      .panel .notas-panel .tarjeta-nota.fijada {
        background: linear-gradient(135deg, rgba(250, 204, 21, 0.17), rgba(251, 146, 60, 0.08)) !important;
        border-color: rgba(250, 204, 21, 0.48) !important;
      }
      .panel .notas-panel .tarjeta-nota.fijada::before {
        content: ""; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.12) 50%, transparent 65%);
        transform: translateX(-125%);
        animation: brillo-suave 6s ease-in-out infinite;
      }

      /* ── 5. CALMA Y MINDFULNESS (.calma) ─────────────────────────────── */
      .panel .calma .tarjeta,
      .panel .calma .bloque-ritual {
        border-radius: 16px !important;
        padding: 11px 12px !important;
        background: linear-gradient(135deg, rgba(45, 212, 191, 0.11), rgba(56, 189, 248, 0.06)) !important;
        border: 1px solid rgba(45, 212, 191, 0.28) !important;
        animation: item-subir .28s ease both;
      }
      .panel .calma .ola-circulo {
        box-shadow: 0 0 0 8px rgba(45, 212, 191, 0.14), 0 0 28px rgba(45, 212, 191, 0.34) !important;
        background: radial-gradient(circle at 35% 30%, rgba(45, 212, 191, 0.45), rgba(14, 165, 233, 0.25)) !important;
        border: 2px solid rgba(45, 212, 191, 0.65) !important;
      }
      .panel .calma .animo-grid button {
        border-radius: 14px !important;
        padding: 9px 6px !important;
      }
      .panel .calma .animo-grid button:hover {
        transform: translateY(-2.5px) scale(1.03);
      }

      /* ── 6. PREMIAR / CONSENTIR (.premios) ───────────────────────────── */
      .panel .premios .tarjeta {
        position: relative; overflow: hidden;
        border-radius: 18px !important;
        padding: 12px 13px !important;
        background: linear-gradient(135deg, rgba(251, 191, 36, 0.18), rgba(251, 113, 133, 0.1)) !important;
        border: 1px solid rgba(251, 191, 36, 0.42) !important;
        box-shadow: 0 10px 24px rgba(251, 191, 36, 0.12);
      }
      .panel .premios .tarjeta::before {
        content: ""; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.16) 50%, transparent 65%);
        transform: translateX(-125%);
        animation: brillo-suave 5.2s ease-in-out infinite;
      }
      .panel .premios .barra-vinculo {
        height: 10px !important; border-radius: 999px !important;
        background: rgba(127, 145, 165, 0.22) !important; overflow: hidden;
      }
      .panel .premios .barra-vinculo > div {
        background: linear-gradient(90deg, #f59e0b, #fbbf24, #fb7185, #f59e0b) !important;
        background-size: 200% 100%;
        animation: barra-brillo 3s linear infinite;
        transition: width .5s cubic-bezier(.22,1,.36,1) !important;
      }
      .panel .premios .btn-premio {
        border-radius: 16px !important;
        padding: 11px 8px !important;
        background: rgba(127, 145, 165, 0.11) !important;
        transition: transform .22s cubic-bezier(.22,1,.36,1), border-color .2s ease, box-shadow .22s ease !important;
      }
      .panel .premios .btn-premio:hover:not(:disabled) {
        transform: translateY(-3px) scale(1.02) !important;
        border-color: rgba(251, 191, 36, 0.65) !important;
        box-shadow: 0 10px 20px rgba(251, 191, 36, 0.2) !important;
      }
      .panel .premios .btn-premio .ico {
        display: inline-block;
        transition: transform .25s cubic-bezier(.22,1,.36,1);
      }
      .panel .premios .btn-premio:hover .ico {
        transform: scale(1.22) rotate(-6deg);
      }

      /* ── 7. AGENDA Y ALARMAS (.agenda) ───────────────────────────────── */
      .panel .agenda .alarma-activa {
        border-radius: 16px !important;
        padding: 12px !important;
        background: linear-gradient(135deg, rgba(239, 68, 68, 0.24), rgba(251, 146, 60, 0.18)) !important;
        border: 1px solid rgba(239, 68, 68, 0.6) !important;
        animation: alarma-latido 1.4s ease-in-out infinite;
      }
      @keyframes alarma-latido {
        0%, 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.35); }
        50% { box-shadow: 0 0 0 8px rgba(239, 68, 68, 0); }
      }
      .panel .agenda .rapidos button {
        font-size: 0.76rem !important; font-weight: 700 !important;
        border-radius: 999px !important; padding: 5px 10px !important;
      }
      .panel .agenda .lista li {
        border-radius: 14px !important;
        padding: 9px 11px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        border-left: 3.5px solid #fb923c !important;
        animation: item-subir .26s ease both;
      }

      /* ── 8. MÚSICA (.musica) ─────────────────────────────────────────── */
      .panel .musica .actual {
        position: relative; overflow: hidden;
        border-radius: 18px !important;
        padding: 12px 13px !important;
        background: linear-gradient(135deg, rgba(244, 114, 182, 0.18), rgba(192, 132, 252, 0.14)) !important;
        border: 1px solid rgba(244, 114, 182, 0.38) !important;
        box-shadow: 0 10px 24px rgba(244, 114, 182, 0.14);
      }
      .panel .musica .actual .titulo-fila {
        display: flex; align-items: center; gap: 8px;
      }
      .panel .musica .actual .titulo {
        font-weight: 800; font-size: 0.9rem;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .panel .musica .eq-bars {
        display: inline-flex; align-items: flex-end; gap: 2.5px; height: 14px; flex: 0 0 auto;
      }
      .panel .musica .eq-bars i {
        display: block; width: 3px; height: 4px; border-radius: 999px;
        background: linear-gradient(180deg, #f472b6, #c084fc);
        transition: height .2s ease;
      }
      .panel .musica.reproduciendo .eq-bars i:nth-child(1) { animation: eq-danza .75s ease-in-out infinite; }
      .panel .musica.reproduciendo .eq-bars i:nth-child(2) { animation: eq-danza .55s ease-in-out .15s infinite; }
      .panel .musica.reproduciendo .eq-bars i:nth-child(3) { animation: eq-danza .85s ease-in-out .28s infinite; }
      @keyframes eq-danza {
        0%, 100% { height: 4px; }
        50% { height: 14px; }
      }
      .panel .musica .controles button {
        border-radius: 999px !important;
      }
      .panel .musica .controles button.activo {
        background: linear-gradient(135deg, #f472b6, #c084fc) !important;
        color: #090612 !important;
      }
      .panel .musica .lista li {
        border-radius: 12px !important;
        transition: transform .18s ease, background .18s ease;
      }
      .panel .musica .lista li.sonando {
        background: linear-gradient(135deg, rgba(244, 114, 182, 0.2), rgba(192, 132, 252, 0.14)) !important;
        border: 1px solid rgba(244, 114, 182, 0.45) !important;
      }

      /* ── 9. CLIMA (.clima) ───────────────────────────────────────────── */
      .panel .clima .tarjeta {
        position: relative; overflow: hidden;
        border-radius: 18px !important;
        padding: 13px 14px !important;
        background: linear-gradient(135deg, rgba(96, 165, 250, 0.2), rgba(34, 211, 238, 0.1)) !important;
        border: 1px solid rgba(96, 165, 250, 0.4) !important;
        box-shadow: 0 10px 24px rgba(56, 189, 248, 0.14);
      }
      .panel .clima .tarjeta::before {
        content: ""; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.14) 50%, transparent 65%);
        transform: translateX(-125%);
        animation: brillo-suave 6s ease-in-out infinite;
      }
      .panel .clima .temp {
        font-size: 1.7rem !important; font-weight: 900 !important;
        letter-spacing: -0.03em; font-variant-numeric: tabular-nums;
      }
      .panel .clima .alerta {
        border-radius: 14px !important; padding: 9px 11px !important; font-weight: 600;
        animation: item-subir .3s ease both;
      }
      .panel .clima .horas li {
        border-radius: 12px !important;
        padding: 6px 8px !important;
        transition: background .16s ease;
      }
      .panel .clima .horas li:hover { background: rgba(96, 165, 250, 0.12); }
      .panel .clima .barra-lluvia {
        border-radius: 999px !important; overflow: hidden;
        background: rgba(148, 163, 184, 0.2) !important;
      }
      .panel .clima .barra-lluvia > span {
        background: linear-gradient(90deg, #38bdf8, #22d3ee) !important;
        border-radius: 999px !important;
        transition: width .55s cubic-bezier(.22,1,.36,1);
      }
      .panel .clima .radar-link {
        border-radius: 14px !important;
        background: linear-gradient(135deg, rgba(96, 165, 250, 0.22), rgba(34, 211, 238, 0.18)) !important;
        border: 1px solid rgba(96, 165, 250, 0.45) !important;
        font-weight: 700 !important;
        transition: transform .18s ease, box-shadow .18s ease;
      }
      .panel .clima .radar-link:hover {
        transform: translateY(-1.5px);
        box-shadow: 0 8px 18px rgba(56, 189, 248, 0.22);
      }

      /* ── 10. TRADUCTOR (.traductor) ──────────────────────────────────── */
      .panel .traductor .resultado {
        border-radius: 16px !important;
        padding: 12px 13px !important;
        background: linear-gradient(135deg, rgba(129, 140, 248, 0.16), rgba(56, 189, 248, 0.09)) !important;
        border: 1px solid rgba(129, 140, 248, 0.36) !important;
        font-weight: 600;
        transition: border-color .2s ease, transform .2s ease;
      }
      .panel .traductor .lista li {
        border-radius: 13px !important;
        padding: 7px 10px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        animation: item-subir .24s ease both;
      }
      .panel .traductor .dir {
        border-radius: 999px !important;
        padding: 2px 7px !important;
        background: rgba(129, 140, 248, 0.22) !important;
        color: #818cf8 !important;
        font-weight: 800 !important;
      }

      /* ── 11. RECETAS (.recetas-panel) ────────────────────────────────── */
      .panel .recetas-panel .chips button {
        border-radius: 999px !important;
        font-size: 0.76rem !important;
        padding: 5px 10px !important;
      }
      .panel .recetas-panel .chips button:hover {
        border-color: rgba(163, 230, 53, 0.65) !important;
        background: rgba(163, 230, 53, 0.18) !important;
      }
      .panel .recetas-panel .ia-box {
        border-radius: 16px !important;
        padding: 11px 12px !important;
        background: linear-gradient(135deg, rgba(163, 230, 53, 0.15), rgba(34, 197, 94, 0.09)) !important;
        border: 1px solid rgba(163, 230, 53, 0.4) !important;
        animation: item-subir .3s ease both;
      }
      .panel .recetas-panel .card {
        border-radius: 16px !important;
        padding: 11px 12px !important;
        background: rgba(127, 145, 165, 0.1) !important;
        border: 1px solid var(--vidrio-borde) !important;
        transition: transform .2s cubic-bezier(.22,1,.36,1), border-color .2s ease, box-shadow .2s ease;
        animation: item-subir .28s ease both;
      }
      .panel .recetas-panel .card:hover {
        transform: translateY(-2px);
        border-color: rgba(163, 230, 53, 0.48) !important;
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.16);
      }
      .panel .recetas-panel .badge-match {
        border-radius: 999px !important;
        background: linear-gradient(135deg, rgba(163, 230, 53, 0.28), rgba(34, 197, 94, 0.24)) !important;
        font-weight: 800 !important;
      }

      /* ═══════════════════════════════════════════════════════════════════
       * DOCK MODERNO FLOTANTE EN #barra
       * ═══════════════════════════════════════════════════════════════════ */
      #barra {
        z-index: 15;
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

      /* Ajuste cómodo para portátiles Windows y pantallas angostas */
      @media (max-height: 700px) {
        :root { --tam: 152px; }
        #paneles { max-height: calc(100vh - 20px); }
        #barra { padding: 8px !important; gap: 5px !important; bottom: 10px; }
        #barra button.btn-moderno { min-height: 46px; padding: 5px 4px !important; font-size: 0.72rem !important; }
      }
      @media (max-width: 680px) {
        #barra { grid-template-columns: repeat(4, minmax(0, 1fr)); width: calc(100vw - 16px); }
        #paneles { right: 8px; top: 8px; width: calc(100vw - 16px); max-height: calc(100vh - 16px); }
      }
    `;
    document.head.append(ESTILO);

    function crearSvg(nombre, clase = "ico-svg") {
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("class", clase);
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
      if (/IA News|Noticias/i.test(t)) return { ico: "noticias", lbl: "Noticias IA", color: "#a855f7", badge };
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
      if (/Poses/i.test(t)) return { ico: "poses", lbl: "Poses", color: "#22d3ee", badge, ocultar: true };
      return { ico: "poses", lbl: t.replace(/^[^\wÁÉÍÓÚÑáéíóúñ]+/, "").slice(0, 12) || "Más", color: "#38bdf8", badge };
    }

    function estilizarBoton(btn) {
      if (!btn || btn.dataset.temaEditando === "1") return;
      if (btn.querySelector(".ico-svg")) return;
      const texto = btn.textContent;
      const d = describirBoton(texto);
      if (d.ocultar) {
        btn.hidden = true;
        return;
      }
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

    // Viste cada panel emergente con su color temático, ícono vectorial y etiqueta
    function vestirPanel(p) {
      if (!p || p.dataset.temaVestido === "1") return;
      const cuerpo = p.children[1];
      const header = p.querySelector(":scope > header");
      const h2 = header && header.querySelector("h2");
      if (!cuerpo || !header || !h2) return;

      const tema = TEMAS_PANEL.find((t) => cuerpo.classList.contains(t.clase));
      if (!tema) return;

      p.dataset.temaVestido = "1";
      p.style.setProperty("--pa", tema.pa);
      p.style.setProperty("--pa2", tema.pa2);

      const wrap = document.createElement("div");
      wrap.className = "panel-tit-wrap";
      const icoBox = document.createElement("span");
      icoBox.className = "panel-ico";
      icoBox.append(crearSvg(tema.ico, ""));
      wrap.append(icoBox, h2);
      if (tema.tag) {
        const tag = document.createElement("span");
        tag.className = "panel-tag";
        tag.textContent = tema.tag;
        wrap.append(tag);
      }
      header.prepend(wrap);

      // Ecualizador visual animado en el reproductor de Música (hermano de .titulo para no perderse al cambiar canción)
      if (tema.clase === "musica") {
        const actual = cuerpo.querySelector(".actual");
        const titulo = actual && actual.querySelector(".titulo");
        if (actual && titulo && !actual.querySelector(".eq-bars")) {
          const filaTit = document.createElement("div");
          filaTit.className = "titulo-fila";
          const eq = document.createElement("span");
          eq.className = "eq-bars";
          eq.setAttribute("aria-hidden", "true");
          eq.append(document.createElement("i"), document.createElement("i"), document.createElement("i"));
          actual.insertBefore(filaTit, titulo);
          filaTit.append(eq, titulo);
        }
      }
    }

    const barra = document.getElementById("barra");
    if (barra) {
      for (const b of barra.querySelectorAll("button")) estilizarBoton(b);
      new MutationObserver(() => {
        for (const b of barra.querySelectorAll("button")) estilizarBoton(b);
      }).observe(barra, { childList: true, subtree: true, characterData: true });
    }

    // Sincroniza estado visual del ecualizador cuando la música reproduce
    M.en("musica:estado", (dato) => {
      const m = document.querySelector("#paneles .musica");
      if (m) m.classList.toggle("reproduciendo", Boolean(dato && dato.sonando));
    });

    // Viste todos los paneles, anima su apertura y mantiene sólo uno abierto a la vez
    const paneles = document.getElementById("paneles");
    if (paneles) {
      let ultimoAbierto = null;
      for (const p of paneles.querySelectorAll(":scope > .panel")) vestirPanel(p);

      new MutationObserver((muts) => {
        for (const m of muts) {
          if (m.type === "childList") {
            for (const p of paneles.querySelectorAll(":scope > .panel")) vestirPanel(p);
          }
          if (m.type === "attributes" && m.attributeName === "hidden" && m.target.classList.contains("panel")) {
            const p = m.target;
            vestirPanel(p);
            if (!p.hidden) {
              if (ultimoAbierto && ultimoAbierto !== p && !ultimoAbierto.hidden) {
                ultimoAbierto.hidden = true;
              }
              ultimoAbierto = p;
              p.classList.remove("panel-entrando");
              void p.offsetWidth;
              p.classList.add("panel-entrando");
            } else if (ultimoAbierto === p) {
              ultimoAbierto = null;
            }
          }
        }
      }).observe(paneles, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true });

      // Cerrar el panel abierto con la tecla Escape
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && ultimoAbierto && !ultimoAbierto.hidden) {
          ultimoAbierto.hidden = true;
        }
      });
    }
  },
});
