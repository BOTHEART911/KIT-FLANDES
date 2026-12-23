/* ============================================================
   KIT-FLANDES · NOVEDADES DEL CONTRATO LEÍDAS DEL PDF (17/12/2026)

   Pedido de Oss: toda novedad (adición, prórroga, reducción, terminación
   anticipada, suspensión/reinicio, cesión, otrosí de modificación) se registra
   subiendo el documento; la app reconoce cada página, separa el paquete
   unificado del SECOP II en sus piezas y llena el formulario. Frena si el
   documento es de otro contrato o de otra persona.

   Calibrado con documentos REALES (17/12):
     · otrosí de reducción 353 (Saúl), reducción al registro 2026000028,
       justificación 353, otrosí N° 2 de modificación 313 (Wilson);
     · acta de terminación 346 (Julián, escaneada: texto por OCR de Drive);
     · paquetes de adición del SECOP II: 061 (16 págs: justificación, CBP,
       solicitud de CDP, CDP, Procuraduría, Contraloría, Policía, RNMC,
       delitos sexuales, REDAM, planilla al revés, declaración, otrosí),
       029 (dos otrosís seguidos), 269 y 253 (CamScanner sin texto: OCR).

   K.novedades.paginas(file)          → Promise [{ n, texto, sinTexto }]   (pdf.js, en el teléfono)
   K.novedades.clasificar(texto)      → { tipo, numero } de UNA página
   K.novedades.agrupar(paginas)       → [{ tipo, t, desde, hasta, paginas[], numero, texto }]
   K.novedades.extraer(tipo, texto)   → los datos de esa pieza (ver EXTRAE)
   K.novedades.validar(x, c)          → { frena:[], avisos:[] } contra el contrato c
   K.novedades.partir(bytes, piezas)  → Promise [{ pieza, bytes(Uint8Array) }]  (pdf-lib)
   K.novedades.TIPOS                  → el catálogo (se puede ampliar desde ADMIN: K.novedades.sumar)
   ============================================================ */
(function (raiz) {
  'use strict';

  var PDFLIB_URL = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';

  /* ---------------- texto ---------------- */

  function sinTildes(s) {
    s = String(s || '');
    if (!String.prototype.normalize) return s;
    return s.replace(/ñ/g, '\u0001').replace(/Ñ/g, '\u0002').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/\u0001/g, 'ñ').replace(/\u0002/g, 'Ñ');
  }
  function N(s) { return sinTildes(s).toUpperCase().replace(/[|\[\]{}_“”"']/g, ' ').replace(/\s+/g, ' ').trim(); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }

  var MESES = { ENERO: 1, FEBRERO: 2, MARZO: 3, ABRIL: 4, MAYO: 5, JUNIO: 6, JULIO: 7, AGOSTO: 8,
    SEPTIEMBRE: 9, SETIEMBRE: 9, OCTUBRE: 10, NOVIEMBRE: 11, DICIEMBRE: 12 };
  var NUMS = { UN: 1, UNO: 1, UNA: 1, DOS: 2, TRES: 3, CUATRO: 4, CINCO: 5, SEIS: 6, SIETE: 7, OCHO: 8, NUEVE: 9, DIEZ: 10,
    ONCE: 11, DOCE: 12, TRECE: 13, CATORCE: 14, QUINCE: 15, DIECISEIS: 16, DIECISIETE: 17, DIECIOCHO: 18, DIECINUEVE: 19,
    VEINTE: 20, VEINTIUN: 21, VEINTIUNO: 21, VEINTIDOS: 22, VEINTITRES: 23, VEINTICUATRO: 24, VEINTICINCO: 25,
    VEINTISEIS: 26, VEINTISIETE: 27, VEINTIOCHO: 28, VEINTINUEVE: 29, TREINTA: 30 };

  /** "TRES (03)", "(03)", "TRES", "3" → 3 */
  function cantidad(s) {
    var m = /\(\s*(\d{1,2})\s*\)/.exec(s);
    if (m) return +m[1];
    m = /\b(\d{1,2})\b/.exec(s);
    if (m) return +m[1];
    var w = N(s).split(/[^A-ZÑ]+/);
    for (var i = 0; i < w.length; i++) if (NUMS[w[i]]) return NUMS[w[i]];
    return 0;
  }

  /** Pesos: "$5.200.000", "333,333.00", "$ 12'180.000", "1.083.333,33" → entero (sin centavos). */
  function pesos(s) {
    s = String(s || '').replace(/[\s'’´]/g, '');
    if (!/\d/.test(s)) return 0;
    if (/^[sS$]?0(?:[.,]0+)?$/.test(s.replace(/^\$/, ''))) return 0;
    s = s.replace(/^[^\d]+/, '');
    var m = /^(.*?)[.,](\d{2})$/.exec(s);           /* centavos al final */
    if (m && /[.,]\d{3}/.test(m[1] + 'x') || (m && m[1].replace(/\D/g, '').length >= 4)) s = m[1];
    var v = +s.replace(/\D/g, '');
    return v > 0 && v < 1e11 ? v : 0;
  }
  /** Todos los valores en pesos de un pedazo de texto (con $ o con formato de miles). */
  function todosPesos(t) {
    var re = /\$\s*([\d][\d\.\,'’´ ]{2,20}\d)|\b(\d{1,3}(?:[.,]\d{3}){1,3}(?:[.,]\d{2})?)\b/g, m, out = [];
    while ((m = re.exec(t))) { var v = pesos(m[1] || m[2]); if (v >= 1000) out.push({ v: v, i: m.index }); }
    return out;
  }

  /** "16 DE NOVIEMBRE DE 2026", "DIECISEIS (16) DE NOVIEMBRE DE 2026", "17/11/2026" → "16/11/2026" */
  var RE_FECHA = /(?:\b[A-Z]+\s*\(\s*)?\b(\d{1,2})\s*\)?\s*(?:DE\s+|DEL\s+MES\s+DE\s+)?(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|SETIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s*(?:DE|DEL)?\s*(?:L\s+ANO\s+)?(20\d\d)/;
  function fecha(s) {
    var m = RE_FECHA.exec(s);
    if (m && +m[1] >= 1 && +m[1] <= 31) return dos(+m[1]) + '/' + dos(MESES[m[2]]) + '/' + m[3];
    m = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d\d)\b/.exec(s);
    if (m && +m[1] <= 31 && +m[2] <= 12) return dos(+m[1]) + '/' + dos(+m[2]) + '/' + m[3];
    return '';
  }
  /** La fecha de una tabla revuelta por el OCR: "FECHA 10 DE CONTRATO NO. DICIEMBRE 313 DE FECHA: 2026" → 10/12/2026.
      FECHA sin dos puntos (la del contrato es "Fecha:"), el día, un mes a menos de 45 letras y un año a menos de 45 más. */
  function fechaSuelta(P) {
    var re = /\bFECHA\b(?!\s*:)\W{0,6}(\d{1,2})\b/g, m;
    while ((m = re.exec(P))) {
      var r = P.slice(m.index + m[0].length, m.index + m[0].length + 45);
      var mm = /\b(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|SETIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\b/.exec(r);
      if (!mm) continue;
      var ra = P.slice(m.index + m[0].length + mm.index, m.index + m[0].length + mm.index + 45), ma = /\b(20\d\d)\b/.exec(ra);
      if (ma && +m[1] >= 1 && +m[1] <= 31) return dos(+m[1]) + '/' + dos(MESES[mm[1]]) + '/' + ma[1];
    }
    return '';
  }
  function fechas(s) {
    var re = new RegExp(RE_FECHA.source, 'g'), m, out = [];
    while ((m = re.exec(s))) if (+m[1] >= 1 && +m[1] <= 31) out.push({ f: dos(+m[1]) + '/' + dos(MESES[m[2]]) + '/' + m[3], i: m.index });
    return out;
  }
  /** "DOS (02) MESES Y QUINCE (15) DIAS" → { meses, dias } */
  function plazo(s) {
    var P = N(s), mm = /([A-Z]*\s*\(?\s*\d{0,2}\s*\)?)\s*MES(ES)?\b/.exec(P), dd = /([A-Z]*\s*\(?\s*\d{0,2}\s*\)?)\s*DIAS?\b/.exec(P);
    var r = { meses: mm ? cantidad(mm[1]) : 0, dias: dd ? cantidad(dd[1]) : 0 };
    return r.meses || r.dias ? r : null;
  }
  /** Las cédulas/NIT que aparecen: "C.C. 11.306.803", "C.C 11.316.549", "Nit /C.C.: 11306803", "CC 1070590350" */
  function documentos(P) {
    var re = /(?:C\.?\s*C\.?|CEDULA(?:\s+DE\s+CIUDADANIA)?|NIT|IDENTIFICAD[OA]\s+CON[A-Z ]{0,40}?)\s*(?:\/\s*C\.?\s*C\.?)?\s*(?:N[O°º]\.?|NRO\.?)?\s*:?\s*(\d{1,3}(?:[.,\s]?\d{3}){2,3}(?:\s*-\s*\d)?)/g, m, out = [];
    while ((m = re.exec(P))) {
      var d = m[1].replace(/-\s*\d$/, '').replace(/\D/g, '');
      if (d.length >= 6 && d !== '800100055' && out.indexOf(d) < 0) out.push(d);
    }
    return out;
  }
  /** El texto con el renglón al revés (página escaneada girada 180°): "jejoL sajuy" → "yujas Lojej". */
  function alReves(t) { return String(t || '').split('').reverse().join(''); }
  var PALABRAS = /\b(DE|LA|EL|DEL|LOS|QUE|POR|CON|PARA|CONTRATO|VALOR|FECHA|PAGO)\b/g;
  function legible(t) { var m = N(t).match(PALABRAS); return m ? m.length : 0; }

  /* ---------------- catálogo de piezas ----------------
     Cada pieza se reconoce por su CABEZA (los primeros ~700 caracteres de la
     página sin los logos). La primera regla que acierta gana: el orden importa
     (la solicitud de CDP antes que el CDP; la reducción al registro antes que el RP).
     llena: el lugar del registro de documentos del contrato que ocupa. */
  var TIPOS = [
    { k: 'justificacion', t: 'Justificación del supervisor', re: /JUSTIFICACION\s+(?:Y\s+)?(?:LA\s+)?SOLICITUD|SOLICITUD\s+DE\s+(?:ADICION|MODIFICACION|PRORROGA)\b.{0,40}AL\s+CONTRATO/, soporte: true },
    { k: 'cbp', t: 'Certificado del Banco de Proyectos', re: /BANCO\s+DE\s+PROGRAMAS\s+Y\s+PROYECTOS|\bCBP\s*-\s*\d/, soporte: true },
    { k: 'solicitudCdp', t: 'Solicitud de disponibilidad (CDP)', re: /SOLICITUD\s+DE\s+DISPONIBILIDAD/, soporte: true },
    { k: 'reduccionRegistro', t: 'Reducción al registro presupuestal', re: /REDUCCION(?:ES)?\s+A\s+(?:L\s+)?REGISTRO/, llena: 'reduccionRegistro' },
    { k: 'cdp', t: 'CDP', re: /^.{0,250}CERTIFICADO\s+DE\s+DISPONIBILIDAD\s+PRESUPUESTAL(?!\s*,)|DISPONIBILIDAD\s+PRESUPUESTAL\s*(?:N[O°º]\.?|NUMERO)\s*:?\s*20\d{8}.{0,200}(?:JEFE\s+DE\s+PRESUPUESTO|CERTIFICA)/, llena: 'cdp' },
    { k: 'rp', t: 'RP', re: /(?:CERTIFICADO|COMPROBANTE)\s+DE\s+REGISTRO\s+PRESUPUESTAL|REGISTRO\s+PRESUPUESTAL\s+DE\s+COMPROMISO|^.{0,200}REGISTRO\s+PRESUPUESTAL\s+(?:N[O°º]|NUMERO)/, llena: 'rp' },
    { k: 'procuraduria', t: 'Antecedentes disciplinarios (Procuraduría)', re: /PROCURADURIA\s+GENERAL/, soporte: true },
    { k: 'contraloria', t: 'Antecedentes fiscales (Contraloría)', re: /CONTRALORIA|RESPONSABLES\s+FISCALES/, soporte: true },
    { k: 'medidas', t: 'Medidas correctivas (RNMC)', re: /MEDIDAS\s+CORRECTIVAS/, soporte: true },
    { k: 'delitosSexuales', t: 'Inhabilidades por delitos sexuales', re: /DELITOS\s+SEXUALES/, soporte: true },
    { k: 'policia', t: 'Antecedentes judiciales (Policía)', re: /POLICIA\s+NACIONAL.{0,300}(?:ANTECEDENTES|JUDICIALES)|ANTECEDENTES\s+PENALES/, soporte: true },
    { k: 'redam', t: 'Deudores alimentarios (REDAM)', re: /DEUDORES\s+ALIMENTARIOS|ALIMENTARIOS\s+MOROSOS|\bREDAM\b/, soporte: true },
    { k: 'planilla', t: 'Planilla de seguridad social', re: /PLANILLA\s+(?:INTEGRADA|INDEPENDIENTES)|DATOS\s+DEL\s+APORTANTE|PAGOSIMPLE|MI\s*PLANILLA|APORTES\s+EN\s+LINEA/, soporte: true },
    { k: 'parafiscales', t: 'Certificado de parafiscales', re: /CERTIFIC[A-Z]*.{0,120}PARAFISCALES|PARAFISCALES.{0,120}CERTIFIC/, soporte: true },
    { k: 'declaracion', t: 'Declaración juramentada', re: /DECLARACION\s+JURAMENTADA/, soporte: true },
    { k: 'poliza', t: 'Póliza / garantía', re: /POLIZA\s+DE\s+(?:SEGURO|CUMPLIMIENTO)|GARANTIA\s+UNICA\s+DE\s+CUMPLIMIENTO/, soporte: true },
    { k: 'actaInicio', t: 'Acta de inicio', re: /^.{0,60}ACTA\s+DE\s+INICIO\b(?!\s+(?:ENTRE|Y\s+EN))(?!\s*[,;.]\s*\d{1,2}\s*\.)/   /* 23/12 · «4. Acta de Inicio, 5. Afiliación…» es la lista de requisitos del pago, no un acta (383, pág. 6) */, soporte: true },
    { k: 'oficio', t: 'Oficio / carta', re: /^.{0,80}\b(?:FLANDES|GIRARDOT|IBAGUE)\s*,?\s*(?:TOLIMA\s*,?\s*)?\d{1,2}\s+DE\s+[A-Z]+\s+(?:DE|DEL)\s+20\d\d|^.{0,120}\b(?:SENOR|SENORA|DOCTORA?|RESPETAD[OA])\b.{0,200}\b(?:ASUNTO|REF)\b/, soporte: true },
    { k: 'terminacion', t: 'Acta de terminación anticipada', re: /^.{0,150}ACTA\s+DE\s+TERMINACION|DAR\s+POR\s+TERMINAD[OA]|^.{0,300}TERMINACION\s+ANTICIPADA\s+(?:POR|DE)\s+MUTUO\s+ACUERDO/, llena: 'terminacion' },
    { k: 'suspension', t: 'Acta de suspensión', re: /^.{0,150}(?:ACTA\s+DE\s+SUSPENSION|SUSPENSION\s+(?:TEMPORAL\s+)?DEL\s+CONTRATO)|SUSPENDER\s+(?:TEMPORALMENTE\s+)?(?:LA\s+EJECUCION\s+DEL\s+|EL\s+)CONTRATO/, llena: 'suspension' },
    { k: 'reinicio', t: 'Acta de reinicio', re: /^.{0,150}(?:ACTA\s+DE\s+REINICIO|REINICIO\s+DEL\s+CONTRATO)|REINICIAR\s+(?:LA\s+EJECUCION\s+DEL\s+|EL\s+)CONTRATO/, llena: 'reinicio' },
    { k: 'cesion', t: 'Cesión del contrato', re: /^.{0,200}(?:CESION\s+DEL\s+CONTRATO|CONTRATO\s+DE\s+CESION|ACTA\s+DE\s+CESION)|\bCEDENTE\b.{0,400}\bCESIONARIO\b/, llena: 'cesion' },
    /* el otrosí: por su título o, si el OCR lo perdió (061 pág. 15), por la tabla de su encabezado */
    { k: 'otrosi', t: 'Otrosí', re: /OTRO\s*SI\b.{0,120}AL\s+CONTRATO|ACTA\s+MODIFICATORIA|MODIFICACION\s+N[O°º]\.?\s*\d+\s+AL\s+CONTRATO/, llena: 'otrosi' },
    { k: 'otrosi', t: 'Otrosí', re: /(?=.*TIPO\s+DE\s+CONTRATO)(?=.*CONTRATISTA)(?=.*(?:PRORROGA|ADICION|PROCESO\s+SECOP|MODALIDAD))(?!.*CLAUSULAS\s*:)/, llena: 'otrosi', debil: true }
  ];
  var POR_K = {};
  TIPOS.forEach(function (x) { if (!POR_K[x.k]) POR_K[x.k] = x; });
  POR_K.otros = { k: 'otros', t: 'Otros soportes', soporte: true };
  POR_K.sinLeer = { k: 'sinLeer', t: 'Página sin leer', soporte: true };

  /** Suma tipos desde ADMIN (catálogo editable): [{ k, t, palabras:'A|B' }] */
  function sumar(lista) {
    (lista || []).forEach(function (x) {
      if (!x || !x.k || !x.palabras || POR_K[x.k]) return;
      var re; try { re = new RegExp(N(x.palabras).replace(/\s+/g, '\\s+')); } catch (e) { return; }
      var nuevo = { k: x.k, t: x.t || x.k, re: re, soporte: true };
      TIPOS.splice(TIPOS.length - 2, 0, nuevo); POR_K[x.k] = nuevo;
    });
  }

  function cabeza(P) {
    P = P.replace(/^IMAGEN\s+ESCANEADA\s*/, '');
    return P.replace(/^(?:[^A-Z0-9]*|\b(?:A|AA|IA|Y)\b\s*)*(?:ALCALDIA\s*(?:MUNICIPAL\s*)?(?:CN\s*)?(?:DE\s*)?)?(?:\s*[|¡¿:;]*\s*(?:DE\s+)?FLANDES\b)?/, '').slice(0, 900);
  }

  /** Una página → { tipo, numero, fuerza } (fuerza 0 = sin cabeza propia: sigue a la anterior) */
  function clasificar(texto) {
    var P = N(texto);
    if (P.replace(/[^A-Z0-9]/g, '').length < 60) return { tipo: 'sinLeer', fuerza: 0 };
    if (legible(P) < 3 && legible(alReves(P)) >= 3) P = N(alReves(texto));   /* renglón al revés */
    else if (legible(P) < 2) return { tipo: 'sinLeer', fuerza: 0, ilegible: true };   /* girada 180° (061 pág. 13): el OCR sale en jeroglífico */
    var C = cabeza(P), i;
    for (i = 0; i < TIPOS.length; i++) {
      var x = TIPOS[i];
      if (x.debil) continue;
      if (x.re.test(C)) return { tipo: x.k, fuerza: 2, numero: numeroOtrosi(C) };
    }
    /* reglas débiles: sobre toda la página, pero solo si no es continuación evidente */
    for (i = 0; i < TIPOS.length; i++) if (TIPOS[i].debil && TIPOS[i].re.test(P.slice(0, 1500))) return { tipo: TIPOS[i].k, fuerza: 1, numero: numeroOtrosi(P) };
    return { tipo: '', fuerza: 0 };
  }
  function numeroOtrosi(P) {
    var m = /(?:OTRO\s*SI|MODIFICATORIA|MODIFICACION|PRORROGA)\b[^0-9]{0,60}?N[O°º]?\s*\.?\s*0*(\d{1,2})\b/.exec(P);
    return m ? +m[1] : 0;
  }

  /** Páginas [{ n, texto }] → piezas: las páginas sin cabeza se pegan a la anterior. */
  function agrupar(paginas) {
    var piezas = [], act = null;
    (paginas || []).forEach(function (pg, i) {
      var c = clasificar(pg.texto || '');
      var n = pg.n || (i + 1);
      var nueva = c.tipo && c.tipo !== 'sinLeer' && (c.fuerza === 2 || !act || act.tipo !== c.tipo) &&
        !(act && act.tipo === c.tipo && c.tipo !== 'otrosi' && POR_K[c.tipo] && !POR_K[c.tipo].soporte && act.hasta === n - 1 && c.fuerza < 2);
      /* dos otrosís seguidos (029: N° 1 y N° 2): número distinto = pieza nueva */
      if (act && c.tipo === 'otrosi' && act.tipo === 'otrosi' && (!c.numero || c.numero === act.numero) && c.fuerza < 2) nueva = false;
      if (act && c.tipo === act.tipo && c.fuerza === 2 && c.tipo !== 'otrosi' && POR_K[c.tipo] && POR_K[c.tipo].soporte && act.hasta === n - 1 && c.tipo === 'justificacion') nueva = false;
      if (c.tipo === 'sinLeer') {
        if (act && act.tipo === 'sinLeer') { act.hasta = n; act.paginas.push(n); return; }
        act = { tipo: 'sinLeer', desde: n, hasta: n, paginas: [n], numero: 0, texto: '' }; piezas.push(act); return;
      }
      if (!nueva && act && act.tipo !== 'sinLeer') { act.hasta = n; act.paginas.push(n); act.texto += '\n' + (pg.texto || ''); return; }
      act = { tipo: c.tipo || 'otros', desde: n, hasta: n, paginas: [n], numero: c.numero || 0, texto: pg.texto || '' };
      piezas.push(act);
    });
    piezas.forEach(function (p) {
      p.t = (POR_K[p.tipo] || POR_K.otros).t + (p.tipo === 'otrosi' && p.numero ? ' N° ' + dos(p.numero) : '');
      p.llena = (POR_K[p.tipo] || {}).llena || '';
    });
    return piezas;
  }

  /* ---------------- extracción por pieza ---------------- */

  function trasDe(P, re) { var i = P.search(re); return i >= 0 ? P.slice(i) : ''; }
  function contratoDe(P) {
    var m = /AL\s+CONTRATO\b[^.]{0,140}?\bN[O°º]?\s*\.?\s*(\d{1,4})\s*(?:DE|DEL|-)\s/.exec(P) ||
            /CONTRATO\s*(?:N[O°º]|NUMERO|NRO)\.?\s*:?\s*(\d{1,4})\b/.exec(P) ||
            /CONTRATO\s+DE\s+PRESTACION\s+DE\s+SERVICIOS[A-Z ]{0,50}?\bN[O°º]\.?\s*(\d{1,4})\s*(?:DE|DEL|-)\s/.exec(P) ||
            /\bCTO\.?\s*(?:N[O°º]\.?)?\s*(\d{1,4})\s*[-–]\s*20\d\d/.exec(P) ||
            /CONTRATO\s+(?:DE\s+PRESTACION\s+DE\s+SERVICIOS[A-Z ]{0,60}?)?(\d{1,4})\s*[-–]\s*20\d\d/.exec(P);
    return m && +m[1] > 0 ? ('00' + (+m[1])).slice(-3) : '';
  }
  function vigenciaDe(P) {
    var m = /CONTRATO\b[^.]{0,160}?\b\d{1,4}\s*(?:DE|DEL|-)\s*(?:\d{1,2}\s+DE\s+[A-Z]+\s+(?:DE|DEL)?\s*)?(20\d\d)/.exec(P);
    return m ? +m[1] : 0;
  }
  function nombreDe(P) {
    var m = /CONTRATISTA\s*:\s*(?:T(?=[A-Z]{3}))?([A-ZÑ][A-ZÑ\. ]{5,80}?)\s+(?:IDENTIFICA|C\.?\s*C\b|NIT\b|CEDULA)/.exec(P);
    return m ? m[1].replace(/\s+/g, ' ').trim() : '';
  }
  function num10(s) { var m = /\b(20\d\d)\s*-?\s*(\d{6})\b/.exec(s); return m ? m[1] + m[2] : ''; }

  function valorTras(seg, max) {
    var l = todosPesos(seg.slice(0, max || 400));
    return l.length ? l[0].v : 0;
  }

  var EXTRAE = {
    /* OTROSÍ: reducción, adición, prórroga y modificación (puede traer varias a la vez) */
    otrosi: function (t) {
      var P = N(t), A = trasDe(P, /\bACUERDAN\b/) || P, x = base(P);
      x.numero = numeroOtrosi(P) || numeroOtrosi(trasDe(P, /PRESENTE\s+OTRO\s*SI/));
      x.fechaDocumento = fechaSuelta(P.slice(0, 800));
      /* qué hace */
      x.adiciona = /\bADICIONA(?:R|DO\s+EL\s+VALOR)\b|\bADICIONAR\b/.test(A);
      x.prorroga = /\bPRORROGA(?:R)\b/.test(A);
      x.reduce = /\bREDUCIR\b|\bREDUCCION\b/.test(A);
      /* valores */
      var ma = /ADICIONAR\b.{0,160}?(?:SUMA\s+DE|EN|POR)\b/.exec(A);
      x.valorAdicion = ma ? valorTras(A.slice(ma.index + ma[0].length), 300) : 0;
      var mr = /REDUCIR\b.{0,200}?(?:SUMA\s+DE|EN)\b/.exec(A);
      x.valorReducido = mr ? valorTras(A.slice(mr.index + mr[0].length), 300) : 0;
      /* 22/12 (WILSON 313) · «con el fin de reducir y ajustar…» sale antes que el valor: se busca el «reducir … en la suma de» */
      var mrs = /REDUCIR\b[^$]{0,220}?SUMA\s+DE\b/.exec(A);
      if (mrs) x.valorReducido = valorTras(A.slice(mrs.index + mrs[0].length), 200) || x.valorReducido;
      var mq = /CLAUSULA\s+QUINTA\W{0,6}(?:[A-Z]\W{0,3})?VALOR\s*:?/.exec(A);
      x.nuevoValor = mq ? valorTras(A.slice(mq.index + mq[0].length), 350) : 0;
      /* plazo y fecha final (del ACUERDAN; el encabezado trae las fechas viejas) */
      var mp = /CLAUSULA\s+SEGUNDA\W{0,6}(?:[A-Z]\W{0,3})?PLAZO\s*:?.{0,80}?PLAZO\s+DE\s+(.{3,90}?)\s*(?:CALENDARIO|CONTADOS|,)/.exec(A);
      x.plazo = mp ? plazo(mp[1]) : null;
      var mpr = /PRORROGA(?:R)?\b.{0,160}?(?:EN|POR)\s+(?:UN\s+TERMINO\s+DE\s+)?((?:[A-Z]+\s*\(?\s*\d{1,2}\s*\)?\s*(?:MES(?:ES)?|DIAS?)(?:\s+Y\s+)?){1,2})/.exec(A);
      x.prorrogaPlazo = mpr ? plazo(mpr[1]) : null;
      var ff = [], re = /(?:FECHA\s+DE\s+TERMINACION|TERMINACION\s+(?:SERA\s+)?EL)\s*(?:EL\s+|SERA\s+EL\s+|ES\s+EL\s+)?(?:DIA\s+)?([^.]{0,60})/g, m;
      while ((m = re.exec(A))) { var f = fecha(m[1]); if (f) ff.push(f); }
      x.fechaFinal = ff.length ? ff[ff.length - 1] : '';
      /* la fecha final de ANTES (la tabla del encabezado, antes del ACUERDAN): de aquí sale el inicio de la prórroga (WILSON 313: 11/11 → 12/11) */
      var cabT = P.slice(0, Math.max(0, P.search(/\bACUERDAN\b/))), mfa = /FECHA\s+DE\s+TERMINACION\W{0,6}(.{0,40})/.exec(cabT);
      x.finAnterior = mfa ? fecha(mfa[1]) : '';
      /* forma de pago */
      var S = trasDe(A, /CLAUSULA\s+SEXTA/) || trasDe(A, /FORMA\s+DE\s+PAGO/);
      var rpg = /\b([A-Z]+\s*\(\s*\d{1,2}\s*\)|\(\s*\d{1,2}\s*\)|[A-Z]+)\s+(?:UNICO\s+)?PAGOS?\b/g, mpg, S6 = S.slice(0, 900);
      x.pagos = 0;
      while (!x.pagos && (mpg = rpg.exec(S6))) { var k = cantidad(mpg[1]); if (k >= 1 && k <= 24) x.pagos = k; }
      var mpi = /PAGOS?\b.{0,120}?(?:VALOR|SUMA)\s+(?:DE\s+)?/.exec(S.slice(0, 700));
      x.valorPago = mpi ? valorTras(S.slice(mpi.index + mpi[0].length), 200) : 0;
      var mu = /(?:ULTIMO|UN\s+ULTIMO)\s+PAGO\b.{0,140}?(?:SUMA|VALOR)\s+(?:DE\s+)?/.exec(S);
      x.ultimoPago = mu ? valorTras(S.slice(mu.index + mu[0].length), 200) : 0;
      /* los pagos del otrosí ("tres de X y un último de Y") */
      if (x.pagos && x.ultimoPago && /\b(?:Y|,)\s*(?:UN\s+)?ULTIMO\s+PAGO/.test(S.slice(0, 900))) {
        var mtr = /\b([A-Z]+\s*\(\s*\d{1,2}\s*\)|\(\s*\d{1,2}\s*\))\s+PAGOS?\s+(?:IGUALES|MENSUALES)/.exec(S.slice(0, 600));
        if (mtr && cantidad(mtr[1]) === x.pagos) x.pagos = x.pagos + 1;   /* "TRES (03) PAGOS iguales … y un último pago" = 4 */
      }
      /* 22/12 · «TRES (3) PAGOS iguales de X»: el último también es de X, si cuadra con el valor del contrato */
      if (!x.ultimoPago && x.pagos && x.valorPago && /PAGOS?\s+IGUALES/.test(S.slice(0, 600)) && x.pagos * x.valorPago === x.nuevoValor) x.ultimoPago = x.valorPago;
      var mcu = /CUATRO\s*\(\s*0?4\s*\)\s*PAGOS|\bPAGOS\b/.exec(S.slice(0, 200));
      void mcu;
      /* CDP / RP de la adición */
      var mc = /(?:CERTIFICADO\s+DE\s+DISPONIBILIDAD\s+PRESUPUESTAL|\bC\.?D\.?P\.?)\s*(?:N[O°º]\.?|NUMERO)?\s*:?\s*(20\d\d\s*-?\s*\d{6})/.exec(A);
      x.cdp = mc ? num10(mc[1]) : '';
      var mrp = /(?:REGISTRO\s+PRESUPUESTAL|\bR\.?P\.?)\s*\(?R?P?\)?\s*(?:N[O°º]\.?|NUMERO)?\s*:?\s*(20\d\d\s*-?\s*\d{6})/.exec(A);
      x.rp = mrp ? num10(mrp[1]) : '';
      /* tramo que baja en una reducción: "reducir el valor adicionado / modificación al Otrosí No. 1" → adición */
      var cons = P.slice(0, Math.max(0, P.search(/\bACUERDAN\b/))) + ' ' + A.slice(0, 1500);
      x.tramoSugerido = x.reduce || x.nuevoValor ? (/VALOR\s+ADICIONADO|VALOR\s+DE\s+LA\s+ADICION|AL\s+OTRO\s*SI\s+N[O°º]?\.?\s*1\b|EXCEDENTE/.test(cons)
        ? (/SEGUNDA\s+ADICION|ADICION\s+N[O°º]\.?\s*2/.test(cons) ? 'ADICION2' : 'ADICION1') : 'PRIMARIO') : '';
      x.hallo = halladas(x, ['numero', 'fechaDocumento', 'nuevoValor', 'valorReducido', 'valorAdicion', 'fechaFinal', 'pagos', 'ultimoPago', 'cdp', 'rp']);
      return x;
    },
    reduccionRegistro: function (t) {
      var P = N(t), x = base(P);
      var mn = /NUMERO\s*:?[^0-9]{0,12}(20\d{8})/.exec(P) || /REGISTRO[^0-9]{0,40}(20\d{8})/.exec(P);
      x.numero = mn ? mn[1] : '';
      x.fechaDocumento = fecha(trasDe(P, /\bFECHA\b/).slice(0, 40)) || fecha(P);
      var mr = /COMPROBANTE\s+AFECTADO\s*:?\s*[A-Z]{0,4}\s*(20\d{8})/.exec(P);
      x.rp = mr ? mr[1] : '';
      /* el PDF de Presupuesto sale con las columnas revueltas: número y RP son los dos de 10 dígitos */
      var diez = (P.match(/\b20\d{8}\b/g) || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
      if (!x.numero) x.numero = diez[0] || '';
      if (!x.rp) x.rp = diez.filter(function (v) { return v !== x.numero; })[0] || '';
      var tt = trasDe(P, /\bTOTAL\b/).slice(0, 80), l = todosPesos(tt);
      x.valorReducido = l.length ? l[l.length - 1].v : 0;
      if (!x.valorReducido) { var mc = /CONTRACREDITO[^0-9]{0,200}?0[.,]00\s+([\d.,]+)/.exec(P); x.valorReducido = mc ? pesos(mc[1]) : 0; }
      x.hallo = halladas(x, ['numero', 'fechaDocumento', 'rp', 'valorReducido', 'contrato']);
      return x;
    },
    cdp: function (t) {
      var P = N(t), x = base(P);
      var mn = /NUMERO\s*:?\s*(20\d{8})/.exec(P); x.numero = mn ? mn[1] : num10(P);
      x.fechaDocumento = fecha(P.slice(P.search(/NUMERO/) >= 0 ? P.search(/NUMERO/) : 0).slice(0, 80));
      var mv = /\bVALOR\b\s*([\d.,]{6,})/.exec(P); x.valor = mv ? pesos(mv[1]) : 0;
      x.hallo = halladas(x, ['numero', 'fechaDocumento', 'valor', 'contrato']);
      return x;
    },
    rp: function (t) { var x = EXTRAE.cdp(t); return x; },
    terminacion: function (t) {
      var P = N(t), x = base(P), m;
      /* hasta cuándo presta servicios (el OCR desordena las columnas: varias pistas, de la más fiable a la menos) */
      var pistas = [
        /NUEVA\s+FECHA\s+DE\s+TERMINACION\W{0,6}(.{0,40})/,
        /EJECUTADO\s+ENTRE\s+EL\s+.{0,40}?\bAL\s+(.{0,40})/,
        /TERMINACION\s+ANTICIPADA[^.]{0,200}?A\s+PARTIR\s+DEL\s+(?:DIA\s+)?(.{0,60})/,
        /PRESTA\s+SUS\s+SERVICIOS\W{0,6}(.{0,40})/
      ];
      for (var i = 0; i < pistas.length && !x.fechaHasta; i++) if ((m = pistas[i].exec(P))) x.fechaHasta = fecha(m[1]);
      m = /DADA\s+EN\s+.{0,60}?A\s+LOS\s+(.{0,80}?20\d\d)/.exec(P);
      x.fechaDocumento = m ? fecha(m[1].replace(/\s+DIAS\s+DEL\s+MES\s+DE\s+/, ' DE ')) : '';
      m = /VALOR\s+(?:TOTAL\s+)?PAGADO(?:\s+AL\s+CONTRATISTA)?\s*\$?\s*([S$]?\s*[\d.,]+)/.exec(P); x.pagado = m ? pesos(m[1]) : 0;
      m = /CAUSADO\s+QUE\s+NO\s+SE\s+HA\s*PAGADO\s*\$?\s*([\d.,]+)/.exec(P); x.causado = m ? pesos(m[1]) : 0;
      m = /SALDO\s+A\s+LIBERAR\s*\$?\s*([\d.,]+)/.exec(P) || /LIBERAR\s+LA\s+SUMA.{0,160}?\(\s*\$\s*([\d.,]+)/.exec(P) || /SALDO\s+A\s+FAVOR\s+DEL\s+MUNICIPIO\W{0,8}\$?\s*([\d.,]+)/.exec(P);
      x.liberar = m ? pesos(m[1]) : 0;
      m = /VALOR\s+DEL\s+CONTRATO\s*\$?\s*([\d.,]{6,})/.exec(P); x.valorContrato = m ? pesos(m[1]) : 0;
      m = /UNA\s+VEZ\s+SE\s+CANCELE\s+EL\s+VALOR.{0,140}?\(\s*\$\s*([\d.,]+)/.exec(P);
      x.ejecutado = m ? pesos(m[1]) : (x.pagado + x.causado);
      x.hallo = halladas(x, ['fechaHasta', 'fechaDocumento', 'ejecutado', 'liberar', 'contrato']);
      return x;
    },
    suspension: function (t) {
      var P = N(t), x = base(P), m;
      m = /SUSPEN[A-Z]*\b.{0,200}?(?:A\s+PARTIR\s+DE(?:L)?|DESDE\s+EL)\s+(?:DIA\s+)?(.{0,50})/.exec(P); x.desde = m ? fecha(m[1]) : '';
      m = /(?:HASTA\s+EL|REINICIA[A-Z]*\b.{0,80}?(?:EL|A\s+PARTIR\s+DEL))\s+(?:DIA\s+)?(.{0,50})/.exec(trasDe(P, /SUSPEN/)); x.hasta = m ? fecha(m[1]) : '';
      m = /(?:POR|DURANTE)\s+(?:EL\s+)?(?:TERMINO|PLAZO|PERIODO)\s+DE\s+((?:[A-Z]+\s*\(?\s*\d{1,3}\s*\)?\s*(?:MES(?:ES)?|DIAS?)(?:\s+(?:CALENDARIO\s+)?Y\s+)?){1,2})/.exec(P);
      x.plazo = m ? plazo(m[1]) : null;
      x.fechaDocumento = (function () { var d = /DADA\s+EN\s+.{0,60}?A\s+LOS\s+(.{0,80}?20\d\d)/.exec(P); return d ? fecha(d[1].replace(/\s+DIAS\s+DEL\s+MES\s+DE\s+/, ' DE ')) : ''; })();
      x.hallo = halladas(x, ['desde', 'hasta', 'plazo', 'contrato']);
      return x;
    },
    reinicio: function (t) {
      var P = N(t), x = base(P), m;
      m = /REINICI[A-Z]*\b.{0,160}?(?:A\s+PARTIR\s+DEL|EL\s+DIA|EL)\s+(.{0,50})/.exec(P); x.reinicio = m ? fecha(m[1]) : '';
      m = /NUEVA\s+FECHA\s+DE\s+TERMINACION\W{0,8}(.{0,50})/.exec(P); x.fechaFinal = m ? fecha(m[1]) : '';
      x.hallo = halladas(x, ['reinicio', 'fechaFinal', 'contrato']);
      return x;
    },
    cesion: function (t) {
      var P = N(t), x = base(P), m;
      var ced = trasDe(P, /\bCEDENTE\b/).slice(0, 400), ces = trasDe(P, /\bCESIONARIO\b/).slice(0, 400);
      var dce = documentos(ced), dcs = documentos(ces);
      x.cedente = { documento: dce[0] || '', nombre: (/(?:CEDENTE\s*:?\s*|\bSENOR(?:A)?\s+)([A-ZÑ ]{6,60}?)\s+(?:IDENTIFICAD|C\.?\s*C)/.exec(ced) || [])[1] || '' };
      x.cesionario = { documento: dcs[0] || '', nombre: (/(?:CESIONARIO\s*:?\s*|\bSENOR(?:A)?\s+)([A-ZÑ ]{6,60}?)\s+(?:IDENTIFICAD|C\.?\s*C)/.exec(ces) || [])[1] || '' };
      m = /([A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,})/.exec(ces); x.cesionario.correo = m ? m[1].toLowerCase() : '';
      m = /(?:VALOR\s+(?:A\s+CEDER|CEDIDO|DE\s+LA\s+CESION)|SALDO\s+(?:POR\s+EJECUTAR|A\s+CEDER))\W{0,10}\$?\s*([\d.,]{6,})/.exec(P); x.valorCedido = m ? pesos(m[1]) : 0;
      m = /(?:A\s+PARTIR\s+DEL|FECHA\s+DE\s+(?:LA\s+)?CESION\s*:?)\s*(?:DIA\s+)?(.{0,50})/.exec(P); x.fechaCesion = m ? fecha(m[1]) : '';
      x.hallo = halladas(x, ['contrato', 'fechaCesion', 'valorCedido']);
      if (x.cedente.documento) x.hallo.cedente = true;
      if (x.cesionario.documento) x.hallo.cesionario = true;
      return x;
    }
  };
  function base(P) { return { contrato: contratoDe(P), vigencia: vigenciaDe(P), documentos: documentos(P), nombre: nombreDe(P) }; }
  function halladas(x, ks) { var h = {}; ks.forEach(function (k) { if (x[k]) h[k] = true; }); return h; }

  /** 22/12/2026 (caso WILSON 313) · TODAS las fechas de terminación que se leen, con su página: la vista las ofrece
      para escoger. pgs: [{ n, texto }]. → [{ f:'11/12/2026', pag:3, que:'otrosí' }] (la del otrosí primero) */
  function fechasFin(pgs, x) {
    var out = [], ya = {};
    x = x || {};
    (pgs || []).forEach(function (pg) {
      var P = N(pg.texto || ''), re = /(?:TERMINACION|FINALIZACION|FINALIZA(?:RA)?|VENCE(?:RA)?|HASTA\s+EL)\b\W{0,6}([^.]{0,70})/g, m;
      while ((m = re.exec(P))) {
        var f = fecha(m[1]);
        if (!f || ya[f]) continue;
        ya[f] = 1;
        out.push({ f: f, pag: pg.n || 0, que: f === x.fechaFinal ? 'otrosí' : (f === x.finAnterior ? 'terminación anterior' : 'en el documento') });
      }
    });
    if (x.fechaFinal && !ya[x.fechaFinal]) out.push({ f: x.fechaFinal, pag: 0, que: 'otrosí' });
    return out.sort(function (a, b) { return (b.que === 'otrosí') - (a.que === 'otrosí'); });
  }
  /** La fecha final que da el plazo («TRES (3) MESES» desde el 12/09/2026 → 11/12/2026: el último día cuenta). */
  function finPorPlazo(inicio, pl) {
    var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(inicio || ''));
    if (!m || !pl || !(pl.meses || pl.dias)) return '';
    var y = +m[3], mes = +m[2] - 1 + (pl.meses || 0), tope = new Date(y, mes + 1, 0).getDate();
    var d = new Date(y, mes, Math.min(+m[1], tope) + (pl.dias || 0) - 1);
    return dos(d.getDate()) + '/' + dos(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  function extraer(tipo, texto) {
    var f = EXTRAE[tipo];
    var x = f ? f(String(texto || '').replace(/\r/g, '')) : base(N(texto));
    x.tipo = tipo;
    return x;
  }

  /* ---------------- freno contra el contrato ----------------
     c: { contrato:'353', documento:'11306803', vigencia:2026, nombre, valorFinal, rp, cdp }
     La CÉDULA y el N° de contrato deciden; el nombre nunca frena (WILLSON / WILSON). */
  function validar(x, c) {
    var frena = [], avisos = [];
    c = c || {};
    var nc = String(c.contrato || '').replace(/\D/g, ''), dc = String(c.documento || '').replace(/\D/g, '');
    if (x.contrato && nc && +x.contrato !== +nc) frena.push('Este documento es del contrato ' + (+x.contrato) + ', no del ' + (+nc) + '.');
    var docs = (x.documentos || []).concat(x.cedente && x.cedente.documento ? [x.cedente.documento] : []);
    if (dc && docs.length && docs.indexOf(dc) < 0 && !docs.some(function (d) { return d.slice(0, 9) === dc.slice(0, 9) && dc.length >= 9; })) {
      if (x.tipo === 'cesion' && x.cedente && x.cedente.documento && x.cedente.documento !== dc) frena.push('El cedente del documento (' + x.cedente.documento + ') no es el titular del contrato (' + dc + ').');
      else if (x.tipo !== 'cesion') frena.push('La cédula del documento (' + docs.join(', ') + ') no es la del contratista (' + dc + ').');
    }
    if (x.vigencia && c.vigencia && +x.vigencia !== +c.vigencia) avisos.push('El documento habla de un contrato de ' + x.vigencia + ' y este es de ' + c.vigencia + '.');
    if (x.rp && c.rp && x.tipo === 'reduccionRegistro' && String(c.rp).replace(/\D/g, '') !== x.rp) avisos.push('La reducción afecta el RP ' + x.rp + ' y el contrato tiene el RP ' + c.rp + '.');
    if (!x.contrato && !docs.length) avisos.push('No se encontró en el documento ni el N° de contrato ni la cédula: revísalo antes de guardar.');
    /* cuentas que no cuadran */
    if (x.tipo === 'otrosi' && x.valorReducido && x.nuevoValor && c.valorFinal && c.valorFinal - x.valorReducido !== x.nuevoValor)
      avisos.push('El otrosí no cuadra por ' + Math.abs(c.valorFinal - x.valorReducido - x.nuevoValor).toLocaleString('es-CO') + ' $: hoy vale ' + (+c.valorFinal).toLocaleString('es-CO') +
        ', reduce ' + x.valorReducido.toLocaleString('es-CO') + ' y deja ' + x.nuevoValor.toLocaleString('es-CO') + '. Manda el valor de la cláusula quinta.');
    if (x.tipo === 'terminacion' && x.ejecutado && x.liberar && x.valorContrato && x.ejecutado + x.liberar !== x.valorContrato)
      avisos.push('En el acta, ejecutado + saldo a liberar no da el valor del contrato.');
    return { frena: frena, avisos: avisos };
  }

  /* ---------------- leer y partir (navegador) ---------------- */

  /** El texto de cada página (pdf.js del kit del clausulado). Las páginas sin texto se marcan para el OCR del CORE. */
  function paginas(fuente) {
    var cl = raiz.KIT && raiz.KIT.clausulado;
    if (!cl) return Promise.reject(new Error('Falta kit/clausulado.js'));
    var bytesP = (fuente && typeof fuente.arrayBuffer === 'function') ? fuente.arrayBuffer() : Promise.resolve(fuente);
    return Promise.all([cl.pdfjs(), bytesP]).then(function (r) {
      var datos = r[1] instanceof Uint8Array ? r[1] : new Uint8Array(r[1]);
      return r[0].getDocument({ data: datos.slice(0), isEvalSupported: false }).promise;
    }).then(function (doc) {
      var n = Math.min(doc.numPages, 60), ps = [];
      for (var p = 1; p <= n; p++) ps.push(doc.getPage(p).then(function (pg) { return pg.getTextContent(); }));
      return Promise.all(ps).then(function (tc) {
        try { doc.destroy(); } catch (e) {}
        return tc.map(function (c, i) {
          var s = cl.unirPedazos ? cl.unirPedazos(c.items) : c.items.map(function (it) { return it.str + (it.hasEOL ? '\n' : (/\s$/.test(it.str) ? '' : ' ')); }).join('');
          s = s.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n');
          return { n: i + 1, texto: s, sinTexto: s.replace(/\s/g, '').length < 80 };
        });
      });
    });
  }

  var cargandoLib = null;
  function pdfLib() {
    if (raiz.PDFLib) return Promise.resolve(raiz.PDFLib);
    if (cargandoLib) return cargandoLib;
    cargandoLib = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = PDFLIB_URL; s.async = true;
      s.onload = function () { raiz.PDFLib ? res(raiz.PDFLib) : rej(new Error('pdf-lib no quedó cargado')); };
      s.onerror = function () { cargandoLib = null; rej(new Error('No se pudo bajar el armador de PDF. Revisa la conexión.')); };
      document.head.appendChild(s);
    });
    return cargandoLib;
  }
  /** Un PDF por pieza (las páginas de cada pieza, en su orden). */
  function partir(bytes, piezas) {
    return pdfLib().then(function (L) {
      return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (orig) {
        return piezas.reduce(function (cad, pz) {
          return cad.then(function (out) {
            return L.PDFDocument.create().then(function (nuevo) {
              return nuevo.copyPages(orig, pz.paginas.map(function (n) { return n - 1; })).then(function (cop) {
                cop.forEach(function (p) { nuevo.addPage(p); });
                return nuevo.save();
              }).then(function (b) { out.push({ pieza: pz, bytes: b }); return out; });
            });
          });
        }, Promise.resolve([]));
      });
    });
  }

  var API = { paginas: paginas, clasificar: clasificar, agrupar: agrupar, extraer: extraer, validar: validar, partir: partir,
    sumar: sumar, fechasFin: fechasFin, finPorPlazo: finPorPlazo, TIPOS: TIPOS, tipo: function (k) { return POR_K[k] || POR_K.otros; },
    _: { pesos: pesos, fecha: fecha, plazo: plazo, documentos: documentos, N: N } };
  if (raiz.KIT) raiz.KIT.novedades = API;
  raiz.KIT_NOVEDADES = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
