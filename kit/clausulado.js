/* ============================================================
   KIT-FLANDES · EL CLAUSULADO DEL SECOP II EN EL TELÉFONO (12/12/2026)

   Pedido de Oss: en AGREGAR CONTRATISTA (CONTRATACIÓN y ADMIN) y en la
   carga masiva de ADMIN se puede subir el clausulado (PDF, opcional) y la
   app saca sola los datos del contrato.

   El PDF se lee AQUÍ, con pdf.js (el mismo de visor.js, desde el CDN y solo
   cuando se usa): no viaja al servidor ni se guarda en Drive. Al guardar o
   al salir de la vista se descarta (lo que pidió Oss: se purga). Solo un PDF
   escaneado (sin texto) va al CORE para leerlo (ruta clausuladoTexto), y el
   CORE borra su copia apenas lo lee.

   Las reglas de OBJETO y OBLIGACIONES son las mismas de FC1125_extraer_
   (Solicitud1125.gs): si se cambian aquí, se cambian allá.

   K.clausulado.leer(file)           → Promise { texto, paginas, escaneado }
   K.clausulado.extraer(texto)       → { contrato, fechaContrato, proceso, tipo, valor,
                                         pagos, cdp, objeto, obligaciones[], secretaria,
                                         documento, nombre, correo, plazo{meses,dias,texto},
                                         vigencia, halló{campo:true} }
   K.clausulado.opcion(texto, lista) → el elemento de la lista que corresponde (o '')
   K.clausulado.secretaria(texto, lista) → la secretaría de la lista (o '')
   ============================================================ */
(function (raiz) {
  'use strict';

  var CDN_PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
  var cargando = null;

  function pdfjs() {
    if (raiz.pdfjsLib) return Promise.resolve(raiz.pdfjsLib);
    if (cargando) return cargando;
    cargando = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = CDN_PDFJS + 'pdf.min.js';
      s.async = true;
      s.onload = function () {
        if (!raiz.pdfjsLib) { cargando = null; rej(new Error('pdf.js no quedó cargado')); return; }
        if (!raiz.pdfjsLib.GlobalWorkerOptions.workerSrc) raiz.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_PDFJS + 'pdf.worker.min.js';
        res(raiz.pdfjsLib);
      };
      s.onerror = function () { cargando = null; rej(new Error('No se pudo bajar el lector de PDF. Revisa la conexión.')); };
      document.head.appendChild(s);
    });
    return cargando;
  }

  /** 22/12/2026 (caso WILSON 313) · los pedazos de una página → texto. Word parte palabras y números en
      pedazos pegados («1»+«1 de diciembre», «0»+«2»): si el siguiente arranca donde termina el anterior
      (hueco menor al 12 % de la letra, mismo renglón) van juntos; antes salía «1 1 DE DICIEMBRE» → día 1. */
  function unirPedazos(items) {
    var s = '', prev = null;
    (items || []).forEach(function (it) {
      if (prev && !prev.hasEOL && it.str && !/\s$/.test(prev.str) && !pegados(prev, it)) s += ' ';
      s += it.str;
      if (it.hasEOL) s += '\n';
      if (it.str || it.hasEOL) prev = it;
    });
    return s;
  }
  function pegados(a, b) {
    var A = a.transform, B = b.transform;
    if (!A || !B || !a.str || !(a.width > 0) || Math.abs(A[1]) > 0.01 || Math.abs(B[1]) > 0.01) return false;   /* sin medidas o girado: como antes */
    var letra = Math.min(Math.abs(A[0]) || 0, Math.abs(B[0]) || 0), hueco = B[4] - (A[4] + a.width);
    return letra > 0 && Math.abs(A[5] - B[5]) < letra * 0.2 && hueco < letra * 0.12 && hueco > -letra * 0.3;
  }

  /** Bytes (ArrayBuffer/Uint8Array) o File → texto por renglones. */
  function leer(fuente) {
    var bytesP = (fuente && typeof fuente.arrayBuffer === 'function') ? fuente.arrayBuffer() : Promise.resolve(fuente);
    return Promise.all([pdfjs(), bytesP]).then(function (r) {
      var lib = r[0], datos = r[1] instanceof Uint8Array ? r[1] : new Uint8Array(r[1]);
      return lib.getDocument({ data: datos, isEvalSupported: false }).promise;
    }).then(function (doc) {
      var n = Math.min(doc.numPages, 40), paginas = [];
      for (var p = 1; p <= n; p++) paginas.push(doc.getPage(p).then(function (pg) { return pg.getTextContent(); }));
      return Promise.all(paginas).then(function (tc) {
        var texto = tc.map(function (c) {
          return unirPedazos(c.items);
        }).join('\n');
        texto = texto.replace(/[ \t ]+/g, ' ').replace(/ *\n */g, '\n');
        try { doc.destroy(); } catch (e) {}
        return { texto: texto, paginas: doc.numPages, escaneado: texto.replace(/\s/g, '').length < 400 };
      });
    });
  }

  /* ---------------- reglas ---------------- */

  var TILDES = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U', 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'ü': 'u' };
  function sinTildes(s) {
    s = String(s || '');
    if (!String.prototype.normalize) return s.replace(/[ÁÉÍÓÚÜáéíóúü]/g, function (c) { return TILDES[c]; });
    return s.replace(/ñ/g, '\u0001').replace(/Ñ/g, '\u0002').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\u0001/g, 'ñ').replace(/\u0002/g, 'Ñ');
  }
  function N(s) { return sinTildes(s).toUpperCase().replace(/\s+/g, ' ').trim(); }

  var MESES = { ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
    SEPTIEMBRE: 9, SETIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12 };
  var NUMS = { UN: 1, UNO: 1, UNICO: 1, DOS: 2, TRES: 3, CUATRO: 4, CINCO: 5, SEIS: 6, SIETE: 7, OCHO: 8, NUEVE: 9, DIEZ: 10,
    ONCE: 11, DOCE: 12, TRECE: 13, CATORCE: 14, QUINCE: 15, DIECISEIS: 16, DIECISIETE: 17, DIECIOCHO: 18, DIECINUEVE: 19,
    VEINTE: 20, VEINTIUN: 21, VEINTIUNO: 21, VEINTIDOS: 22, VEINTITRES: 23, VEINTICUATRO: 24 };
  function dos(n) { return (n < 10 ? '0' : '') + n; }

  /* Rótulos de la tabla del SECOP II que quedan sueltos en el texto (igual que FC1125_ROTULO). */
  var ROTULO = /\b\d{1,2}\s*\\?\)\s*(objeto|plazo|lugar(\s+de)?(\s+ejecuci[oó]n\s*:)?|obligaciones|valor|forma\s+de\s+pago|imputaci[oó]n[^:\n]*|supervisi[oó]n|garant[ií]as?)\s*:?/gi;
  function limpio(t) {
    return String(t || '').replace(ROTULO, ' ').replace(/^\s*ejecuci[oó]n\s*:\s*$/gim, ' ').replace(/[ \t ]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  }

  function objetoYObligaciones(t, out) {
    var up = t.toUpperCase();
    var a = up.search(/CL[AÁ]USULAS\s*:/);
    var b = up.search(/EL CONTRATO TENDR[AÁ] UN PLAZO/);
    if (a >= 0 && b > a) {
      var o = limpio(t.slice(t.indexOf(':', a) + 1, b)).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
      if (o.length >= 20 && o.length <= 1500) out.objeto = o.toUpperCase();
    }
    var e = up.search(/OBLIGACIONES\s+ESPEC[IÍ]FICAS[^:\n]*:/);
    if (e < 0) return;
    var ini = t.indexOf(':', e) + 1;
    var resto = up.slice(ini);
    var f = resto.search(/OBLIGACIONES\s+(GENERALES|DE\s+LA\s+ENTIDAD|DEL\s+MUNICIPIO|DEL\s+CONTRATANTE)|\n\s*(PAR[AÁ]GRAFO|CL[AÁ]USULA)\b/);
    var bloque = limpio(t.slice(ini, f >= 0 ? ini + f : ini + 20000)).replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
    var items = [], n = 1, pos = 0;
    var re = function (k) { return new RegExp('(^|\\s)' + k + '\\s*\\\\?[\\.\\)-]\\s*(?=[A-Za-zÁÉÍÓÚÑáéíóúñ¿"“(])'); };
    var m0 = re(1).exec(bloque);
    if (!m0) return;
    pos = m0.index + m0[0].length;
    while (true) {
      var sig = re(n + 1).exec(bloque.slice(pos));
      if (!sig) { items.push(bloque.slice(pos)); break; }
      items.push(bloque.slice(pos, pos + sig.index));
      pos = pos + sig.index + sig[0].length;
      n++;
      if (n > 40) break;
    }
    out.obligaciones = items.map(function (x) { return x.replace(/\s+/g, ' ').trim(); })
      .filter(function (x) { return x.length > 3; }).slice(0, 26);
  }

  /** Un número escrito "TRES (03)", "(03)", "TRES" → 3. */
  function cantidad(s) {
    var m = /\(\s*(\d{1,2})\s*\)/.exec(s);
    if (m) return +m[1];
    m = /\b(\d{1,2})\b/.exec(s);
    if (m) return +m[1];
    var w = N(s).split(/[^A-ZÑ]+/);
    for (var i = 0; i < w.length; i++) if (NUMS[w[i]]) return NUMS[w[i]];
    return 0;
  }

  function extraer(texto) {
    var t = String(texto || '').replace(/\r/g, '').replace(/\\\)/g, ')').replace(/\\\./g, '.');
    var P = N(t);   /* plano: sin tildes, mayúsculas, un solo espacio */
    var out = { contrato: '', fechaContrato: '', vigencia: 0, proceso: '', tipo: '', valor: 0, pagos: 0, cdp: '',
      objeto: '', obligaciones: [], secretaria: '', documento: '', nombre: '', correo: '', plazo: null };
    var m;

    /* N° de contrato y fecha: el encabezado "Contrato No. 395 Fecha: 19 DE OCTUBRE DE 2026" */
    m = /CONTRATO\s*(?:N[O°º]|NUMERO|NRO)\.?\s*:?\s*(\d{1,4})\b/.exec(P);
    if (m && +m[1] > 0) out.contrato = ('00' + (+m[1])).slice(-3);
    m = /FECHA\s*:?\s*(\d{1,2})\s*(?:DE\s+)?([A-Z]+)\s*(?:DE|DEL)?\s*(20\d\d)/.exec(P);
    if (m && MESES[m[2]] && +m[1] >= 1 && +m[1] <= 31) { out.fechaContrato = dos(+m[1]) + '/' + dos(MESES[m[2]]) + '/' + m[3]; out.vigencia = +m[3]; }
    else if ((m = /FECHA\s*:?\s*(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d\d)/.exec(P))) { out.fechaContrato = dos(+m[1]) + '/' + dos(+m[2]) + '/' + m[3]; out.vigencia = +m[3]; }

    /* N° de proceso SECOP II: CPS-364-2026 (no es el N° de contrato) */
    m = /\bCPS\s*[-–]?\s*(\d{1,4})\s*[-–]\s*(20\d\d)\b/.exec(P);
    if (m) out.proceso = ('00' + (+m[1])).slice(-3);

    /* Tipo */
    var cab = P.slice(0, Math.max(600, P.search(/ENTRE\s+LOS\s+SUSCRITOS/)));
    m = /TIPO\s+DE\s+CONTRATO\s*:?\s*(.+?)\s*(?:ENTIDAD\s+CONTRATANTE|CONTRATISTA\s*:|N[O°º]\.?\s*PROCESO|$)/.exec(cab);
    if (m) out.tipo = m[1].replace(/[\.\s]+$/, '');
    /* a veces el resto del tipo ("DE APOYO A LA GESTIÓN") se va a otro renglón: lo completa el objeto */
    if (out.tipo === 'PRESTACION DE SERVICIOS') {
      var ob = P.slice(Math.max(0, P.search(/CLAUSULAS\s*:/)), Math.max(0, P.search(/CLAUSULAS\s*:/)) + 400);
      if (/APOYO\s+A\s+LA\s+GESTION/.test(cab + ' ' + ob)) out.tipo = 'PRESTACION DE SERVICIOS DE APOYO A LA GESTION';
      else if (/SERVICIOS\s+PROFESIONALES/.test(cab + ' ' + ob)) out.tipo = 'PRESTACION DE SERVICIOS PROFESIONALES';
    }

    /* Contratista, identificación y correo (del encabezado) */
    m = /CONTRATISTA\s*:\s*(.+?)\s+(?:IDENTIFICACION|NIT|C\.?\s*C\.?)\b/.exec(P);
    if (m) out.nombre = m[1].replace(/[\.\s,]+$/, '');
    var ic = cab.search(/CONTRATISTA\s*:/);
    var trasC = ic >= 0 ? cab.slice(ic) : cab;
    m = /^CONTRATISTA\s*:.{0,160}?\bNIT\.?\s*(?:N[O°º]\.?)?\s*:?\s*(\d[\d\.\s]{6,14}\d\s*-?\s*\d)/.exec(trasC) ||
        /IDENTIFICACION\s*:?\s*(?:C\.?\s*C\.?|NIT\.?|CEDULA[A-Z ]*)?\s*(?:N[O°º]\.?)?\s*:?\s*(\d[\d\.\s]{4,16}\d(?:\s*-\s*\d)?)/.exec(trasC);
    if (m) out.documento = m[1].replace(/\D/g, '');
    if (out.documento === '8001000556') out.documento = '';   /* el NIT del municipio */
    m = /CORREO\s+ELECTRONICO\s*:?\s*([A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,})/.exec(P);
    if (m) out.correo = m[1].toLowerCase().replace(/\.+$/, '');

    objetoYObligaciones(t, out);

    /* Plazo: "plazo de DOS (02) MESES Y DIEZ (10) DIAS" */
    m = /TENDRA\s+UN\s+PLAZO\s+DE\s+(.{3,120}?)\s*(?:CALENDARIO|,|CONTADOS)/.exec(P);
    if (m) {
      var pz = m[1], mm = /(.{0,25}?)\bMES(ES)?\b/.exec(pz), dd = /(?:\bY\b|,)?\s*([A-Z ]{0,20}\(?\s*\d{0,2}\s*\)?)\s*DIAS?\b/.exec(pz);
      out.plazo = { texto: pz.replace(/\s+/g, ' ').trim(), meses: mm ? cantidad(mm[1]) : 0, dias: dd ? cantidad(dd[1]) : 0 };
      if (/PAGOS?\b/.test(pz) && !mm && !dd) out.plazo.meses = 0;   /* clausulado con el plazo mal escrito ("CUATRO (04) PAGOS") */
    }

    /* Valor: la cláusula Valor, el número entre paréntesis ($36.000.000) */
    /* Valor: la cláusula "Valor:" (con dos puntos: en las obligaciones dice "por un valor de"); el MAYOR
       valor en pesos de esa cláusula (después viene el valor de cada pago) */
    var iv = P.search(/\bVALOR(\s+DEL\s+CONTRATO)?\s*:/);
    if (iv >= 0) {
      var vz = P.slice(iv, iv + 700), fin = vz.search(/FORMA\s+DE\s+PAGO|IMPUTACION/);
      if (fin > 0) vz = vz.slice(0, fin);
      var reV = /\$\s*([\d][\d\.\,'’´\s]{3,18}\d)/g, mv, mayor = 0;
      while ((mv = reV.exec(vz))) {
        var v = mv[1].replace(/\s/g, '').replace(/[\.,](\d{2})$/, '').replace(/\D/g, '');
        if (+v > mayor && +v < 1e11) mayor = +v;
      }
      if (mayor >= 100000) out.valor = mayor;
    }

    /* Pagos: de la cláusula Forma de pago ("TRES (03) PAGOS", "UN (01) UNICO PAGO"). Al pasar la tabla a texto el
       rótulo a veces queda en otro lugar: se busca también desde el Valor hasta "Para cada pago". */
    function pagosEn(desde) {
      if (desde < 0) return 0;
      var fp = P.slice(desde, desde + 1200), fpf = fp.search(/PARA\s+CADA\s+PAGO/), k = 0, mp;
      if (fpf > 0) fp = fp.slice(0, fpf);
      fp = fp.replace(/^.*?FORMA\s+DE\s+PAGO\s*:?/, '');
      var reP = /\b([A-Z]+\s*\(\s*\d{1,2}\s*\)|\(\s*\d{1,2}\s*\)|[A-Z]+)\s+(?:UNICO\s+|SOLO\s+)?PAGOS?\b/g;
      while (!k && (mp = reP.exec(fp))) k = cantidad(mp[1]);
      if (!k && /\bUNICO\s+PAGO\b|\bPAGO\s+UNICO\b/.test(fp)) k = 1;
      return k >= 1 && k <= 24 ? k : 0;
    }
    var ip = P.search(/FORMA\s+DE\s+PAGO\s*:/);
    if (ip < 0) ip = P.search(/\d\s*\)\s*FORMA\s+DE\s+PAGO/);
    out.pagos = pagosEn(ip) || pagosEn(iv);

    /* CDP: "CDP No. 2026001032" */
    m = /\bC\.?\s*D\.?\s*P\.?\s*(?:N[O°º]\.?|NUMERO)?\s*:?\s*(20\d\d)\s*-?\s*(\d{6})\b/.exec(P) ||
        /DISPONIBILIDAD\s+PRESUPUESTAL\s*(?:N[O°º]\.?)?\s*:?\s*(20\d\d)\s*-?\s*(\d{6})\b/.exec(P);
    if (m) out.cdp = m[1] + m[2];

    /* Secretaría que supervisa: "a través de la SECRETARÍA DE …, o quien haga sus veces" */
    var reS = /A\s+TRAVES\s+DE(?:L|\s+LA|\s+EL)?\s+(.{4,140}?)\s*(?:,|\bY\s*\/\s*O\b|\bO\s+QUIEN|\bQUIEN\b|\bLA\s+SUPERVISION|\.\s)/g, ms, mejorS = '', dist = 1e9;
    var is = P.search(/SUPERVISION\s+DEL\s+PRESENTE\s+CONTRATO|LA\s+SUPERVISION\s+DEL|\d\s*\)\s*SUPERVISION/);
    while ((ms = reS.exec(P))) {
      if (!/ALCALD|DESPACHO/.test(ms[1]) && !CLAVES_SEC.some(function (c) { return ms[1].indexOf(c) >= 0; })) continue;   /* "la secretaría supervisora" no dice cuál */
      var dd2 = is >= 0 ? Math.abs(ms.index - is) : 0;
      if (dd2 < dist) { dist = dd2; mejorS = ms[1]; }
    }
    if (mejorS) out.secretaria = mejorS.replace(/^\(?LA\)?\s*/, '').trim();

    out.hallo = {};
    ['contrato', 'fechaContrato', 'proceso', 'tipo', 'valor', 'pagos', 'cdp', 'objeto', 'secretaria', 'documento', 'correo']
      .forEach(function (k) { if (out[k]) out.hallo[k] = true; });
    if (out.obligaciones.length) out.hallo.obligaciones = true;
    return out;
  }

  /** El elemento de la lista igual al texto (sin tildes ni puntos); si no, el que lo contiene. */
  function opcion(texto, lista) {
    var t = N(texto).replace(/[\.\s]+$/, '');
    if (!t) return '';
    var l = lista || [], i;
    for (i = 0; i < l.length; i++) if (N(l[i]).replace(/[\.\s]+$/, '') === t) return l[i];
    var mejor = '', largo = 0;
    for (i = 0; i < l.length; i++) {
      var x = N(l[i]);
      if ((t.indexOf(x) >= 0 || x.indexOf(t) >= 0) && x.length > largo) { mejor = l[i]; largo = x.length; }
    }
    return mejor;
  }

  /* La secretaría por sus palabras propias: "SECRETARIA DE HACIENDA", "SECRETARIO DE GOBIERNO" … */
  var CLAVES_SEC = ['HACIENDA', 'GOBIERNO', 'EDUCACION', 'SALUD', 'PLANEACION', 'AGROPECUARI', 'DESPACHO', 'TRANSITO', 'CULTURA', 'DEPORTE', 'AMBIENTE', 'DESARROLLO'];
  function secretaria(texto, lista) {
    var t = N(texto);
    if (!t) return '';
    t = t.replace(/^SECRETARIO\s*\(A\)/, 'SECRETARIA').replace(/^SECRETARIO\b/, 'SECRETARIA');
    var exacta = opcion(t, lista);
    if (exacta) return exacta;
    if (/ALCALD|DESPACHO/.test(t)) { for (var j = 0; j < (lista || []).length; j++) if (N(lista[j]).indexOf('DESPACHO') >= 0) return lista[j]; }
    var l = lista || [], mejor = '', pts = 0;
    for (var i = 0; i < l.length; i++) {
      var x = N(l[i]), p = 0;
      CLAVES_SEC.forEach(function (c) { if (t.indexOf(c) >= 0 && x.indexOf(c) >= 0) p++; });
      if (p > pts) { pts = p; mejor = l[i]; }
    }
    return mejor;
  }

  var API = { leer: leer, extraer: extraer, opcion: opcion, secretaria: secretaria, pdfjs: pdfjs, unirPedazos: unirPedazos };
  if (raiz.KIT) raiz.KIT.clausulado = API;
  raiz.KIT_CLAUSULADO = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
