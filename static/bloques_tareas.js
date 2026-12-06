/* ══════════════════════════════════════════════════════════════
   bloques_tareas.js — Categoría Tiempo › Tareas: hacer varias cosas
   a la vez con asyncio (viene en el firmware).

   Es opcional: si el programa NO usa estos bloques, el código sale igual
   que siempre, sin async/await. Si usa alguno:
     · cada tarea se vuelve una función «async def tarea_N()»,
     · el programa principal corre primero, normal (preparar pines,
       conectar WiFi…), y al terminar arrancan todas las tareas juntas.
   Para esperar dentro de una tarea sin detener a las demás está el bloque
   «esperar sin detener las otras tareas» (await asyncio.sleep).
   Las tareas se enganchan a Blockly.Python.init/finish.
   En los Juegos estos bloques no hacen nada.
   Agregar este <script> DESPUÉS de conversion.js y micropython.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var COLOR = 120;
  var TAREAS = { task_every: true, task_forever: true };

  Blockly.defineBlocksWithJsonArray([
    {
      type: "task_every", message0: "🧵 tarea: cada %1 segundos %2 hacer %3",
      args0: [{ type: "input_value", name: "SEC", check: "Number" }, { type: "input_dummy" }, { type: "input_statement", name: "DO" }],
      inputsInline: true, colour: COLOR,
      tooltip: "Repite estos bloques cada cierto tiempo, al mismo tiempo que las otras tareas. Ejemplo: una tarea parpadea un LED cada 0.5 s y otra lee un sensor cada 2 s. Las tareas empiezan cuando termina el programa principal."
    },
    {
      type: "task_forever", message0: "🧵 tarea: repetir siempre %1 %2",
      args0: [{ type: "input_dummy" }, { type: "input_statement", name: "DO" }],
      colour: COLOR,
      tooltip: "Repite estos bloques sin parar, al mismo tiempo que las otras tareas. Para esperar adentro usa «esperar sin detener las otras tareas»."
    },
    {
      type: "task_wait", message0: "⏳ esperar %1 segundos sin detener las otras tareas",
      args0: [{ type: "input_value", name: "SEC", check: "Number" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Dentro de una tarea, espera y mientras tanto deja trabajar a las demás. (El «esperar» normal detiene a todas.)"
    }
  ]);

  function enTarea(block) {
    var raiz = block.getRootBlock();
    return !!(raiz && TAREAS[raiz.type]);
  }

  // Aviso si «esperar sin detener» quedó fuera de una tarea.
  Blockly.Blocks["task_wait"].onchange = function (e) {
    if (!this.workspace || this.workspace.isFlyout || this.isInFlyout) return;
    if (e && e.type === Blockly.Events.UI) return;
    this.setWarningText(enTarea(this) ? null :
      "Este bloque va dentro de una 🧵 tarea. Fuera de una tarea funciona como el «esperar» normal.");
  };

  if (PY) {
    var nombres = function () { return PY.nameDB_ || PY.variableDB_; };
    var initOriginal = PY.init, finishOriginal = PY.finish;
    PY.init = function (workspace) {
      initOriginal.call(this, workspace);
      PY.tareas_ = [];
    };
    // Si hubo tareas, al final del programa principal se arrancan todas.
    PY.finish = function (code) {
      var tareas = PY.tareas_ || [];
      if (tareas.length) {
        code += "\n# ── Arrancar las tareas (corren al mismo tiempo) ──\n" +
          "async def _correr_tareas():\n" +
          "  for _t in [" + tareas.join(", ") + "]:\n" +
          "    asyncio.create_task(_t())\n" +
          "  while True:\n" +
          "    await asyncio.sleep(1)\n\n" +
          "asyncio.run(_correr_tareas())\n";
      }
      PY.tareas_ = [];
      return finishOriginal.call(this, code);
    };

    // async def con «global» de las variables (como hace Blockly con las funciones).
    var definirTarea = function (block, cuerpo) {
      PY.definitions_["import_asyncio_mod"] = "import asyncio";
      var db = nombres();
      var nombre = db.getDistinctName("tarea", Blockly.PROCEDURE_CATEGORY_NAME);
      var globales = (Blockly.Variables.allUsedVarModels(block.workspace) || []).map(function (v) {
        return db.getName(v.name, Blockly.VARIABLE_CATEGORY_NAME);
      });
      PY.definitions_["%tarea_" + block.id] =
        "async def " + nombre + "():\n" +
        (globales.length ? PY.INDENT + "global " + globales.join(", ") + "\n" : "") +
        PY.INDENT + "while True:\n" + PY.prefixLines(cuerpo, PY.INDENT);
      if (!PY.tareas_) PY.tareas_ = [];
      PY.tareas_.push(nombre);
      return "";
    };
    PY["task_every"] = function (block) {
      var seg = PY.valueToCode(block, "SEC", PY.ORDER_NONE) || "1";
      var cuerpo = PY.statementToCode(block, "DO");
      return definirTarea(block, cuerpo + PY.INDENT + "await asyncio.sleep(" + seg + ")\n");
    };
    PY["task_forever"] = function (block) {
      // La pausa cortita al final de cada vuelta deja trabajar a las otras tareas.
      var cuerpo = PY.statementToCode(block, "DO");
      return definirTarea(block, cuerpo + PY.INDENT + "await asyncio.sleep_ms(10)\n");
    };
    PY["task_wait"] = function (block) {
      var seg = PY.valueToCode(block, "SEC", PY.ORDER_NONE) || "1";
      if (enTarea(block)) return "await asyncio.sleep(" + seg + ")\n";
      PY.definitions_["import_time_mod"] = "import time";
      return "time.sleep(" + seg + ")\n";
    };
  }

  if (JS) {
    JS["task_every"] = function () { return ""; };
    JS["task_forever"] = function () { return ""; };
    JS["task_wait"] = function (block) {
      var seg = JS.valueToCode(block, "SEC", JS.ORDER_NONE) || "1";
      return "sleep((" + seg + ") * 1000);\n";
    };
  }
})();
