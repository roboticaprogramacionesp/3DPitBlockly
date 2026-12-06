/* ══════════════════════════════════════════════════════════════
   bloques_internet.js — Telegram, Hora por internet (NTP) y MQTT.

   Solo usa lo que el firmware ya trae congelado:
     requests (HTTPS, de bundle-networking) → Telegram
     ntptime                                → hora por internet
     umqtt.simple                           → MQTT
   Todo funciona por consulta (sin hilos): en el ciclo del programa se
   pregunta «¿llegó un mensaje?» y luego se leen sus datos. Un error de
   red se imprime en el Monitor Serial y no detiene el programa.
   Antes hay que conectarse al WiFi con los bloques de WiFi.

   En los Juegos (JavaScript) estos bloques no hacen nada.
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var TG = "#2AA3DD", HORA = "#5C81A6", MQ = "#8E44AD", TS = "#1E88E5";

  function txt(nombre) { return { type: "input_value", name: nombre, check: "String" }; }
  function val(nombre) { return { type: "input_value", name: nombre }; }
  function lista(nombre, opciones) { return { type: "field_dropdown", name: nombre, options: opciones }; }
  function orden(o) { var r = {}; for (var k in o) r[k] = o[k]; return r; }

  Blockly.defineBlocksWithJsonArray([
    /* ── Telegram ────────────────────────────────────────────── */
    {
      type: "tg_init", message0: "🤖 Telegram: iniciar bot con token %1",
      args0: [txt("TOKEN")], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: TG,
      tooltip: "El token te lo da @BotFather en Telegram al crear tu bot. Antes conecta la ESP32 al WiFi."
    },
    {
      type: "tg_check", message0: "🤖 ¿llegó un mensaje de Telegram?",
      output: "Boolean", colour: TG,
      tooltip: "Revisa si alguien le escribió al bot. Si llegó, ahora puedes usar «texto del mensaje» y «chat del mensaje». Úsalo dentro del ciclo, con una espera de 1 a 2 segundos."
    },
    {
      type: "tg_message", message0: "🤖 %1 del mensaje",
      args0: [lista("PART", [["texto", "TEXT"], ["chat", "CHAT"], ["nombre de quien escribió", "NAME"]])],
      output: null, colour: TG,
      tooltip: "Datos del último mensaje que llegó. El chat es el número de la conversación: úsalo para contestar."
    },
    {
      type: "tg_send", message0: "🤖 Telegram: enviar %1 al chat %2",
      args0: [val("TEXT"), val("CHAT")], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: TG,
      tooltip: "Manda un mensaje. Para contestar a quien escribió, pon «chat del mensaje»."
    },

    /* ── Hora por internet ───────────────────────────────────── */
    {
      type: "ntp_sync", message0: "🕒 poner la hora de internet en zona %1",
      args0: [lista("ZONE", [
        ["Centro de México (UTC−6)", "-6"], ["Pacífico de México (UTC−7)", "-7"],
        ["Noroeste de México (UTC−8)", "-8"], ["Sureste de México (UTC−5)", "-5"], ["UTC (0)", "0"]
      ])],
      previousStatement: null, nextStatement: null, colour: HORA,
      tooltip: "Pide la hora exacta a un servidor de internet (pool.ntp.org) y pone en hora el reloj de la ESP32. Antes conecta la ESP32 al WiFi."
    },
    {
      type: "ntp_ok", message0: "🕒 ¿ya tiene la hora de internet?",
      output: "Boolean", colour: HORA,
      tooltip: "Verdadero si «poner la hora de internet» funcionó."
    },
    {
      type: "ntp_part", message0: "🕒 %1 actual",
      args0: [lista("PART", [
        ["hora (0-23)", "3"], ["minuto", "4"], ["segundo", "5"], ["día del mes", "2"], ["mes", "1"], ["año", "0"],
        ["día de la semana (0 = lunes)", "6"]
      ])],
      output: "Number", colour: HORA,
      tooltip: "Una parte de la fecha y hora actuales, ya en tu zona."
    },
    {
      type: "ntp_text", message0: "🕒 %1 como texto",
      args0: [lista("FMT", [["hora (13:05:09)", "HORA"], ["fecha (16/09/2026)", "FECHA"], ["día de la semana (lunes)", "DIA"]])],
      output: "String", colour: HORA,
      tooltip: "La fecha u hora actual lista para mostrar en una pantalla o mandar por Telegram."
    },

    /* ── MQTT ────────────────────────────────────────────────── */
    {
      type: "mqtt_connect", message0: "📡 MQTT conectar a %1 puerto %2 usuario %3 contraseña %4",
      args0: [txt("SERVER"), { type: "input_value", name: "PORT", check: "Number" }, txt("USER"), txt("PASS")],
      inputsInline: false, previousStatement: null, nextStatement: null, colour: MQ,
      tooltip: "Se conecta a un servidor (broker) MQTT. Los públicos de prueba no piden usuario: deja usuario y contraseña vacíos. Antes conecta la ESP32 al WiFi."
    },
    {
      type: "mqtt_publish", message0: "📡 MQTT publicar %1 en el tema %2",
      args0: [val("MSG"), txt("TOPIC")], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: MQ,
      tooltip: "Manda un valor a un tema. Todos los que estén suscritos a ese tema lo reciben."
    },
    {
      type: "mqtt_subscribe", message0: "📡 MQTT suscribirse al tema %1",
      args0: [txt("TOPIC")], inputsInline: true,
      previousStatement: null, nextStatement: null, colour: MQ,
      tooltip: "A partir de ahora llegan los mensajes de ese tema. El + sirve para un nivel cualquiera y el # para todo lo que sigue."
    },
    {
      type: "mqtt_check", message0: "📡 ¿llegó un mensaje MQTT?",
      output: "Boolean", colour: MQ,
      tooltip: "Revisa si llegó un mensaje de los temas suscritos. Si llegó, usa «tema» y «texto» del mensaje MQTT. Úsalo dentro del ciclo."
    },
    {
      type: "mqtt_message", message0: "📡 %1 del mensaje MQTT",
      args0: [lista("PART", [["texto", "MSG"], ["tema", "TOPIC"]])],
      output: "String", colour: MQ,
      tooltip: "Datos del último mensaje que llegó."
    },
    {
      type: "mqtt_connected", message0: "📡 ¿MQTT conectado?",
      output: "Boolean", colour: MQ,
      tooltip: "Verdadero si la conexión con el servidor MQTT está lista."
    },

    /* ── ThingSpeak ──────────────────────────────────────────── */
    {
      type: "ts_send", message0: "☁️ ThingSpeak enviar con clave de escritura %1 campo 1 %2 campo 2 %3 campo 3 %4 campo 4 %5",
      args0: [txt("KEY"), val("F1"), val("F2"), val("F3"), val("F4")],
      inputsInline: false, previousStatement: null, nextStatement: null, colour: TS,
      tooltip: "Manda datos a tu canal de ThingSpeak para verlos en gráficas en internet. Los campos vacíos no se mandan. ThingSpeak gratis acepta un envío cada 15 segundos: si mandas antes, el bloque espera."
    },
    {
      type: "ts_read", message0: "☁️ ThingSpeak último valor del campo %1 del canal %2 clave de lectura %3",
      args0: [lista("FIELD", [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["7", "7"], ["8", "8"]]),
        txt("CHANNEL"), txt("KEY")],
      inputsInline: true, output: "Number", colour: TS,
      tooltip: "Lee el último dato de un campo. Si el canal es público, deja la clave vacía. Si no se puede leer, da 0."
    },

    /* ── HTTP y WiFi extra ───────────────────────────────────── */
    {
      type: "http_post_ext", message0: "respuesta HTTP POST a %1 con datos %2",
      args0: [txt("URL"), val("DATA")], inputsInline: true, output: "String", colour: 210,
      tooltip: "Manda datos a una página. Si los datos son un diccionario, van como JSON. Da el texto de la respuesta (o vacío si falla)."
    },
    {
      type: "wifi_multi", message0: "📶 conectar a la primera red que haya: %1 red 1 %2 clave %3 %4 red 2 %5 clave %6 %7 red 3 %8 clave %9",
      args0: [{ type: "input_dummy" }, { type: "field_input", name: "S1", text: "Escuela" }, { type: "field_input", name: "P1", text: "" },
        { type: "input_dummy" }, { type: "field_input", name: "S2", text: "Casa" }, { type: "field_input", name: "P2", text: "" },
        { type: "input_dummy" }, { type: "field_input", name: "S3", text: "" }, { type: "field_input", name: "P3", text: "" }],
      previousStatement: null, nextStatement: null, colour: 210,
      tooltip: "Prueba las redes en orden y se queda con la primera que funcione: así el mismo programa sirve en la escuela y en casa. Deja vacía una red que no uses."
    },
    {
      type: "wifi_static_ip", message0: "📶 usar IP fija %1 máscara %2 puerta de enlace %3 DNS %4",
      args0: [{ type: "field_input", name: "IP", text: "192.168.1.50" }, { type: "field_input", name: "MASK", text: "255.255.255.0" },
        { type: "field_input", name: "GW", text: "192.168.1.1" }, { type: "field_input", name: "DNS", text: "8.8.8.8" }],
      previousStatement: null, nextStatement: null, colour: 210,
      tooltip: "La ESP32 siempre tendrá la misma dirección (útil para el panel web o los sockets). Ponlo después de conectar al WiFi. La IP debe estar libre en tu red."
    },
    {
      type: "wifi_hostname", message0: "📶 nombre de la placa en la red %1",
      args0: [{ type: "field_input", name: "NAME", text: "mi-esp32" }],
      previousStatement: null, nextStatement: null, colour: 210,
      tooltip: "Ponlo ANTES de conectar al WiFi. En muchas computadoras podrás abrir la placa como http://mi-esp32.local (solo letras, números y guiones)."
    }
  ]);

  Blockly.Blocks["wifi_hostname"].init = (function (initOriginal) {
    return function () {
      initOriginal.call(this);
      this.getField("NAME").setValidator(function (v) {
        return String(v).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "esp32";
      });
    };
  })(Blockly.Blocks["wifi_hostname"].init);

  /* ── Python (MicroPython) ───────────────────────────────────── */
  if (PY) {
    var pv = function (b, n, def) { return PY.valueToCode(b, n, PY.ORDER_NONE) || def; };
    var def = function (clave, codigo) { PY.definitions_[clave] = codigo; };
    var importa = function (m) { def("import_" + m.replace(/\./g, "_") + "_mod", "import " + m); };

    // Estado en listas (no variables sueltas): así funciona también dentro
    // de funciones, sin «global».
    var telegram = function () {
      importa("requests"); importa("gc");
      def("tg_estado", "_tg = ['', 0, 0, '', '']  # token, siguiente update, chat, texto, nombre");
      var revisar = PY.provideFunction_("tg_revisar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "():",
        "  gc.collect()",
        "  try:",
        "    r = requests.get('https://api.telegram.org/bot' + _tg[0] + '/getUpdates?limit=1&timeout=0&offset=' + str(_tg[1]), timeout=10)",
        "    datos = r.json()",
        "    r.close()",
        "  except Exception as e:",
        "    print('Telegram: no se pudo revisar ->', e)",
        "    return False",
        "  if not datos.get('ok'):",
        "    print('Telegram: revisa el token ->', datos.get('description'))",
        "    return False",
        "  for u in datos.get('result', []):",
        "    _tg[1] = u['update_id'] + 1",
        "    m = u.get('message') or u.get('edited_message')",
        "    if m and 'text' in m:",
        "      _tg[2] = m['chat']['id']",
        "      _tg[3] = m['text']",
        "      _tg[4] = m.get('from', {}).get('first_name', '')",
        "      return True",
        "  return False"]);
      var enviar = PY.provideFunction_("tg_enviar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(texto, chat):",
        "  gc.collect()",
        "  try:",
        "    r = requests.post('https://api.telegram.org/bot' + _tg[0] + '/sendMessage', json={'chat_id': chat, 'text': str(texto)}, timeout=10)",
        "    r.close()",
        "  except Exception as e:",
        "    print('Telegram: no se pudo enviar ->', e)"]);
      return { revisar: revisar, enviar: enviar };
    };
    PY["tg_init"] = function (b) {
      telegram();
      return "_tg[0] = " + pv(b, "TOKEN", "''") + "\n";
    };
    PY["tg_check"] = function () {
      return [telegram().revisar + "()", PY.ORDER_FUNCTION_CALL];
    };
    PY["tg_message"] = function (b) {
      telegram();
      return ["_tg[" + { TEXT: 3, CHAT: 2, NAME: 4 }[b.getFieldValue("PART")] + "]", PY.ORDER_MEMBER];
    };
    PY["tg_send"] = function (b) {
      return telegram().enviar + "(" + pv(b, "TEXT", "''") + ", " + pv(b, "CHAT", "_tg[2]") + ")\n";
    };

    var hora = function () {
      importa("time"); importa("ntptime");
      def("ntp_estado", "_ntp = [0, False]  # segundos de la zona, ya tiene la hora");
      return PY.provideFunction_("hora_local", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "():",
        "  return time.localtime(time.time() + _ntp[0])"]);
    };
    PY["ntp_sync"] = function (b) {
      hora();
      var f = PY.provideFunction_("poner_hora_internet", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(zona):",
        "  _ntp[0] = zona * 3600",
        "  for intento in range(3):",
        "    try:",
        "      ntptime.settime()",
        "      _ntp[1] = True",
        "      return",
        "    except Exception as e:",
        "      print('Hora por internet: intento', intento + 1, '->', e)",
        "      time.sleep(1)"]);
      return f + "(" + b.getFieldValue("ZONE") + ")\n";
    };
    PY["ntp_ok"] = function () {
      hora();
      return ["_ntp[1]", PY.ORDER_MEMBER];
    };
    PY["ntp_part"] = function (b) {
      return [hora() + "()[" + b.getFieldValue("PART") + "]", PY.ORDER_MEMBER];
    };
    PY["ntp_text"] = function (b) {
      var h = hora(), fmt = b.getFieldValue("FMT");
      if (fmt === "HORA") return ["'{:02d}:{:02d}:{:02d}'.format(*" + h + "()[3:6])", PY.ORDER_FUNCTION_CALL];
      if (fmt === "FECHA") return ["'{2:02d}/{1:02d}/{0}'.format(*" + h + "()[0:3])", PY.ORDER_FUNCTION_CALL];
      return ["('lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo')[" + h + "()[6]]", PY.ORDER_MEMBER];
    };

    var mqtt = function () {
      importa("machine"); importa("time");
      def("import_umqtt_simple", "from umqtt.simple import MQTTClient");
      def("mqtt_estado", "_mqtt = [None, None, '', 0]  # cliente, tema, texto, último ping");
      return PY.provideFunction_("mqtt_llego", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(tema, msg):",
        "  _mqtt[1] = tema.decode()",
        "  _mqtt[2] = msg.decode()"]);
    };
    PY["mqtt_connect"] = function (b) {
      var llego = mqtt();
      var f = PY.provideFunction_("mqtt_conectar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(servidor, puerto, usuario, clave):",
        "  cid = 'esp32-' + ''.join('{:02x}'.format(x) for x in machine.unique_id())",
        "  try:",
        "    c = MQTTClient(cid, servidor, port=int(puerto), user=usuario or None, password=clave or None, keepalive=60)",
        "    c.set_callback(" + llego + ")",
        "    c.connect()",
        "    _mqtt[0] = c",
        "    _mqtt[3] = time.ticks_ms()",
        "    print('MQTT: conectado a', servidor)",
        "  except Exception as e:",
        "    _mqtt[0] = None",
        "    print('MQTT: no se pudo conectar ->', e)"]);
      return f + "(" + pv(b, "SERVER", "'broker.hivemq.com'") + ", " + pv(b, "PORT", "1883") + ", " +
        pv(b, "USER", "''") + ", " + pv(b, "PASS", "''") + ")\n";
    };
    PY["mqtt_publish"] = function (b) {
      mqtt();
      var f = PY.provideFunction_("mqtt_publicar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(tema, valor):",
        "  if _mqtt[0] is None:",
        "    print('MQTT: primero conecta')",
        "    return",
        "  try:",
        "    _mqtt[0].publish(str(tema), str(valor))",
        "    _mqtt[3] = time.ticks_ms()",
        "  except Exception as e:",
        "    _mqtt[0] = None",
        "    print('MQTT: se perdió la conexión ->', e)"]);
      return f + "(" + pv(b, "TOPIC", "''") + ", " + pv(b, "MSG", "''") + ")\n";
    };
    PY["mqtt_subscribe"] = function (b) {
      mqtt();
      var f = PY.provideFunction_("mqtt_suscribir", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(tema):",
        "  if _mqtt[0] is None:",
        "    print('MQTT: primero conecta')",
        "    return",
        "  try:",
        "    _mqtt[0].subscribe(str(tema))",
        "  except Exception as e:",
        "    _mqtt[0] = None",
        "    print('MQTT: se perdió la conexión ->', e)"]);
      return f + "(" + pv(b, "TOPIC", "''") + ")\n";
    };
    PY["mqtt_check"] = function () {
      mqtt();
      // Cada 30 s manda un ping: si no, el servidor corta la conexión
      // cuando el programa solo escucha y no publica.
      var f = PY.provideFunction_("mqtt_revisar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "():",
        "  if _mqtt[0] is None:",
        "    return False",
        "  _mqtt[1] = None",
        "  try:",
        "    if time.ticks_diff(time.ticks_ms(), _mqtt[3]) > 30000:",
        "      _mqtt[0].ping()",
        "      _mqtt[3] = time.ticks_ms()",
        "    _mqtt[0].check_msg()",
        "  except Exception as e:",
        "    _mqtt[0] = None",
        "    print('MQTT: se perdió la conexión ->', e)",
        "  return _mqtt[1] is not None"]);
      return [f + "()", PY.ORDER_FUNCTION_CALL];
    };
    PY["mqtt_message"] = function (b) {
      mqtt();
      return [b.getFieldValue("PART") === "TOPIC" ? "(_mqtt[1] or '')" : "_mqtt[2]", PY.ORDER_ATOMIC];
    };
    PY["mqtt_connected"] = function () {
      mqtt();
      return ["(_mqtt[0] is not None)", PY.ORDER_ATOMIC];
    };

    PY["ts_send"] = function (b) {
      importa("requests"); importa("gc"); importa("time");
      def("ts_estado", "_ts = [None]  # momento del último envío a ThingSpeak");
      var f = PY.provideFunction_("thingspeak_enviar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(clave, campos):",
        "  # ThingSpeak gratis acepta un envío cada 15 s.",
        "  if _ts[0] is not None:",
        "    falta = 15500 - time.ticks_diff(time.ticks_ms(), _ts[0])",
        "    if falta > 0:",
        "      time.sleep_ms(falta)",
        "  url = 'https://api.thingspeak.com/update?api_key=' + str(clave)",
        "  for i, valor in enumerate(campos):",
        "    if valor is not None:",
        "      url += '&field' + str(i + 1) + '=' + str(valor)",
        "  gc.collect()",
        "  try:",
        "    r = requests.get(url, timeout=10)",
        "    if r.text.strip() == '0':",
        "      print('ThingSpeak: no aceptó el dato (revisa la clave de escritura)')",
        "    r.close()",
        "  except Exception as e:",
        "    print('ThingSpeak: no se pudo enviar ->', e)",
        "  _ts[0] = time.ticks_ms()"]);
      var campos = ["F1", "F2", "F3", "F4"].map(function (n) { return PY.valueToCode(b, n, PY.ORDER_NONE) || "None"; });
      return f + "(" + pv(b, "KEY", "''") + ", [" + campos.join(", ") + "])\n";
    };
    PY["ts_read"] = function (b) {
      importa("requests"); importa("gc");
      var f = PY.provideFunction_("thingspeak_leer", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(canal, campo, clave):",
        "  url = 'https://api.thingspeak.com/channels/' + str(canal) + '/fields/' + str(campo) + '/last.json'",
        "  if clave:",
        "    url += '?api_key=' + str(clave)",
        "  gc.collect()",
        "  try:",
        "    r = requests.get(url, timeout=10)",
        "    dato = r.json().get('field' + str(campo))",
        "    r.close()",
        "    return float(dato)",
        "  except Exception as e:",
        "    print('ThingSpeak: no se pudo leer ->', e)",
        "    return 0"]);
      return [f + "(" + pv(b, "CHANNEL", "''") + ", " + b.getFieldValue("FIELD") + ", " + pv(b, "KEY", "''") + ")", PY.ORDER_FUNCTION_CALL];
    };

    PY["http_post_ext"] = function (b) {
      importa("requests"); importa("gc");
      var f = PY.provideFunction_("http_post", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(url, datos):",
        "  gc.collect()",
        "  try:",
        "    if isinstance(datos, dict):",
        "      r = requests.post(url, json=datos, timeout=10)",
        "    else:",
        "      r = requests.post(url, data=str(datos), timeout=10)",
        "    texto = r.text",
        "    r.close()",
        "    return texto",
        "  except Exception as e:",
        "    print('HTTP POST: no se pudo ->', e)",
        "    return ''"]);
      return [f + "(" + pv(b, "URL", "''") + ", " + pv(b, "DATA", "''") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["wifi_multi"] = function (b) {
      importa("network"); importa("time");
      var f = PY.provideFunction_("wifi_conectar_primera", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(redes):",
        "  sta = network.WLAN(network.STA_IF)",
        "  sta.active(True)",
        "  visibles = [r[0].decode() for r in sta.scan()]",
        "  for nombre, clave in redes:",
        "    if not nombre or nombre not in visibles:",
        "      continue",
        "    print('WiFi: conectando a', nombre)",
        "    sta.connect(nombre, clave)",
        "    for _ in range(20):",
        "      if sta.isconnected():",
        "        print('WiFi: conectado a', nombre, '-> IP', sta.ifconfig()[0])",
        "        return True",
        "      time.sleep(0.5)",
        "    sta.disconnect()",
        "  print('WiFi: no se encontró ninguna de las redes')",
        "  return False"]);
      var red = function (s, p) { return "(" + JSON.stringify(b.getFieldValue(s)) + ", " + JSON.stringify(b.getFieldValue(p)) + ")"; };
      return f + "([" + red("S1", "P1") + ", " + red("S2", "P2") + ", " + red("S3", "P3") + "])\n";
    };
    PY["wifi_static_ip"] = function (b) {
      importa("network");
      var q = function (n) { return JSON.stringify(b.getFieldValue(n)); };
      return "network.WLAN(network.STA_IF).ifconfig((" + q("IP") + ", " + q("MASK") + ", " + q("GW") + ", " + q("DNS") + "))\n";
    };
    PY["wifi_hostname"] = function (b) {
      importa("network");
      return "network.hostname(" + JSON.stringify(b.getFieldValue("NAME")) + ")\n";
    };
  }

  /* ── JavaScript (Juegos): no hay WiFi, no hacen nada ────────── */
  if (JS) {
    ["tg_init", "tg_send", "ntp_sync", "mqtt_connect", "mqtt_publish", "mqtt_subscribe",
      "ts_send", "wifi_multi", "wifi_static_ip", "wifi_hostname"].forEach(function (t) {
      JS[t] = function () { return ""; };
    });
    var valores = orden({ tg_check: "false", ntp_ok: "false", mqtt_check: "false", mqtt_connected: "false",
      tg_message: "''", ntp_part: "0", ntp_text: "''", mqtt_message: "''", ts_read: "0", http_post_ext: "''" });
    Object.keys(valores).forEach(function (t) {
      JS[t] = function () { return [valores[t], JS.ORDER_ATOMIC]; };
    });
  }
})();
