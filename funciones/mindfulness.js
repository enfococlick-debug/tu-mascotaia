/*
 * Mindfulness y bienestar (🌊 Calma):
 *
 * - Recordatorios periódicos de salud mental, presencia ("aquí y ahora") y
 *   gratitud, configurables (sin interrumpir durante el Pomodoro ni el sueño).
 * - Respiración guiada de 1 minuto al ritmo de las olas (4s inhala · 4s sostén · 6s exhala).
 * - Diario de gratitud guardado por fecha + botón para releer gratitudes pasadas.
 * - Check-in emocional diario + Ritual de inicio y cierre del día conectado con
 *   el Top 3 del Checklist.
 */
Mascota.agregarFuncion({
  nombre: "mindfulness",

  reglas: {
    FRECUENCIAS_MIN: [0, 10, 15, 20, 30, 45, 60],

    ESTADOS_ANIMO: [
      { id: "calma", icono: "😌", etiqueta: "En calma", consejo: "Aprovecha esta serenidad para avanzar en tu prioridad #1 sin apuro." },
      { id: "enfocado", icono: "⚡", etiqueta: "Enfocado", consejo: "¡Buena ola! Elige una tarea de tu Top 3 y arranca un Pomodoro." },
      { id: "saturado", icono: "😵‍💫", etiqueta: "Saturado", consejo: "Frena 1 minuto para respirar conmigo y quédate sólo con 1 tarea pequeña hoy." },
      { id: "cansado", icono: "😔", etiqueta: "Cansado", consejo: "Sé amable contigo hoy: haz lo mínimo esencial, toma agua y date pausas reales." },
      { id: "motivado", icono: "🥳", etiqueta: "Motivado", consejo: "¡Esa energía vale oro! Canalízala en lo más importante antes de dispersarte." },
    ],

    FRASES: {
      presencia: [
        "🌊 Aquí y ahora: baja los hombros, suelta la mandíbula y respira hondo.",
        "Siente tus pies apoyados en el piso. Este instante está a salvo.",
        "Deja el piloto automático por 10 segundos: escucha los sonidos a tu alrededor.",
        "Respira lento como las olas del mar: inhala calma, exhala prisa.",
        "Tus ojos merecen un descanso: mira algo lejos por 20 segundos y parpadea.",
        "💧 Pausa consciente: toma un sorbo de agua y nota cómo se siente tu cuerpo ahora.",
        "Estira el cuello suavemente hacia un lado y luego al otro. Estás presente.",
      ],
      saludMental: [
        "💙 Check-in rápido: ¿cómo está tu mente ahorita? No tienes que poder con todo hoy.",
        "Avanzar despacio sigue siendo avanzar. No tienes que resolver toda la semana hoy.",
        "Descansar no es perder el tiempo: es recargar energía para pensar con claridad.",
        "Si la cabeza va a mil, elige un solo paso pequeño. Lo demás puede esperar.",
        "Tu valor no depende de cuántas tareas taches hoy. Cuídate primero.",
        "Está bien decir «basta por hoy», pedir ayuda o bajar el ritmo cuando lo necesitas.",
        "Suéltate un poco la exigencia: lo hecho con calma vale más que lo hecho con angustia.",
      ],
      gratitud: [
        "🙏 Pausa de gratitud: piensa en una cosa pequeña que hoy te haya hecho bien.",
        "¿A quién o por qué podrías agradecer hoy? Anótalo en tu diario de gratitud.",
        "Agradecer entrena la mente para ver lo bueno incluso en días movidos.",
        "Mira algo bueno que ya lograste esta semana y date las gracias por tu esfuerzo.",
        "✨ Regálate 10 segundos para agradecerle a tu cuerpo por acompañarte hoy.",
      ],
      noche: [
        "🌙 Ya es de noche: si puedes, baja el ritmo y prepara tu mente para descansar.",
        "🌙 Has hecho suficiente por hoy. Suelta los pendientes y regálate calma esta noche.",
        "🙏 Antes de cerrar el día, piensa en 1 momento bueno de hoy y agradécelo.",
      ],
    },

    FASES_RESPIRACION: [
      { nombre: "Inhala profundo", segundos: 4, clase: "inhala" },
      { nombre: "Sostén con calma", segundos: 4, clase: "sosten" },
      { nombre: "Exhala despacio", segundos: 6, clase: "exhala" },
    ],

    EJERCICIOS_GUIADOS: {
      anclaje: {
        titulo: "🧭 Anclaje 5-4-3-2-1",
        pasos: [
          "👀 Nombra 5 cosas que puedas ver a tu alrededor ahora mismo.",
          "✋ Nota 4 sensaciones físicas (los pies en el piso, la silla, la tela, el aire).",
          "👂 Escucha 3 sonidos distintos, cercanos o lejanos.",
          "🌬️ Percibe 2 aromas o la temperatura del aire al entrar por tu nariz.",
          "🙏 Piensa en 1 cosa pequeña que agradeces en este momento.",
        ],
      },
      escaneo: {
        titulo: "🧘 Escaneo corporal exprés",
        pasos: [
          "😌 Suelta el entrecejo y suaviza la mirada alrededor de tus ojos.",
          "😮‍💨 Separa un poco los dientes y relaja la mandíbula y la lengua.",
          "🌊 Deja caer los hombros lejos de las orejas y suelta la tensión del cuello.",
          "🙌 Abre las manos, estira los dedos y sacude suavemente las muñecas.",
          "💙 Toma una inhalación profunda y suelta todo el aire despacio.",
        ],
      },
    },

    PAUSAS_POMODORO: [
      "💧 Toma un buen vaso de agua y estira los brazos por encima de la cabeza.",
      "👀 Regla 20-20-20: mira por la ventana un punto lejano durante 20 segundos.",
      "🌬️ Haz 1 minuto de respiración con olas antes de volver a la pantalla.",
      "🚶 Ponte de pie, camina 2 minutos y suelta la espalda y los hombros.",
    ],

    pasoEjercicio(id, indice) {
      const ej = this.EJERCICIOS_GUIADOS[id];
      if (!ej) return null;
      const i = Math.floor(Number(indice) || 0);
      if (i < 0 || i >= ej.pasos.length) return null;
      return {
        titulo: ej.titulo,
        indice: i,
        total: ej.pasos.length,
        texto: ej.pasos[i],
        esUltimo: i === ej.pasos.length - 1,
      };
    },

    sugerirPausaPomodoro(azar = Math.random) {
      return this.PAUSAS_POMODORO[Math.floor(azar() * this.PAUSAS_POMODORO.length) % this.PAUSAS_POMODORO.length];
    },

    fechaISO(ms = Date.now()) {
      const d = new Date(ms);
      const p = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    },

    estadoPorId(id) {
      return this.ESTADOS_ANIMO.find((e) => e.id === id) || null;
    },

    todasLasFrases(hora = 12) {
      const base = [
        ...this.FRASES.presencia.map((texto) => ({ categoria: "presencia", texto })),
        ...this.FRASES.saludMental.map((texto) => ({ categoria: "saludMental", texto })),
        ...this.FRASES.gratitud.map((texto) => ({ categoria: "gratitud", texto })),
      ];
      if (hora >= 20 || hora < 6) {
        base.push(...this.FRASES.noche.map((texto) => ({ categoria: "noche", texto })));
      }
      return base;
    },

    elegirFrase(categoria = "todas", ultima = null, azar = Math.random, hora = new Date().getHours()) {
      const lista = categoria === "todas" || !this.FRASES[categoria]
        ? this.todasLasFrases(hora)
        : this.FRASES[categoria].map((texto) => ({ categoria, texto }));
      if (!lista.length) return null;
      const opciones = lista.filter((item) => item.texto !== ultima);
      const fuente = opciones.length ? opciones : lista;
      return fuente[Math.floor(azar() * fuente.length) % fuente.length];
    },

    debeEmitirRecordatorio({ proximoMs, ahora, frecuenciaMin, concentrada = false, durmioAMano = false } = {}) {
      if (!frecuenciaMin || frecuenciaMin <= 0) return false;
      if (concentrada || durmioAMano) return false;
      return Number.isFinite(proximoMs) && Number.isFinite(ahora) && ahora >= proximoMs;
    },

    minutosRestantes(proximoMs, ahora) {
      if (!Number.isFinite(proximoMs) || !Number.isFinite(ahora)) return 0;
      return Math.max(1, Math.ceil((proximoMs - ahora) / (60 * 1000)));
    },

    crearGratitud(texto, ahora = Date.now()) {
      const limpio = String(texto || "").trim().slice(0, 200);
      if (!limpio) return null;
      return {
        id: `g-${ahora}-${Math.random().toString(36).slice(2, 6)}`,
        texto: limpio,
        fecha: this.fechaISO(ahora),
        creadaMs: ahora,
      };
    },

    gratitudesDeHoy(lista, ahora = Date.now()) {
      const hoy = this.fechaISO(ahora);
      return (Array.isArray(lista) ? lista : []).filter((g) => g && g.fecha === hoy);
    },

    gratitudAleatoria(lista, azar = Math.random) {
      const validas = (Array.isArray(lista) ? lista : []).filter((g) => g && typeof g.texto === "string" && g.texto.trim());
      if (!validas.length) return null;
      return validas[Math.floor(azar() * validas.length) % validas.length];
    },

    faseRespiracionEn(segundosTranscurridos) {
      const s = Math.max(0, Math.floor(Number(segundosTranscurridos) || 0));
      const ciclo = this.FASES_RESPIRACION.reduce((acc, f) => acc + f.segundos, 0); // 14s
      let resto = s % ciclo;
      for (const fase of this.FASES_RESPIRACION) {
        if (resto < fase.segundos) {
          return {
            nombre: fase.nombre,
            clase: fase.clase,
            restante: fase.segundos - resto,
          };
        }
        resto -= fase.segundos;
      }
      return { nombre: "Inhala profundo", clase: "inhala", restante: 4 };
    },
  },

  iniciar(M, reglas) {
    let frecuenciaMin = Number(M.leer("mindfulness-frecuencia", 15));
    if (!reglas.FRECUENCIAS_MIN.includes(frecuenciaMin)) frecuenciaMin = 15;
    let modoAtento = M.leer("mindfulness-atento", true);
    let durmioAMano = false;
    let proximoAvisoMs = frecuenciaMin > 0 ? Date.now() + frecuenciaMin * 60 * 1000 : null;
    let gratitudes = Array.isArray(M.leer("mindfulness-gratitudes", [])) ? M.leer("mindfulness-gratitudes", []) : [];
    let rituales = M.leer("mindfulness-rituales", {}) || {};
    let pestana = "presencia";
    let ultimaFrase = null;
    let intervaloRecordatorio = null;
    let intervaloResp = null;
    let segundosResp = 0;
    const DURACION_RESP_S = 56; // 4 ciclos completos de 14s
    let ejercicioActivo = null; // { id, indice }
    let pausaFinMs = null;
    let intervaloPausa = null;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .calma .nota { font-size: .84rem; color: var(--tinta-suave); margin: .35rem 0; }
      .calma .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .45rem; align-items: center; }
      .calma .tabs { display: flex; gap: .35rem; margin-bottom: .5rem; }
      .calma .tabs button { flex: 1; font-size: .84rem; padding: .35em .5em; }
      .calma .tabs button.activo { background: var(--acento); color: #ffffff; border-color: var(--acento); }
      .calma .tarjeta {
        border: 2px solid var(--borde); border-radius: 14px; padding: .6rem .75rem;
        margin-top: .5rem; background: var(--fondo);
      }
      .calma input[type="text"], .calma select {
        flex: 1; min-width: 0; font: inherit; padding: .4em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .calma .resp-zona {
        display: flex; flex-direction: column; align-items: center; gap: .45rem; padding: .5rem 0;
      }
      .calma .ola-circulo {
        width: 86px; height: 86px; border-radius: 50%; border: 3px solid var(--acento);
        background: rgba(47, 125, 91, 0.18); display: grid; place-items: center;
        font-weight: 800; font-size: 1.25rem; transition: transform 1s ease-in-out, background .5s;
      }
      .calma .ola-circulo.inhala { transform: scale(1.24); background: rgba(59, 130, 246, 0.25); }
      .calma .ola-circulo.sosten { transform: scale(1.24); background: rgba(47, 125, 91, 0.28); }
      .calma .ola-circulo.exhala { transform: scale(0.86); background: rgba(47, 125, 91, 0.12); }
      .calma .animo-grid { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .35rem; }
      .calma .animo-grid button { font-size: .83rem; padding: .3em .6em; }
      .calma .animo-grid button.activo { background: var(--acento); color: #ffffff; border-color: var(--acento); }
      .calma .lista {
        list-style: none; padding: 0; margin: .45rem 0 0; max-height: 180px; overflow: auto;
        display: flex; flex-direction: column; gap: .32rem;
      }
      .calma .lista li {
        display: flex; align-items: center; justify-content: space-between; gap: .4rem;
        padding: .35rem .55rem; border: 1px solid var(--borde); border-radius: 10px; font-size: .86rem;
        background: var(--superficie);
      }
      .calma .lista li span { overflow-wrap: anywhere; }
      .calma .lista li button { padding: .18em .5em; font-size: .78rem; flex: 0 0 auto; }
      .calma .bloque-ritual { border-top: 1px solid var(--borde); margin-top: .6rem; padding-top: .55rem; }
      .calma h3 { margin: 0 0 .3rem; font-size: .95rem; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Calma y Mindfulness");
    panel.cuerpo.classList.add("calma");

    // ── Navegación por pestañas ─────────────────────────────────────────────
    const barraTabs = crear("div", { className: "tabs" });
    const vistas = {};
    const btnsTab = {};
    for (const [id, etiqueta] of [
      ["presencia", "🌊 Presencia"],
      ["gratitud", "🙏 Gratitud"],
      ["ritual", "🌅 Ritual del día"],
    ]) {
      const b = crear("button", { type: "button", textContent: etiqueta });
      b.addEventListener("click", () => {
        pestana = id;
        actualizarTabs();
        if (id === "ritual") pintarRitual();
      });
      btnsTab[id] = b;
      barraTabs.append(b);
      vistas[id] = crear("div");
    }

    // ── Pestaña 1: Presencia, pausa post-Pomodoro y 3 ejercicios guiados ────
    const tarjPausaPomo = crear("div", { className: "tarjeta", hidden: true });
    const tituloPausaPomo = crear("h3", { textContent: "🌿 Pausa consciente post-Pomodoro (5 min)" });
    const textoPausaPomo = crear("p", { className: "nota" });
    const relojPausaPomo = crear("strong", { textContent: "05:00" });
    const filaPausaPomo = crear("div", { className: "fila" });
    const btnIniciarPausa = crear("button", { type: "button", textContent: "▶️ Descanso 5 min" });
    const btnCerrarPausa = crear("button", { type: "button", textContent: "Listo" });
    filaPausaPomo.append(relojPausaPomo, btnIniciarPausa, btnCerrarPausa);
    tarjPausaPomo.append(tituloPausaPomo, textoPausaPomo, filaPausaPomo);

    const tarjResp = crear("div", { className: "tarjeta" });
    tarjResp.append(crear("h3", { textContent: "🌬️ 1. Respiración con olas (1 min)" }));
    const zonaResp = crear("div", { className: "resp-zona" });
    const circuloResp = crear("div", { className: "ola-circulo", textContent: "🌊" });
    const textoFase = crear("strong", { textContent: "Inhala 4s · Sostén 4s · Exhala 6s" });
    const btnResp = crear("button", { type: "button", textContent: "▶️ Empezar respiración" });
    zonaResp.append(circuloResp, textoFase, btnResp);
    tarjResp.append(zonaResp);

    const tarjGuiados = crear("div", { className: "tarjeta" });
    tarjGuiados.append(crear("h3", { textContent: "🧭 2 y 3. Anclaje 5-4-3-2-1 y Escaneo corporal" }));
    const filaEj = crear("div", { className: "fila" });
    const btnAnclaje = crear("button", { type: "button", textContent: "🧭 Anclaje 5-4-3-2-1" });
    const btnEscaneo = crear("button", { type: "button", textContent: "🧘 Escaneo corporal" });
    filaEj.append(btnAnclaje, btnEscaneo);
    const cajaPaso = crear("div", { hidden: true });
    const textoPaso = crear("p", { className: "nota" });
    const filaPaso = crear("div", { className: "fila" });
    const btnSigPaso = crear("button", { type: "button", textContent: "Siguiente paso →" });
    const btnSalirPaso = crear("button", { type: "button", textContent: "Salir" });
    filaPaso.append(btnSigPaso, btnSalirPaso);
    cajaPaso.append(textoPaso, filaPaso);
    tarjGuiados.append(filaEj, cajaPaso);

    const tarjFrases = crear("div", { className: "tarjeta" });
    tarjFrases.append(crear("h3", { textContent: "💙 Guardián de salud mental y aquí y ahora" }));
    const filaFrec = crear("div", { className: "fila" });
    const selectFrec = crear("select");
    selectFrec.setAttribute("aria-label", "Frecuencia de recordatorios de mindfulness");
    for (const [val, txt] of [
      ["10", "Cada 10 minutos"],
      ["15", "Cada 15 minutos"],
      ["20", "Cada 20 minutos"],
      ["30", "Cada 30 minutos"],
      ["45", "Cada 45 minutos"],
      ["60", "Cada 60 minutos"],
      ["0", "Pausados (sólo a mano)"],
    ]) {
      selectFrec.append(new Option(txt, val));
    }
    selectFrec.value = String(frecuenciaMin);
    const btnFraseAhora = crear("button", { type: "button", textContent: "✨ Frase ahora" });
    filaFrec.append(selectFrec, btnFraseAhora);

    const checkAtento = crear("input", { type: "checkbox", checked: Boolean(modoAtento) });
    const labelAtento = crear("label", { className: "nota" });
    labelAtento.style.display = "flex";
    labelAtento.style.alignItems = "center";
    labelAtento.style.gap = "6px";
    labelAtento.append(checkAtento, "Mantener a Sharkie despierto y pendiente de mí (no se duerme solo)");

    const estadoProximo = crear("p", { className: "nota" });
    tarjFrases.append(filaFrec, labelAtento, estadoProximo);
    vistas.presencia.append(tarjPausaPomo, tarjResp, tarjGuiados, tarjFrases);

    // ── Pestaña 2: Diario de gratitud ───────────────────────────────────────
    const formGrat = crear("form", { className: "fila" });
    const inputGrat = crear("input", {
      type: "text",
      placeholder: "Hoy agradezco por…",
      maxLength: 200,
      required: true,
    });
    inputGrat.setAttribute("aria-label", "Agradecimiento de hoy");
    formGrat.append(inputGrat, crear("button", { type: "submit", textContent: "🙏 Guardar" }));
    const filaAccGrat = crear("div", { className: "fila" });
    const btnRecordarGrat = crear("button", { type: "button", textContent: "✨ Leer una gratitud pasada" });
    filaAccGrat.append(btnRecordarGrat);
    const notaGrat = crear("p", { className: "nota" });
    const listaGrat = crear("ul", { className: "lista" });
    vistas.gratitud.append(formGrat, filaAccGrat, notaGrat, listaGrat);

    // ── Pestaña 3: Ritual de inicio y cierre del día ────────────────────────
    const secInicio = crear("section");
    secInicio.append(crear("h3", { textContent: "🌅 Inicio del día · ¿Cómo te sientes hoy?" }));
    const gridAnimo = crear("div", { className: "animo-grid" });
    const consejoAnimo = crear("p", { className: "nota" });
    const formIntencion = crear("form", { className: "fila" });
    const inputIntencion = crear("input", {
      type: "text",
      placeholder: "Tu intención hoy (ej.: avanzar sin prisa)…",
      maxLength: 140,
    });
    inputIntencion.setAttribute("aria-label", "Intención del día");
    formIntencion.append(inputIntencion, crear("button", { type: "submit", textContent: "Guardar" }));

    const secTop3 = crear("div", { className: "bloque-ritual" });
    secTop3.append(crear("h3", { textContent: "⭐ Tus Top 3 prioridades de hoy" }));
    const listaTop3 = crear("ul", { className: "lista" });
    const formTop3 = crear("form", { className: "fila" });
    const inputTop3 = crear("input", {
      type: "text",
      placeholder: "Añadir prioridad al Top 3…",
      maxLength: 140,
    });
    inputTop3.setAttribute("aria-label", "Nueva tarea Top 3");
    formTop3.append(inputTop3, crear("button", { type: "submit", textContent: "⭐ Añadir" }));
    secTop3.append(listaTop3, formTop3);

    const secCierre = crear("section", { className: "bloque-ritual" });
    secCierre.append(crear("h3", { textContent: "🌙 Cierre del día (desconectar en paz)" }));
    const resumenDia = crear("p", { className: "nota" });
    const formCierre = crear("form", { className: "fila" });
    const inputManana = crear("input", {
      type: "text",
      placeholder: "Primer paso para mañana…",
      maxLength: 140,
    });
    inputManana.setAttribute("aria-label", "Primer paso para mañana");
    formCierre.append(inputManana, crear("button", { type: "submit", textContent: "🌙 Cerrar día" }));
    secCierre.append(resumenDia, formCierre);

    secInicio.append(gridAnimo, consejoAnimo, formIntencion);
    vistas.ritual.append(secInicio, secTop3, secCierre);

    panel.cuerpo.append(barraTabs, vistas.presencia, vistas.gratitud, vistas.ritual);

    M.boton({
      etiqueta: "🌊 Calma",
      titulo: "Mindfulness, respiración, gratitud y ritual del día",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden) {
          actualizarTabs();
          pintarGratitudes();
          pintarRitual();
        }
      },
    });

    function ritualHoy() {
      const hoy = reglas.fechaISO(Date.now());
      return rituales[hoy] || { fecha: hoy, animo: null, intencion: "", manana: "" };
    }

    function guardarRitualHoy(cambios) {
      const hoy = reglas.fechaISO(Date.now());
      rituales[hoy] = { ...ritualHoy(), ...cambios, fecha: hoy };
      M.guardar("mindfulness-rituales", rituales);
      pintarRitual();
    }

    function actualizarTabs() {
      for (const id of Object.keys(vistas)) {
        vistas[id].hidden = pestana !== id;
        btnsTab[id].classList.toggle("activo", pestana === id);
      }
    }

    function actualizarEstadoProximo() {
      if (!frecuenciaMin || frecuenciaMin <= 0) {
        estadoProximo.textContent = "Recordatorios automáticos pausados. Usa «✨ Frase ahora» cuando quieras.";
        return;
      }
      if (durmioAMano) {
        estadoProximo.textContent = "Sharkie está durmiendo porque lo pusiste a descansar. Despiértalo para reanudar.";
        return;
      }
      const mins = reglas.minutosRestantes(proximoAvisoMs, Date.now());
      estadoProximo.textContent = `⏰ Próximo mensaje de bienestar en ~${mins} min (respeta tu Pomodoro).`;
    }

    function decirFraseMindfulness(categoria = "todas", conSonido = false) {
      const f = reglas.elegirFrase(categoria, ultimaFrase);
      if (!f) return;
      ultimaFrase = f.texto;
      // Si se quedó dormido solo por inactividad, despierta suavemente para cuidarte.
      if (M.estaDormida() && !durmioAMano) M.despertar({ silencioso: true });
      if (conSonido) M.sonar("toque");
      M.decir(f.texto, { ms: 12000 });
      M.emitir("mindfulness:pausa", f);
    }

    function revisarRecordatorio() {
      if (!frecuenciaMin || frecuenciaMin <= 0) {
        actualizarEstadoProximo();
        return;
      }
      const ahora = Date.now();
      if (!Number.isFinite(proximoAvisoMs)) {
        proximoAvisoMs = ahora + frecuenciaMin * 60 * 1000;
      }
      const concentrada = M.elemento.classList.contains("esta-concentrada");
      if (reglas.debeEmitirRecordatorio({ proximoMs: proximoAvisoMs, ahora, frecuenciaMin, concentrada, durmioAMano })) {
        proximoAvisoMs = ahora + frecuenciaMin * 60 * 1000;
        decirFraseMindfulness("todas", true);
      }
      actualizarEstadoProximo();
    }

    function programarRecordatorio() {
      clearInterval(intervaloRecordatorio);
      intervaloRecordatorio = null;
      if (!frecuenciaMin || frecuenciaMin <= 0) {
        proximoAvisoMs = null;
        actualizarEstadoProximo();
        return;
      }
      proximoAvisoMs = Date.now() + frecuenciaMin * 60 * 1000;
      actualizarEstadoProximo();
      // Revisión cada 15s por hora real (no se atrasa ni se pierde si cambias de app).
      intervaloRecordatorio = setInterval(() => {
        // Si el modo atento está activo y no lo dormiste a mano, evita el sueño automático por inactividad.
        if (modoAtento && !durmioAMano && !M.estaDormida()) {
          try {
            document.dispatchEvent(new Event("pointermove"));
          } catch (e) {}
        }
        revisarRecordatorio();
      }, 15000);
    }

    // Distinguir si la persona pulsó el botón Dormir a mano vs sueño automático por inactividad.
    const barra = document.getElementById("barra");
    if (barra) {
      barra.addEventListener("click", (e) => {
        const btn = e.target && e.target.closest && e.target.closest("button");
        if (btn && /Dormir/i.test(btn.textContent || "")) durmioAMano = true;
      }, true);
    }

    M.en("duerme", () => {
      // Si el modo atento está activo y NO lo dormiste a mano, lo mantenemos despierto y pendiente.
      if (modoAtento && !durmioAMano) {
        setTimeout(() => {
          if (M.estaDormida() && modoAtento && !durmioAMano) {
            M.despertar({ silencioso: true });
          }
        }, 120);
      }
      actualizarEstadoProximo();
    });

    M.en("despierta", () => {
      durmioAMano = false;
      actualizarEstadoProximo();
    });

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) revisarRecordatorio();
    });

    checkAtento.addEventListener("change", () => {
      modoAtento = checkAtento.checked;
      M.guardar("mindfulness-atento", modoAtento);
      if (modoAtento && M.estaDormida()) {
        durmioAMano = false;
        M.despertar({ silencioso: true });
      }
      M.decir(
        modoAtento
          ? "💙 ¡Listo! Me quedo despierto y pendiente de tu bienestar."
          : "Vale, si no me usas un rato tomaré una siesta.",
        { ms: 5000 }
      );
      actualizarEstadoProximo();
    });

    function detenerRespiracion(completada = false) {
      clearInterval(intervaloResp);
      intervaloResp = null;
      segundosResp = 0;
      circuloResp.className = "ola-circulo";
      circuloResp.textContent = "🌊";
      btnResp.textContent = "▶️ Empezar respiración";
      if (completada) {
        textoFase.textContent = "✨ ¡Listo! 1 minuto de calma completado (+2 ✨).";
        M.sonar("fin");
        M.decir("🌊 ¡Qué bien respiraste! Ganaste +2 ✨ para consentir a Sharkie.", { ms: 6000 });
        M.emitir("mindfulness:pausa", { categoria: "presencia" });
        M.emitir("mindfulness:ejercicioFin", { ejercicio: "respiracion" });
      } else {
        textoFase.textContent = "Inhala 4s · Sostén 4s · Exhala 6s";
      }
    }

    function pintarPasoEjercicio() {
      if (!ejercicioActivo) {
        cajaPaso.hidden = true;
        return;
      }
      const paso = reglas.pasoEjercicio(ejercicioActivo.id, ejercicioActivo.indice);
      if (!paso) {
        ejercicioActivo = null;
        cajaPaso.hidden = true;
        return;
      }
      cajaPaso.hidden = false;
      textoPaso.textContent = `${paso.titulo} (${paso.indice + 1}/${paso.total}): ${paso.texto}`;
      btnSigPaso.textContent = paso.esUltimo ? "✅ Terminar ejercicio" : "Siguiente paso →";
      M.decir(paso.texto, { ms: 7000 });
    }

    function iniciarEjercicio(id) {
      ejercicioActivo = { id, indice: 0 };
      M.sonar("toque");
      pintarPasoEjercicio();
    }

    btnAnclaje.addEventListener("click", () => iniciarEjercicio("anclaje"));
    btnEscaneo.addEventListener("click", () => iniciarEjercicio("escaneo"));
    btnSigPaso.addEventListener("click", () => {
      if (!ejercicioActivo) return;
      const paso = reglas.pasoEjercicio(ejercicioActivo.id, ejercicioActivo.indice);
      if (paso && paso.esUltimo) {
        const terminado = ejercicioActivo.id;
        ejercicioActivo = null;
        cajaPaso.hidden = true;
        M.sonar("fin");
        M.decir("✨ ¡Ejercicio completado! Ganaste +2 ✨ para darle un premio a Sharkie.", { ms: 6500 });
        M.emitir("mindfulness:pausa", { categoria: "presencia" });
        M.emitir("mindfulness:ejercicioFin", { ejercicio: terminado });
        return;
      }
      ejercicioActivo.indice++;
      pintarPasoEjercicio();
    });
    btnSalirPaso.addEventListener("click", () => {
      ejercicioActivo = null;
      cajaPaso.hidden = true;
    });

    // ── Pausa consciente automática al terminar cada Pomodoro ───────────────
    function detenerPausaPomodoro(completada = false) {
      clearInterval(intervaloPausa);
      intervaloPausa = null;
      pausaFinMs = null;
      relojPausaPomo.textContent = "05:00";
      btnIniciarPausa.textContent = "▶️ Descanso 5 min";
      if (completada) {
        tarjPausaPomo.hidden = true;
        M.sonar("fin");
        M.decir("🌿 ¡Descanso consciente listo! Vuelve a tu ritmo (+2 ✨).", { ms: 6500 });
        M.emitir("mindfulness:ejercicioFin", { ejercicio: "pausa-pomodoro" });
      }
    }

    function tickPausa() {
      if (!pausaFinMs) return;
      const restante = pausaFinMs - Date.now();
      if (restante <= 0) {
        detenerPausaPomodoro(true);
        return;
      }
      const totalS = Math.ceil(restante / 1000);
      const m = Math.floor(totalS / 60);
      const s = totalS % 60;
      relojPausaPomo.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }

    btnIniciarPausa.addEventListener("click", () => {
      if (intervaloPausa) {
        detenerPausaPomodoro(false);
        return;
      }
      pausaFinMs = Date.now() + 5 * 60 * 1000;
      btnIniciarPausa.textContent = "⏹ Detener pausa";
      tickPausa();
      intervaloPausa = setInterval(tickPausa, 1000);
    });
    btnCerrarPausa.addEventListener("click", () => {
      detenerPausaPomodoro(false);
      tarjPausaPomo.hidden = true;
    });

    M.en("pomodoro:fin", () => {
      const sug = reglas.sugerirPausaPomodoro();
      textoPausaPomo.textContent = `¡Terminaste tu bloque de foco! Tómate 5 min: ${sug}`;
      tarjPausaPomo.hidden = false;
      pestana = "presencia";
      actualizarTabs();
      panel.abrir();
    });

    function tickRespiracion() {
      if (segundosResp >= DURACION_RESP_S) {
        detenerRespiracion(true);
        return;
      }
      const fase = reglas.faseRespiracionEn(segundosResp);
      circuloResp.className = `ola-circulo ${fase.clase}`;
      circuloResp.textContent = String(fase.restante);
      textoFase.textContent = `${fase.nombre} (${fase.restante}s)`;
      segundosResp++;
    }

    btnResp.addEventListener("click", () => {
      if (intervaloResp) {
        detenerRespiracion(false);
        return;
      }
      segundosResp = 0;
      btnResp.textContent = "⏹ Detener";
      M.decir("🌊 Respira al ritmo de la ola: 4s inhala, 4s sostén, 6s exhala.", { ms: 5000 });
      tickRespiracion();
      intervaloResp = setInterval(tickRespiracion, 1000);
    });

    selectFrec.addEventListener("change", () => {
      frecuenciaMin = Number(selectFrec.value) || 0;
      M.guardar("mindfulness-frecuencia", frecuenciaMin);
      programarRecordatorio();
      M.decir(
        frecuenciaMin
          ? `🌊 Perfecto: te recordaré volver al presente cada ${frecuenciaMin} minutos.`
          : "Recordatorios automáticos de calma pausados."
      );
    });

    btnFraseAhora.addEventListener("click", () => {
      M.sonar("toque");
      decirFraseMindfulness("todas");
    });

    function pintarGratitudes() {
      const hoy = reglas.gratitudesDeHoy(gratitudes, Date.now());
      notaGrat.textContent = hoy.length
        ? `Hoy llevas ${hoy.length} ${hoy.length === 1 ? "agradecimiento" : "agradecimientos"} (${gratitudes.length} en total).`
        : `Aún no anotas un agradecimiento hoy (${gratitudes.length} guardados en tu diario).`;
      listaGrat.replaceChildren();
      if (!gratitudes.length) {
        listaGrat.append(crear("li", { className: "nota", textContent: "Escribe algo pequeño que agradezcas hoy." }));
        return;
      }
      for (const g of gratitudes.slice(0, 20)) {
        const li = crear("li");
        li.append(crear("span", { textContent: `${g.fecha} · ${g.texto}` }));
        const q = crear("button", { type: "button", textContent: "✕", title: "Borrar" });
        q.addEventListener("click", () => {
          gratitudes = gratitudes.filter((x) => x.id !== g.id);
          M.guardar("mindfulness-gratitudes", gratitudes);
          pintarGratitudes();
        });
        li.append(q);
        listaGrat.append(li);
      }
    }

    formGrat.addEventListener("submit", (e) => {
      e.preventDefault();
      const nueva = reglas.crearGratitud(inputGrat.value, Date.now());
      if (!nueva) return;
      gratitudes = [nueva, ...gratitudes].slice(0, 100);
      M.guardar("mindfulness-gratitudes", gratitudes);
      inputGrat.value = "";
      pintarGratitudes();
      M.sonar("fin");
      M.decir("🙏 ¡Qué bonito agradecer! Lo guardé en tu diario de gratitud.", { ms: 5000 });
      M.emitir("mindfulness:gratitud", nueva);
    });

    btnRecordarGrat.addEventListener("click", () => {
      const g = reglas.gratitudAleatoria(gratitudes);
      if (!g) {
        M.decir("Todavía no tienes gratitudes guardadas. Escribe la primera hoy.");
        return;
      }
      M.decir(`🙏 El ${g.fecha} agradeciste: «${g.texto}»`, { ms: 9000 });
      M.emitir("mindfulness:gratitud", g);
    });

    function pintarRitual() {
      const r = ritualHoy();
      gridAnimo.replaceChildren();
      for (const est of reglas.ESTADOS_ANIMO) {
        const b = crear("button", {
          type: "button",
          textContent: `${est.icono} ${est.etiqueta}`,
          className: r.animo === est.id ? "activo" : "",
        });
        b.addEventListener("click", () => {
          guardarRitualHoy({ animo: est.id });
          M.sonar("toque");
          M.decir(`${est.icono} ${est.consejo}`, { ms: 7500 });
        });
        gridAnimo.append(b);
      }
      const actual = reglas.estadoPorId(r.animo);
      consejoAnimo.textContent = actual
        ? `${actual.icono} ${actual.consejo}`
        : "Elige cómo llegas hoy para que Sharkie te acompañe mejor.";
      if (document.activeElement !== inputIntencion) inputIntencion.value = r.intencion || "";
      if (document.activeElement !== inputManana) inputManana.value = r.manana || "";

      // Leer Top 3 directamente desde el Checklist
      const tareas = Array.isArray(M.leer("checklist", [])) ? M.leer("checklist", []) : [];
      const top3 = tareas.filter((t) => t && t.top3);
      listaTop3.replaceChildren();
      if (!top3.length) {
        listaTop3.append(crear("li", { className: "nota", textContent: "Aún no marcas prioridades ⭐ Top 3. Añade una aquí o pulsa ⭐ en Checklist." }));
      } else {
        for (const t of top3) {
          const li = crear("li");
          li.append(crear("span", { textContent: `${t.hecha ? "✅" : "⭐"} ${t.texto}` }));
          listaTop3.append(li);
        }
      }
      const hechas = tareas.filter((t) => t && t.hecha).length;
      resumenDia.textContent = tareas.length
        ? `Hoy llevas ${hechas} de ${tareas.length} tareas tachadas y ${reglas.gratitudesDeHoy(gratitudes).length} agradecimientos.`
        : "Cuando cierres tu jornada, anota el primer paso de mañana para desconectar la mente.";
    }

    formIntencion.addEventListener("submit", (e) => {
      e.preventDefault();
      const txt = inputIntencion.value.trim();
      guardarRitualHoy({ intencion: txt });
      if (txt) M.decir(`🌅 Intención de hoy guardada: «${txt}»`, { ms: 5000 });
    });

    formTop3.addEventListener("submit", (e) => {
      e.preventDefault();
      const txt = inputTop3.value.trim();
      if (!txt) return;
      inputTop3.value = "";
      M.emitir("checklist:agregarTop3", { texto: txt });
    });

    formCierre.addEventListener("submit", (e) => {
      e.preventDefault();
      const paso = inputManana.value.trim();
      if (!paso) return;
      guardarRitualHoy({ manana: paso });
      M.emitir("checklist:agregar", { texto: `Mañana: ${paso}`, prioridad: "normal" });
      M.sonar("fin");
      M.decir("🌙 ¡Jornada cerrada! Ya dejé anotado tu primer paso de mañana. Descansa en paz.", { ms: 7500 });
    });

    M.en("checklist:actualizado", pintarRitual);

    actualizarTabs();
    pintarGratitudes();
    pintarRitual();
    programarRecordatorio();
  },
});
