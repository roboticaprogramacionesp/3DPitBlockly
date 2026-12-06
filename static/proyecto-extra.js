/* ══════════════════════════════════════════════════════════════
   proyecto-extra.js — Más formas de guardar y abrir el proyecto
   (menú Archivo):

   🖼️ Imagen .png: la captura de los bloques lleva el proyecto (XML)
      escondido en un bloque de texto del PNG («tEXt», clave
      3dpit-proyecto). Se abre con el menú o arrastrando la imagen al
      área de bloques. Se ve como una imagen normal en cualquier lado.
   📟 ESP32: guarda el proyecto en la placa (proyecto_3dpit.xml) y lo
      vuelve a abrir desde ahí, en cualquier computadora.

   Usa de main.js: isConnected, isSendingCode, isFileOperationBusy,
   sendSerial, sendViaRawRepl, sendViaPasteMode, saveFileAuto,
   showToast, term y _loadXmlTextIntoWorkspace. De svgToPng.js:
   workspaceToSvg y svgToPng.
   Agregar este <script> DESPUÉS de main.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  const CLAVE_PNG = "3dpit-proyecto";
  const ARCHIVO_PLACA = "proyecto_3dpit.xml";

  const avisar = (msg) => {
    if (typeof showToast === "function") showToast(msg, { fadeDelay: 3500, removeDelay: 4000 });
    if (typeof term !== "undefined" && term) term.writeln("\r\n" + msg + "\r\n");
  };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const xmlDelProyecto = () => Blockly.Xml.domToText(Blockly.Xml.workspaceToDom(Blockly.getMainWorkspace()));
  const hayBloques = () => Blockly.getMainWorkspace().getAllBlocks(false).length > 0;

  /* ── Bytes ↔ base64 / texto ───────────────────────────────── */
  const aBase64 = (bytes) => {
    let s = "";
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const deBase64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

  /* ── PNG: bloques tEXt ────────────────────────────────────── */
  const TABLA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const u32 = (b, i) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;

  // Mete el XML (UTF-8 → base64, para que el tEXt quede en ASCII) antes del IEND.
  function pngConProyecto(png, xml) {
    const datos = new TextEncoder().encode(CLAVE_PNG + "\0" + aBase64(new TextEncoder().encode(xml)));
    const tipoYDatos = new Uint8Array(4 + datos.length);
    tipoYDatos.set([0x74, 0x45, 0x58, 0x74]); // "tEXt"
    tipoYDatos.set(datos, 4);
    const trozo = new Uint8Array(12 + datos.length);
    const v = new DataView(trozo.buffer);
    v.setUint32(0, datos.length);
    trozo.set(tipoYDatos, 4);
    v.setUint32(8 + datos.length, crc32(tipoYDatos));
    const iend = png.length - 12; // IEND siempre es el último bloque (12 bytes)
    const out = new Uint8Array(png.length + trozo.length);
    out.set(png.subarray(0, iend));
    out.set(trozo, iend);
    out.set(png.subarray(iend), iend + trozo.length);
    return out;
  }

  // Busca el proyecto en un PNG; null si no trae.
  function proyectoDePng(png) {
    const firma = [137, 80, 78, 71, 13, 10, 26, 10];
    if (png.length < 8 || firma.some((b, i) => png[i] !== b)) return null;
    let i = 8;
    while (i + 12 <= png.length) {
      const largo = u32(png, i);
      const tipo = String.fromCharCode(png[i + 4], png[i + 5], png[i + 6], png[i + 7]);
      if (tipo === "tEXt") {
        const datos = png.subarray(i + 8, i + 8 + largo);
        const cero = datos.indexOf(0);
        if (cero > 0 && new TextDecoder("latin1").decode(datos.subarray(0, cero)) === CLAVE_PNG) {
          const b64 = new TextDecoder("latin1").decode(datos.subarray(cero + 1));
          return new TextDecoder().decode(deBase64(b64));
        }
      }
      if (tipo === "IEND") break;
      i += 12 + largo;
    }
    return null;
  }

  async function guardarPng() {
    if (!hayBloques()) { avisar("⚠ No hay bloques para guardar."); return; }
    const xml = xmlDelProyecto();
    const svg = await workspaceToSvg(Blockly.getMainWorkspace());
    svgToPng(svg, async (datauri) => {
      const png = pngConProyecto(deBase64(datauri.split(",")[1]), xml);
      const b64 = aBase64(png);
      if (window.pywebview?.api?.save_png) {
        const r = await window.pywebview.api.save_png(b64, "proyecto.png");
        if (r?.status === "ok") avisar("🖼️ Imagen con el proyecto guardada en: " + r.path);
      } else {
        await saveFileAuto("data:image/png;base64," + b64, "proyecto.png");
      }
    });
  }

  async function abrirPng(archivo) {
    const xml = proyectoDePng(new Uint8Array(await archivo.arrayBuffer()));
    if (!xml) { avisar("⚠ Esta imagen no trae un proyecto de 3DPit Blocks."); return false; }
    return _loadXmlTextIntoWorkspace(xml, archivo.name);
  }

  /* ── ESP32 ────────────────────────────────────────────────── */
  // Texto → literal de Python en ASCII (\uXXXX, \U para emojis).
  function literalPy(s) {
    let out = '"';
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (ch === "\\") out += "\\\\";
      else if (ch === '"') out += '\\"';
      else if (ch === "\n") out += "\\n";
      else if (ch === "\r") out += "\\r";
      else if (ch === "\t") out += "\\t";
      else if (c < 32 || c === 127) out += "\\x" + c.toString(16).padStart(2, "0");
      else if (c < 127) out += ch;
      else if (c <= 0xffff) out += "\\u" + c.toString(16).padStart(4, "0");
      else out += "\\U" + c.toString(16).padStart(8, "0");
    }
    return out + '"';
  }

  function placaLista() {
    if (typeof isConnected === "undefined" || !isConnected) { avisar("⚠ Primero conecta la ESP32."); return false; }
    if ((typeof isSendingCode !== "undefined" && isSendingCode) ||
        (typeof isFileOperationBusy !== "undefined" && isFileOperationBusy)) {
      avisar("⚠ La placa está ocupada: espera a que termine."); return false;
    }
    return true;
  }

  async function enviar(codigo) {
    if (typeof sendViaRawRepl === "function" && await sendViaRawRepl(codigo)) return true;
    return typeof sendViaPasteMode === "function" && await sendViaPasteMode(codigo);
  }

  /* ── Varios proyectos en la placa: carpeta proyectos/ ─────────
     (el proyecto_3dpit.xml de la versión anterior también se lista) */
  const CARPETA = "proyectos";
  const CLAVE_NOMBRE = "3dpit_proyecto_placa";

  function nombreSeguro(t) {
    return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\.xml$/i, "").replace(/\s+/g, "_").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) || "proyecto";
  }
  function nombreSugerido() {
    try {
      const ultimo = localStorage.getItem(CLAVE_NOMBRE) || localStorage.getItem("3dpit_last_saved_path") || "";
      if (ultimo) return nombreSeguro(ultimo.split(/[\\/]/).pop());
    } catch (_) { }
    return "mi_proyecto";
  }
  const textoSeguro = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Diálogo con el mismo estilo que los de la app (modal-overlay / modal-box).
  function dialogo(titulo, cuerpoHtml, botones, alAbrir) {
    return new Promise((resolver) => {
      const fondo = document.createElement("div");
      fondo.className = "modal-overlay";
      fondo.style.display = "flex";
      fondo.innerHTML = '<div class="modal-box" style="width:380px">' +
        '<div class="modal-title"></div><div class="modal-message"></div><div class="modal-buttons"></div></div>';
      fondo.querySelector(".modal-title").textContent = titulo;
      fondo.querySelector(".modal-message").innerHTML = cuerpoHtml;
      const cerrar = (v) => { fondo.remove(); resolver(v); };
      botones.forEach(([texto, clase, valor]) => {
        const b = document.createElement("button");
        b.className = clase; b.textContent = texto;
        b.onclick = () => cerrar(typeof valor === "function" ? valor(fondo) : valor);
        fondo.querySelector(".modal-buttons").appendChild(b);
      });
      fondo.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(null); });
      document.body.appendChild(fondo);
      if (alAbrir) alAbrir(fondo, cerrar);
    });
  }

  // Corre código en la placa (raw REPL: sin eco) y devuelve lo que imprimió.
  async function preguntarPlaca(codigo) {
    let buf = "";
    const oir = (c) => { buf += c; };
    window.serialDataListeners.add(oir);
    try {
      const ok = await enviar(codigo);
      await espera(150);
      return ok ? buf : null;
    } finally {
      window.serialDataListeners.delete(oir);
    }
  }

  async function listaProyectos() {
    const r = await preguntarPlaca(
      "import os, json\n" +
      "_l = []\n" +
      "try:\n" +
      "  for _n in os.listdir('" + CARPETA + "'):\n" +
      "    if _n.endswith('.xml'):\n" +
      "      _l.append(['" + CARPETA + "/' + _n, os.stat('" + CARPETA + "/' + _n)[6]])\n" +
      "except OSError:\n" +
      "  pass\n" +
      "try:\n" +
      "  _l.append(['" + ARCHIVO_PLACA + "', os.stat('" + ARCHIVO_PLACA + "')[6]])\n" +
      "except OSError:\n" +
      "  pass\n" +
      "print('@@LIS' + 'TA@@' + json.dumps(_l) + '@@F' + 'IN@@')\n");
    const m = r && /@@LISTA@@(.*?)@@FIN@@/.exec(r);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (_) { return null; }
  }

  async function guardarEnPlaca() {
    if (!hayBloques()) { avisar("⚠ No hay bloques para guardar."); return; }
    if (!placaLista()) return;
    const nombre = await dialogo("📟 Guardar en la ESP32",
      'Nombre del proyecto (letras, números, _ y -):<br><input id="pxNombre" style="width:100%;margin-top:8px;padding:6px;box-sizing:border-box">',
      [["Cancelar", "btn-cancel", null], ["Guardar", "btn-accept", (f) => nombreSeguro(f.querySelector("#pxNombre").value)]],
      (f, cerrar) => {
        const input = f.querySelector("#pxNombre");
        input.value = nombreSugerido(); input.focus(); input.select();
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") cerrar(nombreSeguro(input.value)); });
      });
    if (!nombre) return;
    const ruta = CARPETA + "/" + nombre + ".xml";
    isFileOperationBusy = true;
    try {
      const lista = await listaProyectos();
      if (lista && lista.some(([r]) => r === ruta)) {
        const si = await dialogo("Ya existe", "En la ESP32 ya hay un proyecto llamado <b>" + textoSeguro(nombre) + "</b>. ¿Lo reemplazo?",
          [["Cancelar", "btn-cancel", false], ["Reemplazar", "btn-accept", true]]);
        if (!si) return;
      }
      const xml = xmlDelProyecto();
      // En pedazos: la placa no tiene que tener todo el proyecto en memoria de una vez.
      // Se parte por caracteres completos (Array.from) para no cortar un emoji a la mitad.
      const PEDAZO = 2000, letras = Array.from(xml), partes = [];
      for (let i = 0; i < letras.length; i += PEDAZO) partes.push(letras.slice(i, i + PEDAZO).join(""));
      avisar("📟 Guardando «" + nombre + "» en la ESP32 (" + partes.length + " partes)...");
      for (let k = 0; k < partes.length; k++) {
        const ok = await enviar(
          (k ? "" : "import os\ntry:\n  os.mkdir('" + CARPETA + "')\nexcept OSError:\n  pass\n") +
          "_f = open('" + ruta + "', '" + (k ? "a" : "w") + "')\n" +
          "_f.write(" + literalPy(partes[k]) + ")\n" +
          "_f.close()\n" +
          "del _f\n");
        if (!ok) { avisar("⚠ No se pudo guardar el proyecto en la ESP32. Intenta otra vez."); return; }
      }
      try { localStorage.setItem(CLAVE_NOMBRE, nombre); } catch (_) { }
      avisar("✔ «" + nombre + "» guardado en la ESP32. Ábrelo desde Archivo › Abrir de la ESP32.");
    } finally {
      isFileOperationBusy = false;
    }
  }

  async function leerProyecto(ruta) {
    // Base64 en renglones: llega intacto (con acentos) y sin pedirle mucha memoria a la placa.
    const r = await preguntarPlaca(
      "import binascii as _b\n" +
      "_f = open('" + ruta + "', 'rb')\n" +
      "print('@@3D' + 'PIT@@')\n" +
      "while True:\n" +
      "  _d = _f.read(1500)\n" +
      "  if not _d:\n" +
      "    break\n" +
      "  print(_b.b2a_base64(_d).decode().strip())\n" +
      "_f.close()\n" +
      "print('@@F' + 'IN@@')\n");
    if (!r || !r.includes("@@FIN@@")) return null;
    // Cada renglón trae su propio relleno "=": se decodifica renglón por renglón.
    const renglones = r.slice(r.indexOf("@@3DPIT@@") + 9, r.indexOf("@@FIN@@"))
      .split(/\r?\n/).map((l) => l.trim()).filter((l) => /^[A-Za-z0-9+/=]+$/.test(l));
    const bytes = [];
    for (const l of renglones) bytes.push(...deBase64(l));
    return new TextDecoder().decode(new Uint8Array(bytes));
  }

  async function abrirDePlaca() {
    if (!placaLista()) return;
    isFileOperationBusy = true;
    try {
      avisar("📟 Buscando proyectos en la ESP32...");
      const lista = await listaProyectos();
      if (!lista) { avisar("⚠ La ESP32 no respondió. Revisa la conexión e intenta otra vez."); return; }
      if (!lista.length) { avisar("⚠ Esta ESP32 no tiene proyectos guardados. Usa Archivo › Guardar en la ESP32."); return; }
      const filas = lista.map(([ruta, bytes], i) => {
        const nombre = ruta.replace(CARPETA + "/", "").replace(/\.xml$/, "");
        return '<div style="display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid #2a3560">' +
          '<span style="flex:1;overflow-wrap:anywhere">📄 ' + textoSeguro(nombre) + ' <small style="opacity:.6">(' + Math.max(1, Math.round(bytes / 1024)) + ' KB)</small></span>' +
          '<button class="btn-accept" data-abrir="' + i + '">Abrir</button>' +
          '<button class="btn-cancel" data-borrar="' + i + '" title="Borrar de la ESP32">🗑</button></div>';
      }).join("");
      const eleccion = await dialogo("📟 Proyectos en la ESP32",
        '<div style="max-height:50vh;overflow-y:auto;text-align:left">' + filas + "</div>",
        [["Cerrar", "btn-cancel", null]],
        (f, cerrar) => f.querySelectorAll("[data-abrir],[data-borrar]").forEach((b) => {
          b.onclick = () => cerrar(b.dataset.abrir != null ? { abrir: lista[+b.dataset.abrir][0] } : { borrar: lista[+b.dataset.borrar][0] });
        }));
      if (!eleccion) return;
      if (eleccion.borrar) {
        const nombre = eleccion.borrar.replace(CARPETA + "/", "");
        const si = await dialogo("Borrar", "¿Borro <b>" + textoSeguro(nombre) + "</b> de la ESP32? No se puede deshacer.",
          [["Cancelar", "btn-cancel", false], ["Borrar", "btn-accept", true]]);
        if (si) {
          await preguntarPlaca("import os\nos.remove('" + eleccion.borrar + "')\n");
          avisar("🗑 «" + nombre + "» se borró de la ESP32.");
        }
        return;
      }
      avisar("📟 Abriendo «" + eleccion.abrir + "»...");
      const xml = await leerProyecto(eleccion.abrir);
      if (xml === null) { avisar("⚠ La ESP32 no respondió. Revisa la conexión e intenta otra vez."); return; }
      if (!xml.trim()) { avisar("⚠ Ese proyecto está vacío."); return; }
      const nombre = eleccion.abrir.replace(CARPETA + "/", "").replace(/\.xml$/, "");
      try { localStorage.setItem(CLAVE_NOMBRE, nombre); } catch (_) { }
      await _loadXmlTextIntoWorkspace(xml, "ESP32 (" + nombre + ")");
    } finally {
      isFileOperationBusy = false;
    }
  }

  /* ── Menú Archivo y arrastrar imagen ──────────────────────── */
  function montar() {
    const abrir = document.getElementById("btnLoad");
    if (!abrir || document.getElementById("btnSavePng")) return;
    abrir.insertAdjacentHTML("afterend", `
      <a id="btnSavePng" title="Una imagen de tus bloques que trae el proyecto adentro: compártela y ábrela aquí">🖼️ Guardar como imagen (.png)</a>
      <a id="btnLoadPng" title="Abre una imagen guardada con «Guardar como imagen» (también puedes arrastrarla a los bloques)">🖼️ Abrir imagen (.png)</a>
      <input type="file" id="loadPng" accept=".png,image/png" style="display:none" />
      <a id="btnSaveBoard" title="Guarda los bloques dentro de la ESP32, con un nombre, para abrirlos en otra computadora (caben varios)">📟 Guardar en la ESP32</a>
      <a id="btnLoadBoard" title="Muestra los proyectos guardados en la ESP32 conectada para abrir o borrar">📟 Abrir de la ESP32</a>`);
    const clic = (id, fn) => document.getElementById(id).addEventListener("click", (e) => { e.preventDefault(); fn(); });
    clic("btnSavePng", guardarPng);
    clic("btnLoadPng", () => document.getElementById("loadPng").click());
    clic("btnSaveBoard", guardarEnPlaca);
    clic("btnLoadBoard", abrirDePlaca);
    document.getElementById("loadPng").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0];
      e.target.value = "";
      if (f) await abrirPng(f);
    });

    const zona = document.getElementById("blocklyDiv") || document.body;
    const conPng = (e) => e.dataTransfer && Array.from(e.dataTransfer.items || []).some((it) => it.kind === "file" && it.type === "image/png");
    zona.addEventListener("dragover", (e) => { if (conPng(e)) e.preventDefault(); });
    zona.addEventListener("drop", async (e) => {
      const f = Array.from((e.dataTransfer && e.dataTransfer.files) || []).find((x) => x.type === "image/png");
      if (!f) return;
      e.preventDefault();
      await abrirPng(f);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar);
  else montar();

  window.ProyectoExtra = { pngConProyecto, proyectoDePng, guardarEnPlaca, abrirDePlaca };
})();
