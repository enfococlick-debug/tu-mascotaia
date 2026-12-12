/*
 * Clima y pronóstico de lluvia · Área Metropolitana de Medellín (Valle de Aburrá).
 *
 * - Usa la API pública de Open-Meteo (modelo ECMWF/best_match, sin clave y con
 *   datos en tiempo real + pronóstico hora a hora en zona America/Bogota).
 * - Incluye los 10 municipios del Valle de Aburrá, opción de GPS tras tu clic y
 *   acceso directo al radar Doppler en vivo del SIATA (geoportal.siata.gov.co).
 * - Actualiza cada 10 minutos y avisa a Sharkie si viene lluvia (¡ojo con la moto!).
 */
Mascota.agregarFuncion({
  nombre: "clima",

  reglas: {
    API: "https://api.open-meteo.com/v1/forecast",
    SIATA_URL: "https://geoportal.siata.gov.co",

    MUNICIPIOS: [
      { id: "medellin", nombre: "Medellín", lat: 6.2442, lon: -75.5812 },
      { id: "envigado", nombre: "Envigado", lat: 6.1759, lon: -75.5917 },
      { id: "sabaneta", nombre: "Sabaneta", lat: 6.1515, lon: -75.6166 },
      { id: "itagui", nombre: "Itagüí", lat: 6.1846, lon: -75.5991 },
      { id: "bello", nombre: "Bello", lat: 6.3373, lon: -75.5579 },
      { id: "la-estrella", nombre: "La Estrella", lat: 6.1577, lon: -75.6431 },
      { id: "caldas", nombre: "Caldas", lat: 6.0911, lon: -75.6357 },
      { id: "copacabana", nombre: "Copacabana", lat: 6.3463, lon: -75.5089 },
      { id: "girardota", nombre: "Girardota", lat: 6.3775, lon: -75.4480 },
      { id: "barbosa", nombre: "Barbosa", lat: 6.4381, lon: -75.3314 },
    ],

    municipioPorId(id) {
      return this.MUNICIPIOS.find((m) => m.id === id) || this.MUNICIPIOS[0];
    },

    urlPronostico({ lat, lon }) {
      const pares = [
        ["latitude", lat],
        ["longitude", lon],
        ["current", "temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m"],
        ["hourly", "temperature_2m,precipitation_probability,precipitation,rain,weather_code"],
        ["forecast_days", "2"],
        ["timezone", "America/Bogota"],
      ];
      return `${this.API}?${pares.map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&")}`;
    },

    describirCodigo(codigo) {
      const c = Number(codigo);
      if (c === 0) return { icono: "☀️", texto: "Despejado", esLluvia: false };
      if (c === 1) return { icono: "🌤️", texto: "Mayormente despejado", esLluvia: false };
      if (c === 2) return { icono: "⛅", texto: "Parcialmente nublado", esLluvia: false };
      if (c === 3) return { icono: "☁️", texto: "Nublado", esLluvia: false };
      if (c === 45 || c === 48) return { icono: "🌫️", texto: "Neblina", esLluvia: false };
      if (c >= 51 && c <= 57) return { icono: "🌦️", texto: "Llovizna", esLluvia: true };
      if (c >= 61 && c <= 65) return { icono: "🌧️", texto: c === 65 ? "Lluvia fuerte" : "Lluvia", esLluvia: true };
      if (c >= 80 && c <= 82) return { icono: "🌦️", texto: c === 82 ? "Aguacero fuerte" : "Chubascos", esLluvia: true };
      if (c >= 95 && c <= 99) return { icono: "⛈️", texto: "Tormenta eléctrica", esLluvia: true };
      return { icono: "🌤️", texto: "Variable", esLluvia: false };
    },

    horaCorta(iso) {
      const m = /T(\d{2}:\d{2})/.exec(String(iso || ""));
      return m ? m[1] : String(iso || "");
    },

    procesarPronostico(datos, cantidadHoras = 12) {
      if (!datos || !datos.current || !datos.hourly || !Array.isArray(datos.hourly.time)) return null;
      const cur = datos.current;
      const h = datos.hourly;
      const estado = this.describirCodigo(cur.weather_code);
      const lluviaMm = Number(cur.precipitation ?? cur.rain ?? 0) || 0;

      // Empezar desde la hora actual reportada por la API (America/Bogota).
      const prefijoHoraActual = String(cur.time || "").slice(0, 13);
      let inicio = h.time.findIndex((t) => String(t).slice(0, 13) >= prefijoHoraActual);
      if (inicio < 0) inicio = 0;

      const horas = [];
      for (let i = inicio; i < h.time.length && horas.length < cantidadHoras; i++) {
        const info = this.describirCodigo(h.weather_code && h.weather_code[i]);
        const prob = Math.max(0, Math.min(100, Math.round(Number(h.precipitation_probability && h.precipitation_probability[i]) || 0)));
        const mm = Number((h.precipitation && h.precipitation[i]) ?? (h.rain && h.rain[i]) ?? 0) || 0;
        const temp = Math.round(Number(h.temperature_2m && h.temperature_2m[i]) || 0);
        horas.push({
          iso: h.time[i],
          hora: this.horaCorta(h.time[i]),
          temp,
          prob,
          mm: Math.round(mm * 10) / 10,
          icono: info.icono,
          texto: info.texto,
          esLluvia: info.esLluvia || mm >= 0.2 || prob >= 50,
        });
      }

      const llueveAhora = lluviaMm >= 0.1 || estado.esLluvia;
      const proxima = horas.find((x, idx) => idx > 0 && (x.prob >= 45 || x.mm >= 0.3 || x.esLluvia)) || null;

      let resumenLluvia;
      if (llueveAhora) {
        resumenLluvia = {
          nivel: "lluvia",
          mensaje: `🌧️ Lloviendo ahora (${Math.round(lluviaMm * 10) / 10} mm/h). ¡Lleva impermeable en la moto!`,
        };
      } else if (proxima) {
        resumenLluvia = {
          nivel: "aviso",
          mensaje: `🌦️ Posible lluvia hacia las ${proxima.hora} (${proxima.prob}% · ${proxima.mm} mm).`,
        };
      } else {
        resumenLluvia = {
          nivel: "seco",
          mensaje: "☀️ Sin lluvia prevista en las próximas horas. ¡Buen clima para rodar!",
        };
      }

      return {
        actual: {
          hora: this.horaCorta(cur.time),
          temp: Math.round(Number(cur.temperature_2m) || 0),
          sensacion: Math.round(Number(cur.apparent_temperature) || 0),
          humedad: Math.round(Number(cur.relative_humidity_2m) || 0),
          viento: Math.round(Number(cur.wind_speed_10m) || 0),
          lluviaMm: Math.round(lluviaMm * 10) / 10,
          icono: estado.icono,
          texto: estado.texto,
          llueveAhora,
        },
        horas,
        proximaLluvia: proxima,
        resumenLluvia,
      };
    },
  },

  iniciar(M, reglas) {
    let seleccion = M.leer("clima-ubicacion", null) || reglas.municipioPorId("medellin");
    let ultimoPronostico = null;
    let cargando = false;

    const estilo = document.createElement("style");
    estilo.textContent = `
      .clima .nota { font-size: .84rem; color: var(--tinta-suave); margin: .35rem 0; }
      .clima .fila { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: .4rem; align-items: center; }
      .clima select {
        flex: 1; min-width: 130px; font: inherit; padding: .4em .7em; border-radius: 12px;
        border: 2px solid var(--borde); background: var(--superficie); color: var(--tinta);
      }
      .clima .tarjeta {
        border: 2px solid var(--borde); border-radius: 14px; padding: .65rem .8rem;
        margin-top: .55rem; background: var(--fondo);
      }
      .clima .ahora { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
      .clima .temp { font-size: 1.85rem; font-weight: 800; line-height: 1.1; }
      .clima .datos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px 10px; font-size: .84rem; margin-top: .45rem; }
      .clima .alerta {
        margin-top: .5rem; padding: .45rem .65rem; border-radius: 12px; font-size: .88rem;
        border: 2px solid var(--borde); background: var(--superficie);
      }
      .clima .alerta.lluvia { border-color: var(--alerta); }
      .clima .alerta.aviso { border-color: var(--acento); }
      .clima .horas {
        list-style: none; padding: 0; margin: .55rem 0 0; max-height: 220px; overflow: auto;
        display: flex; flex-direction: column; gap: .32rem;
      }
      .clima .horas li {
        display: grid; grid-template-columns: 46px 26px 40px 1fr 48px; align-items: center; gap: 6px;
        font-size: .85rem; padding: .28rem .45rem; border-radius: 10px; background: var(--fondo);
        font-variant-numeric: tabular-nums;
      }
      .clima .barra-lluvia {
        height: 8px; border-radius: 999px; background: rgba(127, 150, 170, 0.25); overflow: hidden;
      }
      .clima .barra-lluvia > span {
        display: block; height: 100%; border-radius: 999px; background: #3b82f6;
      }
      .clima .radar-link {
        display: inline-block; margin-top: .55rem; text-decoration: none; font-weight: 700;
        color: var(--acento); font-size: .9rem;
      }
      .clima .radar-link:hover { text-decoration: underline; }
    `;
    document.head.append(estilo);

    const crear = (tag, props = {}) => Object.assign(document.createElement(tag), props);
    const panel = M.panel("Clima · Valle de Aburrá");
    panel.cuerpo.classList.add("clima");

    const selectMun = crear("select");
    selectMun.setAttribute("aria-label", "Municipio del Área Metropolitana de Medellín");
    for (const m of reglas.MUNICIPIOS) selectMun.append(new Option(m.nombre, m.id));
    if (seleccion && seleccion.id && reglas.MUNICIPIOS.some((m) => m.id === seleccion.id)) {
      selectMun.value = seleccion.id;
    }

    const btnGps = crear("button", { type: "button", textContent: "📍 GPS", title: "Usar mi ubicación actual" });
    const btnRefrescar = crear("button", { type: "button", textContent: "🔄", title: "Actualizar ahora" });
    const filaTop = crear("div", { className: "fila" });
    filaTop.append(selectMun, btnGps, btnRefrescar);

    const estadoCarga = crear("p", { className: "nota", textContent: "Consultando clima en tiempo real…" });
    const tarjeta = crear("div", { className: "tarjeta", hidden: true });
    const alertaLluvia = crear("div", { className: "alerta", hidden: true });
    const tituloHoras = crear("p", { className: "nota", textContent: "Pronóstico de lluvia hora a hora (próximas 12 h):", hidden: true });
    const listaHoras = crear("ul", { className: "horas" });

    const enlaceSiata = crear("a", {
      className: "radar-link",
      href: reglas.SIATA_URL,
      target: "_blank",
      rel: "noopener",
      textContent: "📡 Abrir radar Doppler en vivo del SIATA →",
    });
    const notaFuente = crear("p", {
      className: "nota",
      textContent: "Pronóstico por horas vía Open-Meteo (ECMWF) · Para lluvia exacta calle por calle usa el radar en vivo del SIATA.",
    });

    panel.cuerpo.append(filaTop, estadoCarga, tarjeta, alertaLluvia, tituloHoras, listaHoras, enlaceSiata, notaFuente);

    const botonBarra = M.boton({
      etiqueta: "🌦️ Clima",
      titulo: "Clima y lluvia por horas en Medellín",
      alPulsar: () => {
        panel.alternar();
        if (!panel.elemento.hidden && !ultimoPronostico) actualizar(true);
      },
    });

    function pintar(pronostico) {
      ultimoPronostico = pronostico;
      const a = pronostico.actual;
      botonBarra.textContent = `${a.icono} ${a.temp}°C`;
      estadoCarga.textContent = `${seleccion.nombre} · Actualizado ${a.hora} (hora Colombia)`;

      tarjeta.replaceChildren();
      const filaAhora = crear("div", { className: "ahora" });
      const izq = crear("div");
      izq.append(
        crear("div", { className: "temp", textContent: `${a.icono} ${a.temp}°C` }),
        crear("div", { className: "nota", textContent: `${a.texto} · Sensación ${a.sensacion}°C` })
      );
      filaAhora.append(izq);

      const datos = crear("div", { className: "datos" });
      datos.append(
        crear("span", { textContent: `💧 Lluvia: ${a.lluviaMm} mm/h` }),
        crear("span", { textContent: `💦 Humedad: ${a.humedad}%` }),
        crear("span", { textContent: `💨 Viento: ${a.viento} km/h` }),
        crear("span", { textContent: `📍 ${seleccion.nombre}` })
      );
      tarjeta.append(filaAhora, datos);
      tarjeta.hidden = false;

      alertaLluvia.className = `alerta ${pronostico.resumenLluvia.nivel}`;
      alertaLluvia.textContent = pronostico.resumenLluvia.mensaje;
      alertaLluvia.hidden = false;

      tituloHoras.hidden = false;
      listaHoras.replaceChildren();
      for (const h of pronostico.horas) {
        const li = crear("li");
        const barra = crear("div", { className: "barra-lluvia", title: `${h.prob}% · ${h.mm} mm` });
        const relleno = crear("span");
        relleno.style.width = `${Math.max(h.prob, h.mm > 0 ? 15 : 0)}%`;
        barra.append(relleno);
        li.append(
          crear("strong", { textContent: h.hora }),
          crear("span", { textContent: h.icono, title: h.texto }),
          crear("span", { textContent: `${h.temp}°` }),
          barra,
          crear("span", { textContent: h.mm > 0 ? `${h.prob}% ${h.mm}mm` : `${h.prob}%` })
        );
        listaHoras.append(li);
      }

      M.emitir("clima:actualizado", {
        municipio: seleccion.nombre,
        temp: a.temp,
        llueveAhora: a.llueveAhora,
        resumen: pronostico.resumenLluvia.mensaje,
      });
    }

    async function actualizar(anunciar = false) {
      if (cargando) return;
      cargando = true;
      btnRefrescar.disabled = true;
      estadoCarga.textContent = `Actualizando clima de ${seleccion.nombre}…`;
      try {
        const res = await fetch(reglas.urlPronostico(seleccion));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const datos = await res.json();
        const pronostico = reglas.procesarPronostico(datos, 12);
        if (!pronostico) throw new Error("Respuesta incompleta");
        pintar(pronostico);
        if (anunciar) {
          M.decir(`${pronostico.actual.icono} ${seleccion.nombre}: ${pronostico.actual.temp}°C. ${pronostico.resumenLluvia.mensaje}`, { ms: 7000 });
        }
      } catch (e) {
        estadoCarga.textContent = "No pude consultar el clima ahora. Revisa tu conexión e intenta de nuevo.";
        if (anunciar) M.decir("No pude consultar el clima ahora. Revisa tu internet.");
      } finally {
        cargando = false;
        btnRefrescar.disabled = false;
      }
    }

    selectMun.addEventListener("change", () => {
      seleccion = reglas.municipioPorId(selectMun.value);
      M.guardar("clima-ubicacion", seleccion);
      actualizar(true);
    });

    btnRefrescar.addEventListener("click", () => actualizar(true));

    btnGps.addEventListener("click", () => {
      if (!navigator.geolocation) {
        M.decir("Tu navegador no soporta ubicación GPS. Elige tu municipio en la lista.");
        return;
      }
      estadoCarga.textContent = "Buscando tu ubicación…";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          seleccion = {
            id: "gps",
            nombre: "Mi ubicación",
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
          };
          M.guardar("clima-ubicacion", seleccion);
          actualizar(true);
        },
        () => {
          estadoCarga.textContent = "No se concedió permiso de ubicación. Elige tu municipio en la lista.";
          M.decir("Sin permiso de GPS, pero puedes elegir tu municipio en la lista.");
        },
        { timeout: 8000 }
      );
    });

    // Consulta inicial silenciosa y refresco cada 10 minutos.
    actualizar(false);
    setInterval(() => {
      if (!document.hidden || document.body.classList.contains("mascota-flotando")) actualizar(false);
    }, 10 * 60 * 1000);
  },
});
