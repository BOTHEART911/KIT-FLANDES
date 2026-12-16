/* ============================================================
   KIT-FLANDES · PIEZA · MODO NAVIDAD
   Pareja: kit/navidad.css

   Cuándo sale
     Cada año, solo, entre 'desde' y 'hasta' (día/mes) de la llave pública
     NAVIDAD de CONFIG ({"activa":true,"desde":"01/12","hasta":"06/01"}),
     que ADMIN cambia en Configuración › Temporada. Sin ella todavía (primera
     apertura sin red): 01/12 a 06/01. activa:false lo apaga para todos.
     La persona lo puede apagar en su teléfono desde el menú del perfil;
     vale para las 7 apps de ese teléfono y solo por esta temporada: el
     1 de diciembre siguiente vuelve a salir.

   Cuánto cuesta
     Cero viajes: la config ya viaja en el arranque de cada app y aquí se
     recuerda en el teléfono para pintar desde el primer instante.
     Cero trabajo por cuadro en JS: la nieve, el trineo y las luces son
     animaciones CSS de transform y opacity (compositor). El JS solo
     programa cada cuánto cruza el trineo.

   Uso
     Se enciende solo al cargar el kit (K.listo). Las apps no llaman nada.
     K.piezas.navidad.configurar(config)   // la llama creditos.configurar
     K.piezas.navidad.alternar()           // menú del perfil
     K.piezas.navidad.enMarco(marco, o)    // solo para maquetas
   ============================================================ */
(function () {
  'use strict';
  var raiz = typeof window !== 'undefined' ? window : this;
  var K = raiz.KIT;
  if (!K) { try { console.warn('[kit/navidad] falta kit.js'); } catch (e) {} return; }
  K.piezas = K.piezas || {};

  /* sin espacio de nombres a propósito: la preferencia y la config son de
     la persona en ese teléfono, iguales en las 7 apps del mismo origen */
  var CFG_K = 'flandes.navidad.cfg';
  var OFF_K = 'flandes.navidad.apagado';
  var DEF = { activa: true, desde: [1, 12], hasta: [6, 1] };

  var SVG_COPO = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
    '<path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10"/><path d="M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5M3 10.2l3.4.8-1 3.4M21 13.8l-3.4-.8 1-3.4M3 13.8l3.4-.8-1-3.4M21 10.2l-3.4.8 1 3.4"/></g></svg>';

  /* Santa con su trineo y dos renos. Figura propia, mira a la izquierda. */
  var SVG_TRINEO =
    '<svg viewBox="0 0 196 72" aria-hidden="true">' +
    '<g class="kn-estela" fill="#fcd34d"><circle cx="190" cy="58" r="1.6"/><circle cx="182" cy="62" r="1.2"/><circle cx="174" cy="59" r="1"/></g>' +
    /* riendas */
    '<path d="M128 40 Q96 38 66 30 M66 30 Q44 27 22 29" fill="none" stroke="#f2b705" stroke-width="1.2"/>' +
    /* renos */
    reno('kn-reno kn-reno--1', 6, 20) + reno('kn-reno kn-reno--2', 52, 20) +
    /* trineo */
    '<g transform="translate(108 14)">' +
    '  <ellipse cx="68" cy="18" rx="11" ry="11" fill="#2e7d4f"/><path d="M64 8 L68 4 L72 8" fill="none" stroke="#f2b705" stroke-width="1.6"/>' +
    '  <path d="M31 30 Q31 12 44 11 Q57 12 57 30 Z" fill="#d32f2f"/>' +
    '  <rect x="31" y="24" width="26" height="3.4" fill="#1f2937"/><rect x="42" y="23.6" width="4.4" height="4.2" fill="#f2b705"/>' +
    '  <path d="M35 18 Q26 20 21 25" fill="none" stroke="#d32f2f" stroke-width="5" stroke-linecap="round"/>' +
    '  <circle cx="20.5" cy="25.5" r="2.8" fill="#06402B"/>' +
    '  <circle cx="44" cy="5.5" r="5.6" fill="#f2c29b"/>' +
    '  <path d="M38 5.5 Q38 16 44 17 Q50 16 50 5.5 Q47 9.5 44 9.5 Q41 9.5 38 5.5 Z" fill="#fff"/>' +
    '  <path d="M38 1.5 Q42 -7 50 -6 Q57 -5 59 3" fill="#d32f2f"/><circle cx="59.4" cy="3.6" r="2.6" fill="#fff"/>' +
    '  <path d="M37.5 1.8 Q44 -0.6 50.5 1.8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>' +
    '  <path d="M4 28 Q2 42 16 44 L66 44 Q79 44 81 32 L81 22 L61 28 Z" fill="#c62828"/>' +
    '  <path d="M4 28 L61 28 L81 22" fill="none" stroke="#f2b705" stroke-width="2"/>' +
    '  <path d="M14 44 L12 52 M58 44 L60 52" stroke="#f2b705" stroke-width="2"/>' +
    '  <path d="M-2 52 L72 52 Q82 52 84 45" fill="none" stroke="#f2b705" stroke-width="2.6" stroke-linecap="round"/>' +
    '</g></svg>';

  function reno(cls, x, y) {
    /* el trote va en un <g> de adentro: un transform de CSS pisa el atributo transform del SVG */
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + cls + '">' +
      '<path d="M6 3 L8 -5 M7.6 -1.5 L11 -3.5 M3 3 L1.5 -5 M2 -1.5 L-1.4 -3.6" stroke="#6b4423" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
      '<path d="M8 17 L3.5 8 L10 6 L15 15 Z" fill="#8a5a33"/>' +
      '<ellipse cx="4.2" cy="7.2" rx="6" ry="4" fill="#8a5a33"/><circle cx="-1.2" cy="8" r="1.6" fill="#3b2414"/><circle cx="3.6" cy="5.6" r=".9" fill="#1f2937"/>' +
      '<ellipse cx="23" cy="20" rx="16" ry="7.6" fill="#8a5a33"/><path d="M38 17 l4 -3" stroke="#8a5a33" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M13 25 L10 36 M17 26 L19 36 M30 26 L27 36 M34 25 L38 34" stroke="#6b4423" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M12 14 Q20 18 30 14" fill="none" stroke="#f2b705" stroke-width="1.6"/>' +
      '</g></g>';
  }

  var SVG_GORRO =
    '<svg viewBox="0 0 40 40" aria-hidden="true">' +
    '<path d="M6 30 Q9 9 25 6 Q36 5 36 19" fill="#d32f2f"/><path d="M14 13 Q22 8 30 8" fill="none" stroke="#b71c1c" stroke-width="1.2" opacity=".6"/>' +
    '<circle cx="36" cy="21" r="4.2" fill="#fff" stroke="#e2e8f0" stroke-width=".8"/>' +
    '<rect x="2.5" y="26.5" width="30" height="8.5" rx="4.25" fill="#fff" stroke="#e2e8f0" stroke-width=".8"/></svg>';

  /* la guirnalda es un azulejo de 108 px que se repite: ningún cálculo por ancho */
  function azulejo(cuales) {
    var col = ['#ef4444', '#fbbf24', '#f8fafc', '#fbbf24', '#ef4444', '#86efac'];
    var s = '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="16" viewBox="0 0 108 16">';
    if (cuales === 'cable') s += '<path d="M0 2 Q9 9 18 2 T36 2 T54 2 T72 2 T90 2 T108 2" fill="none" stroke="#0b3a26" stroke-width="1.2"/>';
    else for (var i = 0; i < 6; i++) {
      if ((i % 2 === 0) !== (cuales === 'a')) continue;
      var x = 9 + i * 18;
      s += '<rect x="' + (x - 1.6) + '" y="4.6" width="3.2" height="2.6" rx=".6" fill="#14532d"/>' +
           '<ellipse cx="' + x + '" cy="10.4" rx="2.9" ry="4.1" fill="' + col[i] + '"/>' +
           '<ellipse cx="' + (x - 1) + '" cy="9" rx=".8" ry="1.3" fill="#fff" opacity=".55"/>';
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent(s + '</svg>') + '")';
  }

  /* ── fechas ── */
  function leerCfg() { try { return JSON.parse(localStorage.getItem(CFG_K) || 'null') || {}; } catch (e) { return {}; } }
  function dm(t, def) {
    var m = /^\s*(\d{1,2})\s*[\/\-]\s*(\d{1,2})/.exec(String(t || ''));
    return m ? [Number(m[1]), Number(m[2])] : def;
  }
  function regla(n) {
    n = (n && typeof n === 'object') ? n : {};
    var act = String(n.activa == null ? 'SI' : n.activa).trim().toUpperCase();
    return { activa: !/^(NO|FALSE|0|APAGADO)$/.test(act), desde: dm(n.desde, DEF.desde), hasta: dm(n.hasta, DEF.hasta) };
  }
  function enTemporada(r, hoy) {
    hoy = hoy || new Date();
    var n = (hoy.getMonth() + 1) * 100 + hoy.getDate();
    var a = r.desde[1] * 100 + r.desde[0], b = r.hasta[1] * 100 + r.hasta[0];
    return a <= b ? (n >= a && n <= b) : (n >= a || n <= b);
  }
  /* la temporada se nombra por el año en que empezó: apagarla en enero
     apaga la de diciembre anterior, no la siguiente */
  function temporada(r, hoy) {
    hoy = hoy || new Date();
    var n = (hoy.getMonth() + 1) * 100 + hoy.getDate();
    var a = r.desde[1] * 100 + r.desde[0];
    return String(n >= a ? hoy.getFullYear() : hoy.getFullYear() - 1);
  }
  function apagadoPorMi(r) { try { return localStorage.getItem(OFF_K) === temporada(r); } catch (e) { return false; } }

  /* ── estado ── */
  var R = regla(leerCfg());
  /* la música: solo una dirección https al MP3, y su crédito si la licencia lo pide */
  function musicaUrl(c) {
    var u = String((c && c.musica) || '').trim();
    var cambia = /^https:\/\//.test(u) ? u : '';
    if (mus.audio && cambia !== mus.url) { mus.audio.pause(); mus.audio = null; }
    mus.url = cambia;
    mus.credito = String((c && c.credito) || '').trim().slice(0, 140);
    if (puesto) musicaPintar();
  }
  var capa = null, trineo = null, reloj = 0, marco = null, puesto = false, obs = null;

  function toca() { return R.activa && enTemporada(R) && !apagadoPorMi(R); }
  function quieto() { return raiz.matchMedia && raiz.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function aleatorio(a, b) { return a + Math.random() * (b - a); }

  function hacerCapa(dentro) {
    var c = document.createElement('div');
    c.className = 'kit-navidad-capa' + (dentro ? ' kit-navidad-capa--en' : '');
    c.setAttribute('aria-hidden', 'true');
    var ancho = dentro ? dentro.clientWidth : raiz.innerWidth;
    var alto = dentro ? dentro.clientHeight : raiz.innerHeight;
    var cuantos = ancho < 600 ? 18 : 30;
    var html = '';
    for (var i = 0; i < cuantos; i++) {
      var cristal = i % 5 === 0;
      var t = cristal ? aleatorio(10, 14) : aleatorio(4, 7.5);
      var x = Math.round(aleatorio(0, ancho));
      html += '<span class="kit-navidad-copo' + (cristal ? ' kit-navidad-copo--cristal' : '') + '" style="' +
        '--t:' + t.toFixed(1) + 'px;--x:' + x + 'px;--v:' + Math.round(aleatorio(-28, 28)) + 'px;' +
        '--d:' + aleatorio(11, 20).toFixed(1) + 's;--r:-' + aleatorio(0, 20).toFixed(1) + 's;--o:' + aleatorio(.55, .9).toFixed(2) +
        (dentro ? ';--alto:' + (alto + 12) + 'px;--mitad:' + Math.round(alto / 2) + 'px' : '') + '">' +
        (cristal ? SVG_COPO : '') + '</span>';
    }
    html += '<div class="kit-navidad-trineo">' + SVG_TRINEO + '</div>';
    c.innerHTML = html;
    trineo = c.querySelector('.kit-navidad-trineo');
    trineo.style.setProperty('--desde', (ancho + 20) + 'px');
    trineo.style.setProperty('--d', (ancho < 600 ? 9 : 13) + 's');
    trineo.addEventListener('animationend', function (e) {
      if (e.target === trineo) trineo.classList.remove('kit-navidad-trineo--vuela');
    });
    return c;
  }

  function programar(ms) {
    clearTimeout(reloj);
    if (!capa || document.hidden || quieto()) return;
    reloj = setTimeout(function () { pasar(); programar(aleatorio(80000, 140000)); }, ms);
  }
  function pasar() {
    if (!trineo || document.hidden || quieto()) return;
    trineo.classList.remove('kit-navidad-trineo--vuela');
    void trineo.offsetWidth;   /* reinicia la animación: un solo cálculo, cada minuto y medio */
    trineo.classList.add('kit-navidad-trineo--vuela');
  }

  function guirnaldaEn(barra) {
    if (!barra || barra.querySelector(':scope > .kit-navidad-guirnalda')) return;
    var g = document.createElement('div');
    g.className = 'kit-navidad-guirnalda';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = '<div class="kn-cable"></div><div class="kn-luces kn-luces--a"></div><div class="kn-luces kn-luces--b"></div>';
    var capas = g.children;
    var fondos = [azulejo('cable'), azulejo('a'), azulejo('b')];
    for (var i = 0; i < 3; i++) {
      capas[i].style.cssText = 'position:absolute;inset:0;background:' + fondos[i] + ' repeat-x 0 0/108px 16px';
    }
    barra.appendChild(g);
  }
  function gorroEnLogo(img) {
    if (!img || (img.parentNode && img.parentNode.classList && img.parentNode.classList.contains('kit-navidad-gorro-caja'))) return;
    var caja = document.createElement('span');
    caja.className = 'kit-navidad-gorro-caja';
    img.parentNode.insertBefore(caja, img);
    caja.appendChild(img);
    var g = document.createElement('span');
    g.className = 'kit-navidad-gorro'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = SVG_GORRO;
    caja.appendChild(g);
  }
  function gorroEnPerfil(dcha) {
    if (!dcha || dcha.querySelector(':scope > .kit-navidad-gorro--perfil')) return;
    var g = document.createElement('span');
    g.className = 'kit-navidad-gorro kit-navidad-gorro--perfil'; g.setAttribute('aria-hidden', 'true'); g.innerHTML = SVG_GORRO;
    dcha.appendChild(g);
  }
  function adornar(base) {
    base = base || document;
    guirnaldaEn(base.querySelector('.kit-banner'));
    gorroEnPerfil(base.querySelector('.kit-banner__dcha'));
    var logos = base.querySelectorAll('.kit-sesion__logo, .kit-bien__escudo img');
    for (var i = 0; i < logos.length; i++) gorroEnLogo(logos[i]);
  }
  function desadornar() {
    var n = document.querySelectorAll('.kit-navidad-guirnalda, .kit-navidad-gorro');
    for (var i = 0; i < n.length; i++) n[i].parentNode.removeChild(n[i]);
    var c = document.querySelectorAll('.kit-navidad-gorro-caja');
    for (var j = 0; j < c.length; j++) { var p = c[j].parentNode; while (c[j].firstChild) p.insertBefore(c[j].firstChild, c[j]); p.removeChild(c[j]); }
  }

  /* ══════════════ MÚSICA DE LA TEMPORADA (15/12) ══════════════
     Solo sonido: un <audio> con el MP3 que ADMIN pone en NAVIDAD.musica
     (licencia verificada). Nada se descarga hasta que la persona toca play
     (preload none). Recuerda por dónde iba en el teléfono, sigue sonando al
     cambiar de vista y, en el celular, con la pantalla bloqueada (Media
     Session). Una pastilla en la esquina izquierda: no tapa al asistente. */
  var MUS_K = 'flandes.navidad.musica.t';
  var mus = { url: '', credito: '', audio: null, caja: null, abierta: false, reloj: 0 };
  var SVG_NOTA = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="16" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  function ico(n, t) { return K.icono ? K.icono(n, t || 18) : ''; }
  function hms(x) { x = Math.max(0, Math.floor(x || 0)); var h = Math.floor(x / 3600), m = Math.floor(x % 3600 / 60), sg = x % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + sg).slice(-2); }

  function musicaPintar() {
    var quiere = puesto && !!mus.url;
    if (!quiere) {
      if (mus.audio) mus.audio.pause();
      if (mus.caja && mus.caja.parentNode) mus.caja.parentNode.removeChild(mus.caja);
      document.documentElement.classList.remove('kit-musica-on');
      return;
    }
    if (!mus.caja) {
      mus.caja = document.createElement('div');
      mus.caja.className = 'kit-musica';
      mus.caja.innerHTML =
        '<button type="button" class="kit-musica__abrir" aria-label="Música de diciembre">' + SVG_NOTA + '</button>' +
        '<div class="kit-musica__panel" role="group" aria-label="Música de diciembre" hidden>' +
        '  <button type="button" class="kit-musica__b kit-musica__play" aria-label="Pausar"></button>' +
        '  <button type="button" class="kit-musica__b kit-musica__atras" aria-label="Atrasar 30 segundos">' + ico('atras', 16) + '<small>30</small></button>' +
        '  <button type="button" class="kit-musica__b kit-musica__adelante" aria-label="Adelantar 30 segundos"><small>30</small>' + ico('adelante', 16) + '</button>' +
        '  <span class="kit-musica__t" aria-live="off">0:00</span>' +
        '  <button type="button" class="kit-musica__b kit-musica__repetir" aria-label="Volver a empezar">' + ico('girar', 16) + '</button>' +
        '  <button type="button" class="kit-musica__b kit-musica__cerrar" aria-label="Detener y cerrar">' + ico('cerrar', 16) + '</button>' +
        '  <input type="range" class="kit-musica__barra" min="0" max="1000" value="0" aria-label="Avance de la música">' +
        '  <span class="kit-musica__cred"></span>' +
        '</div>';
      var q = function (c) { return mus.caja.querySelector(c); };
      q('.kit-musica__abrir').addEventListener('click', function () { musicaAbrir(true); });
      q('.kit-musica__play').addEventListener('click', function () { var a = musicaAudio(); if (a.paused) a.play()['catch'](function () {}); else a.pause(); });
      q('.kit-musica__atras').addEventListener('click', function () { var a = musicaAudio(); a.currentTime = Math.max(0, a.currentTime - 30); });
      q('.kit-musica__adelante').addEventListener('click', function () { var a = musicaAudio(); a.currentTime = Math.min((a.duration || 1e9) - 1, a.currentTime + 30); });
      q('.kit-musica__repetir').addEventListener('click', function () { var a = musicaAudio(); a.currentTime = 0; a.play()['catch'](function () {}); });
      q('.kit-musica__cerrar').addEventListener('click', function () { if (mus.audio) mus.audio.pause(); musicaAbrir(false); });
      q('.kit-musica__barra').addEventListener('input', function (e) { var a = musicaAudio(); if (a.duration) a.currentTime = a.duration * e.target.value / 1000; });
    }
    mus.caja.querySelector('.kit-musica__cred').textContent = mus.credito || '';
    if (!mus.caja.parentNode && document.body) document.body.appendChild(mus.caja);
    document.documentElement.classList.add('kit-musica-on');
  }
  function musicaAudio() {
    if (mus.audio) return mus.audio;
    var a = mus.audio = new Audio();
    a.preload = 'none'; a.loop = true; a.src = mus.url;
    var t0 = 0; try { t0 = Number(localStorage.getItem(MUS_K)) || 0; } catch (e) {}
    a.addEventListener('loadedmetadata', function () { if (t0 && t0 < a.duration - 5) a.currentTime = t0; });
    a.addEventListener('play', musicaEstado); a.addEventListener('pause', musicaEstado);
    a.addEventListener('timeupdate', function () {
      if (!mus.caja) return;
      var ahora = Date.now();
      if (ahora - mus.reloj < 900) return;   /* la barra y el reloj, una vez por segundo */
      mus.reloj = ahora;
      mus.caja.querySelector('.kit-musica__t').textContent = hms(a.currentTime) + (a.duration ? ' / ' + hms(a.duration) : '');
      if (a.duration) mus.caja.querySelector('.kit-musica__barra').value = Math.round(a.currentTime / a.duration * 1000);
      try { localStorage.setItem(MUS_K, String(Math.floor(a.currentTime))); } catch (e) {}
    });
    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: 'Música de diciembre', artist: mus.credito || 'Alcaldía de Flandes' });
        navigator.mediaSession.setActionHandler('play', function () { a.play(); });
        navigator.mediaSession.setActionHandler('pause', function () { a.pause(); });
        navigator.mediaSession.setActionHandler('seekbackward', function () { a.currentTime = Math.max(0, a.currentTime - 30); });
        navigator.mediaSession.setActionHandler('seekforward', function () { a.currentTime = a.currentTime + 30; });
      } catch (e) {}
    }
    return a;
  }
  function musicaEstado() {
    if (!mus.caja || !mus.audio) return;
    var p = mus.caja.querySelector('.kit-musica__play'), on = !mus.audio.paused;
    p.innerHTML = ico(on ? 'pausa' : 'play', 18);
    p.setAttribute('aria-label', on ? 'Pausar' : 'Seguir sonando');
    mus.caja.classList.toggle('kit-musica--suena', on);
  }
  function musicaAbrir(si) {
    if (!mus.caja) return;
    mus.abierta = si;
    mus.caja.querySelector('.kit-musica__panel').hidden = !si;
    mus.caja.querySelector('.kit-musica__abrir').hidden = si;
    mus.caja.classList.toggle('kit-musica--abierta', si);
    if (si) { var a = musicaAudio(); a.play()['catch'](function () {}); musicaEstado(); }
  }

  function poner() {
    if (puesto || !document.body) return;
    puesto = true;
    document.documentElement.classList.add('kit-navidad');
    if (!quieto()) { capa = hacerCapa(null); document.body.appendChild(capa); }
    adornar();
    /* la barra y la entrada aparecen después: se mira SOLO lo que cuelga del
       body (sin subtree), que es donde las monta el kit */
    var pend = 0;
    obs = new MutationObserver(function () {
      if (pend) return;
      pend = raiz.requestAnimationFrame(function () { pend = 0; adornar(); });
    });
    obs.observe(document.body, { childList: true });
    programar(8000);
    musicaPintar();
  }
  function quitar() {
    if (!puesto) return;
    puesto = false;
    clearTimeout(reloj);
    if (obs) { obs.disconnect(); obs = null; }
    if (capa && capa.parentNode) capa.parentNode.removeChild(capa);
    capa = trineo = null;
    desadornar();
    document.documentElement.classList.remove('kit-navidad', 'kit-navidad--pausa');
    musicaPintar();
  }
  function revisar() { if (toca()) poner(); else quitar(); }

  document.addEventListener('visibilitychange', function () {
    document.documentElement.classList.toggle('kit-navidad--pausa', document.hidden);
    if (document.hidden) clearTimeout(reloj); else programar(aleatorio(15000, 40000));
  });

  function configurar(config) {
    if (!config || !config.NAVIDAD) return;   /* CORE sin la llave: se queda lo recordado o el 01/12-06/01 */
    var c = config.NAVIDAD;
    if (typeof c === 'string') { try { c = JSON.parse(c); } catch (e) { return; } }
    try { localStorage.setItem(CFG_K, JSON.stringify(c)); } catch (e) {}
    R = regla(c);
    musicaUrl(c);
    revisar();
    K.disparar && K.disparar('kit:navidad', { temporada: enTemporada(R) && R.activa, encendido: puesto });
  }
  function alternar() {
    try {
      if (apagadoPorMi(R)) localStorage.removeItem(OFF_K); else localStorage.setItem(OFF_K, temporada(R));
    } catch (e) {}
    revisar();
    K.disparar && K.disparar('kit:navidad', { temporada: enTemporada(R) && R.activa, encendido: puesto });
    return puesto;
  }

  /* solo para la maqueta: todo dentro de un marco, sin tocar la página */
  function enMarco(m, o) {
    o = o || {};
    marco = m;
    var c = hacerCapa(m); m.appendChild(c);
    if (o.barra) guirnaldaEn(o.barra);
    if (o.perfil) gorroEnPerfil(o.perfil);
    if (o.logo) { var g = document.createElement('span'); g.className = 'kit-navidad-gorro'; g.innerHTML = SVG_GORRO; o.logo.appendChild(g); }
    var tr = trineo;
    return {
      pasar: function () { tr.classList.remove('kit-navidad-trineo--vuela'); void tr.offsetWidth; tr.classList.add('kit-navidad-trineo--vuela'); },
      capa: c
    };
  }

  K.piezas.navidad = {
    configurar: configurar, alternar: alternar, enMarco: enMarco,
    temporada: function () { return R.activa && enTemporada(R); },
    encendido: function () { return puesto; },
    regla: function () { return { activa: R.activa, desde: R.desde.slice(), hasta: R.hasta.slice() }; },
    _enTemporada: enTemporada, _regla: regla
  };

  musicaUrl(leerCfg());   /* lo recordado: la pastilla sale desde el primer instante */
  if (typeof document !== 'undefined' && !raiz.__NAVIDAD_MAQUETA) {
    if (K.listo) K.listo(revisar); else document.addEventListener('DOMContentLoaded', revisar);
  }
}());
