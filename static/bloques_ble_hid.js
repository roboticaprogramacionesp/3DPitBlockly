/* ══════════════════════════════════════════════════════════════
   bloques_ble_hid.js — Comunicación Inalámbrica › BLE Teclado y Mouse.

   La ESP32 se presenta como teclado + mouse Bluetooth (HID sobre GATT):
     · servicio HID 0x1812 con dos reportes de entrada:
         ID 1 teclado (modificadores, reservado, 6 teclas)
         ID 2 mouse   (botones, x, y, rueda)
     · Device Information 0x180A y Battery 0x180F (Windows los pide).
   Emparejamiento «just works» con bonding: las llaves se guardan en
   ble_llaves.json para que la computadora se vuelva a conectar sola
   después de reiniciar la ESP32 (como el ejemplo ble_bonding_peripheral
   de MicroPython).

   «escribir» traduce el texto a teclas según la distribución del
   teclado de la COMPUTADORA: Español (Latinoamérica), la de Windows en
   México, o Inglés (EUA). En los Juegos estos bloques no hacen nada.
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var COLOR = "#3F51B5";

  var ESPECIALES = [
    ["Enter", "0x28"], ["Borrar (←)", "0x2A"], ["Tab", "0x2B"], ["Espacio", "0x2C"], ["Esc", "0x29"],
    ["flecha →", "0x4F"], ["flecha ←", "0x50"], ["flecha ↓", "0x51"], ["flecha ↑", "0x52"],
    ["Supr", "0x4C"], ["Inicio", "0x4A"], ["Fin", "0x4D"], ["Re Pág", "0x4B"], ["Av Pág", "0x4E"],
    ["F1", "0x3A"], ["F2", "0x3B"], ["F3", "0x3C"], ["F4", "0x3D"], ["F5", "0x3E"], ["F6", "0x3F"],
    ["F7", "0x40"], ["F8", "0x41"], ["F9", "0x42"], ["F10", "0x43"], ["F11", "0x44"], ["F12", "0x45"],
    ["tecla Windows", "WIN"]
  ];
  var TECLAS_ATAJO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function (l, i) { return [l, "0x" + (4 + i).toString(16).toUpperCase()]; })
    .concat("1234567890".split("").map(function (d, i) { return [d, "0x" + (0x1E + i).toString(16).toUpperCase()]; }))
    .concat([["Tab", "0x2B"], ["Esc", "0x29"], ["Supr", "0x4C"], ["F4", "0x3D"], ["flecha →", "0x4F"], ["flecha ←", "0x50"],
      ["flecha ↓", "0x51"], ["flecha ↑", "0x52"], ["Espacio", "0x2C"], ["Enter", "0x28"]]);

  Blockly.defineBlocksWithJsonArray([
    {
      type: "ble_hid_init", message0: "⌨️🖱️ ser teclado y mouse Bluetooth con nombre %1 teclado de la computadora %2",
      args0: [{ type: "field_input", name: "NAME", text: "ESP32 Teclado" },
        { type: "field_dropdown", name: "LAYOUT", options: [["Español (Latinoamérica)", "LATAM"], ["Inglés (EUA)", "US"]] }],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "La ESP32 aparece como teclado y mouse. En la computadora o el celular: Configuración › Bluetooth › Agregar dispositivo y elige este nombre. Elige la distribución del teclado que usa la COMPUTADORA (en México casi siempre es Latinoamérica)."
    },
    {
      type: "ble_hid_connected", message0: "⌨️ ¿ya está conectado?",
      output: "Boolean", colour: COLOR,
      tooltip: "Verdadero cuando la computadora ya se conectó. Úsalo con «esperar hasta que» antes de escribir."
    },
    {
      type: "ble_hid_type", message0: "⌨️ escribir %1",
      args0: [{ type: "input_value", name: "TEXT" }], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Escribe el texto como si lo tecleara una persona, donde esté el cursor. Acepta acentos, ñ y la mayoría de los signos."
    },
    {
      type: "ble_hid_key", message0: "⌨️ presionar tecla %1",
      args0: [{ type: "field_dropdown", name: "KEY", options: ESPECIALES }],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Presiona y suelta una tecla especial."
    },
    {
      type: "ble_hid_combo", message0: "⌨️ atajo %1 + %2",
      args0: [{ type: "field_dropdown", name: "MOD", options: [["Ctrl", "0x01"], ["Shift", "0x02"], ["Alt", "0x04"], ["Windows", "0x08"],
        ["Ctrl + Shift", "0x03"], ["Ctrl + Alt", "0x05"], ["Alt + Shift", "0x06"]] },
        { type: "field_dropdown", name: "KEY", options: TECLAS_ATAJO }],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Atajos como Ctrl + C (copiar), Ctrl + V (pegar), Alt + Tab (cambiar de ventana) o Windows + D (escritorio)."
    },
    {
      type: "ble_hid_move", message0: "🖱️ mover el mouse x %1 y %2",
      args0: [{ type: "input_value", name: "X", check: "Number" }, { type: "input_value", name: "Y", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Mueve el puntero: x positivo a la derecha, y positivo hacia ABAJO."
    },
    {
      type: "ble_hid_click", message0: "🖱️ %1",
      args0: [{ type: "field_dropdown", name: "BTN", options: [["clic izquierdo", "1,1"], ["clic derecho", "2,1"], ["doble clic", "1,2"], ["clic de la rueda", "4,1"]] }],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Hace clic donde esté el puntero."
    },
    {
      type: "ble_hid_scroll", message0: "🖱️ girar la rueda %1",
      args0: [{ type: "input_value", name: "N", check: "Number" }], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Positivo sube y negativo baja la página."
    }
  ]);

  if (PY) {
    var v = function (b, n, d) { return PY.valueToCode(b, n, PY.ORDER_NONE) || d; };

    // Report Map (HID): teclado ID 1 + mouse ID 2.
    var MAPA = [
      0x05, 0x01, 0x09, 0x06, 0xA1, 0x01, 0x85, 0x01,
      0x05, 0x07, 0x19, 0xE0, 0x29, 0xE7, 0x15, 0x00, 0x25, 0x01, 0x75, 0x01, 0x95, 0x08, 0x81, 0x02,
      0x95, 0x01, 0x75, 0x08, 0x81, 0x01,
      0x95, 0x06, 0x75, 0x08, 0x15, 0x00, 0x25, 0x65, 0x05, 0x07, 0x19, 0x00, 0x29, 0x65, 0x81, 0x00,
      0xC0,
      0x05, 0x01, 0x09, 0x02, 0xA1, 0x01, 0x85, 0x02, 0x09, 0x01, 0xA1, 0x00,
      0x05, 0x09, 0x19, 0x01, 0x29, 0x03, 0x15, 0x00, 0x25, 0x01, 0x95, 0x03, 0x75, 0x01, 0x81, 0x02,
      0x95, 0x01, 0x75, 0x05, 0x81, 0x03,
      0x05, 0x01, 0x09, 0x30, 0x09, 0x31, 0x09, 0x38, 0x15, 0x81, 0x25, 0x7F, 0x75, 0x08, 0x95, 0x03, 0x81, 0x06,
      0xC0, 0xC0
    ];
    var hex = function (arr) { return "b'" + arr.map(function (x) { return "\\x" + ("0" + x.toString(16)).slice(-2); }).join("") + "'"; };

    var clase = function () {
      ["bluetooth", "struct", "time", "json", "binascii"].forEach(function (m) { PY.definitions_["import_" + m + "_mod"] = "import " + m; });
      return PY.provideFunction_("TecladoMouseBLE", [
        "class " + PY.FUNCTION_NAME_PLACEHOLDER_ + ":",
        "  MAPA = " + hex(MAPA),
        "  # Español (Latinoamérica): carácter → (modificador, tecla). 0x02 = Shift, 0x40 = AltGr",
        "  LATAM = {'ñ': (0, 0x33), 'Ñ': (2, 0x33), '{': (0, 0x34), '[': (2, 0x34), '}': (0, 0x31), ']': (2, 0x31),",
        "           '<': (0, 0x64), '>': (2, 0x64), ',': (0, 0x36), ';': (2, 0x36), '.': (0, 0x37), ':': (2, 0x37),",
        "           '-': (0, 0x38), '_': (2, 0x38), \"'\": (0, 0x2D), '?': (2, 0x2D), '¿': (0, 0x2E), '¡': (2, 0x2E),",
        "           '+': (0, 0x30), '*': (2, 0x30), '|': (0, 0x35), '°': (2, 0x35), '!': (2, 0x1E), '\"': (2, 0x1F),",
        "           '#': (2, 0x20), '$': (2, 0x21), '%': (2, 0x22), '&': (2, 0x23), '/': (2, 0x24), '(': (2, 0x25),",
        "           ')': (2, 0x26), '=': (2, 0x27), '@': (0x40, 0x14), '\\\\': (0x40, 0x2D), '~': (0x40, 0x30)}",
        "  US = {'-': (0, 0x2D), '=': (0, 0x2E), '[': (0, 0x2F), ']': (0, 0x30), '\\\\': (0, 0x31), ';': (0, 0x33),",
        "        \"'\": (0, 0x34), '`': (0, 0x35), ',': (0, 0x36), '.': (0, 0x37), '/': (0, 0x38), '!': (2, 0x1E),",
        "        '@': (2, 0x1F), '#': (2, 0x20), '$': (2, 0x21), '%': (2, 0x22), '^': (2, 0x23), '&': (2, 0x24),",
        "        '*': (2, 0x25), '(': (2, 0x26), ')': (2, 0x27), '_': (2, 0x2D), '+': (2, 0x2E), '{': (2, 0x2F),",
        "        '}': (2, 0x30), '|': (2, 0x31), ':': (2, 0x33), '\"': (2, 0x34), '~': (2, 0x35), '<': (2, 0x36),",
        "        '>': (2, 0x37), '?': (2, 0x38)}",
        "  ACENTOS = {'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U'}",
        "",
        "  def __init__(self, nombre, distribucion):",
        "    self.ble = bluetooth.BLE()",
        "    self.latam = distribucion == 'LATAM'",
        "    self.conn = None",
        "    self.cifrado = False",
        "    self.t_conexion = 0",
        "    self.t_listo = 0",
        "    self.guardar_llaves = False",
        "    self.llaves = {}",
        "    try:",
        "      with open('ble_llaves.json') as f:",
        "        for tipo, k, val in json.load(f):",
        "          self.llaves[tipo, binascii.a2b_base64(k)] = binascii.a2b_base64(val)",
        "    except (OSError, ValueError):",
        "      pass",
        "    self.ble.irq(self._irq)",
        "    try:",
        "      self.ble.config(bond=True, le_secure=True, mitm=False, io=3)",
        "    except Exception as e:",
        "      print('BLE: sin emparejamiento seguro ->', e)",
        "    self.ble.active(True)",
        "    nombre = str(nombre)[:18]",
        "    try:",
        "      self.ble.config(gap_name=nombre)",
        "    except Exception:",
        "      pass",
        "    R, N, WN = 0x0002, 0x0010, 0x0004",
        "    U = bluetooth.UUID",
        "    hid = (U(0x1812), (",
        "      (U(0x2A4A), R),",
        "      (U(0x2A4B), R | 0x0200),  # leer el mapa pide cifrado: así la computadora se empareja",
        "      (U(0x2A4C), WN),",
        "      (U(0x2A4D), R | N, ((U(0x2908), R),)),",
        "      (U(0x2A4D), R | N, ((U(0x2908), R),)),",
        "      (U(0x2A4E), R | WN)))",
        "    info = (U(0x180A), ((U(0x2A29), R), (U(0x2A50), R)))",
        "    bateria = (U(0x180F), ((U(0x2A19), R | N),))",
        "    ((h_info, h_mapa, h_ctrl, self.h_tec, h_ref_tec, self.h_mouse, h_ref_mouse, h_modo),",
        "     (h_fab, h_pnp), (h_bat,)) = self.ble.gatts_register_services((hid, info, bateria))",
        "    self.ble.gatts_write(h_info, b'\\x01\\x01\\x00\\x02')",
        "    self.ble.gatts_set_buffer(h_mapa, len(self.MAPA))",
        "    self.ble.gatts_write(h_mapa, self.MAPA)",
        "    self.ble.gatts_write(h_ref_tec, b'\\x01\\x01')",
        "    self.ble.gatts_write(h_ref_mouse, b'\\x02\\x01')",
        "    self.ble.gatts_write(h_modo, b'\\x01')",
        "    self.ble.gatts_write(h_fab, b'3DPit Blocks')",
        "    self.ble.gatts_write(h_pnp, struct.pack('<BHHH', 2, 0xE502, 0xA111, 0x0210))",
        "    self.ble.gatts_write(h_bat, b'\\x64')",
        "    self.ble.gatts_write(self.h_tec, bytes(8))",
        "    self.ble.gatts_write(self.h_mouse, bytes(4))",
        "    n = nombre.encode()",
        "    # Anuncio: flags, apariencia teclado (0x03C1), servicio HID (0x1812) y nombre.",
        "    self.anuncio = b'\\x02\\x01\\x06\\x03\\x19\\xc1\\x03\\x03\\x03\\x12\\x18' + bytes([len(n) + 1, 0x09]) + n",
        "    self._anunciar()",
        "    print('BLE: busca «' + nombre + '» en el Bluetooth de la computadora y emparéjalo')",
        "",
        "  def _anunciar(self):",
        "    self.ble.gap_advertise(50000, adv_data=self.anuncio)",
        "",
        "  def _irq(self, evento, datos):",
        "    if evento == 1:",
        "      self.conn = datos[0]",
        "      self.cifrado = False",
        "      self.t_conexion = time.ticks_ms()",
        "      print('BLE: la computadora se conectó, emparejando...')",
        "    elif evento == 2:",
        "      self.conn = None",
        "      self.cifrado = False",
        "      print('BLE: se desconectó')",
        "      self._anunciar()",
        "    elif evento == 28:",
        "      # La conexión ya va cifrada (emparejada). Se esperan 1.5 s para que",
        "      # la computadora termine de preparar el teclado antes de escribir.",
        "      if datos[1]:",
        "        self.cifrado = True",
        "        self.t_listo = time.ticks_add(time.ticks_ms(), 1500)",
        "        print('BLE: emparejado, listo para escribir')",
        "    elif evento == 29:",
        "      tipo, indice, k = datos",
        "      if k is None:",
        "        i = 0",
        "        for (t, _k), val in self.llaves.items():",
        "          if t == tipo:",
        "            if i == indice:",
        "              return val",
        "            i += 1",
        "        return None",
        "      return self.llaves.get((tipo, bytes(k)), None)",
        "    elif evento == 30:",
        "      tipo, k, val = datos",
        "      clave = (tipo, bytes(k))",
        "      if val is None:",
        "        if clave not in self.llaves:",
        "          return False",
        "        del self.llaves[clave]",
        "      else:",
        "        self.llaves[clave] = bytes(val)",
        "      self.guardar_llaves = True",
        "      return True",
        "",
        "  # Las llaves se escriben fuera del IRQ, desde el programa.",
        "  def _guardar(self):",
        "    if not self.guardar_llaves:",
        "      return",
        "    self.guardar_llaves = False",
        "    try:",
        "      with open('ble_llaves.json', 'w') as f:",
        "        json.dump([(t, binascii.b2a_base64(k).decode().strip(), binascii.b2a_base64(v).decode().strip())",
        "                   for (t, k), v in self.llaves.items()], f)",
        "    except OSError as e:",
        "      print('BLE: no se pudieron guardar las llaves ->', e)",
        "",
        "  # Listo = conectado y emparejado (o, si nunca se cifra, 8 s después de conectar).",
        "  def conectado(self):",
        "    self._guardar()",
        "    if self.conn is None:",
        "      return False",
        "    if self.cifrado:",
        "      return time.ticks_diff(time.ticks_ms(), self.t_listo) >= 0",
        "    return time.ticks_diff(time.ticks_ms(), self.t_conexion) > 8000",
        "",
        "  def _enviar(self, h, datos):",
        "    for _ in range(20):",
        "      c = self.conn",
        "      if c is None:",
        "        return False",
        "      try:",
        "        self.ble.gatts_notify(c, h, datos)",
        "        return True",
        "      except OSError:",
        "        time.sleep_ms(5)",
        "    return False",
        "",
        "  def tecla(self, codigo, mod=0):",
        "    self._enviar(self.h_tec, bytes([mod, 0, codigo, 0, 0, 0, 0, 0]))",
        "    time.sleep_ms(15)",
        "    self._enviar(self.h_tec, bytes(8))",
        "    time.sleep_ms(15)",
        "",
        "  def _codigos(self, c):",
        "    if 'a' <= c <= 'z':",
        "      return [(0, ord(c) - 93)]",
        "    if 'A' <= c <= 'Z':",
        "      return [(2, ord(c) - 61)]",
        "    if '1' <= c <= '9':",
        "      return [(0, ord(c) - 19)]",
        "    if c == '0':",
        "      return [(0, 0x27)]",
        "    if c == ' ':",
        "      return [(0, 0x2C)]",
        "    if c == '\\n':",
        "      return [(0, 0x28)]",
        "    if c == '\\t':",
        "      return [(0, 0x2B)]",
        "    if self.latam:",
        "      if c in self.ACENTOS:",
        "        return [(0, 0x2F)] + self._codigos(self.ACENTOS[c])",
        "      if c in 'üÜ':",
        "        return [(2, 0x2F)] + self._codigos('u' if c == 'ü' else 'U')",
        "      return [self.LATAM[c]] if c in self.LATAM else []",
        "    return [self.US[c]] if c in self.US else []",
        "",
        "  def escribir(self, texto):",
        "    self._guardar()",
        "    for c in str(texto):",
        "      for mod, cod in self._codigos(c):",
        "        self.tecla(cod, mod)",
        "",
        "  # En pasitos de 4 px cada 10 ms: así el movimiento se ve (100 px ≈ 0.25 s).",
        "  def mover(self, dx, dy):",
        "    dx, dy = int(dx), int(dy)",
        "    while dx or dy:",
        "      x, y = max(-4, min(4, dx)), max(-4, min(4, dy))",
        "      self._enviar(self.h_mouse, struct.pack('<Bbbb', 0, x, y, 0))",
        "      dx -= x",
        "      dy -= y",
        "      time.sleep_ms(10)",
        "",
        "  def clic(self, boton, veces=1):",
        "    for _ in range(veces):",
        "      self._enviar(self.h_mouse, bytes([boton, 0, 0, 0]))",
        "      time.sleep_ms(30)",
        "      self._enviar(self.h_mouse, bytes(4))",
        "      time.sleep_ms(80)",
        "",
        "  def rueda(self, n):",
        "    n = int(n)",
        "    while n:",
        "      k = max(-127, min(127, n))",
        "      self._enviar(self.h_mouse, struct.pack('<Bbbb', 0, 0, 0, k))",
        "      n -= k",
        "      time.sleep_ms(10)"]);
    };
    // En una lista: así «ser teclado y mouse» funciona también dentro de una función.
    var objeto = function () {
      clase();
      PY.definitions_["ble_hid_objeto"] = "_hid = [None]  # se crea con «ser teclado y mouse Bluetooth»";
      return "_hid[0]";
    };

    PY["ble_hid_init"] = function (b) {
      var c = clase(); objeto();
      return "_hid[0] = " + c + "(" + JSON.stringify(b.getFieldValue("NAME")) + ", '" + b.getFieldValue("LAYOUT") + "')\n";
    };
    PY["ble_hid_connected"] = function () { return [objeto() + ".conectado()", PY.ORDER_FUNCTION_CALL]; };
    PY["ble_hid_type"] = function (b) { return objeto() + ".escribir(" + v(b, "TEXT", "''") + ")\n"; };
    PY["ble_hid_key"] = function (b) {
      var k = b.getFieldValue("KEY");
      return k === "WIN" ? objeto() + ".tecla(0, 0x08)\n" : objeto() + ".tecla(" + k + ")\n";
    };
    PY["ble_hid_combo"] = function (b) {
      return objeto() + ".tecla(" + b.getFieldValue("KEY") + ", " + b.getFieldValue("MOD") + ")\n";
    };
    PY["ble_hid_move"] = function (b) { return objeto() + ".mover(" + v(b, "X", "0") + ", " + v(b, "Y", "0") + ")\n"; };
    PY["ble_hid_click"] = function (b) {
      var p = b.getFieldValue("BTN").split(",");
      return objeto() + ".clic(" + p[0] + ", " + p[1] + ")\n";
    };
    PY["ble_hid_scroll"] = function (b) { return objeto() + ".rueda(" + v(b, "N", "1") + ")\n"; };
  }

  if (JS) {
    ["ble_hid_init", "ble_hid_type", "ble_hid_key", "ble_hid_combo", "ble_hid_move", "ble_hid_click", "ble_hid_scroll"]
      .forEach(function (t) { JS[t] = function () { return ""; }; });
    JS["ble_hid_connected"] = function () { return ["false", JS.ORDER_ATOMIC]; };
  }
})();
