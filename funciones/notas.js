/*
 * Notas rápidas (📝 Notas):
 *
 * - Guarda apuntes, ideas, textos de diseño o pendientes largos en localStorage
 *   (clave "notas") para tenerlos siempre a mano junto a Sharkie.
 * - Permite fijar notas arriba (📌), buscar al instante, editar, copiar al
 *   portapapeles y categorizar (General, Diseño, Trabajo, Idea).
 */
Mascota.agregarFuncion({
  nombre: "notas",

  reglas: {
    CATEGORIAS: [
      { id: "general", etiqueta: "📌 General" },
      { id: "diseno", etiqueta: "🎨 Diseño" },
      { id: "trabajo", etiqueta: "💼 Trabajo" },
      { id: "idea", etiqueta: "💡 Idea" },
    ],

    fechaCorta(ms) {
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, "0");
      return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
    },

    normalizarBusqueda(texto) {
      return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    },

    crearNota({ titulo = "", texto = "", categoria = "general", fijada = false, id } = {}, ahora = Date.now()) {
      const cuerpo = String(texto || "").trim().slice(0, 2000);
      const tit = String(titulo || "").trim().slice(0, 80);
      if (!cuerpo && !tit) return null;
      const cat = this.CATEGORIAS.some((c) => c.id === categoria) ? categoria : "general";
      return {
        id: id || `n-${ahora}-${Math.random().toString(36).slice(2, 6)}`,
        titulo: tit || cuerpo.split(/\r?\n/)[0].slice(0, 48),
        texto: cuerpo || tit,
        categoria: cat,
        fijada: Boolean(fijada),
        actualizadaMs: ahora,
      };
    },

    editarNota(notas, id, { titulo, texto, categoria } = {}, ahora = Date.now()) {
      if (!Array.isArray(notas)) return [];
      const cuerpo = String(texto || "").trim().slice(0, 2000);
      const tit = String(titulo || "").trim().slice(0, 80);
      if (!cuerpo && !tit) return notas.slice();
      return notas.map((n) => {
        if (!n || n.id !== id) return n;
        const cat = this.CATEGORIAS.some((c) => c.id === categoria) ? categoria : n.categoria;
        return {
          ...n,
          titulo: tit || cuerpo.split(/\r?\n/)[0].slice(0, 48),
          texto: cuerpo || tit,
          categoria: cat,
          actualizadaMs: ahora,
        };
      });
    },

    alternarFijada(notas, id) {
      if (!Array.isArray(notas)) return [];
      return notas.map((n) => (n && n.id === id ? { ...n, fijada: !n.fijada } : n));
    },

    ordenarNotas(notas) {
      if (!Array.isArray(notas)) return [];
      return notas.filter(Boolean).slice().sort((a, b) => {
        if (Boolean(a.fijada) !== Boolean(b.fijada)) return a.fijada ? -1 : 1;
        return (b.actualizadaMs || 0) - (a.actualizadaMs || 0);
      });
    },

    filtrarNotas(notas, consulta = "") {
      const ordenada = this.ordenarNotas(notas);
      const q = this.normalizarBusqueda(consulta);
      if (!q) return ordenada;
      return ordenada.filter((n) => {
        const hay = this.normalizarBusqueda(`${n.titulo} ${n.texto} ${n.categoria}`);
        return hay.includes(q);
      });
    },
  },

  iniciar(M, reglas) {
    let notas = reglas.ordenarNotas(M.leer("notas", []));
    let editandoId = null;
    let consulta = "";

    const estilo = document.createElement("style");
    estilo.textContent = `
      .notas-panel .nota { font-size: .84rem; color: var(--tinta-suave); margin: .3rem 0; }
      .notas-panel .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .4rem; align-items: center; }
      .notas-panel input[type="text"], .notas-panel select, .notas-panel textarea {
        width: 100%; font: inherit; padding: .42em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .notas-panel input[type="text"] { flex: 1; min-width: 120px; width: auto; }
      .notas-panel select { flex: 0 0 auto; width: auto; }
      .notas-panel textarea { min-height: 76px; resize: vertical; margin-top: .4rem; }
      .notas-panel .buscador { margin-top: .55rem; width: 100% !important; }
      .notas-panel .lista {
        list-style: none; padding: 0; margin: .5rem 0 0; max-height: 230px; overflow: auto;
        display: flex; flex-direction: column; gap: .45rem;
      }
      .notas-panel .tarjeta-nota {
        border: 1px solid var(--borde); border-radius: 14px; padding: .55rem .7rem;
        background: var(--fondo); display: flex; flex-direction: column; gap: .25rem;
      }
      .notas-panel .tarjeta-nota.fijada { border-color: var(--acento); }
      .notas-panel .cabecera-nota { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .notas-panel .cabecera-nota strong { font-size: .9rem; overflow-wrap: anywhere; }
      .notas-panel .cuerpo-nota {
        margin: 0; font-size: .86rem; white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.35;
      }
      .notas-panel .meta-nota { font-size: .76rem; color: var(--tinta-suave); }
      .notas-panel .acciones-nota { display: flex; flex-wrap: wrap; gap: .3rem; margin-top: .2rem; }
      .notas-panel .acciones-nota button { font-size: .76rem; padding: .22em .55em; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Notas rápidas");
    panel.cuerpo.classList.add("notas-panel");

    // ── Formulario para crear o editar nota ─────────────────────────────────
    const form = crear("form");
    const filaTit = crear("div", { className: "fila" });
    const inputTit = crear("input", {
      type: "text",
      placeholder: "Título (opcional)…",
      maxLength: 80,
    });
    inputTit.setAttribute("aria-label", "Título de la nota");
    const selectCat = crear("select");
    selectCat.setAttribute("aria-label", "Categoría de la nota");
    for (const c of reglas.CATEGORIAS) selectCat.append(new Option(c.etiqueta, c.id));
    filaTit.append(inputTit, selectCat);

    const esMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");
    const teclaMod = esMac ? "Cmd" : "Ctrl";

    const inputTexto = crear("textarea", {
      placeholder: `Escribe una nota, idea o apunte… (${teclaMod}+Enter para guardar)`,
      maxLength: 2000,
    });
    inputTexto.setAttribute("aria-label", "Contenido de la nota");

    const filaBotones = crear("div", { className: "fila" });
    const btnGuardar = crear("button", { type: "submit", textContent: "➕ Guardar nota" });
    const btnCancelar = crear("button", { type: "button", textContent: "Cancelar", hidden: true });
    filaBotones.append(btnGuardar, btnCancelar);
    form.append(filaTit, inputTexto, filaBotones);

    // ── Buscador y lista ────────────────────────────────────────────────────
    const buscador = crear("input", {
      type: "text",
      className: "buscador",
      placeholder: "🔍 Buscar en tus notas…",
    });
    buscador.setAttribute("aria-label", "Buscar notas");

    const lista = crear("ul", { className: "lista" });
    panel.cuerpo.append(form, buscador, lista);

    const botonBarra = M.boton({
      etiqueta: "📝 Notas",
      titulo: "Notas y apuntes rápidos",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) inputTexto.focus();
      },
    });

    function limpiarForm() {
      editandoId = null;
      inputTit.value = "";
      inputTexto.value = "";
      selectCat.value = "general";
      btnGuardar.textContent = "➕ Guardar nota";
      btnCancelar.hidden = true;
    }

    function guardar() {
      notas = reglas.ordenarNotas(notas);
      M.guardar("notas", notas);
      M.emitir("notas:actualizadas", notas);
      pintar();
    }

    function etiquetaCat(id) {
      const c = reglas.CATEGORIAS.find((x) => x.id === id);
      return c ? c.etiqueta : "📌 General";
    }

    function pintar() {
      botonBarra.textContent = notas.length ? `📝 Notas (${notas.length})` : "📝 Notas";
      const visibles = reglas.filtrarNotas(notas, consulta);
      lista.replaceChildren();
      if (!visibles.length) {
        lista.append(
          crear("li", {
            className: "nota",
            textContent: consulta ? "No encontré notas con esa búsqueda." : "Aún no tienes notas. Escribe la primera arriba.",
          })
        );
        return;
      }

      for (const n of visibles) {
        const li = crear("li", { className: `tarjeta-nota ${n.fijada ? "fijada" : ""}` });
        const cab = crear("div", { className: "cabecera-nota" });
        cab.append(
          crear("strong", { textContent: `${n.fijada ? "📌 " : ""}${n.titulo}` }),
          crear("span", { className: "meta-nota", textContent: etiquetaCat(n.categoria) })
        );
        const p = crear("p", { className: "cuerpo-nota", textContent: n.texto });
        const meta = crear("span", { className: "meta-nota", textContent: reglas.fechaCorta(n.actualizadaMs) });

        const acc = crear("div", { className: "acciones-nota" });
        const btnFijar = crear("button", { type: "button", textContent: n.fijada ? "Quitar 📌" : "📌 Fijar" });
        btnFijar.addEventListener("click", () => {
          notas = reglas.alternarFijada(notas, n.id);
          guardar();
        });

        const btnEditar = crear("button", { type: "button", textContent: "✏️ Editar" });
        btnEditar.addEventListener("click", () => {
          editandoId = n.id;
          inputTit.value = n.titulo;
          inputTexto.value = n.texto;
          selectCat.value = n.categoria;
          btnGuardar.textContent = "💾 Actualizar";
          btnCancelar.hidden = false;
          inputTexto.focus();
        });

        const btnCopiar = crear("button", { type: "button", textContent: "📋 Copiar" });
        btnCopiar.addEventListener("click", async () => {
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(n.texto);
              btnCopiar.textContent = "✅ Copiada";
              setTimeout(() => (btnCopiar.textContent = "📋 Copiar"), 1500);
              return;
            }
          } catch (e) {}
          M.decir(`Selecciona la nota y cópiala con ${teclaMod}+C.`);
        });

        const btnBorrar = crear("button", { type: "button", textContent: "🗑️" });
        btnBorrar.title = "Eliminar nota";
        btnBorrar.addEventListener("click", () => {
          if (editandoId === n.id) limpiarForm();
          notas = notas.filter((x) => x.id !== n.id);
          guardar();
        });

        acc.append(btnFijar, btnEditar, btnCopiar, btnBorrar);
        li.append(cab, p, meta, acc);
        lista.append(li);
      }
    }

    function enviarForm() {
      const datos = { titulo: inputTit.value, texto: inputTexto.value, categoria: selectCat.value };
      if (editandoId) {
        notas = reglas.editarNota(notas, editandoId, datos, Date.now());
        limpiarForm();
        guardar();
        M.sonar("toque");
        M.decir("✏️ ¡Nota actualizada!", { ms: 3500 });
        return;
      }
      const nueva = reglas.crearNota(datos, Date.now());
      if (!nueva) {
        M.decir("Escribe algo antes de guardar la nota.");
        return;
      }
      notas = [nueva, ...notas];
      limpiarForm();
      guardar();
      M.sonar("toque");
      M.decir(`📝 ¡Nota guardada: "${nueva.titulo}"!`, { ms: 4000 });
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      enviarForm();
    });
    inputTexto.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        enviarForm();
      }
    });
    btnCancelar.addEventListener("click", limpiarForm);
    buscador.addEventListener("input", () => {
      consulta = buscador.value;
      pintar();
    });

    pintar();
  },
});
