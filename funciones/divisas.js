/*
 * Conversor de moneda COP ⇄ USD actualizado en tiempo real (funciones/divisas.js).
 *
 * - Usa APIs públicas HTTPS con CORS abierto y sin clave:
 *   1) Mercado en vivo: Coinbase Exchange Rates (respaldo: open.er-api.com).
 *   2) TRM oficial de Colombia: Datos Abiertos (Superfinanciera, datos.gov.co).
 * - Actualiza automáticamente cada 5 minutos, guarda la última tasa en caché
 *   para respuesta instantánea y comparte la tasa con el módulo de Mercados.
 */
Mascota.agregarFuncion({
  nombre: "divisas",

  reglas: {
    API_MERCADO: "https://api.coinbase.com/v2/exchange-rates?currency=USD",
    API_RESPALDO: "https://open.er-api.com/v6/latest/USD",
    API_TRM: "https://www.datos.gov.co/resource/32sa-8pi3.json?%24limit=1&%24order=vigenciadesde%20DESC",

    ATASOS_USD: [10, 50, 100, 500],
    ATASOS_COP: [50000, 100000, 500000, 1000000],

    extraerTasaCoinbase(datos) {
      const valor = Number(datos && datos.data && datos.data.rates && datos.data.rates.COP);
      return Number.isFinite(valor) && valor > 100 ? Math.round(valor * 100) / 100 : null;
    },

    extraerTasaErApi(datos) {
      const valor = Number(datos && datos.rates && datos.rates.COP);
      return Number.isFinite(valor) && valor > 100 ? Math.round(valor * 100) / 100 : null;
    },

    extraerTrmColombia(datos) {
      const fila = Array.isArray(datos) ? datos[0] : null;
      const valor = Number(fila && fila.valor);
      if (!Number.isFinite(valor) || valor <= 100) return null;
      const fecha = String((fila && fila.vigenciadesde) || "").slice(0, 10);
      return { valor: Math.round(valor * 100) / 100, fecha };
    },

    // Acepta entradas humanas como "1.000.000", "1,500.25", "100,50", "$50000"
    parsearMonto(entrada) {
      if (typeof entrada === "number") return Number.isFinite(entrada) && entrada >= 0 ? entrada : 0;
      let s = String(entrada || "").trim().replace(/[^\d.,]/g, "");
      if (!s) return 0;
      const puntos = (s.match(/\./g) || []).length;
      const comas = (s.match(/,/g) || []).length;
      if (puntos > 0 && comas > 0) {
        // El último separador es el decimal
        if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
          s = s.replace(/\./g, "").replace(",", ".");
        } else {
          s = s.replace(/,/g, "");
        }
      } else if (comas > 1) {
        s = s.replace(/,/g, "");
      } else if (puntos > 1) {
        s = s.replace(/\./g, "");
      } else if (comas === 1) {
        const dec = s.split(",")[1] || "";
        s = dec.length === 3 ? s.replace(",", "") : s.replace(",", ".");
      } else if (puntos === 1) {
        const dec = s.split(".")[1] || "";
        // Ej: "50.000" en formato colombiano es cincuenta mil si hay 3 dígitos exactos
        // y la parte entera no es 0; en cambio "0.500" sí es decimal.
        const ent = s.split(".")[0] || "";
        if (dec.length === 3 && ent !== "0" && ent.length <= 3) s = s.replace(".", "");
      }
      const n = Number(s);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    },

    convertir(monto, direccion, tasaCopPorUsd) {
      const m = Number(monto);
      const t = Number(tasaCopPorUsd);
      if (!Number.isFinite(m) || m < 0 || !Number.isFinite(t) || t <= 0) return 0;
      if (direccion === "COP_A_USD") return Math.round((m / t) * 100) / 100;
      return Math.round(m * t);
    },

    formatearMoneda(valor, moneda) {
      const n = Number(valor);
      if (!Number.isFinite(n)) return moneda === "COP" ? "$0 COP" : "$0.00 USD";
      const abs = Math.abs(n);
      const signo = n < 0 ? "-" : "";
      if (moneda === "COP") {
        const entero = Math.round(abs).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
        return `${signo}$${entero} COP`;
      }
      const decimales = abs > 0 && abs < 1 ? 4 : 2;
      const partes = abs.toFixed(decimales).split(".");
      const ent = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return `${signo}$${ent}.${partes[1]} USD`;
    },

    formatearTasaCorta(tasa) {
      const n = Number(tasa);
      if (!Number.isFinite(n) || n <= 0) return "";
      return `$${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
    },

    etiquetaAtajo(valor, moneda) {
      if (moneda === "USD") return `$${valor} USD`;
      if (valor >= 1000000) return `$${valor / 1000000}M`;
      return `$${Math.round(valor / 1000)} mil`;
    },
  },

  iniciar(M, reglas) {
    const cache = M.leer("divisas-cache", null) || {};
    const estado = {
      direccion: M.leer("divisas-dir", "USD_A_COP") === "COP_A_USD" ? "COP_A_USD" : "USD_A_COP",
      modo: M.leer("divisas-modo", "mercado") === "trm" ? "trm" : "mercado",
      tasaMercado: Number(cache.tasaMercado) > 100 ? Number(cache.tasaMercado) : null,
      fuenteMercado: cache.fuenteMercado || "",
      trm: cache.trm && Number(cache.trm.valor) > 100 ? cache.trm : null,
      actualizado: cache.actualizado || 0,
      cargando: false,
      error: "",
    };

    const estilo = document.createElement("style");
    estilo.textContent = `
      .divisas { display: flex; flex-direction: column; gap: 10px; }
      .divisas-tabs {
        display: grid; grid-template-columns: 1fr 1fr; gap: 6px;
        background: rgba(127, 145, 165, 0.12); padding: 4px; border-radius: 14px;
      }
      .divisas-tabs button {
        border: none !important; background: transparent !important;
        padding: 7px 8px; border-radius: 10px !important; font-size: 0.78rem; font-weight: 700;
        display: flex; flex-direction: column; align-items: center; gap: 2px;
      }
      .divisas-tabs button.activo {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.24), rgba(14, 165, 233, 0.18)) !important;
        box-shadow: 0 2px 10px rgba(16, 185, 129, 0.18);
      }
      .divisas-tabs .sub-tasa {
        font-size: 0.72rem; opacity: 0.85; font-variant-numeric: tabular-nums; font-weight: 600;
      }

      .divisas-caja {
        position: relative; display: flex; flex-direction: column; gap: 8px;
      }
      .divisas-bloque {
        background: rgba(127, 145, 165, 0.1);
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 16px; padding: 10px 12px;
        transition: border-color .2s ease, box-shadow .2s ease;
      }
      .divisas-bloque:focus-within {
        border-color: rgba(16, 185, 129, 0.6);
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
      }
      .divisas-bloque.salida {
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(56, 189, 248, 0.08));
        border-color: rgba(16, 185, 129, 0.3);
      }
      .divisas-etiqueta {
        display: flex; justify-content: space-between; align-items: center;
        font-size: 0.75rem; font-weight: 700; opacity: 0.82; margin-bottom: 4px;
      }
      .divisas-input {
        width: 100%; box-sizing: border-box;
        font-size: 1.35rem !important; font-weight: 800;
        font-variant-numeric: tabular-nums;
        padding: 4px 2px !important; border: none !important;
        background: transparent !important; color: var(--tinta); outline: none;
      }
      .divisas-resultado {
        font-size: 1.4rem; font-weight: 800; letter-spacing: -0.02em;
        font-variant-numeric: tabular-nums; color: #10b981;
        word-break: break-word; line-height: 1.2;
        transition: transform .2s cubic-bezier(.22,1,.36,1), color .2s ease;
      }
      @media (prefers-color-scheme: dark) {
        .divisas-resultado { color: #34d399; }
      }
      .divisas-resultado.pulso {
        animation: divisa-pulso .32s cubic-bezier(.22,1,.36,1);
      }
      @keyframes divisa-pulso {
        0% { transform: scale(0.97); opacity: 0.75; }
        50% { transform: scale(1.03); opacity: 1; }
        100% { transform: scale(1); }
      }

      .divisas-swap-wrap {
        display: flex; justify-content: center; margin: -18px 0; z-index: 2;
      }
      .divisas-swap {
        width: 38px; height: 38px; border-radius: 999px !important;
        display: grid; place-items: center; padding: 0 !important;
        background: linear-gradient(135deg, #10b981, #0ea5e9) !important;
        color: #06141c !important; border: 2px solid var(--vidrio-fuerte, #141d26) !important;
        box-shadow: 0 6px 16px rgba(16, 185, 129, 0.35);
        font-size: 1.05rem; font-weight: 800; cursor: pointer;
        transition: transform .36s cubic-bezier(.22,1,.36,1), box-shadow .2s ease !important;
      }
      .divisas-swap:hover { box-shadow: 0 8px 20px rgba(14, 165, 233, 0.45); }
      .divisas-swap.girado { transform: rotate(180deg); }

      .divisas-atajos {
        display: flex; flex-wrap: wrap; gap: 6px;
      }
      .divisas-atajos button {
        flex: 1 1 auto; font-size: 0.76rem; font-weight: 700;
        padding: 5px 8px; font-variant-numeric: tabular-nums;
      }
      .divisas-pie {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 0.75rem; opacity: 0.8; flex-wrap: wrap;
      }
      .divisas-vivo {
        display: inline-flex; align-items: center; gap: 6px; font-weight: 600;
      }
      .divisas-punto {
        width: 8px; height: 8px; border-radius: 50%; background: #10b981;
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6);
        animation: divisa-ping 2.1s infinite;
      }
      @keyframes divisa-ping {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.65); }
        70% { box-shadow: 0 0 0 7px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
      .divisas-acciones { display: flex; gap: 6px; }
      .divisas-acciones button { font-size: 0.76rem; padding: 5px 9px; font-weight: 600; }
      .divisas-girando { display: inline-block; animation: divisa-rotar .8s linear infinite; }
      @keyframes divisa-rotar { to { transform: rotate(360deg); } }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Conversor COP ⇄ USD");
    panel.cuerpo.classList.add("divisas");

    // Pestañas Mercado en vivo / TRM oficial
    const tabs = crear("div", { className: "divisas-tabs" });
    const btnMercado = crear("button", { type: "button" });
    const lblMercado = crear("span", { textContent: "⚡ Mercado en vivo" });
    const subMercado = crear("span", { className: "sub-tasa", textContent: "…" });
    btnMercado.append(lblMercado, subMercado);

    const btnTrm = crear("button", { type: "button" });
    const lblTrm = crear("span", { textContent: "🇨🇴 TRM Colombia" });
    const subTrm = crear("span", { className: "sub-tasa", textContent: "…" });
    btnTrm.append(lblTrm, subTrm);
    tabs.append(btnMercado, btnTrm);

    // Bloques entrada / intercambio / salida
    const caja = crear("div", { className: "divisas-caja" });
    const bloqueEntrada = crear("div", { className: "divisas-bloque" });
    const etiqEntrada = crear("div", { className: "divisas-etiqueta" });
    const spanOrigen = crear("span");
    const spanTasaMini = crear("span");
    etiqEntrada.append(spanOrigen, spanTasaMini);
    const inputMonto = crear("input", {
      type: "text",
      inputMode: "decimal",
      className: "divisas-input",
      value: estado.direccion === "USD_A_COP" ? "100" : "100000",
      placeholder: "Escribe un valor…",
      autocomplete: "off",
    });
    bloqueEntrada.append(etiqEntrada, inputMonto);

    const swapWrap = crear("div", { className: "divisas-swap-wrap" });
    const btnSwap = crear("button", {
      type: "button",
      className: "divisas-swap",
      title: "Invertir moneda (COP ⇄ USD)",
      textContent: "⇅",
    });
    swapWrap.append(btnSwap);

    const bloqueSalida = crear("div", { className: "divisas-bloque salida" });
    const etiqSalida = crear("div", { className: "divisas-etiqueta" });
    const spanDestino = crear("span");
    const btnCopiar = crear("button", { type: "button", textContent: "📋 Copiar" });
    btnCopiar.style.padding = "2px 8px";
    btnCopiar.style.fontSize = "0.72rem";
    etiqSalida.append(spanDestino, btnCopiar);
    const resultadoEl = crear("div", { className: "divisas-resultado", textContent: "Cargando tasa…" });
    bloqueSalida.append(etiqSalida, resultadoEl);

    caja.append(bloqueEntrada, swapWrap, bloqueSalida);

    const atajosWrap = crear("div", { className: "divisas-atajos" });

    // Pie de estado + botón refrescar
    const pie = crear("div", { className: "divisas-pie" });
    const vivo = crear("span", { className: "divisas-vivo" });
    const punto = crear("span", { className: "divisas-punto" });
    const textoEstado = crear("span", { textContent: "Consultando tasa…" });
    vivo.append(punto, textoEstado);

    const acciones = crear("div", { className: "divisas-acciones" });
    const btnRefrescar = crear("button", { type: "button", textContent: "↻ Actualizar" });
    acciones.append(btnRefrescar);
    pie.append(vivo, acciones);

    panel.cuerpo.append(tabs, caja, atajosWrap, pie);

    const raizPanel = panel.elemento || panel.cuerpo.parentElement;

    const botonBarra = M.boton({
      etiqueta: "💱 Divisas",
      titulo: "Conversor COP ⇄ USD actualizado en tiempo real",
      alPulsar() {
        const abriendo = raizPanel ? raizPanel.hidden : true;
        panel.alternar();
        if (abriendo) {
          M.emitir("pose:mostrar", { id: "cuentas", ms: 3400 });
          if (Date.now() - estado.actualizado > 60000 || !tasaActiva()) {
            actualizarTasas(false);
          }
          setTimeout(() => inputMonto.focus(), 60);
        }
      },
    });

    function tasaActiva() {
      if (estado.modo === "trm" && estado.trm && estado.trm.valor) return estado.trm.valor;
      return estado.tasaMercado || (estado.trm && estado.trm.valor) || null;
    }

    function pintarAtajos() {
      atajosWrap.replaceChildren();
      const monedaOrigen = estado.direccion === "USD_A_COP" ? "USD" : "COP";
      const lista = monedaOrigen === "USD" ? reglas.ATASOS_USD : reglas.ATASOS_COP;
      for (const v of lista) {
        const b = crear("button", {
          type: "button",
          textContent: reglas.etiquetaAtajo(v, monedaOrigen),
        });
        b.addEventListener("click", () => {
          inputMonto.value = String(v);
          pintarResultado(true);
        });
        atajosWrap.append(b);
      }
    }

    function pintarResultado(animar = false) {
      const tasa = tasaActiva();
      const esUsdACop = estado.direccion === "USD_A_COP";
      spanOrigen.textContent = esUsdACop ? "🇺🇸 Dólares (USD)" : "🇨🇴 Pesos colombianos (COP)";
      spanDestino.textContent = esUsdACop ? "🇨🇴 Pesos colombianos (COP)" : "🇺🇸 Dólares (USD)";

      if (tasa) {
        spanTasaMini.textContent = `1 USD = ${reglas.formatearTasaCorta(tasa)} COP`;
        const monto = reglas.parsearMonto(inputMonto.value);
        const convertido = reglas.convertir(monto, estado.direccion, tasa);
        resultadoEl.textContent = reglas.formatearMoneda(convertido, esUsdACop ? "COP" : "USD");
        if (animar) {
          resultadoEl.classList.remove("pulso");
          void resultadoEl.offsetWidth;
          resultadoEl.classList.add("pulso");
        }
        botonBarra.textContent = `💱 Divisas (${reglas.formatearTasaCorta(tasa)})`;
      } else {
        spanTasaMini.textContent = "—";
        resultadoEl.textContent = estado.cargando ? "Actualizando…" : "Sin conexión";
      }

      btnMercado.classList.toggle("activo", estado.modo === "mercado");
      btnTrm.classList.toggle("activo", estado.modo === "trm");
      subMercado.textContent = estado.tasaMercado ? `${reglas.formatearTasaCorta(estado.tasaMercado)} COP` : "…";
      subTrm.textContent = estado.trm ? `${reglas.formatearTasaCorta(estado.trm.valor)} COP` : "…";

      if (estado.error && !tasa) {
        textoEstado.textContent = estado.error;
        punto.style.background = "#ef4444";
      } else if (estado.actualizado) {
        const d = new Date(estado.actualizado);
        const hh = String(d.getHours()).padStart(2, "0");
        const mm = String(d.getMinutes()).padStart(2, "0");
        const origen = estado.modo === "trm" && estado.trm
          ? `TRM ${estado.trm.fecha || "hoy"}`
          : `${estado.fuenteMercado || "Mercado"} · ${hh}:${mm}`;
        textoEstado.textContent = origen;
        punto.style.background = "#10b981";
      }
    }

    async function fetchJson(url, timeoutMs = 8000) {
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

    async function actualizarTasas(manual = false) {
      if (estado.cargando) return;
      estado.cargando = true;
      estado.error = "";
      btnRefrescar.disabled = true;
      btnRefrescar.textContent = "↻ Actualizando…";

      try {
        const promMercado = fetchJson(reglas.API_MERCADO)
          .then((d) => {
            const t = reglas.extraerTasaCoinbase(d);
            if (!t) throw new Error("Sin COP en Coinbase");
            return { tasa: t, fuente: "En vivo" };
          })
          .catch(() =>
            fetchJson(reglas.API_RESPALDO).then((d) => {
              const t = reglas.extraerTasaErApi(d);
              if (!t) throw new Error("Sin COP en respaldo");
              return { tasa: t, fuente: "ExchangeRate" };
            })
          );

        const promTrm = fetchJson(reglas.API_TRM)
          .then((d) => reglas.extraerTrmColombia(d))
          .catch(() => null);

        const [resMercado, resTrm] = await Promise.allSettled([promMercado, promTrm]);

        if (resMercado.status === "fulfilled" && resMercado.value) {
          estado.tasaMercado = resMercado.value.tasa;
          estado.fuenteMercado = resMercado.value.fuente;
        }
        if (resTrm.status === "fulfilled" && resTrm.value) {
          estado.trm = resTrm.value;
        }

        const activa = tasaActiva();
        if (activa) {
          estado.actualizado = Date.now();
          M.guardar("divisas-cache", {
            tasaMercado: estado.tasaMercado,
            fuenteMercado: estado.fuenteMercado,
            trm: estado.trm,
            actualizado: estado.actualizado,
          });
          M.emitir("divisas:tasa", { tasa: activa, modo: estado.modo });
          if (manual) {
            M.decir(`¡Dólar al día! 1 USD = ${reglas.formatearTasaCorta(activa)} COP.`, 4200);
            M.emitir("pose:mostrar", { id: "cuentas", ms: 3200 });
          }
        } else {
          estado.error = "No pude leer la tasa ahora.";
        }
      } catch {
        estado.error = "Sin conexión para actualizar tasa.";
      } finally {
        estado.cargando = false;
        btnRefrescar.disabled = false;
        btnRefrescar.textContent = "↻ Actualizar";
        pintarResultado(true);
      }
    }

    inputMonto.addEventListener("input", () => pintarResultado(false));

    btnSwap.addEventListener("click", () => {
      const tasa = tasaActiva();
      const montoActual = reglas.parsearMonto(inputMonto.value);
      const convertido = tasa ? reglas.convertir(montoActual, estado.direccion, tasa) : montoActual;
      estado.direccion = estado.direccion === "USD_A_COP" ? "COP_A_USD" : "USD_A_COP";
      M.guardar("divisas-dir", estado.direccion);
      btnSwap.classList.toggle("girado");
      if (convertido > 0) inputMonto.value = String(convertido);
      pintarAtajos();
      pintarResultado(true);
    });

    btnMercado.addEventListener("click", () => {
      estado.modo = "mercado";
      M.guardar("divisas-modo", "mercado");
      pintarResultado(true);
      const t = tasaActiva();
      if (t) M.emitir("divisas:tasa", { tasa: t, modo: "mercado" });
    });

    btnTrm.addEventListener("click", () => {
      estado.modo = "trm";
      M.guardar("divisas-modo", "trm");
      pintarResultado(true);
      const t = tasaActiva();
      if (t) M.emitir("divisas:tasa", { tasa: t, modo: "trm" });
    });

    btnCopiar.addEventListener("click", async () => {
      const texto = resultadoEl.textContent;
      if (!texto || /Cargando|Sin conexión/.test(texto)) return;
      try {
        await navigator.clipboard.writeText(texto);
        btnCopiar.textContent = "✓ Copiado";
        setTimeout(() => { btnCopiar.textContent = "📋 Copiar"; }, 1400);
      } catch {
        btnCopiar.textContent = "Copiado";
        setTimeout(() => { btnCopiar.textContent = "📋 Copiar"; }, 1200);
      }
    });

    btnRefrescar.addEventListener("click", () => actualizarTasas(true));

    pintarAtajos();
    pintarResultado(false);
    const inicial = tasaActiva();
    if (inicial) M.emitir("divisas:tasa", { tasa: inicial, modo: estado.modo });

    // Actualiza al iniciar y luego cada 5 minutos
    actualizarTasas(false);
    setInterval(() => actualizarTasas(false), 5 * 60 * 1000);
  },
});
