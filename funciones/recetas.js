/*
 * Biblioteca de recetas y "¿Qué hay en mi nevera?" (🍳 Recetas):
 *
 * - Escribe o selecciona los ingredientes que tienes en tu nevera y Sharkie te
 *   muestra al instante qué comidas puedes preparar, cuántos ingredientes tienes
 *   y qué te falta (funciona incluso sin internet).
 * - Si tienes clave de Groq activa en Chat IA, también puede inventar recetas
 *   nuevas a medida con tus ingredientes exactos y guardarlas en tu biblioteca.
 * - Incluye biblioteca integrada, favoritas (❤️) y formulario para tus propias recetas.
 */
Mascota.agregarFuncion({
  nombre: "recetas",

  reglas: {
    GROQ_URL: "https://api.groq.com/openai/v1/chat/completions",
    GROQ_MODELO: "openai/gpt-oss-20b",

    SINONIMOS: {
      palta: "aguacate",
      jitomate: "tomate",
      pechuga: "pollo",
      quesito: "queso",
      banano: "platano",
      maduro: "platano",
      patacon: "platano",
      frijol: "frijoles",
      caraotas: "frijoles",
      huevos: "huevo",
      papas: "papa",
      tomates: "tomate",
      cebollas: "cebolla",
      zanahorias: "zanahoria",
      limones: "limon",
      espinacas: "espinaca",
      champinones: "champinon",
      panes: "pan",
      tortillas: "tortilla",
      arepas: "arepa",
    },

    INGREDIENTES_RAPIDOS: [
      "Huevo", "Pollo", "Arroz", "Aguacate", "Tomate", "Queso",
      "Atún", "Pasta", "Plátano", "Papa", "Cebolla", "Espinaca",
      "Fríjoles", "Pan", "Avena", "Limón",
    ],

    RECETAS_BASE: [
      {
        id: "huevos-pericos",
        nombre: "Huevos pericos con arepa o pan",
        categoria: "desayuno",
        minutos: 10,
        ingredientes: ["huevo", "tomate", "cebolla", "arepa"],
        pasos: "Sofríe tomate y cebolla picados 3 min con una pizca de sal. Agrega los huevos batidos, revuelve suave hasta cuajar y sirve con arepa o pan caliente.",
      },
      {
        id: "tostadas-aguacate-huevo",
        nombre: "Tostadas de aguacate y huevo",
        categoria: "desayuno",
        minutos: 10,
        ingredientes: ["pan", "aguacate", "huevo", "limon"],
        pasos: "Tuesta el pan, machaca el aguacate con gotas de limón y sal, úntalo encima y corona con un huevo frito o revuelto.",
      },
      {
        id: "tortilla-espinaca-queso",
        nombre: "Omelette de espinaca y queso",
        categoria: "desayuno",
        minutos: 12,
        ingredientes: ["huevo", "espinaca", "queso"],
        pasos: "Bate 2 huevos con sal y pimienta. Saltéa la espinaca 1 min, vierte el huevo, agrega queso encima y dobla la tortilla cuando cuaje.",
      },
      {
        id: "avena-banano",
        nombre: "Avena cremosa con banano",
        categoria: "desayuno",
        minutos: 8,
        ingredientes: ["avena", "platano", "leche"],
        pasos: "Cocina la avena en leche o agua 5 min a fuego bajo, añade rodajas de banano (y canela o miel si tienes) y sirve tibia.",
      },
      {
        id: "bowl-pollo-arroz-aguacate",
        nombre: "Bowl playero de pollo, arroz y aguacate",
        categoria: "almuerzo",
        minutos: 20,
        ingredientes: ["pollo", "arroz", "aguacate", "tomate", "limon"],
        pasos: "Saltea tiras de pollo con ajo, sal y limón hasta dorar. Sirve sobre arroz cocido con cubos de aguacate y tomate fresco.",
      },
      {
        id: "arroz-frito-huevo",
        nombre: "Arroz salteado con huevo y verduras",
        categoria: "almuerzo",
        minutos: 15,
        ingredientes: ["arroz", "huevo", "cebolla", "zanahoria"],
        pasos: "Saltea cebolla y zanahoria rallada a fuego alto, empuja a un lado y revuelve el huevo. Mezcla con arroz frío (y salsa soya si tienes) 3 min.",
      },
      {
        id: "calentado-expres",
        nombre: "Calentado paisa exprés",
        categoria: "almuerzo",
        minutos: 15,
        ingredientes: ["arroz", "frijoles", "huevo", "platano", "cebolla"],
        pasos: "Sofríe cebolla (y tomate si tienes), mezcla arroz y fríjoles cocidos a fuego medio 6 min y acompaña con huevo frito y tajadas de plátano.",
      },
      {
        id: "pasta-atun-tomate",
        nombre: "Pasta rápida con atún y tomate",
        categoria: "almuerzo",
        minutos: 18,
        ingredientes: ["pasta", "atun", "tomate", "cebolla"],
        pasos: "Cocina la pasta al dente. Aparte sofríe cebolla y tomate picado 5 min, suma el atún escurrido y mezcla todo con un chorrito del agua de cocción.",
      },
      {
        id: "pasta-ajo-queso",
        nombre: "Pasta cremosa de queso y espinaca",
        categoria: "almuerzo",
        minutos: 15,
        ingredientes: ["pasta", "queso", "espinaca"],
        pasos: "Cocina la pasta, reserva media taza de agua de cocción. Mezcla en la olla caliente con espinaca fresca y queso rallado hasta que quede cremosa.",
      },
      {
        id: "salteado-pollo-papa",
        nombre: "Pollo salteado con papas doradas",
        categoria: "almuerzo",
        minutos: 25,
        ingredientes: ["pollo", "papa", "cebolla", "tomate"],
        pasos: "Corta las papas en cubos chicos y dóralas en sartén tapada 12 min. Agrega pollo en trozos, cebolla y tomate y cocina 8 min más.",
      },
      {
        id: "ensalada-atun-aguacate",
        nombre: "Ensalada fresca de atún y aguacate",
        categoria: "cena",
        minutos: 10,
        ingredientes: ["atun", "aguacate", "tomate", "cebolla", "limon"],
        pasos: "Mezcla atún escurrido, cubos de aguacate, tomate y cebolla fina. Aliña con jugo de limón, aceite de oliva y sal.",
      },
      {
        id: "sandwich-atun-queso",
        nombre: "Sándwich tostado de atún y queso",
        categoria: "cena",
        minutos: 10,
        ingredientes: ["pan", "atun", "queso", "tomate"],
        pasos: "Arma el sándwich con atún, rodajas de tomate y queso. Tuéstalo en sartén 3 min por lado hasta que el queso se derrita.",
      },
      {
        id: "quesadillas-pollo-queso",
        nombre: "Quesadillas rápidas de pollo y queso",
        categoria: "cena",
        minutos: 12,
        ingredientes: ["tortilla", "pollo", "queso", "tomate"],
        pasos: "Rellena tortillas con pollo desmechado o en tiras, queso y tomate picado. Dóralas en sartén 2 min por lado y corta en triángulos.",
      },
      {
        id: "arepa-rellena-queso-aguacate",
        nombre: "Arepa rellena de queso, huevo y aguacate",
        categoria: "cena",
        minutos: 12,
        ingredientes: ["arepa", "queso", "aguacate", "huevo"],
        pasos: "Asa la arepa hasta que quede crocante, ábrela por el borde y rellena con queso derretido, huevo picado y tajadas de aguacate.",
      },
      {
        id: "papas-salteadas-huevo",
        nombre: "Sartén de papas doradas con huevo y queso",
        categoria: "cena",
        minutos: 18,
        ingredientes: ["papa", "huevo", "queso", "cebolla"],
        pasos: "Dora cubitos de papa con cebolla 12 min, haz huequitos para cascar los huevos, cubre con queso y tapa 4 min hasta cuajar.",
      },
      {
        id: "patacones-hogao",
        nombre: "Patacones con hogao y aguacate",
        categoria: "snack",
        minutos: 18,
        ingredientes: ["platano", "tomate", "cebolla", "aguacate"],
        pasos: "Dora trozos de plátano, aplástalos y tuéstalos de nuevo (en sartén o freidora de aire). Sirve con hogao de tomate y cebolla + aguacate.",
      },
      {
        id: "crema-tomate-rapida",
        nombre: "Sopa crema rápida de tomate y queso",
        categoria: "cena",
        minutos: 18,
        ingredientes: ["tomate", "cebolla", "queso", "pan"],
        pasos: "Saltea tomate y cebolla 6 min, agrega 1 taza de agua/caldo, hierve 8 min, licúa y sirve caliente con queso y cuadritos de pan tostado.",
      },
      {
        id: "bowl-frijoles-aguacate",
        nombre: "Bowl proteico de fríjoles, arroz y aguacate",
        categoria: "almuerzo",
        minutos: 12,
        ingredientes: ["frijoles", "arroz", "aguacate", "tomate", "limon"],
        pasos: "Calienta los fríjoles y el arroz, sirve juntos con pico de gallo de tomate y limón más medio aguacate en láminas.",
      },
    ],

    normalizarIngrediente(texto) {
      const limpio = String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (!limpio) return "";
      if (this.SINONIMOS[limpio]) return this.SINONIMOS[limpio];
      // Si es frase corta como "pechuga de pollo", revisar palabra clave
      for (const palabra of limpio.split(" ")) {
        if (this.SINONIMOS[palabra]) return this.SINONIMOS[palabra];
      }
      return limpio;
    },

    parsearIngredientes(texto) {
      const partes = String(texto || "")
        .split(/[,;\n]+|\s+y\s+/i)
        .map((p) => this.normalizarIngrediente(p))
        .filter(Boolean);
      return [...new Set(partes)];
    },

    coincideIngrediente(ingReceta, listaUsuario) {
      const r = this.normalizarIngrediente(ingReceta);
      return listaUsuario.some((u) => u === r || u.includes(r) || r.includes(u));
    },

    buscarPorIngredientes(textoIngredientes, todasLasRecetas) {
      const disponibles = this.parsearIngredientes(textoIngredientes);
      if (!disponibles.length) return [];
      const lista = Array.isArray(todasLasRecetas) ? todasLasRecetas : this.RECETAS_BASE;
      const resultados = [];
      for (const rec of lista) {
        if (!rec || !Array.isArray(rec.ingredientes) || !rec.ingredientes.length) continue;
        const tienes = [];
        const faltan = [];
        for (const ing of rec.ingredientes) {
          if (this.coincideIngrediente(ing, disponibles)) tienes.push(ing);
          else faltan.push(ing);
        }
        if (!tienes.length) continue;
        const porcentaje = Math.round((tienes.length / rec.ingredientes.length) * 100);
        resultados.push({ receta: rec, tienes, faltan, porcentaje });
      }
      return resultados.sort((a, b) => {
        if (b.porcentaje !== a.porcentaje) return b.porcentaje - a.porcentaje;
        if (b.tienes.length !== a.tienes.length) return b.tienes.length - a.tienes.length;
        return a.faltan.length - b.faltan.length;
      });
    },

    crearRecetaPropia({ nombre, categoria = "almuerzo", minutos = 15, ingredientes = "", pasos = "" } = {}, ahora = Date.now()) {
      const nom = String(nombre || "").trim().slice(0, 90);
      const ings = Array.isArray(ingredientes)
        ? ingredientes.map((i) => this.normalizarIngrediente(i)).filter(Boolean)
        : this.parsearIngredientes(ingredientes);
      const instr = String(pasos || "").trim().slice(0, 800);
      if (!nom || !ings.length || !instr) return null;
      const cat = ["desayuno", "almuerzo", "cena", "snack"].includes(categoria) ? categoria : "almuerzo";
      return {
        id: `propia-${ahora}-${Math.random().toString(36).slice(2, 6)}`,
        nombre: nom,
        categoria: cat,
        minutos: Math.max(1, Math.min(240, Math.round(Number(minutos) || 15))),
        ingredientes: ings,
        pasos: instr,
        propia: true,
      };
    },

    async sugerirConGroq({ ingredientesTexto, clave, fetch: pedir }) {
      const k = String(clave || "").trim();
      if (!/^gsk_[A-Za-z0-9]{20,}$/.test(k)) {
        return { ok: false, mensaje: "Pega tu clave de Groq en Chat IA para que Sharkie invente recetas nuevas." };
      }
      try {
        const res = await pedir(this.GROQ_URL, {
          method: "POST",
          headers: { Authorization: `Bearer ${k}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: this.GROQ_MODELO,
            messages: [
              {
                role: "system",
                content:
                  "Eres Sharkie, un chef tiburón alegre y práctico. El usuario te dirá qué ingredientes tiene en su nevera. Propón exactamente 3 ideas de comidas ricas, sencillas y realistas con esos ingredientes (puedes asumir sal, aceite y agua). Responde en español en formato claro: nombre del plato, tiempo aproximado y 2 frases de preparación por cada idea.",
              },
              { role: "user", content: `En mi nevera tengo: ${String(ingredientesTexto || "").trim().slice(0, 400)}` },
            ],
            reasoning_effort: "low",
            include_reasoning: false,
            max_completion_tokens: 700,
            temperature: 0.7,
          }),
        });
        if (!res.ok) return { ok: false, mensaje: `Groq respondió con error (${res.status}).` };
        const datos = await res.json();
        const texto = datos && datos.choices && datos.choices[0] && datos.choices[0].message && datos.choices[0].message.content;
        if (typeof texto === "string" && texto.trim()) return { ok: true, texto: texto.trim() };
        return { ok: false, mensaje: "Groq no devolvió ideas. Intenta de nuevo." };
      } catch (e) {
        return { ok: false, mensaje: "No pude conectarme con Groq. Usa las recetas integradas de tu biblioteca." };
      }
    },
  },

  iniciar(M, reglas) {
    let propias = Array.isArray(M.leer("recetas-propias", [])) ? M.leer("recetas-propias", []) : [];
    let favoritas = Array.isArray(M.leer("recetas-favoritas", [])) ? M.leer("recetas-favoritas", []) : [];
    let pestana = "nevera";
    let filtroBib = "todas";

    const estilo = document.createElement("style");
    estilo.textContent = `
      .recetas-panel .nota { font-size: .84rem; color: var(--tinta-suave); margin: .35rem 0; }
      .recetas-panel .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .4rem; align-items: center; }
      .recetas-panel .tabs { display: flex; gap: .35rem; margin-bottom: .45rem; }
      .recetas-panel .tabs button { flex: 1; font-size: .83rem; padding: .35em .5em; }
      .recetas-panel .tabs button.activo,
      .recetas-panel .filtros button.activo { background: var(--acento) !important; color: #08131d !important; font-weight: 700; }
      .recetas-panel input[type="text"], .recetas-panel input[type="number"], .recetas-panel select, .recetas-panel textarea {
        width: 100%; font: inherit; padding: .42em .7em; border-radius: 12px;
        border: 1px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .recetas-panel textarea { min-height: 62px; resize: vertical; margin-top: .35rem; }
      .recetas-panel .chips { display: flex; flex-wrap: wrap; gap: 4px; margin-top: .4rem; }
      .recetas-panel .chips button { font-size: .74rem; padding: .22em .55em; border-radius: 999px !important; }
      .recetas-panel .lista {
        list-style: none; padding: 0; margin: .5rem 0 0; max-height: 250px; overflow: auto;
        display: flex; flex-direction: column; gap: .45rem;
      }
      .recetas-panel .card {
        border: 1px solid var(--borde); border-radius: 14px; padding: .55rem .7rem;
        background: var(--fondo); display: flex; flex-direction: column; gap: .25rem;
      }
      .recetas-panel .card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; }
      .recetas-panel .card-top strong { font-size: .9rem; }
      .recetas-panel .badge-match {
        font-size: .74rem; font-weight: 700; color: var(--acento);
      }
      .recetas-panel .pasos { margin: .15rem 0 0; font-size: .84rem; line-height: 1.38; }
      .recetas-panel .ia-box {
        margin-top: .5rem; padding: .6rem .75rem; border-radius: 14px;
        border: 1.5px solid var(--acento); background: var(--fondo);
        white-space: pre-wrap; font-size: .85rem; line-height: 1.4; max-height: 220px; overflow: auto;
      }
      .recetas-panel .filtros button { font-size: .76rem; padding: .24em .55em; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Recetas de Sharkie");
    panel.cuerpo.classList.add("recetas-panel");

    // ── Pestañas ────────────────────────────────────────────────────────────
    const barraTabs = crear("div", { className: "tabs" });
    const vistas = {};
    const btnsTab = {};
    for (const [id, et] of [
      ["nevera", "🧊 Mi nevera"],
      ["biblioteca", "📖 Biblioteca"],
      ["nueva", "➕ Guardar"],
    ]) {
      const b = crear("button", { type: "button", textContent: et });
      b.addEventListener("click", () => {
        pestana = id;
        actualizarTabs();
      });
      btnsTab[id] = b;
      barraTabs.append(b);
      vistas[id] = crear("div");
    }

    // ── Pestaña 1: ¿Qué hay en mi nevera? ───────────────────────────────────
    const formNevera = crear("form");
    const inputNevera = crear("input", {
      type: "text",
      placeholder: "Ej.: pollo, arroz, aguacate, tomate…",
      maxLength: 300,
    });
    inputNevera.setAttribute("aria-label", "Ingredientes en tu nevera");
    const chips = crear("div", { className: "chips" });
    for (const ing of reglas.INGREDIENTES_RAPIDOS) {
      const c = crear("button", { type: "button", textContent: `+ ${ing}` });
      c.addEventListener("click", () => {
        const actual = inputNevera.value.trim();
        const ya = reglas.parsearIngredientes(actual);
        if (ya.includes(reglas.normalizarIngrediente(ing))) return;
        inputNevera.value = actual ? `${actual}, ${ing.toLowerCase()}` : ing.toLowerCase();
        buscarNevera();
      });
      chips.append(c);
    }
    const filaAccNev = crear("div", { className: "fila" });
    const btnBuscar = crear("button", { type: "submit", textContent: "🔍 Buscar ideas" });
    const btnGroq = crear("button", { type: "button", textContent: "🤖 Más ideas con IA" });
    const btnLimpiarNev = crear("button", { type: "button", textContent: "Limpiar" });
    filaAccNev.append(btnBuscar, btnGroq, btnLimpiarNev);
    formNevera.append(inputNevera, chips, filaAccNev);

    const cajaIA = crear("div", { className: "ia-box", hidden: true });
    const listaNevera = crear("ul", { className: "lista" });
    vistas.nevera.append(formNevera, cajaIA, listaNevera);

    // ── Pestaña 2: Biblioteca completa ──────────────────────────────────────
    const filaFiltros = crear("div", { className: "fila filtros" });
    const btnsFiltro = {};
    for (const [id, et] of [
      ["todas", "Todas"],
      ["favoritas", "❤️ Favoritas"],
      ["desayuno", "Desayuno"],
      ["almuerzo", "Almuerzo"],
      ["cena", "Cena"],
      ["snack", "Snack"],
    ]) {
      const b = crear("button", { type: "button", textContent: et });
      b.addEventListener("click", () => {
        filtroBib = id;
        pintarBiblioteca();
      });
      btnsFiltro[id] = b;
      filaFiltros.append(b);
    }
    const listaBib = crear("ul", { className: "lista" });
    vistas.biblioteca.append(filaFiltros, listaBib);

    // ── Pestaña 3: Guardar receta propia ────────────────────────────────────
    const formNueva = crear("form");
    const inNom = crear("input", { type: "text", placeholder: "Nombre del plato…", maxLength: 90, required: true });
    const filaMeta = crear("div", { className: "fila" });
    const inCat = crear("select");
    inCat.style.flex = "1";
    for (const [v, t] of [["desayuno", "Desayuno"], ["almuerzo", "Almuerzo"], ["cena", "Cena"], ["snack", "Snack"]]) {
      inCat.append(new Option(t, v));
    }
    inCat.value = "almuerzo";
    const inMin = crear("input", { type: "number", min: 1, max: 240, value: 15, placeholder: "Minutos" });
    inMin.style.width = "88px";
    filaMeta.append(inCat, inMin);
    const inIng = crear("input", { type: "text", placeholder: "Ingredientes separados por coma (ej.: pollo, arroz, limón)", maxLength: 300, required: true });
    inIng.style.marginTop = ".4rem";
    const inPasos = crear("textarea", { placeholder: "Cómo se prepara paso a paso…", maxLength: 800, required: true });
    const btnGuardarRec = crear("button", { type: "submit", textContent: "💾 Guardar en mi biblioteca" });
    btnGuardarRec.style.marginTop = ".4rem";
    formNueva.append(inNom, filaMeta, inIng, inPasos, btnGuardarRec);
    vistas.nueva.append(crear("p", { className: "nota", textContent: "Guarda tus recetas favoritas para que también aparezcan al buscar en tu nevera:" }), formNueva);

    panel.cuerpo.append(barraTabs, vistas.nevera, vistas.biblioteca, vistas.nueva);

    M.boton({
      etiqueta: "🍳 Recetas",
      titulo: "Biblioteca de recetas e ideas con tu nevera",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) {
          actualizarTabs();
          inputNevera.focus();
        }
      },
    });

    function todasLasRecetas() {
      return [...propias, ...reglas.RECETAS_BASE];
    }

    function leerClaveGroq() {
      try {
        return sessionStorage.getItem("mascota:clave-groq") || localStorage.getItem("mascota:clave-groq") || "";
      } catch (e) {
        return "";
      }
    }

    function esFav(id) {
      return favoritas.includes(id);
    }

    function toggleFav(id) {
      if (esFav(id)) favoritas = favoritas.filter((x) => x !== id);
      else favoritas = [...favoritas, id];
      M.guardar("recetas-favoritas", favoritas);
      pintarBiblioteca();
      if (inputNevera.value.trim()) buscarNevera();
    }

    function crearTarjetaReceta(rec, match = null) {
      const li = crear("li", { className: "card" });
      const top = crear("div", { className: "card-top" });
      top.append(crear("strong", { textContent: rec.nombre }));
      const acc = crear("div", { className: "fila" });
      acc.style.marginTop = "0";
      const btnFav = crear("button", {
        type: "button",
        textContent: esFav(rec.id) ? "❤️" : "🤍",
        title: "Marcar favorita",
      });
      btnFav.style.padding = "2px 7px";
      btnFav.addEventListener("click", () => toggleFav(rec.id));
      acc.append(btnFav);
      if (rec.propia) {
        const btnDel = crear("button", { type: "button", textContent: "🗑️", title: "Eliminar receta" });
        btnDel.style.padding = "2px 7px";
        btnDel.addEventListener("click", () => {
          propias = propias.filter((p) => p.id !== rec.id);
          M.guardar("recetas-propias", propias);
          pintarBiblioteca();
          if (inputNevera.value.trim()) buscarNevera();
        });
        acc.append(btnDel);
      }
      top.append(acc);

      const meta = crear("span", {
        className: "nota",
        textContent: `⏱ ${rec.minutos} min · ${rec.categoria} · Ingredientes: ${rec.ingredientes.join(", ")}`,
      });
      li.append(top, meta);

      if (match) {
        const info = crear("div", {
          className: "badge-match",
          textContent: match.faltan.length
            ? `✅ Tienes ${match.tienes.length}/${rec.ingredientes.length} (${match.porcentaje}%) · Falta: ${match.faltan.join(", ")}`
            : `🌟 ¡Tienes todos los ingredientes (${match.tienes.length}/${rec.ingredientes.length})!`,
        });
        li.append(info);
      }
      li.append(crear("p", { className: "pasos", textContent: rec.pasos }));
      return li;
    }

    function buscarNevera(anunciar = false) {
      const q = inputNevera.value.trim();
      listaNevera.replaceChildren();
      if (!q) {
        listaNevera.append(
          crear("li", {
            className: "nota",
            textContent: "Escribe lo que tienes en tu nevera o toca los ingredientes de arriba para ver ideas.",
          })
        );
        return;
      }
      const res = reglas.buscarPorIngredientes(q, todasLasRecetas());
      if (!res.length) {
        listaNevera.append(
          crear("li", {
            className: "nota",
            textContent: "No encontré coincidencias en la biblioteca local. Pulsa «🤖 Más ideas con IA» para que Sharkie invente una receta con eso.",
          })
        );
        if (anunciar) M.decir("No tengo esa combinación en la biblioteca, ¡pero pulsa «Más ideas con IA» y la invento!");
        return;
      }
      for (const m of res.slice(0, 6)) listaNevera.append(crearTarjetaReceta(m.receta, m));
      if (anunciar) {
        M.sonar("toque");
        M.decir(`🍳 ¡Encontré ${res.length} ideas! Te recomiendo: ${res[0].receta.nombre}.`, { ms: 6000 });
      }
    }

    function pintarBiblioteca() {
      for (const [id, b] of Object.entries(btnsFiltro)) b.classList.toggle("activo", filtroBib === id);
      let lista = todasLasRecetas();
      if (filtroBib === "favoritas") lista = lista.filter((r) => esFav(r.id));
      else if (filtroBib !== "todas") lista = lista.filter((r) => r.categoria === filtroBib);

      listaBib.replaceChildren();
      if (!lista.length) {
        listaBib.append(crear("li", { className: "nota", textContent: "No hay recetas en esta categoría todavía." }));
        return;
      }
      for (const rec of lista) listaBib.append(crearTarjetaReceta(rec));
    }

    function actualizarTabs() {
      for (const id of Object.keys(vistas)) {
        vistas[id].hidden = pestana !== id;
        btnsTab[id].classList.toggle("activo", pestana === id);
      }
      if (pestana === "biblioteca") pintarBiblioteca();
    }

    formNevera.addEventListener("submit", (e) => {
      e.preventDefault();
      buscarNevera(true);
    });
    btnLimpiarNev.addEventListener("click", () => {
      inputNevera.value = "";
      cajaIA.hidden = true;
      buscarNevera(false);
      inputNevera.focus();
    });

    btnGroq.addEventListener("click", async () => {
      const txt = inputNevera.value.trim();
      if (!txt) {
        M.decir("Primero dime qué ingredientes tienes en tu nevera.");
        inputNevera.focus();
        return;
      }
      btnGroq.disabled = true;
      btnGroq.textContent = "Pensando recetas…";
      M.emitir("pose:mostrar", { id: "ia", ms: 4000 });
      const res = await reglas.sugerirConGroq({
        ingredientesTexto: txt,
        clave: leerClaveGroq(),
        fetch: window.fetch.bind(window),
      });
      btnGroq.disabled = false;
      btnGroq.textContent = "🤖 Más ideas con IA";
      if (!res.ok) {
        M.decir(res.mensaje);
        return;
      }
      cajaIA.textContent = `🦈 Ideas de Sharkie con (${txt}):\n\n${res.texto}`;
      cajaIA.hidden = false;
      M.sonar("fin");
      M.decir("🍳 ¡Listo! Te inventé 3 ideas deliciosas con lo que tienes en la nevera.", { ms: 6000 });
    });

    formNueva.addEventListener("submit", (e) => {
      e.preventDefault();
      const nueva = reglas.crearRecetaPropia({
        nombre: inNom.value,
        categoria: inCat.value,
        minutos: inMin.value,
        ingredientes: inIng.value,
        pasos: inPasos.value,
      });
      if (!nueva) {
        M.decir("Completa el nombre, ingredientes y preparación para guardar tu receta.");
        return;
      }
      propias = [nueva, ...propias];
      M.guardar("recetas-propias", propias);
      inNom.value = "";
      inIng.value = "";
      inPasos.value = "";
      M.sonar("fin");
      M.decir(`📖 ¡Receta guardada: "${nueva.nombre}"!`, { ms: 5000 });
      pestana = "biblioteca";
      filtroBib = "todas";
      actualizarTabs();
    });

    actualizarTabs();
    buscarNevera(false);
    pintarBiblioteca();
  },
});
