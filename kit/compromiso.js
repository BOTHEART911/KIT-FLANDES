/* ============================================================
   KIT-FLANDES · ACTA DE COMPROMISO (15/12/2026)

   La cuenta que se reporta ANTES de que termine su periodo en el cierre
   de diciembre lleva un acta de compromiso firmada por el contratista
   (una sola por contrato). Esta pieza la muestra en todas las apps:

     CONTRATISTA
       K.piezas.compromiso.firmar(acta, ctx)   -> Promise {acta:{acepta, programadas}} | null
         (dentro de «Reportar»: un solo paso, la firma va en el mismo viaje)
       K.piezas.compromiso.tarjetaMia(resumen) -> nodo «Mi acta de compromiso» + «Cumplir mi compromiso»
     OFICINAS (SUP, CONT, CONTABILIDAD, TESORERÍA, ADMIN)
       K.piezas.compromiso.tarjeta(idContrato, op) -> nodo (vacío si el contrato no tiene acta)
         op.verificar = {fila, id, informe} solo en SUPERVISIÓN (Cumplida / No cumplida)
       El índice de actas se pide UNA vez por sesión, de fondo (actasCompromisoIdx).
     ADMIN
       K.piezas.compromiso.listado()  -> capa con el listado y el Excel

   Lo programado lo separa el teléfono con el motor del kit
   (informe-cuentas.js · proyeccion); el CORE comprueba que cada frase esté
   en lo que el contratista escribió.
   ============================================================ */
(function () {
  'use strict';
  var K = window.KIT;
  if (!K) return;

  var ESTADOS = {
    'FIRMADA': ['Firmada', 'aviso'],
    'CON VO. BO.': ['Con Vo. Bo.', 'ok'],
    'EVIDENCIAS ENTREGADAS': ['Evidencias entregadas', 'ok'],
    'CUMPLIDA': ['Cumplida', 'ok'],
    'NO CUMPLIDA': ['No cumplida', 'malo']
  };
  function pastilla(estado, abierta) {
    var e = ESTADOS[estado] || [estado || '—', 'aviso'];
    var vencida = abierta === false && (estado === 'FIRMADA' || estado === 'CON VO. BO.');
    if (vencida) e = [e[0] + ' · sin evidencias', 'malo'];
    return '<span class="ac-pas ac-pas--' + e[1] + '">' + K.esc(e[0]) + '</span>';
  }
  function fechaCorta(t) { var m = /^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?/.exec(String(t || '')); return m ? m[1] + '/' + m[2] + (m[4] ? ' ' + m[4] + ':' + m[5] : '') : String(t || ''); }

  /* ══════════════ capa propia (con cuerpo libre) ══════════════ */
  function capa(titulo, cuerpoHtml, opciones) {
    opciones = opciones || {};
    var hoja = K.nodo(
      '<div class="kit-capa ac-capa" role="dialog" aria-modal="true" aria-label="' + K.esc(titulo) + '">' +
      '  <div class="kit-capa__velo"></div>' +
      '  <section class="kit-capa__hoja ac-hoja' + (opciones.ancha ? ' ac-hoja--ancha' : '') + '">' +
      '    <header class="kit-capa__h">' + K.esc(titulo) +
      '      <button type="button" class="kit-capa__x" aria-label="Cerrar">' + K.icono('cerrar', 18) + '</button></header>' +
      '    <div class="kit-capa__cuerpo ac-cuerpo">' + cuerpoHtml + '</div>' +
      (opciones.pie ? '    <div class="kit-capa__pie ac-pie">' + opciones.pie + '</div>' : '') +
      '  </section></div>');
    document.body.appendChild(hoja);
    var cerrado = false;
    function cerrar() {
      if (cerrado) return; cerrado = true;
      hoja.classList.remove('kit-capa--on');
      document.removeEventListener('keydown', esc);
      setTimeout(function () { if (hoja.parentNode) hoja.parentNode.removeChild(hoja); }, 220);
      if (opciones.alCerrar) opciones.alCerrar();
    }
    function esc(ev) { if (ev.key === 'Escape' && !K.ocupado) cerrar(); }
    document.addEventListener('keydown', esc);
    hoja.querySelector('.kit-capa__x').addEventListener('click', function () { if (!K.ocupado) cerrar(); });
    hoja.querySelector('.kit-capa__velo').addEventListener('click', function () { if (!K.ocupado) cerrar(); });
    setTimeout(function () { hoja.classList.add('kit-capa--on'); }, 10);
    return { nodo: hoja, cuerpo: hoja.querySelector('.ac-cuerpo'), pie: hoja.querySelector('.ac-pie'), cerrar: cerrar };
  }

  /* ══════════════ lo programado (motor del kit) ══════════════ */
  function proyeccion() {
    var I = K.piezas.informeCuentas;
    return I && I._estr && I._estr.proyeccion ? I._estr.proyeccion : null;
  }
  /** [{n, o, t}] -> [{n, o, t}] solo con las frases programadas de cada obligación */
  function programadas(obl, ref) {
    var P = proyeccion(), out = [];
    (obl || []).forEach(function (o) {
      var t = String(o.t || '').normalize('NFC');
      var frases = [];
      if (P) {
        try {
          var A = P(t, ref);
          /* 16/12 · frases programadas seguidas (o separadas por un trozo corto, como «m. a 8:00 p. m.») se toman
             del texto original de corrido, para que el acta diga exactamente lo que escribió */
          var tramos = [];
          (A.frases || []).forEach(function (fr) {
            if (fr.tipo !== 'proy') return;
            var u = tramos[tramos.length - 1];
            if (u && fr.i - u.f <= 25) u.f = fr.f; else tramos.push({ i: fr.i, f: fr.f });
          });
          tramos.forEach(function (x) { var s = t.slice(x.i, x.f).trim(); if (s) frases.push(s); });
        } catch (e) { frases = []; }
      }
      if (frases.length) out.push({ n: o.n, o: o.o, t: frases.join('. ').replace(/\.\./g, '.') });
    });
    return out;
  }

  /**
   * 16/12 · ¿Escribió en futuro lo que aún no hace? [{n, t}] (texto de cada obligación) + ref (aaaa-mm-dd)
   * -> { conProg: nº de obligaciones con algo programado, pasado: [{n, x, d}] frases en pasado con fecha
   *      que aún no llega }. La usan la firma del acta (CONTRATISTA) y la revisión (SUPERVISIÓN, CONTRATACIÓN).
   */
  function revisarTiempos(obl, ref) {
    var P = proyeccion(), out = { conProg: 0, pasado: [], medido: !!P };
    if (!P || !ref) return out;
    (obl || []).forEach(function (o) {
      var t = String(o.t || '').normalize('NFC');
      if (!t.trim()) return;
      try {
        var A = P(t, ref);
        if (A.hayProy) out.conProg++;
        (A.avisos || []).forEach(function (a) { if (a.tipo === 'pasadoFuturo') out.pasado.push({ n: o.n, x: a.x, d: a.d }); });
      } catch (e) { /* sin medir esa */ }
    });
    return out;
  }
  function listaPasado(pas) {
    return '<ul class="ac-pasado">' + pas.map(function (p) {
      return '<li><b>Obligación ' + K.esc(String(p.n)) + ':</b> escribiste en pasado algo del <b>' + K.esc(p.x) + '</b>, que todavía no llega.</li>'; }).join('') + '</ul>';
  }

  /** 16/12 · La firma no sigue: le dice qué corregir (lo que no ha hecho va en futuro). */
  function frenar(acta, ctx, prog, rev) {
    var fin = acta.finPeriodo ? K.fecha(acta.finPeriodo) : 'el fin de tu periodo';
    var html =
      '<p class="ac-lead">Vas a reportar tu cuenta <b>' + K.esc(String(ctx.informe || '')) + (ctx.total ? ' de ' + ctx.total : '') + '</b> antes de que termine su periodo (' + K.esc(fin) + '). ' +
      'Lo que ya hiciste va en <b>pasado</b>; lo de los días que aún no trabajas va en <b>futuro</b>, como programado.</p>' +
      (!prog.length ? '<p class="ac-nota ac-nota--malo">' + K.icono('aviso', 16) + ' <span>No escribiste nada <b>programado</b>. Todo está como si ya lo hubieras hecho, pero aún te faltan días.</span></p>' : '') +
      (rev.pasado.length ? '<p class="ac-nota ac-nota--malo">' + K.icono('aviso', 16) + ' <span>Hay actividades en pasado con fechas que todavía no llegan:</span></p>' + listaPasado(rev.pasado) : '') +
      '<h3 class="ac-sub">Cómo corregirlo</h3>' +
      '<p class="ac-ej">Del [fecha] al [fecha] <b>se tiene programado</b> [qué vas a hacer, cuántos y para quién].</p>' +
      '<p class="ac-nota"><span>Toca <b>Editar mi cuenta</b>, escribe así lo de los días que faltan y vuelve a tocar <b>Reportar</b>. Tu supervisor(a) verifica después lo programado con las evidencias.</span></p>';
    var c = capa('Antes de firmar el acta', html, {
      pie: '<button type="button" class="kit-btn kit-btn--marca ac-no">' + K.icono('lapiz', 18) + ' Editar mi cuenta</button>'
    });
    return new Promise(function (res) {
      var listo = false;
      function fin(v) { if (listo) return; listo = true; res(v); c.cerrar(); }
      c.pie.querySelector('.ac-no').addEventListener('click', function () { fin(null); });
      c.nodo.querySelector('.kit-capa__x').addEventListener('click', function () { fin(null); });
      c.nodo.querySelector('.kit-capa__velo').addEventListener('click', function () { fin(null); });
    });
  }

  /* ══════════════ CONTRATISTA · firmar dentro de Reportar ══════════════ */
  function firmar(acta, ctx) {
    ctx = ctx || {};
    var prog = programadas(acta.obl, acta.ref);
    var tipo = acta.tipo === 'ultima' ? 'última' : 'penúltima';
    /* 16/12 · sin nada programado, o con algo en pasado que aún no pasa, no se firma: se corrige primero */
    var rev = revisarTiempos(acta.obl, acta.ref);
    if (rev.medido && (!prog.length || rev.pasado.length)) return frenar(acta, ctx, prog, rev);
    var lista = prog.length
      ? '<ol class="ac-prog">' + prog.map(function (p) {
          return '<li><b>Obligación ' + p.n + '</b><span>' + K.esc(p.t) + '</span></li>'; }).join('') + '</ol>'
      : '<p class="ac-nota ac-nota--aviso">' + K.icono('aviso', 16) + ' <span>No encontramos frases de lo que tienes <b>programado</b>. Si aún te faltan días por trabajar, cancela, edita tu cuenta y escribe lo de esos días así: «Del [fecha] al [fecha] se tiene programado…».</span></p>';
    var html =
      (acta.misma
        ? '<p class="ac-lead">Vas a reportar la corrección de tu cuenta <b>' + K.esc(String(ctx.informe || '')) + (ctx.total ? ' de ' + ctx.total : '') + '</b>. ' +
          'Tu acta de compromiso (mismo código) se actualiza con lo programado de esta versión y tu supervisor(a) le da el visto bueno al aprobarla.</p>'
        : acta.adicion
        ? '<p class="ac-lead">Vas a ' + (ctx.fisico ? 'generar' : 'reportar') + ' tu cuenta <b>' + K.esc(String(ctx.informe || '')) + (ctx.total ? ' de ' + ctx.total : '') + '</b> (' + tipo + ') antes de que termine su periodo. ' +
          'Ya firmaste el acta de compromiso con tu cuenta <b>' + K.esc(String(acta.de || '')) + '</b>: lo programado de esta cuenta <b>se suma a la misma acta</b> (adición, mismo código) y tu supervisor(a) le da el visto bueno al aprobar esta cuenta.</p>'
        : '<p class="ac-lead">Vas a ' + (ctx.fisico ? 'generar' : 'reportar') + ' tu cuenta <b>' + K.esc(String(ctx.informe || '')) + (ctx.total ? ' de ' + ctx.total : '') + '</b> (' + tipo + ')' + (ctx.fisico ? ' en físico' : '') + ' antes de que termine su periodo. ' +
          'Para eso firmas, <b>una sola vez por contrato</b>, el acta de compromiso de ejecución.</p>') +
      '<dl class="ac-datos">' +
      '<div><dt>Tu contrato termina</dt><dd>' + K.esc(acta.finTxt || '') + '</dd></div>' +
      '<div><dt>Evidencias de lo programado</dt><dd>hasta el ' + K.esc(acta.soportes || '') + '</dd></div>' +
      '<div><dt>Le avisamos a</dt><dd>' + K.esc(ctx.supervisor || 'tu supervisor(a)') + '</dd></div>' +
      '</dl>' +
      '<h3 class="ac-sub">Te comprometes a</h3>' +
      '<ul class="ac-comp">' +
      '<li>Ejecutar lo programado hasta el ' + K.esc(acta.finTxt || 'fin de tu contrato') + '.</li>' +
      '<li>Pagar los aportes de los días que trabajes después de radicar y entregar la planilla cuando te la pidan.</li>' +
      '<li>Cargar en «Cumplir mi compromiso» las evidencias de lo programado a más tardar el ' + K.esc(acta.soportes || '') + '</li>' +
      '<li>Avisar de inmediato a tu supervisor(a) si algo te impide cumplir.</li>' +
      '<li>Si no cumples, tu supervisor(a) deja constancia y la Alcaldía puede adelantar las acciones que correspondan.</li>' +
      '</ul>' +
      '<h3 class="ac-sub">' + (acta.misma ? 'Lo programado que queda en el acta' : acta.adicion ? 'Lo programado que se suma al acta' : 'Lo programado que va en el acta') + '</h3>' + lista +
      '<label class="ac-acepto"><input type="checkbox"> <span>' + (acta.misma ? 'Confirmo: me comprometo con lo programado de esta versión de mi cuenta.</span></label>' : acta.adicion ? 'Confirmo la adición: me comprometo también con lo programado de esta cuenta.</span></label>' : 'Leí el acta y me comprometo a cumplirla. Mi firma registrada va en el acta y mi supervisor(a) le da el visto bueno al ' + (ctx.fisico ? 'recibir la cuenta en físico' : 'aprobar la cuenta') + '.</span></label>');
    var c = capa(acta.misma ? 'Actualizar el acta de compromiso' : acta.adicion ? 'Adición al acta de compromiso' : 'Acta de compromiso de ejecución', html, {
      pie: '<button type="button" class="kit-btn kit-btn--plano ac-no">Cancelar</button>' +
           '<button type="button" class="kit-btn kit-btn--marca ac-si" disabled>' + K.icono('lapiz', 18) + (acta.misma ? ' Actualizar acta y reportar' : acta.adicion ? ' Confirmar adición y reportar' : (ctx.fisico ? ' Firmar y generar' : ' Firmar y reportar')) + '</button>'
    });
    var si = c.pie.querySelector('.ac-si'), caja = c.cuerpo.querySelector('.ac-acepto input');
    caja.addEventListener('change', function () { si.disabled = !caja.checked; });
    return new Promise(function (res) {
      var listo = false;
      function fin(v) { if (listo) return; listo = true; res(v); c.cerrar(); }
      c.pie.querySelector('.ac-no').addEventListener('click', function () { fin(null); });
      si.addEventListener('click', function () {
        if (!caja.checked) return;
        fin({ acta: { acepta: true, programadas: prog.map(function (p) { return { n: p.n, t: p.t }; }) } });
      });
      c.nodo.querySelector('.kit-capa__x').addEventListener('click', function () { fin(null); });
      c.nodo.querySelector('.kit-capa__velo').addEventListener('click', function () { fin(null); });
    });
  }

  /* ══════════════ ver archivos (PDF o evidencia) ══════════════ */
  function ver(app, id, archivo, titulo) {
    if (!K.piezas.visor) return;
    K.piezas.visor.abrir([{
      titulo: titulo || 'Acta de compromiso',
      tipo: /\.(jpe?g|png|webp)$/i.test(String(titulo || '')) ? 'imagen' : 'pdf',
      cargar: function () {
        return K.pedir(app === 'CONTRATISTA' ? 'compromisoArchivo' : 'actaCompromisoArchivo', { id: id, archivo: archivo || '' }, { ms: 60000 })
          .then(function (r) { return { nombre: r.nombre, mime: r.mime, tipo: r.tipo, base64: r.base64 }; });
      }
    }], { indice: 0 });
  }

  /* ══════════════ CONTRATISTA · mi acta y cumplir ══════════════ */
  function tarjetaMia(r) {
    if (!r) return null;
    var n = K.nodo(
      '<section class="kit-tarjeta ac-mia">' +
      '<div class="ac-mia__t">' + K.icono('documento', 20) + '<div><b>Mi acta de compromiso</b><small>Firmada el ' + K.esc(fechaCorta(r.fechaFirma)) + ' con la cuenta ' + K.esc(String(r.informe)) + '</small></div>' + pastilla(r.estado, r.abierta) + '</div>' +
      ((r.estado === 'FIRMADA' || r.estado === 'CON VO. BO.') && r.abierta
        ? '<p class="ac-nota">Carga las evidencias de lo programado a más tardar el <b>' + K.esc(r.soportes) + '</b>.</p>' : '') +
      '<div class="ac-mia__b">' +
      ((r.estado === 'FIRMADA' || r.estado === 'CON VO. BO.') && r.abierta ? '<button type="button" class="kit-btn kit-btn--marca ac-cumplir">' + K.icono('clip', 18) + ' Cumplir mi compromiso</button>' : '') +
      '<button type="button" class="kit-btn kit-btn--plano ac-ver">' + K.icono('pdf', 18) + ' Ver acta</button>' +
      '</div></section>');
    n.querySelector('.ac-ver').addEventListener('click', function () {
      if (!r.pdf) { K.aviso('El PDF del acta se está armando. Vuelve a intentarlo en un minuto.', 'aviso', 6000); return; }
      ver('CONTRATISTA', '', '', 'Acta de compromiso');
    });
    var b = n.querySelector('.ac-cumplir');
    if (b) b.addEventListener('click', function () { cumplir(); });
    return n;
  }

  function cumplir() {
    var c = capa('Cumplir mi compromiso', '<p class="ac-cargando">Cargando tu acta…</p>', { ancha: true,
      pie: '<button type="button" class="kit-btn kit-btn--plano ac-cerrar">Cerrar</button><button type="button" class="kit-btn kit-btn--marca ac-entregar" disabled>' + K.icono('enviar', 18) + ' Entregar evidencias</button>' });
    c.pie.querySelector('.ac-cerrar').addEventListener('click', function () { if (!K.ocupado) c.cerrar(); });
    var A = null;
    K.pedir('compromiso', {}, { ms: 60000 }).then(function (r) {
      A = r.acta;
      if (!A) { c.cuerpo.innerHTML = '<p>Tu contrato no tiene acta de compromiso.</p>'; return; }
      pintar();
    })['catch'](function (e) { c.cuerpo.innerHTML = '<p class="ac-nota ac-nota--malo">' + K.esc((e && e.message) || 'No se pudo leer tu acta.') + '</p>'; });

    function pintar() {
      var abierta = A.abierta && (A.estado === 'FIRMADA' || A.estado === 'CON VO. BO.');
      c.cuerpo.innerHTML =
        '<p class="ac-lead">Sube las evidencias de lo que tenías programado (fotos o PDF). Plazo: <b>' + K.esc(A.soportes) + '</b>. ' + pastilla(A.estado, A.abierta) + '</p>' +
        (A.programadas.length ? '' : '<p class="ac-nota">Tu acta no tiene actividades programadas: puedes entregar sin archivos.</p>') +
        '<ol class="ac-ev">' + A.programadas.map(function (p) {
          var l = A.evid[p.n] || [];
          return '<li data-n="' + p.n + '"><div class="ac-ev__h"><b>Obligación ' + p.n + '</b>' + (l.length ? '<span class="ac-pas ac-pas--ok">' + l.length + ' archivo' + (l.length === 1 ? '' : 's') + '</span>' : '<span class="ac-pas ac-pas--aviso">Sin evidencia</span>') + '</div>' +
            '<p class="ac-ev__t">' + K.esc(p.t) + '</p>' +
            '<ul class="ac-ev__l">' + l.map(function (f) {
              return '<li><button type="button" class="ac-link" data-ver="' + K.esc(f.id) + '" data-nom="' + K.esc(f.nombre) + '">' + K.icono(/\.pdf$/i.test(f.nombre) ? 'pdf' : 'imagen', 16) + ' ' + K.esc(f.nombre.replace(/^COMPROMISO_OBL\d+_/, '')) + '</button>' +
                (abierta ? '<button type="button" class="ac-quitar" data-quitar="' + K.esc(f.id) + '" aria-label="Quitar ' + K.esc(f.nombre) + '">' + K.icono('basura', 16) + '</button>' : '') + '</li>';
            }).join('') + '</ul>' +
            (abierta ? '<label class="kit-btn kit-btn--plano ac-subir">' + K.icono('clip', 18) + ' Subir evidencia<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" hidden></label>' : '') + '</li>';
        }).join('') + '</ol>' +
        (A.entrega ? '<p class="ac-nota">Entregaste el ' + K.esc(fechaCorta(A.entrega.fecha)) + '.</p>' : '') +
        (A.verif ? '<p class="ac-nota">' + K.esc(A.verif.resultado) + ' · ' + K.esc(A.verif.por) + (A.verif.nota ? ': ' + K.esc(A.verif.nota) : '') + '</p>' : '');
      c.pie.querySelector('.ac-entregar').disabled = !abierta;
      c.cuerpo.querySelectorAll('[data-ver]').forEach(function (b) { b.addEventListener('click', function () { ver('CONTRATISTA', '', b.getAttribute('data-ver'), b.getAttribute('data-nom')); }); });
      c.cuerpo.querySelectorAll('[data-quitar]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (K.ocupado) return;
          var n = +b.closest('[data-n]').getAttribute('data-n');
          K.ocupado = true; b.disabled = true;
          K.pedir('compromisoQuitar', { n: n, archivo: b.getAttribute('data-quitar') }, { ms: 60000 }).then(function (r) {
            K.ocupado = false; A.evid[r.n] = r.archivos; pintar();
          })['catch'](function (e) { K.ocupado = false; b.disabled = false; K.aviso((e && e.message) || 'No se pudo quitar.', 'malo', 7000); });
        });
      });
      c.cuerpo.querySelectorAll('.ac-subir input').forEach(function (inp) {
        inp.addEventListener('change', function () {
          var f = inp.files && inp.files[0]; inp.value = '';
          if (!f || K.ocupado) return;
          var n = +inp.closest('[data-n]').getAttribute('data-n');
          subir(n, f, inp.closest('.ac-subir'));
        });
      });
    }

    function subir(n, f, lab) {
      var esImg = /^image\//.test(f.type), esPdf = f.type === 'application/pdf';
      if (!esImg && !esPdf) { K.aviso('Solo fotos (JPG o PNG) y PDF.', 'aviso', 5000); return; }
      if (f.size > 10 * 1024 * 1024 && esPdf) { K.aviso('El PDF pesa más de 10 MB.', 'aviso', 5000); return; }
      K.ocupado = true; lab.classList.add('ac-ocupado');
      var prep = esImg && K.piezas.imagenes ? K.piezas.imagenes.preparar(f).then(function (r) { return r.dataUrl; })
        : new Promise(function (ok, mal) { var rd = new FileReader(); rd.onload = function () { ok(rd.result); }; rd.onerror = mal; rd.readAsDataURL(f); });
      var rid = 'c' + n + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      prep.then(function (dataUrl) {
        return K.pedir('compromisoSubir', { n: n, nombre: f.name, dataUrl: dataUrl, rid: rid }, { ms: 120000 });
      }).then(function (r) {
        K.ocupado = false; A.evid[r.n] = r.archivos; pintar(); K.aviso('Evidencia cargada.', 'ok', 3000);
      })['catch'](function (e) { K.ocupado = false; lab.classList.remove('ac-ocupado'); K.aviso((e && e.message) || 'No se pudo subir.', 'malo', 8000); });
    }

    c.pie.querySelector('.ac-entregar').addEventListener('click', function () {
      if (!A || K.ocupado) return;
      var faltan = A.programadas.filter(function (p) { return !(A.evid[p.n] || []).length; }).map(function (p) { return p.n; });
      K.piezas.confirmar.abrir({
        titulo: '¿Entregas tus evidencias?',
        texto: faltan.length ? 'Te faltan evidencias en la obligación ' + faltan.join(', ') + '. Si entregas así, tu supervisor(a) lo verá.' : 'Tu supervisor(a) las revisa y marca el compromiso como cumplido.',
        nota: 'Después de entregar ya no puedes cambiar los archivos.',
        si: 'Entregar', no: 'Seguir cargando'
      }).then(function (ok) {
        if (!ok) return;
        K.ocupado = true;
        K.piezas.guardado.mientras(K.pedir('compromisoEntregar', { aunAsi: true }, { ms: 60000 }), { titulo: 'Entregando tus evidencias', pasos: ['Guardando', 'Terminando'] })
          .then(function (r) { K.ocupado = false; A = r.acta; pintar(); K.disparar && K.disparar('kit:compromiso', A); })
          ['catch'](function (e) { K.ocupado = false; K.aviso((e && e.message) || 'No se pudo entregar.', 'malo', 8000); });
      });
    });
  }

  /* ══════════════ OFICINAS · índice de actas (una vez por sesión) ══════════════ */
  var IDX = null, IDX_P = null, ESPERAN = [];
  function indice() {
    if (IDX) return Promise.resolve(IDX);
    if (IDX_P) return IDX_P;
    IDX_P = K.pedir('actasCompromisoIdx', {}, { fondo: true, ms: 60000 }).then(function (r) {
      IDX = r || { actas: {} }; IDX_P = null;
      ESPERAN.splice(0).forEach(function (f) { try { f(); } catch (e) {} });
      return IDX;
    })['catch'](function () { IDX_P = null; return { actas: {} }; });
    return IDX_P;
  }
  function norm(s) { return String(s || '').trim().toUpperCase(); }

  /** Tarjeta corta para el detalle de una cuenta (vacía si el contrato no tiene acta). */
  function tarjeta(id, op) {
    op = op || {};
    var hueco = K.nodo('<div class="ac-hueco"></div>');
    function poner() {
      var e = IDX && IDX.actas && IDX.actas[norm(id)];
      hueco.innerHTML = '';
      if (!e) return;
      var n = K.nodo(
        '<section class="ac-of" role="note">' + K.icono('documento', 18) +
        '<div class="ac-of__t"><b>Acta de compromiso</b><small>Firmada el ' + K.esc(fechaCorta(e.fe)) + ' con la cuenta ' + K.esc(String(e.i)) + '</small></div>' +
        pastilla(e.e, IDX.abierta) +
        '<button type="button" class="kit-btn kit-btn--plano ac-of__b">Ver</button></section>');
      n.querySelector('.ac-of__b').addEventListener('click', function () { detalle(id, op); });
      hueco.appendChild(n);
    }
    if (IDX) poner(); else { ESPERAN.push(poner); indice(); }
    return hueco;
  }

  function detalle(id, op) {
    op = op || {};
    var app = op.app || '';
    var c = capa('Acta de compromiso', '<p class="ac-cargando">Cargando…</p>', { ancha: true });
    K.pedir('actaCompromiso', { id: id }, { ms: 60000 }).then(function (r) {
      var A = r && r.acta;
      if (!A) { c.cuerpo.innerHTML = '<p>Este contrato no tiene acta de compromiso.</p>'; return; }
      pintar(A);
    })['catch'](function (e) { c.cuerpo.innerHTML = '<p class="ac-nota ac-nota--malo">' + K.esc((e && e.message) || 'No se pudo leer el acta.') + '</p>'; });

    function pintar(A) {
      var puedeVerificar = op.verificar && (A.estado === 'EVIDENCIAS ENTREGADAS' || ((A.estado === 'FIRMADA' || A.estado === 'CON VO. BO.') && !A.abierta));
      c.cuerpo.innerHTML =
        '<div class="ac-cab">' + pastilla(A.estado, A.abierta) + '<span>' + K.esc(A.nombre) + ' · contrato ' + K.esc(A.contrato) + ' · cuenta ' + A.informe + ' de ' + A.total + '</span></div>' +
        '<dl class="ac-datos">' +
        '<div><dt>Firmada</dt><dd>' + K.esc(fechaCorta(A.fechaFirma)) + '</dd></div>' +
        '<div><dt>Vo. Bo.</dt><dd>' + (A.vobo ? K.esc(fechaCorta(A.vobo.fecha)) + ' · ' + K.esc(A.vobo.por) : 'al aprobar la cuenta') + '</dd></div>' +
        '<div><dt>Contrato termina</dt><dd>' + K.esc(A.finContrato) + '</dd></div>' +
        '<div><dt>Evidencias hasta</dt><dd>' + K.esc(A.soportes) + '</dd></div>' +
        (A.entrega ? '<div><dt>Entregó</dt><dd>' + K.esc(fechaCorta(A.entrega.fecha)) + (A.entrega.faltan && A.entrega.faltan.length ? ' · sin evidencia en la obligación ' + A.entrega.faltan.join(', ') : '') + '</dd></div>' : '') +
        (A.verif ? '<div><dt>Verificación</dt><dd>' + K.esc(A.verif.resultado) + ' · ' + K.esc(A.verif.por) + ' · ' + K.esc(fechaCorta(A.verif.fecha)) + (A.verif.nota ? '<br>' + K.esc(A.verif.nota) : '') + '</dd></div>' : '') +
        '</dl>' +
        '<h3 class="ac-sub">Lo programado y sus evidencias</h3>' +
        (A.programadas.length ? '<ol class="ac-ev">' + A.programadas.map(function (p) {
          var l = A.evid[p.n] || [];
          return '<li><div class="ac-ev__h"><b>Obligación ' + p.n + '</b>' + (l.length ? '<span class="ac-pas ac-pas--ok">' + l.length + ' archivo' + (l.length === 1 ? '' : 's') + '</span>' : '<span class="ac-pas ac-pas--aviso">Sin evidencia</span>') + '</div>' +
            '<p class="ac-ev__t">' + K.esc(p.t) + '</p><ul class="ac-ev__l">' + l.map(function (f) {
              return '<li><button type="button" class="ac-link" data-ver="' + K.esc(f.id) + '" data-nom="' + K.esc(f.nombre) + '">' + K.icono(/\.pdf$/i.test(f.nombre) ? 'pdf' : 'imagen', 16) + ' ' + K.esc(f.nombre.replace(/^COMPROMISO_OBL\d+_/, '')) + '</button></li>';
            }).join('') + '</ul></li>';
        }).join('') + '</ol>' : '<p class="ac-nota">El contratista reportó todo como ejecutado.</p>') +
        (puedeVerificar ? '<div class="ac-verif"><h3 class="ac-sub">Verificar el compromiso</h3>' +
          '<textarea class="kit-campo ac-nota-v" rows="3" placeholder="Observación (obligatoria si no se cumplió)"></textarea>' +
          '<div class="ac-verif__b"><button type="button" class="kit-btn kit-btn--plano ac-v-no">' + K.icono('cerrar', 18) + ' No cumplida</button>' +
          '<button type="button" class="kit-btn kit-btn--marca ac-v-si">' + K.icono('check', 18) + ' Cumplida</button></div></div>' : '');
      if (A.pdf) {
        var bv = K.nodo('<button type="button" class="kit-btn kit-btn--plano ac-verpdf">' + K.icono('pdf', 18) + ' Ver el acta en PDF</button>');
        bv.addEventListener('click', function () { ver(app, id, '', 'Acta de compromiso'); });
        c.cuerpo.insertBefore(bv, c.cuerpo.children[1]);
      }
      c.cuerpo.querySelectorAll('[data-ver]').forEach(function (b) { b.addEventListener('click', function () { ver(app, id, b.getAttribute('data-ver'), b.getAttribute('data-nom')); }); });
      if (puedeVerificar) {
        var enviar = function (res) {
          if (K.ocupado) return;
          var nota = c.cuerpo.querySelector('.ac-nota-v').value.trim();
          if (res === 'NO CUMPLIDA' && nota.length < 10) { K.aviso('Escribe qué no se cumplió.', 'aviso', 5000); return; }
          K.ocupado = true;
          c.cuerpo.querySelectorAll('.ac-verif button').forEach(function (b) { b.disabled = true; });
          K.pedir('compromisoVerificar', { fila: op.verificar.fila, id: op.verificar.id || id, informe: op.verificar.informe, resultado: res, nota: nota }, { ms: 60000 })
            .then(function (r) {
              K.ocupado = false; pintar(r.acta);
              if (IDX && IDX.actas[norm(id)]) IDX.actas[norm(id)].e = r.acta.estado;
              K.aviso('Compromiso ' + r.acta.estado.toLowerCase() + '.', 'ok', 4000);
            })['catch'](function (e) { K.ocupado = false; c.cuerpo.querySelectorAll('.ac-verif button').forEach(function (b) { b.disabled = false; }); K.aviso((e && e.message) || 'No se pudo guardar.', 'malo', 8000); });
        };
        c.cuerpo.querySelector('.ac-v-si').addEventListener('click', function () { enviar('CUMPLIDA'); });
        c.cuerpo.querySelector('.ac-v-no').addEventListener('click', function () { enviar('NO CUMPLIDA'); });
      }
    }
  }

  /* ══════════════ ADMIN · listado y Excel ══════════════ */
  var COLS = [
    { titulo: 'Contratista', campo: 'nombre' }, { titulo: 'Documento', campo: 'documento' }, { titulo: 'ID contrato', campo: 'id' },
    { titulo: 'Contrato', campo: 'contrato' }, { titulo: 'Secretaría', campo: 'secretaria' }, { titulo: 'Supervisor(a)', campo: 'supervisor' },
    { titulo: 'Cuenta', campo: function (f) { return f.informe + ' de ' + f.total; } }, { titulo: 'Tipo', campo: 'tipo' },
    { titulo: 'Firmada', campo: 'fechaFirma' }, { titulo: 'Fin del periodo', campo: 'finPeriodo' }, { titulo: 'Fin del contrato', campo: 'finContrato' },
    { titulo: 'Estado', campo: 'estado' }, { titulo: 'Vo. Bo.', campo: 'vobo' }, { titulo: 'Vo. Bo. por', campo: 'voboPor' },
    { titulo: 'Actividades programadas', campo: 'programadas' }, { titulo: 'Con evidencia', campo: 'conEvidencia' }, { titulo: 'Archivos', campo: 'archivos' },
    { titulo: 'Entregó', campo: 'entrega' }, { titulo: 'Verificación', campo: 'verificacion' }, { titulo: 'Verificó', campo: 'verificoPor' },
    { titulo: 'Fecha verificación', campo: 'fechaVerif' }, { titulo: 'Observación', campo: 'notaVerif' }, { titulo: 'Código', campo: 'codigo' },
    { titulo: 'PDF', campo: 'pdf' }, { titulo: 'Lo programado', campo: 'actividades' }
  ];
  function listado() {
    var c = capa('Actas de compromiso', '<p class="ac-cargando">Cargando…</p>', { ancha: true,
      pie: '<button type="button" class="kit-btn kit-btn--plano ac-cerrar">Cerrar</button><button type="button" class="kit-btn kit-btn--marca ac-excel" disabled>' + K.icono('descargar', 18) + ' Descargar Excel</button>' });
    c.pie.querySelector('.ac-cerrar').addEventListener('click', function () { c.cerrar(); });
    var L = [];
    K.pedir('actasCompromisoLista', {}, { ms: 60000 }).then(function (r) {
      L = r.lista || [];
      var cuenta = {}; L.forEach(function (x) { var k = x.estado.replace(/ · .*/, ''); cuenta[k] = (cuenta[k] || 0) + 1; });
      c.cuerpo.innerHTML =
        '<p class="ac-lead"><b>' + L.length + '</b> acta' + (L.length === 1 ? '' : 's') + ' firmada' + (L.length === 1 ? '' : 's') + '. Evidencias hasta el ' + K.esc(r.soportes) + '.' + (r.cola ? ' ' + r.cola + ' PDF en cola.' : '') + '</p>' +
        '<div class="ac-cuentas">' + Object.keys(cuenta).map(function (k) { return pastilla(k) + ' <b>' + cuenta[k] + '</b>'; }).join(' ') + '</div>' +
        (L.length ? '<div class="ac-tabla"><table><thead><tr><th>Contratista</th><th>Cuenta</th><th>Firmada</th><th>Estado</th><th>Evidencias</th><th></th></tr></thead><tbody>' +
          L.map(function (x, i) {
            return '<tr><td><b>' + K.esc(x.nombre) + '</b><small>' + K.esc(x.secretaria) + ' · ' + K.esc(x.supervisor) + '</small></td><td>' + x.informe + ' de ' + x.total + '</td><td>' + K.esc(fechaCorta(x.fechaFirma)) + '</td><td>' + K.esc(x.estado) + '</td><td>' + x.conEvidencia + '/' + x.programadas + '</td>' +
              '<td><button type="button" class="kit-btn kit-btn--plano ac-fila" data-i="' + i + '">Ver</button></td></tr>';
          }).join('') + '</tbody></table></div>' : '<p>Todavía no hay actas firmadas.</p>');
      c.pie.querySelector('.ac-excel').disabled = !L.length;
      c.cuerpo.querySelectorAll('.ac-fila').forEach(function (b) { b.addEventListener('click', function () { detalle(L[+b.getAttribute('data-i')].id, { app: 'ADMIN' }); }); });
    })['catch'](function (e) { c.cuerpo.innerHTML = '<p class="ac-nota ac-nota--malo">' + K.esc((e && e.message) || 'No se pudo leer el listado.') + '</p>'; });
    c.pie.querySelector('.ac-excel').addEventListener('click', function () {
      if (!L.length || !K.piezas.exportar) return;
      K.piezas.exportar.aExcel('Actas de compromiso ' + new Date().toISOString().slice(0, 10), COLS, L);
    });
  }

  K.piezas.compromiso = {
    firmar: firmar, programadas: programadas, revisarTiempos: revisarTiempos, listaPasado: listaPasado, tarjetaMia: tarjetaMia, cumplir: cumplir,
    tarjeta: tarjeta, detalle: detalle, indice: indice, listado: listado, ver: ver,
    _olvidar: function () { IDX = null; IDX_P = null; }
  };
  K.cuando && K.cuando('kit:sesion', function (d) { if (!d || !d.entro) { IDX = null; IDX_P = null; } });
}());
