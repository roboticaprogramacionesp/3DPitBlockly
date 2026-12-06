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
  var TG = "#2AA3DD", HORA = "#5C81A6", MQ = "#8E44AD";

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
    }
  ]);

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
  }

  /* ── JavaScript (Juegos): no hay WiFi, no hacen nada ────────── */
  if (JS) {
    ["tg_init", "tg_send", "ntp_sync", "mqtt_connect", "mqtt_publish", "mqtt_subscribe"].forEach(function (t) {
      JS[t] = function () { return ""; };
    });
    var valores = orden({ tg_check: "false", ntp_ok: "false", mqtt_check: "false", mqtt_connected: "false",
      tg_message: "''", ntp_part: "0", ntp_text: "''", mqtt_message: "''" });
    Object.keys(valores).forEach(function (t) {
      JS[t] = function () { return [valores[t], JS.ORDER_ATOMIC]; };
    });
  }
})();
