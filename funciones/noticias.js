/*
 * Noticias de Inteligencia Artificial en vivo 100% en español + Resumen Diario
 * (funciones/noticias.js).
 *
 * - Consulta en tiempo real medios especializados en español (HTTPS con CORS abierto,
 *   sin clave API):
 *   1) Xataka IA
 *   2) WWWhatsnew IA
 *   3) Genbeta IA
 *   4) Applesfera IA
 *   5) Xataka Móvil IA
 *   6) Hipertextual (filtrado exclusivamente a noticias de IA)
 * - Se actualiza automáticamente cada 20 minutos.
 * - Genera automáticamente un Resumen Diario en español cada día (con historial de
 *   7 días): usa tu clave de Groq si la tienes en Chat IA, o crea un pulso inteligente
 *   local 100% en español sin necesidad de clave.
 * - Incluye lectura en voz alta (🔊 Escuchar), copia rápida, filtros por tema y aviso
 *   diario proactivo de Sharkie.
 */
Mascota.agregarFuncion({
  nombre: "noticias",

  reglas: {
    GROQ_URL: "https://api.groq.com/openai/v1/chat/completions",
    GROQ_MODELO: "openai/gpt-oss-20b",
    RSS2JSON: "https://api.rss2json.com/v1/api.json?rss_url=",

    FUENTES_RSS: [
      { id: "xataka", nombre: "Xataka IA", color: "#22c55e", soloIA: false, rss: "https://www.xataka.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "wwwhatsnew", nombre: "WWWhatsnew IA", color: "#38bdf8", soloIA: false, rss: "https://wwwhatsnew.com/category/inteligencia-artificial/feed/" },
      { id: "genbeta", nombre: "Genbeta IA", color: "#a855f7", soloIA: false, rss: "https://www.genbeta.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "applesfera", nombre: "Applesfera IA", color: "#f472b6", soloIA: false, rss: "https://www.applesfera.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "xatakamovil", nombre: "Xataka Móvil IA", color: "#fb923c", soloIA: false, rss: "https://www.xatakamovil.com/tag/inteligencia-artificial/rss2.xml" },
      { id: "hipertextual", nombre: "Hipertextual", color: "#facc15", soloIA: true, rss: "https://hipertextual.com/feed" },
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

    esNoticiaIA(texto) {
      const t = String(texto || "").toLowerCase();
      return /\b(ia|inteligencia artificial|openai|chatgpt|gpt|gemini|claude|anthropic|mistral|llama|deepseek|grok|copilot|perplexity|midjourney|sora|veo|nvidia|llm|agentes?|chatbot)\b/.test(t);
    },

    clasificarTema(texto) {
      const t = String(texto || "").toLowerCase();
      if (/\b(gpt|openai|chatgpt|claude|anthropic|gemini|llama|deepseek|mistral|grok|qwen|modelos?|llm)\b/.test(t)) return "Modelos";
      if (/\b(agentes?|automat\w*|flujos?|copilot|cursor|código|program\w*|asistentes?|chatbots?)\b/.test(t)) return "Agentes";
      if (/\b(nvidia|chips?|gpu|inversi\w*|millon\w*|empres\w*|demand\w*|ley\w*|regula\w*|mercad\w*|acuerd\w*|startups?|apple|google|meta|microsoft)\b/.test(t)) return "Industria";
      if (/\b(videos?|vídeos?|imágen\w*|imagen\w*|audio|voz|sora|veo|midjourney|diseñ\w*|apps?|herramient\w*|funci[oó]n\w*|whatsapp)\b/.test(t)) return "Herramientas";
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
      for (const it of datos.items.slice(0, 10)) {
        const titulo = this.limpiarTexto(it && it.title);
        const url = String((it && it.link) || "").trim();
        if (!titulo || !this.esUrlSegura(url)) continue;
        const extracto = this.limpiarTexto((it && (it.description || it.content)) || "").slice(0, 155);
        if (fuente.soloIA && !this.esNoticiaIA(`${titulo} ${extracto}`)) continue;
        const fechaMs =
          Date.parse(String((it && it.pubDate) || "").replace(" ", "T") + "Z") ||
          Date.parse(String((it && it.pubDate) || "")) ||
          0;
        salida.push({
          id: `${fuente.id}:${url}`,
          titulo,
          extracto,
          url,
          fuente: fuente.nombre,
          fuenteId: fuente.id,
          color: fuente.color,
          tema: this.clasificarTema(`${titulo} ${extracto}`),
          fechaMs,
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
      if (filtro === "Modelos" || filtro === "Agentes" || filtro === "Herramientas" || filtro === "Industria") {
        return lista.filter((n) => n.tema === filtro);
      }
      return lista;
    },

    resumenLocalDiario(noticias, fechaClave) {
      const lista = Array.isArray(noticias) ? noticias : [];
      if (!lista.length) {
        return {
          fecha: fechaClave,
          modo: "local",
          titular: "Sin noticias cargadas todavía",
          puntos: ["Pulsa actualizar para traer las últimas novedades de Inteligencia Artificial en español."],
          total: 0,
        };
      }
      // Selecciona hasta 4 noticias variadas de distintos medios en español
      const elegidas = [];
      const mediosUsados = new Set();
      for (const n of lista) {
        if (elegidas.length >= 4) break;
        if (!mediosUsados.has(n.fuenteId)) {
          mediosUsados.add(n.fuenteId);
          elegidas.push(n);
        }
      }
      for (const n of lista) {
        if (elegidas.length >= 4) break;
        if (!elegidas.includes(n)) elegidas.push(n);
      }

      const temas = {};
      for (const n of lista) temas[n.tema] = (temas[n.tema] || 0) + 1;
      const topTema = Object.entries(temas).sort((a, b) => b[1] - a[1])[0];

      return {
        fecha: fechaClave,
        modo: "local",
        titular: `Lo más importante hoy en IA (${lista.length} noticias · foco en ${topTema ? topTema[0] : "IA"})`,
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
            "Eres Sharkie, un tiburón 3D amistoso, pro y experto en tecnología. Redacta un resumen diario ultra claro 100% en ESPAÑOL con las noticias más relevantes de Inteligencia Artificial de hoy. Formato exacto: primero una línea corta con el titular general del día, y luego 4 viñetas empezando con '• ' (máximo 18 palabras por viñeta). Sin inglés innecesario, sin markdown pesado ni saludos largos.",
        },
        {
          role: "user",
          content: `Fecha: ${fechaClave}\nNoticias de IA en español:\n${muestra}`,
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
    // Clave v2-es para no arrastrar titulares viejos en inglés desde caché
    const cache = M.leer("noticias-ia-es-cache", null) || {};
    const historialGuardado = M.leer("noticias-ia-es-historial", []);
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

      .ni-filtros {
        display: flex; gap: 5px; flex-wrap: wrap;
      }
      .ni-filtros button {
        flex: 1 1 auto; font-size: 0.71rem; font-weight: 700; padding: 5px 6px !important;
      }
      .ni-filtros button.activo {
        background: rgba(168, 85, 247, 0.25) !important;
        border-color: rgba(168, 85, 247, 0.6) !important;
      }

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
    vivo.append(crear("span", { className: "ni-radar" }), crear("span", { textContent: "EN VIVO · En español" }));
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
    const btnRegen = crear("button", { type: "button", textContent: "✨ Nuevo resumen" });
    const btnHablar = crear("button", { type: "button", textContent: "🔊 Escuchar" });
    const btnCopiar = crear("button", { type: "button", textContent: "📋 Copiar" });
    resPie.append(btnRegen, btnHablar, btnCopiar);
    cajaResumen.append(resCab, resTitular, resLista, resPie);

    // 3. Filtros por tema + Historial (100% en español)
    const filtros = crear("div", { className: "ni-filtros" });
    const btnTodas = crear("button", { type: "button", textContent: "Todas" });
    const btnMod = crear("button", { type: "button", textContent: "🧠 Modelos" });
    const btnAg = crear("button", { type: "button", textContent: "⚡ Agentes" });
    const btnInd = crear("button", { type: "button", textContent: "🏢 Industria" });
    const btnHist = crear("button", { type: "button", textContent: "📅 Días" });
    filtros.append(btnTodas, btnMod, btnAg, btnInd, btnHist);

    // 4. Lista dinámica
    const listaEl = crear("div", { className: "ni-lista" });

    // 5. Hora de aviso diario
    const filaHora = crear("div", { className: "ni-hora-row" });
    const lblHora = crear("span", { textContent: "⏰ Aviso diario de resumen IA:" });
    const inputHora = crear("input", { type: "time", value: estado.horaResumen });
    filaHora.append(lblHora, inputHora);

    panel.cuerpo.append(top, cajaResumen, filtros, listaEl, filaHora);

    const botonBarra = M.boton({
      etiqueta: "📰 Noticias IA",
      titulo: "Noticias de IA en vivo en español y resumen diario automático",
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
        botonBarra.textContent = "📰 Noticias IA (HOY)";
      } else if (estado.noticias.length) {
        botonBarra.textContent = `📰 Noticias IA (${estado.noticias.length})`;
      } else {
        botonBarra.textContent = "📰 Noticias IA";
      }
    }

    function pintarResumen() {
      const hoy = reglas.claveDia();
      const r = estado.resumenHoy;
      resFecha.textContent = (r && r.fecha) || hoy;
      if (estado.generandoResumen) {
        resBadge.textContent = "🤖 Redactando…";
        resTitular.textContent = "Sharkie está resumiendo las noticias de IA de hoy…";
        resLista.replaceChildren();
        return;
      }
      if (!r) {
        resBadge.textContent = "✨ Resumen del día";
        resTitular.textContent = "Consultando titulares de IA en español…";
        resLista.replaceChildren();
        return;
      }
      resBadge.textContent = r.modo === "groq" ? "🤖 Resumen Groq IA" : "⚡ Resumen del día";
      resTitular.textContent = r.titular;
      resLista.replaceChildren();
      for (const p of r.puntos || []) {
        resLista.append(crear("li", { textContent: p }));
      }
      btnRegen.textContent = leerClaveGroq() ? "✨ Resumir con Groq" : "↻ Actualizar";
    }

    function pintarLista() {
      btnTodas.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "todas");
      btnMod.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "Modelos");
      btnAg.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "Agentes");
      btnInd.classList.toggle("activo", !estado.viendoHistorial && estado.filtro === "Industria");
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
            crear("span", { className: "ni-res-fecha", textContent: h.modo === "groq" ? "Groq IA" : "Resumen rápido" })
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
          textContent: estado.cargando ? "Cargando noticias de IA en español…" : estado.error || "No hay noticias en esa categoría ahora.",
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

      if (!forzarGroq && estado.resumenHoy && estado.resumenHoy.fecha === hoy && estado.resumenHoy.modo === "groq") {
        return;
      }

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
          // Conserva el resumen local en español
        } finally {
          estado.generandoResumen = false;
        }
      } else {
        estado.resumenHoy = reglas.resumenLocalDiario(estado.noticias, hoy);
        estado.historial = reglas.guardarEnHistorial(estado.historial, estado.resumenHoy);
      }

      M.guardar("noticias-ia-es-cache", {
        noticias: estado.noticias,
        actualizado: estado.actualizado,
        resumenHoy: estado.resumenHoy,
      });
      M.guardar("noticias-ia-es-historial", estado.historial);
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
        const promesas = reglas.FUENTES_RSS.map((f) =>
          fetchJson(reglas.urlRss(f.rss))
            .then((d) => reglas.procesarRss2Json(d, f))
            .catch(() => [])
        );

        const resultados = await Promise.all(promesas);
        const combinadas = reglas.combinarYOrdenar(resultados, 24);

        if (combinadas.length) {
          estado.noticias = combinadas;
          estado.actualizado = Date.now();
          await generarResumenDiario(false);
          revisarAvisoDiario();
          if (manual) {
            M.decir(`📰 ¡Noticias de IA al día! Traje ${combinadas.length} novedades en español.`, 4200);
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
    btnMod.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "Modelos"; pintarLista(); });
    btnAg.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "Agentes"; pintarLista(); });
    btnInd.addEventListener("click", () => { estado.viendoHistorial = false; estado.filtro = "Industria"; pintarLista(); });
    btnHist.addEventListener("click", () => { estado.viendoHistorial = !estado.viendoHistorial; pintarLista(); });

    inputHora.addEventListener("change", () => {
      estado.horaResumen = inputHora.value || "09:00";
      M.guardar("noticias-ia-hora", estado.horaResumen);
      M.decir(`¡Anotado! Te avisaré tu resumen diario de IA desde las ${estado.horaResumen}.`, 3800);
    });

    pintarHoraActualizacion();
    pintarResumen();
    pintarLista();
    actualizarBadgeBoton();
    actualizarNoticias(false);
    setInterval(() => actualizarNoticias(false), 20 * 60 * 1000);
    setInterval(revisarAvisoDiario, 60 * 1000);
  },
});
