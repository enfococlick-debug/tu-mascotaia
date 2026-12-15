/*
 * Traductor Inglés ↔ Español (🌐 Traducir):
 *
 * - Detecta automáticamente si escribiste en español o inglés (o te deja elegir
 *   la dirección manualmente con ⇄).
 * - Si tienes tu clave de Groq configurada en 🗣️ Conversar, puede traducir con
 *   IA para un resultado más natural; si no (o si falla), usa automáticamente la
 *   API pública gratuita de MyMemory (sin clave).
 * - Incluye botones para copiar al portapapeles, escuchar la pronunciación en
 *   inglés/español (speechSynthesis) y consultar tus últimas 10 traducciones.
 */
Mascota.agregarFuncion({
  nombre: "traductor",

  reglas: {
    MYMEMORY_URL: "https://api.mymemory.translated.net/get",
    GROQ_URL: "https://api.groq.com/openai/v1/chat/completions",
    GROQ_MODELO: "openai/gpt-oss-20b",

    PALABRAS_ES: new Set([
      "el", "la", "los", "las", "un", "una", "de", "del", "que", "en", "por", "para",
      "con", "sin", "pero", "como", "hola", "gracias", "buenos", "buenas", "quiero",
      "tengo", "estoy", "eres", "somos", "puede", "puedes", "muy", "mas", "este",
      "esta", "esto", "aqui", "ahora", "hoy", "manana", "siempre", "nunca", "trabajo",
    ]),
    PALABRAS_EN: new Set([
      "the", "and", "for", "that", "this", "with", "from", "have", "has", "are",
      "was", "were", "you", "your", "hello", "hi", "thanks", "thank", "please",
      "want", "need", "can", "could", "would", "should", "what", "where", "when",
      "how", "why", "today", "tomorrow", "always", "never", "work", "meeting",
    ]),

    detectarDireccion(texto) {
      const t = String(texto || "").trim();
      if (!t) return "es|en";
      // Caracteres propios del español
      if (/[áéíóúüñ¿¡]/i.test(t)) return "es|en";
      const palabras = t
        .toLowerCase()
        .replace(/[^a-z'\s]/g, " ")
        .split(/\s+/)
        .filter(Boolean);
      let es = 0;
      let en = 0;
      for (const w of palabras) {
        if (this.PALABRAS_ES.has(w)) es++;
        if (this.PALABRAS_EN.has(w)) en++;
      }
      if (en > es) return "en|es";
      return "es|en";
    },

    parFinal(modo, texto) {
      if (modo === "es|en" || modo === "en|es") return modo;
      return this.detectarDireccion(texto);
    },

    idiomaDestino(par) {
      return par === "en|es" ? "es" : "en";
    },

    urlMyMemory(texto, par) {
      const q = encodeURIComponent(String(texto || "").trim().slice(0, 500));
      const lp = encodeURIComponent(par === "en|es" ? "en|es" : "es|en");
      return `${this.MYMEMORY_URL}?q=${q}&langpair=${lp}`;
    },

    leerRespuestaMyMemory(datos) {
      const trad = datos && datos.responseData && datos.responseData.translatedText;
      if (typeof trad === "string" && trad.trim()) {
        return { ok: true, texto: trad.trim(), fuente: "MyMemory" };
      }
      return { ok: false, mensaje: "No obtuve traducción del servicio gratuito. Intenta de nuevo." };
    },

    agregarAlHistorial(historial, entrada, maximo = 10) {
      const lista = Array.isArray(historial) ? historial.slice() : [];
      if (!entrada || !entrada.origen || !entrada.resultado) return lista;
      const sinDup = lista.filter(
        (x) =>
          !(
            x &&
            x.par === entrada.par &&
            String(x.origen).toLowerCase() === String(entrada.origen).toLowerCase()
          )
      );
      return [entrada, ...sinDup].slice(0, maximo);
    },

    async traducirConGroq({ texto, par, clave, fetch: pedir }) {
      const destino = par === "en|es" ? "español" : "inglés";
      const res = await pedir(this.GROQ_URL, {
        method: "POST",
        headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.GROQ_MODELO,
          messages: [
            {
              role: "system",
              content: `Eres un traductor profesional. Traduce el siguiente texto al ${destino} de forma natural y precisa. Devuelve ÚNICAMENTE la traducción, sin comillas ni explicaciones adicionales.`,
            },
            { role: "user", content: String(texto || "").trim().slice(0, 1000) },
          ],
          reasoning_effort: "low",
          include_reasoning: false,
          max_completion_tokens: 400,
          temperature: 0.2,
        }),
      });
      if (!res.ok) return { ok: false };
      const datos = await res.json();
      const salida = datos && datos.choices && datos.choices[0] && datos.choices[0].message && datos.choices[0].message.content;
      if (typeof salida === "string" && salida.trim()) {
        return { ok: true, texto: salida.trim(), fuente: "Groq IA" };
      }
      return { ok: false };
    },

    async traducir({ texto, modo = "auto", claveGroq = "", usarGroq = true, fetch: pedir }) {
      const limpio = String(texto || "").trim();
      if (!limpio) return { ok: false, mensaje: "Escribe algo para traducir." };
      const par = this.parFinal(modo, limpio);

      // 1) Si hay clave válida de Groq y está activado, intentamos traducción natural con IA.
      const k = String(claveGroq || "").trim();
      if (usarGroq && /^gsk_[A-Za-z0-9]{20,}$/.test(k)) {
        try {
          const g = await this.traducirConGroq({ texto: limpio, par, clave: k, fetch: pedir });
          if (g.ok) return { ...g, par };
        } catch (e) {
          // Si falla Groq, cae automáticamente al servicio gratuito MyMemory.
        }
      }

      // 2) Respaldo / modo sin clave: MyMemory (HTTPS público, CORS abierto).
      try {
        const res = await pedir(this.urlMyMemory(limpio, par));
        if (!res.ok) return { ok: false, mensaje: `El traductor respondió con error (${res.status}).` };
        const datos = await res.json();
        const r = this.leerRespuestaMyMemory(datos);
        return r.ok ? { ...r, par } : r;
      } catch (e) {
        return { ok: false, mensaje: "No pude conectarme al traductor. Revisa tu conexión a internet." };
      }
    },
  },

  iniciar(M, reglas) {
    let historial = Array.isArray(M.leer("traducciones", [])) ? M.leer("traducciones", []) : [];
    let ultimaTraduccion = null;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .traductor .nota { font-size: .84rem; color: var(--tinta-suave); margin: .35rem 0; }
      .traductor .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .traductor select, .traductor textarea {
        width: 100%; font: inherit; padding: .45em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .traductor select { flex: 1; width: auto; min-width: 150px; }
      .traductor textarea { min-height: 74px; resize: vertical; margin-top: .45rem; }
      .traductor .resultado {
        margin-top: .55rem; padding: .6rem .75rem; border-radius: 12px;
        border: 2px solid var(--acento); background: var(--fondo);
        white-space: pre-wrap; overflow-wrap: anywhere; font-size: .95rem;
      }
      .traductor .meta-res { font-size: .78rem; color: var(--tinta-suave); margin-top: .25rem; }
      .traductor .lista {
        list-style: none; padding: 0; margin: .55rem 0 0; max-height: 155px; overflow: auto;
        display: flex; flex-direction: column; gap: .32rem;
      }
      .traductor .lista li {
        border: 1px solid var(--borde); border-radius: 10px; padding: .35rem .55rem;
        font-size: .83rem; cursor: pointer; background: var(--superficie);
      }
      .traductor .lista li:hover { background: var(--fondo); }
      .traductor .lista .dir { font-weight: 700; color: var(--acento); margin-right: 4px; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Traductor EN ⇄ ES");
    panel.cuerpo.classList.add("traductor");

    const filaDir = crear("div", { className: "fila" });
    const selectModo = crear("select");
    selectModo.setAttribute("aria-label", "Idioma de traducción");
    selectModo.append(
      new Option("✨ Auto (ES ⇄ EN)", "auto"),
      new Option("🇪🇸 Español → 🇺🇸 Inglés", "es|en"),
      new Option("🇺🇸 Inglés → 🇪🇸 Español", "en|es")
    );
    const btnInvertir = crear("button", { type: "button", textContent: "⇄", title: "Invertir idiomas" });
    filaDir.append(selectModo, btnInvertir);

    const esMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");
    const teclaMod = esMac ? "Cmd" : "Ctrl";

    const form = crear("form");
    const entrada = crear("textarea", {
      placeholder: `Escribe o pega texto en español o inglés… (${teclaMod}+Enter para traducir)`,
      maxLength: 800,
    });
    entrada.setAttribute("aria-label", "Texto a traducir");

    const filaAcc = crear("div", { className: "fila" });
    const btnTraducir = crear("button", { type: "submit", textContent: "🌐 Traducir" });
    const btnLimpiar = crear("button", { type: "button", textContent: "Limpiar" });
    const checkIA = crear("input", { type: "checkbox", checked: true });
    const labelIA = crear("label", { className: "nota" });
    labelIA.append(checkIA, " Usar IA Groq si está activa");
    filaAcc.append(btnTraducir, btnLimpiar);
    form.append(entrada, filaAcc, labelIA);

    const cajaRes = crear("div", { hidden: true });
    const textoRes = crear("div", { className: "resultado" });
    const metaRes = crear("div", { className: "meta-res" });
    const filaRes = crear("div", { className: "fila" });
    const btnCopiar = crear("button", { type: "button", textContent: "📋 Copiar" });
    const btnEscuchar = crear("button", { type: "button", textContent: "🔊 Escuchar" });
    const btnBurbuja = crear("button", { type: "button", textContent: "💬 Decir" });
    filaRes.append(btnCopiar, btnEscuchar, btnBurbuja);
    cajaRes.append(textoRes, metaRes, filaRes);

    const tituloHist = crear("p", { className: "nota", textContent: "Últimas traducciones:", hidden: true });
    const listaHist = crear("ul", { className: "lista" });

    panel.cuerpo.append(filaDir, form, cajaRes, tituloHist, listaHist);

    M.boton({
      etiqueta: "🌐 Traducir",
      titulo: "Traductor Inglés ↔ Español",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) entrada.focus();
      },
    });

    function leerClaveGroq() {
      try {
        return sessionStorage.getItem("mascota:clave-groq") || localStorage.getItem("mascota:clave-groq") || "";
      } catch (e) {
        return "";
      }
    }

    function pronunciar(texto, par) {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        M.decir("Tu navegador no soporta lectura en voz alta.");
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texto);
        u.lang = reglas.idiomaDestino(par) === "en" ? "en-US" : "es-ES";
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
      } catch (e) {
        M.decir("No pude reproducir la pronunciación.");
      }
    }

    function mostrarResultado(item) {
      ultimaTraduccion = item;
      textoRes.textContent = item.resultado;
      const dirTexto = item.par === "en|es" ? "Inglés → Español" : "Español → Inglés";
      metaRes.textContent = `${dirTexto} · vía ${item.fuente || "Traductor"}`;
      cajaRes.hidden = false;
    }

    function pintarHistorial() {
      listaHist.replaceChildren();
      tituloHist.hidden = historial.length === 0;
      for (const item of historial) {
        const li = crear("li");
        const dir = crear("span", { className: "dir", textContent: item.par === "en|es" ? "EN→ES" : "ES→EN" });
        const cuerpo = crear("span", { textContent: `${item.origen} = ${item.resultado}` });
        li.append(dir, cuerpo);
        li.addEventListener("click", () => {
          entrada.value = item.origen;
          mostrarResultado(item);
        });
        listaHist.append(li);
      }
    }

    async function ejecutarTraduccion() {
      const txt = entrada.value.trim();
      if (!txt || btnTraducir.disabled) return;
      btnTraducir.disabled = true;
      btnTraducir.textContent = "Traduciendo…";
      M.emitir("pose:mostrar", { id: "ia", ms: 2500 });
      const res = await reglas.traducir({
        texto: txt,
        modo: selectModo.value,
        claveGroq: leerClaveGroq(),
        usarGroq: checkIA.checked,
        fetch: window.fetch.bind(window),
      });
      btnTraducir.disabled = false;
      btnTraducir.textContent = "🌐 Traducir";

      if (!res.ok) {
        M.decir(res.mensaje || "No pude traducir ese texto.");
        return;
      }
      const item = { origen: txt, resultado: res.texto, par: res.par, fuente: res.fuente };
      mostrarResultado(item);
      historial = reglas.agregarAlHistorial(historial, item, 10);
      M.guardar("traducciones", historial);
      pintarHistorial();
      M.sonar("toque");
      M.decir(`🌐 ${res.texto}`, { ms: 6500 });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      ejecutarTraduccion();
    });
    entrada.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        ejecutarTraduccion();
      }
    });
    btnLimpiar.addEventListener("click", () => {
      entrada.value = "";
      cajaRes.hidden = true;
      ultimaTraduccion = null;
      entrada.focus();
    });
    btnInvertir.addEventListener("click", () => {
      if (selectModo.value === "es|en") selectModo.value = "en|es";
      else if (selectModo.value === "en|es") selectModo.value = "es|en";
      else selectModo.value = ultimaTraduccion && ultimaTraduccion.par === "es|en" ? "en|es" : "es|en";
      if (ultimaTraduccion) {
        entrada.value = ultimaTraduccion.resultado;
        ejecutarTraduccion();
      }
    });
    btnCopiar.addEventListener("click", async () => {
      if (!ultimaTraduccion) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(ultimaTraduccion.resultado);
          btnCopiar.textContent = "✅ Copiado";
          setTimeout(() => (btnCopiar.textContent = "📋 Copiar"), 1800);
          return;
        }
      } catch (e) {}
      M.decir(`Selecciona y copia el texto con ${teclaMod}+C.`);
    });
    btnEscuchar.addEventListener("click", () => {
      if (ultimaTraduccion) pronunciar(ultimaTraduccion.resultado, ultimaTraduccion.par);
    });
    btnBurbuja.addEventListener("click", () => {
      if (ultimaTraduccion) M.decir(`🌐 ${ultimaTraduccion.resultado}`, { ms: 7000 });
    });

    pintarHistorial();
  },
});
