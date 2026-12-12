/*
 * Agenda y alarmas: citas, recordatorios e importación de calendarios (.ics).
 *
 * - Guarda la hora exacta de cada cita en localStorage: si recargas o dejas la
 *   pestaña en segundo plano, las alarmas siguen sonando a tiempo.
 * - Permite importar archivos .ics (Google Calendar, Apple Calendar, Outlook)
 *   sin servidores ni claves.
 * - Emite "agenda:alarma" al sonar y "agenda:hecha" al marcar una cita lista,
 *   para que otras funciones (como poses.js) animen a tu mascota.
 */
Mascota.agregarFuncion({
  nombre: "agenda",

  reglas: {
    MIN: 60 * 1000,
    VENTANA_AVISO_MS: 60 * 60 * 1000,

    crearCita({ titulo, fechaHora, avisoMin = 5, id } = {}, ahora = Date.now()) {
      const limpio = String(titulo || "").trim().slice(0, 120);
      if (!limpio) return null;
      const horaMs = typeof fechaHora === "number" ? fechaHora : Date.parse(fechaHora);
      if (!Number.isFinite(horaMs)) return null;
      const aviso = Math.max(0, Math.min(1440, Number(avisoMin) || 0));
      return {
        id: id || `cita-${ahora}-${Math.random().toString(36).slice(2, 7)}`,
        titulo: limpio,
        horaMs,
        avisoMin: aviso,
        avisada: false,
        hecha: false,
      };
    },

    momentoAvisoMs(cita) {
      if (!cita || !Number.isFinite(cita.horaMs)) return Infinity;
      return cita.horaMs - (Number(cita.avisoMin) || 0) * this.MIN;
    },

    citasParaAvisar(citas, ahora) {
      if (!Array.isArray(citas) || !Number.isFinite(ahora)) return [];
      return citas.filter((c) => {
        if (!c || c.hecha || c.avisada || !Number.isFinite(c.horaMs)) return false;
        const avisoMs = this.momentoAvisoMs(c);
        return ahora >= avisoMs && ahora <= c.horaMs + this.VENTANA_AVISO_MS;
      });
    },

    posponerCita(cita, minutos, ahora) {
      const m = Number(minutos);
      if (!cita || !Number.isFinite(m) || m <= 0 || !Number.isFinite(ahora)) return null;
      return {
        ...cita,
        horaMs: ahora + Math.round(m * this.MIN),
        avisoMin: 0,
        avisada: false,
        hecha: false,
      };
    },

    ordenarCitas(citas) {
      if (!Array.isArray(citas)) return [];
      return citas.slice().sort((a, b) => {
        if (Boolean(a.hecha) !== Boolean(b.hecha)) return a.hecha ? 1 : -1;
        return a.hecha ? b.horaMs - a.horaMs : a.horaMs - b.horaMs;
      });
    },

    proximaCita(citas, ahora) {
      if (!Array.isArray(citas)) return null;
      const pendientes = this.ordenarCitas(citas).filter((c) => !c.hecha && c.horaMs >= ahora - this.VENTANA_AVISO_MS);
      return pendientes[0] || null;
    },

    formatearFechaHora(ms) {
      if (!Number.isFinite(ms)) return "";
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, "0");
      return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
    },

    aInputLocal(ms) {
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
    },

    parsearFechaICS(valor) {
      const s = String(valor || "").trim();
      const conHora = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/i.exec(s);
      if (conHora) {
        const [, y, mo, d, h, mi, se = "0", z] = conHora;
        if (z) return Date.UTC(+y, +mo - 1, +d, +h, +mi, +se);
        return new Date(+y, +mo - 1, +d, +h, +mi, +se).getTime();
      }
      const soloFecha = /^(\d{4})(\d{2})(\d{2})$/.exec(s);
      if (soloFecha) {
        const [, y, mo, d] = soloFecha;
        return new Date(+y, +mo - 1, +d, 9, 0, 0).getTime();
      }
      return null;
    },

    parsearICS(texto, ahora = null, avisoMin = 10) {
      // Une líneas dobladas según RFC 5545 (salto seguido de espacio o tab).
      const desplegado = String(texto || "").replace(/\r?\n[ \t]/g, "");
      const lineas = desplegado.split(/\r?\n/);
      const resultado = [];
      let enEvento = false;
      let titulo = "";
      let horaMs = null;

      for (const linea of lineas) {
        if (/^BEGIN:VEVENT$/i.test(linea.trim())) {
          enEvento = true;
          titulo = "";
          horaMs = null;
          continue;
        }
        if (/^END:VEVENT$/i.test(linea.trim())) {
          if (enEvento && titulo && Number.isFinite(horaMs)) {
            if (ahora === null || horaMs >= ahora - this.MIN) {
              const cita = this.crearCita({ titulo, fechaHora: horaMs, avisoMin }, ahora || Date.now());
              if (cita) resultado.push(cita);
            }
          }
          enEvento = false;
          continue;
        }
        if (!enEvento) continue;

        const sep = linea.indexOf(":");
        if (sep < 0) continue;
        const clave = linea.slice(0, sep).split(";")[0].trim().toUpperCase();
        const valor = linea.slice(sep + 1).trim();

        if (clave === "SUMMARY") {
          titulo = valor.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();
        } else if (clave === "DTSTART") {
          horaMs = this.parsearFechaICS(valor);
        }
      }
      return resultado;
    },

    combinarCitas(actuales, nuevas) {
      const lista = Array.isArray(actuales) ? actuales.slice() : [];
      const claveDe = (c) => `${String(c.titulo || "").trim().toLocaleLowerCase()}|${c.horaMs}`;
      const vistas = new Set(lista.map(claveDe));
      let agregadas = 0;
      for (const c of Array.isArray(nuevas) ? nuevas : []) {
        if (!c || !Number.isFinite(c.horaMs)) continue;
        const k = claveDe(c);
        if (vistas.has(k)) continue;
        vistas.add(k);
        lista.push(c);
        agregadas++;
      }
      return { citas: this.ordenarCitas(lista), agregadas };
    },

    interpretarComandoAlarma(texto, ahora = Date.now()) {
      const original = String(texto || "").trim();
      if (!original) return null;
      const norm = original.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      if (!/\b(recuerdame|avisame|alarma|recordatorio|cita)\b/.test(norm)) return null;

      let horaMs = null;
      let coincidencia = null;

      // 1) Tiempo relativo: "en 15 min", "en 2 horas"
      const rel = /\ben\s+(\d{1,3})\s*(minutos?|mins?|min|m|horas?|hrs?|h)\b/i.exec(norm);
      if (rel) {
        const cant = Number(rel[1]);
        const esHora = /^h/i.test(rel[2]);
        if (cant > 0) {
          horaMs = ahora + cant * (esHora ? 60 * this.MIN : this.MIN);
          coincidencia = rel[0];
        }
      }

      // 2) Hora del reloj: "a las 16:30", "mañana a las 9 am", "a la 1:15 pm"
      if (horaMs === null) {
        const reloj = /\b(?:(manana)\s+)?(?:a\s+las?\s+)(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?\b/i.exec(norm);
        if (reloj) {
          const esManana = Boolean(reloj[1]);
          let h = Number(reloj[2]);
          const min = reloj[3] ? Number(reloj[3]) : 0;
          const ampm = (reloj[4] || "").replace(/\./g, "").toLowerCase();
          if (ampm === "pm" && h < 12) h += 12;
          if (ampm === "am" && h === 12) h = 0;
          if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
            const d = new Date(ahora);
            d.setSeconds(0, 0);
            d.setHours(h, min, 0, 0);
            if (esManana || d.getTime() <= ahora) d.setDate(d.getDate() + 1);
            horaMs = d.getTime();
            coincidencia = reloj[0];
          }
        }
      }

      if (horaMs === null) return null;

      // Extraer el título limpiando el verbo de disparo y la expresión de tiempo.
      const sinVerbo = original
        .replace(/^(?:pon(?:me)?\s+(?:una\s+)?|crea(?:me)?\s+(?:una\s+)?|agrega(?:me)?\s+(?:una\s+)?|programa(?:me)?\s+(?:una\s+)?)?(?:recu[eé]rdame|av[ií]same|alarma|recordatorio|cita)\b[\s:,-]*/i, "")
        .replace(/\ben\s+\d{1,3}\s*(?:minutos?|mins?|min|m|horas?|hrs?|h)\b/i, "")
        .replace(/\b(?:ma[nñ]ana\s+)?a\s+las?\s+\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)?\b/i, "")
        .replace(/^\s*(?:que|de|para|sobre|:|-)+\s*/i, "")
        .replace(/\s+/g, " ")
        .trim();

      const titulo = sinVerbo || "Recordatorio";
      return this.crearCita({ titulo, fechaHora: horaMs, avisoMin: 0 }, ahora);
    },
  },

  iniciar(M, reglas) {
    let citas = reglas.ordenarCitas(M.leer("agenda", []));
    let alarmaActiva = null;
    let intervaloSonido = null;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .agenda .nota { font-size: .85rem; color: var(--tinta-suave); margin: .35rem 0; }
      .agenda .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .agenda input[type="text"], .agenda input[type="datetime-local"], .agenda select {
        flex: 1; min-width: 0; font: inherit; padding: .4em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .agenda .rapidos button { font-size: .82rem; padding: .25em .6em; }
      .agenda .alarma-activa {
        border: 2px solid var(--alerta); border-radius: 14px; padding: .6rem .75rem;
        margin-bottom: .6rem; background: var(--fondo);
      }
      .agenda .alarma-activa strong { display: block; margin-bottom: .3rem; }
      .agenda .lista { list-style: none; padding: 0; margin: .6rem 0 0; display: flex; flex-direction: column; gap: .45rem; }
      .agenda .lista li {
        border: 2px solid var(--borde); border-radius: 12px; padding: .45rem .65rem;
        display: flex; flex-direction: column; gap: .3rem;
      }
      .agenda .lista li.hecha { opacity: .55; text-decoration: line-through; }
      .agenda .lista .meta { font-size: .82rem; color: var(--tinta-suave); }
      .agenda .separador { border-top: 1px solid var(--borde); margin-top: .7rem; padding-top: .6rem; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Agenda y alarmas");
    panel.cuerpo.classList.add("agenda");

    // ── Alarma sonando ahora ────────────────────────────────────────────────
    const cajaAlarma = crear("div", { className: "alarma-activa", hidden: true });
    cajaAlarma.setAttribute("role", "alert");
    const tituloAlarma = crear("strong");
    const detalleAlarma = crear("div", { className: "nota" });
    const filaAlarma = crear("div", { className: "fila" });
    const btnPosponer = crear("button", { type: "button", textContent: "⏱ +5 min" });
    const btnHechaAlarma = crear("button", { type: "button", textContent: "✅ Listo" });
    const btnSilenciar = crear("button", { type: "button", textContent: "🔇 Silenciar" });
    filaAlarma.append(btnPosponer, btnHechaAlarma, btnSilenciar);
    cajaAlarma.append(tituloAlarma, detalleAlarma, filaAlarma);

    // ── Formulario para nueva cita ──────────────────────────────────────────
    const form = crear("form");
    const inputTitulo = crear("input", {
      type: "text",
      placeholder: "Ej.: Reunión con cliente, llamada…",
      maxLength: 120,
      required: true,
    });
    inputTitulo.setAttribute("aria-label", "Título de la cita o recordatorio");

    const inputFecha = crear("input", {
      type: "datetime-local",
      value: reglas.aInputLocal(Date.now() + 15 * reglas.MIN),
      required: true,
    });
    inputFecha.setAttribute("aria-label", "Fecha y hora");

    const selectAviso = crear("select");
    selectAviso.setAttribute("aria-label", "Cuándo avisar");
    for (const [val, texto] of [
      ["0", "Avisar a la hora exacta"],
      ["5", "Avisar 5 min antes"],
      ["10", "Avisar 10 min antes"],
      ["15", "Avisar 15 min antes"],
      ["30", "Avisar 30 min antes"],
      ["60", "Avisar 1 hora antes"],
    ]) {
      selectAviso.append(new Option(texto, val));
    }
    selectAviso.value = "5";

    const filaRapidos = crear("div", { className: "fila rapidos" });
    for (const [min, etiqueta] of [[1, "+1 min"], [5, "+5 min"], [15, "+15 min"], [30, "+30 min"], [60, "+1 h"]]) {
      const b = crear("button", { type: "button", textContent: etiqueta });
      b.addEventListener("click", () => {
        inputFecha.value = reglas.aInputLocal(Date.now() + min * reglas.MIN);
        selectAviso.value = "0";
      });
      filaRapidos.append(b);
    }

    const fila1 = crear("div", { className: "fila" });
    fila1.append(inputTitulo);
    const fila2 = crear("div", { className: "fila" });
    fila2.append(inputFecha);
    const fila3 = crear("div", { className: "fila" });
    fila3.append(selectAviso, crear("button", { type: "submit", textContent: "Guardar" }));
    form.append(fila1, fila2, filaRapidos, fila3);

    // ── Importar calendario .ics y avisos del navegador ─────────────────────
    const bloqueExtras = crear("div", { className: "separador" });
    const inputICS = crear("input", { type: "file", accept: ".ics,text/calendar", hidden: true });
    const btnICS = crear("button", { type: "button", textContent: "📂 Importar calendario (.ics)" });
    const btnNotif = crear("button", { type: "button", textContent: "🔔 Avisos del sistema" });
    const notaExtras = crear("p", {
      className: "nota",
      textContent: "Puedes exportar tu calendario (.ics) desde Google Calendar, Apple Calendar o Outlook e importarlo aquí.",
    });
    const filaExtras = crear("div", { className: "fila" });
    filaExtras.append(btnICS, btnNotif, inputICS);
    bloqueExtras.append(filaExtras, notaExtras);

    // ── Lista de citas ──────────────────────────────────────────────────────
    const lista = crear("ul", { className: "lista" });
    panel.cuerpo.append(cajaAlarma, form, lista, bloqueExtras);

    const botonBarra = M.boton({
      etiqueta: "⏰ Agenda",
      titulo: "Citas, alarmas y calendario",
      alPulsar: () => panel.alternar(),
    });

    function guardar() {
      citas = reglas.ordenarCitas(citas);
      M.guardar("agenda", citas);
      pintar();
    }

    function actualizarBotonBarra() {
      const pendientes = citas.filter((c) => !c.hecha).length;
      if (alarmaActiva) botonBarra.textContent = "🚨 ¡Cita ahora!";
      else botonBarra.textContent = pendientes ? `⏰ Agenda (${pendientes})` : "⏰ Agenda";
    }

    function actualizarBotonNotif() {
      if (typeof Notification === "undefined") {
        btnNotif.textContent = "🔕 Avisos no disponibles";
        btnNotif.disabled = true;
      } else if (Notification.permission === "granted") {
        btnNotif.textContent = "✅ Avisos activados";
      } else if (Notification.permission === "denied") {
        btnNotif.textContent = "🚫 Avisos bloqueados";
      } else {
        btnNotif.textContent = "🔔 Avisos del sistema";
      }
    }

    function detenerSonidoAlarma() {
      clearInterval(intervaloSonido);
      intervaloSonido = null;
      alarmaActiva = null;
      cajaAlarma.hidden = true;
      document.title = M.nombre;
      actualizarBotonBarra();
    }

    function dispararAlarma(cita) {
      alarmaActiva = cita;
      tituloAlarma.textContent = `⏰ ${cita.titulo}`;
      detalleAlarma.textContent = `Programada para: ${reglas.formatearFechaHora(cita.horaMs)}`;
      cajaAlarma.hidden = false;
      panel.abrir();
      actualizarBotonBarra();

      M.despertar({ silencioso: true });
      M.reaccionar("feliz", 2500);
      M.decir(`⏰ ¡Ey! Recordatorio: ${cita.titulo} (${reglas.formatearFechaHora(cita.horaMs)})`, { ms: 12000 });
      M.emitir("agenda:alarma", cita);
      document.title = `⏰ ${cita.titulo} · ${M.nombre}`;

      clearInterval(intervaloSonido);
      M.sonar("aviso");
      let repeticiones = 0;
      intervaloSonido = setInterval(() => {
        repeticiones++;
        if (repeticiones >= 3 || !alarmaActiva) {
          clearInterval(intervaloSonido);
          intervaloSonido = null;
          return;
        }
        M.sonar("aviso");
      }, 2500);

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        try {
          new Notification(`${M.nombre}: ${cita.titulo}`, {
            body: `Cita a las ${reglas.formatearFechaHora(cita.horaMs)}`,
          });
        } catch (e) {
          // Algunos navegadores bloquean Notification en file://: la burbuja y el sonido ya avisaron.
        }
      }
    }

    function revisar() {
      const ahora = Date.now();
      const vencidas = reglas.citasParaAvisar(citas, ahora);
      if (!vencidas.length) return;
      for (const c of vencidas) c.avisada = true;
      guardar();
      dispararAlarma(vencidas[0]);
    }

    function pintar() {
      lista.replaceChildren();
      actualizarBotonBarra();
      if (!citas.length) {
        lista.append(crear("li", { className: "nota", textContent: "Sin citas aún. Crea una arriba o importa un .ics." }));
        return;
      }
      for (const cita of citas) {
        const li = crear("li", { className: cita.hecha ? "hecha" : "" });
        const nombre = crear("strong", { textContent: cita.titulo });
        const meta = crear("span", {
          className: "meta",
          textContent: `${reglas.formatearFechaHora(cita.horaMs)}${cita.avisoMin ? ` · aviso ${cita.avisoMin} min antes` : " · a la hora"}`,
        });
        const acciones = crear("div", { className: "fila" });
        if (!cita.hecha) {
          const btnHecha = crear("button", { type: "button", textContent: "✅ Listo" });
          btnHecha.addEventListener("click", () => {
            cita.hecha = true;
            if (alarmaActiva && alarmaActiva.id === cita.id) detenerSonidoAlarma();
            guardar();
            M.sonar("fin");
            M.decir(`¡Cita cumplida: ${cita.titulo}! ¡Salto atrás!`);
            M.emitir("agenda:hecha", cita);
          });
          acciones.append(btnHecha);
        }
        const btnBorrar = crear("button", { type: "button", textContent: "🗑️ Quitar" });
        btnBorrar.addEventListener("click", () => {
          if (alarmaActiva && alarmaActiva.id === cita.id) detenerSonidoAlarma();
          citas = citas.filter((c) => c.id !== cita.id);
          guardar();
        });
        acciones.append(btnBorrar);
        li.append(nombre, meta, acciones);
        lista.append(li);
      }
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const nueva = reglas.crearCita({
        titulo: inputTitulo.value,
        fechaHora: inputFecha.value,
        avisoMin: Number(selectAviso.value),
      });
      if (!nueva) {
        M.decir("Pon un título y una fecha válida para guardar la cita.");
        return;
      }
      const res = reglas.combinarCitas(citas, [nueva]);
      citas = res.citas;
      guardar();
      inputTitulo.value = "";
      M.decir(`¡Anotado! Te aviso de "${nueva.titulo}" el ${reglas.formatearFechaHora(nueva.horaMs)}.`);
      M.emitir("agenda:nueva", nueva);
    });

    btnPosponer.addEventListener("click", () => {
      if (!alarmaActiva) return;
      const pospuesta = reglas.posponerCita(alarmaActiva, 5, Date.now());
      if (pospuesta) {
        citas = citas.map((c) => (c.id === alarmaActiva.id ? pospuesta : c));
      }
      detenerSonidoAlarma();
      guardar();
      M.decir("¡Vale! Te vuelvo a avisar en 5 minutos.");
    });

    btnHechaAlarma.addEventListener("click", () => {
      if (!alarmaActiva) return;
      const hecha = alarmaActiva;
      hecha.hecha = true;
      detenerSonidoAlarma();
      guardar();
      M.sonar("fin");
      M.decir(`¡Bien ahí! Listo con "${hecha.titulo}".`);
      M.emitir("agenda:hecha", hecha);
    });

    btnSilenciar.addEventListener("click", () => {
      detenerSonidoAlarma();
      M.decir("Alarma silenciada.");
    });

    btnICS.addEventListener("click", () => inputICS.click());
    inputICS.addEventListener("change", (e) => {
      const archivo = e.target.files[0];
      inputICS.value = "";
      if (!archivo) return;
      const lector = new FileReader();
      lector.onload = () => {
        const importadas = reglas.parsearICS(String(lector.result || ""), Date.now(), 10);
        if (!importadas.length) {
          M.decir("No encontré citas futuras en ese calendario (.ics).");
          return;
        }
        const res = reglas.combinarCitas(citas, importadas);
        citas = res.citas;
        guardar();
        M.decir(`¡Listo! Importé ${res.agregadas} ${res.agregadas === 1 ? "cita nueva" : "citas nuevas"} de tu calendario.`);
      };
      lector.onerror = () => M.decir("No pude leer ese archivo .ics.");
      lector.readAsText(archivo);
    });

    btnNotif.addEventListener("click", async () => {
      if (typeof Notification === "undefined") {
        M.decir("Tu navegador no soporta avisos del sistema. Igual te aviso aquí con sonido.");
        return;
      }
      try {
        const permiso = await Notification.requestPermission();
        actualizarBotonNotif();
        if (permiso === "granted") M.decir("¡Avisos del sistema activados!");
        else M.decir("No se activaron los avisos del sistema. Igual te avisaré en la página.");
      } catch (e) {
        M.decir("En archivo local algunos navegadores bloquean los avisos del sistema; igual sonará la alarma aquí.");
      }
    });

    setInterval(revisar, 5000);
    document.addEventListener("visibilitychange", () => !document.hidden && revisar());

    // Si existe el panel de Conversar (Groq), detecta pedidos naturales como
    // "recuérdame en 15 min enviar el diseño" o "alarma a las 4 pm reunión".
    const paneles = document.getElementById("paneles");
    if (paneles) {
      const vistos = new WeakSet();
      for (const li of paneles.querySelectorAll(".conversar .mensajes li.tu")) vistos.add(li);
      new MutationObserver(() => {
        for (const li of paneles.querySelectorAll(".conversar .mensajes li.tu")) {
          if (vistos.has(li)) continue;
          vistos.add(li);
          const nueva = reglas.interpretarComandoAlarma(li.textContent, Date.now());
          if (!nueva) continue;
          const res = reglas.combinarCitas(citas, [nueva]);
          if (res.agregadas > 0) {
            citas = res.citas;
            guardar();
            M.sonar("toque");
            M.emitir("agenda:nueva", nueva);
            M.decir(`⏰ ¡Alarma guardada! "${nueva.titulo}" el ${reglas.formatearFechaHora(nueva.horaMs)}.`);
          }
        }
      }).observe(paneles, { childList: true, subtree: true });
    }

    actualizarBotonNotif();
    pintar();
    revisar();
  },
});
