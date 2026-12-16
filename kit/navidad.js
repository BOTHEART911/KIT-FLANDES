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
     Cero trabajo por cuadro en JS: la nieve y las luces son animaciones
     CSS, y cada vuelo de Santa es una animación de Web Animations con sus
     cuadros ya calculados (transform, compositor). El JS solo programa cada
     cuánto cruza (6 s al abrir y luego cada 45-75 s) y atiende el dedo.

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
    trineo.addEventListener('pointerdown', agarrar);
    return c;
  }

  /* ══════════════ EL VUELO DE SANTA (15/12, segunda versión) ══════════════
     Cruza TODA la pantalla en una curva distinta cada vez, por cualquier
     lado y a cualquier altura. Cada vuelo es una animación de Web Animations
     con sus cuadros ya calculados (corre en el compositor: cero trabajo por
     cuadro en JS). Con el dedo: un toque = voltereta, estrellas y sale hacia
     el otro lado; arrastrar = te sigue, y al soltar sale disparado hacia
     donde lo lanzaron. */
  var SW = 196, SH = 72, vuelo = null, agarre = null;
  function lienzo() { return { w: (capa && capa.clientWidth) || raiz.innerWidth, h: (capa && capa.clientHeight) || raiz.innerHeight }; }
  function dondeEsta() {
    try { var m = new DOMMatrixReadOnly(getComputedStyle(trineo).transform); return { x: m.m41, y: m.m42 }; }
    catch (e) { return { x: -SW * 2, y: 0 }; }
  }
  function cuadro(x, y, ang, izq) {
    return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + ang.toFixed(1) + 'deg) scaleX(' + (izq ? 1 : -1) + ')';
  }
  /* puntos: [{x,y}] ya calculados; la figura mira hacia donde va */
  /* mira hacia un solo lado en todo el vuelo: voltear a la mitad lo aplastaría */
  function recorrer(puntos, dur, alFinal) {
    if (vuelo) { vuelo.onfinish = null; vuelo.cancel(); }
    var kf = [], n = puntos.length, izq = puntos[n - 1].x < puntos[0].x;
    for (var i = 0; i < n; i++) {
      var a = puntos[Math.max(0, i - 1)], b = puntos[Math.min(n - 1, i + 1)];
      var dx = b.x - a.x, dy = b.y - a.y;
      var ang = Math.max(-18, Math.min(18, Math.atan2(dy, Math.abs(dx) || 1) * 57.3));
      kf.push({ transform: cuadro(puntos[i].x, puntos[i].y, izq ? -ang : ang, izq) });
    }
    trineo.classList.add('kit-navidad-trineo--vuela');
    vuelo = trineo.animate(kf, { duration: dur, easing: 'linear', fill: 'forwards' });
    vuelo.onfinish = function () { vuelo = null; trineo.classList.remove('kit-navidad-trineo--vuela'); if (alFinal) alFinal(); };
  }
  function curva(x0, y0, x1, y1, amp, ondas, fase) {
    var p = [], n = 32;
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      p.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + Math.sin((t * ondas + fase) * Math.PI * 2) * amp * Math.sin(t * Math.PI) });
    }
    return p;
  }
  function velocidad() { return lienzo().w < 600 ? 0.085 : 0.12; }   /* px por ms */
  function pasar() {
    if (!trineo || document.hidden || quieto() || agarre) return;
    var L = lienzo(), deDerecha = Math.random() < 0.5;
    var arriba = 70, abajo = Math.max(arriba + 40, L.h - SH - 90);
    var y0 = aleatorio(arriba, abajo), y1 = aleatorio(arriba, abajo);
    var x0 = deDerecha ? L.w + 30 : -SW - 30, x1 = deDerecha ? -SW - 30 : L.w + 30;
    var dur = Math.abs(x1 - x0) / velocidad();
    recorrer(curva(x0, y0, x1, y1, aleatorio(25, 80), aleatorio(0.8, 2.2), Math.random()), dur);
  }

  function estrellas(x, y) {
    if (!capa) return;
    var f = document.createDocumentFragment();
    for (var i = 0; i < 10; i++) {
      var e = document.createElement('span');
      var a = Math.PI * 2 * i / 10 + Math.random() * 0.5, r = aleatorio(40, 90);
      e.className = 'kit-navidad-chispa';
      e.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--cx:' + Math.round(Math.cos(a) * r) + 'px;--cy:' + Math.round(Math.sin(a) * r) + 'px';
      f.appendChild(e);
    }
    var t = document.createElement('span');
    t.className = 'kit-navidad-saludo';
    t.textContent = '¡Feliz Navidad!';
    var L = lienzo();
    t.style.cssText = 'left:' + Math.max(80, Math.min(L.w - 80, x)) + 'px;top:' + Math.max(70, y - 30) + 'px';
    f.appendChild(t);
    capa.appendChild(f);
    setTimeout(function () {
      var q = capa && capa.querySelectorAll('.kit-navidad-chispa, .kit-navidad-saludo');
      if (q) for (var j = 0; j < q.length; j++) q[j].parentNode.removeChild(q[j]);
    }, 1600);
  }
  /* un toque: voltereta en el sitio y se va hacia el otro lado, subiendo */
  function voltereta(p, haciaIzq) {
    var L = lienzo(), pts = [], R = 46, n = 20, i;
    for (i = 0; i <= n; i++) {
      var a = Math.PI / 2 + (haciaIzq ? 1 : -1) * Math.PI * 2 * i / n;
      pts.push({ x: p.x + Math.cos(a) * R * (haciaIzq ? 1 : -1), y: p.y - R + Math.sin(a) * R });
    }
    var fin = { x: haciaIzq ? -SW - 40 : L.w + 40, y: Math.max(40, p.y - aleatorio(80, 220)) };
    var tramo = curva(p.x, p.y, fin.x, fin.y, 30, 1, 0).slice(1);
    var largo = Math.abs(fin.x - p.x);
    recorrer(pts.concat(tramo), 900 + largo / (velocidad() * 1.6));
  }
  /* soltar tras arrastrar: sale disparado hacia donde lo lanzaron */
  function lanzar(p, vx, vy) {
    var L = lienzo(), v = Math.sqrt(vx * vx + vy * vy);
    if (v < 0.15) { vx = p.x > L.w / 2 ? 1 : -1; vy = -0.25; v = Math.sqrt(vx * vx + vy * vy); }
    var lejos = Math.max(L.w, L.h) + SW * 2;
    var fin = { x: p.x + vx / v * lejos, y: p.y + vy / v * lejos };
    var rapidez = Math.max(velocidad() * 2.5, Math.min(v, 2.2));
    recorrer(curva(p.x, p.y, fin.x, fin.y, 18, 1, 0), lejos / rapidez);
  }
  function agarrar(e) {
    if (!trineo.classList.contains('kit-navidad-trineo--vuela')) return;
    e.preventDefault();
    var p = dondeEsta();
    var izq = true;
    try { izq = new DOMMatrixReadOnly(getComputedStyle(trineo).transform).a > 0; } catch (x) {}
    if (vuelo) { vuelo.onfinish = null; vuelo.cancel(); vuelo = null; }
    trineo.style.transform = cuadro(p.x, p.y, 0, izq);
    agarre = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p: p, izq: izq, movio: false, h: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    try { trineo.setPointerCapture(e.pointerId); } catch (x) {}
    trineo.addEventListener('pointermove', mover);
    trineo.addEventListener('pointerup', soltar);
    trineo.addEventListener('pointercancel', soltar);
  }
  function mover(e) {
    if (!agarre || e.pointerId !== agarre.id) return;
    var dx = e.clientX - agarre.x0, dy = e.clientY - agarre.y0;
    if (Math.abs(dx) + Math.abs(dy) > 8) agarre.movio = true;
    var h = agarre.h; h.push({ x: e.clientX, y: e.clientY, t: e.timeStamp }); if (h.length > 6) h.shift();
    if (h.length > 1) { var dd = h[h.length - 1].x - h[h.length - 2].x; if (Math.abs(dd) > 1) agarre.izq = dd < 0; }
    trineo.style.transform = cuadro(agarre.p.x + dx, agarre.p.y + dy, 0, agarre.izq);
  }
  function soltar(e) {
    if (!agarre || e.pointerId !== agarre.id) return;
    trineo.removeEventListener('pointermove', mover);
    trineo.removeEventListener('pointerup', soltar);
    trineo.removeEventListener('pointercancel', soltar);
    var a = agarre; agarre = null;
    var p = { x: a.p.x + e.clientX - a.x0, y: a.p.y + e.clientY - a.y0 };
    trineo.style.transform = '';
    if (!a.movio) { estrellas(p.x + SW / 2, p.y + SH / 2); voltereta(p, !a.izq); return; }
    var h = a.h, u = h[h.length - 1], o = h[0], dt = Math.max(16, u.t - o.t);
    lanzar(p, (u.x - o.x) / dt, (u.y - o.y) / dt);
    estrellas(p.x + SW / 2, p.y + SH / 2);
  }

  function programar(ms) {
    clearTimeout(reloj);
    if (!capa || document.hidden || quieto()) return;
    reloj = setTimeout(function () { pasar(); programar(aleatorio(45000, 75000)); }, ms);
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
  /* ══════════════ CUENTA REGRESIVA AL AÑO NUEVO (15/12) ══════════════
     En el banner, en el espacio libre entre el título y los botones:
     «2027 en 16 d 02 h 14 m 33 s» con destellos de fuegos artificiales
     detrás. A medianoche pasa a «¡Feliz 2027!» hasta el fin de la
     temporada. Un reloj de 1 s que solo cambia textos y se detiene con la
     pantalla oculta. Si no cabe (título largo en el celular), se esconde. */
  var cta = { caja: null, reloj: 0, ultimo: '' };
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function objetivo() {
    var h = new Date();
    return h.getMonth() === 11 ? new Date(h.getFullYear() + 1, 0, 1) : null;   /* en enero ya llegó */
  }
  function anioNuevoEn(barra) {
    if (!barra || barra.querySelector(':scope > .kit-navidad-cuenta')) return;
    var c = document.createElement('div');
    c.className = 'kit-navidad-cuenta';
    c.setAttribute('role', 'timer');
    c.innerHTML =
      '<span class="kn-fuego kn-fuego--1" aria-hidden="true"></span><span class="kn-fuego kn-fuego--2" aria-hidden="true"></span><span class="kn-fuego kn-fuego--3" aria-hidden="true"></span>' +
      '<span class="kn-cta__txt"></span>';
    barra.appendChild(c);
    cta.caja = c;
    cuentaTic(true);
    clearInterval(cta.reloj);
    cta.reloj = setInterval(function () { if (!document.hidden) cuentaTic(false); }, 1000);
    if (raiz.ResizeObserver) { try { new ResizeObserver(function () { cuentaLugar(); }).observe(barra); } catch (e) {} }
    var t = barra.querySelector('.kit-banner__titulo');
    if (t && raiz.MutationObserver) new MutationObserver(function () { cuentaLugar(); }).observe(t, { childList: true, characterData: true, subtree: true });
  }
  function cuentaTic(forzar) {
    var c = cta.caja; if (!c || !c.isConnected) return;
    var meta = objetivo(), compacto = (raiz.innerWidth || 1000) < 700, html, txt;
    if (!meta) {
      var anio = new Date().getFullYear();
      html = '<b class="kn-cta__feliz">¡Feliz ' + anio + '!</b>';
      txt = '¡Feliz ' + anio + '!';
      c.classList.add('kit-navidad-cuenta--feliz');
    } else {
      var r = Math.max(0, Math.floor((meta - new Date()) / 1000));
      var d = Math.floor(r / 86400), h = Math.floor(r % 86400 / 3600), m = Math.floor(r % 3600 / 60), sg = r % 60;
      var ultimos = r <= 10;
      c.classList.toggle('kit-navidad-cuenta--final', ultimos);
      if (compacto) {
        html = '<span class="kn-cta__et">' + meta.getFullYear() + '</span> <b>' + (d ? d + 'd ' : '') + dos(h) + ':' + dos(m) + ':<i>' + dos(sg) + '</i></b>';
      } else {
        html = '<span class="kn-cta__et">' + meta.getFullYear() + ' en</span> ' +
          (d ? '<b>' + d + '</b><small>d</small> ' : '') + '<b>' + dos(h) + '</b><small>h</small> <b>' + dos(m) + '</b><small>m</small> <b><i>' + dos(sg) + '</i></b><small>s</small>';
      }
      var pl = function (n, a, b) { return n + ' ' + (n === 1 ? a : b); };
      txt = 'Faltan ' + pl(d, 'día', 'días') + ', ' + pl(h, 'hora', 'horas') + ' y ' + pl(m, 'minuto', 'minutos') + ' para el ' + meta.getFullYear();
    }
    var cuerpo = c.querySelector('.kn-cta__txt');
    if (cuerpo.innerHTML !== html) cuerpo.innerHTML = html;
    if (txt !== cta.ultimo) { c.setAttribute('aria-label', txt); cta.ultimo = txt; }
    if (forzar) cuentaLugar();
  }
  /* se ubica en el centro del espacio libre; si no cabe, se esconde */
  function cuentaLugar() {
    var c = cta.caja; if (!c || !c.isConnected) return;
    var b = c.parentNode, t = b.querySelector('.kit-banner__titulo'), dch = b.querySelector('.kit-banner__dcha');
    var rb = b.getBoundingClientRect();
    var izq = rb.left + 12, der = rb.right - 12;
    if (t) {
      var rg = document.createRange(); rg.selectNodeContents(t);
      var rt = rg.getBoundingClientRect(); izq = Math.max(izq, (rt.width ? rt.right : t.getBoundingClientRect().left));
    }
    if (dch) der = Math.min(der, dch.getBoundingClientRect().left);
    c.style.visibility = 'hidden'; c.hidden = false;
    var w = c.offsetWidth;
    var libre = der - izq;
    if (libre < w + 24) { c.hidden = true; return; }
    c.style.left = Math.round((izq + der) / 2 - rb.left - w / 2) + 'px';
    c.style.visibility = '';
  }

  function adornar(base) {
    base = base || document;
    guirnaldaEn(base.querySelector('.kit-banner'));
    anioNuevoEn(base === document ? base.querySelector('.kit-banner') : null);
    gorroEnPerfil(base.querySelector('.kit-banner__dcha'));
    var logos = base.querySelectorAll('.kit-sesion__logo, .kit-bien__escudo img');
    for (var i = 0; i < logos.length; i++) gorroEnLogo(logos[i]);
  }
  function desadornar() {
    clearInterval(cta.reloj); cta.caja = null;
    var n = document.querySelectorAll('.kit-navidad-guirnalda, .kit-navidad-gorro, .kit-navidad-cuenta');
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
    programar(6000);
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
    if (document.hidden) clearTimeout(reloj); else programar(aleatorio(8000, 20000));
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
    capa = c;
    return { pasar: pasar, capa: c };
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
