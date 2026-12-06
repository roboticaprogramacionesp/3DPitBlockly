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

  async function guardarEnPlaca() {
    if (!hayBloques()) { avisar("⚠ No hay bloques para guardar."); return; }
    if (!placaLista()) return;
    const xml = xmlDelProyecto();
    // En pedazos: la placa no tiene que tener todo el proyecto en memoria de una vez.
    // Se parte por caracteres completos (Array.from) para no cortar un emoji a la mitad.
    const PEDAZO = 2000, letras = Array.from(xml), partes = [];
    for (let i = 0; i < letras.length; i += PEDAZO) partes.push(letras.slice(i, i + PEDAZO).join(""));
    isFileOperationBusy = true;
    try {
      avisar("📟 Guardando el proyecto en la ESP32 (" + partes.length + " partes)...");
      for (let k = 0; k < partes.length; k++) {
        const ok = await enviar(
          "_f = open('" + ARCHIVO_PLACA + "', '" + (k ? "a" : "w") + "')\n" +
          "_f.write(" + literalPy(partes[k]) + ")\n" +
          "_f.close()\n" +
          "del _f\n");
        if (!ok) { avisar("⚠ No se pudo guardar el proyecto en la ESP32. Intenta otra vez."); return; }
      }
      avisar("✔ Proyecto guardado en la ESP32 (" + ARCHIVO_PLACA + "). Ábrelo desde Archivo › Abrir de la ESP32.");
    } finally {
      isFileOperationBusy = false;
    }
  }

  async function abrirDePlaca() {
    if (!placaLista()) return;
    // Base64 en renglones: llega intacto (con acentos) y sin pedirle mucha memoria a la placa.
    // Las marcas se arman con "+" para que el eco del comando no las contenga.
    const codigo =
      "import binascii as _b\n" +
      "try:\n" +
      " _f = open('" + ARCHIVO_PLACA + "', 'rb')\n" +
      "except OSError:\n" +
      " _f = None\n" +
      " print('@@NO' + 'HAY@@')\n" +
      "if _f:\n" +
      " print('@@3D' + 'PIT@@')\n" +
      " while True:\n" +
      "  _d = _f.read(1500)\n" +
      "  if not _d:\n" +
      "   break\n" +
      "  print(_b.b2a_base64(_d).decode().strip())\n" +
      " _f.close()\n" +
      " print('@@F' + 'IN@@')\n";
    let buf = "";
    const oir = (chunk) => { buf += chunk; };
    window.serialDataListeners.add(oir);
    isFileOperationBusy = true;
    try {
      avisar("📟 Leyendo el proyecto de la ESP32...");
      await sendSerial("\x03"); await espera(120);
      await sendSerial("\x05"); await espera(120);
      await sendSerial(codigo.replace(/\n/g, "\r\n"));
      await sendSerial("\x04");
      const fin = Date.now() + 30000;
      while (Date.now() < fin && !buf.includes("@@FIN@@") && !buf.includes("@@NOHAY@@")) await espera(50);
      if (buf.includes("@@NOHAY@@")) { avisar("⚠ Esta ESP32 no tiene un proyecto guardado. Usa Archivo › Guardar en la ESP32."); return; }
      if (!buf.includes("@@FIN@@")) { avisar("⚠ La ESP32 no respondió. Revisa la conexión e intenta otra vez."); return; }
      // Cada renglón trae su propio relleno "=": se decodifica renglón por renglón.
      const renglones = buf.slice(buf.indexOf("@@3DPIT@@") + 9, buf.indexOf("@@FIN@@"))
        .split(/\r?\n/).map((l) => l.trim()).filter((l) => /^[A-Za-z0-9+/=]+$/.test(l));
      const bytes = [];
      for (const l of renglones) bytes.push(...deBase64(l));
      const xml = new TextDecoder().decode(new Uint8Array(bytes));
      if (!xml.trim()) { avisar("⚠ El proyecto guardado en la ESP32 está vacío."); return; }
      await _loadXmlTextIntoWorkspace(xml, "ESP32 (" + ARCHIVO_PLACA + ")");
    } finally {
      window.serialDataListeners.delete(oir);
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
      <a id="btnSaveBoard" title="Guarda los bloques dentro de la ESP32 para abrirlos en otra computadora">📟 Guardar en la ESP32</a>
      <a id="btnLoadBoard" title="Abre los bloques que se guardaron dentro de la ESP32 conectada">📟 Abrir de la ESP32</a>`);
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
