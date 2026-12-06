/* ══════════════════════════════════════════════════════════════
   bloques_memoria_efectos.js

   💾 Memoria (categoría Archivos): valores que NO se borran al apagar
      la ESP32 (un récord, una calibración, un contador de usos). Se
      guardan con json en el archivo memoria_3dpit.json de la placa.
      En los Juegos se guardan solo mientras corre el juego.

   🌈 Efectos NeoPixel (categoría NeoPixel): arcoíris, persecución,
      respirar, cometa y chispas. Corren solos en segundo plano con un
      machine.Timer (el 3), así el resto del programa sigue normal,
      incluso con «esperar». Un efecto a la vez: iniciar otro cambia el
      anterior. En los Juegos no hacen nada.
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var MEM = 290, NEO = "#E64A19";
  var ARCHIVO = "memoria_3dpit.json";

  Blockly.defineBlocksWithJsonArray([
    {
      type: "mem_save", message0: "💾 guardar en la memoria %1 el valor %2",
      args0: [{ type: "input_value", name: "KEY", check: "String" }, { type: "input_value", name: "VALUE" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: MEM,
      tooltip: "Guarda un valor con un nombre. No se borra al apagar la ESP32. Sirve para números, textos, listas y verdadero/falso. No lo uses muchas veces por segundo: la memoria se desgasta."
    },
    {
      type: "mem_get", message0: "💾 valor guardado en %1 (si no hay: %2)",
      args0: [{ type: "input_value", name: "KEY", check: "String" }, { type: "input_value", name: "DEFAULT" }],
      inputsInline: true, output: null, colour: MEM,
      tooltip: "Lee un valor guardado. Si todavía no hay nada con ese nombre, da el valor de respaldo."
    },
    {
      type: "mem_has", message0: "💾 ¿hay algo guardado en %1?",
      args0: [{ type: "input_value", name: "KEY", check: "String" }],
      inputsInline: true, output: "Boolean", colour: MEM,
      tooltip: "Verdadero si ya se guardó algo con ese nombre."
    },
    {
      type: "mem_delete", message0: "💾 borrar de la memoria %1",
      args0: [{ type: "input_value", name: "KEY", check: "String" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: MEM,
      tooltip: "Borra el valor guardado con ese nombre."
    },
    {
      type: "neo_effect_start", message0: "🌈 NeoPixel %1 efecto %2 color %3 velocidad %4",
      args0: [
        { type: "field_input", name: "NAME", text: "np" },
        { type: "field_dropdown", name: "EFFECT", options: [["arcoíris", "ARCOIRIS"], ["persecución", "PERSECUCION"], ["respirar", "RESPIRAR"], ["cometa", "COMETA"], ["chispas", "CHISPAS"]] },
        { type: "input_value", name: "COLOR", check: "Colour" },
        { type: "field_dropdown", name: "SPEED", options: [["normal", "40"], ["lenta", "80"], ["rápida", "20"]] }
      ],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: NEO,
      tooltip: "El efecto corre solo en segundo plano: el programa puede seguir haciendo otras cosas. El arcoíris no usa el color. Usa el Timer 3 de la ESP32."
    },
    {
      type: "neo_effect_stop", message0: "🌈 NeoPixel %1 detener efecto y apagar",
      args0: [{ type: "field_input", name: "NAME", text: "np" }],
      previousStatement: null, nextStatement: null, colour: NEO,
      tooltip: "Detiene el efecto y apaga todos los LEDs."
    }
  ]);

  if (PY) {
    var v = function (b, n, d) { return PY.valueToCode(b, n, PY.ORDER_NONE) || d; };
    var memoria = function () {
      PY.definitions_["import_json_mod"] = "import json";
      var leer = PY.provideFunction_("memoria_leer", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "():",
        "  try:",
        "    with open('" + ARCHIVO + "') as f:",
        "      return json.load(f)",
        "  except (OSError, ValueError):",
        "    return {}"]);
      var escribir = PY.provideFunction_("memoria_escribir", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(datos):",
        "  with open('" + ARCHIVO + "', 'w') as f:",
        "    json.dump(datos, f)"]);
      return { leer: leer, escribir: escribir };
    };
    PY["mem_save"] = function (b) {
      var m = memoria();
      var f = PY.provideFunction_("memoria_guardar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(nombre, valor):",
        "  datos = " + m.leer + "()",
        "  datos[str(nombre)] = valor",
        "  " + m.escribir + "(datos)"]);
      return f + "(" + v(b, "KEY", "'dato'") + ", " + v(b, "VALUE", "None") + ")\n";
    };
    PY["mem_get"] = function (b) {
      return [memoria().leer + "().get(str(" + v(b, "KEY", "'dato'") + "), " + v(b, "DEFAULT", "None") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["mem_has"] = function (b) {
      return ["str(" + v(b, "KEY", "'dato'") + ") in " + memoria().leer + "()", PY.ORDER_RELATIONAL];
    };
    PY["mem_delete"] = function (b) {
      var m = memoria();
      var f = PY.provideFunction_("memoria_borrar", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(nombre):",
        "  datos = " + m.leer + "()",
        "  if datos.pop(str(nombre), None) is not None:",
        "    " + m.escribir + "(datos)"]);
      return f + "(" + v(b, "KEY", "'dato'") + ")\n";
    };

    // Un objeto que avanza el efecto un paso en cada tic del Timer 3.
    var efectos = function () {
      PY.definitions_["import_machine_mod"] = "import machine";
      PY.definitions_["import_random_mod"] = "import random";
      var clase = PY.provideFunction_("EfectoNeoPixel", [
        "class " + PY.FUNCTION_NAME_PLACEHOLDER_ + ":",
        "  def __init__(self):",
        "    self.tira = None",
        "    self.timer = None",
        "  def iniciar(self, tira, tipo, color, ms):",
        "    self.detener()",
        "    self.tira, self.tipo, self.color, self.paso = tira, tipo, tuple(color)[:3], 0",
        "    self.timer = machine.Timer(3)",
        "    self.timer.init(period=ms, mode=machine.Timer.PERIODIC, callback=self.avanzar)",
        "  def detener(self):",
        "    if self.timer:",
        "      self.timer.deinit()",
        "      self.timer = None",
        "  def rueda(self, p):",
        "    p = p % 255",
        "    if p < 85:",
        "      return (255 - p * 3, p * 3, 0)",
        "    if p < 170:",
        "      p -= 85",
        "      return (0, 255 - p * 3, p * 3)",
        "    p -= 170",
        "    return (p * 3, 0, 255 - p * 3)",
        "  def escala(self, c, k):",
        "    return (int(c[0] * k), int(c[1] * k), int(c[2] * k))",
        "  def avanzar(self, t=None):",
        "    tira, n, c, p = self.tira, len(self.tira), self.color, self.paso",
        "    if self.tipo == 'ARCOIRIS':",
        "      for i in range(n):",
        "        tira[i] = self.rueda(i * 256 // n + p * 3)",
        "    elif self.tipo == 'PERSECUCION':",
        "      for i in range(n):",
        "        tira[i] = c if (i + p) % 3 == 0 else (0, 0, 0)",
        "    elif self.tipo == 'RESPIRAR':",
        "      tira.fill(self.escala(c, abs(p % 50 - 25) / 25))",
        "    elif self.tipo == 'COMETA':",
        "      tira.fill((0, 0, 0))",
        "      for k in range(5):",
        "        tira[(p - k) % n] = self.escala(c, (5 - k) / 5)",
        "    else:",
        "      for i in range(n):",
        "        tira[i] = self.escala(tira[i], 0.6)",
        "      tira[random.randint(0, n - 1)] = c",
        "    tira.write()",
        "    self.paso = p + 1"]);
      PY.definitions_["efecto_neopixel"] = "_efecto_neo = " + clase + "()";
    };
    PY["neo_effect_start"] = function (b) {
      efectos();
      return "_efecto_neo.iniciar(" + b.getFieldValue("NAME") + ", '" + b.getFieldValue("EFFECT") + "', " +
        v(b, "COLOR", "(255, 0, 0)") + ", " + b.getFieldValue("SPEED") + ")\n";
    };
    PY["neo_effect_stop"] = function (b) {
      efectos();
      var n = b.getFieldValue("NAME");
      return "_efecto_neo.detener()\n" + n + ".fill((0, 0, 0))\n" + n + ".write()\n";
    };
  }

  if (JS) {
    // Juegos: la memoria vive mientras corre el juego.
    var jv = function (b, n, d) { return JS.valueToCode(b, n, JS.ORDER_NONE) || d; };
    var mem = function () { JS.definitions_["memoria_3dpit"] = "var _memoria3dpit = {};"; };
    JS["mem_save"] = function (b) { mem(); return "_memoria3dpit[String(" + jv(b, "KEY", "'dato'") + ")] = " + jv(b, "VALUE", "null") + ";\n"; };
    JS["mem_get"] = function (b) {
      mem();
      var k = "String(" + jv(b, "KEY", "'dato'") + ")";
      return ["(" + k + " in _memoria3dpit ? _memoria3dpit[" + k + "] : " + jv(b, "DEFAULT", "null") + ")", JS.ORDER_CONDITIONAL];
    };
    JS["mem_has"] = function (b) { mem(); return ["(String(" + jv(b, "KEY", "'dato'") + ") in _memoria3dpit)", JS.ORDER_ATOMIC]; };
    JS["mem_delete"] = function (b) { mem(); return "delete _memoria3dpit[String(" + jv(b, "KEY", "'dato'") + ")];\n"; };
    JS["neo_effect_start"] = function () { return ""; };
    JS["neo_effect_stop"] = function () { return ""; };
  }
})();
