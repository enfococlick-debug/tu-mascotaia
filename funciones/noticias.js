/*
 * Noticias de Inteligencia Artificial en vivo + Resumen Diario (funciones/noticias.js).
 *
 * - Consulta en tiempo real 5 fuentes públicas HTTPS con CORS abierto (sin clave API):
 *   1) Xataka IA (Español)
 *   2) Genbeta IA (Español)
 *   3) TechCrunch AI (Global)
 *   4) The Verge AI (Global)
 *   5) Hacker News AI (Tendencias tech en tiempo real)
 * - Se actualiza automáticamente cada 20 minutos mientras está abierto.
 * - Genera automáticamente un Resumen Diario cada día (y guarda historial de 7 días):
 *   usa tu clave de Groq (si está configurada en Chat IA) para redactar un briefing
 *   en español con la voz de Sharkie, o construye un resumen inteligente local sin clave.
 * - Incluye lectura en voz alta (🔊 Escuchar), copia rápida, filtros por idioma/fuente
 *   y aviso diario proactivo de Sharkie.
 */
Mascota.agregarFuncion({
  nombre: "noticias",

  reglas: {
    GROQ_URL: "https://api.groq.com/openai/v1/chat/completions",
    GROQ_MODELO: "openai/gpt-oss-20b",
    RSS2JSON: "https://api.rss2json.com/v1/api.json?rss_url=",
    HN_URL: "https://hn.algolia.com/api/v1/search_by_date?query=AI&tags=story&numericFilters=points%3E20&hitsPerPage=10",

    FUENTES_RSS: [
      { id: "xataka", nombre: "Xataka IA", idioma: "es", color: "#22c55e", rss: "https://www.xataka.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "genbeta", nombre: "Genbeta IA", idioma: "es", color: "#38bdf8", rss: "https://www.genbeta.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "techcrunch", nombre: "TechCrunch AI", idioma: "en", color: "#10b981", rss: "https://techcrunch.com/category/artificial-intelligence/feed/" },
      { id: "verge", nombre: "The Verge AI", idioma: "en", color: "#f472b6", rss: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
    ],

    urlRss(rssUrl) {
      return `${this.RSS2JSON}${encodeURIComponent(String(rssUrl || ""))}`;
    },

    claveDia(fecha = new Date()) {
      const d = fecha instanceof Date ? fecha : new Date(fecha);
      if (Number.isNaN(d.getTime())) return "1970-01-01";
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    },

    limpiarTexto(html) {
      return String(html || "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&#(\d+);/g, (_, n) => {
          const code = Number(n);
          return Number.isFinite(code) && code > 31 && code < 65535 ? String.fromCharCode(code) : "";
        })
        .replace(/\s+/g, " ")
        .trim();
    },

    esUrlSegura(url) {
      const u = String(url || "").trim();
      return /^https?:\/\//i.test(u);
    },

    clasificarTema(texto) {
      const t = String(texto || "").toLowerCase();
      if (/\b(gpt|openai|claude|anthropic|gemini|llama|deepseek|mistral|qwen|modelo|model|llm)\b/.test(t)) return "Modelos";
      if (/\b(agente|agent|automat|workflow|copilot|cursor|código|code|coding|program)\b/.test(t)) return "Agentes";
      if (/\b(nvidia|chip|gpu|inversi|millon|billion|startup|mercado|acuerdo|funding|acquir)\b/.test(t)) return "Industria";
      if (/\b(video|imagen|image|audio|voz|sora|veo|midjourney|diseñ|design|app|herramienta|tool)\b/.test(t)) return "Herramientas";
      return "Tendencia";
    },

    tiempoRelativo(ms, ahora = Date.now()) {
      const t = Number(ms);
      if (!Number.isFinite(t) || t <= 0) return "Reciente";
      const diffMin = Math.max(0, Math.round((ahora - t) / 60000));
      if (diffMin < 2) return "Ahora";
      if (diffMin < 60) return `Hace ${diffMin} min`;
      const diffH = Math.round(diffMin / 60);
      if (diffH < 24) return `Hace ${diffH} h`;
      const diffD = Math.round(diffH / 24);
      if (diffD === 1) return "Ayer";
      return `Hace ${diffD} días`;
    },

    procesarRss2Json(datos, fuente) {
      if (!datos || datos.status !== "ok" || !Array.isArray(datos.items)) return [];
      const salida = [];
      for (const it of datos.items.slice(0, 8)) {
        const titulo = this.limpiarTexto(it && it.title);
        const url = String((it && it.link) || "").trim();
        if (!titulo || !this.esUrlSegura(url)) continue;
        const fechaMs = Date.parse(String((it && it.pubDate) || "").replace(" ", "T") + "Z") || Date.parse(String((it && it.pubDate) || "")) || 0;
        const extracto = this.limpiarTexto((it && (it.description || it.content)) || "").slice(0, 150);
        salida.push({
          id: `${fuente.id}:${url}`,
          titulo,
          extracto,
          url,
          fuente: fuente.nombre,
          fuenteId: fuente.id,
          idioma: fuente.idioma,
          color: fuente.color,
          tema: this.clasificarTema(`${titulo} ${extracto}`),
          fechaMs,
          puntos: 0,
        });
      }
      return salida;
    },

    procesarHackerNews(datos) {
      if (!datos || !Array.isArray(datos.hits)) return [];
      const salida = [];
      for (const h of datos.hits) {
        const titulo = this.limpiarTexto(h && h.title);
        const url = String((h && (h.url || (h.objectID ? `https://news.ycombinator.com/item?id=${h.objectID}` : ""))) || "").trim();
        if (!titulo || !this.esUrlSegura(url)) continue;
        const fechaMs = h.created_at_i ? Number(h.created_at_i) * 1000 : Date.parse(String(h.created_at || "")) || 0;
        salida.push({
          id: `hn:${h.objectID || url}`,
          titulo,
          extracto: `${Number(h.points) || 0} pts · ${Number(h.num_comments) || 0} comentarios en Hacker News`,
          url,
          fuente: "Hacker News",
          fuenteId: "hn",
          idioma: "hn",
          color: "#fb923c",
          tema: this.clasificarTema(titulo),
          fechaMs,
          puntos: Number(h.points) || 0,
        });
      }
      return salida;
    },

    combinarYOrdenar(listas, maximo = 24) {
      const vistas = new Set();
      const todas = [];
      for (const lista of Array.isArray(listas) ? listas : []) {
        for (const item of Array.isArray(lista) ? lista : []) {
          if (!item || !item.titulo || !item.url) continue;
          const clave = item.titulo.toLowerCase().replace(/[^a-z0-9áéíóúñ]/g, "").slice(0, 48);
          if (!clave || vistas.has(clave)) continue;
          vistas.add(clave);
          todas.push(item);
        }
      }
      todas.sort((a, b) => (b.fechaMs || 0) - (a.fechaMs || 0));
      return todas.slice(0, maximo);
    },

    filtrarNoticias(noticias, filtro = "todas") {
      const lista = Array.isArray(noticias) ? noticias : [];
      if (filtro === "es") return lista.filter((n) => n.idioma === "es");
      if (filtro === "en") return lista.filter((n) => n.idioma === "en");
      if (filtro === "hn") return lista.filter((n) => n.idioma === "hn");
      return lista;
    },

    resumenLocalDiario(noticias, fechaClave) {
      const lista = Array.isArray(noticias) ? noticias : [];
      if (!lista.length) {
        return {
          fecha: fechaClave,
          modo: "local",
          titular: "Sin noticias cargadas todavía",
          puntos: ["Pulsa actualizar para traer las últimas novedades de Inteligencia Artificial en vivo."],
          total: 0,
        };
      }
      // Prioriza 2 titulares en español + 2 globales/HN para un pulso balanceado del día
      const es = lista.filter((n) => n.idioma === "es");
      const otros = lista.filter((n) => n.idioma !== "es");
      const elegidas = [];
      for (const x of es.slice(0, 2)) elegidas.push(x);
      for (const x of otros.slice(0, 2)) elegidas.push(x);
      for (const x of lista) {
        if (elegidas.length >= 4) break;
        if (!elegidas.includes(x)) elegidas.push(x);
      }

      const temas = {};
      for (const n of lista) temas[n.tema] = (temas[n.tema] || 0) + 1;
      const topTema = Object.entries(temas).sort((a, b) => b[1] - a[1])[0];

      return {
        fecha: fechaClave,
        modo: "local",
        titular: `Pulso IA (${lista.length} noticias frescas · foco en ${topTema ? topTema[0] : "IA"})`,
        puntos: elegidas.map((n) => `[${n.tema}] ${n.titulo} (${n.fuente})`),
        total: lista.length,
      };
    },

    construirPromptResumen(noticias, fechaClave) {
      const muestra = (Array.isArray(noticias) ? noticias : [])
        .slice(0, 12)
        .map((n, i) => `${i + 1}. [${n.fuente} | ${n.tema}] ${n.titulo}${n.extracto ? ` — ${n.extracto.slice(0, 110)}` : ""}`)
        .join("\n");
      return [
        {
          role: "system",
          content:
            "Eres Sharkie, un tiburón 3D amistoso, pro y experto en tecnología. Redacta un resumen diario ultra claro en ESPAÑOL de las noticias más importantes de Inteligencia Artificial de hoy. Formato exacto: primero una línea corta con el titular general del día, y luego 4 viñetas empezando con '• ' (máximo 18 palabras por viñeta, traduciendo los titulares en inglés al español de forma natural y directa). Sin markdown pesado ni saludos largos.",
        },
        {
          role: "user",
          content: `Fecha: ${fechaClave}\nNoticias en vivo de IA:\n${muestra}`,
        },
      ];
    },

    parsearResumenGroq(texto, fechaClave, totalNoticias) {
      const lineas = String(texto || "")
        .split(/\r?\n/)
        .map((l) => l.replace(/^\*\*|\*\*$/g, "").trim())
        .filter(Boolean);
      if (!lineas.length) return null;
      const puntos = [];
      let titular = "";
      for (const l of lineas) {
        if (/^[•\-*]\s+/.test(l) || /^\d+[.)]\s+/.test(l)) {
          puntos.push(l.replace(/^[•\-*]\s+|\d+[.)]\s+/, "").trim());
        } else if (!titular) {
          titular = l.replace(/^#+\s*/, "").trim();
        } else {
          puntos.push(l);
        }
      }
      if (!puntos.length && titular) {
        puntos.push(titular);
        titular = "Resumen IA del día";
      }
      return {
        fecha: fechaClave,
        modo: "groq",
        titular: titular || "Resumen IA del día",
        puntos: puntos.slice(0, 5),
        total: totalNoticias || 0,
      };
    },

    guardarEnHistorial(historial, resumen, maximo = 7) {
      if (!resumen || !resumen.fecha) return Array.isArray(historial) ? historial : [];
      const lista = (Array.isArray(historial) ? historial : []).filter((x) => x && x.fecha !== resumen.fecha);
      return [resumen, ...lista].slice(0, maximo);
    },
  },

  iniciar(M, reglas) {
    const cache = M.leer("noticias-ia-cache", null) || {};
    const historialGuardado = M.leer("noticias-ia-historial", []);
    const estado = {
      noticias: Array.isArray(cache.noticias) ? cache.noticias : [],
      actualizado: Number(cache.actualizado) || 0,
      resumenHoy: cache.resumenHoy || null,
      historial: Array.isArray(historialGuardado) ? historialGuardado : [],
      ultimoDiaLeido: String(M.leer("noticias-ia-dia-leido", "") || ""),
      ultimoDiaAnunciado: String(M.leer("noticias-ia-dia-anunciado", "") || ""),
      horaResumen: String(M.leer("noticias-ia-hora", "09:00") || "09:00"),
      filtro: "todas",
      viendoHistorial: false,
      cargando: false,
      generandoResumen: false,
      error: "",
    };

    const estilo = document.createElement("style");
    estilo.textContent = `
      .noticias-panel {
        display: flex; flex-direction: column; gap: 10px;
      }
      .ni-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 0.74rem; font-weight: 700;
      }
      .ni-vivo {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 3px 9px; border-radius: 999px;
        background: rgba(168, 85, 247, 0.16);
        border: 1px solid rgba(168, 85, 247, 0.4);
        color: #a855f7;
      }
      @media (prefers-color-scheme: dark) {
        .ni-vivo { color: #c084fc; }
      }
      .ni-radar {
        width: 8px; height: 8px; border-radius: 50%; background: currentColor; position: relative;
      }
      .ni-radar::after {
        content: ""; position: absolute; inset: -3px; border-radius: 50%;
        border: 1.5px solid currentColor;
        animation: ni-onda 2s cubic-bezier(0, 0.2, 0.8, 1) infinite;
      }
      @keyframes ni-onda {
        0% { transform: scale(0.6); opacity: 0.9; }
        100% { transform: scale(2.1); opacity: 0; }
      }
      .ni-acciones-top { display: flex; align-items: center; gap: 5px; }
      .ni-acciones-top button { padding: 4px 8px !important; font-size: 0.72rem; font-weight: 700; }

      /* Tarjeta Hero: Resumen Diario IA */
      .ni-resumen {
        position: relative; overflow: hidden; border-radius: 18px;
        padding: 12px 13px;
        background: linear-gradient(135deg, rgba(168, 85, 247, 0.18), rgba(56, 189, 248, 0.11));
        border: 1px solid rgba(168, 85, 247, 0.42);
        box-shadow: 0 10px 26px rgba(168, 85, 247, 0.12);
      }
      .ni-resumen::before {
        content: ""; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.14) 50%, transparent 65%);
        transform: translateX(-125%);
        animation: ni-brillo 6s ease-in-out infinite;
      }
      @keyframes ni-brillo {
        0%, 62% { transform: translateX(-125%); }
        100% { transform: translateX(135%); }
      }
      .ni-res-cab {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        margin-bottom: 6px;
      }
      .ni-res-badge {
        font-size: 0.68rem; font-weight: 800; letter-spacing: 0.02em;
        padding: 2px 8px; border-radius: 999px;
        background: linear-gradient(135deg, #a855f7, #38bdf8);
        color: #07131e;
      }
      .ni-res-fecha { font-size: 0.7rem; opacity: 0.78; font-weight: 700; }
      .ni-res-titular {
        font-size: 0.88rem; font-weight: 800; line-height: 1.25; margin-bottom: 6px;
      }
      .ni-res-lista {
        list-style: none; padding: 0; margin: 0;
        display: flex; flex-direction: column; gap: 5px;
      }
      .ni-res-lista li {
        font-size: 0.77rem; line-height: 1.35;
        padding-left: 12px; position: relative;
      }
      .ni-res-lista li::before {
        content: "✦"; position: absolute; left: 0; top: 0;
        color: #38bdf8; font-size: 0.68rem;
      }
      .ni-res-pie {
        display: flex; gap: 6px; flex-wrap: wrap; margin-top: 9px;
      }
      .ni-res-pie button {
        flex: 1 1 auto; font-size: 0.72rem; font-weight: 700; padding: 5px 8px !important;
      }

      /* Filtros */
      .ni-filtros {
        display: flex; gap: 5px; flex-wrap: wrap;
      }
      .ni-filtros button {
        flex: 1 1 auto; font-size: 0.72rem; font-weight: 700; padding: 5px 7px !important;
      }
      .ni-filtros button.activo {
        background: rgba(168, 85, 247, 0.25) !important;
        border-color: rgba(168, 85, 247, 0.6) !important;
      }

      /* Lista de noticias en vivo */
      .ni-lista {
        display: flex; flex-direction: column; gap: 7px;
        max-height: 255px; overflow-y: auto; padding-right: 2px;
      }
      .ni-card {
        display: block; text-decoration: none; color: inherit;
        border-radius: 15px; padding: 9px 11px;
        background: rgba(127, 145, 165, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-left: 3px solid var(--nc, #38bdf8);
        transition: transform .2s cubic-bezier(.22,1,.36,1), border-color .2s ease, background .2s ease, box-shadow .2s ease;
        animation: ni-entrar .35s cubic-bezier(.22,1,.36,1) both;
        animation-delay: calc(var(--i, 0) * 35ms);
      }
      @keyframes ni-entrar {
        from { opacity: 0; transform: translateY(8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .ni-card:hover {
        transform: translateY(-2px);
        background: rgba(168, 85, 247, 0.12);
        border-color: rgba(168, 85, 247, 0.45);
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.16);
      }
      .ni-meta {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        font-size: 0.68rem; font-weight: 700; margin-bottom: 4px;
      }
      .ni-tags { display: inline-flex; align-items: center; gap: 5px; }
      .ni-fuente { color: var(--nc, #38bdf8); }
      .ni-tema {
        padding: 1px 6px; border-radius: 999px;
        background: rgba(127, 145, 165, 0.18); font-size: 0.64rem; opacity: 0.9;
      }
      .ni-tiempo { opacity: 0.68; white-space: nowrap; }
      .ni-tit { font-size: 0.81rem; font-weight: 700; line-height: 1.28; }
      .ni-ext {
        font-size: 0.71rem; opacity: 0.74; margin-top: 3px; line-height: 1.28;
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      }

      /* Historial de resúmenes */
      .ni-hist-card {
        border-radius: 14px; padding: 9px 11px;
        background: rgba(127, 145, 165, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.2);
      }
      .ni-hora-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 0.72rem; opacity: 0.84;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
        padding-top: 7px;
      }
      .ni-hora-row input {
        font-size: 0.74rem; padding: 3px 7px !important; border-radius: 9px !important;
      }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Noticias IA · En vivo");
    panel.cuerpo.classList.add("noticias-panel");
    const raizPanel = panel.elemento || panel.cuerpo.parentElement;

    // 1. Barra superior
    const top = crear("div", { className: "ni-top" });
    const vivo = crear("span", { className: "ni-vivo" });
    vivo.append(crear("span", { className: "ni-radar" }), crear("span", { textContent: "EN VIVO · 5 fuentes IA" }));
    const accionesTop = crear("div", { className: "ni-acciones-top" });
    const horaAct = crear("span", { textContent: "…" });
    const btnSync = crear("button", { type: "button", textContent: "↻" });
    btnSync.title = "Actualizar noticias de IA ahora";
    accionesTop.append(horaAct, btnSync);
    top.append(vivo, accionesTop);

    // 2. Tarjeta Hero de Resumen Diario
    const cajaResumen = crear("section", { className: "ni-resumen" });
    const resCab = crear("div", { className: "ni-res-cab" });
    const resBadge = crear("span", { className: "ni-res-badge", textContent: "✨ Resumen del día" });
    const resFecha = crear("span", { className: "ni-res-fecha", textContent: reglas.claveDia() });
    resCab.append(resBadge, resFecha);
    const resTitular = crear("div", { className: "ni-res-titular", textContent: "Preparando resumen diario de IA…" });
    const resLista = crear("ul", { className: "ni-res-lista" });
    const resPie = crear("div", { className: "ni-res-pie" });
    const btnRegen = crear("button", { type: "button", textContent: "✨ Resumir con IA" });
    const btnHablar = crear("button", { type: "button", textContent: "🔊 Escuchar" });
    const btnCopiar = crear("button", { type: "button", textContent: "📋 Copiar" });
    resPie.append(btnRegen, btnHablar, btnCopiar);
    cajaResumen.append(resCab, resTitular, resLista, resPie);

    // 3. Filtros + Historial
    const filtros = crear("div", { className: "ni-filtros" });
    const btnTodas = crear("button", { type: "button", textContent: "Todas" });
    const btnEs = crear("button", { type: "button", textContent: "🇪🇸 Español" });
    const btnEn = crear("button", { type: "button", textContent: "🌎 Global" });
    const btnHn = crear("button", { type: "button", textContent: "🔥 Tech" });
    const btnHist = crear("button", { type: "button", textContent: "📅 Días" });
    filtros.append(btnTodas, btnEs, btnEn, btnHn, btnHist);

    // 4. Lista dinámica
    const listaEl = crear("div", { className: "ni-lista" });

    // 5. Hora de aviso diario
    const filaHora = crear("div", { className: "ni-hora-row" });
    const lblHora = crear("span", { textContent: "⏰ Aviso diario de resumen IA:" });
    const inputHora = crear("input", { type: "time", value: estado.horaResumen });
    filaHora.append(lblHora, inputHora);

    panel.cuerpo.append(top, cajaResumen, filtros, listaEl, filaHora);

    const botonBarra = M.boton({
      etiqueta: "📰 IA News",
      titulo: "Noticias de IA en vivo y resumen diario automático",
      alPulsar() {
        const abriendo = raizPanel ? raizPanel.hidden : true;
        panel.alternar();
        if (abriendo) {
          estado.ultimoDiaLeido = reglas.claveDia();
          M.guardar("noticias-ia-dia-leido", estado.ultimoDiaLeido);
          actualizarBadgeBoton();
          M.emitir("pose:mostrar", { id: "ia", ms: 3600 });
          if (!estado.noticias.length || Date.now() - estado.actualizado > 10 * 60 * 1000) {
            actualizarNoticias(false);
          }
        }
      },
    });

    function leerClaveGroq() {
      try {
        return sessionStorage.getItem("mascota:clave-groq") || localStorage.getItem("mascota:clave-groq") || "";
      } catch {
        return "";
      }
    }

    function actualizarBadgeBoton() {
      const hoy = reglas.claveDia();
      const hayNuevoHoy = estado.resumenHoy && estado.resumenHoy.fecha === hoy && estado.ultimoDiaLeido !== hoy;
      if (hayNuevoHoy) {
        botonBarra.textContent = "📰 IA News (HOY)";
      } else if (estado.noticias.length) {
        botonBarra.textContent = `📰 IA News (${estado.noticias.length})`;
      } else {
        botonBarra.textContent = "📰 IA News";
      }
    }

    function pintarResumen() {
      const hoy = reglas.claveDia();
      const r = estado.resumenHoy;
      resFecha.textContent = (r && r.fecha) || hoy;
      if (estado.generandoResumen) {
        resBadge.textContent = "🤖 Redactando…";
        resTitular.textContent = "Sharkie está resumiendo las noticias IA de hoy…";
        resLista.replaceChildren();
        return;
      }
      if (!r) {
        resBadge.textContent = "✨ Resumen del día";
        resTitular.textContent = "Consultando titulares de IA en vivo…";
        resLista.replaceChildren();
        return;
      }
      resBadge.textContent = r.modo === "groq" ? "🤖 Resumen Groq IA" : "⚡ Pulso IA del día";
      resTitular.textContent = r.titular;
      resLista.replaceChildren();
      for (const p of r.puntos || []) {
        resLista.append(crear("li", { textContent: p }));
      }
      btnRegen.textContent = leerClaveGroq() ? "✨ Resumir con Groq" : "↻ Nuevo pulso";
    }

    function pintarLista() {
      btnTodas.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "todas");
      btnEs.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "es");
      btnEn.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "en");
      btnHn.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "hn");
      btnHist.classList.toggle("activo", estado.viendoHistorial);

      listaEl.replaceChildren();

      if (estado.viendoHistorial) {
        if (!estado.historial.length) {
          listaEl.append(crear("p", { className: "nota", textContent: "Aquí se guardarán tus resúmenes diarios de IA de los últimos 7 días." }));
          return;
        }
        for (const h of estado.historial) {
          const card = crear("div", { className: "ni-hist-card" });
          const cab = crear("div", { className: "ni-res-cab" });
          cab.append(
            crear("span", { className: "ni-res-badge", textContent: h.fecha }),
            crear("span", { className: "ni-res-fecha", textContent: h.modo === "groq" ? "Groq IA" : "Pulso rápido" })
          );
          const tit = crear("div", { className: "ni-res-titular", textContent: h.titular });
          const ul = crear("ul", { className: "ni-res-lista" });
          for (const p of h.puntos || []) ul.append(crear("li", { textContent: p }));
          card.append(cab, tit, ul);
          listaEl.append(card);
        }
        return;
      }

      const filtradas = reglas.filtrarNoticias(estado.noticias, estado.filtro);
      if (!filtradas.length) {
        listaEl.append(crear("p", {
          className: "nota",
          textContent: estado.cargando ? "Cargando noticias de IA en vivo…" : estado.error || "No hay noticias en este filtro ahora.",
        }));
        return;
      }

      const ahora = Date.now();
      filtradas.forEach((n, idx) => {
        const a = crear("a", {
          className: "ni-card",
          href: n.url,
          target: "_blank",
          rel: "noopener noreferrer",
        });
        a.style.setProperty("--nc", n.color || "#38bdf8");
        a.style.setProperty("--i", String(Math.min(idx, 10)));

        const meta = crear("div", { className: "ni-meta" });
        const tags = crear("span", { className: "ni-tags" });
        tags.append(
          crear("span", { className: "ni-fuente", textContent: n.fuente }),
          crear("span", { className: "ni-tema", textContent: n.tema })
        );
        const tiempo = crear("span", { className: "ni-tiempo", textContent: reglas.tiempoRelativo(n.fechaMs, ahora) });
        meta.append(tags, tiempo);

        const tit = crear("div", { className: "ni-tit", textContent: n.titulo });
        a.append(meta, tit);
        if (n.extracto) a.append(crear("div", { className: "ni-ext", textContent: n.extracto }));
        listaEl.append(a);
      });
    }

    function pintarHoraActualizacion() {
      if (!estado.actualizado) {
        horaAct.textContent = estado.cargando ? "Actualizando…" : "—";
        return;
      }
      const d = new Date(estado.actualizado);
      horaAct.textContent = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    }

    async function fetchJson(url, timeoutMs = 9000) {
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    async function generarResumenDiario(forzarGroq = false) {
      const hoy = reglas.claveDia();
      if (!estado.noticias.length) return;
      const clave = leerClaveGroq();

      // Si ya tenemos resumen Groq de hoy y no pidieron regenerar manualmente, lo conservamos
      if (!forzarGroq && estado.resumenHoy && estado.resumenHoy.fecha === hoy && estado.resumenHoy.modo === "groq") {
        return;
      }

      // Siempre garantizamos primero un pulso local inmediato
      if (!estado.resumenHoy || estado.resumenHoy.fecha !== hoy) {
        estado.resumenHoy = reglas.resumenLocalDiario(estado.noticias, hoy);
        estado.historial = reglas.guardarEnHistorial(estado.historial, estado.resumenHoy);
        pintarResumen();
      }

      if (clave) {
        estado.generandoResumen = true;
        pintarResumen();
        try {
          const res = await fetch(reglas.GROQ_URL, {
            method: "POST",
            headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              model: reglas.GROQ_MODELO,
              messages: reglas.construirPromptResumen(estado.noticias, hoy),
              reasoning_effort: "low",
              include_reasoning: false,
              max_completion_tokens: 420,
              temperature: 0.4,
            }),
          });
          if (res.ok) {
            const datos = await res.json();
            const txt = datos && datos.choices && datos.choices[0] && datos.choices[0].message && datos.choices[0].message.content;
            const parsed = reglas.parsearResumenGroq(txt, hoy, estado.noticias.length);
            if (parsed) {
              estado.resumenHoy = parsed;
              estado.historial = reglas.guardarEnHistorial(estado.historial, parsed);
            }
          }
        } catch {
          // Mantiene el pulso local sin romper nada
        } finally {
          estado.generandoResumen = false;
        }
      } else {
        estado.resumenHoy = reglas.resumenLocalDiario(estado.noticias, hoy);
        estado.historial = reglas.guardarEnHistorial(estado.historial, estado.resumenHoy);
      }

      M.guardar("noticias-ia-cache", {
        noticias: estado.noticias,
        actualizado: estado.actualizado,
        resumenHoy: estado.resumenHoy,
      });
      M.guardar("noticias-ia-historial", estado.historial);
      pintarResumen();
      actualizarBadgeBoton();
    }

    function revisarAvisoDiario() {
      const hoy = reglas.claveDia();
      if (estado.ultimoDiaAnunciado === hoy || !estado.resumenHoy || estado.resumenHoy.fecha !== hoy) return;
      const ahora = new Date();
      const [hh, mm] = String(estado.horaResumen || "09:00").split(":").map(Number);
      const minsAhora = ahora.getHours() * 60 + ahora.getMinutes();
      const minsObj = (Number.isFinite(hh) ? hh : 9) * 60 + (Number.isFinite(mm) ? mm : 0);
      if (minsAhora >= minsObj) {
        estado.ultimoDiaAnunciado = hoy;
        M.guardar("noticias-ia-dia-anunciado", hoy);
        if (!M.estaDormida()) {
          M.decir(`📰 ¡Resumen diario de IA listo! ${estado.resumenHoy.titular}`, 5500);
          M.emitir("pose:mostrar", { id: "ia", ms: 3400 });
        }
      }
    }

    async function actualizarNoticias(manual = false) {
      if (estado.cargando) return;
      estado.cargando = true;
      estado.error = "";
      btnSync.disabled = true;
      pintarHoraActualizacion();

      try {
        const promesas = [
          ...reglas.FUENTES_RSS.map((f) =>
            fetchJson(reglas.urlRss(f.rss))
              .then((d) => reglas.procesarRss2Json(d, f))
              .catch(() => [])
          ),
          fetchJson(reglas.HN_URL)
            .then((d) => reglas.procesarHackerNews(d))
            .catch(() => []),
        ];

        const resultados = await Promise.all(promesas);
        const combinadas = reglas.combinarYOrdenar(resultados, 24);

        if (combinadas.length) {
          estado.noticias = combinadas;
          estado.actualizado = Date.now();
          await generarResumenDiario(false);
          revisarAvisoDiario();
          if (manual) {
            M.decir(`📰 ¡Noticias de IA al día! Traje ${combinadas.length} novedades frescas.`, 4200);
            M.emitir("pose:mostrar", { id: "ia", ms: 3200 });
          }
        } else if (!estado.noticias.length) {
          estado.error = "No pude cargar noticias ahora. Reintenta en unos segundos.";
        }
      } catch {
        if (!estado.noticias.length) estado.error = "Sin conexión para traer noticias de IA.";
      } finally {
        estado.cargando = false;
        btnSync.disabled = false;
        pintarHoraActualizacion();
        pintarResumen();
        pintarLista();
        actualizarBadgeBoton();
      }
    }

    btnSync.addEventListener("click", () => actualizarNoticias(true));
    btnRegen.addEventListener("click", () => {
      M.emitir("pose:mostrar", { id: "ia", ms: 3200 });
      generarResumenDiario(true);
    });

    btnHablar.addEventListener("click", () => {
      const r = estado.resumenHoy;
      if (!r || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        M.decir("Tu navegador no soporta lectura en voz alta.");
        return;
      }
      try {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
          btnHablar.textContent = "🔊 Escuchar";
          return;
        }
        const guion = `Resumen diario de inteligencia artificial. ${r.titular}. ${(r.puntos || []).join(". ")}`;
        const u = new SpeechSynthesisUtterance(guion);
        u.lang = "es-CO";
        u.rate = 1.0;
        u.onend = () => { btnHablar.textContent = "🔊 Escuchar"; };
        u.onerror = () => { btnHablar.textContent = "🔊 Escuchar"; };
        btnHablar.textContent = "⏹ Parar voz";
        window.speechSynthesis.speak(u);
      } catch {
        btnHablar.textContent = "🔊 Escuchar";
      }
    });

    btnCopiar.addEventListener("click", async () => {
      const r = estado.resumenHoy;
      if (!r) return;
      const texto = `📰 Resumen IA (${r.fecha})\n${r.titular}\n${(r.puntos || []).map((p) => `• ${p}`).join("\n")}`;
      try {
        await navigator.clipboard.writeText(texto);
        btnCopiar.textContent = "✓ Copiado";
        setTimeout(() => { btnCopiar.textContent = "📋 Copiar"; }, 1400);
      } catch {
        btnCopiar.textContent = "Copiado";
        setTimeout(() => { btnCopiar.textContent = "📋 Copiar"; }, 1200);
      }
    });

    btnTodas.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "todas"; pintarLista(); });
    btnEs.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "es"; pintarLista(); });
    btnEn.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "en"; pintarLista(); });
    btnHn.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "hn"; pintarLista(); });
    btnHist.addEventListener("click", () => { estado.viendoHistorial = !estado.viendoHistorial; pintarLista(); });

    inputHora.addEventListener("change", () => {
      estado.horaResumen = inputHora.value || "09:00";
      M.guardar("noticias-ia-hora", estado.horaResumen);
      M.decir(`¡Anotado! Te avisaré tu resumen diario de IA desde las ${estado.horaResumen}.`, 3800);
    });

    // Pintado inicial inmediato desde caché + actualización en vivo cada 20 minutos
    pintarHoraActualizacion();
    pintarResumen();
    pintarLista();
    actualizarBadgeBoton();
    actualizarNoticias(false);
    setInterval(() => actualizarNoticias(false), 20 * 60 * 1000);
    setInterval(revisarAvisoDiario, 60 * 1000);
  },
});
