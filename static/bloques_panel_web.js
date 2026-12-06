/* ══════════════════════════════════════════════════════════════
   bloques_panel_web.js — Comunicación Inalámbrica › Panel web.

   La ESP32 sirve una página para el celular (microdot, ya en el
   firmware) con botones, deslizadores e interruptores, y muestra datos
   con su mini gráfica. Funciona sin internet: basta con que el celular
   esté en la misma red WiFi o conectado a la red que crea la ESP32.

   El servidor corre como una tarea de asyncio (bloques_tareas.js):
   el programa principal prepara todo y, al terminar, arrancan el
   servidor y las tareas. Por eso lo que se repite va en una 🧵 tarea.

   Página → ESP32:  GET /config  (título y controles)
                    GET /estado  (valores mostrados)
                    GET /control?n=nombre&v=valor
   En los Juegos estos bloques no hacen nada.
   Agregar este <script> DESPUÉS de bloques_tareas.js.
══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var PY = Blockly.Python, JS = Blockly.JavaScript;
  var COLOR = "#00897B";
  var nombre = function (t) { return { type: "field_input", name: "NAME", text: t }; };

  Blockly.defineBlocksWithJsonArray([
    {
      type: "web_panel_start", message0: "🌐 panel web con título %1 %2 controles %3",
      args0: [{ type: "input_value", name: "TITLE", check: "String" }, { type: "input_dummy" },
        { type: "input_statement", name: "CONTROLS", check: "WebControl" }],
      previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Crea una página para el celular. Antes conecta la ESP32 al WiFi o crea su red (Access Point). La dirección sale en el Monitor Serial. Lo que se repite ponlo en una 🧵 tarea, no en un «repetir siempre» del programa principal."
    },
    {
      type: "web_ctrl_button", message0: "botón %1", args0: [nombre("Encender")],
      previousStatement: "WebControl", nextStatement: "WebControl", colour: COLOR,
      tooltip: "Un botón en la página. Usa «¿se presionó el botón …?» con el mismo nombre."
    },
    {
      type: "web_ctrl_slider", message0: "deslizador %1 de %2 a %3",
      args0: [nombre("Brillo"), { type: "field_number", name: "MIN", value: 0 }, { type: "field_number", name: "MAX", value: 100 }],
      previousStatement: "WebControl", nextStatement: "WebControl", colour: COLOR,
      tooltip: "Un deslizador. Usa «valor del control …» con el mismo nombre."
    },
    {
      type: "web_ctrl_switch", message0: "interruptor %1", args0: [nombre("Luz")],
      previousStatement: "WebControl", nextStatement: "WebControl", colour: COLOR,
      tooltip: "Un interruptor encendido/apagado. «valor del control …» da verdadero o falso."
    },
    {
      type: "web_show", message0: "🌐 mostrar en el panel %1 = %2",
      args0: [nombre("Temperatura"), { type: "input_value", name: "VALUE" }],
      inputsInline: true, previousStatement: null, nextStatement: null, colour: COLOR,
      tooltip: "Muestra un dato en la página. Si es un número, también dibuja su mini gráfica."
    },
    {
      type: "web_value", message0: "🌐 valor del control %1", args0: [nombre("Brillo")],
      output: null, colour: COLOR,
      tooltip: "El valor actual de un deslizador (número) o de un interruptor (verdadero/falso)."
    },
    {
      type: "web_pressed", message0: "🌐 ¿se presionó el botón %1?", args0: [nombre("Encender")],
      output: "Boolean", colour: COLOR,
      tooltip: "Verdadero una vez por cada vez que tocaron el botón en la página."
    }
  ]);

  // Página del celular. Se manda tal cual; pide /config y /estado con fetch.
  var PAGINA = [
    "<!doctype html><html lang=es><head><meta charset=utf-8>",
    "<meta name=viewport content='width=device-width,initial-scale=1'><title>Panel ESP32</title><style>",
    "body{margin:0;font-family:system-ui,sans-serif;background:#10142a;color:#e8ecff}",
    "h1{margin:0;padding:16px;font-size:20px;background:#00897b;text-align:center}",
    "main{padding:12px;display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}",
    ".c{background:#1c2248;border-radius:12px;padding:12px}.n{font-size:13px;color:#9fb0ff;margin-bottom:6px}",
    ".v{font-size:28px;font-weight:700}canvas{width:100%;height:40px}",
    "button{width:100%;padding:14px;font-size:18px;border:0;border-radius:10px;background:#00bfa5;color:#002}",
    "button:active{transform:scale(.97)}input[type=range]{width:100%}",
    ".s{width:64px;height:34px;border-radius:17px;background:#555;position:relative;cursor:pointer}",
    ".s.on{background:#00bfa5}.s:after{content:'';position:absolute;top:3px;left:3px;width:28px;height:28px;border-radius:50%;background:#fff;transition:.2s}",
    ".s.on:after{left:33px}#e{text-align:center;color:#ff8a80;font-size:13px;padding:6px}",
    "</style></head><body><h1 id=t>Panel</h1><div id=e></div><main id=m></main><script>",
    "var hist={},caja={};",
    "function el(h){var d=document.createElement('div');d.className='c';d.innerHTML=h;m.appendChild(d);return d}",
    "function enviar(n,v){fetch('/control?n='+encodeURIComponent(n)+'&v='+encodeURIComponent(v))}",
    "function esc(s){return String(s).replace(/[&<>]/g,function(x){return{'&':'&amp;','<':'&lt;','>':'&gt;'}[x]})}",
    "fetch('/config').then(function(r){return r.json()}).then(function(c){t.textContent=c.titulo;document.title=c.titulo;",
    "c.controles.forEach(function(k){var d;",
    "if(k.t=='boton'){d=el('<button></button>');d.firstChild.textContent=k.n;d.firstChild.onclick=function(){enviar(k.n,1)}}",
    "else if(k.t=='deslizador'){d=el('<div class=n></div><input type=range><div class=v></div>');d.firstChild.textContent=k.n;",
    "var r=d.children[1];r.min=k.min;r.max=k.max;r.value=k.min;d.children[2].textContent=k.min;",
    "r.oninput=function(){d.children[2].textContent=r.value};r.onchange=function(){enviar(k.n,r.value)}}",
    "else{d=el('<div class=n></div><div class=s></div>');d.firstChild.textContent=k.n;var s=d.children[1];",
    "s.onclick=function(){s.classList.toggle('on');enviar(k.n,s.classList.contains('on')?1:0)}}});",
    "setInterval(estado,1000);estado()});",
    "function estado(){fetch('/estado').then(function(r){return r.json()}).then(function(v){e.textContent='';",
    "Object.keys(v).forEach(function(n){var x=v[n],d=caja[n];",
    "if(!d){d=caja[n]=el('<div class=n></div><div class=v></div><canvas width=300 height=60></canvas>');d.firstChild.textContent=n}",
    "d.children[1].innerHTML=esc(typeof x=='number'?Math.round(x*100)/100:x);",
    "if(typeof x=='number'){var h=hist[n]=(hist[n]||[]).concat(x).slice(-40),cv=d.children[2],g=cv.getContext('2d'),",
    "lo=Math.min.apply(0,h),hi=Math.max.apply(0,h);if(hi==lo){hi+=1;lo-=1}g.clearRect(0,0,300,60);g.strokeStyle='#00e5c0';g.lineWidth=3;g.beginPath();",
    "h.forEach(function(y,i){g.lineTo(i*300/39,55-(y-lo)/(hi-lo)*50)});g.stroke()}else d.children[2].style.display='none'})",
    "}).catch(function(){e.textContent='Sin conexión con la ESP32...'})}",
    "</script></body></html>"
  ].join("");

  if (PY) {
    var preparar = function () {
      PY.definitions_["import_asyncio_mod"] = "import asyncio";
      PY.definitions_["import_network_mod"] = "import network";
      PY.definitions_["import_microdot"] = "from microdot import Microdot";
      PY.definitions_["panel_estado"] = "_panel = {'titulo': 'Panel ESP32', 'controles': [], 'valores': {}, 'entradas': {}}";
    };
    var cadena = function (s) { return JSON.stringify(String(s)); };

    PY["web_panel_start"] = function (b) {
      preparar();
      var pagina = PY.provideFunction_("PAGINA_PANEL", [PY.FUNCTION_NAME_PLACEHOLDER_ + " = " + JSON.stringify(PAGINA)]);
      var servidor = PY.provideFunction_("panel_web", [
        "async def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "():",
        "  app = Microdot()",
        "  @app.get('/')",
        "  async def inicio(request):",
        "    return " + pagina + ", 200, {'Content-Type': 'text/html; charset=utf-8'}",
        "  @app.get('/config')",
        "  async def config(request):",
        "    return {'titulo': _panel['titulo'], 'controles': _panel['controles']}",
        "  @app.get('/estado')",
        "  async def estado(request):",
        "    return _panel['valores']",
        "  @app.get('/control')",
        "  async def control(request):",
        "    n = request.args.get('n', '')",
        "    v = request.args.get('v', '0')",
        "    tipo = [k['t'] for k in _panel['controles'] if k['n'] == n]",
        "    if tipo and tipo[0] == 'boton':",
        "      _panel['entradas'][n] = _panel['entradas'].get(n, 0) + 1",
        "    elif tipo and tipo[0] == 'interruptor':",
        "      _panel['entradas'][n] = v == '1'",
        "    else:",
        "      try:",
        "        _panel['entradas'][n] = float(v)",
        "      except ValueError:",
        "        _panel['entradas'][n] = v",
        "    return 'ok'",
        "  ip = '0.0.0.0'",
        "  for i in (network.STA_IF, network.AP_IF):",
        "    w = network.WLAN(i)",
        "    if w.active() and w.ifconfig()[0] != '0.0.0.0':",
        "      ip = w.ifconfig()[0]",
        "      break",
        "  print('Panel web: abre http://' + ip + ' en el celular (misma red WiFi)')",
        "  await app.start_server(port=80)"]);
      if (!PY.tareas_) PY.tareas_ = [];
      if (PY.tareas_.indexOf(servidor) < 0) PY.tareas_.push(servidor);
      return "_panel['titulo'] = str(" + (PY.valueToCode(b, "TITLE", PY.ORDER_NONE) || "'Panel ESP32'") + ")\n" +
        "_panel['controles'] = []\n" + PY.statementToCode(b, "CONTROLS").replace(/^ +/gm, "");
    };
    PY["web_ctrl_button"] = function (b) {
      return "_panel['controles'].append({'t': 'boton', 'n': " + cadena(b.getFieldValue("NAME")) + "})\n";
    };
    PY["web_ctrl_slider"] = function (b) {
      var n = cadena(b.getFieldValue("NAME")), min = Number(b.getFieldValue("MIN")), max = Number(b.getFieldValue("MAX"));
      return "_panel['controles'].append({'t': 'deslizador', 'n': " + n + ", 'min': " + min + ", 'max': " + max + "})\n" +
        "_panel['entradas'][" + n + "] = " + min + "\n";
    };
    PY["web_ctrl_switch"] = function (b) {
      var n = cadena(b.getFieldValue("NAME"));
      return "_panel['controles'].append({'t': 'interruptor', 'n': " + n + "})\n_panel['entradas'][" + n + "] = False\n";
    };
    PY["web_show"] = function (b) {
      preparar();
      return "_panel['valores'][" + cadena(b.getFieldValue("NAME")) + "] = " + (PY.valueToCode(b, "VALUE", PY.ORDER_NONE) || "''") + "\n";
    };
    PY["web_value"] = function (b) {
      preparar();
      return ["_panel['entradas'].get(" + cadena(b.getFieldValue("NAME")) + ", 0)", PY.ORDER_FUNCTION_CALL];
    };
    PY["web_pressed"] = function (b) {
      preparar();
      var f = PY.provideFunction_("panel_presionado", [
        "def " + PY.FUNCTION_NAME_PLACEHOLDER_ + "(nombre):",
        "  veces = _panel['entradas'].get(nombre, 0)",
        "  if veces:",
        "    _panel['entradas'][nombre] = veces - 1",
        "    return True",
        "  return False"]);
      return [f + "(" + cadena(b.getFieldValue("NAME")) + ")", PY.ORDER_FUNCTION_CALL];
    };
  }

  if (JS) {
    ["web_panel_start", "web_ctrl_button", "web_ctrl_slider", "web_ctrl_switch", "web_show"].forEach(function (t) {
      JS[t] = function () { return ""; };
    });
    JS["web_value"] = function () { return ["0", JS.ORDER_ATOMIC]; };
    JS["web_pressed"] = function () { return ["false", JS.ORDER_ATOMIC]; };
  }
})();
