/*
 * Mercados en tiempo real: Bitcoin (BTC) y principales acciones de EE. UU. en USD
 * (funciones/mercados.js).
 *
 * - Sin clave API por defecto y 100% CORS abierto:
 *   1) Cotizaciones + historial (sparklines) de BTC y 7 grandes acciones
 *      (AAPL, NVDA, MSFT, AMZN, GOOGL, TSLA, META) vía CoinGecko Markets.
 *   2) Stream en tiempo real segundo a segundo para Bitcoin vía WebSocket
 *      público de Binance (con respaldo REST de Binance).
 *   3) Modo opcional de bolsa directa (Finnhub) si el usuario pega su clave
 *      gratuita en el panel.
 * - Interfaz animada: cinta ticker infinita, tarjeta hero de BTC con curva SVG
 *   trazada en vivo, tarjetas con entrada escalonada, destellos verde/rojo en
 *   cada cambio de precio y barra de rango 24h.
 */
Mascota.agregarFuncion({
  nombre: "mercados",

  reglas: {
    API_COINGECKO: "https://api.coingecko.com/api/v3/coins/markets",
    API_BINANCE_24H: "https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT",
    API_BINANCE_KLINES: "https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=24",
    WS_BINANCE_BTC: "wss://stream.binance.com:9443/ws/btcusdt@miniTicker",
    API_FINNHUB_QUOTE: "https://finnhub.io/api/v1/quote",

    ACTIVOS: [
      { id: "bitcoin", simbolo: "BTC", nombre: "Bitcoin", tipo: "cripto", color: "#f59e0b", acento: "#fbbf24" },
      { id: "nvidia-xstock", simbolo: "NVDA", nombre: "NVIDIA", tipo: "accion", color: "#22c55e", acento: "#4ade80" },
      { id: "apple-xstock", simbolo: "AAPL", nombre: "Apple", tipo: "accion", color: "#38bdf8", acento: "#7dd3fc" },
      { id: "microsoft-xstock", simbolo: "MSFT", nombre: "Microsoft", tipo: "accion", color: "#3b82f6", acento: "#60a5fa" },
      { id: "amazon-xstock", simbolo: "AMZN", nombre: "Amazon", tipo: "accion", color: "#fb923c", acento: "#fdba74" },
      { id: "alphabet-xstock", simbolo: "GOOGL", nombre: "Alphabet", tipo: "accion", color: "#06b6d4", acento: "#22d3ee" },
      { id: "tesla-xstock", simbolo: "TSLA", nombre: "Tesla", tipo: "accion", color: "#ef4444", acento: "#f87171" },
      { id: "meta-xstock", simbolo: "META", nombre: "Meta", tipo: "accion", color: "#818cf8", acento: "#a5b4fc" },
    ],

    urlCoinGecko() {
      const ids = this.ACTIVOS.map((a) => a.id).join(",");
      return `${this.API_COINGECKO}?vs_currency=usd&ids=${encodeURIComponent(ids)}&sparkline=true`;
    },

    urlFinnhub(simbolo, clave) {
      return `${this.API_FINNHUB_QUOTE}?symbol=${encodeURIComponent(String(simbolo || ""))}&token=${encodeURIComponent(String(clave || ""))}`;
    },

    // Reduce series largas (ej. 168 puntos) a N puntos suaves para sparklines SVG.
    muestrearSerie(serie, maxPuntos = 28) {
      if (!Array.isArray(serie)) return [];
      const limpios = serie.map(Number).filter((n) => Number.isFinite(n) && n > 0);
      if (limpios.length <= maxPuntos) return limpios;
      const salida = [];
      const paso = (limpios.length - 1) / (maxPuntos - 1);
      for (let i = 0; i < maxPuntos; i++) {
        salida.push(limpios[Math.round(i * paso)]);
      }
      return salida;
    },

    procesarCoinGecko(lista) {
      if (!Array.isArray(lista)) return {};
      const porId = new Map();
      for (const item of lista) {
        if (item && typeof item.id === "string") porId.set(item.id, item);
      }
      const mapa = {};
      for (const meta of this.ACTIVOS) {
        const raw = porId.get(meta.id);
        if (!raw || !Number.isFinite(Number(raw.current_price))) continue;
        const serieRaw = raw.sparkline_in_7d && Array.isArray(raw.sparkline_in_7d.price)
          ? raw.sparkline_in_7d.price.slice(-48)
          : [];
        mapa[meta.simbolo] = {
          simbolo: meta.simbolo,
          nombre: meta.nombre,
          tipo: meta.tipo,
          precio: Number(raw.current_price),
          cambioPct: Number.isFinite(Number(raw.price_change_percentage_24h))
            ? Number(raw.price_change_percentage_24h)
            : 0,
          alto24h: Number.isFinite(Number(raw.high_24h)) ? Number(raw.high_24h) : null,
          bajo24h: Number.isFinite(Number(raw.low_24h)) ? Number(raw.low_24h) : null,
          serie: this.muestrearSerie(serieRaw, 26),
          fuente: "CoinGecko",
        };
      }
      return mapa;
    },

    procesarBinanceBtc(ticker, klines) {
      const precio = Number(ticker && (ticker.lastPrice ?? ticker.c));
      if (!Number.isFinite(precio) || precio <= 0) return null;
      const cambioPct = Number(ticker.priceChangePercent);
      const apertura = Number(ticker.o);
      const pctCalculado = Number.isFinite(cambioPct)
        ? cambioPct
        : Number.isFinite(apertura) && apertura > 0
          ? ((precio - apertura) / apertura) * 100
          : 0;
      const alto24h = Number(ticker.highPrice ?? ticker.h);
      const bajo24h = Number(ticker.lowPrice ?? ticker.l);
      const serie = Array.isArray(klines)
        ? this.muestrearSerie(klines.map((k) => Number(Array.isArray(k) ? k[4] : k)), 24)
        : [];
      return {
        simbolo: "BTC",
        nombre: "Bitcoin",
        tipo: "cripto",
        precio,
        cambioPct: Math.round(pctCalculado * 100) / 100,
        alto24h: Number.isFinite(alto24h) ? alto24h : null,
        bajo24h: Number.isFinite(bajo24h) ? bajo24h : null,
        serie,
        fuente: "Binance",
      };
    },

    procesarFinnhub(simbolo, nombre, datos) {
      const precio = Number(datos && datos.c);
      if (!Number.isFinite(precio) || precio <= 0) return null;
      return {
        simbolo,
        nombre,
        tipo: "accion",
        precio,
        cambioPct: Number.isFinite(Number(datos.dp)) ? Number(datos.dp) : 0,
        alto24h: Number.isFinite(Number(datos.h)) ? Number(datos.h) : null,
        bajo24h: Number.isFinite(Number(datos.l)) ? Number(datos.l) : null,
        fuente: "Finnhub",
      };
    },

    direccionTick(anterior, actual) {
      const a = Number(anterior);
      const b = Number(actual);
      if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || a === b) return "igual";
      return b > a ? "sube" : "baja";
    },

    formatearUsd(precio) {
      const n = Number(precio);
      if (!Number.isFinite(n)) return "$—";
      const abs = Math.abs(n);
      const signo = n < 0 ? "-" : "";
      const dec = abs >= 1000 ? 0 : 2;
      const partes = abs.toFixed(dec).split(".");
      const ent = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return dec > 0 ? `${signo}$${ent}.${partes[1]}` : `${signo}$${ent}`;
    },

    formatearUsdCompacto(precio) {
      const n = Number(precio);
      if (!Number.isFinite(n) || n <= 0) return "";
      if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
      return `$${Math.round(n)}`;
    },

    formatearPorcentaje(pct) {
      const n = Number(pct);
      if (!Number.isFinite(n)) return "0.00%";
      const flecha = n > 0.004 ? "▲" : n < -0.004 ? "▼" : "•";
      const signo = n > 0.004 ? "+" : "";
      return `${flecha} ${signo}${n.toFixed(2)}%`;
    },

    formatearCopAprox(usd, tasaCop) {
      const u = Number(usd);
      const t = Number(tasaCop);
      if (!Number.isFinite(u) || !Number.isFinite(t) || u <= 0 || t <= 0) return "";
      const cop = Math.round(u * t);
      if (cop >= 1000000) return `≈ $${(cop / 1000000).toFixed(2).replace(".", ",")}M COP`;
      return `≈ $${cop.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} COP`;
    },

    posicionEnRango(precio, bajo, alto) {
      const p = Number(precio);
      const lo = Number(bajo);
      const hi = Number(alto);
      if (!Number.isFinite(p) || !Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return 50;
      const pct = ((p - lo) / (hi - lo)) * 100;
      return Math.max(4, Math.min(96, Math.round(pct)));
    },

    // Construye rutas SVG (línea + área) y coordenadas del punto final para una serie.
    geometriaSparkline(serie, ancho = 120, alto = 34, margen = 3) {
      const pts = Array.isArray(serie)
        ? serie.map(Number).filter((n) => Number.isFinite(n))
        : [];
      if (pts.length < 2) return null;
      const min = Math.min(...pts);
      const max = Math.max(...pts);
      const rango = max - min || 1;
      const utilAncho = Math.max(1, ancho - margen * 2);
      const utilAlto = Math.max(1, alto - margen * 2);

      const coords = pts.map((v, i) => {
        const x = margen + (i / (pts.length - 1)) * utilAncho;
        const norm = max === min ? 0.5 : (v - min) / rango;
        const y = margen + (1 - norm) * utilAlto;
        return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
      });

      const linea = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x},${y}`).join(" ");
      const ultimo = coords[coords.length - 1];
      const primero = coords[0];
      const area = `${linea} L${ultimo[0]},${alto} L${primero[0]},${alto} Z`;
      return { linea, area, ultimoX: ultimo[0], ultimoY: ultimo[1] };
    },

    filtrarYOrdenarAcciones(cotizaciones, filtro = "todas", orden = "defecto") {
      const acciones = this.ACTIVOS
        .filter((a) => a.tipo === "accion")
        .map((meta) => ({
          ...meta,
          dato: cotizaciones && cotizaciones[meta.simbolo] ? cotizaciones[meta.simbolo] : null,
        }));

      const filtradas = acciones.filter((item) => {
        if (filtro === "alza") return item.dato && item.dato.cambioPct > 0;
        if (filtro === "baja") return item.dato && item.dato.cambioPct < 0;
        return true;
      });

      if (orden === "cambio") {
        filtradas.sort((a, b) => {
          const pa = a.dato ? a.dato.cambioPct : -Infinity;
          const pb = b.dato ? b.dato.cambioPct : -Infinity;
          return pb - pa;
        });
      }
      return filtradas;
    },
  },

  iniciar(M, reglas) {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const cache = M.leer("mercados-cache", null) || {};
    const divisaCache = M.leer("divisas-cache", null) || {};

    const estado = {
      cotizaciones: cache.cotizaciones && typeof cache.cotizaciones === "object" ? cache.cotizaciones : {},
      actualizado: cache.actualizado || 0,
      tasaCop: Number(divisaCache.tasaMercado || (divisaCache.trm && divisaCache.trm.valor)) || null,
      filtro: "todas",
      orden: "defecto",
      expandida: null,
      claveFinnhub: String(M.leer("mercados-finnhub-key", "") || ""),
      wsActivo: false,
      cargando: false,
      error: "",
    };

    let socketBtc = null;
    let timerRefresco = null;
    let cicloProgreso = 0;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .mercados {
        display: flex; flex-direction: column; gap: 10px;
      }
      .mk-barra-vivo {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 0.74rem; font-weight: 700;
      }
      .mk-vivo-pill {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 3px 9px; border-radius: 999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #10b981;
      }
      @media (prefers-color-scheme: dark) {
        .mk-vivo-pill { color: #34d399; }
      }
      .mk-vivo-pill.ws {
        background: rgba(245, 158, 11, 0.16);
        border-color: rgba(245, 158, 11, 0.45);
        color: #f59e0b;
      }
      @media (prefers-color-scheme: dark) {
        .mk-vivo-pill.ws { color: #fbbf24; }
      }
      .mk-radar {
        width: 8px; height: 8px; border-radius: 50%; background: currentColor;
        position: relative;
      }
      .mk-radar::after {
        content: ""; position: absolute; inset: -3px; border-radius: 50%;
        border: 1.5px solid currentColor;
        animation: mk-onda 1.8s cubic-bezier(0, 0.2, 0.8, 1) infinite;
      }
      @keyframes mk-onda {
        0% { transform: scale(0.6); opacity: 0.9; }
        100% { transform: scale(2.1); opacity: 0; }
      }
      .mk-hora-btn {
        display: inline-flex; align-items: center; gap: 6px; opacity: 0.85;
      }
      .mk-btn-sync {
        padding: 4px 8px !important; font-size: 0.72rem; font-weight: 700;
      }

      /* Barra de progreso animada hacia el próximo refresco */
      .mk-progreso-track {
        height: 2.5px; width: 100%; border-radius: 999px; overflow: hidden;
        background: rgba(148, 163, 184, 0.18);
      }
      .mk-progreso-fill {
        height: 100%; width: 100%; border-radius: 999px;
        background: linear-gradient(90deg, #38bdf8, #34d399, #fbbf24);
        transform-origin: left center;
        animation: mk-barra-tiempo 45s linear infinite;
      }
      @keyframes mk-barra-tiempo {
        0% { transform: scaleX(0); }
        100% { transform: scaleX(1); }
      }

      /* Cinta ticker horizontal infinita */
      .mk-ticker-wrap {
        position: relative; overflow: hidden; border-radius: 12px;
        background: rgba(127, 145, 165, 0.11);
        border: 1px solid rgba(148, 163, 184, 0.2);
        padding: 5px 0;
        mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
        -webkit-mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent);
      }
      .mk-ticker-pista {
        display: flex; gap: 14px; width: max-content;
        animation: mk-cinta 26s linear infinite;
      }
      .mk-ticker-wrap:hover .mk-ticker-pista { animation-play-state: paused; }
      @keyframes mk-cinta {
        0% { transform: translateX(0); }
        100% { transform: translateX(-50%); }
      }
      .mk-ticker-item {
        display: inline-flex; align-items: center; gap: 5px;
        font-size: 0.72rem; font-weight: 700; white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .mk-ticker-sym { opacity: 0.75; }
      .mk-up { color: #10b981; }
      .mk-down { color: #ef4444; }
      @media (prefers-color-scheme: dark) {
        .mk-up { color: #34d399; }
        .mk-down { color: #f87171; }
      }

      /* Tarjeta Hero Bitcoin */
      .mk-btc-hero {
        position: relative; overflow: hidden; border-radius: 18px;
        padding: 12px 13px;
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.18), rgba(14, 165, 233, 0.08) 55%, rgba(245, 158, 11, 0.07));
        border: 1px solid rgba(245, 158, 11, 0.38);
        box-shadow: 0 10px 26px rgba(245, 158, 11, 0.12);
        transition: transform .25s cubic-bezier(.22,1,.36,1), box-shadow .25s ease, border-color .25s ease;
      }
      .mk-btc-hero::before {
        content: ""; position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(115deg, transparent 35%, rgba(255, 255, 255, 0.14) 50%, transparent 65%);
        transform: translateX(-120%);
        animation: mk-brillo 5.5s ease-in-out infinite;
      }
      @keyframes mk-brillo {
        0%, 60% { transform: translateX(-120%); }
        100% { transform: translateX(130%); }
      }
      .mk-btc-hero:hover {
        transform: translateY(-2px);
        box-shadow: 0 14px 30px rgba(245, 158, 11, 0.22);
      }
      .mk-btc-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .mk-btc-id {
        display: flex; align-items: center; gap: 9px;
      }
      .mk-btc-icono {
        width: 34px; height: 34px; border-radius: 11px;
        display: grid; place-items: center; font-weight: 900; font-size: 1.05rem;
        background: linear-gradient(135deg, #f59e0b, #fbbf24);
        color: #1c1002;
        box-shadow: 0 4px 12px rgba(245, 158, 11, 0.42);
      }
      .mk-btc-titulo { font-size: 0.92rem; font-weight: 800; line-height: 1.1; }
      .mk-btc-sub { font-size: 0.7rem; opacity: 0.75; font-weight: 600; }

      .mk-delta {
        display: inline-flex; align-items: center; gap: 3px;
        padding: 3px 8px; border-radius: 999px;
        font-size: 0.72rem; font-weight: 800; font-variant-numeric: tabular-nums;
      }
      .mk-delta.up { background: rgba(16, 185, 129, 0.18); color: #10b981; }
      .mk-delta.down { background: rgba(239, 68, 68, 0.18); color: #ef4444; }
      @media (prefers-color-scheme: dark) {
        .mk-delta.up { color: #34d399; }
        .mk-delta.down { color: #f87171; }
      }

      .mk-btc-centro {
        display: flex; align-items: flex-end; justify-content: space-between; gap: 8px;
        margin-top: 8px;
      }
      .mk-btc-precio {
        font-size: 1.58rem; font-weight: 900; letter-spacing: -0.03em;
        font-variant-numeric: tabular-nums; line-height: 1.05;
        transition: color .25s ease, transform .25s cubic-bezier(.22,1,.36,1);
      }
      .mk-btc-cop {
        font-size: 0.72rem; opacity: 0.8; font-weight: 600; margin-top: 2px;
        font-variant-numeric: tabular-nums;
      }
      .mk-spark-hero { width: 122px; height: 42px; flex: 0 0 auto; overflow: visible; }

      /* Animación de trazado SVG en sparklines */
      .mk-spark-linea {
        fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
        stroke-dasharray: 280; stroke-dashoffset: 0;
        animation: mk-trazar 1.05s cubic-bezier(.22,1,.36,1);
      }
      @keyframes mk-trazar {
        from { stroke-dashoffset: 280; }
        to { stroke-dashoffset: 0; }
      }
      .mk-spark-punto {
        animation: mk-latido 1.6s ease-in-out infinite;
        transform-box: fill-box; transform-origin: center;
      }
      @keyframes mk-latido {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.65); opacity: 0.7; }
      }

      /* Destello en tiempo real cuando cambia un precio */
      .mk-tick-sube { animation: mk-flash-up .75s cubic-bezier(.22,1,.36,1); }
      .mk-tick-baja { animation: mk-flash-down .75s cubic-bezier(.22,1,.36,1); }
      @keyframes mk-flash-up {
        0% { color: #34d399; text-shadow: 0 0 14px rgba(52, 211, 153, 0.75); transform: translateY(-2px); }
        100% { text-shadow: none; transform: translateY(0); }
      }
      @keyframes mk-flash-down {
        0% { color: #f87171; text-shadow: 0 0 14px rgba(248, 113, 113, 0.75); transform: translateY(2px); }
        100% { text-shadow: none; transform: translateY(0); }
      }

      /* Barra de rango 24h */
      .mk-rango {
        margin-top: 8px; display: flex; flex-direction: column; gap: 3px;
      }
      .mk-rango-lbls {
        display: flex; justify-content: space-between; font-size: 0.68rem; opacity: 0.76;
        font-variant-numeric: tabular-nums;
      }
      .mk-rango-pista {
        position: relative; height: 5px; border-radius: 999px;
        background: linear-gradient(90deg, rgba(239,68,68,0.4), rgba(250,204,21,0.45), rgba(16,185,129,0.5));
      }
      .mk-rango-marca {
        position: absolute; top: 50%; width: 10px; height: 10px; border-radius: 50%;
        background: #fff; border: 2px solid #0ea5e9;
        transform: translate(-50%, -50%);
        box-shadow: 0 0 8px rgba(56, 189, 248, 0.8);
        transition: left .45s cubic-bezier(.22,1,.36,1);
      }

      /* Filtros de acciones */
      .mk-filtros {
        display: flex; gap: 5px; flex-wrap: wrap;
      }
      .mk-filtros button {
        flex: 1 1 auto; font-size: 0.72rem; font-weight: 700; padding: 5px 7px;
      }
      .mk-filtros button.activo {
        background: rgba(56, 189, 248, 0.25) !important;
        border-color: rgba(56, 189, 248, 0.55) !important;
      }

      /* Lista de tarjetas de acciones */
      .mk-lista {
        display: flex; flex-direction: column; gap: 7px;
        max-height: 270px; overflow-y: auto; padding-right: 2px;
      }
      .mk-card {
        border-radius: 15px; padding: 9px 10px;
        background: rgba(127, 145, 165, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.2);
        cursor: pointer;
        transition: transform .22s cubic-bezier(.22,1,.36,1), background .2s ease, border-color .2s ease, box-shadow .22s ease;
        animation: mk-entrar .42s cubic-bezier(.22,1,.36,1) both;
        animation-delay: calc(var(--i, 0) * 45ms);
      }
      @keyframes mk-entrar {
        from { opacity: 0; transform: translateY(10px) scale(0.97); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      .mk-card:hover {
        transform: translateY(-2px);
        background: rgba(56, 189, 248, 0.12);
        border-color: rgba(56, 189, 248, 0.38);
        box-shadow: 0 8px 18px rgba(0, 0, 0, 0.16);
      }
      .mk-card-fila {
        display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: 8px;
      }
      .mk-emblema {
        width: 32px; height: 32px; border-radius: 10px;
        display: grid; place-items: center;
        font-size: 0.68rem; font-weight: 900; letter-spacing: -0.02em;
        color: #07131e;
        background: linear-gradient(135deg, var(--c1), var(--c2));
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
      }
      .mk-info { min-width: 0; }
      .mk-sym { font-size: 0.84rem; font-weight: 800; line-height: 1.1; }
      .mk-nom { font-size: 0.69rem; opacity: 0.72; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .mk-spark-mini { width: 58px; height: 24px; overflow: visible; }
      .mk-precios { text-align: right; font-variant-numeric: tabular-nums; }
      .mk-precio { font-size: 0.88rem; font-weight: 800; line-height: 1.15; }
      .mk-pct-mini { font-size: 0.69rem; font-weight: 800; }

      .mk-detalle {
        margin-top: 8px; padding-top: 8px;
        border-top: 1px dashed rgba(148, 163, 184, 0.28);
        font-size: 0.72rem;
        animation: mk-entrar .25s ease both;
      }
      .mk-detalle-pie {
        display: flex; justify-content: space-between; align-items: center; margin-top: 6px; opacity: 0.85;
      }

      /* Ajuste opcional de Finnhub */
      .mk-config {
        font-size: 0.72rem; opacity: 0.86;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
        padding-top: 6px;
      }
      .mk-config summary { cursor: pointer; font-weight: 700; list-style: none; }
      .mk-config-fila { display: flex; gap: 6px; margin-top: 6px; }
      .mk-config-fila input { flex: 1; font-size: 0.74rem; padding: 5px 8px; }
      .mk-config-fila button { font-size: 0.72rem; padding: 5px 8px; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);

    function crearSparklineSvg(serie, positivo, ancho, alto, idGrad, esHero) {
      const geo = reglas.geometriaSparkline(serie, ancho, alto, esHero ? 4 : 2);
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", `0 0 ${ancho} ${alto}`);
      svg.setAttribute("class", esHero ? "mk-spark-hero" : "mk-spark-mini");
      svg.setAttribute("aria-hidden", "true");
      if (!geo) return svg;

      const color = positivo ? "#34d399" : "#f87171";
      const defs = document.createElementNS(SVG_NS, "defs");
      const grad = document.createElementNS(SVG_NS, "linearGradient");
      grad.setAttribute("id", idGrad);
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", "0");
      grad.setAttribute("y2", "1");

      const stop1 = document.createElementNS(SVG_NS, "stop");
      stop1.setAttribute("offset", "0%");
      stop1.setAttribute("stop-color", color);
      stop1.setAttribute("stop-opacity", esHero ? "0.38" : "0.28");
      const stop2 = document.createElementNS(SVG_NS, "stop");
      stop2.setAttribute("offset", "100%");
      stop2.setAttribute("stop-color", color);
      stop2.setAttribute("stop-opacity", "0");
      grad.append(stop1, stop2);
      defs.append(grad);

      const area = document.createElementNS(SVG_NS, "path");
      area.setAttribute("d", geo.area);
      area.setAttribute("fill", `url(#${idGrad})`);

      const linea = document.createElementNS(SVG_NS, "path");
      linea.setAttribute("d", geo.linea);
      linea.setAttribute("stroke", color);
      linea.setAttribute("class", "mk-spark-linea");

      svg.append(defs, area, linea);

      if (esHero) {
        const punto = document.createElementNS(SVG_NS, "circle");
        punto.setAttribute("cx", String(geo.ultimoX));
        punto.setAttribute("cy", String(geo.ultimoY));
        punto.setAttribute("r", "3.2");
        punto.setAttribute("fill", color);
        punto.setAttribute("class", "mk-spark-punto");
        svg.append(punto);
      }
      return svg;
    }

    const panel = M.panel("Mercados · BTC y Acciones");
    panel.cuerpo.classList.add("mercados");

    // 1. Barra de estado en vivo
    const barraVivo = crear("div", { className: "mk-barra-vivo" });
    const vivoPill = crear("span", { className: "mk-vivo-pill" });
    const radar = crear("span", { className: "mk-radar" });
    const vivoTxt = crear("span", { textContent: "EN VIVO" });
    vivoPill.append(radar, vivoTxt);

    const horaBtn = crear("div", { className: "mk-hora-btn" });
    const horaTxt = crear("span", { textContent: "Cargando…" });
    const btnSync = crear("button", { type: "button", className: "mk-btn-sync", textContent: "↻" });
    btnSync.title = "Actualizar mercados ahora";
    horaBtn.append(horaTxt, btnSync);
    barraVivo.append(vivoPill, horaBtn);

    const progresoTrack = crear("div", { className: "mk-progreso-track" });
    const progresoFill = crear("div", { className: "mk-progreso-fill" });
    progresoTrack.append(progresoFill);

    // 2. Cinta ticker animada
    const tickerWrap = crear("div", { className: "mk-ticker-wrap" });
    const tickerPista = crear("div", { className: "mk-ticker-pista" });
    tickerWrap.append(tickerPista);

    // 3. Tarjeta Hero Bitcoin
    const btcHero = crear("section", { className: "mk-btc-hero" });
    const btcTop = crear("div", { className: "mk-btc-top" });
    const btcId = crear("div", { className: "mk-btc-id" });
    const btcIco = crear("div", { className: "mk-btc-icono", textContent: "₿" });
    const btcTitulos = crear("div");
    btcTitulos.append(
      crear("div", { className: "mk-btc-titulo", textContent: "Bitcoin" }),
      crear("div", { className: "mk-btc-sub", textContent: "BTC / USD · Tiempo real" })
    );
    btcId.append(btcIco, btcTitulos);
    const btcDelta = crear("span", { className: "mk-delta up", textContent: "—" });
    btcTop.append(btcId, btcDelta);

    const btcCentro = crear("div", { className: "mk-btc-centro" });
    const btcPreciosWrap = crear("div");
    const btcPrecioEl = crear("div", { className: "mk-btc-precio", textContent: "$—" });
    const btcCopEl = crear("div", { className: "mk-btc-cop", textContent: "" });
    btcPreciosWrap.append(btcPrecioEl, btcCopEl);
    const btcSparkSlot = crear("div");
    btcCentro.append(btcPreciosWrap, btcSparkSlot);

    const btcRango = crear("div", { className: "mk-rango" });
    const btcRangoLbls = crear("div", { className: "mk-rango-lbls" });
    const btcMinLbl = crear("span", { textContent: "Mín 24h: —" });
    const btcMaxLbl = crear("span", { textContent: "Máx 24h: —" });
    btcRangoLbls.append(btcMinLbl, btcMaxLbl);
    const btcRangoPista = crear("div", { className: "mk-rango-pista" });
    const btcRangoMarca = crear("div", { className: "mk-rango-marca" });
    btcRangoMarca.style.left = "50%";
    btcRangoPista.append(btcRangoMarca);
    btcRango.append(btcRangoLbls, btcRangoPista);

    btcHero.append(btcTop, btcCentro, btcRango);

    // 4. Filtros y orden de acciones
    const filtrosWrap = crear("div", { className: "mk-filtros" });
    const btnTodas = crear("button", { type: "button", textContent: "Todas (7)" });
    const btnAlza = crear("button", { type: "button", textContent: "▲ Al alza" });
    const btnBaja = crear("button", { type: "button", textContent: "▼ A la baja" });
    const btnOrden = crear("button", { type: "button", textContent: "↕️ % 24h" });
    filtrosWrap.append(btnTodas, btnAlza, btnBaja, btnOrden);

    // 5. Lista de acciones
    const listaAcciones = crear("div", { className: "mk-lista" });

    // 6. Configuración opcional Finnhub
    const configDet = crear("details", { className: "mk-config" });
    const configSum = crear("summary", { textContent: "⚙️ Bolsa directa Finnhub (opcional)" });
    const configNota = crear("p", {
      className: "nota",
      textContent: "Por defecto funciona sin clave. Si tienes una clave gratuita de finnhub.io, pégala aquí para cotizaciones directas NYSE/NASDAQ:",
    });
    const configFila = crear("div", { className: "mk-config-fila" });
    const inputClave = crear("input", {
      type: "password",
      placeholder: "Clave gratuita de Finnhub…",
      value: estado.claveFinnhub,
    });
    const btnGuardarClave = crear("button", { type: "button", textContent: "Guardar" });
    configFila.append(inputClave, btnGuardarClave);
    configDet.append(configSum, configNota, configFila);

    panel.cuerpo.append(barraVivo, progresoTrack, tickerWrap, btcHero, filtrosWrap, listaAcciones, configDet);

    const raizPanel = panel.elemento || panel.cuerpo.parentElement;

    const botonBarra = M.boton({
      etiqueta: "📈 Mercados",
      titulo: "Bitcoin y principales acciones de EE. UU. en tiempo real",
      alPulsar() {
        const abriendo = raizPanel ? raizPanel.hidden : true;
        panel.alternar();
        if (abriendo) {
          M.emitir("pose:mostrar", { id: "cuentas", ms: 3200 });
          iniciarStreamBtc();
          actualizarMercados(false);
          programarAutoRefresco();
        } else {
          detenerStreamBtc();
          detenerAutoRefresco();
        }
      },
    });

    // Cierra WebSocket si tema.js oculta el panel al abrir otro
    if (raizPanel) {
      new MutationObserver(() => {
        if (raizPanel.hidden) {
          detenerStreamBtc();
          detenerAutoRefresco();
        }
      }).observe(raizPanel, { attributes: true, attributeFilter: ["hidden"] });
    }

    // Escucha actualizaciones de tasa COP desde funciones/divisas.js
    M.en("divisas:tasa", (dato) => {
      if (dato && Number(dato.tasa) > 100) {
        estado.tasaCop = Number(dato.tasa);
        pintarHeroBtc(null);
        if (estado.expandida) pintarAcciones(false);
      }
    });

    function reiniciarBarraProgreso() {
      cicloProgreso += 1;
      progresoFill.style.animation = "none";
      void progresoFill.offsetWidth;
      progresoFill.style.animation = "";
    }

    function animarFlash(el, dir) {
      if (!el || dir === "igual") return;
      el.classList.remove("mk-tick-sube", "mk-tick-baja");
      void el.offsetWidth;
      el.classList.add(dir === "sube" ? "mk-tick-sube" : "mk-tick-baja");
    }

    function pintarBarraEstado() {
      vivoPill.classList.toggle("ws", estado.wsActivo);
      vivoTxt.textContent = estado.wsActivo ? "EN VIVO · Stream BTC" : "EN VIVO · Auto 45s";
      if (estado.error && !Object.keys(estado.cotizaciones).length) {
        horaTxt.textContent = estado.error;
      } else if (estado.actualizado) {
        const d = new Date(estado.actualizado);
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        const ss = String(d.getSeconds()).padStart(2, "0");
        horaTxt.textContent = `${hh}:${mm}:${ss}`;
      }
      const btc = estado.cotizaciones.BTC;
      if (btc && Number.isFinite(btc.precio)) {
        botonBarra.textContent = `📈 Mercados (${reglas.formatearUsdCompacto(btc.precio)})`;
      }
    }

    function pintarTicker() {
      tickerPista.replaceChildren();
      const items = reglas.ACTIVOS
        .map((a) => estado.cotizaciones[a.simbolo])
        .filter(Boolean);
      if (!items.length) return;
      // Duplicamos el contenido para un bucle infinito continuo sin cortes
      const ciclo = [...items, ...items];
      for (const it of ciclo) {
        const span = crear("span", { className: "mk-ticker-item" });
        const sym = crear("span", { className: "mk-ticker-sym", textContent: it.simbolo });
        const pr = crear("span", { textContent: reglas.formatearUsd(it.precio) });
        const pct = crear("span", {
          className: it.cambioPct >= 0 ? "mk-up" : "mk-down",
          textContent: reglas.formatearPorcentaje(it.cambioPct),
        });
        span.append(sym, pr, pct);
        tickerPista.append(span);
      }
    }

    function pintarHeroBtc(direccion) {
      const btc = estado.cotizaciones.BTC;
      if (!btc) {
        btcPrecioEl.textContent = estado.cargando ? "Cargando…" : "$—";
        return;
      }
      btcPrecioEl.textContent = `${reglas.formatearUsd(btc.precio)} USD`;
      if (direccion) animarFlash(btcPrecioEl, direccion);

      const pos = btc.cambioPct >= 0;
      btcDelta.textContent = reglas.formatearPorcentaje(btc.cambioPct);
      btcDelta.className = `mk-delta ${pos ? "up" : "down"}`;

      btcCopEl.textContent = estado.tasaCop
        ? reglas.formatearCopAprox(btc.precio, estado.tasaCop)
        : "Abre Divisas para ver valor en COP";

      if (btc.bajo24h && btc.alto24h) {
        btcMinLbl.textContent = `Mín 24h: ${reglas.formatearUsd(btc.bajo24h)}`;
        btcMaxLbl.textContent = `Máx 24h: ${reglas.formatearUsd(btc.alto24h)}`;
        btcRangoMarca.style.left = `${reglas.posicionEnRango(btc.precio, btc.bajo24h, btc.alto24h)}%`;
        btcRango.hidden = false;
      } else {
        btcRango.hidden = true;
      }

      if (Array.isArray(btc.serie) && btc.serie.length >= 2) {
        btcSparkSlot.replaceChildren(
          crearSparklineSvg(btc.serie, pos, 122, 42, "grad-btc-hero", true)
        );
      }
    }

    function pintarAcciones(animarEntrada = true) {
      btnTodas.classList.toggle("activo", estado.filtro === "todas");
      btnAlza.classList.toggle("activo", estado.filtro === "alza");
      btnBaja.classList.toggle("activo", estado.filtro === "baja");
      btnOrden.classList.toggle("activo", estado.orden === "cambio");

      const lista = reglas.filtrarYOrdenarAcciones(estado.cotizaciones, estado.filtro, estado.orden);
      listaAcciones.replaceChildren();

      if (!lista.length) {
        const vacio = crear("p", {
          className: "nota",
          textContent: "Ninguna acción coincide con ese filtro ahora.",
        });
        vacio.style.textAlign = "center";
        listaAcciones.append(vacio);
        return;
      }

      lista.forEach((item, idx) => {
        const d = item.dato;
        const pos = !d || d.cambioPct >= 0;
        const card = crear("article", { className: "mk-card" });
        card.style.setProperty("--i", String(animarEntrada ? idx : 0));
        if (!animarEntrada) card.style.animation = "none";

        const fila = crear("div", { className: "mk-card-fila" });
        const emblema = crear("div", { className: "mk-emblema", textContent: item.simbolo });
        emblema.style.setProperty("--c1", item.color);
        emblema.style.setProperty("--c2", item.acento);

        const info = crear("div", { className: "mk-info" });
        info.append(
          crear("div", { className: "mk-sym", textContent: item.simbolo }),
          crear("div", { className: "mk-nom", textContent: item.nombre })
        );

        const spark = d && Array.isArray(d.serie) && d.serie.length >= 2
          ? crearSparklineSvg(d.serie, pos, 58, 24, `grad-mk-${item.simbolo}`, false)
          : crear("div", { className: "mk-spark-mini" });

        const precios = crear("div", { className: "mk-precios" });
        const prEl = crear("div", {
          className: "mk-precio",
          textContent: d ? reglas.formatearUsd(d.precio) : "…",
        });
        const pctEl = crear("div", {
          className: `mk-pct-mini ${pos ? "mk-up" : "mk-down"}`,
          textContent: d ? reglas.formatearPorcentaje(d.cambioPct) : "—",
        });
        precios.append(prEl, pctEl);

        fila.append(emblema, info, spark, precios);
        card.append(fila);

        if (estado.expandida === item.simbolo && d) {
          const det = crear("div", { className: "mk-detalle" });
          if (d.bajo24h && d.alto24h) {
            const r = crear("div", { className: "mk-rango" });
            r.style.marginTop = "0";
            const rl = crear("div", { className: "mk-rango-lbls" });
            rl.append(
              crear("span", { textContent: `Mín: ${reglas.formatearUsd(d.bajo24h)}` }),
              crear("span", { textContent: `Máx: ${reglas.formatearUsd(d.alto24h)}` })
            );
            const rp = crear("div", { className: "mk-rango-pista" });
            const rm = crear("div", { className: "mk-rango-marca" });
            rm.style.left = `${reglas.posicionEnRango(d.precio, d.bajo24h, d.alto24h)}%`;
            rp.append(rm);
            r.append(rl, rp);
            det.append(r);
          }
          const pieDet = crear("div", { className: "mk-detalle-pie" });
          const copTxt = estado.tasaCop
            ? reglas.formatearCopAprox(d.precio, estado.tasaCop)
            : `Fuente: ${d.fuente || "En vivo"}`;
          pieDet.append(
            crear("span", { textContent: copTxt }),
            crear("span", { textContent: `USD · ${d.fuente || "En vivo"}` })
          );
          det.append(pieDet);
          card.append(det);
        }

        card.addEventListener("click", () => {
          estado.expandida = estado.expandida === item.simbolo ? null : item.simbolo;
          pintarAcciones(false);
        });

        listaAcciones.append(card);
      });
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

    async function actualizarMercados(manual = false) {
      if (estado.cargando) return;
      estado.cargando = true;
      estado.error = "";
      btnSync.disabled = true;

      const btcAntes = estado.cotizaciones.BTC ? estado.cotizaciones.BTC.precio : null;

      try {
        const promCG = fetchJson(reglas.urlCoinGecko())
          .then((arr) => reglas.procesarCoinGecko(arr))
          .catch(() => null);

        const promBinance = fetchJson(reglas.API_BINANCE_24H)
          .then(async (ticker) => {
            const klines = await fetchJson(reglas.API_BINANCE_KLINES).catch(() => []);
            return reglas.procesarBinanceBtc(ticker, klines);
          })
          .catch(() => null);

        const [resCG, resBtc] = await Promise.all([promCG, promBinance]);

        if (resCG && Object.keys(resCG).length) {
          for (const [sym, val] of Object.entries(resCG)) {
            estado.cotizaciones[sym] = val;
          }
        }
        if (resBtc) {
          const seriePrev = estado.cotizaciones.BTC && estado.cotizaciones.BTC.serie;
          estado.cotizaciones.BTC = {
            ...resBtc,
            serie: resBtc.serie && resBtc.serie.length >= 2 ? resBtc.serie : seriePrev || [],
          };
        }

        // Si el usuario guardó una clave gratuita de Finnhub, sobreescribe las 7 acciones con cotización directa NYSE/NASDAQ
        if (estado.claveFinnhub) {
          const acciones = reglas.ACTIVOS.filter((a) => a.tipo === "accion");
          const resultadosFh = await Promise.allSettled(
            acciones.map((a) =>
              fetchJson(reglas.urlFinnhub(a.simbolo, estado.claveFinnhub)).then((d) =>
                reglas.procesarFinnhub(a.simbolo, a.nombre, d)
              )
            )
          );
          for (const r of resultadosFh) {
            if (r.status === "fulfilled" && r.value) {
              const prev = estado.cotizaciones[r.value.simbolo];
              estado.cotizaciones[r.value.simbolo] = {
                ...r.value,
                serie: prev && prev.serie ? prev.serie : [],
              };
            }
          }
        }

        if (Object.keys(estado.cotizaciones).length) {
          estado.actualizado = Date.now();
          M.guardar("mercados-cache", {
            cotizaciones: estado.cotizaciones,
            actualizado: estado.actualizado,
          });
          reiniciarBarraProgreso();
          const dirBtc = reglas.direccionTick(btcAntes, estado.cotizaciones.BTC && estado.cotizaciones.BTC.precio);
          pintarBarraEstado();
          pintarTicker();
          pintarHeroBtc(dirBtc);
          pintarAcciones(manual || !btcAntes);
          if (manual && estado.cotizaciones.BTC) {
            M.decir(`¡Mercados al día! BTC en ${reglas.formatearUsd(estado.cotizaciones.BTC.precio)} USD.`, 4200);
            M.emitir("pose:mostrar", { id: "cuentas", ms: 3200 });
          }
        } else {
          estado.error = "Sin conexión ahora.";
          pintarBarraEstado();
        }
      } catch {
        estado.error = "No pude actualizar mercados.";
        pintarBarraEstado();
      } finally {
        estado.cargando = false;
        btnSync.disabled = false;
      }
    }

    function iniciarStreamBtc() {
      if (socketBtc || typeof WebSocket === "undefined") return;
      try {
        const ws = new WebSocket(reglas.WS_BINANCE_BTC);
        socketBtc = ws;
        ws.addEventListener("open", () => {
          estado.wsActivo = true;
          pintarBarraEstado();
        });
        ws.addEventListener("message", (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            const nuevo = Number(msg && msg.c);
            if (!Number.isFinite(nuevo) || nuevo <= 0) return;
            const prev = estado.cotizaciones.BTC || {
              simbolo: "BTC", nombre: "Bitcoin", tipo: "cripto", serie: [],
            };
            const dir = reglas.direccionTick(prev.precio, nuevo);
            const apertura = Number(msg.o);
            const cambioPct = Number.isFinite(apertura) && apertura > 0
              ? Math.round(((nuevo - apertura) / apertura) * 10000) / 100
              : prev.cambioPct || 0;
            const serie = Array.isArray(prev.serie) ? prev.serie.slice() : [];
            if (serie.length >= 2) serie[serie.length - 1] = nuevo;
            estado.cotizaciones.BTC = {
              ...prev,
              precio: nuevo,
              cambioPct,
              alto24h: Number.isFinite(Number(msg.h)) ? Number(msg.h) : prev.alto24h,
              bajo24h: Number.isFinite(Number(msg.l)) ? Number(msg.l) : prev.bajo24h,
              serie,
              fuente: "Binance Live",
            };
            estado.actualizado = Date.now();
            pintarBarraEstado();
            pintarHeroBtc(dir);
          } catch {
            // Ignora trama malformada
          }
        });
        ws.addEventListener("close", () => {
          estado.wsActivo = false;
          if (socketBtc === ws) socketBtc = null;
          pintarBarraEstado();
        });
        ws.addEventListener("error", () => {
          estado.wsActivo = false;
          pintarBarraEstado();
        });
      } catch {
        estado.wsActivo = false;
      }
    }

    function detenerStreamBtc() {
      if (!socketBtc) return;
      try { socketBtc.close(); } catch {}
      socketBtc = null;
      estado.wsActivo = false;
    }

    function programarAutoRefresco() {
      detenerAutoRefresco();
      timerRefresco = setInterval(() => {
        if (!raizPanel || !raizPanel.hidden) actualizarMercados(false);
      }, 45000);
    }

    function detenerAutoRefresco() {
      if (timerRefresco) {
        clearInterval(timerRefresco);
        timerRefresco = null;
      }
    }

    btnSync.addEventListener("click", () => actualizarMercados(true));
    btnTodas.addEventListener("click", () => { estado.filtro = "todas"; pintarAcciones(true); });
    btnAlza.addEventListener("click", () => { estado.filtro = "alza"; pintarAcciones(true); });
    btnBaja.addEventListener("click", () => { estado.filtro = "baja"; pintarAcciones(true); });
    btnOrden.addEventListener("click", () => {
      estado.orden = estado.orden === "cambio" ? "defecto" : "cambio";
      pintarAcciones(true);
    });

    btnGuardarClave.addEventListener("click", () => {
      estado.claveFinnhub = inputClave.value.trim();
      M.guardar("mercados-finnhub-key", estado.claveFinnhub);
      M.decir(estado.claveFinnhub ? "¡Clave Finnhub guardada! Actualizando bolsa…" : "Volví al modo sin clave.", 3500);
      actualizarMercados(true);
    });

    // Pintado inicial inmediato desde caché + primera consulta suave para la insignia del botón
    pintarBarraEstado();
    pintarTicker();
    pintarHeroBtc(null);
    pintarAcciones(false);
    actualizarMercados(false);
  },
});
