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
      type: "serial_plot", message0: "📈 graficar %1 = %2",
      args0: [{ type: "field_input", name: "NAME", text: "temperatura" }, num("VALUE")],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 160,
      tooltip: "Manda el valor al Monitor Serial como «nombre=valor». En sus pestañas 📈 Gráfica y 🗂️ Datos se ve en vivo. Usa un nombre distinto para cada dato."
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
    },

    /* ── Diccionarios ────────────────────────────────────────── */
    {
      type: "dict_get_default", message0: "en diccionario %1 obtener clave %2 y si no existe %3",
      args0: [{ type: "input_value", name: "DICT" }, { type: "input_value", name: "KEY" }, { type: "input_value", name: "DEFAULT" }],
      inputsInline: true, output: null, colour: 230,
      tooltip: "Como «obtener clave», pero si la clave no existe devuelve el valor de respaldo en lugar de marcar error."
    },
    {
      type: "dict_from_pairs", message0: "diccionario desde lista de pares %1",
      args0: [{ type: "input_value", name: "PAIRS", check: "Array" }],
      inputsInline: true, output: "Dictionary", colour: 230,
      tooltip: "Convierte una lista de pares [clave, valor] en diccionario. Ejemplo: [[\"nombre\", \"Ana\"]] → {\"nombre\": \"Ana\"}."
    },
    {
      type: "dict_update_ext", message0: "al diccionario %1 agregarle todo lo de %2",
      args0: [{ type: "input_value", name: "DICT" }, { type: "input_value", name: "OTHER" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 230,
      tooltip: "Copia las claves del segundo diccionario al primero. Si una clave ya existía, se queda con el valor nuevo."
    },
    {
      type: "dict_clear_ext", message0: "vaciar el diccionario %1",
      args0: [{ type: "input_value", name: "DICT" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: 230,
      tooltip: "Quita todas las claves: el diccionario queda vacío, pero sigue existiendo."
    },
    {
      type: "dict_copy_ext", message0: "copia del diccionario %1",
      args0: [{ type: "input_value", name: "DICT" }],
      inputsInline: true, output: "Dictionary", colour: 230,
      tooltip: "Un diccionario nuevo con las mismas claves. Si cambias la copia, el original no cambia."
    },

    /* ── Colores (Python: tupla (r, g, b) · Juegos: texto "#rrggbb") ─ */
    {
      type: "color_hsv", message0: "color con tono %1 ° saturación %2 % brillo %3 %",
      args0: [num("H"), num("S"), num("V")],
      inputsInline: true, output: "Colour", colour: 20,
      tooltip: "Tono de 0 a 360 (0 rojo, 120 verde, 240 azul), saturación y brillo de 0 a 100. Ideal para hacer arcoíris con NeoPixel: solo cambia el tono."
    },
    {
      type: "color_random", message0: "color al azar",
      output: "Colour", colour: 20,
      tooltip: "Un color cualquiera, diferente cada vez."
    },
    {
      type: "color_mix", message0: "mezclar %1 con %2 al %3 %",
      args0: [{ type: "input_value", name: "A", check: "Colour" }, { type: "input_value", name: "B", check: "Colour" }, num("P")],
      inputsInline: true, output: "Colour", colour: 20,
      tooltip: "0 % da el primer color, 100 % el segundo y 50 % la mitad de cada uno."
    },
    {
      type: "color_brightness", message0: "%1 con brillo al %2 %",
      args0: [{ type: "input_value", name: "COLOR", check: "Colour" }, num("P")],
      inputsInline: true, output: "Colour", colour: 20,
      tooltip: "Oscurece el color: 100 % lo deja igual, 50 % a la mitad y 0 % lo apaga (negro)."
    },
    {
      type: "color_hsv_part", message0: "%1 del color %2",
      args0: [lista("PART", [["tono (0-360)", "H"], ["saturación (0-100)", "S"], ["brillo (0-100)", "V"]]), { type: "input_value", name: "COLOR", check: "Colour" }],
      inputsInline: true, output: "Number", colour: 20,
      tooltip: "Separa un color en tono, saturación y brillo."
    },
    {
      type: "color_is", message0: "¿el color %1 es %2?",
      args0: [{ type: "input_value", name: "COLOR", check: "Colour" }, lista("NAME", [
        ["rojo", "RED"], ["naranja", "ORANGE"], ["amarillo", "YELLOW"], ["verde", "GREEN"], ["cian", "CYAN"],
        ["azul", "BLUE"], ["violeta", "VIOLET"], ["magenta", "MAGENTA"], ["blanco", "WHITE"], ["gris", "GREY"], ["negro", "BLACK"]
      ])],
      inputsInline: true, output: "Boolean", colour: 20,
      tooltip: "Decide a qué color se parece más, por su tono y su brillo. Útil con el sensor de color."
    },
    {
      type: "color_to_hex", message0: "texto #RRGGBB del color %1",
      args0: [{ type: "input_value", name: "COLOR", check: "Colour" }],
      inputsInline: true, output: "String", colour: 20,
      tooltip: "Escribe el color como en las páginas web: rojo → \"#ff0000\"."
    },
    {
      type: "color_from_hex", message0: "color desde el texto %1",
      args0: [txt("TEXT")],
      inputsInline: true, output: "Colour", colour: 20,
      tooltip: "Convierte un texto como \"#ff8800\" (o \"#f80\") en color."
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

  // Nombre de la serie para graficar: sin acentos ni símbolos (el Monitor
  // Serial descarta los caracteres con acento que llegan por el puerto).
  function nombreSerie(v) {
    var t = String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9_ ]/g, "_").replace(/^[^A-Za-z_]+/, "").replace(/[_ ]+$/, "").slice(0, 30);
    return t || "dato";
  }
  Blockly.Blocks["serial_plot"].init = (function (initOriginal) {
    return function () {
      initOriginal.call(this);
      this.getField("NAME").setValidator(nombreSerie);
    };
  })(Blockly.Blocks["serial_plot"].init);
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
    PY["serial_plot"] = function (b) {
      return "print('" + nombreSerie(b.getFieldValue("NAME")) + "=' + str(" + pv(b, "VALUE", "0") + "))\n";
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
    // En los juegos no hay puerto serial: el bloque no hace nada.
    JS["serial_plot"] = function () {
      return "";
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

  /* ── Diccionarios y Colores ─────────────────────────────────── */
  if (PY) {
    var pd = function (b, n, def) { return PY.valueToCode(b, n, PY.ORDER_NONE) || def; };
    var pyHsvARgb = function () {
      return PY.provideFunction_("hsv_a_rgb", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(h, s, v):",
        "  h = (h % 360) / 60",
        "  s = max(0, min(100, s)) / 100",
        "  v = max(0, min(100, v)) / 100",
        "  c = v * s",
        "  x = c * (1 - abs(h % 2 - 1))",
        "  r, g, b = ((c, x, 0), (x, c, 0), (0, c, x), (0, x, c), (x, 0, c), (c, 0, x))[int(h) % 6]",
        "  m = v - c",
        "  return (int((r + m) * 255 + 0.5), int((g + m) * 255 + 0.5), int((b + m) * 255 + 0.5))"]);
    };
    var pyRgbAHsv = function () {
      return PY.provideFunction_("rgb_a_hsv", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(color):",
        "  r, g, b = color[0] / 255, color[1] / 255, color[2] / 255",
        "  mx = max(r, g, b)",
        "  d = mx - min(r, g, b)",
        "  if d == 0:",
        "    h = 0",
        "  elif mx == r:",
        "    h = 60 * (((g - b) / d) % 6)",
        "  elif mx == g:",
        "    h = 60 * ((b - r) / d + 2)",
        "  else:",
        "    h = 60 * ((r - g) / d + 4)",
        "  return (round(h), round(d / mx * 100) if mx else 0, round(mx * 100))"]);
    };

    PY["dict_get_default"] = function (b) {
      return ["(" + pd(b, "DICT", "{}") + ").get(" + pd(b, "KEY", "None") + ", " + pd(b, "DEFAULT", "None") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["dict_from_pairs"] = function (b) {
      return ["dict(" + pd(b, "PAIRS", "[]") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["dict_update_ext"] = function (b) {
      return "(" + pd(b, "DICT", "{}") + ").update(" + pd(b, "OTHER", "{}") + ")\n";
    };
    PY["dict_clear_ext"] = function (b) {
      return "(" + pd(b, "DICT", "{}") + ").clear()\n";
    };
    PY["dict_copy_ext"] = function (b) {
      return ["dict(" + pd(b, "DICT", "{}") + ")", PY.ORDER_FUNCTION_CALL];
    };

    PY["color_hsv"] = function (b) {
      return [pyHsvARgb() + "(" + pd(b, "H", "0") + ", " + pd(b, "S", "100") + ", " + pd(b, "V", "100") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["color_random"] = function () {
      importa("random");
      return ["(random.randint(0, 255), random.randint(0, 255), random.randint(0, 255))", PY.ORDER_ATOMIC];
    };
    PY["color_mix"] = function (b) {
      var f = PY.provideFunction_("mezclar_colores", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(a, b, p):",
        "  p = max(0, min(100, p)) / 100",
        "  return tuple(int(a[i] + (b[i] - a[i]) * p + 0.5) for i in range(3))"]);
      return [f + "(" + pd(b, "A", "(0,0,0)") + ", " + pd(b, "B", "(255,255,255)") + ", " + pd(b, "P", "50") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["color_brightness"] = function (b) {
      var f = PY.provideFunction_("brillo_color", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(c, p):",
        "  p = max(0, min(100, p)) / 100",
        "  return tuple(int(c[i] * p + 0.5) for i in range(3))"]);
      return [f + "(" + pd(b, "COLOR", "(0,0,0)") + ", " + pd(b, "P", "100") + ")", PY.ORDER_FUNCTION_CALL];
    };
    PY["color_hsv_part"] = function (b) {
      var i = { H: 0, S: 1, V: 2 }[b.getFieldValue("PART")];
      return [pyRgbAHsv() + "(" + pd(b, "COLOR", "(0,0,0)") + ")[" + i + "]", PY.ORDER_MEMBER];
    };
    PY["color_is"] = function (b) {
      var hsv = pyRgbAHsv();
      var f = PY.provideFunction_("nombre_color", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(color):",
        "  h, s, v = " + hsv + "(color)",
        "  if v < 20:",
        "    return 'BLACK'",
        "  if s < 20:",
        "    return 'WHITE' if v > 80 else 'GREY'",
        "  for limite, nombre in ((15, 'RED'), (45, 'ORANGE'), (70, 'YELLOW'), (160, 'GREEN'), (200, 'CYAN'), (260, 'BLUE'), (290, 'VIOLET'), (335, 'MAGENTA')):",
        "    if h < limite:",
        "      return nombre",
        "  return 'RED'"]);
      return [f + "(" + pd(b, "COLOR", "(0,0,0)") + ") == '" + b.getFieldValue("NAME") + "'", PY.ORDER_RELATIONAL];
    };
    PY["color_to_hex"] = function (b) {
      return ["'#{:02x}{:02x}{:02x}'.format(*[int(x) for x in " + pd(b, "COLOR", "(0,0,0)") + "])", PY.ORDER_FUNCTION_CALL];
    };
    PY["color_from_hex"] = function (b) {
      var f = PY.provideFunction_("color_desde_texto", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(texto):",
        "  t = str(texto).strip().lstrip('#')",
        "  if len(t) == 3:",
        "    t = t[0] * 2 + t[1] * 2 + t[2] * 2",
        "  return (int(t[0:2], 16), int(t[2:4], 16), int(t[4:6], 16))"]);
      return [f + "(" + pd(b, "TEXT", "'#000000'") + ")", PY.ORDER_FUNCTION_CALL];
    };
  }

  if (JS) {
    var jd = function (b, n, def) { return JS.valueToCode(b, n, JS.ORDER_NONE) || def; };
    // En los juegos un color es el texto "#rrggbb".
    var jsColor = function () {
      return JS.provideFunction_("colorAArreglo", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(c) {",
        "  var t = String(c).replace('#', '');",
        "  if (t.length === 3) t = t.charAt(0) + t.charAt(0) + t.charAt(1) + t.charAt(1) + t.charAt(2) + t.charAt(2);",
        "  return [parseInt(t.substr(0, 2), 16) || 0, parseInt(t.substr(2, 2), 16) || 0, parseInt(t.substr(4, 2), 16) || 0];",
        "}"]);
    };
    var jsHex = function () {
      return JS.provideFunction_("arregloAColor", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(a) {",
        "  var t = '#';",
        "  for (var i = 0; i < 3; i++) t += ('0' + Math.max(0, Math.min(255, Math.round(a[i]))).toString(16)).slice(-2);",
        "  return t;",
        "}"]);
    };
    var jsHsvARgb = function () {
      var hex = jsHex();
      return JS.provideFunction_("hsvAColor", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(h, s, v) {",
        "  h = (((h % 360) + 360) % 360) / 60;",
        "  s = Math.max(0, Math.min(100, s)) / 100;",
        "  v = Math.max(0, Math.min(100, v)) / 100;",
        "  var c = v * s, x = c * (1 - Math.abs(h % 2 - 1)), m = v - c;",
        "  var t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];",
        "  return " + hex + "([(t[0] + m) * 255, (t[1] + m) * 255, (t[2] + m) * 255]);",
        "}"]);
    };
    var jsRgbAHsv = function () {
      var arr = jsColor();
      return JS.provideFunction_("colorAHsv", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(c) {",
        "  var a = " + arr + "(c), r = a[0] / 255, g = a[1] / 255, b = a[2] / 255;",
        "  var mx = Math.max(r, g, b), d = mx - Math.min(r, g, b), h = 0;",
        "  if (d !== 0) {",
        "    if (mx === r) h = 60 * ((((g - b) / d) % 6 + 6) % 6);",
        "    else if (mx === g) h = 60 * ((b - r) / d + 2);",
        "    else h = 60 * ((r - g) / d + 4);",
        "  }",
        "  return [Math.round(h), mx ? Math.round(d / mx * 100) : 0, Math.round(mx * 100)];",
        "}"]);
    };

    JS["dict_get_default"] = function (b) {
      var f = JS.provideFunction_("obtenerODefecto", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(d, k, def) {",
        "  return Object.prototype.hasOwnProperty.call(d, k) ? d[k] : def;",
        "}"]);
      return [f + "(" + jd(b, "DICT", "{}") + ", " + jd(b, "KEY", "null") + ", " + jd(b, "DEFAULT", "null") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["dict_from_pairs"] = function (b) {
      var f = JS.provideFunction_("diccionarioDePares", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(pares) {",
        "  var d = {};",
        "  for (var i = 0; i < pares.length; i++) d[pares[i][0]] = pares[i][1];",
        "  return d;",
        "}"]);
      return [f + "(" + jd(b, "PAIRS", "[]") + ")", JS.ORDER_FUNCTION_CALL];
    };
    var jsCopiarClaves = function () {
      return JS.provideFunction_("copiarClaves", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(destino, origen) {",
        "  for (var k in origen) if (Object.prototype.hasOwnProperty.call(origen, k)) destino[k] = origen[k];",
        "  return destino;",
        "}"]);
    };
    JS["dict_update_ext"] = function (b) {
      return jsCopiarClaves() + "(" + jd(b, "DICT", "{}") + ", " + jd(b, "OTHER", "{}") + ");\n";
    };
    JS["dict_clear_ext"] = function (b) {
      var f = JS.provideFunction_("vaciarDiccionario", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(d) {",
        "  for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k)) delete d[k];",
        "}"]);
      return f + "(" + jd(b, "DICT", "{}") + ");\n";
    };
    JS["dict_copy_ext"] = function (b) {
      return [jsCopiarClaves() + "({}, " + jd(b, "DICT", "{}") + ")", JS.ORDER_FUNCTION_CALL];
    };

    JS["color_hsv"] = function (b) {
      return [jsHsvARgb() + "(" + jd(b, "H", "0") + ", " + jd(b, "S", "100") + ", " + jd(b, "V", "100") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["color_random"] = function () {
      return [jsHex() + "([Math.random() * 255, Math.random() * 255, Math.random() * 255])", JS.ORDER_FUNCTION_CALL];
    };
    JS["color_mix"] = function (b) {
      var arr = jsColor(), hex = jsHex();
      var f = JS.provideFunction_("mezclarColores", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(a, b, p) {",
        "  a = " + arr + "(a); b = " + arr + "(b); p = Math.max(0, Math.min(100, p)) / 100;",
        "  return " + hex + "([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p]);",
        "}"]);
      return [f + "(" + jd(b, "A", "'#000000'") + ", " + jd(b, "B", "'#ffffff'") + ", " + jd(b, "P", "50") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["color_brightness"] = function (b) {
      var arr = jsColor(), hex = jsHex();
      var f = JS.provideFunction_("brilloColor", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(c, p) {",
        "  c = " + arr + "(c); p = Math.max(0, Math.min(100, p)) / 100;",
        "  return " + hex + "([c[0] * p, c[1] * p, c[2] * p]);",
        "}"]);
      return [f + "(" + jd(b, "COLOR", "'#000000'") + ", " + jd(b, "P", "100") + ")", JS.ORDER_FUNCTION_CALL];
    };
    JS["color_hsv_part"] = function (b) {
      var i = { H: 0, S: 1, V: 2 }[b.getFieldValue("PART")];
      return [jsRgbAHsv() + "(" + jd(b, "COLOR", "'#000000'") + ")[" + i + "]", JS.ORDER_MEMBER];
    };
    JS["color_is"] = function (b) {
      var hsv = jsRgbAHsv();
      var f = JS.provideFunction_("nombreColor", [
        "function " + JS.FUNCTION_NAME_PLACEHOLDER_ + "(c) {",
        "  var t = " + hsv + "(c), h = t[0], s = t[1], v = t[2];",
        "  if (v < 20) return 'BLACK';",
        "  if (s < 20) return v > 80 ? 'WHITE' : 'GREY';",
        "  var lim = [[15, 'RED'], [45, 'ORANGE'], [70, 'YELLOW'], [160, 'GREEN'], [200, 'CYAN'], [260, 'BLUE'], [290, 'VIOLET'], [335, 'MAGENTA']];",
        "  for (var i = 0; i < lim.length; i++) if (h < lim[i][0]) return lim[i][1];",
        "  return 'RED';",
        "}"]);
      return ["(" + f + "(" + jd(b, "COLOR", "'#000000'") + ") === '" + b.getFieldValue("NAME") + "')", JS.ORDER_ATOMIC];
    };
    JS["color_to_hex"] = function (b) {
      return [jsHex() + "(" + jsColor() + "(" + jd(b, "COLOR", "'#000000'") + "))", JS.ORDER_FUNCTION_CALL];
    };
    JS["color_from_hex"] = function (b) {
      return [jsHex() + "(" + jsColor() + "(" + jd(b, "TEXT", "'#000000'") + "))", JS.ORDER_FUNCTION_CALL];
    };
  }
})();
