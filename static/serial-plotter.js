/* ══════════════════════════════════════════════════════════════
   serial-plotter.js — Pestañas «📈 Gráfica» y «🗂️ Datos» del
   Monitor Serial (serial-monitor.js).

   Cada renglón que llega con la forma  nombre=valor  (o nombre: valor,
   con unidad opcional, varios separados por coma, punto y coma o
   tabulador) se convierte en un punto de la serie «nombre». El bloque
   «📈 graficar» (bloques_basicos.js) imprime justo ese formato.

   API:  SerialPlotter.linea(texto)  ← la llama SerialMonitor.feed()
         SerialPlotter.limpiar()
   Agregar este <script> DESPUÉS de serial-monitor.js.
══════════════════════════════════════════════════════════════ */
var SerialPlotter = (() => {
  "use strict";

  const COLORES = ["#00e676", "#ffb300", "#29b6f6", "#ff5252", "#d670d6", "#ffee58", "#26c6da", "#ff8a65"];
  const MAX_PUNTOS = 20000;           // por serie; los más viejos se descartan
  const NUM = "-?\\d+(?:\\.\\d+)?(?:[eE][-+]?\\d+)?";
  const PAR = new RegExp("^\\s*([A-Za-z_][\\w ]{0,30}?)\\s*[=:]\\s*(" + NUM + ")\\s*(?:[%°A-Za-z/]{1,6})?\\s*$");

  const series = new Map();          // nombre → {color, pts:[[t,v]], min, max, suma, n, ultimo, visible}
  const filas = [];                  // para el CSV: [t, {nombre: valor}]
  let t0 = null;
  let pausado = false;
  let ventana = 30;                  // segundos visibles (0 = todo)
  let yAuto = true, yMin = 0, yMax = 100;
  let pestana = "texto";
  let pendiente = false;

  /* ── Lectura de renglones ─────────────────────────────────── */
  function pares(texto) {
    let trozos = texto.split(/[,;\t]/);
    // «a=1 b=2» sin comas: separa por espacios si hay varios "=".
    if (trozos.length === 1 && (texto.match(/=/g) || []).length > 1) trozos = texto.trim().split(/\s+/);
    const res = [];
    for (const t of trozos) {
      if (!t.trim()) continue;
      const m = PAR.exec(t);
      if (!m) return null;           // si un trozo no es nombre=valor, el renglón no se grafica
      res.push([m[1].trim(), parseFloat(m[2])]);
    }
    return res.length ? res : null;
  }

  // Todos los renglones, para el filtro y «descargar .txt».
  const registro = [];
  const MAX_REGISTRO = 20000;
  let filtro = "";

  function linea(texto) {
    const hora = new Date().toLocaleTimeString();
    registro.push([hora, String(texto)]);
    if (registro.length > MAX_REGISTRO) registro.splice(0, registro.length - MAX_REGISTRO);
    if (filtro && String(texto).toLowerCase().includes(filtro)) agregarFiltrado(hora, String(texto));
    const lista = pares(String(texto));
    if (!lista) return false;
    const ahora = performance.now() / 1000;
    if (t0 === null) t0 = ahora;
    const t = ahora - t0;
    const fila = {};
    for (const [nombre, v] of lista) {
      let s = series.get(nombre);
      if (!s) {
        s = { color: COLORES[series.size % COLORES.length], pts: [], min: v, max: v, suma: 0, n: 0, ultimo: v, visible: true };
        series.set(nombre, s);
        armarLeyenda();
      }
      s.pts.push([t, v]);
      if (s.pts.length > MAX_PUNTOS) s.pts.splice(0, s.pts.length - MAX_PUNTOS);
      s.min = Math.min(s.min, v); s.max = Math.max(s.max, v);
      s.suma += v; s.n++; s.ultimo = v; s.tUltimo = t;
      fila[nombre] = v;
    }
    // Renglones que llegan casi juntos (≤ 50 ms) van en el mismo renglón del CSV.
    const previa = filas[filas.length - 1];
    if (previa && t - previa[0] <= 0.05 && Object.keys(fila).every((k) => !(k in previa[1]))) Object.assign(previa[1], fila);
    else filas.push([t, fila]);
    if (filas.length > MAX_PUNTOS * 2) filas.splice(0, filas.length - MAX_PUNTOS * 2);
    pedirDibujo();
    return true;
  }

  function limpiar() {
    series.clear(); filas.length = 0; t0 = null;
    armarLeyenda(); pedirDibujo();
  }

  /* ── HTML ─────────────────────────────────────────────────── */
  function montar() {
    const modal = document.getElementById("serialMonitorModal");
    const titulo = document.getElementById("smTitleBar");
    if (!modal || !titulo || document.getElementById("smTabs")) return !!document.getElementById("smTabs");
    titulo.insertAdjacentHTML("afterend", `
      <div id="smTabs" role="tablist">
        <button type="button" class="sm-tab sm-tab-on" data-tab="texto">📝 Texto</button>
        <button type="button" class="sm-tab" data-tab="grafica">📈 Gráfica</button>
        <button type="button" class="sm-tab" data-tab="datos">🗂️ Datos</button>
        <span class="sm-tools">
          <input type="search" id="smFilter" placeholder="🔍 filtrar" title="Muestra solo los renglones que contienen este texto" spellcheck="false">
          <button type="button" id="smDownloadTxt" title="Descargar todo lo que salió en el monitor (.txt)">💾</button>
          <button type="button" id="smRestartMp" title="Reiniciar MicroPython (Ctrl+D): borra lo que estaba corriendo y vuelve a arrancar">🔄</button>
          <button type="button" id="smBoardInfo" title="Información de la placa: modelo, versión de MicroPython, memoria y espacio libre">ℹ️</button>
        </span>
      </div>`);
    document.getElementById("smMinBtn").insertAdjacentHTML("beforebegin",
      '<button class="sm-title-btn" id="smMaxBtn" title="Maximizar">⛶</button>');
    document.getElementById("smTerminalWrapper").insertAdjacentHTML("afterend",
      '<div id="smFilterPanel" hidden><div id="smFilterList"></div></div>');
    modal.insertAdjacentHTML("beforeend", `
      <div id="smPlotPanel" class="sm-panel">
        <div class="sm-plot-bar">
          <button type="button" id="smPlotPause" title="Detener o seguir la gráfica (los datos se siguen guardando)">⏸ Pausar</button>
          <select id="smPlotWindow" class="sm-toolbar-select" title="Cuánto tiempo se ve">
            <option value="10">10 s</option><option value="30" selected>30 s</option>
            <option value="60">1 min</option><option value="300">5 min</option><option value="0">Todo</option>
          </select>
          <label class="sm-toolbar-check-label" title="La escala vertical se ajusta sola"><input type="checkbox" id="smPlotYAuto" checked> Escala auto</label>
          <span id="smPlotYBox" hidden>
            <input type="number" id="smPlotYMin" value="0" title="Y mínima"> a <input type="number" id="smPlotYMax" value="100" title="Y máxima">
          </span>
          <button type="button" id="smPlotCsv" title="Descargar todos los datos para abrirlos en Excel">💾 CSV</button>
          <button type="button" id="smPlotClear" title="Borrar la gráfica y los datos">🗑</button>
        </div>
        <div id="smPlotCanvasWrap"><canvas id="smPlotCanvas"></canvas>
          <div id="smPlotEmpty" class="sm-empty">Imprime renglones como <b>temperatura=25.3</b><br>o usa el bloque <b>📈 graficar</b> (en Textos).</div>
        </div>
        <div id="smPlotLegend"></div>
      </div>
      <div id="smDataPanel" class="sm-panel">
        <div id="smDataCards"></div>
        <div id="smDataEmpty" class="sm-empty">Aquí aparece el último valor de cada dato.<br>Imprime <b>nombre=valor</b> o usa el bloque <b>📈 graficar</b>.</div>
      </div>`);

    document.getElementById("smTabs").addEventListener("click", (e) => {
      const b = e.target.closest(".sm-tab");
      if (b) mostrar(b.dataset.tab);
    });
    document.getElementById("smPlotPause").addEventListener("click", (e) => {
      pausado = !pausado;
      e.target.textContent = pausado ? "▶ Seguir" : "⏸ Pausar";
      pedirDibujo();
    });
    document.getElementById("smPlotWindow").addEventListener("change", (e) => { ventana = Number(e.target.value); pedirDibujo(); });
    document.getElementById("smPlotYAuto").addEventListener("change", (e) => {
      yAuto = e.target.checked;
      document.getElementById("smPlotYBox").hidden = yAuto;
      pedirDibujo();
    });
    ["smPlotYMin", "smPlotYMax"].forEach((id) => document.getElementById(id).addEventListener("input", () => {
      const a = parseFloat(document.getElementById("smPlotYMin").value), b = parseFloat(document.getElementById("smPlotYMax").value);
      if (!isNaN(a) && !isNaN(b) && b > a) { yMin = a; yMax = b; pedirDibujo(); }
    }));
    document.getElementById("smPlotCsv").addEventListener("click", descargarCsv);
    document.getElementById("smPlotClear").addEventListener("click", limpiar);
    document.getElementById("smPlotLegend").addEventListener("click", (e) => {
      const it = e.target.closest("[data-serie]");
      if (!it) return;
      const s = series.get(it.dataset.serie);
      if (s) { s.visible = !s.visible; armarLeyenda(); pedirDibujo(); }
    });
    document.getElementById("smFilter").addEventListener("input", (e) => aplicarFiltro(e.target.value));
    document.getElementById("smDownloadTxt").addEventListener("click", descargarTxt);
    document.getElementById("smRestartMp").addEventListener("click", reiniciarMicroPython);
    document.getElementById("smBoardInfo").addEventListener("click", infoPlaca);
    // Al minimizar, primero se quita el maximizado (en captura: antes que serial-monitor.js).
    document.getElementById("smMinBtn").addEventListener("click", () => {
      document.getElementById("serialMonitorModal").classList.remove("sm-max");
      document.getElementById("smMaxBtn").title = "Maximizar";
    }, true);
    document.getElementById("smMaxBtn").addEventListener("click", () => {
      const m = document.getElementById("serialMonitorModal");
      const max = m.classList.toggle("sm-max");
      document.getElementById("smMaxBtn").title = max ? "Restaurar tamaño" : "Maximizar";
      setTimeout(() => { if (window.SerialMonitor) SerialMonitor.fitTerminal(); pedirDibujo(); }, 60);
    });
    new ResizeObserver(() => pedirDibujo()).observe(document.getElementById("smPlotCanvasWrap"));
    setInterval(() => { if (pestana === "datos") dibujarDatos(); }, 1000);
    return true;
  }

  function mostrar(tab) {
    pestana = tab;
    const modal = document.getElementById("serialMonitorModal");
    modal.dataset.smTab = tab;
    document.querySelectorAll("#smTabs .sm-tab").forEach((b) => b.classList.toggle("sm-tab-on", b.dataset.tab === tab));
    if (tab === "texto" && window.SerialMonitor) setTimeout(() => SerialMonitor.fitTerminal(), 30);
    pedirDibujo();
  }

  /* ── Dibujo ───────────────────────────────────────────────── */
  function pedirDibujo() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      if (pestana === "grafica") { if (!pausado) dibujarGrafica(); actualizarLeyenda(); }
      else if (pestana === "datos") dibujarDatos();
    });
  }

  function pasoRedondo(crudo) {
    const mag = Math.pow(10, Math.floor(Math.log10(crudo)));
    const r = crudo / mag;
    return (r <= 1 ? 1 : r <= 2 ? 2 : r <= 5 ? 5 : 10) * mag;
  }

  function formato(v) {
    const a = Math.abs(v);
    if (a !== 0 && (a >= 100000 || a < 0.001)) return v.toExponential(2);
    return String(Math.round(v * 100) / 100);
  }

  function dibujarGrafica() {
    const cv = document.getElementById("smPlotCanvas"), wrap = document.getElementById("smPlotCanvasWrap");
    if (!cv || !wrap) return;
    document.getElementById("smPlotEmpty").hidden = series.size > 0;
    const dpr = window.devicePixelRatio || 1, W = wrap.clientWidth, H = wrap.clientHeight;
    if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + "px"; cv.style.height = H + "px";
    }
    const c = cv.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    if (!series.size) return;

    // Rango de tiempo y de valores visibles.
    let tFin = 0;
    series.forEach((s) => { if (s.pts.length) tFin = Math.max(tFin, s.pts[s.pts.length - 1][0]); });
    // Al principio la ventana crece con los datos (mínimo 5 s) hasta llegar a la elegida.
    const tSpan = ventana ? Math.min(ventana, Math.max(tFin, 5)) : Math.max(tFin, 5);
    const tIni = Math.max(0, tFin - tSpan);
    let lo = Infinity, hi = -Infinity;
    if (yAuto) {
      series.forEach((s) => {
        if (!s.visible) return;
        for (let i = s.pts.length - 1; i >= 0 && s.pts[i][0] >= tIni; i--) { lo = Math.min(lo, s.pts[i][1]); hi = Math.max(hi, s.pts[i][1]); }
      });
      if (lo === Infinity) { lo = 0; hi = 1; }
      if (lo === hi) { lo -= 1; hi += 1; }
      // Extremos redondos (1, 2 o 5 × 10ⁿ) para que las rayas tengan números limpios.
      const paso = pasoRedondo((hi - lo) / 4);
      lo = Math.floor(lo / paso) * paso; hi = Math.ceil(hi / paso) * paso;
      if (hi - lo < paso * 2) hi = lo + paso * 2;
    } else { lo = yMin; hi = yMax; }

    const izq = 46, der = 8, arr = 8, aba = 20, w = W - izq - der, h = H - arr - aba;
    const X = (t) => izq + (t - tIni) / tSpan * w;
    const Y = (v) => arr + (hi - v) / (hi - lo) * h;

    // Cuadrícula y números.
    c.font = "10px Consolas, monospace";
    c.strokeStyle = "#1e2a5a"; c.fillStyle = "#6878c0"; c.lineWidth = 1;
    c.textAlign = "right"; c.textBaseline = "middle";
    const pasoY = yAuto ? pasoRedondo((hi - lo) / 4) : (hi - lo) / 4;
    for (let v = lo, k = 0; v <= hi + pasoY / 1000 && k < 12; v += pasoY, k++) {
      const y = Math.round(Y(v)) + 0.5;
      c.beginPath(); c.moveTo(izq, y); c.lineTo(W - der, y); c.stroke();
      c.fillText(formato(Math.round(v / pasoY) * pasoY), izq - 4, y);
    }
    c.textAlign = "center"; c.textBaseline = "top";
    for (let i = 0; i <= 4; i++) {
      const t = tIni + tSpan * i / 4, x = Math.round(X(t)) + 0.5;
      c.beginPath(); c.moveTo(x, arr); c.lineTo(x, arr + h); c.stroke();
      c.fillText(formato(t) + " s", Math.min(Math.max(x, izq + 14), W - der - 14), arr + h + 4);
    }

    // Líneas.
    c.save();
    c.beginPath(); c.rect(izq, arr, w, h); c.clip();
    c.lineWidth = 2; c.lineJoin = "round";
    series.forEach((s) => {
      if (!s.visible || !s.pts.length) return;
      c.strokeStyle = s.color; c.beginPath();
      let i = s.pts.length - 1;
      while (i > 0 && s.pts[i - 1][0] >= tIni) i--;
      if (i > 0) i--;                // un punto antes para que la línea entre desde la orilla
      // Con muchos puntos, se dibuja uno por píxel.
      const paso = Math.max(1, Math.floor((s.pts.length - i) / (w * 2)));
      c.moveTo(X(s.pts[i][0]), Y(s.pts[i][1]));
      for (let k = i + 1; k < s.pts.length; k += paso) c.lineTo(X(s.pts[k][0]), Y(s.pts[k][1]));
      const u = s.pts[s.pts.length - 1];
      c.lineTo(X(u[0]), Y(u[1]));
      c.stroke();
      c.fillStyle = s.color; c.beginPath(); c.arc(X(u[0]), Y(u[1]), 3, 0, Math.PI * 2); c.fill();
    });
    c.restore();
  }

  function armarLeyenda() {
    const el = document.getElementById("smPlotLegend");
    if (!el) return;
    el.innerHTML = "";
    series.forEach((s, nombre) => {
      const d = document.createElement("div");
      d.className = "sm-legend-item" + (s.visible ? "" : " sm-legend-off");
      d.dataset.serie = nombre;
      d.title = "Clic para ocultar o mostrar";
      d.innerHTML = '<span class="sm-legend-dot"></span><b></b><span class="sm-legend-val"></span>';
      d.querySelector(".sm-legend-dot").style.background = s.color;
      d.querySelector("b").textContent = nombre;
      el.appendChild(d);
    });
    actualizarLeyenda();
  }

  function actualizarLeyenda() {
    document.querySelectorAll("#smPlotLegend [data-serie]").forEach((d) => {
      const s = series.get(d.dataset.serie);
      if (s) d.querySelector(".sm-legend-val").textContent =
        " " + formato(s.ultimo) + "  ↓" + formato(s.min) + " ↑" + formato(s.max) + " x̄" + formato(s.suma / s.n);
    });
  }

  function dibujarDatos() {
    const cont = document.getElementById("smDataCards");
    if (!cont) return;
    document.getElementById("smDataEmpty").hidden = series.size > 0;
    const ahora = t0 === null ? 0 : performance.now() / 1000 - t0;
    series.forEach((s, nombre) => {
      let card = cont.querySelector('[data-dato="' + CSS.escape(nombre) + '"]');
      if (!card) {
        card = document.createElement("div");
        card.className = "sm-card";
        card.dataset.dato = nombre;
        card.innerHTML = '<div class="sm-card-name"></div><div class="sm-card-val"></div><div class="sm-card-info"></div>';
        card.querySelector(".sm-card-name").textContent = nombre;
        card.style.borderTopColor = s.color;
        cont.appendChild(card);
      }
      card.querySelector(".sm-card-val").textContent = formato(s.ultimo);
      const hace = Math.max(0, ahora - s.tUltimo);
      card.querySelector(".sm-card-info").textContent =
        "mín " + formato(s.min) + " · máx " + formato(s.max) + " · prom " + formato(s.suma / s.n) +
        " · hace " + (hace < 1 ? "<1" : Math.round(hace)) + " s";
    });
    cont.querySelectorAll(".sm-card").forEach((card) => { if (!series.has(card.dataset.dato)) card.remove(); });
  }

  /* ── Filtro, .txt, reiniciar e información de la placa ─────── */
  function agregarFiltrado(hora, texto) {
    const lista = document.getElementById("smFilterList");
    if (!lista) return;
    const d = document.createElement("div");
    d.className = "sm-filter-line";
    d.textContent = "[" + hora + "] " + texto;
    lista.appendChild(d);
    while (lista.childElementCount > 2000) lista.firstChild.remove();
    document.getElementById("smFilterPanel").scrollTop = 1e9;
  }

  function aplicarFiltro(valor) {
    filtro = String(valor || "").trim().toLowerCase();
    const panel = document.getElementById("smFilterPanel"), lista = document.getElementById("smFilterList");
    document.getElementById("serialMonitorModal").classList.toggle("sm-filtrando", !!filtro);
    panel.hidden = !filtro;
    lista.innerHTML = "";
    if (!filtro) { if (window.SerialMonitor) setTimeout(() => SerialMonitor.fitTerminal(), 30); return; }
    registro.filter(([, t]) => t.toLowerCase().includes(filtro)).slice(-2000).forEach(([h, t]) => agregarFiltrado(h, t));
    if (!lista.childElementCount) lista.innerHTML = '<div class="sm-filter-empty">Ningún renglón contiene «' + filtro.replace(/[<&]/g, "") + "» todavía.</div>";
  }

  function descargarArchivo(texto, nombre, tipo) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function descargarTxt() {
    if (!registro.length) { avisoMonitor("Todavía no ha llegado nada al monitor."); return; }
    descargarArchivo(registro.map(([h, t]) => "[" + h + "] " + t).join("\r\n"), "monitor_serial.txt", "text/plain");
  }

  const conectado = () => typeof isConnected !== "undefined" && !!isConnected;
  const ocupado = () => (typeof isSendingCode !== "undefined" && isSendingCode) ||
    (typeof isFileOperationBusy !== "undefined" && isFileOperationBusy);
  const avisoMonitor = (msg) => { if (window.SerialMonitor) SerialMonitor.warn(msg); };

  async function reiniciarMicroPython() {
    if (!conectado()) { avisoMonitor("Primero conecta la ESP32."); return; }
    if (ocupado()) { avisoMonitor("Espera a que termine lo que se está enviando."); return; }
    avisoMonitor("Reiniciando MicroPython (Ctrl+D)...");
    await sendSerial("\x03");
    await new Promise((r) => setTimeout(r, 120));
    await sendSerial("\x04");
  }

  // Pregunta a la placa y muestra la respuesta en el monitor. Las marcas
  // se arman con "+" para que el eco del comando no las contenga.
  async function infoPlaca() {
    if (!conectado()) { avisoMonitor("Primero conecta la ESP32."); return; }
    if (ocupado()) { avisoMonitor("Espera a que termine lo que se está enviando."); return; }
    const codigo =
      "import os, gc, machine\r\n" +
      "gc.collect()\r\n" +
      "_u = os.uname()\r\n" +
      "_s = os.statvfs('/')\r\n" +
      "print('@@IN' + 'FO@@', _u.machine, '|', _u.release, '|', machine.freq() // 1000000, '|', gc.mem_free() // 1024, '|', _s[0] * _s[3] // 1024, '|', _s[0] * _s[2] // 1024, '@@F' + 'IN@@')\r\n";
    let buf = "";
    const oir = (c) => { buf += c; };
    window.serialDataListeners.add(oir);
    try {
      await sendSerial("\x03"); await new Promise((r) => setTimeout(r, 120));
      await sendSerial("\x05"); await new Promise((r) => setTimeout(r, 120));
      await sendSerial(codigo);
      await sendSerial("\x04");
      const fin = Date.now() + 5000;
      while (Date.now() < fin && !/@@INFO@@[^\n]*@@FIN@@/.test(buf)) await new Promise((r) => setTimeout(r, 50));
      const m = /@@INFO@@([^\n]*)@@FIN@@/.exec(buf);
      if (!m) { avisoMonitor("La placa no respondió. Revisa la conexión."); return; }
      const [placa, version, mhz, libre, flashLibre, flashTotal] = m[1].split("|").map((x) => x.trim());
      ["ℹ️ Placa: " + placa, "   MicroPython: " + version, "   Procesador: " + mhz + " MHz",
       "   Memoria RAM libre: " + libre + " KB", "   Espacio libre para archivos: " + flashLibre + " KB de " + flashTotal + " KB"]
        .forEach((t) => SerialMonitor.info(t));
    } finally {
      window.serialDataListeners.delete(oir);
    }
  }

  /* ── CSV ──────────────────────────────────────────────────── */
  function descargarCsv() {
    if (!filas.length) return;
    const nombres = Array.from(series.keys());
    const txt = ["tiempo_s," + nombres.map((n) => '"' + n.replace(/"/g, '""') + '"').join(",")]
      .concat(filas.map(([t, f]) => t.toFixed(3) + "," + nombres.map((n) => (n in f ? f[n] : "")).join(",")))
      .join("\r\n");
    descargarArchivo(txt, "datos_monitor_serial.csv", "text/csv");
  }

  // El monitor se crea en DOMContentLoaded: se espera a que exista.
  (function esperar() { if (!montar()) setTimeout(esperar, 200); })();

  return { linea, limpiar, mostrar };
})();
