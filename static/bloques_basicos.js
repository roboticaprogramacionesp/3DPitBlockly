/* ══════════════════════════════════════════════════════════════
   bloques_basicos.js — Bloques extra de Matemáticas y Textos.

   Cada bloque trae su generador de Python (MicroPython del firmware,
   sin librerías extra) y de JavaScript: "Ejecutar" genera Python
   primero, y los Juegos corren el JavaScript en el intérprete
   (JS-Interpreter, solo ES5: nada de startsWith, => ni let).
   No cambia ningún bloque que ya existía.
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;

  function num(nombre) { return { type: "input_value", name: nombre, check: "Number" }; }
  function txt(nombre) { return { type: "input_value", name: nombre, check: "String" }; }
  function lista(nombre, opciones) { return { type: "field_dropdown", name: nombre, options: opciones }; }
  function decimales(nombre) {
    return lista(nombre, ["0", "1", "2", "3", "4", "5", "6"].map(function (d) { return [d, d]; }));
  }

  Blockly.defineBlocksWithJsonArray([
    /* ── Matemáticas ─────────────────────────────────────────── */
    {
      type: "math_min_max", message0: "%1 entre %2 y %3",
      args0: [lista("OP", [["el menor", "MIN"], ["el mayor", "MAX"]]), num("A"), num("B")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "Devuelve el menor o el mayor de dos números."
    },
    {
      type: "math_floor_div", message0: "cociente entero de %1 ÷ %2",
      args0: [num("A"), num("B")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "División sin decimales: 7 ÷ 2 da 3. El residuo se obtiene con el bloque de residuo."
    },
    {
      type: "math_round_dec", message0: "redondear %1 a %2 decimales",
      args0: [num("NUM"), decimales("DEC")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "Redondea un número dejando los decimales que elijas, por ejemplo 3.14159 → 3.14."
    },
    {
      type: "math_random_between", message0: "decimal al azar entre %1 y %2",
      args0: [num("A"), num("B")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "Un número con decimales al azar entre los dos límites."
    },
    {
      type: "math_deg_rad", message0: "convertir %1 de %2",
      args0: [num("NUM"), lista("OP", [["grados a radianes", "RAD"], ["radianes a grados", "DEG"]])],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "180 grados son π radianes (unos 3.1416)."
    },
    {
      type: "math_log_base", message0: "logaritmo de %1 en base %2",
      args0: [num("NUM"), num("BASE")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "A qué número hay que elevar la base para obtener el valor. Ejemplo: logaritmo de 8 en base 2 = 3."
    },
    {
      type: "math_bitwise", message0: "%1 %2 %3",
      args0: [num("A"), lista("OP", [
        ["<< (recorrer a la izquierda)", "LSHIFT"], [">> (recorrer a la derecha)", "RSHIFT"],
        ["& (y de bits)", "AND"], ["| (o de bits)", "OR"], ["^ (o exclusivo de bits)", "XOR"]
      ]), num("B")],
      inputsInline: true, output: "Number", colour: 230,
      tooltip: "Operaciones con los bits de números enteros. Útiles con registros de sensores I2C y SPI."
    },
    {
      type: "math_hex", message0: "hexadecimal 0x %1",
      args0: [{ type: "field_input", name: "HEX", text: "FF" }],
      output: "Number", colour: 230,
      tooltip: "Un número escrito en hexadecimal (0-9 y A-F), como las direcciones I2C: 0x3C."
    },

    /* ── Textos ──────────────────────────────────────────────── */
    {
      type: "text_decimals", message0: "texto de %1 con %2 decimales",
      args0: [num("NUM"), decimales("DEC")],
      inputsInline: true, output: "String", colour: 160,
      tooltip: "Convierte un número en texto con decimales fijos: 23.456 con 1 decimal → \"23.5\". Ideal para mostrar lecturas de sensores."
    },
    {
      type: "text_number_base", message0: "texto de %1 en %2",
      args0: [num("NUM"), lista("BASE", [["hexadecimal (0x…)", "HEX"], ["binario (0b…)", "BIN"]])],
      inputsInline: true, output: "String", colour: 160,
      tooltip: "Escribe un número entero en hexadecimal o en binario: 255 → \"0xff\" o \"0b11111111\"."
    },
    {
      type: "text_special_char", message0: "carácter %1",
      args0: [lista("CHAR", [
        ["salto de línea", "LF"], ["tabulador", "TAB"], ["comillas dobles \"", "DQ"],
        ["comilla simple '", "SQ"], ["diagonal invertida \\", "BS"]
      ])],
      output: "String", colour: 160,
      tooltip: "Caracteres que no se pueden escribir directo en un bloque de texto."
    },
    {
      type: "text_compare_ext", message0: "%1 %2 %3",
      args0: [txt("A"), lista("OP", [
        ["es igual (sin importar mayúsculas) a", "IGUAL"], ["empieza con", "EMPIEZA"],
        ["termina con", "TERMINA"], ["contiene", "CONTIENE"]
      ]), txt("B")],
      inputsInline: true, output: "Boolean", colour: 160,
      tooltip: "Compara dos textos. Da verdadero o falso."
    },
    {
      type: "text_char_code", message0: "código de la letra %1",
      args0: [txt("TEXT")],
      inputsInline: true, output: "Number", colour: 160,
      tooltip: "El número que la computadora usa para la primera letra del texto: \"A\" → 65."
    },
    {
      type: "text_from_code", message0: "letra del código %1",
      args0: [num("NUM")],
      inputsInline: true, output: "String", colour: 160,
      tooltip: "La letra que corresponde a un código: 65 → \"A\"."
    },
    {
      type: "text_comment", message0: "💬 nota: %1",
      args0: [{ type: "field_input", name: "TEXT", text: "explica aquí tu programa" }],
      previousStatement: null, nextStatement: null, colour: 160,
      tooltip: "Una nota para quien lea el programa. No hace nada al ejecutarse: en Python queda como comentario #."
    },

    /* ── Lógica ──────────────────────────────────────────────── */
    {
      type: "logic_is_null", message0: "¿%1 es nulo?",
      args0: [{ type: "input_value", name: "VALUE" }],
      inputsInline: true, output: "Boolean", colour: 210,
      tooltip: "Verdadero si el valor es nulo (None en Python): todavía no tiene nada. Cero, falso o un texto vacío NO son nulos."
    },

    /* ── Listas ──────────────────────────────────────────────── */
    {
      type: "lists_extend_ext", message0: "a la lista %1 agregarle todo lo de %2",
      args0: [{ type: "input_value", name: "LIST", check: "Array" }, { type: "input_value", name: "OTHER", check: "Array" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 260,
      tooltip: "Pega al final de la primera lista todos los elementos de la segunda."
    },
    {
      type: "lists_clear_ext", message0: "vaciar la lista %1",
      args0: [{ type: "input_value", name: "LIST", check: "Array" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 260,
      tooltip: "Quita todos los elementos: la lista queda vacía, pero sigue existiendo."
    },
    {
      type: "lists_copy_ext", message0: "copia de la lista %1",
      args0: [{ type: "input_value", name: "LIST", check: "Array" }],
      inputsInline: true, output: "Array", colour: 260,
      tooltip: "Una lista nueva con los mismos elementos. Si cambias la copia, la original no cambia."
    },

    /* ── Tiempo ──────────────────────────────────────────────── */
    {
      type: "time_wait_until", message0: "esperar %1 que %2",
      args0: [lista("MODE", [["hasta", "UNTIL"], ["mientras", "WHILE"]]), { type: "input_value", name: "COND", check: "Boolean" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 120,
      tooltip: "Detiene el programa hasta que la condición se cumpla (o mientras se cumpla). Ejemplo: esperar hasta que se presione el botón."
    },
    {
      type: "time_stopwatch_reset", message0: "⏱️ reiniciar cronómetro",
      previousStatement: null, nextStatement: null, colour: 120,
      tooltip: "Pone el cronómetro en cero. El cronómetro empieza a contar cuando arranca el programa."
    },
    {
      type: "time_stopwatch_get", message0: "⏱️ segundos del cronómetro",
      output: "Number", colour: 120,
      tooltip: "Cuántos segundos (con decimales) han pasado desde que se reinició el cronómetro."
    }
  ]);

  // El hexadecimal solo acepta 0-9 y A-F.
  Blockly.Blocks["math_hex"].init = (function (initOriginal) {
    return function () {
      initOriginal.call(this);
      this.getField("HEX").setValidator(function (v) {
        var limpio = String(v).replace(/^0x/i, "").replace(/[^0-9a-f]/gi, "").toUpperCase();
        return limpio || "0";
      });
    };
  })(Blockly.Blocks["math_hex"].init);

  // Literal de cada carácter: se escribe igual en Python y en JavaScript.
  var CAR = { LF: "'\\n'", TAB: "'\\t'", DQ: "'\"'", SQ: "\"'\"", BS: "'\\\\'" };
  var BITS = { LSHIFT: "<<", RSHIFT: ">>", AND: "&", OR: "|", XOR: "^" };
  function comentario(b) { return String(b.getFieldValue("TEXT") || "").replace(/[\r\n]+/g, " "); }

  /* ── Python (MicroPython) ───────────────────────────────────── */
  if (PY) {
    var pv = function (b, n, def) { return PY.valueToCode(b, n, PY.ORDER_NONE) || def; };
    var importa = function (m) { PY.definitions_["import_" + m] = "import " + m; };

    PY["math_min_max"] = function (b) {
      return [(b.getFieldValue("OP") === "MIN" ? "min(" : "max(") + pv(b, "A", "0") + ", " + pv(b, "B", "0") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["math_floor_div"] = function (b) {
      return ["(" + pv(b, "A", "0") + ") // (" + pv(b, "B", "1") + ")", PY.ORDER_MULTIPLICATIVE];
    };
    PY["math_round_dec"] = function (b) {
      return ["round(" + pv(b, "NUM", "0") + ", " + b.getFieldValue("DEC") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["math_random_between"] = function (b) {
      importa("random");
      return ["random.uniform(" + pv(b, "A", "0") + ", " + pv(b, "B", "1") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["math_deg_rad"] = function (b) {
      importa("math");
      var x = "(" + pv(b, "NUM", "0") + ")";
      return [b.getFieldValue("OP") === "RAD" ? x + " * math.pi / 180" : x + " * 180 / math.pi", PY.ORDER_MULTIPLICATIVE];
    };
    PY["math_log_base"] = function (b) {
      importa("math");
      return ["math.log(" + pv(b, "NUM", "1") + ") / math.log(" + pv(b, "BASE", "10") + ")", PY.ORDER_MULTIPLICATIVE];
    };
    PY["math_bitwise"] = function (b) {
      return ["(int(" + pv(b, "A", "0") + ") " + BITS[b.getFieldValue("OP")] + " int(" + pv(b, "B", "0") + "))", PY.ORDER_ATOMIC];
    };
    PY["math_hex"] = function (b) {
      return ["0x" + b.getFieldValue("HEX"), PY.ORDER_ATOMIC];
    };
    PY["text_decimals"] = function (b) {
      return ["'{:." + b.getFieldValue("DEC") + "f}'.format(" + pv(b, "NUM", "0") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["text_number_base"] = function (b) {
      return [(b.getFieldValue("BASE") === "HEX" ? "hex(" : "bin(") + "int(" + pv(b, "NUM", "0") + "))", PY.ORDER_FUNCTION_CALL];
    };
    PY["text_special_char"] = function (b) {
      return [CAR[b.getFieldValue("CHAR")], PY.ORDER_ATOMIC];
    };
    PY["text_compare_ext"] = function (b) {
      var a = "str(" + pv(b, "A", "''") + ")", c = "str(" + pv(b, "B", "''") + ")", op = b.getFieldValue("OP");
      if (op === "IGUAL") return [a + ".lower() == " + c + ".lower()", PY.ORDER_RELATIONAL];
      if (op === "EMPIEZA") return [a + ".startswith(" + c + ")", PY.ORDER_FUNCTION_CALL];
      if (op === "TERMINA") return [a + ".endswith(" + c + ")", PY.ORDER_FUNCTION_CALL];
      return [c + " in " + a, PY.ORDER_RELATIONAL];
    };
    PY["text_char_code"] = function (b) {
      return ["ord(str(" + pv(b, "TEXT", "' '") + ")[0])", PY.ORDER_FUNCTION_CALL];
    };
    PY["text_from_code"] = function (b) {
      return ["chr(int(" + pv(b, "NUM", "65") + "))", PY.ORDER_FUNCTION_CALL];
    };
    PY["text_comment"] = function (b) {
      return "# " + comentario(b) + "\n";
    };
    PY["logic_is_null"] = function (b) {
      return ["(" + pv(b, "VALUE", "None") + ") is None", PY.ORDER_RELATIONAL];
    };
    PY["lists_extend_ext"] = function (b) {
      return pv(b, "LIST", "[]") + ".extend(" + pv(b, "OTHER", "[]") + ")\n";
    };
    PY["lists_clear_ext"] = function (b) {
      return pv(b, "LIST", "[]") + ".clear()\n";
    };
    PY["lists_copy_ext"] = function (b) {
      return ["list(" + pv(b, "LIST", "[]") + ")", PY.ORDER_FUNCTION_CALL];
    };
    // "import time" con su propia clave: "import_time" ya la usa el bloque
    // esperar para su "from time import sleep...", y no se debe pisar.
    PY["time_wait_until"] = function (b) {
      importa_time();
      var c = PY.valueToCode(b, "COND", PY.ORDER_NONE) || "False";
      var cabeza = b.getFieldValue("MODE") === "UNTIL" ? "while not (" + c + "):\n" : "while " + c + ":\n";
      return cabeza + PY.INDENT + "time.sleep_ms(10)\n";
    };
    PY["time_stopwatch_reset"] = function () {
      cronometro_py();
      return "_cronometro[0] = time.ticks_ms()\n";
    };
    PY["time_stopwatch_get"] = function () {
      cronometro_py();
      return ["time.ticks_diff(time.ticks_ms(), _cronometro[0]) / 1000", PY.ORDER_MULTIPLICATIVE];
    };
  }
  function importa_time() { PY.definitions_["import_time_mod"] = "import time"; }
  // Lista de un elemento: así reiniciar funciona también dentro de una
  // función, sin necesitar "global".
  function cronometro_py() { importa_time(); PY.definitions_["cronometro"] = "_cronometro = [time.ticks_ms()]"; }

  /* ── JavaScript (Juegos, ES5) ───────────────────────────────── */
  if (JS) {
    var jv = function (b, n, def) { return JS.valueToCode(b, n, JS.ORDER_NONE) || def; };

    JS["math_min_max"] = function (b) {
      return [(b.getFieldValue("OP") === "MIN" ? "Math.min(" : "Math.max(") + jv(b, "A", "0") + ", " + jv(b, "B", "0") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["math_floor_div"] = function (b) {
      return ["Math.floor((" + jv(b, "A", "0") + ") / (" + jv(b, "B", "1") + "))", JS.ORDER_FUNCTION_CALL];
    };
    JS["math_round_dec"] = function (b) {
      var p = Math.pow(10, Number(b.getFieldValue("DEC")));
      return ["Math.round((" + jv(b, "NUM", "0") + ") * " + p + ") / " + p, JS.ORDER_DIVISION];
    };
    JS["math_random_between"] = function (b) {
      var f = JS.provideFunction_("azarEntre", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(a, b) {",
        "  return a + Math.random() * (b - a);",
        "}"]);
      return [f + "(" + jv(b, "A", "0") + ", " + jv(b, "B", "1") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["math_deg_rad"] = function (b) {
      var x = "(" + jv(b, "NUM", "0") + ")";
      return [b.getFieldValue("OP") === "RAD" ? x + " * Math.PI / 180" : x + " * 180 / Math.PI", JS.ORDER_DIVISION];
    };
    JS["math_log_base"] = function (b) {
      return ["Math.log(" + jv(b, "NUM", "1") + ") / Math.log(" + jv(b, "BASE", "10") + ")", JS.ORDER_DIVISION];
    };
    JS["math_bitwise"] = function (b) {
      return ["((" + jv(b, "A", "0") + ") " + BITS[b.getFieldValue("OP")] + " (" + jv(b, "B", "0") + "))", JS.ORDER_ATOMIC];
    };
    JS["math_hex"] = function (b) {
      return ["0x" + b.getFieldValue("HEX"), JS.ORDER_ATOMIC];
    };
    JS["text_decimals"] = function (b) {
      return ["Number(" + jv(b, "NUM", "0") + ").toFixed(" + b.getFieldValue("DEC") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["text_number_base"] = function (b) {
      var f = JS.provideFunction_("textoEnBase", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(n, base, prefijo) {",
        "  n = Math.floor(Number(n));",
        "  return (n < 0 ? '-' : '') + prefijo + Math.abs(n).toString(base);",
        "}"]);
      var hex = b.getFieldValue("BASE") === "HEX";
      return [f + "(" + jv(b, "NUM", "0") + ", " + (hex ? "16, '0x'" : "2, '0b'") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["text_special_char"] = function (b) {
      return [CAR[b.getFieldValue("CHAR")], JS.ORDER_ATOMIC];
    };
    JS["text_compare_ext"] = function (b) {
      var f = JS.provideFunction_("compararTextos", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(a, b, op) {",
        "  a = String(a); b = String(b);",
        "  if (op === 'IGUAL') return a.toLowerCase() === b.toLowerCase();",
        "  if (op === 'EMPIEZA') return a.substr(0, b.length) === b;",
        "  if (op === 'TERMINA') return b.length <= a.length && a.substr(a.length - b.length) === b;",
        "  return a.indexOf(b) !== -1;",
        "}"]);
      return [f + "(" + jv(b, "A", "''") + ", " + jv(b, "B", "''") + ", '" + b.getFieldValue("OP") + "')", JS.ORDER_FUNCTION_CALL];
    };
    JS["text_char_code"] = function (b) {
      return ["String(" + jv(b, "TEXT", "' '") + ").charCodeAt(0)", JS.ORDER_FUNCTION_CALL];
    };
    JS["text_from_code"] = function (b) {
      return ["String.fromCharCode(" + jv(b, "NUM", "65") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["text_comment"] = function (b) {
      return "// " + comentario(b) + "\n";
    };
    JS["logic_is_null"] = function (b) {
      return ["((" + jv(b, "VALUE", "null") + ") == null)", JS.ORDER_ATOMIC];
    };
    JS["lists_extend_ext"] = function (b) {
      var f = JS.provideFunction_("extenderLista", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(a, b) {",
        "  for (var i = 0; i < b.length; i++) a.push(b[i]);",
        "}"]);
      return f + "(" + jv(b, "LIST", "[]") + ", " + jv(b, "OTHER", "[]") + ");\n";
    };
    JS["lists_clear_ext"] = function (b) {
      return jv(b, "LIST", "[]") + ".splice(0);\n";
    };
    JS["lists_copy_ext"] = function (b) {
      return [jv(b, "LIST", "[]") + ".slice()", JS.ORDER_FUNCTION_CALL];
    };
    // sleep() es la espera del intérprete de los juegos (no congela la pantalla).
    JS["time_wait_until"] = function (b) {
      var c = JS.valueToCode(b, "COND", JS.ORDER_NONE) || "false";
      var cond = b.getFieldValue("MODE") === "UNTIL" ? "!(" + c + ")" : c;
      return "while (" + cond + ") {\n" + JS.INDENT + "sleep(10);\n}\n";
    };
    JS["time_stopwatch_reset"] = function () {
      JS.definitions_["cronometro"] = "var _cronometro = [Date.now()];";
      return "_cronometro[0] = Date.now();\n";
    };
    JS["time_stopwatch_get"] = function () {
      JS.definitions_["cronometro"] = "var _cronometro = [Date.now()];";
      return ["(Date.now() - _cronometro[0]) / 1000", JS.ORDER_DIVISION];
    };
  }
})();
