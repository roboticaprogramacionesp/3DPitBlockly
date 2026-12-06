/* ══════════════════════════════════════════════════════════════
   bloques_sensores_extra.js — Sensores cuyas librerías ya vienen
   congeladas en el firmware y no tenían bloques:

     SHT3x     (sht3x.py)        temperatura y humedad, I2C 0x44/0x45
     BME280    (bme280_float.py) temperatura, presión, humedad, altitud
     MLX90614  (mlx90614.py)     termómetro infrarrojo sin contacto
     ADS1115   (ads1x15.py)      4 entradas analógicas de 16 bits
     DS1307    (ds1307.py)       reloj I2C
     DS1302    (ds1302.py)       reloj de 3 cables (CLK, DAT, RST)

   Mismo estilo que los demás sensores I2C (BH1750): un bloque para
   iniciar con nombre, id del I2C, SDA, SCL y dirección, y bloques para
   leer. En los Juegos no hacen nada (devuelven 0).
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var COLOR = 180;

  var pines = function (n) { return { type: "field_dropdown", name: n, options: window.makeAnyPinOptionsFn() }; };
  var nombre = function (t) { return { type: "field_input", name: "NAME", text: t }; };
  var lista = function (n, o) { return { type: "field_dropdown", name: n, options: o }; };
  var idI2c = lista("ID", [["0", "0"], ["1", "1"]]);
  var num = function (n) { return { type: "input_value", name: n, check: "Number" }; };

  // Bloque «iniciar» I2C: nombre, id, SDA, SCL y (si hay) dirección.
  function iniciarI2c(tipo, titulo, nombrePorDefecto, direcciones, tip) {
    var args = [nombre(nombrePorDefecto), idI2c, pines("SDA"), pines("SCL")];
    var msg = titulo + " %1 iniciar en I2C %2 SDA %3 SCL %4";
    if (direcciones) { args.push(lista("ADDR", direcciones)); msg += " dirección %5"; }
    return { type: tipo, message0: msg, args0: args, previousStatement: null, nextStatement: null, colour: COLOR, tooltip: tip };
  }
  function leer(tipo, titulo, nombrePorDefecto, opciones, tip) {
    return {
      type: tipo, message0: titulo + " %1 leer %2",
      args0: [nombre(nombrePorDefecto), lista("WHAT", opciones)],
      output: "Number", colour: COLOR, tooltip: tip
    };
  }
  var FECHA = [["año", "Y"], ["mes", "MO"], ["día", "D"], ["hora", "H"], ["minuto", "MI"], ["segundo", "S"]];

  Blockly.defineBlocksWithJsonArray([
    iniciarI2c("sht3x_init", "🌡️ SHT3x", "sht", [["0x44", "0x44"], ["0x45", "0x45"]],
      "Sensor de temperatura y humedad SHT30/SHT31/SHT35. Casi siempre está en 0x44."),
    leer("sht3x_read", "🌡️ SHT3x", "sht", [["temperatura (°C)", "temp_celsius"], ["humedad (%)", "humidity"], ["temperatura (°F)", "temp_fahrenheit"]],
      "Lee el sensor. Si falla la lectura da 0 y avisa en el Monitor Serial."),

    iniciarI2c("bme280_init", "🌤️ BME280", "bme", [["0x76", "0x76"], ["0x77", "0x77"]],
      "Sensor de temperatura, presión y humedad. Si no responde en 0x76, prueba 0x77."),
    leer("bme280_read", "🌤️ BME280", "bme", [["temperatura (°C)", "T"], ["presión (hPa)", "P"], ["humedad (%)", "H"], ["altitud aprox. (m)", "ALT"], ["punto de rocío (°C)", "DEW"]],
      "La altitud se calcula con la presión: es aproximada y cambia con el clima."),

    iniciarI2c("mlx90614_init", "🔥 MLX90614", "mlx", null,
      "Termómetro infrarrojo: mide la temperatura de un objeto sin tocarlo (dirección 0x5A)."),
    leer("mlx90614_read", "🔥 MLX90614", "mlx", [["temperatura del objeto (°C)", "OBJ"], ["temperatura ambiente (°C)", "AMB"]],
      "Apunta el sensor al objeto, de cerca: mide el promedio de lo que «ve»."),

    {
      type: "ads1115_init", message0: "🎚️ ADS1115 %1 iniciar en I2C %2 SDA %3 SCL %4 dirección %5 rango %6",
      args0: [nombre("ads"), idI2c, pines("SDA"), pines("SCL"),
        lista("ADDR", [["0x48", "0x48"], ["0x49", "0x49"], ["0x4A", "0x4A"], ["0x4B", "0x4B"]]),
        lista("GAIN", [["±4.096 V (para 3.3 V)", "1"], ["±6.144 V (para 5 V)", "0"], ["±2.048 V", "2"], ["±1.024 V", "3"], ["±0.512 V", "4"], ["±0.256 V", "5"]])],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Convertidor analógico de 16 bits con 4 entradas (A0 a A3). Más preciso que el ADC del ESP32."
    },
    {
      type: "ads1115_read", message0: "🎚️ ADS1115 %1 leer %2 en %3",
      args0: [nombre("ads"), lista("CH", [["A0", "0"], ["A1", "1"], ["A2", "2"], ["A3", "3"]]), lista("WHAT", [["voltios", "V"], ["valor crudo", "RAW"]])],
      output: "Number", colour: COLOR,
      tooltip: "Voltios: el voltaje de esa entrada. Valor crudo: el número de −32768 a 32767."
    },

    iniciarI2c("ds1307_init", "🕒 DS1307", "reloj", null, "Reloj con pila: sigue contando la hora aunque se apague la ESP32 (dirección 0x68)."),
    {
      type: "ds1307_set", message0: "🕒 DS1307 %1 poner fecha año %2 mes %3 día %4 hora %5 minuto %6 segundo %7",
      args0: [nombre("reloj"), num("Y"), num("MO"), num("D"), num("H"), num("MI"), num("S")],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Pone el reloj en hora. Hazlo una vez; después quítalo para que no se reinicie cada vez."
    },
    leer("ds1307_read", "🕒 DS1307", "reloj", FECHA, "Una parte de la fecha y hora del reloj."),

    {
      type: "ds1302_init", message0: "🕒 DS1302 %1 iniciar CLK %2 DAT %3 RST %4",
      args0: [nombre("reloj"), pines("CLK"), pines("DAT"), pines("RST")],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Reloj con pila de 3 cables (no es I2C): CLK, DAT (o IO) y RST (o CE)."
    },
    {
      type: "ds1302_set", message0: "🕒 DS1302 %1 poner fecha año %2 mes %3 día %4 hora %5 minuto %6 segundo %7",
      args0: [nombre("reloj"), num("Y"), num("MO"), num("D"), num("H"), num("MI"), num("S")],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Pone el reloj en hora. Hazlo una vez; después quítalo para que no se reinicie cada vez."
    },
    leer("ds1302_read", "🕒 DS1302", "reloj", FECHA, "Una parte de la fecha y hora del reloj."),

    /* PCA9685: 16 salidas PWM por I2C (servos o LEDs). No hay librería en el
       firmware: el bloque genera un controlador corto en el programa. */
    iniciarI2c("pca9685_init", "🦾 PCA9685", "pca", [["0x40", "0x40"], ["0x41", "0x41"], ["0x42", "0x42"], ["0x43", "0x43"]],
      "Controla hasta 16 servos (o LEDs) con solo 2 cables. Alimenta los servos con 5 V aparte, en la bornera V+ del módulo, y une los GND."),
    {
      type: "pca9685_servo", message0: "🦾 PCA9685 %1 servo del canal %2 a %3 grados",
      args0: [nombre("pca"), lista("CH", Array.from({ length: 16 }, function (_, i) { return [String(i), String(i)]; })), num("DEG")],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Mueve el servo de ese canal (0 a 15) a un ángulo de 0 a 180."
    },
    {
      type: "pca9685_pwm", message0: "🦾 PCA9685 %1 canal %2 encendido al %3 %",
      args0: [nombre("pca"), lista("CH", Array.from({ length: 16 }, function (_, i) { return [String(i), String(i)]; })), num("PCT")],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Para LEDs: 0 % apagado y 100 % encendido completo. (Con servos usa el bloque de grados.)"
    },
    {
      type: "pca9685_release", message0: "🦾 PCA9685 %1 soltar canal %2",
      args0: [nombre("pca"), lista("CH", Array.from({ length: 16 }, function (_, i) { return [String(i), String(i)]; }))],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Deja de mandar señal a ese canal: el servo queda libre y no gasta energía."
    }
  ]);

  if (PY) {
    var v = function (b, n, d) { return PY.valueToCode(b, n, PY.ORDER_NONE) || d; };
    var nom = function (b) { return PY.nameDB_.getName(b.getFieldValue("NAME"), Blockly.VARIABLE_CATEGORY_NAME); };
    var importar = function (clave, linea) { PY.definitions_["import_machine_pin_i2c"] = "from machine import Pin, I2C"; PY.definitions_[clave] = linea; };
    var i2c = function (b) { return "I2C(" + b.getFieldValue("ID") + ", scl=Pin(" + b.getFieldValue("SCL") + "), sda=Pin(" + b.getFieldValue("SDA") + "))"; };

    PY["sht3x_init"] = function (b) {
      importar("import_sht3x", "from sht3x import SHT3X");
      return nom(b) + " = SHT3X(" + i2c(b) + ", " + b.getFieldValue("ADDR") + ")\n";
    };
    PY["sht3x_read"] = function (b) {
      // get_measurement() da None si falla: se usa 0 para que no truene.
      return ["(" + nom(b) + ".get_measurement() or {}).get('" + b.getFieldValue("WHAT") + "', 0)", PY.ORDER_FUNCTION_CALL];
    };

    PY["bme280_init"] = function (b) {
      importar("import_bme280", "from bme280_float import BME280");
      return nom(b) + " = BME280(i2c=" + i2c(b) + ", address=" + b.getFieldValue("ADDR") + ")\n";
    };
    PY["bme280_read"] = function (b) {
      var n = nom(b), w = b.getFieldValue("WHAT");
      var code = { T: n + ".read_compensated_data()[0]", P: n + ".read_compensated_data()[1] / 100", H: n + ".read_compensated_data()[2]",
        ALT: n + ".altitude", DEW: n + ".dew_point" }[w];
      return [code, PY.ORDER_MULTIPLICATIVE];
    };

    PY["mlx90614_init"] = function (b) {
      importar("import_mlx90614", "from mlx90614 import MLX90614");
      return nom(b) + " = MLX90614(" + i2c(b) + ")\n";
    };
    PY["mlx90614_read"] = function (b) {
      return [nom(b) + (b.getFieldValue("WHAT") === "OBJ" ? ".read_object_temp()" : ".read_ambient_temp()"), PY.ORDER_FUNCTION_CALL];
    };

    PY["ads1115_init"] = function (b) {
      importar("import_ads1x15", "from ads1x15 import ADS1115");
      return nom(b) + " = ADS1115(" + i2c(b) + ", address=" + b.getFieldValue("ADDR") + ", gain=" + b.getFieldValue("GAIN") + ")\n";
    };
    PY["ads1115_read"] = function (b) {
      var n = nom(b), lectura = n + ".read(4, " + b.getFieldValue("CH") + ")";
      return [b.getFieldValue("WHAT") === "V" ? n + ".raw_to_v(" + lectura + ")" : lectura, PY.ORDER_FUNCTION_CALL];
    };

    // DS1307.datetime: (año, mes, día, hora, minuto, segundo, día de la semana, día del año)
    var IDX1307 = { Y: 0, MO: 1, D: 2, H: 3, MI: 4, S: 5 };
    PY["ds1307_init"] = function (b) {
      importar("import_ds1307", "from ds1307 import DS1307");
      return nom(b) + " = DS1307(addr=0x68, i2c=" + i2c(b) + ")\n";
    };
    PY["ds1307_set"] = function (b) {
      return nom(b) + ".datetime = (int(" + v(b, "Y", "2026") + "), int(" + v(b, "MO", "1") + "), int(" + v(b, "D", "1") + "), int(" +
        v(b, "H", "0") + "), int(" + v(b, "MI", "0") + "), int(" + v(b, "S", "0") + "), 0, 0)\n";
    };
    PY["ds1307_read"] = function (b) {
      return [nom(b) + ".datetime[" + IDX1307[b.getFieldValue("WHAT")] + "]", PY.ORDER_MEMBER];
    };

    // DS1302.date_time(): [año, mes, día, día de la semana, hora, minuto, segundo]
    var IDX1302 = { Y: 0, MO: 1, D: 2, H: 4, MI: 5, S: 6 };
    PY["ds1302_init"] = function (b) {
      importar("import_ds1302", "from ds1302 import DS1302");
      return nom(b) + " = DS1302(Pin(" + b.getFieldValue("CLK") + "), Pin(" + b.getFieldValue("DAT") + "), Pin(" + b.getFieldValue("RST") + "))\n";
    };
    PY["ds1302_set"] = function (b) {
      return nom(b) + ".date_time([int(" + v(b, "Y", "2026") + "), int(" + v(b, "MO", "1") + "), int(" + v(b, "D", "1") + "), 1, int(" +
        v(b, "H", "0") + "), int(" + v(b, "MI", "0") + "), int(" + v(b, "S", "0") + ")])\n";
    };
    PY["ds1302_read"] = function (b) {
      return [nom(b) + ".date_time()[" + IDX1302[b.getFieldValue("WHAT")] + "]", PY.ORDER_MEMBER];
    };

    // Registros del PCA9685: MODE1 0x00, PRESCALE 0xFE, LED0_ON_L 0x06 (4 por canal).
    var pca = function () {
      PY.definitions_["import_time_mod"] = "import time";
      return PY.provideFunction_("PCA9685", [
        "class " + PY.FUNCTION_NAME_PLACEHOLDER_ + ":",
        "  def __init__(self, i2c, direccion=0x40, frecuencia=50):",
        "    self.i2c, self.dir = i2c, direccion",
        "    self.i2c.writeto_mem(self.dir, 0x00, b'\\x00')",
        "    previa = int(25000000 / 4096 / frecuencia + 0.5) - 1",
        "    self.i2c.writeto_mem(self.dir, 0x00, b'\\x10')",
        "    self.i2c.writeto_mem(self.dir, 0xFE, bytes([previa]))",
        "    self.i2c.writeto_mem(self.dir, 0x00, b'\\x00')",
        "    time.sleep_us(500)",
        "    self.i2c.writeto_mem(self.dir, 0x00, b'\\xa1')",
        "  def pwm(self, canal, apagar):",
        "    apagar = max(0, min(4095, int(apagar)))",
        "    self.i2c.writeto_mem(self.dir, 0x06 + 4 * int(canal), bytes([0, 0, apagar & 0xFF, apagar >> 8]))",
        "  def servo(self, canal, grados):",
        "    # 0° = 0.5 ms y 180° = 2.5 ms, en un ciclo de 20 ms (50 Hz).",
        "    us = 500 + 2000 * max(0, min(180, grados)) / 180",
        "    self.pwm(canal, us * 4096 / 20000)",
        "  def porcentaje(self, canal, p):",
        "    self.pwm(canal, 4095 * max(0, min(100, p)) / 100)"]);
    };
    PY["pca9685_init"] = function (b) {
      var clase = pca();
      PY.definitions_["import_machine_pin_i2c"] = "from machine import Pin, I2C";
      return nom(b) + " = " + clase + "(" + i2c(b) + ", " + b.getFieldValue("ADDR") + ")\n";
    };
    PY["pca9685_servo"] = function (b) {
      pca();
      return nom(b) + ".servo(" + b.getFieldValue("CH") + ", " + v(b, "DEG", "90") + ")\n";
    };
    PY["pca9685_pwm"] = function (b) {
      pca();
      return nom(b) + ".porcentaje(" + b.getFieldValue("CH") + ", " + v(b, "PCT", "100") + ")\n";
    };
    PY["pca9685_release"] = function (b) {
      pca();
      return nom(b) + ".pwm(" + b.getFieldValue("CH") + ", 0)\n";
    };
  }

  if (JS) {
    ["sht3x_init", "bme280_init", "mlx90614_init", "ads1115_init", "ds1307_init", "ds1307_set", "ds1302_init", "ds1302_set",
      "pca9685_init", "pca9685_servo", "pca9685_pwm", "pca9685_release"]
      .forEach(function (t) { JS[t] = function () { return ""; }; });
    ["sht3x_read", "bme280_read", "mlx90614_read", "ads1115_read", "ds1307_read", "ds1302_read"]
      .forEach(function (t) { JS[t] = function () { return ["0", JS.ORDER_ATOMIC]; }; });
  }
})();
