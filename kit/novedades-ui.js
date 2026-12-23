/* ============================================================
   KIT-FLANDES · LA FRANJA DE DOCUMENTOS DE UNA NOVEDAD (17/12/2026)

   Una sola pieza para CONTRATACIÓN, ADMIN y las solicitudes del CONTRATISTA.
   Dos modos (pedido de Oss): «Un PDF con todo» (el paquete del SECOP II: la app
   reconoce cada página, lo separa y llena el formulario) o «Cada documento por
   separado» (una casilla por documento; la app verifica que sea lo que dice).

   K.novedades.franja(caja, o) → api
     o.principal   'otrosi' | 'terminacion' | 'suspension' | 'cesion'
     o.titulo      texto de la franja ('Documentos de la adición')
     o.contrato    { contrato, documento, vigencia, valorFinal, rp, nombre } (el freno)
     o.extras      casillas sueltas además de la principal: ['cdp','rp','reduccionRegistro']
     o.ocr(lista)  → Promise [texto]   ({ b64, mime: image/jpeg } por página; respaldo: b64 de PDF de una página; ruta novedadOcr)
     o.ya          documentos del registro [{ tipo, tramo, t, url, vale }] (se pintan «ya está»; vale = sirve como el principal)
     o.obligatorio true: sin el documento principal no se guarda
     o.alLeer(r)   r = { principal: x, porTipo: { tipo: x }, avisos:[], frena:[] }
   api.piezas()    → Promise [{ tipo, numero, tramo, pdf (dataURL), paginas }]
   api.listo()     → '' o el motivo por el que no se puede guardar
   ============================================================ */
(function (raiz) {
  'use strict';
  var K = raiz.KIT;
  if (!K || !K.novedades) return;
  var NV = K.novedades;

  var TIPOS_LISTA = ['otrosi', 'cdp', 'rp', 'reduccionRegistro', 'terminacion', 'suspension', 'reinicio', 'cesion', 'justificacion',
    'cbp', 'solicitudCdp', 'procuraduria', 'contraloria', 'policia', 'medidas', 'delitosSexuales', 'redam', 'planilla', 'parafiscales',
    'declaracion', 'poliza', 'actaInicio', 'oficio', 'otros'];
  var DE_CASILLA = { otrosi: 'El otrosí', terminacion: 'El acta de terminación', suspension: 'El acta de suspensión', reinicio: 'El acta de reinicio',
    cesion: 'El documento de la cesión', cdp: 'El CDP', rp: 'El RP', reduccionRegistro: 'La reducción al registro' };

  function esc(s) { return K.esc ? K.esc(s) : String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ico(n, t) { return K.icono ? K.icono(n, t || 16) : ''; }
  function b64(bytes) {
    var s = '', c = 0x8000;
    for (var i = 0; i < bytes.length; i += c) s += String.fromCharCode.apply(null, bytes.subarray(i, i + c));
    return btoa(s);
  }
  function aDataUrl(bytes) { return 'data:application/pdf;base64,' + b64(bytes); }

  /** Miniaturas: UN documento abierto por archivo y una página a la vez (13 copias de 16 MB no caben en un teléfono). */
  var MINI = { bytes: null, doc: null, cola: Promise.resolve() };
  function miniatura(bytes, n, canvas) {
    if (MINI.bytes !== bytes) {
      if (MINI.doc) MINI.doc.then(function (d) { try { d.destroy(); } catch (e) {} }, function () {});
      MINI.bytes = bytes;
      MINI.doc = K.clausulado.pdfjs().then(function (lib) { return lib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise; });
      MINI.cola = Promise.resolve();
    }
    var docP = MINI.doc;
    MINI.cola = MINI.cola.then(function () {
      if (!canvas.isConnected) return;
      return docP.then(function (doc) {
        return doc.getPage(n).then(function (pg) {
          var v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: 96 / v.width });
          canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
          return pg.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
        });
      });
    }).catch(function () {});
    return MINI.cola;
  }

  /** Un PDF de una sola página (respaldo del OCR si el teléfono no puede pintar la página). */
  function unaPagina(bytes, n) {
    return NV.partir(bytes, [{ paginas: [n] }]).then(function (r) { return b64(r[0].bytes); });
  }
  /** 17/12 · Las escaneadas viajan al OCR como JPEG de 1100 px (≈150 KB): medido en producción,
      4 imágenes = 6,7 s contra 13,9 s de 3 PDF. Se pintan una por una para no llenar la memoria. */
  function comoImagenes(bytes, nums) {
    return K.clausulado.pdfjs().then(function (lib) {
      return lib.getDocument({ data: bytes.slice(0), isEvalSupported: false }).promise.then(function (doc) {
        var out = [], cv = document.createElement('canvas');
        return nums.reduce(function (pr, n) {
          return pr.then(function () {
            return doc.getPage(n).then(function (pg) {
              var v = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: Math.min(3, 1100 / v.width) });
              cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
              var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height);
              return pg.render({ canvasContext: cx, viewport: vp }).promise.then(function () {
                out.push({ b64: cv.toDataURL('image/jpeg', 0.72).split(',')[1], mime: 'image/jpeg' });
              });
            });
          });
        }, Promise.resolve()).then(function () { try { doc.destroy(); } catch (e) {} cv.width = cv.height = 0; return out; });
      });
    });
  }

  /** Lee un archivo: páginas con texto; las escaneadas pasan por el OCR del CORE en una sola llamada. */
  function leerArchivo(file, ocr, avance) {
    var bytes;
    return file.arrayBuffer().then(function (ab) {
      bytes = new Uint8Array(ab);
      return NV.paginas(bytes);
    }).then(function (pgs) {
      var sin = pgs.filter(function (p) { return p.sinTexto || NV.clasificar(p.texto).tipo === 'sinLeer'; });
      if (!sin.length || !ocr) return { bytes: bytes, pgs: pgs };
      if (avance) avance('Leyendo ' + sin.length + (sin.length === 1 ? ' página escaneada' : ' páginas escaneadas') + '…');
      var nums = sin.map(function (p) { return p.n; });
      return comoImagenes(bytes, nums).then(null, function () { return Promise.all(nums.map(function (n) { return unaPagina(bytes, n); })); }).then(function (l) {
        return ocr(l).then(function (textos) {
          sin.forEach(function (p, i) { var t = (textos || [])[i]; if (t && t.replace(/\s/g, '').length > 60) { p.texto = t; p.sinTexto = false; p.ocr = true; } });
          return { bytes: bytes, pgs: pgs };
        }, function () { return { bytes: bytes, pgs: pgs }; });
      });
    });
  }

  function franja(caja, o) {
    o = o || {};
    var principal = o.principal || 'otrosi';
    var extras = o.extras || [];
    /* 23/12 (Oss, caso LAURA GRACIA 383) · o.basta: tipos que también cumplen lo obligatorio si el principal aún no está */
    var basta = o.basta || [];
    var EST = { modo: 'unificado', archivo: null, bytes: null, piezas: [], sueltos: {}, leyendo: false };
    var f = K.nodo('<section class="kit-tarjeta nv" aria-label="' + esc(o.titulo || 'Documentos') + '">' +
      '<div class="nv__cab"><h3 class="nv__t"></h3>' +
      '<div class="nv__modo" role="radiogroup" aria-label="Cómo vas a subir los documentos">' +
      '<button type="button" role="radio" aria-checked="true" data-m="unificado">' + ico('pdf', 15) + ' Un PDF con todo</button>' +
      '<button type="button" role="radio" aria-checked="false" data-m="separados">' + ico('archivo', 15) + ' Cada uno por separado</button></div></div>' +
      '<p class="nv__ayuda"></p><div class="nv__ya"></div><div class="nv__cuerpo"></div><div class="nv__estado" aria-live="polite"></div></section>');
    f.querySelector('.nv__t').textContent = o.titulo || 'Documentos';
    caja.appendChild(f);
    var cuerpo = f.querySelector('.nv__cuerpo'), est = f.querySelector('.nv__estado'), ayuda = f.querySelector('.nv__ayuda');

    /* lo que ya está en el registro del contrato */
    (function () {
      var ya = (o.ya || []).filter(function (x) { return x && x.url; });
      if (!ya.length) return;
      var c = f.querySelector('.nv__ya');
      c.appendChild(K.nodo('<p class="nv__ya-t">' + ico('check', 15) + ' Ya están en el contrato (no se vuelven a subir):</p>'));
      var ul = K.nodo('<ul class="nv__ya-l"></ul>');
      ya.forEach(function (x) {
        var li = K.nodo('<li><a target="_blank" rel="noopener"></a></li>');
        li.querySelector('a').textContent = x.t + (x.tramo && x.tramo !== 'PRIMARIO' ? ' · ' + (x.tramo === 'ADICION1' ? '1ª adición' : '2ª adición') : '');
        li.querySelector('a').href = x.url;
        ul.appendChild(li);
      });
      c.appendChild(ul);
    })();

    function estado(tipo, txt) {
      est.innerHTML = '';
      if (!txt) return;
      var p = K.nodo('<p class="nv__msj nv__msj--' + tipo + '">' + ico(tipo === 'ok' ? 'check' : (tipo === 'leyendo' ? 'reloj' : 'aviso'), 15) + ' <span></span></p>');
      p.querySelector('span').textContent = txt;
      est.appendChild(p);
    }

    function zona(texto, sub, alTomar) {
      var z = K.nodo('<label class="nv__zona" tabindex="0"><input type="file" accept="application/pdf,.pdf" hidden>' +
        '<span class="nv__zona-ico" aria-hidden="true">' + ico('pdf', 22) + '</span><span class="nv__zona-txt"><b></b><small></small></span></label>');
      z.querySelector('b').textContent = texto; z.querySelector('small').textContent = sub || '';
      var inp = z.querySelector('input');
      function tomar(file) {
        if (!file) return;
        if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') { estado('aviso', 'Sube el documento en PDF.'); return; }
        if (file.size > 25 * 1024 * 1024) { estado('aviso', 'El PDF pesa más de 25 MB.'); return; }
        alTomar(file, z);
      }
      inp.addEventListener('change', function () { tomar(inp.files && inp.files[0]); inp.value = ''; });
      z.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
      ['dragenter', 'dragover'].forEach(function (t) { z.addEventListener(t, function (e) { e.preventDefault(); z.classList.add('nv__zona--sobre'); }); });
      ['dragleave', 'drop'].forEach(function (t) { z.addEventListener(t, function (e) { e.preventDefault(); z.classList.remove('nv__zona--sobre'); }); });
      z.addEventListener('drop', function (e) { tomar(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]); });
      return z;
    }

    function ocupado(z, si) { if (!z) return; z.classList.toggle('kit-ocupado', !!si); if (si) z.setAttribute('aria-busy', 'true'); else z.removeAttribute('aria-busy'); }

    /* -------- validar y avisar al formulario -------- */
    function revisar() {
      var porTipo = {}, frena = [], avisos = [];
      var lista = EST.modo === 'unificado' ? EST.piezas : Object.keys(EST.sueltos).map(function (k) { return EST.sueltos[k]; });
      lista.forEach(function (p) {
        if (!p || p.tipo === 'sinLeer' || p.tipo === 'otros') return;
        var x = NV.extraer(p.tipo, p.texto || '');
        /* 22/12 · las fechas de terminación leídas, con su página, para que la vista las ofrezca */
        if (p.tipo === 'otrosi' && NV.fechasFin) x.fechas = NV.fechasFin((p.pgs || EST.pgs || []).filter(function (g) { return p.paginas.indexOf(g.n) >= 0; }), x);
        p.x = x;
        var v = NV.validar(x, o.contrato || {});
        /* los soportes (CBP, antecedentes…) no traen N° de contrato: sin ese aviso, que solo confunde */
        if ([principal].concat(o.extras || []).indexOf(p.tipo) < 0) v.avisos = v.avisos.filter(function (m) { return !/^No se encontr/.test(m); });
        p.frena = v.frena; p.avisos = v.avisos;
        v.frena.forEach(function (m) { frena.push((DE_CASILLA[p.tipo] || NV.tipo(p.tipo).t) + ': ' + m); });
        v.avisos.forEach(function (m) { avisos.push((DE_CASILLA[p.tipo] || NV.tipo(p.tipo).t) + ': ' + m); });
        if (!porTipo[p.tipo]) porTipo[p.tipo] = x;
      });
      pintarLista();
      var r = { principal: porTipo[principal] || null, porTipo: porTipo, frena: frena, avisos: avisos };
      if (frena.length) estado('malo', frena[0] + (frena.length > 1 ? ' (y ' + (frena.length - 1) + ' más)' : '') + ' No se usó para llenar el formulario.');
      else if (!r.principal && basta.some(function (k) { return porTipo[k]; })) estado('ok', 'Leí ' + (DE_CASILLA[basta[0]] || 'el documento').toLowerCase() + '. Con este documento puedes registrar; ' + (DE_CASILLA[principal] || 'el otro').toLowerCase() + ' es opcional.');
      else if (!r.principal && lista.length) estado('aviso', 'No encontré ' + (DE_CASILLA[principal] || 'el documento principal').toLowerCase() + ' en lo que subiste. Revisa las piezas.');
      else if (r.principal) estado('ok', 'Leí ' + lista.length + (lista.length === 1 ? ' documento' : ' documentos') + '. Revisa los datos en el formulario.');
      if (o.alLeer) o.alLeer(r);
    }

    /* -------- modo unificado -------- */
    function pintarUnificado() {
      cuerpo.innerHTML = '';
      ayuda.textContent = 'Sube el PDF tal como sale del SECOP II. La app reconoce cada documento, lo separa y guarda cada uno en su lugar. Si se equivocó en una página, cámbiala.';
      cuerpo.appendChild(zona(EST.archivo ? 'Cambiar el PDF (' + EST.archivo.name + ')' : 'Subir el PDF con todos los documentos', 'Otrosí, CDP, RP, antecedentes… en un solo archivo.', function (file, z) {
        if (EST.leyendo) return;
        EST.leyendo = true; ocupado(z, true); estado('leyendo', 'Leyendo ' + file.name + '…');
        leerArchivo(file, o.ocr, function (m) { estado('leyendo', m); }).then(function (r) {
          EST.archivo = file; EST.bytes = r.bytes; EST.pgs = r.pgs;
          EST.piezas = NV.agrupar(r.pgs);
          pintarUnificado(); revisar();
        }, function (e) { estado('malo', (e && e.message) || 'No se pudo leer el PDF. Llena el formulario a mano.'); })
          .then(function () { EST.leyendo = false; ocupado(z, false); });
      }));
      cuerpo.appendChild(K.nodo('<div class="nv__lista"></div>'));
      pintarLista();
    }
    function pintarLista() {
      var l = cuerpo.querySelector('.nv__lista');
      if (!l) return;
      l.innerHTML = '';
      if (EST.modo !== 'unificado' || !EST.piezas.length) return;
      EST.piezas.forEach(function (p, i) {
        var fila = K.nodo('<div class="nv__pieza' + (p.frena && p.frena.length ? ' nv__pieza--mal' : '') + '"><canvas class="nv__mini" width="96" height="124" aria-hidden="true"></canvas>' +
          '<div class="nv__pieza-txt"><label class="nv__pieza-tipo"><span class="nv__oculto">Qué documento es</span><select></select></label>' +
          '<span class="nv__pags"></span><span class="nv__nota"></span></div></div>');
        var sel = fila.querySelector('select');
        TIPOS_LISTA.concat(p.tipo === 'sinLeer' ? ['sinLeer'] : []).forEach(function (k) {
          var op = document.createElement('option'); op.value = k; op.textContent = k === 'sinLeer' ? 'Página sin leer: escoge qué es' : NV.tipo(k).t; sel.appendChild(op);
        });
        sel.value = p.tipo;
        sel.addEventListener('change', function () { p.tipo = sel.value; p.t = NV.tipo(p.tipo).t; revisar(); });
        fila.querySelector('.nv__pags').textContent = p.desde === p.hasta ? 'Pág. ' + p.desde : 'Págs. ' + p.desde + '–' + p.hasta;
        var nota = (p.frena && p.frena[0]) || (p.avisos && p.avisos[0]) || (p.tipo === principal ? 'Documento principal: de aquí sale el formulario.' : 'Se guarda en el contrato.');
        fila.querySelector('.nv__nota').textContent = nota;
        l.appendChild(fila);
        if (EST.bytes) miniatura(EST.bytes, p.desde, fila.querySelector('canvas'));
        void i;
      });
    }

    /* -------- modo separados -------- */
    function pintarSeparados() {
      cuerpo.innerHTML = '';
      ayuda.textContent = o.ayudaSep || 'Sube cada documento en su casilla. La app revisa que cada PDF sea lo que dice y que sea de este contrato.';
      [principal].concat(extras).concat(['otros']).forEach(function (k) {
        var p = EST.sueltos[k];
        var t = k === 'otros' ? 'Otros soportes (opcional)' : (DE_CASILLA[k] || NV.tipo(k).t) + (o.obligatorio && basta.length && (k === principal || basta.indexOf(k) >= 0) ? (k === principal ? ' (recomendado)' : '') : (k === principal && o.obligatorio ? ' *' : ' (opcional)'));
        var caja2 = K.nodo('<div class="nv__casilla"></div>');
        caja2.appendChild(zona(p ? p.archivo.name : t, p ? 'Toca para cambiarlo' : '', function (file, z) {
          ocupado(z, true); estado('leyendo', 'Leyendo ' + file.name + '…');
          leerArchivo(file, o.ocr).then(function (r) {
            var texto = r.pgs.map(function (x) { return x.texto; }).join('\n'), c = NV.clasificar(texto);
            EST.sueltos[k] = { tipo: k === 'otros' ? (c.tipo && c.tipo !== 'sinLeer' ? c.tipo : 'otros') : k, archivo: file, bytes: r.bytes, pgs: r.pgs, texto: texto,
                               paginas: r.pgs.map(function (x) { return x.n; }), numero: c.numero || 0, parece: c.tipo };
            pintarSeparados(); revisar();
            if (k !== 'otros' && c.tipo && c.tipo !== k && !r.pgs.some(function (g) { return NV.clasificar(g.texto).tipo === k; }) &&   /* 23/12 · el otrosí viene detrás de la justificación (383) */
                 c.tipo !== 'sinLeer' && c.tipo !== 'otros') estado('aviso', file.name + ' parece ' + NV.tipo(c.tipo).t.toLowerCase() + ', no ' + (DE_CASILLA[k] || k).toLowerCase() + '. Revísalo.');
          }, function (e) { estado('malo', (e && e.message) || 'No se pudo leer el PDF.'); }).then(function () { ocupado(z, false); });
        }));
        if (p) {
          var q = K.nodo('<button type="button" class="kit-btn kit-btn--plano nv__quitar" aria-label="Quitar ' + esc(p.archivo.name) + '">' + ico('cerrar', 15) + ' Quitar</button>');
          q.addEventListener('click', function () { delete EST.sueltos[k]; pintarSeparados(); revisar(); });
          caja2.appendChild(q);
        }
        cuerpo.appendChild(caja2);
      });
    }

    function modo(m) {
      EST.modo = m;
      [].forEach.call(f.querySelectorAll('.nv__modo [role=radio]'), function (b) { b.setAttribute('aria-checked', b.getAttribute('data-m') === m ? 'true' : 'false'); });
      estado('', '');
      if (m === 'unificado') pintarUnificado(); else pintarSeparados();
      revisar();
    }
    [].forEach.call(f.querySelectorAll('.nv__modo [role=radio]'), function (b) { b.addEventListener('click', function () { modo(b.getAttribute('data-m')); }); });
    modo(o.modo === 'separados' ? 'separados' : 'unificado');   /* 23/12 (Oss, 383) · la vista decide con cuál abre */

    /** ¿Está el documento k? (subido aquí o el que trajo la solicitud) */
    function F_tiene(k) {
      var lista = EST.modo === 'unificado' ? EST.piezas : Object.keys(EST.sueltos).map(function (q) { return EST.sueltos[q]; });
      return lista.some(function (p) { return p && p.tipo === k; }) || (o.ya || []).some(function (x) { return x.tipo === k && x.vale; });
    }

    return {
      nodo: f,
      estado: estado,
      tiene: F_tiene,
      /** Lo que se manda al CORE. tramo lo pone la vista. */
      /** parte: '' todas · 'clave' la principal y sus extras (viajan con la novedad) · 'soportes' el resto
          (antecedentes, justificación…: suben después, de a una, sin frenar el guardado). */
      piezas: function (tramo, parte) {
        var clave = [principal].concat(o.extras || []);
        function va(t) { return !parte || (parte === 'clave' ? clave.indexOf(t) >= 0 : clave.indexOf(t) < 0); }
        if (EST.modo === 'unificado') {
          if (!EST.bytes || !EST.piezas.length) return Promise.resolve([]);
          var ps = EST.piezas.filter(function (p) { return p.tipo !== 'sinLeer' && va(p.tipo); }).map(function (p) { return p; });
          var sinLeer = EST.piezas.filter(function (p) { return p.tipo === 'sinLeer'; });
          if (sinLeer.length && va('otros')) ps.push({ tipo: 'otros', paginas: [].concat.apply([], sinLeer.map(function (p) { return p.paginas; })) });
          if (!ps.length) return Promise.resolve([]);
          return NV.partir(EST.bytes, ps).then(function (r) {
            return r.map(function (x) { return { tipo: x.pieza.tipo, numero: x.pieza.numero ? String(x.pieza.numero) : '', tramo: /^(otrosi|cdp|rp|reduccionRegistro)$/.test(x.pieza.tipo) ? (tramo || '') : '', pdf: aDataUrl(x.bytes) }; });
          });
        }
        return Promise.resolve(Object.keys(EST.sueltos).filter(function (k) { return va(EST.sueltos[k].tipo); }).map(function (k) {
          var p = EST.sueltos[k];
          return { tipo: p.tipo, numero: p.numero ? String(p.numero) : '', tramo: /^(otrosi|cdp|rp|reduccionRegistro)$/.test(p.tipo) ? (tramo || '') : '', pdf: aDataUrl(p.bytes) };
        }));
      },
      /** '' si se puede guardar; si no, el motivo. */
      listo: function () {
        var lista = EST.modo === 'unificado' ? EST.piezas : Object.keys(EST.sueltos).map(function (k) { return EST.sueltos[k]; });
        if (lista.some(function (p) { return p.frena && p.frena.length; })) return 'Uno de los documentos es de otro contrato o de otra persona: quítalo.';
        var hay = lista.some(function (p) { return p.tipo === principal; }) || (o.ya || []).some(function (x) { return x.tipo === principal && x.vale; });   /* 17/12 · solo cuenta lo que trajo la solicitud, no un otrosí viejo */
        if (!hay && basta.length) hay = basta.some(function (k) { return F_tiene(k); });
        if (o.obligatorio && !hay && basta.length) return 'Falta ' + [principal].concat(basta).map(function (k) { return (DE_CASILLA[k] || 'el documento').toLowerCase(); }).join(' o ') + ' (PDF): con uno de los dos basta.';
        if (o.obligatorio && !hay) return 'Falta ' + (DE_CASILLA[principal] || 'el documento').toLowerCase() + ' (PDF): es obligatorio.';
        return '';
      },
      hayDocumentos: function () { return EST.modo === 'unificado' ? EST.piezas.length > 0 : Object.keys(EST.sueltos).length > 0; }
    };
  }

  /** 22/12/2026 (caso WILSON 313) · «Fechas leídas»: botones para escoger la fecha final entre las del documento y la que
      da el plazo, y el aviso si no cuadran. inp = el campo de fecha ya pintado; se sigue pudiendo escribir a mano.
      o: { x (lo leído), inicio (del contrato), hoy (fecha final de hoy), poner(f) } → { propuesta, cuadra } */
  function fechasLeidas(inp, o) {
    var campo = inp && inp.closest('.campo'), x = (o && o.x) || {};
    if (!campo) return { propuesta: x.fechaFinal || '', cuadra: true };
    var vieja = inp.__nvCaja;
    if (vieja) vieja.remove();
    inp.__nvCaja = null;
    var porPlazo = o.inicio ? NV.finPorPlazo(o.inicio, x.plazo) : '';
    var ops = (x.fechas && x.fechas.length ? x.fechas : (x.fechaFinal ? [{ f: x.fechaFinal, pag: 0, que: 'otrosí' }] : [])).map(function (a) {
      return { f: a.f, t: a.que + (a.pag ? ', pág. ' + a.pag : '') };
    });
    var txtPlazo = x.plazo ? [x.plazo.meses ? x.plazo.meses + (x.plazo.meses === 1 ? ' mes' : ' meses') : '', x.plazo.dias ? x.plazo.dias + (x.plazo.dias === 1 ? ' día' : ' días') : ''].filter(Boolean).join(' y ') : '';
    var igual = ops.filter(function (a) { return a.f === porPlazo; })[0];
    if (porPlazo && igual) igual.t += ' · cuadra con ' + txtPlazo;
    else if (porPlazo) ops.push({ f: porPlazo, t: 'según el plazo de ' + txtPlazo });
    if (!ops.length) return { propuesta: '', cuadra: true };
    var cuadra = !porPlazo || !x.fechaFinal || porPlazo === x.fechaFinal;
    var caja = K.nodo('<div class="nv__fechas" role="group" aria-label="Fechas leídas del documento"><p class="nv__fechas-t">Fechas de terminación leídas: toca la correcta o escríbela a mano.</p><div class="nv__fechas-l"></div></div>');
    ops.forEach(function (a) {
      var b = K.nodo('<button type="button" class="nv__fecha" aria-pressed="false"><b></b><small></small></button>');
      b.querySelector('b').textContent = a.f; b.querySelector('small').textContent = a.t.charAt(0).toUpperCase() + a.t.slice(1);
      b.addEventListener('click', function () { o.poner(a.f); });
      a.b = b; caja.lastChild.appendChild(b);
    });
    if (!cuadra) {
      var av = K.nodo('<p class="nv__msj nv__msj--aviso">' + ico('aviso', 15) + ' <span></span></p>');
      av.querySelector('span').textContent = 'El documento dice ' + x.fechaFinal + ', pero ' + txtPlazo + ' desde el ' + o.inicio + ' terminan el ' + porPlazo + '. Escoge la correcta.';
      caja.insertBefore(av, caja.firstChild);
    }
    var fila = campo.closest('.campo-fila') || campo;
    fila.parentNode.insertBefore(caja, fila.nextSibling);
    inp.__nvCaja = caja;
    function marcar() {
      var v = K.fecha ? K.fecha(inp.value) : inp.value;
      ops.forEach(function (a) { a.b.setAttribute('aria-pressed', a.f === v ? 'true' : 'false'); });
    }
    if (inp.__nvMarcar) inp.removeEventListener('change', inp.__nvMarcar);
    inp.__nvMarcar = marcar;
    inp.addEventListener('change', marcar);
    marcar();
    return { propuesta: cuadra ? (x.fechaFinal || '') : '', cuadra: cuadra };
  }

  NV.franja = franja;
  NV.fechasLeidas = fechasLeidas;
  NV.leerArchivo = leerArchivo;
})(typeof window !== 'undefined' ? window : this);
