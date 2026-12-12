/*
 * Checklist del día: lista de tareas interactiva para ir tachando a medida que
 * avanzas durante el día.
 *
 * - Guarda tus tareas en localStorage (clave "checklist") para no perderlas al
 *   recargar la página y para que Sharkie (Groq y Memoria) pueda resumir tus
 *   pendientes en cualquier momento.
 * - Muestra barra de progreso, filtros (Todas / Pendientes / Hechas), prioridad
 *   y celebra con Sharkie cuando tachas tareas o completas el día.
 */
Mascota.agregarFuncion({
  nombre: "checklist",

  reglas: {
    PRIORIDADES: ["normal", "urgente", "idea"],

    crearTarea({ texto, prioridad = "normal", top3 = false, id } = {}, ahora = Date.now()) {
      const limpio = String(texto || "").trim().slice(0, 140);
      if (!limpio) return null;
      const prio = this.PRIORIDADES.includes(prioridad) ? prioridad : "normal";
      const d = new Date(ahora);
      const pad = (n) => String(n).padStart(2, "0");
      const fecha = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      return {
        id: id || `t-${ahora}-${Math.random().toString(36).slice(2, 6)}`,
        texto: limpio,
        prioridad: prio,
        top3: Boolean(top3),
        hecha: false,
        fecha,
        creadaMs: ahora,
      };
    },

    alternarTarea(tareas, id) {
      if (!Array.isArray(tareas)) return [];
      return tareas.map((t) => (t && t.id === id ? { ...t, hecha: !t.hecha } : t));
    },

    alternarTop3(tareas, id, maximo = 3) {
      if (!Array.isArray(tareas)) return { tareas: [], llena: false };
      const objetivo = tareas.find((t) => t && t.id === id);
      if (!objetivo) return { tareas: tareas.slice(), llena: false };
      if (!objetivo.top3) {
        const actuales = tareas.filter((t) => t && t.top3 && !t.hecha).length;
        if (actuales >= maximo) return { tareas: tareas.slice(), llena: true };
      }
      return {
        tareas: tareas.map((t) => (t && t.id === id ? { ...t, top3: !t.top3 } : t)),
        llena: false,
      };
    },

    filtrarTareas(tareas, filtro = "todas") {
      if (!Array.isArray(tareas)) return [];
      let base = tareas.slice();
      if (filtro === "top3") base = base.filter((t) => t && t.top3);
      else if (filtro === "pendientes") base = base.filter((t) => t && !t.hecha);
      else if (filtro === "hechas") base = base.filter((t) => t && t.hecha);
      // Las tareas Top 3 siempre aparecen primero para mantener el enfoque.
      return base.sort((a, b) => Number(Boolean(b && b.top3)) - Number(Boolean(a && a.top3)));
    },

    resumenProgreso(tareas) {
      const lista = Array.isArray(tareas) ? tareas.filter(Boolean) : [];
      const total = lista.length;
      const hechas = lista.filter((t) => t.hecha).length;
      const pendientes = total - hechas;
      const porcentaje = total ? Math.round((hechas / total) * 100) : 0;
      return { total, hechas, pendientes, porcentaje };
    },

    limpiarHechas(tareas) {
      if (!Array.isArray(tareas)) return [];
      return tareas.filter((t) => t && !t.hecha);
    },
  },

  iniciar(M, reglas) {
    let tareas = Array.isArray(M.leer("checklist", [])) ? M.leer("checklist", []) : [];
    let filtro = "todas";

    const estilo = document.createElement("style");
    estilo.textContent = `
      .checklist .nota { font-size: .85rem; color: var(--tinta-suave); margin: .35rem 0; }
      .checklist .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .checklist input[type="text"], .checklist select {
        flex: 1; min-width: 0; font: inherit; padding: .4em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .checklist select { flex: 0 0 auto; }
      .checklist .progreso-caja { margin-top: .45rem; }
      .checklist .barra-prog {
        height: 10px; border-radius: 999px; background: rgba(127, 150, 170, 0.25); overflow: hidden;
        margin-top: .25rem;
      }
      .checklist .barra-prog > span {
        display: block; height: 100%; border-radius: 999px; background: var(--acento);
        transition: width .25s ease;
      }
      .checklist .filtros button { font-size: .82rem; padding: .25em .65em; }
      .checklist .filtros button.activo { background: var(--acento); color: #ffffff; border-color: var(--acento); }
      .checklist .lista {
        list-style: none; padding: 0; margin: .55rem 0 0; max-height: 250px; overflow: auto;
        display: flex; flex-direction: column; gap: .38rem;
      }
      .checklist .lista li {
        display: flex; align-items: center; gap: .5rem; padding: .42rem .55rem;
        border: 2px solid var(--borde); border-radius: 12px; background: var(--superficie);
      }
      .checklist .lista li.hecha { opacity: .6; background: var(--fondo); }
      .checklist .lista li.hecha .texto-tarea { text-decoration: line-through; }
      .checklist .lista li.urgente:not(.hecha) { border-color: var(--alerta); }
      .checklist .lista li.es-top3:not(.hecha) { border-color: var(--acento); box-shadow: inset 3px 0 0 var(--acento); }
      .checklist .lista .estrella { padding: .18em .45em; font-size: .85rem; flex: 0 0 auto; opacity: .55; }
      .checklist .lista .estrella.activa { opacity: 1; border-color: var(--acento); }
      .checklist .lista label {
        flex: 1; display: flex; align-items: center; gap: .45rem; cursor: pointer; min-width: 0;
      }
      .checklist .lista input[type="checkbox"] { width: 18px; height: 18px; accent-color: var(--acento); cursor: pointer; flex: 0 0 auto; }
      .checklist .texto-tarea { overflow-wrap: anywhere; font-size: .92rem; }
      .checklist .quitar { padding: .2em .55em; font-size: .8rem; flex: 0 0 auto; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Checklist del día");
    panel.cuerpo.classList.add("checklist");

    // ── Progreso ────────────────────────────────────────────────────────────
    const cajaProg = crear("div", { className: "progreso-caja" });
    const textoProg = crear("div", { className: "nota" });
    const barraProg = crear("div", { className: "barra-prog" });
    const rellenoProg = crear("span");
    barraProg.append(rellenoProg);
    cajaProg.append(textoProg, barraProg);

    // ── Formulario para nueva tarea ─────────────────────────────────────────
    const form = crear("form");
    const entrada = crear("input", {
      type: "text",
      placeholder: "Ej.: Enviar diseño, revisar cuentas…",
      maxLength: 140,
      required: true,
    });
    entrada.setAttribute("aria-label", "Nueva tarea del día");
    const selectPrio = crear("select");
    selectPrio.setAttribute("aria-label", "Prioridad");
    selectPrio.append(new Option("Normal", "normal"), new Option("🔥 Urgente", "urgente"), new Option("💡 Idea", "idea"));
    const fila1 = crear("div", { className: "fila" });
    fila1.append(entrada);
    const fila2 = crear("div", { className: "fila" });
    fila2.append(selectPrio, crear("button", { type: "submit", textContent: "➕ Agregar" }));
    form.append(fila1, fila2);

    // ── Filtros ─────────────────────────────────────────────────────────────
    const filaFiltros = crear("div", { className: "fila filtros" });
    const botonesFiltro = {};
    for (const [id, etiqueta] of [
      ["todas", "Todas"],
      ["top3", "⭐ Top 3"],
      ["pendientes", "Pendientes"],
      ["hechas", "Hechas"],
    ]) {
      const b = crear("button", { type: "button", textContent: etiqueta });
      b.addEventListener("click", () => {
        filtro = id;
        pintar();
      });
      botonesFiltro[id] = b;
      filaFiltros.append(b);
    }
    const btnLimpiar = crear("button", { type: "button", textContent: "🧹 Limpiar hechas" });
    filaFiltros.append(btnLimpiar);

    const lista = crear("ul", { className: "lista" });
    panel.cuerpo.append(cajaProg, form, filaFiltros, lista);

    const botonBarra = M.boton({
      etiqueta: "✅ Checklist",
      titulo: "Tareas del día para ir tachando",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) entrada.focus();
      },
    });

    function guardar() {
      M.guardar("checklist", tareas);
      M.emitir("checklist:actualizado", tareas);
      pintar();
    }

    function pintar() {
      const prog = reglas.resumenProgreso(tareas);
      botonBarra.textContent = prog.total ? `✅ Checklist (${prog.hechas}/${prog.total})` : "✅ Checklist";
      textoProg.textContent = prog.total
        ? `Progreso: ${prog.hechas} de ${prog.total} hechas (${prog.porcentaje}%) · ${prog.pendientes} pendientes`
        : "Agrega tus tareas del día y ve tachándolas a medida que avanzas.";
      rellenoProg.style.width = `${prog.porcentaje}%`;
      btnLimpiar.hidden = prog.hechas === 0;

      for (const [id, b] of Object.entries(botonesFiltro)) {
        b.classList.toggle("activo", filtro === id);
      }

      const visibles = reglas.filtrarTareas(tareas, filtro);
      lista.replaceChildren();
      if (!visibles.length) {
        lista.append(
          crear("li", {
            className: "nota",
            textContent: filtro === "pendientes" && prog.total ? "¡Todas tus tareas están tachadas! 🎉" : "No hay tareas en esta vista.",
          })
        );
        return;
      }

      for (const tarea of visibles) {
        const li = crear("li", { className: `${tarea.hecha ? "hecha" : ""} ${tarea.prioridad} ${tarea.top3 ? "es-top3" : ""}` });
        const label = crear("label");
        const check = crear("input", { type: "checkbox", checked: Boolean(tarea.hecha) });
        const prefijo = tarea.prioridad === "urgente" ? "🔥 " : tarea.prioridad === "idea" ? "💡 " : "";
        const span = crear("span", { className: "texto-tarea", textContent: `${prefijo}${tarea.texto}` });
        label.append(check, span);

        check.addEventListener("change", () => {
          const antes = reglas.resumenProgreso(tareas);
          tareas = reglas.alternarTarea(tareas, tarea.id);
          const despues = reglas.resumenProgreso(tareas);
          guardar();
          if (despues.hechas > antes.hechas) {
            M.sonar("fin");
            if (despues.pendientes === 0 && despues.total > 0) {
              M.decir("🎉 ¡Tachaste TODAS las tareas del día! ¡Caballito en moto de celebración!", { ms: 6000 });
              M.emitir("checklist:todasHechas", despues);
            } else {
              M.decir(`✅ ¡Tachada! Quedan ${despues.pendientes} ${despues.pendientes === 1 ? "tarea" : "tareas"}.`, { ms: 3500 });
              M.emitir("checklist:hecha", tarea);
            }
          }
        });

        const btnTop = crear("button", {
          type: "button",
          className: `estrella ${tarea.top3 ? "activa" : ""}`,
          textContent: tarea.top3 ? "⭐" : "☆",
          title: "Destacar en el Top 3 del día",
        });
        btnTop.addEventListener("click", () => {
          const res = reglas.alternarTop3(tareas, tarea.id, 3);
          if (res.llena) {
            M.decir("⭐ Ya tienes tus 3 prioridades del día. Completa o quita una para no saturarte.", { ms: 5500 });
            return;
          }
          tareas = res.tareas;
          guardar();
        });

        const btnQuitar = crear("button", { type: "button", className: "quitar", textContent: "✕", title: "Eliminar tarea" });
        btnQuitar.addEventListener("click", () => {
          tareas = tareas.filter((t) => t.id !== tarea.id);
          guardar();
        });

        li.append(label, btnTop, btnQuitar);
        lista.append(li);
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nueva = reglas.crearTarea({ texto: entrada.value, prioridad: selectPrio.value });
      if (!nueva) return;
      tareas = [nueva, ...tareas];
      entrada.value = "";
      selectPrio.value = "normal";
      guardar();
      M.sonar("toque");
      M.decir(`📝 Tarea anotada: "${nueva.texto}"`, { ms: 3500 });
    });

    btnLimpiar.addEventListener("click", () => {
      tareas = reglas.limpiarHechas(tareas);
      guardar();
      M.decir("🧹 ¡Checklist limpio! Listo para seguir avanzando.");
    });

    // Eventos desde el Ritual del día (mindfulness.js)
    M.en("checklist:agregar", (dato) => {
      const nueva = reglas.crearTarea(dato || {});
      if (!nueva) return;
      tareas = [nueva, ...tareas];
      guardar();
    });

    M.en("checklist:agregarTop3", (dato) => {
      const actuales = tareas.filter((t) => t && t.top3 && !t.hecha).length;
      if (actuales >= 3) {
        M.decir("⭐ Ya tienes tus 3 prioridades del día. Completa o quita una primero para cuidarte.", { ms: 5500 });
        return;
      }
      const nueva = reglas.crearTarea({ ...(dato || {}), top3: true });
      if (!nueva) return;
      tareas = [nueva, ...tareas];
      guardar();
      M.sonar("toque");
      M.decir(`⭐ Prioridad Top 3 añadida: "${nueva.texto}"`, { ms: 4000 });
    });

    pintar();
  },
});
