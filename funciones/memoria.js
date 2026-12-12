/*
 * Memoria de Sharkie: panel propio en la barra para ver y gestionar recuerdos
 * permanentes, revisar conversaciones por día (Hoy / Ayer) y generar resúmenes
 * de lo que hablaron ayer o de tus tareas y citas pendientes.
 *
 * - Se sincroniza con conversar.js, checklist.js y agenda.js mediante
 *   localStorage y eventos ("memoria:actualizada", "conversacion:actualizada",
 *   "checklist:actualizado").
 */
Mascota.agregarFuncion({
  nombre: "memoria",

  reglas: {
    fechaISO(ms = Date.now()) {
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    },

    fechaAyerISO(ms = Date.now()) {
      const d = new Date(ms);
      d.setDate(d.getDate() - 1);
      return this.fechaISO(d.getTime());
    },

    agruparPorDia(historial, hoyMs = Date.now()) {
      const mapa = new Map();
      for (const m of Array.isArray(historial) ? historial : []) {
        if (!m || typeof m.content !== "string") continue;
        const fecha = typeof m.fecha === "string" && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) ? m.fecha : "sin-fecha";
        if (!mapa.has(fecha)) mapa.set(fecha, []);
        mapa.get(fecha).push(m);
      }
      const hoy = this.fechaISO(hoyMs);
      const ayer = this.fechaAyerISO(hoyMs);
      return [...mapa.entries()]
        .sort((a, b) => (a[0] === "sin-fecha" ? 1 : b[0] === "sin-fecha" ? -1 : b[0].localeCompare(a[0])))
        .map(([fecha, mensajes]) => ({
          fecha,
          etiqueta: fecha === hoy ? "Hoy" : fecha === ayer ? "Ayer" : fecha === "sin-fecha" ? "Anteriores" : fecha,
          mensajes,
        }));
    },

    resumirConversacionDia(mensajes, etiqueta = "Ayer") {
      const lista = Array.isArray(mensajes) ? mensajes.filter((m) => m && typeof m.content === "string") : [];
      if (!lista.length) return `No encontré conversaciones guardadas de ${etiqueta.toLowerCase()}.`;
      const tus = lista.filter((m) => m.role === "user").map((m) => m.content.trim()).filter(Boolean);
      const temas = tus.slice(-6).map((t) => `• ${t.length > 90 ? t.slice(0, 89) + "…" : t}`);
      const ultimoSharkie = [...lista].reverse().find((m) => m.role === "assistant");
      const partes = [
        `Resumen de ${etiqueta} (${lista.length} mensajes):`,
        ...(temas.length ? ["Temas que tocaste:", ...temas] : []),
        ultimoSharkie ? `Última respuesta: «${ultimoSharkie.content.slice(0, 120)}${ultimoSharkie.content.length > 120 ? "…" : ""}»` : "",
      ].filter(Boolean);
      return partes.join("\n");
    },

    resumirPendientes({ tareas = [], citas = [] } = {}) {
      const pendTareas = (Array.isArray(tareas) ? tareas : []).filter((t) => t && !t.hecha);
      const pendCitas = (Array.isArray(citas) ? citas : []).filter((c) => c && !c.hecha && Number.isFinite(c.horaMs));
      if (!pendTareas.length && !pendCitas.length) {
        return "¡Estás al día! No tienes tareas sin tachar ni citas pendientes.";
      }
      const lineas = [];
      if (pendTareas.length) {
        lineas.push(`✅ Checklist (${pendTareas.length} pendientes):`);
        for (const t of pendTareas.slice(0, 10)) {
          const marca = t.prioridad === "urgente" ? "🔥 " : t.prioridad === "idea" ? "💡 " : "• ";
          lineas.push(`${marca}${t.texto}`);
        }
      }
      if (pendCitas.length) {
        lineas.push(`⏰ Agenda (${pendCitas.length} citas):`);
        const pad = (n) => String(n).padStart(2, "0");
        for (const c of pendCitas.slice(0, 6)) {
          const d = new Date(c.horaMs);
          lineas.push(`• ${c.titulo} (${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())})`);
        }
      }
      return lineas.join("\n");
    },

    normalizarRecuerdos(recuerdos, maximo = 40) {
      if (!Array.isArray(recuerdos)) return [];
      const vistos = new Set();
      return recuerdos
        .filter((r) => typeof r === "string")
        .map((r) => r.trim().slice(0, 300))
        .filter((r) => r && !vistos.has(r.toLocaleLowerCase()) && vistos.add(r.toLocaleLowerCase()))
        .slice(-maximo);
    },
  },

  iniciar(M, reglas) {
    const estilo = document.createElement("style");
    estilo.textContent = `
      .memoria-panel .nota { font-size: .85rem; color: var(--tinta-suave); margin: .35rem 0; }
      .memoria-panel .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .memoria-panel input[type="text"] {
        flex: 1; min-width: 0; font: inherit; padding: .4em .75em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .memoria-panel .resumen-caja {
        margin-top: .5rem; padding: .6rem .75rem; border-radius: 12px; border: 2px solid var(--acento);
        background: var(--fondo); white-space: pre-line; font-size: .88rem; line-height: 1.4;
      }
      .memoria-panel .seccion { border-top: 1px solid var(--borde); margin-top: .7rem; padding-top: .6rem; }
      .memoria-panel h3 { margin: 0 0 .35rem; font-size: .96rem; }
      .memoria-panel .lista { list-style: none; padding: 0; margin: .4rem 0 0; display: flex; flex-direction: column; gap: .35rem; max-height: 170px; overflow: auto; }
      .memoria-panel .lista li {
        display: flex; align-items: center; justify-content: space-between; gap: .4rem;
        padding: .35rem .55rem; border: 1px solid var(--borde); border-radius: 10px; font-size: .87rem;
      }
      .memoria-panel .lista li span { overflow-wrap: anywhere; }
      .memoria-panel .lista li button { padding: .2em .55em; font-size: .78rem; flex: 0 0 auto; }
      .memoria-panel .dias { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .35rem; }
      .memoria-panel .dias button { font-size: .82rem; padding: .28em .65em; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel(`Memoria de ${M.nombre}`);
    panel.cuerpo.classList.add("memoria-panel");

    // ── Botones de resumen rápido ───────────────────────────────────────────
    const filaResumenes = crear("div", { className: "fila" });
    const btnAyer = crear("button", { type: "button", textContent: "📝 Resumen de ayer" });
    const btnPendientes = crear("button", { type: "button", textContent: "📋 Mis pendientes" });
    const btnPreguntarIA = crear("button", { type: "button", textContent: "🤖 Pedir resumen con IA" });
    filaResumenes.append(btnAyer, btnPendientes, btnPreguntarIA);

    const cajaResumen = crear("div", { className: "resumen-caja", hidden: true });

    // ── Conversaciones guardadas por día ────────────────────────────────────
    const secDias = crear("section", { className: "seccion" });
    secDias.append(crear("h3", { textContent: "🗓️ Conversaciones por día" }));
    const notaDias = crear("p", { className: "nota" });
    const cajaDias = crear("div", { className: "dias" });
    secDias.append(notaDias, cajaDias);

    // ── Recuerdos permanentes ───────────────────────────────────────────────
    const secRecuerdos = crear("section", { className: "seccion" });
    secRecuerdos.append(crear("h3", { textContent: "🧠 Recuerdos permanentes" }));
    const formRec = crear("form", { className: "fila" });
    const inputRec = crear("input", {
      type: "text",
      placeholder: "Ej.: Trabajo en diseño UX, prefiero respuestas directas…",
      maxLength: 300,
    });
    inputRec.setAttribute("aria-label", "Nuevo recuerdo permanente");
    formRec.append(inputRec, crear("button", { type: "submit", textContent: "Guardar" }));
    const listaRec = crear("ul", { className: "lista" });
    secRecuerdos.append(formRec, listaRec);

    panel.cuerpo.append(filaResumenes, cajaResumen, secDias, secRecuerdos);

    const botonBarra = M.boton({
      etiqueta: "🧠 Memoria",
      titulo: "Recuerdos, resúmenes de ayer y tareas pendientes",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) pintar();
      },
    });

    function mostrarResumen(texto, burbuja) {
      cajaResumen.textContent = texto;
      cajaResumen.hidden = false;
      if (burbuja) M.decir(burbuja, { ms: 7000 });
    }

    function leerRecuerdos() {
      return reglas.normalizarRecuerdos(M.leer("recuerdos", []));
    }

    function guardarRecuerdos(nuevos) {
      const limpios = reglas.normalizarRecuerdos(nuevos);
      M.guardar("recuerdos", limpios);
      M.emitir("memoria:actualizada", limpios);
      pintar();
    }

    function pintar() {
      const recuerdos = leerRecuerdos();
      const historial = M.leer("conversacion", []);
      const dias = reglas.agruparPorDia(historial, Date.now());

      botonBarra.textContent = recuerdos.length ? `🧠 Memoria (${recuerdos.length})` : "🧠 Memoria";

      // Días de conversación
      cajaDias.replaceChildren();
      if (!dias.length) {
        notaDias.textContent = "Todavía no hay conversaciones guardadas. Habla con Sharkie en 🗣️ Conversar y se archivarán por día.";
      } else {
        notaDias.textContent = `Tienes conversaciones guardadas de ${dias.length} ${dias.length === 1 ? "día" : "días"}. Pulsa un día para ver su resumen:`;
        for (const dia of dias.slice(0, 7)) {
          const b = crear("button", { type: "button", textContent: `${dia.etiqueta} (${dia.mensajes.length})` });
          b.addEventListener("click", () => {
            const texto = reglas.resumirConversacionDia(dia.mensajes, dia.etiqueta);
            mostrarResumen(texto, `🗓️ Aquí tienes el resumen de ${dia.etiqueta}.`);
          });
          cajaDias.append(b);
        }
      }

      // Recuerdos permanentes
      listaRec.replaceChildren();
      if (!recuerdos.length) {
        listaRec.append(crear("li", { className: "nota", textContent: "Aún no hay recuerdos. Guarda uno arriba o dile en el chat «recuerda que…»." }));
      } else {
        recuerdos.forEach((rec, i) => {
          const li = crear("li");
          li.append(crear("span", { textContent: rec }));
          const q = crear("button", { type: "button", textContent: "✕", title: "Borrar recuerdo" });
          q.addEventListener("click", () => {
            const copia = recuerdos.slice();
            copia.splice(i, 1);
            guardarRecuerdos(copia);
          });
          li.append(q);
          listaRec.append(li);
        });
      }
    }

    btnAyer.addEventListener("click", () => {
      const historial = M.leer("conversacion", []);
      const dias = reglas.agruparPorDia(historial, Date.now());
      const ayer = dias.find((d) => d.etiqueta === "Ayer");
      if (ayer) {
        mostrarResumen(reglas.resumirConversacionDia(ayer.mensajes, "Ayer"), "📝 ¡Listo! Te saqué el resumen de lo que hablamos ayer.");
        return;
      }
      const hoy = dias.find((d) => d.etiqueta === "Hoy");
      if (hoy) {
        mostrarResumen(
          "Ayer no tuvimos mensajes registrados. Esto es lo que llevamos hoy:\n\n" + reglas.resumirConversacionDia(hoy.mensajes, "Hoy"),
          "📝 Ayer no charlamos, pero aquí tienes lo que llevamos hoy."
        );
        return;
      }
      mostrarResumen("Todavía no hay conversaciones guardadas de ayer. Apenas charles conmigo en 🗣️ Conversar, lo iré recordando por día.", "Aún no tengo charlas guardadas de ayer.");
    });

    btnPendientes.addEventListener("click", () => {
      const tareas = M.leer("checklist", []);
      const citas = M.leer("agenda", []);
      const texto = reglas.resumirPendientes({ tareas, citas });
      mostrarResumen(texto, "📋 Aquí está tu resumen de tareas del checklist y citas pendientes.");
    });

    btnPreguntarIA.addEventListener("click", () => {
      M.emitir("conversar:preguntar", "Hazme un resumen corto de lo que hablamos ayer y de mis tareas y citas pendientes de hoy.");
    });

    formRec.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = inputRec.value.trim();
      if (!t) return;
      inputRec.value = "";
      guardarRecuerdos([...leerRecuerdos(), t]);
      M.sonar("toque");
      M.decir("🧠 ¡Recuerdo guardado! No se me olvida.");
    });

    M.en("memoria:actualizada", pintar);
    M.en("conversacion:actualizada", pintar);
    M.en("checklist:actualizado", pintar);
    M.en("agenda:nueva", pintar);
    M.en("agenda:hecha", pintar);

    pintar();
  },
});
