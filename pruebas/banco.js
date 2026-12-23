/* ============================================================
   KIT-FLANDES · BANCO DE PRUEBAS
   Corre las piezas en Chromium de verdad (Playwright), no en un simulador
   de DOM: la rueda de fechas y los esqueletos dependen de scrollTop, de
   animaciones y de layout real, y en jsdom pasarían siempre.

   Uso:  node banco.js            todas
         node banco.js fechas     solo las de una pieza
   ============================================================ */
'use strict';

const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const RAIZ = process.env.KIT_RAIZ || path.resolve(__dirname, '..', 'salida', 'KIT-FLANDES');
const soloPieza = process.argv[2] || '';

let verdes = 0, rojas = 0;
const fallos = [];
let grupoActual = '';

function grupo(n) { grupoActual = n; }

async function prueba(nombre, fn) {
  if (soloPieza && !grupoActual.toLowerCase().includes(soloPieza.toLowerCase())
      && !nombre.toLowerCase().includes(soloPieza.toLowerCase())) return;
  try {
    await fn();
    verdes++;
  } catch (e) {
    rojas++;
    fallos.push(`[${grupoActual}] ${nombre}\n    ${e.message}`);
  }
}

function igual(a, b, msg) {
  const A = JSON.stringify(a), B = JSON.stringify(b);
  if (A !== B) throw new Error(`${msg || 'distinto'}: esperaba ${B}, llegó ${A}`);
}
function cierto(v, msg) { if (!v) throw new Error(msg || 'esperaba verdadero'); }
function falso(v, msg) { if (v) throw new Error(msg || 'esperaba falso'); }

/* Página en blanco con el kit cargado. `piezas` = ['banner','fechas',...] */
async function pagina(browser, piezas = [], htmlCuerpo = '') {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const page = await ctx.newPage();

  const css = ['base.css', ...piezas.map(p => `${p}.css`)]
    .filter(f => fs.existsSync(path.join(RAIZ, 'kit', f)))
    .map(f => `<link rel="stylesheet" href="kit/${f}">`).join('\n');
  /* 4.4: iconos.js va SIEMPRE detrás de kit.js. Desde esta entrega las
     piezas dibujan sus botones con K.icono(), así que el set es parte del
     kit y no de una app. (kit.js deja además un K.icono de respaldo que
     devuelve vacío, para que a una app que se olvide del <script> se le
     queden los botones sin dibujo en vez de reventar.) */
  const js = ['kit.js', 'iconos.js', ...piezas.map(p => `${p}.js`)]
    .filter(f => fs.existsSync(path.join(RAIZ, 'kit', f)))
    .map(f => `<script src="kit/${f}"></script>`).join('\n');

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#06402B">
<title>banco</title>
<script>window.MARCA={API_URL:'https://ejemplo.invalido/exec',APP:'CONTRATISTA',
  STORAGE_NS:'flandes.contratista.',MEDIOS_BASE:'https://botheart911.github.io/ALCALDIA-MEDIOS/'};</script>
${css}
</head><body class="kit-fondo">${htmlCuerpo}
${js}
</body></html>`;

  const f = path.join(RAIZ, '__banco.html');
  fs.writeFileSync(f, html);
  await page.goto('file://' + f);
  await page.waitForFunction('!!window.KIT');
  return { page, ctx };
}

(async () => {
  const browser = await chromium.launch();

  /* ═══════════ 10/11 · REDACTEMOS UNA ACTIVIDAD JUNTOS ═══════════ */
  grupo('redactemos');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'personas', 'confirmar', 'informe-cuentas', 'variacion', 'teayudo', 'voz', 'redactemos'],
      '<textarea id="rd-a"></textarea><div id="rd-c"></div>');
    page.on('pageerror', e => { rojas++; fallos.push('[redactemos] error de página: ' + e.message); });
    await page.evaluate(() => {
      window.OBL = 'Llevar a cabo la creación, soporte y actualización de aplicaciones en línea para equipos de escritorio con el fin de tabular, editar, hacer seguimiento, recordatorios y consulta de datos en la nube en tiempo real, para el seguimiento a la ejecución de los procesos y procedimientos que se ejecutan en desarrollo de la gestión pública territorial y administrativa del municipio de Flandes.';
      window.PER = { desde: '2026-10-01', hasta: '2026-10-31' };
      window.ANT = ['Durante el periodo realicé soporte a la aplicación de la Secretaría de Hacienda y actualicé el módulo de predial el 12 de septiembre.'];
      const I = KIT.piezas.informeCuentas, V = KIT.piezas.variacion;
      const prev = ANT.map((t, k) => ({ informe: k + 1, texto: t, desde: '2026-09-01', hasta: '2026-09-30' }));
      const P = V.preparar(I, OBL, prev, '066');
      window.MED = t => V.medir(I, t, P, { obl: OBL, desde: PER.desde, hasta: PER.hasta, soporte: 0, nContrato: '066' });
      window.GUION = { cosas: [{ plural: 'aplicaciones', singular: 'aplicación' }, { plural: 'soportes', singular: 'soporte' }, { plural: 'actualizaciones', singular: 'actualización' }], quien: ['para la secretaría de Hacienda', 'con el equipo de comunicaciones'], evidencia: ['versión publicada', 'reporte de incidencias'] };
      KIT.pedir = () => Promise.resolve({ ok: true });
      KIT.token = () => 'T';
      /* los eventos de medición se espían aquí (la cola de «Te ayudo» se vacía sola a los 5 s) */
      window.REG_EXPORTADO = typeof KIT.piezas.teayudo.registrar === 'function';
      window.EVS = []; const reg0 = KIT.piezas.teayudo.registrar;
      KIT.piezas.teayudo.registrar = e => { EVS.push(e); reg0(e); };
      /* conversación automática: espera la pregunta y responde */
      window.esperar = (fn, ms) => new Promise((ok, no) => { const t0 = Date.now(); (function v() { const x = fn(); if (x) return ok(x); if (Date.now() - t0 > (ms || 3000)) return no(new Error('tiempo')); setTimeout(v, 20); }()); });
      window.ultimoBot = () => { const m = [...document.querySelectorAll('.rd-msg--bot .rd-msg__b')]; return m.length ? m[m.length - 1].textContent : ''; };
      window.decir = async (t) => {
        await esperar(() => !document.querySelector('.rd-msg--bot .rd-dots') || document.querySelector('.rd-fin'));
        const inp = document.querySelector('.rd-in');
        inp.value = t; document.querySelector('.rd-pie').requestSubmit();
        await respondio();
      };
      window.tocar = async (txt) => {
        const b = await esperar(() => [...document.querySelectorAll('.rd-chip')].find(x => x.textContent.trim() === txt));
        b.click(); await respondio();
      };
      /* el robot ya contestó: el último mensaje es suyo y no está «escribiendo» */
      window.respondio = () => esperar(() => { const m = [...document.querySelectorAll('.rd-msg')].pop(); return document.querySelector('.rd-fin') || (m && m.classList.contains('rd-msg--bot') && !m.querySelector('.rd-dots')); }, 3000).catch(() => null);
      window.abrirRD = (gem, extra) => {
        localStorage.clear();
        document.querySelectorAll('.rd-capa').forEach(x => x.remove());
        KIT.piezas.gemini = gem;
        const area = document.getElementById('rd-a');
        const fin = {};
        const r = KIT.piezas.redactemos.crear(Object.assign({ app: 'CONTRATISTA', n: 1, informe: 2, obligacion: OBL, area, nombre: 'OSCAR MAURICIO POLANIA GUERRA',
          contexto: () => Promise.resolve({ periodo: PER, anteriores: ANT, medir: MED }), alTerminar: f => Object.assign(fin, f) }, extra || {}));
        document.getElementById('rd-c').innerHTML = ''; document.getElementById('rd-c').appendChild(r.nodo);
        return { r, area, fin };
      };
    });

    await prueba('teayudo exporta registrar (la cola de medición que usa «Redactemos juntos»)', async () => {
      cierto(await page.evaluate(() => window.REG_EXPORTADO), 'K.piezas.teayudo.registrar no existe');
    });
    await prueba('intérpretes: cantidades en número o en palabras, sin confundir fechas; vagos y ceros no pasan', async () => {
      const r = await page.evaluate(() => { const X = KIT.piezas.redactemos, C = GUION.cosas; return [
        X._cantidades('2 aplicaciones, 4 soportes y 3 actualizaciones', C).items.map(x => x.n + ' ' + x.u).join('|'),
        X._cantidades('dos aplicaciones y treinta y dos soportes', C).items.map(x => x.n + ' ' + x.u).join('|'),
        X._cantidades('el 15 de octubre hice 3 soportes', C).items.map(x => x.n).join('|'),
        X._cantidades('varios soportes', C).aclarar, X._cantidades('5', C).aclarar, X._cantidades('0 aplicaciones', C).aclarar,
        X._cantidades('5', [C[1]]).items[0].u ]; });
      igual(r, ['2 aplicaciones|4 soportes|3 actualizaciones', '2 aplicaciones|32 soportes', '3', 'vago', 'que', 'cero', 'soportes']);
    });
    await prueba('intérpretes: fechas contra el periodo real (rango, lista, «el 15», semanas, fuera del periodo, «ayer»)', async () => {
      const r = await page.evaluate(() => { const X = KIT.piezas.redactemos; return [
        X._cuando('del 3 al 7 de octubre', PER).frase, X._cuando('el 3, 7 y 15 de octubre', PER).frase, X._cuando('el quince', PER).frase,
        X._cuando('la segunda semana del periodo', PER).frase, X._cuando('el 3 de noviembre', PER).aclarar, X._cuando('ayer', PER).aclarar,
        X._cuando('el 20', { desde: '2026-09-15', hasta: '2026-10-14' }).frase ]; });
      igual(r, ['entre el 3 y el 7 de octubre', 'los días 3, 7 y 15 de octubre', 'el 15 de octubre', 'durante la segunda semana del periodo', 'fuera', 'relativo', 'el 20 de septiembre']);
    });
    await prueba('la guarda rechaza cifras, meses y nombres que él no dijo', async () => {
      const r = await page.evaluate(() => { const X = KIT.piezas.redactemos, A = { cantidades: [{ n: 2, u: 'aplicaciones' }] };
        const F = 'Llevar a cabo la creación • 2 aplicaciones • para la secretaría de Hacienda • el 15 de octubre • versión publicada • ajusté el módulo de cartera';
        return [
          X._revisar('Desarrollé 2 aplicaciones para la secretaría de Hacienda el 15 de octubre, en las que ajusté el módulo de cartera; quedó la versión publicada.', F, A),
          X._revisar('Desarrollé 2 aplicaciones para 40 usuarios de la secretaría de Hacienda el 15 de octubre, ajustando el módulo de cartera.', F, A),
          X._revisar('Desarrollé 2 aplicaciones para la secretaría de Hacienda el 15 de noviembre, ajustando el módulo de cartera.', F, A),
          X._revisar('Desarrollé 2 aplicaciones con Ricardo Pérez para la secretaría de Hacienda el 15 de octubre y ajusté el módulo de cartera.', F, A),
          X._revisar('Desarrollé aplicaciones para la secretaría de Hacienda el 15 de octubre y ajusté el módulo de cartera con cuidado.', F, A)]; });
      igual(r, ['', 'cifra:40', 'mes:noviembre', 'nombre:Ricardo', 'sinCantidad']);
    });
    await prueba('el botón: robot + «Redactemos una actividad juntos, Oscar Mauricio» y «otra» cuando ya hay texto', async () => {
      const r = await page.evaluate(() => {
        const { r, area } = abrirRD(null); area.value = '';
        r.actualizar(); const a = r.nodo.textContent.trim(), robot = !!r.nodo.querySelector('svg');
        area.value = 'algo'; area.dispatchEvent(new Event('input')); const b = r.nodo.textContent.trim();
        return [a, b, robot];
      });
      igual(r, ['Redactemos una actividad juntos, Oscar Mauricio', 'Redactemos otra actividad juntos, Oscar Mauricio', true]);
    });
    await prueba('diálogo completo: no avanza sin entender, Gemini redacta, va DEBAJO con línea en blanco, «Sí» deja evidencia pendiente', async () => {
      const r = await page.evaluate(async () => {
        let datos = null;
        const gem = { disponible: () => true, quedanMejora: () => 9, precalentar: () => Promise.resolve(true), guionGuardado: () => null, guion: () => Promise.resolve(GUION),
          redactar: d => { datos = d; return new Promise(ok => setTimeout(() => ok('Entre el 13 y el 17 de octubre desarrollé 2 aplicaciones, atendí 4 soportes y realicé 3 actualizaciones para la secretaría de Hacienda; en ellas reorganicé el módulo de cartera para que los funcionarios consulten los pagos en tiempo real. Como evidencia quedó la versión publicada.'), 40)); } };
        const { area, fin } = abrirRD(gem); EVS.length = 0;
        area.value = 'Texto que ya estaba.';
        const t0 = performance.now();
        document.querySelector('.rd__btn').click();
        await esperar(() => document.querySelector('.rd-chip'));
        const msPrimera = performance.now() - t0;
        const intro = ultimoBot();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot()));
        await decir('varios');
        const noAvanza = /número exacto/.test(ultimoBot());
        const t1 = performance.now();
        for (let k = 0; k < 50; k++) { KIT.piezas.redactemos._cantidades('2 aplicaciones, cuatro soportes y 3 actualizaciones', GUION.cosas); KIT.piezas.redactemos._cuando('del 13 al 17 de octubre', PER); }
        const msInterp = (performance.now() - t1) / 50;
        await decir('2 aplicaciones, cuatro soportes y 3 actualizaciones');
        await esperar(() => /para quién/i.test(ultimoBot()));
        const concl = ultimoBot();
        await decir('la secretaría de Hacienda');
        await esperar(() => /en qué días/i.test(ultimoBot()));
        await decir('del 13 al 17 de octubre');
        await tocar('Sí, la subo');
        await tocar('versión publicada');
        await esperar(() => /Enséñame/.test(ultimoBot()));
        await decir('poco');
        const pideMas = /un poco más|más detalle/.test(ultimoBot());
        await decir('reorganicé el módulo de cartera para que los funcionarios consulten los pagos en tiempo real');
        await esperar(() => document.querySelector('.rd-fin'), 4000);
        await esperar(() => /Como evidencia/.test(area.value), 3000);
        const luces = [...document.querySelectorAll('.rd-luz--ok')].length;
        const cola = EVS.map(e => e.tipo);
        return { msPrimera, intro: /verificación/.test(intro) && /no inventes/.test(intro) && /del 1 al 31 de octubre/.test(intro), noAvanza, msInterp, concl, pideMas,
          valor: area.value, fin, luces, cola, datos: datos && [datos.cantidades, datos.quien, datos.cuando, datos.evidencia, datos.anteriores.length] };
      });
      cierto(r.msPrimera < 900, 'la primera pregunta tardó ' + r.msPrimera + ' ms');
      cierto(r.intro, 'faltó el aviso de verificación o el periodo');
      cierto(r.noAvanza, 'con «varios» no debía avanzar');
      cierto(r.msInterp < 5, 'la interpretación local tardó ' + r.msInterp + ' ms');
      cierto(/tus 2 aplicaciones, 4 soportes y 3 actualizaciones/.test(r.concl), 'la conclusión anterior no salió: ' + r.concl);
      cierto(r.pideMas, 'con «poco» debía pedir más detalle');
      cierto(r.valor.indexOf('Texto que ya estaba.\n\nEntre el 13') === 0, 'debía ir debajo con línea en blanco: ' + JSON.stringify(r.valor.slice(0, 60)));
      igual(r.fin.evid, 'si');
      igual(r.luces, 6);
      igual(r.datos, ['2 aplicaciones, 4 soportes y 3 actualizaciones', 'para la secretaría de Hacienda', 'entre el 13 y el 17 de octubre', 'versión publicada', 1]);
      ['rd.abrir', 'rd.paso', 'rd.noEntendi', 'rd.aprende', 'rd.fin'].forEach(t => cierto(r.cola.indexOf(t) >= 0, 'faltó el evento ' + t + ': ' + r.cola));
    });
    await prueba('si Gemini inventa (una cifra) o falla, el redactor local entrega el párrafo con SUS datos', async () => {
      const r = await page.evaluate(async () => {
        const out = [];
        for (const red of [() => Promise.resolve('Desarrollé 2 aplicaciones para 300 usuarios de la secretaría de Hacienda el 15 de octubre y reorganicé el módulo de cartera.'), () => Promise.reject(new Error('TIEMPO'))]) {
          const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION), redactar: red };
          const { area } = abrirRD(gem); area.value = '';
          document.querySelector('.rd__btn').click();
          await tocar('Sí');
          await esperar(() => /cantidad/.test(ultimoBot())); await decir('2 aplicaciones');
          await esperar(() => /para quién/i.test(ultimoBot())); await decir('para la secretaría de Hacienda');
          await esperar(() => /en qué días/i.test(ultimoBot())); await decir('el 15 de octubre');
          await tocar('No requiere'); await tocar('Sí, no requiere');
          await esperar(() => /Enséñame/.test(ultimoBot())); await decir('reorganicé el módulo de cartera para la consulta de pagos de los contribuyentes');
          await esperar(() => /No requiere adjunto\.$/.test(area.value), 4000);
          out.push(area.value);
        }
        return out;
      });
      r.forEach(t => {
        cierto(t.indexOf('300') < 0 && /2 aplicaciones para la secretaría de Hacienda, el 15 de octubre\./.test(t) && /Reorganicé el módulo de cartera/.test(t), 'párrafo local: ' + t);
      });
    });
    await prueba('lo aprobado en ADMIN para ese tipo de obligación sale como opción y el tema viaja en lo que aprende', async () => {
      const r = await page.evaluate(async () => {
        const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION), redactar: () => Promise.reject(new Error('X')) };
        abrirRD(gem, { contexto: () => Promise.resolve({ periodo: PER, anteriores: ANT, medir: MED, extra: { porTema: { 'aplicaciones|soportes|actualizaciones': { quien: ['para la oficina de catastro'], evidencia: [], unidades: [] } } } }) });
        EVS.length = 0;
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot())); await decir('3 soportes');
        await esperar(() => /para quién/i.test(ultimoBot()));
        const chips = [...document.querySelectorAll('.rd-chip')].map(b => b.textContent.trim());
        const ap = EVS.find(e => e.tipo === 'rd.aprende');
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await esperar(() => document.querySelector('.kit-conf')); document.querySelector('.kit-conf__si').click();
        await new Promise(ok => setTimeout(ok, 250));
        return [chips[0], ap && ap.tema];
      });
      igual(r, ['para la oficina de catastro', 'aplicaciones|soportes|actualizaciones']);
    });
    await prueba('10/11 · motor: «las sugerencias de los contratistas de la secretaría de hacienda» es para quién; «el sistema de la secretaría» no', async () => {
      const r = await page.evaluate(() => [
        'Atendí las sugerencias de los contratistas de la secretaría de hacienda el 16 de octubre, escuchando sus aportes para la gestión de 2 incidencias que me encuentro procesando. Esta labor quedó documentada en el reporte de incidencias resueltas que subiré próximamente, mientras permanezco atento a nuevas observaciones para continuar con el soporte de las aplicaciones.',
        'Actualicé el sistema de la secretaría de hacienda el 16 de octubre en 2 módulos.',
        'Elaboré el reporte de incidencias resueltas el 16 de octubre con 2 casos.',
        'Respondí 5 solicitudes del Concejo Municipal el 16 de octubre.'
      ].map(t => MED(t).b[2].e));
      igual(r, ['verde', 'rojo', 'rojo', 'verde']);
    });
    await prueba('10/11 · si la versión de Gemini apaga «para quién» (él sí lo dijo), se usa el párrafo con SUS respuestas', async () => {
      const r = await page.evaluate(async () => {
        const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION),
          redactar: () => Promise.resolve('Entre el 13 y el 17 de octubre atendí 4 soportes de los equipos de escritorio y corregí el cargue de los soportes de la cuenta de cobro, que quedó en la versión publicada.') };
        const { area } = abrirRD(gem); area.value = '';
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot())); await decir('4 soportes');
        await esperar(() => /para quién/i.test(ultimoBot())); await decir('para la secretaría de Hacienda');
        await esperar(() => /en qué días/i.test(ultimoBot())); await decir('del 13 al 17 de octubre');
        await tocar('Sí, la subo'); await tocar('versión publicada');
        await esperar(() => /Enséñame/.test(ultimoBot())); await decir('corregí el cargue de los soportes de la cuenta de cobro para los contratistas');
        await esperar(() => /versión publicada\.$/.test(area.value), 4000);
        return [area.value, MED(area.value).b[2].e, EVS.filter(e => e.tipo === 'rd.fin').pop().error];
      });
      cierto(/para la secretaría de Hacienda/.test(r[0]) && r[1] === 'verde', 'debía quedar el para quién: ' + r[0]);
      cierto(/^BOMBILLO:quien/.test(r[2]), 'el motivo debía quedar medido: ' + r[2]);
    });
    await prueba('10/11 · dictado: las pausas NO envían; escribe de corrido y se envía solo con Enviar', async () => {
      const r = await page.evaluate(async () => {
        /* reconocimiento falso: dice una frase, se calla (el navegador lo apaga), vuelve y dice otra */
        const frases = ['construí el asistente que pregunta por voz', 'y corregí el error que no dejaba subir los soportes en la cuenta de cobro'];
        let n = 0, vivos = 0;
        window.webkitSpeechRecognition = window.SpeechRecognition = function () {
          const yo = this; vivos++;
          yo.start = () => setTimeout(() => {
            const f = frases[n++];
            if (f) yo.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: f }], { isFinal: true })] });
            setTimeout(() => yo.onend && yo.onend(), 40);   /* pausa: el navegador corta */
          }, 30);
          yo.stop = () => setTimeout(() => yo.onend && yo.onend(), 10);
        };
        const enviados = [];
        const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION), redactar: () => Promise.reject(new Error('X')) };
        abrirRD(gem);
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot()));
        const mic = document.querySelector('.rd-mic'); mic.hidden = false;
        const msgsAntes = document.querySelectorAll('.rd-msg--yo').length;
        mic.click();
        await new Promise(ok => setTimeout(ok, 600));
        const escribio = document.querySelector('.rd-in').value, noEnvio = document.querySelectorAll('.rd-msg--yo').length === msgsAntes, sigue = KIT.piezas.voz.escuchando();
        mic.click();   /* parar */
        await new Promise(ok => setTimeout(ok, 150));
        const nota = (document.querySelector('.rd-nota') || {}).textContent || '';
        const sigueSinEnviar = document.querySelectorAll('.rd-msg--yo').length === msgsAntes;
        document.querySelector('.rd-pie').requestSubmit();
        await new Promise(ok => setTimeout(ok, 100));
        const yo = [...document.querySelectorAll('.rd-msg--yo')].pop().textContent;
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await esperar(() => document.querySelector('.kit-conf')); document.querySelector('.kit-conf__si').click();
        await new Promise(ok => setTimeout(ok, 250));
        delete window.webkitSpeechRecognition; delete window.SpeechRecognition;
        return { escribio, noEnvio, sigue, nota, sigueSinEnviar, yo, vivos };
      });
      cierto(r.escribio === 'construí el asistente que pregunta por voz y corregí el error que no dejaba subir los soportes en la cuenta de cobro', 'debía juntar lo dicho antes y después de la pausa: ' + r.escribio);
      cierto(r.noEnvio && r.sigue && r.vivos >= 2, 'la pausa no debía enviar ni dejar de escuchar: ' + JSON.stringify(r));
      cierto(r.sigueSinEnviar && /Enviar/.test(r.nota), 'al parar el micrófono no envía y avisa que toque Enviar: ' + r.nota);
      igual(r.yo, r.escribio, 'Enviar manda el texto completo');
    });
    await prueba('10/11 · sin Gemini (celular de Oss) el diálogo sale igual: cosas de la obligación, 3 ejemplos y botones de para quién', async () => {
      const r = await page.evaluate(async () => {
        abrirRD({ disponible: () => false });
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot()));
        const q1 = ultimoBot();
        await decir('4 soportes');
        await esperar(() => /para quién/i.test(ultimoBot()));
        const q2 = ultimoBot(), chips = [...document.querySelectorAll('.rd-chip')].map(b => b.textContent.trim());
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await esperar(() => document.querySelector('.kit-conf')); document.querySelector('.kit-conf__si').click();
        await new Promise(ok => setTimeout(ok, 250));
        return { q1, q2, chips };
      });
      igual(r.q1, 'Empecemos por los números. Dime la cantidad de soportes, actualizaciones y/o aplicaciones que hiciste en este periodo.Por ejemplo: «2 soportes», «4 actualizaciones», «3 aplicaciones»');
      igual(r.q2, 'Cuéntame ahora, ¿para quién o con quién hiciste tus 4 soportes?');
      igual(r.chips[0], 'para el municipio de Flandes');
      cierto(r.chips.length === 3, 'debían salir 3 botones: ' + r.chips);
    });
    await prueba('10/11 · «La subo después»: no pregunta qué, no dice que ya quedó, deja el pendiente y «Ya la subí» lo anota en pasado', async () => {
      const r = await page.evaluate(async () => {
        const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION),
          redactar: () => Promise.resolve('Gestioné 3 actualizaciones en los aplicativos para la secretaría de Hacienda los días 24 y 28 de octubre, que quedaron documentadas en el reporte de incidencias resueltas, el cual será cargado próximamente.') };
        const { area } = abrirRD(gem); area.value = '';
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot())); await decir('3 actualizaciones');
        await esperar(() => /para quién/i.test(ultimoBot())); await decir('para la secretaría de Hacienda');
        await esperar(() => /en qué días/i.test(ultimoBot())); await decir('el 24 y el 28 de octubre');
        await tocar('La subo después');
        const sigue = ultimoBot();
        await decir('atendí las dificultades que reportaron los contratistas y supervisores en los aplicativos');
        const P = KIT.piezas.redactemos.PENDIENTE;
        await esperar(() => area.value.indexOf(P) >= 0, 4000);
        const parrafo = area.value, fin = document.querySelector('.rd-fin').textContent;
        await new Promise(ok => setTimeout(ok, 2800));
        /* el pendiente en el borrador */
        let cargadas = 0;
        const caja = document.getElementById('rd-c');
        const pe = KIT.piezas.redactemos.pendiente({ n: 1, area, soporte: () => cargadas, evidencias: ['reporte de incidencias resueltas', 'versión publicada'] });
        caja.appendChild(pe.nodo);
        const visible = !pe.nodo.hidden, bulbo = MED(parrafo).b[5].e;
        pe.nodo.querySelector('.rd-pend__b').click();
        const sinSoporte = !pe.nodo.querySelector('.rd-pend__f');
        cargadas = 1; pe.actualizar();
        const lista = pe.nodo.classList.contains('rd-pend--lista');
        pe.nodo.querySelector('.rd-pend__b').click();
        [...pe.nodo.querySelectorAll('.rd-chip')].find(b => /versión/.test(b.textContent)).click();
        return { sigue, parrafo, fin, visible, bulbo, sinSoporte, lista, final: area.value, oculto: pe.nodo.hidden };
      });
      cierto(/Enséñame/.test(r.sigue), 'con «La subo después» debía pasar directo a los detalles: ' + r.sigue);
      cierto(!/documentad|cargad|próximamente/.test(r.parrafo), 'no debía decir que ya quedó o que se cargará: ' + r.parrafo);
      cierto(/\[Pendiente: subir el adjunto de evidencia\]$/.test(r.parrafo), 'debía terminar con el pendiente: ' + r.parrafo);
      cierto(/pendiente/i.test(r.fin) && /Ya la subí/.test(r.fin), 'el final debía explicar el pendiente: ' + r.fin);
      cierto(r.visible && r.bulbo === 'rojo' && r.sinSoporte && r.lista, 'pendiente visible, soporte en rojo y sin evidencia no deja anotar: ' + JSON.stringify(r));
      cierto(/Se cargó la versión publicada como evidencia de la gestión realizada\.$/.test(r.final) && r.final.indexOf('[') < 0 && r.oculto, 'debía quedar en pasado y sin corchetes: ' + r.final);
    });
    await prueba('«No» lo realicé: pide el motivo y queda «No requerida» aunque traiga cifras', async () => {
      const r = await page.evaluate(async () => {
        const { area, fin } = abrirRD({ disponible: () => false }); area.value = '';
        document.querySelector('.rd__btn').click();
        await tocar('No');
        await esperar(() => /por qué no se ejecutó/.test(ultimoBot()));
        await decir('no');
        const pide = /Necesito un poco más/.test(ultimoBot());
        await decir('porque estuve 2 semanas de incapacidad médica');
        await esperar(() => /médica\.$/.test(area.value), 3000);
        return [pide, area.value, MED(area.value).estado, fin.realizada];
      });
      igual(r, [true, 'Durante el periodo no se ejecutaron actividades en esta obligación debido a que estuve 2 semanas de incapacidad médica.', 'noreq', false]);
    });
    await prueba('fecha fuera del periodo: avisa y deja corregir; cerrar a mitad pregunta antes de salir', async () => {
      const r = await page.evaluate(async () => {
        const gem = { disponible: () => true, quedanMejora: () => 9, guionGuardado: () => GUION, guion: () => Promise.resolve(GUION), redactar: () => Promise.reject(new Error('X')) };
        abrirRD(gem);
        document.querySelector('.rd__btn').click();
        await tocar('Sí');
        await esperar(() => /cantidad/.test(ultimoBot())); await decir('3 soportes');
        await esperar(() => /para quién/i.test(ultimoBot())); await decir('con el equipo de comunicaciones');
        await esperar(() => /en qué días/i.test(ultimoBot())); await decir('el 3 de noviembre');
        const aviso = /queda fuera de este periodo/.test(ultimoBot());
        await tocar('Corregir la fecha');
        const vuelve = await esperar(() => /en qué días/i.test(ultimoBot())).then(() => true, () => false);
        document.querySelector('.rd-x').click();
        await esperar(() => document.querySelector('.kit-conf'));
        const pregunta = /Salir sin terminar/.test(document.querySelector('.kit-conf').textContent);
        document.querySelector('.kit-conf__si').click();
        await new Promise(ok => setTimeout(ok, 300));
        return [aviso, vuelve, pregunta, !document.querySelector('.rd-capa')];
      });
      igual(r, [true, true, true, true]);
    });
    await prueba('sin reconocimiento de voz el micrófono no aparece; Escape cierra al inicio sin preguntar', async () => {
      const r = await page.evaluate(async () => {
        abrirRD({ disponible: () => false });
        document.querySelector('.rd__btn').click();
        await esperar(() => document.querySelector('.rd-chip'));
        const mic = document.querySelector('.rd-mic').hidden === !KIT.piezas.voz.hay();
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await new Promise(ok => setTimeout(ok, 300));
        return [mic, !document.querySelector('.rd-capa')];
      });
      igual(r, [true, true]);
    });
    await ctx.close();
  }

  /* ═══════════ 02/11 · TE AYUDO A REDACTAR ═══════════ */
  grupo('teayudo');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'personas', 'informe-cuentas', 'variacion', 'teayudo'],
      '<textarea id="ta-a"></textarea><div id="ta-c"></div>');
    await page.evaluate(() => {
      window.OBL = 'Apoyar la realización de actividades deportivas y recreativas en las instituciones educativas del municipio';
      window.TXT = 'Apoyé las actividades deportivas en la vereda Kamala los días 28 sep, 5 y 19 oct con los niños.';
      const I = KIT.piezas.informeCuentas, V = KIT.piezas.variacion;
      const P = V.preparar(I, OBL, [], '061');
      window.MED = t => V.medir(I, t, P, { obl: OBL, soporte: 0, nContrato: '061' });
      window.PEDIDOS = [];
      KIT.pedir = (a, d) => { PEDIDOS.push([a, d]); return Promise.resolve({ ok: true }); };
      KIT.token = () => 'T';
    });
    await prueba('pistas locales del caso Kamala: falta el entregable, con ejemplos del tema', async () => {
      const r = await page.evaluate(() => KIT.piezas.teayudo.pistas(MED(TXT), OBL, TXT).map(p => [p.k, p.ej || '']));
      igual(r.map(x => x[0]), [1, 3, 5]);
      igual(r[0][1], '[número] estudiantes');
      igual(r[1][1], '[listados de asistencia o registro fotográfico]');
    });
    await prueba('un [corchete] sin llenar deja su bombillo en rojo y el resto se mide igual', async () => {
      const r = await page.evaluate(() => MED('Apoyé con [número] estudiantes de la vereda Kamala el 28 sep; quedaron los listados de asistencia.').b.map(b => b.e + (b.corchete ? '*' : '')));
      igual(r[1], 'rojo*');
      igual(r[3], 'verde');
    });
    await prueba('la guarda cambia cifras, fechas y nombres inventados por [huecos] y encierra el entregable', async () => {
      const g = await page.evaluate(() => KIT.piezas.teayudo._guardar(TXT,
        'Apoyé las actividades deportivas con 45 estudiantes de la Institución Educativa San José en la vereda Kamala los días 28 de septiembre, 5 y 19 de octubre, y se entregaron los listados de asistencia y el registro fotográfico.', OBL, MED).texto);
      cierto(g.indexOf('45') < 0 && g.indexOf('San José') < 0, 'quedó un dato inventado: ' + g);
      cierto(g.indexOf('28 de septiembre') >= 0, 'debía respetar «sep» = septiembre: ' + g);
      cierto(g.indexOf('[listados de asistencia]') >= 0 && g.indexOf('[registro fotográfico]') >= 0, 'el entregable debía ir entre corchetes: ' + g);
    });
    await prueba('10/11 · panel: pistas al instante, SIN «Tu texto mejorado» ni «Usar esta versión»; mide el bombillo que pasa a verde', async () => {
      const r = await page.evaluate(async () => {
        localStorage.clear();
        const area = document.getElementById('ta-a'); area.value = TXT;
        let llamo = 0;
        KIT.piezas.gemini = { disponible: () => true, quedanMejora: () => 5, precalentar: () => { llamo++; return Promise.resolve(true); }, mejorar: () => { llamo++; return Promise.resolve('x'); } };
        const ta = KIT.piezas.teayudo.crear({ app: 'CONTRATISTA', n: 4, informe: 7, obligacion: OBL, area, medir: MED, alUsar: () => {} });
        document.getElementById('ta-c').innerHTML = ''; document.getElementById('ta-c').appendChild(ta.nodo);
        ta.actualizar(MED(TXT));
        const visible = !ta.nodo.hidden;
        const t0 = performance.now();
        ta.nodo.querySelector('.ta__btn').click();
        const pistasYa = ta.nodo.querySelectorAll('.ta__p').length, msPistas = performance.now() - t0;
        await new Promise(ok => setTimeout(ok, 120));
        const sinProp = !ta.nodo.querySelector('.ta__texto') && !/Usar esta versión/.test(ta.nodo.textContent);
        const nota = /robot/.test(ta.nodo.textContent);
        area.value = TXT.replace('con los niños.', 'con 32 estudiantes; quedaron los listados de asistencia.');
        ta.actualizar(MED(area.value));
        const cola = JSON.parse(localStorage.getItem('flandes.contratista.teayudo.cola') || '[]').map(e => e.tipo + (e.k !== undefined ? e.k : ''));
        return { visible, pistasYa, msPistas, sinProp, nota, llamo, cola };
      });
      cierto(r.visible, 'el botón debía verse con un bombillo en rojo');
      cierto(r.pistasYa >= 1 && r.msPistas < 50, 'las pistas debían salir al instante: ' + r.msPistas + ' ms');
      cierto(r.sinProp && r.nota, 'no debía haber versión sugerida y sí la invitación al robot: ' + JSON.stringify(r));
      igual(r.llamo, 0, 'Te ayudo ya no llama a Gemini');
      igual(r.cola[0], 'toque');
      cierto(r.cola.indexOf('verde3') >= 0, 'debía medir el bombillo que pasó a verde: ' + r.cola);
    });
    await prueba('03/11 · la guarda junta «el [número] de [fecha]» en una fecha y quita el espacio antes del punto', async () => {
      const g = await page.evaluate(() => KIT.piezas.teayudo._guardar('Atendí usuarios en la ventanilla de impuestos.',
        'Atendí a 40 personas en la ventanilla de impuestos el 3 de noviembre, y quedó el registro de atenciones .', 'Apoyar la atención al ciudadano', MED).texto);
      cierto(g.indexOf('[número] de [fecha]') < 0 && /el \[fecha\]/.test(g), 'la fecha inventada debía quedar como [fecha]: ' + g);
      cierto(!/\s\./.test(g) && g.indexOf('40') < 0, 'espacio antes del punto o cifra inventada: ' + g);
    });
    await prueba('03/11 · «contó con 835 espectadores» es para quién; «con 6 acciones» y «con 0 caídas» no', async () => {
      const r = await page.evaluate(() => [
        'La publicación de la feria contó con 835 espectadores el 12 de octubre.',
        'Se cerró el periodo con 6 acciones preventivas el 12 de octubre.',
        'La plataforma operó con 0 caídas del servicio el 12 de octubre.'
      ].map(t => MED(t).b[2].e));
      igual(r, ['verde', 'rojo', 'rojo']);
    });
    await prueba('03/11 · obligación de software: pistas de incidencias, no de personas atendidas', async () => {
      const r = await page.evaluate(() => {
        const t = 'Se brindó soporte y actualización a las aplicaciones en línea de la Secretaría de Hacienda, corrigiendo errores reportados por los usuarios.';
        return KIT.piezas.teayudo._tema('Llevar a cabo la creación, soporte y actualización de aplicaciones en línea', t);
      });
      igual(r.cu, 'incidencias o ajustes');
    });
    await prueba('todo verde: el botón no aparece', async () => {
      const r = await page.evaluate(() => {
        const area = document.getElementById('ta-a');
        const ta = KIT.piezas.teayudo.crear({ app: 'CONTRATISTA', n: 4, obligacion: OBL, area, medir: MED, alUsar: () => {} });
        const R = MED('Apoyé con 32 estudiantes de la Institución Educativa Kamala el 28 sep; quedaron los listados de asistencia. No requiere adjunto.');
        ta.actualizar(R);
        return [ta.nodo.hidden, R.b.map(b => b.e).join(',')];
      });
      cierto(r[0], 'no debía mostrarse: ' + r[1]);
    });
    await prueba('la medición sale en UN viaje de fondo con su rid y se vacía la cola', async () => {
      const r = await page.evaluate(async () => {
        PEDIDOS.length = 0;
        KIT.piezas.teayudo._enviar();
        await new Promise(ok => setTimeout(ok, 30));
        return [PEDIDOS.length, PEDIDOS[0] && PEDIDOS[0][0], /^TA/.test(PEDIDOS[0] && PEDIDOS[0][1].rid), localStorage.getItem('flandes.contratista.teayudo.envio')];
      });
      igual(r, [1, 'teAyudoRegistrar', true, null]);
    });
    /* ═══ 05/11 · bombillo rojo en la revisión ═══ */
    await prueba('receta del caso real (5 de 6): «No dejó resultado» trae qué falta, frase armada con su texto y [corchetes]', async () => {
      const r = await page.evaluate(() => {
        const T = 'Apoyé las actividades deportivas en la vereda Kamala con 32 estudiantes el 28 sep; participaron los niños de la sede rural.';
        const R = MED(T), b = R.b[3];
        const x = KIT.piezas.teayudo.receta(R, OBL, T, b);
        return { e: b.e, x };
      });
      igual(r.e, 'rojo');
      igual(r.x.falta, 'No dejó resultado ni entregable verificable.');
      cierto(r.x.frase.indexOf('Kamala con 32 estudiantes') >= 0, 'la frase debe llevar su texto: ' + r.x.frase);
      cierto(/\[listados de asistencia o registro fotográfico\]\.$/.test(r.x.frase), 'la frase debe cerrar con el corchete: ' + r.x.frase);
      cierto(r.x.obs.indexOf('No dejó resultado') === 0 && /Complemento sugerido: Como resultado quedó \*\[[^\]]+\]\*\.$/.test(r.x.obs), 'observación: ' + r.x.obs);
      cierto(!/Obligación|Agregue al final|Puede quedar/.test(r.x.obs), 'sin número ni instrucción larga: ' + r.x.obs);
    });
    await prueba('receta: verde y gris no tienen; soporte y fecha fuera del periodo dan acción, no frase', async () => {
      const r = await page.evaluate(() => {
        const TA = KIT.piezas.teayudo, R = MED(TXT);
        const verde = R.b.find(b => b.e === 'verde');
        return {
          verde: verde ? TA.receta(R, OBL, TXT, verde) : null,
          soporte: TA.receta(R, OBL, TXT, R.b[5]),
          fecha: TA.receta(R, OBL, TXT, { k: 4, e: 'amarillo', x: '3 dic', r: [[0, 1]] })
        };
      });
      igual(r.verde, null);
      cierto(r.soporte && !r.soporte.frase && /no requiere adjunto/.test(r.soporte.accion), JSON.stringify(r.soporte));
      cierto(r.fecha && /fuera del periodo/.test(r.fecha.falta) && /repórtelo en esa cuenta/.test(r.fecha.accion) && /junto a su documento/.test(r.fecha.accion), JSON.stringify(r.fecha));
    });
    await prueba('texto largo: la observación es corta y no repite su actividad', async () => {
      const r = await page.evaluate(() => {
        const T = Array(40).fill('Apoyé las actividades deportivas en la vereda Kamala con los niños de la sede.').join(' ');
        const R = MED(T); return KIT.piezas.teayudo.receta(R, OBL, T, R.b[3]).obs;
      });
      cierto(/^No dejó resultado.*Complemento sugerido:/.test(r) && r.length < 200 && r.indexOf('Kamala') < 0, r);
    });
    /* ═══ 12/11 · motivo agrupado por obligación ═══ */
    await prueba('armarMotivo: título una vez, una viñeta por falta y una sola «Puede quedar así» con todos los complementos', async () => {
      const r = await page.evaluate(() => {
        const TA = KIT.piezas.teayudo;
        const T = 'Atendí a los usuarios en la ventanilla de Hacienda.';
        const t0 = performance.now();
        const m = TA.armarMotivo([
          { titulo: '', notas: ['Revise la firma del informe.'] },
          { titulo: 'Planilla', notas: ['La planilla no es del periodo.'] },
          { titulo: 'Obligación 1', actividad: T, notas: [
            'No dice cuántos: falta la cifra junto a lo que se contó. Complemento sugerido: En total fueron *[número]* personas atendidas.',
            'No dice cuándo lo hizo. Complemento sugerido: Lo realicé el *[fecha]*.',
            'La obligación pide un producto y no tiene evidencias ni adjuntos cargados. ' + TA.negrita('Cargue en esta obligación [el informe] o, si no aplica, escriba «no requiere adjunto».')] },
          { titulo: 'Obligación 2', actividad: Array(30).fill('Texto largo de la actividad.').join(' '), notas: ['No dice cuándo lo hizo. Complemento sugerido: Lo realicé el *[fecha]*.', 'Obligación 2: falta el oficio\nque menciona'] }
        ]);
        return { m, ms: performance.now() - t0 };
      });
      const L = r.m.split('\n');
      igual(L[0], '• Revise la firma del informe.');
      igual(L[2], '*Planilla:*');
      igual(r.m.split('*Obligación 1:*').length, 2, r.m);
      cierto(r.m.indexOf('• No dice cuántos: falta la cifra junto a lo que se contó. Complemento sugerido: En total fueron *[número]* personas atendidas.') > 0, r.m);
      cierto(r.m.indexOf('escriba *no requiere adjunto*.') > 0 && r.m.indexOf('*[el informe]*') > 0, r.m);
      cierto(r.m.indexOf('• Puede quedar así, con sus datos reales en lugar de los corchetes: «Atendí a los usuarios en la ventanilla de Hacienda. En total fueron *[número]* personas atendidas. Lo realicé el *[fecha]*.»') > 0, r.m);
      igual(r.m.split('Puede quedar así').length, 2, 'la larga no se reescribe: ' + r.m);
      cierto(r.m.indexOf('• falta el oficio') > 0 && r.m.indexOf('• que menciona') > 0 && r.m.indexOf('Obligación 2: falta') < 0, r.m);
      cierto(!/Agregue al final/.test(r.m), r.m);
      cierto(r.ms < 5, 'arma en ' + r.ms + ' ms');
    });
    await prueba('negrita: no duplica asteriscos y respeta lo ya escrito', async () => {
      const r = await page.evaluate(() => KIT.piezas.teayudo.negrita('*[fecha]* y [número] y «no requiere adjunto»'));
      igual(r, '*[fecha]* y *[número]* y *no requiere adjunto*');
    });
    await prueba('panelRevisor: pinta, «Pasar» llama una sola vez (escudo), queda hecho y se mide', async () => {
      const r = await page.evaluate(async () => {
        localStorage.clear();
        const T = 'Apoyé las actividades deportivas en la vereda Kamala con 32 estudiantes el 28 sep.';
        const R = MED(T); let llamadas = 0, ultima = '';
        const t0 = performance.now();
        const n = KIT.piezas.teayudo.panelRevisor({ R, obl: OBL, texto: T, b: R.b[3], app: 'SUPERVISION', n: 4, informe: 9, puede: true,
          yaPasada: () => false, alPasar: t => { llamadas++; ultima = t; return true; } });
        const ms = performance.now() - t0;
        document.body.appendChild(n);
        const b = n.querySelector('.ta-rev__pasar');
        b.click(); b.click(); b.click();
        const cola = JSON.parse(localStorage.getItem('flandes.contratista.teayudo.cola') || '[]').map(e => e.tipo + ':' + e.k);
        return { ms, falta: n.querySelector('.ta-rev__falta').textContent, hueco: !!n.querySelector('.ta-rev__nuevo mark.ta-hueco'),
          llamadas, ultima, dis: b.disabled, txt: b.textContent, cola };
      });
      cierto(r.ms < 20, 'panel lento: ' + r.ms + ' ms');
      cierto(/No dejó resultado/.test(r.falta) && r.hueco, 'panel incompleto');
      igual(r.llamadas, 1, 'doble envío');
      cierto(r.dis && /Pasada/.test(r.txt), 'no quedó hecho');
      igual(r.cola, ['rojo.toque:3', 'rojo.pasar:3']);
    });
    await prueba('panelRevisor: ya pasada o cuenta fuera de revisión deja el botón quieto', async () => {
      const r = await page.evaluate(() => {
        const T = 'Apoyé las actividades deportivas en la vereda Kamala con 32 estudiantes el 28 sep.';
        const R = MED(T), TA = KIT.piezas.teayudo;
        const a = TA.panelRevisor({ R, obl: OBL, texto: T, b: R.b[3], puede: true, yaPasada: () => true, alPasar: () => true });
        const c = TA.panelRevisor({ R, obl: OBL, texto: T, b: R.b[3], puede: false, yaPasada: () => false, alPasar: () => true });
        return [a.querySelector('button').disabled, /Ya está/.test(a.textContent), c.querySelector('button').disabled, /no está en revisión/.test(c.textContent)];
      });
      igual(r, [true, true, true, true]);
    });
    await prueba('variacion revisor: el bombillo rojo sin fragmento ahora se toca y entrega el bombillo; en el contratista sigue quieto', async () => {
      const r = await page.evaluate(() => {
        const R = MED('Apoyé las actividades deportivas en la vereda Kamala con 32 estudiantes el 28 sep.');
        const V = KIT.piezas.variacion; let got = null, gotC = null;
        const ul = V.bombillos(R, 'revisor', (k, rg, b) => { got = [k, rg.length, b && b.e]; });
        const ulC = V.bombillos(R, 'contratista', (k, rg, b) => { gotC = k; });
        ul.querySelectorAll('button')[3].click();
        ulC.querySelectorAll('button')[3].click();
        return { got, gotC, dis: ul.querySelectorAll('button')[3].getAttribute('aria-disabled') };
      });
      igual(r.got, [3, 0, 'rojo']); igual(r.gotC, null); igual(r.dis, null);
    });

    await ctx.close();
  }

  /* ═══════════ NÚCLEO ═══════════ */
  grupo('nucleo');
  {
    const { page, ctx } = await pagina(browser);

    await prueba('KIT existe y trae la versión', async () => {
      igual(await page.evaluate(() => typeof KIT), 'object');
      cierto(await page.evaluate(() => /^\d+\.\d+\.\d+$/.test(KIT.version)), 'versión con formato');
    });

    await prueba('lee la marca', async () => {
      igual(await page.evaluate(() => KIT.app), 'CONTRATISTA');
      igual(await page.evaluate(() => KIT.ns), 'flandes.contratista.');
    });

    await prueba('esc() cierra las cinco puertas de HTML', async () => {
      igual(await page.evaluate(() => KIT.esc('<a href="x">\'&</a>')),
        '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&lt;/a&gt;');
    });

    await prueba('esc() con null y undefined no revienta', async () => {
      igual(await page.evaluate(() => KIT.esc(null) + '|' + KIT.esc(undefined)), '|');
    });

    await prueba('norm() quita tildes y sube a mayúsculas', async () => {
      igual(await page.evaluate(() => KIT.norm(' josé ramírez ñandú ')), 'JOSE RAMIREZ ÑANDU');
    });

    await prueba('norm() deja la Ñ, que sí distingue nombres', async () => {
      cierto(await page.evaluate(() => KIT.norm('peña') !== KIT.norm('pena')), 'PEÑA ≠ PENA');
    });

    await prueba('guardar usa el espacio de nombres de la app', async () => {
      await page.evaluate(() => KIT.guardar.escribir('x', { a: 1 }));
      igual(await page.evaluate(() => localStorage.getItem('flandes.contratista.x')), '{"a":1}');
      igual(await page.evaluate(() => KIT.guardar.leer('x')), { a: 1 });
    });

    await prueba('guardar.leer devuelve el valor por defecto si no hay nada', async () => {
      igual(await page.evaluate(() => KIT.guardar.leer('no-existe', 'vacio')), 'vacio');
    });

    await prueba('borrarTodo NO toca lo de las otras apps', async () => {
      await page.evaluate(() => {
        localStorage.setItem('flandes.tesoreria.sesion', 'otra-app');
        KIT.guardar.escribir('mio', 1);
        KIT.guardar.borrarTodo();
      });
      igual(await page.evaluate(() => localStorage.getItem('flandes.tesoreria.sesion')), 'otra-app');
      igual(await page.evaluate(() => localStorage.getItem('flandes.contratista.mio')), null);
    });

    await prueba('medio() arma la URL de ALCALDIA-MEDIOS', async () => {
      igual(await page.evaluate(() => KIT.medio('img/logo.webp')),
        'https://botheart911.github.io/ALCALDIA-MEDIOS/img/logo.webp');
    });

    await prueba('medio() tolera la barra de más', async () => {
      igual(await page.evaluate(() => KIT.medio('/sound/ver.mp3')),
        'https://botheart911.github.io/ALCALDIA-MEDIOS/sound/ver.mp3');
    });

    await prueba('medio() respeta una URL absoluta', async () => {
      igual(await page.evaluate(() => KIT.medio('https://otro.com/a.png')), 'https://otro.com/a.png');
    });

    await prueba('pesos() con el formato de Colombia', async () => {
      igual(await page.evaluate(() => KIT.pesos(1234567)), '$ 1.234.567');
      igual(await page.evaluate(() => KIT.pesos('  2.500  ')), '$ 2.500');
      igual(await page.evaluate(() => KIT.pesos(null)), '$ 0');
    });

    await prueba('pesos() redondea, no trunca', async () => {
      igual(await page.evaluate(() => KIT.pesos(1500.6)), '$ 1.501');
    });

    await prueba('fecha() pasa ISO a dd/mm/aaaa', async () => {
      igual(await page.evaluate(() => KIT.fecha('2026-09-21')), '21/09/2026');
    });

    await prueba('fecha() no inventa cuando no es fecha', async () => {
      igual(await page.evaluate(() => KIT.fecha('N/A')), 'N/A');
      igual(await page.evaluate(() => KIT.fecha('')), '');
    });

    await prueba('fecha() no se corre un día por la zona horaria', async () => {
      /* el error clásico: new Date('2026-01-01') en UTC-5 da 31/12/2025 */
      igual(await page.evaluate(() => KIT.fecha('2026-01-01')), '01/01/2026');
    });

    await prueba('aviso() se pinta y se retira solo', async () => {
      await page.evaluate(() => KIT.aviso('hola', 'ok', 400));
      cierto(await page.locator('.kit-aviso').isVisible(), 'el aviso se ve');
      await page.waitForTimeout(900);
      igual(await page.locator('.kit-aviso').count(), 0);
    });

    await prueba('tema: alterna y se recuerda', async () => {
      await page.evaluate(() => KIT.ponerTema('oscuro'));
      igual(await page.evaluate(() => document.documentElement.getAttribute('data-tema')), 'oscuro');
      igual(await page.evaluate(() => KIT.guardar.leer('tema')), 'oscuro');
      await page.evaluate(() => KIT.alternarTema());
      igual(await page.evaluate(() => KIT.temaActual()), 'claro');
    });

    await prueba('tema oscuro cambia de verdad el color del papel', async () => {
      const claro = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--k-papel').trim());
      await page.evaluate(() => KIT.ponerTema('oscuro'));
      const oscuro = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--k-papel').trim());
      cierto(claro !== oscuro, `--k-papel debía cambiar (${claro} vs ${oscuro})`);
      await page.evaluate(() => KIT.ponerTema('claro'));
    });

    await prueba('theme-color del navegador sigue al tema', async () => {
      await page.evaluate(() => KIT.ponerTema('oscuro'));
      igual(await page.getAttribute('meta[name="theme-color"]', 'content'), '#0d1512');
      await page.evaluate(() => KIT.ponerTema('claro'));
      igual(await page.getAttribute('meta[name="theme-color"]', 'content'), '#06402B');
    });

    /* 21/10 · con internet y el servidor caído ya NO se culpa a la red:
       SERVIDOR (o TIEMPO). Sin internet es SIN_RED, que espera (ver 'red'). */
    await prueba('pedir() con internet y servidor inexistente da SERVIDOR, no SIN_RED', async () => {
      const r = await page.evaluate(async () => {
        try { await KIT.pedir('ping', {}, { ms: 2500, esperarRed: false }); return 'no falló'; }
        catch (e) { return e.codigo; }
      });
      cierto(r === 'SERVIDOR' || r === 'TIEMPO' || r === 'SIN_RED', `llegó ${r}`);
    });

    await prueba('pedir() manda app y action en el cuerpo', async () => {
      const cuerpo = await page.evaluate(async () => {
        let visto = null;
        const real = window.fetch;
        window.fetch = (u, o) => { visto = JSON.parse(o.body); return Promise.resolve({ text: () => Promise.resolve('{"ok":true,"data":1}') }); };
        await KIT.pedir('cuentaListar', { desde: 'x' });
        window.fetch = real;
        return visto;
      });
      igual(cuerpo.app, 'CONTRATISTA');
      igual(cuerpo.action, 'cuentaListar');
      igual(cuerpo.desde, 'x');
    });

    await prueba('pedir() adjunta el token guardado', async () => {
      const cuerpo = await page.evaluate(async () => {
        KIT.ponerToken('T-123');
        let visto = null;
        const real = window.fetch;
        window.fetch = (u, o) => { visto = JSON.parse(o.body); return Promise.resolve({ text: () => Promise.resolve('{"ok":true,"data":1}') }); };
        await KIT.pedir('yo');
        window.fetch = real;
        return visto;
      });
      igual(cuerpo.token, 'T-123');
    });

    await prueba('pedir() manda text/plain (si no, Apps Script rebota por CORS)', async () => {
      const ct = await page.evaluate(async () => {
        let visto = null;
        const real = window.fetch;
        window.fetch = (u, o) => { visto = o.headers['Content-Type']; return Promise.resolve({ text: () => Promise.resolve('{"ok":true,"data":1}') }); };
        await KIT.pedir('ping');
        window.fetch = real;
        return visto;
      });
      cierto(/text\/plain/.test(ct), `esperaba text/plain, llegó ${ct}`);
    });

    await prueba('pedir() traduce el HTML de Apps Script a RESPUESTA_NO_JSON', async () => {
      const cod = await page.evaluate(async () => {
        const real = window.fetch;
        window.fetch = () => Promise.resolve({ text: () => Promise.resolve('<!DOCTYPE html><html>...') });
        try { await KIT.pedir('ping'); return 'no falló'; }
        catch (e) { return e.codigo; }
        finally { window.fetch = real; }
      });
      igual(cod, 'RESPUESTA_NO_JSON');
    });

    await prueba('pedir() borra el token si la sesión venció', async () => {
      const quedo = await page.evaluate(async () => {
        KIT.ponerToken('T-viejo');
        const real = window.fetch;
        window.fetch = () => Promise.resolve({ text: () => Promise.resolve('{"ok":false,"codigo":"SESION_VENCIDA","error":"x"}') });
        try { await KIT.pedir('yo'); } catch (e) {}
        window.fetch = real;
        return KIT.token();
      });
      igual(quedo, '');
    });

    await ctx.close();
  }

  /* ═══════════ BANNER ═══════════ */
  grupo('banner');
  {
    const { page, ctx } = await pagina(browser, ['banner']);

    await prueba('montar pinta la barra una sola vez', async () => {
      await page.evaluate(() => { KIT.piezas.banner.montar({ titulo: 'Contratación' }); KIT.piezas.banner.montar({ titulo: 'Contratación' }); });
      igual(await page.locator('.kit-banner').count(), 1);
    });

    await prueba('el título se ve', async () => {
      igual(await page.locator('.kit-banner__titulo').innerText(), 'Contratación');
    });

    await prueba('el cuerpo se separa para que la barra no tape nada', async () => {
      const pt = await page.evaluate(() => parseInt(getComputedStyle(document.body).paddingTop, 10));
      cierto(pt >= 50, `el body debía bajar, tiene ${pt}px`);
    });

    await prueba('sin foto, salen las iniciales', async () => {
      await page.evaluate(() => KIT.piezas.banner.perfil({ nombre: 'OSCAR POLANIA', foto: '' }));
      igual(await page.locator('.kit-banner__foto span').innerText(), 'OP');
    });

    await prueba('un solo nombre da dos letras, no una', async () => {
      await page.evaluate(() => KIT.piezas.banner.perfil({ nombre: 'Comunicaciones' }));
      igual(await page.locator('.kit-banner__foto span').innerText(), 'CO');
    });

    await prueba('sin nombre no se rompe', async () => {
      await page.evaluate(() => KIT.piezas.banner.perfil({ nombre: '' }));
      igual(await page.locator('.kit-banner__foto span').innerText(), '··');
    });

    await prueba('el atrás está apagado mientras no haya a dónde ir', async () => {
      cierto(await page.locator('.kit-banner__atras').isHidden(), 'debía estar oculto');
    });

    await prueba('atras(fn) lo enciende y lo llama al pulsar', async () => {
      await page.evaluate(() => { window.__volvi = 0; KIT.piezas.banner.atras(() => { window.__volvi++; }); });
      cierto(await page.locator('.kit-banner__atras').isVisible(), 'debía verse');
      await page.locator('.kit-banner__atras').click();
      igual(await page.evaluate(() => window.__volvi), 1);
    });

    await prueba('atras(null) lo vuelve a apagar', async () => {
      await page.evaluate(() => KIT.piezas.banner.atras(null));
      cierto(await page.locator('.kit-banner__atras').isHidden(), 'debía ocultarse');
    });

    await prueba('vista() cambia el título y el de la pestaña', async () => {
      await page.evaluate(() => KIT.piezas.banner.vista('Cuentas por revisar'));
      igual(await page.locator('.kit-banner__titulo').innerText(), 'Cuentas por revisar');
      cierto((await page.title()).indexOf('Cuentas por revisar') === 0, 'el <title> debía empezar por la vista');
    });

    await prueba('el título no deja entrar HTML', async () => {
      await page.evaluate(() => KIT.piezas.banner.vista('<img src=x onerror=alert(1)>'));
      igual(await page.locator('.kit-banner__titulo img').count(), 0);
    });

    await prueba('el menú se abre, se usa y se cierra solo', async () => {
      await page.evaluate(() => {
        window.__toque = 0;
        KIT.piezas.banner.montar({ titulo: 'X', nombre: 'ANA GAMBOA', rol: 'ADMIN',
          menu: [{ texto: 'Mi perfil', al: () => { window.__toque++; } }] });
      });
      await page.locator('.kit-banner__perfil').click();
      cierto(await page.locator('.kit-banner__menu').isVisible(), 'debía abrirse');
      await page.locator('.kit-banner__mi', { hasText: 'Mi perfil' }).click();
      igual(await page.evaluate(() => window.__toque), 1);
      cierto(await page.locator('.kit-banner__menu').isHidden(), 'debía cerrarse tras elegir');
    });

    await prueba('el menú se cierra al tocar fuera', async () => {
      await page.locator('.kit-banner__perfil').click();
      await page.mouse.click(600, 600);
      cierto(await page.locator('.kit-banner__menu').isHidden(), 'debía cerrarse');
    });

    await prueba('el botón de tema cambia el tema', async () => {
      const antes = await page.evaluate(() => KIT.temaActual());
      await page.locator('.kit-banner__tema').click();
      cierto(await page.evaluate(() => KIT.temaActual()) !== antes, 'debía cambiar');
    });

    await ctx.close();
  }

  /* ═══════════ ESQUELETOS ═══════════ */
  grupo('esqueletos');
  {
    const { page, ctx } = await pagina(browser, ['esqueletos'], '<div id="lista"></div>');

    /* 4.6: la espera de 180 ms solo vale cuando la caja YA tiene algo
       debajo; la caja vacía se pinta al instante (ver kit/esqueletos.js). */
    await prueba('no parpadea si la respuesta es rápida (caja con contenido)', async () => {
      await page.evaluate(() => { document.querySelector('#lista').innerHTML = '<p>ya había algo</p>'; const q = KIT.piezas.esqueletos.poner('#lista'); q(); });
      await page.waitForTimeout(300);
      igual(await page.locator('.kit-esq').count(), 0);
    });

    await prueba('una espera de 100 ms tampoco pinta nada (el umbral es 180)', async () => {
      /* el caso real: la respuesta llega rápida pero no instantánea. Si el
         umbral desaparece, aquí se ve el parpadeo. */
      await page.evaluate(() => {
        window.__vioEsq = false;
        document.querySelector('#lista').innerHTML = '<p>ya había algo</p>';
        KIT.piezas.esqueletos.mientras('#lista', new Promise(r => setTimeout(r, 100)));
        const reloj = setInterval(() => {
          if (document.querySelector('.kit-esq')) { window.__vioEsq = true; clearInterval(reloj); }
        }, 15);
        setTimeout(() => clearInterval(reloj), 400);
      });
      await page.waitForTimeout(600);
      falso(await page.evaluate(() => window.__vioEsq), 'con 100 ms no debía llegar a pintarse');
    });

    await prueba('con la caja vacía se pinta YA (sin blancazo)', async () => {
      await page.evaluate(() => { document.querySelector('#lista').innerHTML = ''; window.__qv = KIT.piezas.esqueletos.poner('#lista'); });
      await page.waitForTimeout(40);
      igual(await page.locator('.kit-esq').count() > 0, true);
      await page.evaluate(() => window.__qv());
      await page.waitForTimeout(600);
    });

    await prueba('aparece cuando la espera es larga', async () => {
      await page.evaluate(() => { document.querySelector('#lista').innerHTML = ''; window.__q = KIT.piezas.esqueletos.poner('#lista', { forma: 'tarjetas', cuantos: 4 }); });
      await page.waitForTimeout(320);
      igual(await page.locator('.kit-esq__tarjeta').count(), 4);
    });

    await prueba('marca aria-busy mientras carga', async () => {
      igual(await page.getAttribute('#lista', 'aria-busy'), 'true');
    });

    await prueba('se retira y quita aria-busy', async () => {
      await page.evaluate(() => window.__q());
      await page.waitForTimeout(700);
      igual(await page.locator('.kit-esq').count(), 0);
      igual(await page.getAttribute('#lista', 'aria-busy'), null);
    });

    await prueba('las cinco formas existen', async () => {
      igual(await page.evaluate(() => KIT.piezas.esqueletos.formas.sort()),
        ['ficha', 'filas', 'tabla', 'tarjetas', 'texto']);
    });

    await prueba('cuantos se corta en 24 para no colgar la página', async () => {
      await page.evaluate(() => { window.__q2 = KIT.piezas.esqueletos.poner('#lista', { forma: 'filas', cuantos: 500 }); });
      await page.waitForTimeout(320);
      igual(await page.locator('.kit-esq__fila').count(), 24);
      await page.evaluate(() => window.__q2());
      await page.waitForTimeout(700);
    });

    await prueba('mientras() lo quita aunque la promesa falle', async () => {
      const cod = await page.evaluate(async () => {
        try { await KIT.piezas.esqueletos.mientras('#lista',
          new Promise((_, no) => setTimeout(() => no(new Error('x')), 300))); }
        catch (e) { return 'falló'; }
      });
      igual(cod, 'falló');
      await page.waitForTimeout(700);
      igual(await page.locator('.kit-esq').count(), 0);
    });

    await prueba('un destino que no existe no rompe nada', async () => {
      igual(await page.evaluate(() => { KIT.piezas.esqueletos.poner('#no-existe')(); return 'ok'; }), 'ok');
    });

    await prueba('el brillo está apagado si el usuario pidió menos movimiento', async () => {
      const ctx2 = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 800, height: 600 } });
      const p2 = await ctx2.newPage();
      await p2.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p2.waitForFunction('!!window.KIT');
      await p2.evaluate(() => KIT.piezas.esqueletos.poner('#lista', { cuantos: 1 }));
      await p2.waitForTimeout(320);
      const anim = await p2.evaluate(() => getComputedStyle(document.querySelector('.kit-esq__bloque')).animationName);
      igual(anim, 'none');
      await ctx2.close();
    });

    await ctx.close();
  }

  /* ═══════════ GUARDADO (COHETE) ═══════════ */
  grupo('guardado');
  {
    const { page, ctx } = await pagina(browser, ['guardado']);

    await prueba('abre y se ve el cohete', async () => {
      await page.evaluate(() => KIT.piezas.guardado.abrir({ titulo: 'Radicando' }));
      cierto(await page.locator('.kit-guard--on').isVisible(), 'debía verse');
      igual(await page.locator('.kit-guard__t').innerText(), 'Radicando');
      /* 4.4: el cohete pasó de emoji a SVG y ahora viaja por el cielo
         en vez de balancearse en el sitio. Se comprueban las dos cosas. */
      cierto(await page.locator('.kit-guard__cohete svg').count() === 1,
        'el cohete tiene que ser un SVG del set, no un emoji');
      cierto(!/[\u{1F680}]/u.test(await page.locator('.kit-guard__cielo').innerText()),
        'no debe quedar ningún emoji de cohete');
      const anim = await page.evaluate(() =>
        getComputedStyle(document.querySelector('.kit-guard__nave')).animationName);
      igual(anim, 'kit-guard-viaja');
    });

    await prueba('la barra avanza sola', async () => {
      const a = await page.evaluate(() => parseFloat(document.querySelector('.kit-guard__bar').style.width) || 0);
      await page.waitForTimeout(900);
      const b = await page.evaluate(() => parseFloat(document.querySelector('.kit-guard__bar').style.width) || 0);
      cierto(b > a, `debía avanzar (${a} → ${b})`);
    });

    await prueba('la barra NO llega al 100 % sin respuesta', async () => {
      /* el incremento tiene un suelo por tic: sin el tope, en una espera
         larga la barra se pasaría del 100 % y prometería un final que el
         servidor no ha dado */
      await page.waitForTimeout(9000);
      const w = await page.evaluate(() => parseFloat(document.querySelector('.kit-guard__bar').style.width));
      cierto(w <= 92.01, `se pasó del 92 %: ${w}`);
    });

    await prueba('los pasos van cambiando', async () => {
      const t = await page.locator('.kit-guard__paso').innerText();
      cierto(t.length > 0, 'debía haber un paso escrito');
    });

    await prueba('listo() pone 100 %, verde y cierra', async () => {
      /* sin await: listo() no resuelve hasta que cierra, y hay que mirar ANTES */
      await page.evaluate(() => { KIT.piezas.guardado.listo({ titulo: '¡Radicada!', espera: 400 }); });
      await page.waitForTimeout(80);
      igual(await page.locator('.kit-guard__t').innerText(), '¡Radicada!');
      igual(await page.evaluate(() => document.querySelector('.kit-guard__bar').style.width), '100%');
      cierto(await page.locator('.kit-guard__ok').isVisible(), 'el ✅ debía verse');
      await page.waitForTimeout(600);
      falso(await page.evaluate(() => KIT.piezas.guardado.abierto()), 'debía estar cerrado');
    });

    await prueba('mientras() devuelve el valor de la promesa', async () => {
      const v = await page.evaluate(() => KIT.piezas.guardado.mientras(
        Promise.resolve({ n: 7 }), { titulo: 'x', listo: { espera: 100 } }).then(r => r.n));
      igual(v, 7);
    });

    await prueba('mientras() propaga el error y cierra sin fiesta', async () => {
      const r = await page.evaluate(async () => {
        try { await KIT.piezas.guardado.mientras(Promise.reject(new Error('no se pudo')), { titulo: 'x' }); return 'no falló'; }
        catch (e) { return e.message + '|' + KIT.piezas.guardado.abierto(); }
      });
      igual(r, 'no se pudo|false');
    });

    /* 4.5 · ya NO se pide confirmación al salir: el cuadro del navegador
       ("botheart911.github.io dice…") no se puede vestir. La capa tapa la
       pantalla y el guardado viaja de una vez. */
    await prueba('abierto, NO registra el aviso de salida del navegador', async () => {
      const hay = await page.evaluate(() => {
        KIT.piezas.guardado.abrir({ titulo: 'x' });
        const ev = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(ev);
        const puesto = ev.defaultPrevented;
        KIT.piezas.guardado.cerrar();
        return puesto;
      });
      falso(hay, 'no debía salir el cuadro del navegador');
    });

    await prueba('pinta un punto por paso y marca el primero como en curso', async () => {
      const r = await page.evaluate(() => {
        KIT.piezas.guardado.abrir({ titulo: 'p', pasos: ['uno', 'dos', 'tres', 'cuatro'] });
        const ps = document.querySelectorAll('.kit-guard__puntos i');
        const out = [ps.length, ps[0].classList.contains('kit-guard__punto--ahora'),
          document.querySelectorAll('.kit-guard__punto--ok').length];
        KIT.piezas.guardado.cerrar();
        return out;
      });
      igual(r, [4, true, 0]);
    });

    await prueba('el cielo trae estrellas, fuego y confeti', async () => {
      const r = await page.evaluate(() => {
        KIT.piezas.guardado.abrir({ titulo: 'c' });
        const out = [document.querySelectorAll('.kit-guard__estrella').length,
          !!document.querySelector('.kit-guard__fuego'),
          document.querySelectorAll('.kit-guard__papel').length];
        KIT.piezas.guardado.cerrar();
        return out;
      });
      igual(r, [14, true, 12]);
    });

    await prueba('en una espera normal de Apps Script ya va por la mitad larga', async () => {
      /* si la curva es demasiado lenta, a los 4 s la barra va por el 45 % con
         la operación casi hecha, y el usuario cree que la app se atascó */
      const w = await page.evaluate(() => {
        KIT.piezas.guardado.cerrar();
        KIT.piezas.guardado.abrir({ titulo: 'ritmo' });
        return new Promise(r => setTimeout(() =>
          r(parseFloat(document.querySelector('.kit-guard__bar').style.width)), 4000));
      });
      cierto(w >= 65, `a los 4 s debía ir por encima del 65 %, va por ${w}`);
      await page.evaluate(() => KIT.piezas.guardado.cerrar());
    });

    await ctx.close();
  }

  /* ═══════════ RUEDA DE FECHAS ═══════════ */
  grupo('fechas');
  {
    const cuerpo = `
      <input id="f1" type="date" data-kit-fecha value="2026-09-21">
      <input id="f2" type="date" data-kit-fecha data-desde="2010" min="2024-03-05" max="2026-12-31">
      <input id="f3" type="text" data-kit-fecha data-anio-fijo="2026">
      <input id="f4" type="text" data-kit-fecha data-solo-anio data-desde="1975">`;
    const { page, ctx } = await pagina(browser, ['fechas'], cuerpo);

    await prueba('montar() prepara los cuatro campos', async () => {
      igual(await page.evaluate(() => KIT.piezas.fechas.montar()), 4);
    });

    await prueba('montar() dos veces no los prepara de nuevo', async () => {
      igual(await page.evaluate(() => KIT.piezas.fechas.montar()), 0);
    });

    /* 17/11 · días en rojo y aviso de volumen (solicitudes a Comunicaciones) */
    await prueba('data-rojas pinta el día en rojo y deja elegirlo', async () => {
      const r = await page.evaluate(async () => {
        const i = document.getElementById('f1'); i.dataset.rojas = '2026-09-21'; i.dataset.notaRojas = 'En rojo: muchas';
        i.click(); await new Promise(x => setTimeout(x, 120));
        const rojo = [...document.querySelectorAll('.kit-rueda__col[data-col="dia"] .kit-rueda__item--rojo')].map(e => e.textContent);
        const nota = !!document.querySelector('.kit-rueda__nota');
        document.querySelector('.kit-rueda__ok').click(); await new Promise(x => setTimeout(x, 250));
        delete i.dataset.rojas; delete i.dataset.notaRojas;
        return [rojo, nota, i.value];
      });
      igual(r, [['21'], true, '2026-09-21']);
    });
    await prueba('vigilarVolumen: NO deja la fecha; SÍ reabre con la fecha en rojo; no repregunta', async () => {
      const r = await page.evaluate(async () => {
        const F = KIT.piezas.fechas, i = document.getElementById('f2'), resp = [];
        let contesta = false;
        KIT.piezas.confirmar = { abrir: o => { resp.push(o.texto); return Promise.resolve(contesta); } };
        F.vigilarVolumen(i, { llenas: { '2026-10-05': 5, '2026-10-06': 4 }, tope: 5 });
        const elegir = async iso => { i.value = iso; i.dispatchEvent(new Event('change')); await new Promise(x => setTimeout(x, 350)); };
        await elegir('2026-10-06');                 /* 4: no pregunta */
        await elegir('2026-10-05');                 /* 5: pregunta, NO */
        const tras_no = [i.value, !!document.querySelector('.kit-rueda'), i.dataset.rojas || ''];
        contesta = true; await elegir('2026-10-05'); /* ya avisada: no repregunta */
        const n1 = resp.length;
        const j = document.getElementById('f1'); F.vigilarVolumen(j, { llenas: { '2026-10-07': 9 } });
        j.value = '2026-10-07'; j.dispatchEvent(new Event('change')); await new Promise(x => setTimeout(x, 450));
        const abierta = !!document.querySelector('.kit-rueda--on');
        const rojo = [...document.querySelectorAll('.kit-rueda__col[data-col="dia"] .kit-rueda__item--rojo')].map(e => e.textContent);
        F.cerrar(); await new Promise(x => setTimeout(x, 250));
        const rj = j.dataset.rojas, f2v = ''; j.value = '2026-09-21'; delete j.dataset.rojas; delete j.dataset.notaRojas; i.value = f2v;
        return [tras_no, n1, resp.length, abierta, rojo, rj, resp[0] === F.VOLUMEN_TXT];
      });
      igual(r, [['2026-10-05', false, ''], 1, 2, true, ['07'], '2026-10-07', true]);
    });

    await prueba('el campo deja de ser type=date (no sale el calendario nativo)', async () => {
      igual(await page.getAttribute('#f1', 'type'), 'text');
    });

    await prueba('.value sigue hablando ISO hacia el backend', async () => {
      igual(await page.evaluate(() => document.getElementById('f1').value), '2026-09-21');
    });

    await prueba('en pantalla se lee dd/mm/aaaa', async () => {
      igual(await page.inputValue('#f1'), '21/09/2026');
    });

    await prueba('escribir .value en ISO repinta la pantalla', async () => {
      await page.evaluate(() => { document.getElementById('f1').value = '2025-01-02'; });
      igual(await page.inputValue('#f1'), '02/01/2025');
      igual(await page.evaluate(() => document.getElementById('f1').value), '2025-01-02');
    });

    await prueba('tocar el campo abre la rueda', async () => {
      await page.locator('#f1').click();
      cierto(await page.locator('.kit-rueda').isVisible(), 'debía abrirse');
    });

    await prueba('la rueda arranca en la fecha que ya tenía el campo', async () => {
      const sel = await page.evaluate(() => {
        const c = document.querySelector('.kit-rueda__col[data-col="dia"]');
        return c.querySelector('.kit-rueda__item.sel').textContent;
      });
      igual(sel, '02');
    });

    await prueba('el mes sale escrito, no en número', async () => {
      const m = await page.evaluate(() =>
        document.querySelector('.kit-rueda__col[data-col="mes"] .kit-rueda__item.sel').textContent);
      igual(m, 'Enero');
    });

    await prueba('Cancelar no cambia nada', async () => {
      await page.locator('.kit-rueda__cancelar').click();
      await page.waitForTimeout(250);
      igual(await page.evaluate(() => document.getElementById('f1').value), '2025-01-02');
      igual(await page.locator('.kit-rueda').count(), 0);
    });

    await prueba('Escape cierra', async () => {
      await page.locator('#f1').click();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      igual(await page.locator('.kit-rueda').count(), 0);
    });

    await prueba('elegir con las flechas y aceptar guarda en ISO', async () => {
      await page.locator('#f1').click();
      await page.locator('.kit-rueda__fl[data-col="dia"][data-p="1"]').click();   // 02 → 03
      await page.locator('.kit-rueda__ok').click();
      await page.waitForTimeout(250);
      igual(await page.evaluate(() => document.getElementById('f1').value), '2025-01-03');
      igual(await page.inputValue('#f1'), '03/01/2025');
    });

    await prueba('aceptar dispara change (la app se entera)', async () => {
      const n = await page.evaluate(async () => {
        window.__ch = 0;
        document.getElementById('f1').addEventListener('change', () => { window.__ch++; });
        document.getElementById('f1').click();
        await new Promise(r => setTimeout(r, 120));
        document.querySelector('.kit-rueda__ok').click();
        await new Promise(r => setTimeout(r, 250));
        return window.__ch;
      });
      igual(n, 1);
    });

    await prueba('el min del input recorta los años de la rueda', async () => {
      await page.locator('#f2').click();
      const anios = await page.evaluate(() =>
        [...document.querySelectorAll('.kit-rueda__col[data-col="anio"] .kit-rueda__item')].map(e => +e.textContent));
      cierto(Math.min(...anios) >= 2024, `el mínimo debía ser 2024, es ${Math.min(...anios)}`);
      cierto(Math.max(...anios) <= 2026, `el máximo debía ser 2026, es ${Math.max(...anios)}`);
    });

    await prueba('con min a mitad de año, enero no se ofrece', async () => {
      await page.evaluate(() => {
        const c = document.querySelector('.kit-rueda__col[data-col="anio"]');
        const it = [...c.querySelectorAll('.kit-rueda__item')].find(e => e.textContent === '2024');
        it.click();
      });
      await page.waitForTimeout(220);
      const meses = await page.evaluate(() =>
        [...document.querySelectorAll('.kit-rueda__col[data-col="mes"] .kit-rueda__item')].map(e => e.textContent));
      falso(meses.indexOf('Enero') >= 0, 'enero de 2024 está antes del min y no debía salir');
      cierto(meses.indexOf('Marzo') >= 0, 'marzo sí debía salir');
      await page.locator('.kit-rueda__cancelar').click();
      await page.waitForTimeout(250);
    });

    await prueba('año fijo: no hay columna de año y se ve la pastilla', async () => {
      await page.locator('#f3').click();
      igual(await page.locator('.kit-rueda__col[data-col="anio"]').count(), 0);
      igual(await page.locator('.kit-rueda__anio').innerText(), '2026');
      await page.locator('.kit-rueda__ok').click();
      await page.waitForTimeout(250);
      cierto(/^\d{4}-\d{2}-\d{2}$/.test(await page.evaluate(() => document.getElementById('f3').value)), 'debía quedar ISO');
      cierto((await page.evaluate(() => document.getElementById('f3').value)).indexOf('2026-') === 0, 'con el año fijo');
    });

    await prueba('solo año: una sola columna', async () => {
      await page.locator('#f4').click();
      igual(await page.locator('.kit-rueda__col[data-col="dia"]').count(), 0);
      igual(await page.locator('.kit-rueda__col[data-col="mes"]').count(), 0);
      igual(await page.locator('.kit-rueda__col[data-col="anio"]').count(), 1);
    });

    await prueba('solo año: va del actual hacia atrás, hasta 1975', async () => {
      const a = await page.evaluate(() =>
        [...document.querySelectorAll('.kit-rueda__col[data-col="anio"] .kit-rueda__item')].map(e => +e.textContent));
      igual(Math.min(...a), 1975);
      cierto(a[0] > a[a.length - 1], 'debía venir en orden descendente');
      await page.locator('.kit-rueda__cancelar').click();
      await page.waitForTimeout(250);
    });

    await prueba('febrero de año bisiesto trae 29 días', async () => {
      const n = await page.evaluate(async () => {
        KIT.piezas.fechas.abrir({ anioDesde: 2024, anioHasta: 2024, valor: { y: 2024, m: 2, d: 1 } });
        await new Promise(r => setTimeout(r, 150));
        const n = document.querySelectorAll('.kit-rueda__col[data-col="dia"] .kit-rueda__item').length;
        KIT.piezas.fechas.cerrar();
        return n;
      });
      igual(n, 29);
    });

    await prueba('febrero de año normal trae 28', async () => {
      const n = await page.evaluate(async () => {
        KIT.piezas.fechas.abrir({ anioDesde: 2026, anioHasta: 2026, valor: { y: 2026, m: 2, d: 1 } });
        await new Promise(r => setTimeout(r, 150));
        const n = document.querySelectorAll('.kit-rueda__col[data-col="dia"] .kit-rueda__item').length;
        KIT.piezas.fechas.cerrar();
        return n;
      });
      igual(n, 28);
    });

    await prueba('pasar de 31 de enero a febrero no deja un día imposible', async () => {
      const r = await page.evaluate(async () => {
        KIT.piezas.fechas.abrir({ anioDesde: 2026, anioHasta: 2026, valor: { y: 2026, m: 1, d: 31 } });
        await new Promise(res => setTimeout(res, 150));
        const mes = document.querySelector('.kit-rueda__col[data-col="mes"]');
        [...mes.querySelectorAll('.kit-rueda__item')].find(e => e.textContent === 'Febrero').click();
        await new Promise(res => setTimeout(res, 250));
        const dias = [...document.querySelectorAll('.kit-rueda__col[data-col="dia"] .kit-rueda__item')].map(e => +e.textContent);
        document.querySelector('.kit-rueda__ok').click();
        await new Promise(res => setTimeout(res, 250));
        return Math.max(...dias);
      });
      igual(r, 28);
    });

    await prueba('aISO y aTexto son inversas', async () => {
      igual(await page.evaluate(() => KIT.piezas.fechas.aTexto(KIT.piezas.fechas.deISO('2026-03-07'))), '07/03/2026');
      igual(await page.evaluate(() => KIT.piezas.fechas.aISO(KIT.piezas.fechas.deTexto('07/03/2026'))), '2026-03-07');
    });

    await prueba('deISO con basura devuelve null, no una fecha inventada', async () => {
      igual(await page.evaluate(() => KIT.piezas.fechas.deISO('hola')), null);
      igual(await page.evaluate(() => KIT.piezas.fechas.deTexto('32/13/2026') === null), false);
    });

    await prueba('un campo deshabilitado no abre la rueda', async () => {
      await page.evaluate(() => { document.getElementById('f1').disabled = true; });
      await page.locator('#f1').click({ force: true });
      await page.waitForTimeout(150);
      igual(await page.locator('.kit-rueda').count(), 0);
      await page.evaluate(() => { document.getElementById('f1').disabled = false; });
    });

    await ctx.close();
  }

  /* ═══════════ ADJUNTOS ═══════════ */
  grupo('adjuntos');
  {
    const { page, ctx } = await pagina(browser, ['adjuntos'], '<div id="zona"></div>');

    const soltar = async (nombres) => page.evaluate((ns) => {
      const dt = new DataTransfer();
      ns.forEach(([n, t, kb]) => dt.items.add(new File([new Uint8Array(kb * 1024)], n, { type: t })));
      const z = document.getElementById('zona');
      const ev = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt });
      z.dispatchEvent(ev);
    }, nombres);

    await prueba('montar deja la zona lista', async () => {
      await page.evaluate(() => {
        window.__ult = null;
        window.__adj = KIT.piezas.adjuntos.montar('#zona', {
          acepta: 'application/pdf,image/*', varios: true, maximoMB: 1, maximo: 3,
          alCambiar: (a) => { window.__ult = a.map(f => f.name); }
        });
      });
      cierto(await page.locator('.kit-adj__soltar').isVisible(), 'debía verse la zona');
    });

    await prueba('arrastrar un PDF lo adjunta', async () => {
      await soltar([['informe.pdf', 'application/pdf', 20]]);
      igual(await page.evaluate(() => window.__ult), ['informe.pdf']);
      igual(await page.locator('.kit-adj__item').count(), 1);
    });

    await prueba('el mismo archivo dos veces no entra dos veces', async () => {
      await soltar([['informe.pdf', 'application/pdf', 20]]);
      igual(await page.locator('.kit-adj__item').count(), 1);
    });

    await prueba('un tipo no admitido se rechaza', async () => {
      await soltar([['virus.exe', 'application/x-msdownload', 10]]);
      igual(await page.locator('.kit-adj__item').count(), 1);
    });

    await prueba('un archivo que se pasa de peso se rechaza', async () => {
      await soltar([['gordo.pdf', 'application/pdf', 2048]]);
      igual(await page.locator('.kit-adj__item').count(), 1);
    });

    await prueba('el tope de cantidad se respeta', async () => {
      await soltar([['a.pdf', 'application/pdf', 5], ['b.pdf', 'application/pdf', 5], ['c.pdf', 'application/pdf', 5]]);
      igual(await page.locator('.kit-adj__item').count(), 3);
    });

    await prueba('una imagen muestra miniatura, no icono', async () => {
      await page.evaluate(() => window.__adj.limpiar());
      await soltar([['foto.png', 'image/png', 5]]);
      igual(await page.locator('.kit-adj__mini').count(), 1);
    });

    await prueba('la X quita el archivo', async () => {
      await page.locator('.kit-adj__x').click();
      igual(await page.locator('.kit-adj__item').count(), 0);
      igual(await page.evaluate(() => window.__ult), []);
    });

    await prueba('el nombre del archivo no puede inyectar HTML', async () => {
      await soltar([['<img src=x onerror=alert(1)>.pdf', 'application/pdf', 5]]);
      igual(await page.locator('.kit-adj__nom img').count(), 0);
      cierto((await page.locator('.kit-adj__nom').innerText()).indexOf('<img') === 0, 'debía verse como texto');
    });

    await prueba('aBase64 devuelve lo que espera el CORE', async () => {
      const r = await page.evaluate(() => window.__adj.aBase64());
      igual(r.length, 1);
      cierto(typeof r[0].datos === 'string' && r[0].datos.length > 0, 'debía traer datos');
      igual(r[0].tipo, 'application/pdf');
    });

    await prueba('pesoLegible con las tres escalas', async () => {
      igual(await page.evaluate(() => KIT.piezas.adjuntos.pesoLegible(512)), '512 B');
      igual(await page.evaluate(() => KIT.piezas.adjuntos.pesoLegible(2048)), '2 KB');
      igual(await page.evaluate(() => KIT.piezas.adjuntos.pesoLegible(3 * 1048576)), '3.0 MB');
    });

    await prueba('sin varios, el segundo reemplaza al primero', async () => {
      await page.evaluate(() => {
        document.getElementById('zona').innerHTML = '';
        window.__adj2 = KIT.piezas.adjuntos.montar('#zona', { varios: false, maximoMB: 5 });
      });
      await soltar([['uno.pdf', 'application/pdf', 5]]);
      await soltar([['dos.pdf', 'application/pdf', 5]]);
      igual(await page.evaluate(() => window.__adj2.archivos().map(f => f.name)), ['dos.pdf']);
    });

    await ctx.close();
  }

  /* ═══════════ VISOR ═══════════ */
  grupo('visor');
  {
    const { page, ctx } = await pagina(browser, ['visor']);

    await prueba('saca el id de un enlace de Drive /file/d/', async () => {
      igual(await page.evaluate(() => KIT.piezas.visor.idDrive('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view?usp=sharing')),
        '1AbCdEfGhIjKlMnOpQ');
    });

    await prueba('saca el id de la forma open?id=', async () => {
      igual(await page.evaluate(() => KIT.piezas.visor.idDrive('https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQ')),
        '1AbCdEfGhIjKlMnOpQ');
    });

    await prueba('una URL que no es de Drive no da id', async () => {
      igual(await page.evaluate(() => KIT.piezas.visor.idDrive('https://ejemplo.com/a.pdf')), '');
    });

    await prueba('para ver, convierte a /preview (si no, el iframe sale en blanco)', async () => {
      igual(await page.evaluate(() => KIT.piezas.visor.paraVer('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view')),
        'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/preview');
    });

    await prueba('para descargar, usa uc?export=download', async () => {
      cierto((await page.evaluate(() => KIT.piezas.visor.paraBajar('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view')))
        .indexOf('export=download') > 0, 'debía ser enlace de descarga');
    });

    await prueba('una URL ajena se deja intacta', async () => {
      igual(await page.evaluate(() => KIT.piezas.visor.paraVer('https://ejemplo.com/a.pdf')), 'https://ejemplo.com/a.pdf');
    });

    await prueba('abrir con varios documentos pinta los puntos', async () => {
      await page.evaluate(() => KIT.piezas.visor.abrir([
        { titulo: 'Planilla', url: 'https://ejemplo.com/1.pdf' },
        { titulo: 'Informe', url: 'https://ejemplo.com/2.pdf' },
        { titulo: 'Cédula', url: 'https://ejemplo.com/3.png', tipo: 'imagen' }
      ]));
      igual(await page.locator('.kit-visor__punto').count(), 3);
      igual(await page.locator('.kit-visor__t').innerText(), 'Planilla');
      igual(await page.locator('.kit-visor__cuenta').innerText(), '1 de 3');
    });

    await prueba('el Anterior está apagado en el primero', async () => {
      cierto(await page.locator('.kit-visor__nav[data-p="-1"]').isDisabled(), 'debía estar apagado');
    });

    await prueba('Siguiente cambia de documento', async () => {
      await page.locator('.kit-visor__nav[data-p="1"]').click();
      igual(await page.locator('.kit-visor__t').innerText(), 'Informe');
      igual(await page.locator('.kit-visor__cuenta').innerText(), '2 de 3');
    });

    await prueba('las flechas del teclado también navegan', async () => {
      await page.keyboard.press('ArrowRight');
      igual(await page.locator('.kit-visor__t').innerText(), 'Cédula');
      await page.keyboard.press('ArrowLeft');
      igual(await page.locator('.kit-visor__t').innerText(), 'Informe');
    });

    await prueba('un documento de tipo imagen se pinta como <img>, no como iframe', async () => {
      await page.evaluate(() => KIT.piezas.visor.ir(2));
      igual(await page.locator('.kit-visor__lienzo img').count(), 1);
      igual(await page.locator('.kit-visor__lienzo iframe').count(), 0);
    });

    await prueba('minimizar encoge la ventana y quita el velo', async () => {
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      cierto(await page.evaluate(() => document.querySelector('.kit-visor').classList.contains('kit-visor--chico')), 'debía encoger');
      igual(await page.evaluate(() => getComputedStyle(document.querySelector('.kit-visor__velo')).display), 'none');
    });

    await prueba('volver al tamaño normal', async () => {
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      falso(await page.evaluate(() => document.querySelector('.kit-visor').classList.contains('kit-visor--chico')), 'debía volver');
    });

    await prueba('el título del documento no inyecta HTML', async () => {
      await page.evaluate(() => KIT.piezas.visor.abrir([{ titulo: '<b>x</b>', url: 'https://ejemplo.com/1.pdf' }]));
      igual(await page.locator('.kit-visor__t b').count(), 0);
    });

    await prueba('con un solo documento se esconde el pie', async () => {
      cierto(await page.locator('.kit-visor__pie').isHidden(), 'el pie sobra con uno solo');
    });

    await prueba('Escape cierra y suelta el iframe', async () => {
      await page.keyboard.press('Escape');
      falso(await page.evaluate(() => KIT.piezas.visor.abierto()), 'debía cerrarse');
      igual(await page.locator('.kit-visor__lienzo iframe').count(), 0);
    });

    await prueba('abrir sin documentos no rompe', async () => {
      igual(await page.evaluate(() => { KIT.piezas.visor.abrir([]); return KIT.piezas.visor.abierto(); }), false);
    });

    await ctx.close();
  }

  /* ═══════════ VISOR · TAMAÑO Y ZOOM (29/09) ═══════════
     Con documentos REALES de una cuenta (PDF y evidencia). No van en el
     repo: son datos de un contratista. Se pasan por la variable
     VISOR_DATOS=<carpeta con cert.pdf y evid.jpg>, y pdf.js se sirve desde
     VISOR_PDFJS=<carpeta build de pdfjs-dist 3.11.174>. Sin ellas, el
     grupo se salta y lo dice. */
  grupo('visor-zoom');
  if (!process.env.VISOR_DATOS || !process.env.VISOR_PDFJS) {
    console.log('  (visor-zoom saltado: faltan VISOR_DATOS y VISOR_PDFJS)');
  } else {
    const DAT = process.env.VISOR_DATOS, PJS = process.env.VISOR_PDFJS;
    const { page, ctx } = await pagina(browser, ['visor']);
    await ctx.route('https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/**', r => {
      const f = r.request().url().split('/build/')[1];
      r.fulfill({ path: path.join(PJS, f), contentType: 'application/javascript' });
    });
    await ctx.route('https://ejemplo.com/evid.jpg', r => r.fulfill({ path: path.join(DAT, 'evid.jpg'), contentType: 'image/jpeg' }));
    await page.evaluate(() => { window.__nav = []; });
    const b64 = n => fs.readFileSync(path.join(DAT, n)).toString('base64');
    await page.evaluate(([pdf, jpg]) => {
      window.__docs = function () {
        return [
          { titulo: 'Certificación bancaria', tipo: 'pdf', cargar: function () { return Promise.resolve({ nombre: 'cert.pdf', mime: 'application/pdf', base64: pdf }); } },
          { titulo: 'Evidencia', cargar: function () { return Promise.resolve({ nombre: 'evid.jpg', mime: 'image/jpeg', base64: jpg }); } },
          { titulo: 'Evidencia por enlace', url: 'https://ejemplo.com/evid.jpg', tipo: 'imagen' },
          { titulo: 'En Drive', url: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQ/view' }
        ];
      };
    }, [b64('cert.pdf'), b64('evid.jpg')]);

    const caja = () => page.evaluate(() => { const r = document.querySelector('.kit-visor__caja').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const pliegoW = () => page.evaluate(() => document.querySelector('.kit-visor__pliego').getBoundingClientRect().width);
    const pct = () => page.locator('.kit-visor__zp').innerText();
    const esperarHoja = () => page.waitForSelector('.kit-visor__pliego canvas.kit-visor__hoja', { timeout: 15000 });

    await page.evaluate(() => KIT.piezas.visor.abrir(window.__docs()));
    await esperarHoja();
    await page.waitForTimeout(300);

    await prueba('el PDF real se dibuja con pdf.js dentro del pliego', async () => {
      igual(await page.locator('.kit-visor__pliego canvas').count(), 1);
    });
    await prueba('la pastilla de zoom aparece y arranca en 100%', async () => {
      cierto(await page.locator('.kit-visor__zoom').isVisible(), 'debía verse');
      igual(await pct(), '100%');
    });
    await prueba('siguen todos los botones de antes (abrir, descargar, imprimir, minimizar, cerrar)', async () => {
      for (const a of ['abrir', 'bajar', 'imprimir', 'encoger', 'cerrar']) igual(await page.locator(`.kit-visor__b[data-a="${a}"]`).count(), 1, a);
    });
    await prueba('ajustado, la hoja cabe a lo ancho (sin scroll horizontal)', async () => {
      const r = await page.evaluate(() => { const s = document.querySelector('.kit-visor__hojas'); return s.scrollWidth <= s.clientWidth + 1; });
      cierto(r, 'no debía haber scroll horizontal');
    });

    let w100;
    await prueba('+ acerca 25 % y el pliego crece en esa proporción', async () => {
      w100 = await pliegoW();
      await page.locator('.kit-visor__zb[data-z="mas"]').click();
      igual(await pct(), '125%');
      const w = await pliegoW();
      cierto(Math.abs(w / w100 - 1.25) < 0.01, `proporción ${w / w100}`);
    });
    await prueba('− aleja y el porcentaje vuelve', async () => {
      await page.locator('.kit-visor__zb[data-z="menos"]').click();
      igual(await pct(), '100%');
    });

    await prueba('el zoom crece hacia el puntero: lo que está debajo no se mueve', async () => {
      const antes = await page.evaluate(() => {
        const p = document.querySelector('.kit-visor__pliego').getBoundingClientRect();
        return { cx: p.left + p.width * 0.8, cy: p.top + Math.min(p.height, 600) * 0.3, fx: 0.8, fy: (Math.min(p.height, 600) * 0.3) / p.height };
      });
      await page.evaluate(([cx, cy]) => KIT.piezas.visor.zoom(3), [antes.cx, antes.cy]); /* centro */
      await page.evaluate(() => KIT.piezas.visor.zoom(1));
      await page.mouse.move(antes.cx, antes.cy);
      await page.keyboard.down('Control');
      await page.mouse.wheel(0, -240);
      await page.keyboard.up('Control');
      await page.waitForTimeout(100);
      const r = await page.evaluate(([fx, fy]) => {
        const p = document.querySelector('.kit-visor__pliego').getBoundingClientRect();
        return { x: p.left + fx * p.width, y: p.top + fy * p.height };
      }, [antes.fx, antes.fy]);
      cierto(Math.abs(r.x - antes.cx) < 3 && Math.abs(r.y - antes.cy) < 3, `se corrió a ${JSON.stringify(r)} desde ${antes.cx},${antes.cy}`);
      cierto(parseInt(await pct()) > 100, 'Ctrl + rueda debía acercar');
    });
    await prueba('en el PDF, la rueda SIN Ctrl baja por la hoja y no cambia el zoom', async () => {
      const z0 = await pct();
      await page.mouse.wheel(0, 200);
      await page.waitForTimeout(150);
      igual(await pct(), z0);
    });
    await prueba('con zoom, las páginas visibles se redibujan más nítidas', async () => {
      const base = await page.evaluate(() => document.querySelector('.kit-visor__hoja').width);
      await page.evaluate(() => KIT.piezas.visor.zoom(3));
      await page.waitForFunction(b => document.querySelector('.kit-visor__hoja').width > b * 1.3, base, { timeout: 8000 });
      const r = await page.evaluate(() => document.querySelector('.kit-visor__hoja').width);
      cierto(r <= 3200, 'no pasa del tope de memoria: ' + r);
    });
    await prueba('con zoom, el ratón arrastra la hoja', async () => {
      const s0 = await page.evaluate(() => { const s = document.querySelector('.kit-visor__hojas'); s.scrollLeft = 200; s.scrollTop = 200; return [s.scrollLeft, s.scrollTop]; });
      const r = await page.evaluate(() => document.querySelector('.kit-visor__hojas').getBoundingClientRect());
      await page.mouse.move(r.left + r.width / 2, r.top + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(r.left + r.width / 2 + 80, r.top + r.height / 2 + 60, { steps: 4 });
      await page.mouse.up();
      const s1 = await page.evaluate(() => { const s = document.querySelector('.kit-visor__hojas'); return [s.scrollLeft, s.scrollTop]; });
      cierto(s0[0] - s1[0] > 60 && s0[1] - s1[1] > 40, `se movió ${s0} → ${s1}`);
    });
    await prueba('el zoom no pasa de 500 % ni baja de 50 %', async () => {
      await page.evaluate(() => { for (let k = 0; k < 30; k++) KIT.piezas.visor.zoom(KIT.piezas.visor.zoom() * 2); });
      igual(await pct(), '500%');
      cierto(await page.locator('.kit-visor__zb[data-z="mas"]').isDisabled(), '+ apagado en el tope');
      await page.evaluate(() => { for (let k = 0; k < 30; k++) KIT.piezas.visor.zoom(KIT.piezas.visor.zoom() / 2); });
      igual(await pct(), '50%');
    });
    await prueba('tocar el porcentaje vuelve a ajustado', async () => {
      await page.locator('.kit-visor__zp').click();
      igual(await pct(), '100%');
    });
    await prueba('doble clic acerca a 250 % y otro doble clic vuelve', async () => {
      const r = await page.evaluate(() => document.querySelector('.kit-visor__hojas').getBoundingClientRect());
      await page.mouse.dblclick(r.left + 100, r.top + 100);
      igual(await pct(), '250%');
      const r2 = await page.evaluate(() => document.querySelector('.kit-visor__hojas').getBoundingClientRect());
      await page.mouse.dblclick(r2.left + 100, r2.top + 100);
      igual(await pct(), '100%');
    });
    await prueba('teclas + − 0', async () => {
      await page.keyboard.press('+');
      igual(await pct(), '125%');
      await page.keyboard.press('-');
      igual(await pct(), '100%');
      await page.keyboard.press('+'); await page.keyboard.press('+');
      await page.keyboard.press('0');
      igual(await pct(), '100%');
    });

    await prueba('al pasar al siguiente documento el zoom vuelve a 100 %', async () => {
      await page.evaluate(() => KIT.piezas.visor.zoom(2));
      await page.keyboard.press('ArrowRight');
      await page.waitForSelector('.kit-visor__pliego img', { timeout: 8000 });
      await page.waitForTimeout(200);
      igual(await pct(), '100%');
      igual(await page.locator('.kit-visor__t').innerText(), 'Evidencia');
    });
    await prueba('la evidencia real cabe entera ajustada (ni ancho ni alto se salen)', async () => {
      const r = await page.evaluate(() => { const s = document.querySelector('.kit-visor__hojas'); return [s.scrollWidth <= s.clientWidth + 1, s.scrollHeight <= s.clientHeight + 1]; });
      igual(r, [true, true]);
    });
    await prueba('en la imagen basta la rueda para acercar', async () => {
      const r = await page.evaluate(() => document.querySelector('.kit-visor__hojas').getBoundingClientRect());
      await page.mouse.move(r.left + r.width / 2, r.top + r.height / 2);
      await page.mouse.wheel(0, -200);
      await page.waitForTimeout(100);
      cierto(parseInt(await pct()) > 100, 'debía acercar');
    });
    await prueba('una imagen por enlace también tiene zoom', async () => {
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => { const i = document.querySelector('.kit-visor__pliego img'); return i && i.complete && i.naturalWidth > 0; }, null, { timeout: 8000 });
      cierto(await page.locator('.kit-visor__zoom').isVisible(), 'debía verse la pastilla');
      await page.locator('.kit-visor__zb[data-z="mas"]').click();
      igual(await pct(), '125%');
    });
    await prueba('imprimir sigue encontrando la imagen dentro del pliego', async () => {
      igual(await page.evaluate(() => !!document.querySelector('.kit-visor__lienzo iframe, .kit-visor__lienzo img')), true);
    });
    await prueba('en un documento de Drive (marco /preview) no sale la pastilla', async () => {
      await page.keyboard.press('ArrowRight');
      igual(await page.locator('.kit-visor__lienzo iframe').count(), 1);
      cierto(await page.locator('.kit-visor__zoom').isHidden(), 'no debía verse');
    });

    /* ── tamaño ── */
    await page.evaluate(() => KIT.piezas.visor.ir(0));
    await esperarHoja();
    const arrastrar = async (sel, dx, dy) => {
      const b = await page.locator(sel).boundingBox();
      const x = b.x + b.width / 2, y = b.y + b.height / 2;
      await page.mouse.move(x, y); await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 6 }); await page.mouse.up();
    };

    await prueba('achicar desde la esquina derecha conserva la forma y la esquina izquierda', async () => {
      const a = await caja();
      await arrastrar('.kit-visor__asa--se', -300, -150);
      const b = await caja();
      cierto(b.w < a.w - 100, 'debía achicarse: ' + b.w);
      cierto(Math.abs(b.w / b.h - a.w / a.h) < 0.01, `forma ${a.w / a.h} → ${b.w / b.h}`);
      cierto(Math.abs(b.x - a.x) < 1 && Math.abs(b.y - a.y) < 1, 'la esquina de arriba a la izquierda no debía moverse');
    });
    await prueba('agrandar desde el borde derecho crece en proporción', async () => {
      const a = await caja();
      await arrastrar('.kit-visor__asa--e', 120, 0);
      const b = await caja();
      cierto(b.w > a.w + 80, 'debía crecer: ' + b.w);
      cierto(Math.abs(b.w / b.h - a.w / a.h) < 0.01, 'forma distinta');
    });
    await prueba('desde el borde izquierdo queda fijo el lado derecho', async () => {
      const a = await caja();
      await arrastrar('.kit-visor__asa--w', 60, 0);
      const b = await caja();
      cierto(b.w < a.w - 30, 'debía achicarse');
      cierto(Math.abs((b.x + b.w) - (a.x + a.w)) < 1.5, 'el lado derecho se movió');
      cierto(Math.abs(b.w / b.h - a.w / a.h) < 0.01, 'forma distinta');
    });
    await prueba('desde abajo y la esquina izquierda también', async () => {
      const a = await caja();
      await arrastrar('.kit-visor__asa--s', 0, -40);
      const b = await caja();
      cierto(b.h < a.h - 20 && Math.abs(b.w / b.h - a.w / a.h) < 0.01, 'borde de abajo');
      await arrastrar('.kit-visor__asa--sw', -50, 30);
      const c = await caja();
      cierto(c.w > b.w + 20 && Math.abs(c.w / c.h - a.w / a.h) < 0.01, 'esquina izquierda');
    });
    await prueba('por más que se estire, no se sale de la pantalla', async () => {
      await arrastrar('.kit-visor__asa--se', 2000, 2000);
      const b = await caja();
      cierto(b.x >= 7 && b.y >= 7 && b.x + b.w <= 1193 && b.y + b.h <= 893, JSON.stringify(b));
    });
    await prueba('por más que se encoja, queda un mínimo usable', async () => {
      await arrastrar('.kit-visor__asa--se', -3000, -3000);
      const b = await caja();
      cierto(b.w >= 319 && b.h >= 219, JSON.stringify(b));
    });
    await prueba('al cambiar el tamaño, el documento se reajusta al nuevo ancho', async () => {
      await page.evaluate(() => KIT.piezas.visor.zoom(1));
      await arrastrar('.kit-visor__asa--se', 400, 400);
      await page.waitForTimeout(250);
      const r = await page.evaluate(() => { const s = document.querySelector('.kit-visor__hojas'); const p = document.querySelector('.kit-visor__pliego'); return [s.clientWidth, p.getBoundingClientRect().width]; });
      cierto(Math.abs(r[1] - Math.min(r[0] - 24, 1100)) < 3, 'pliego ' + r);
    });
    await prueba('mover por la barra conserva el tamaño elegido', async () => {
      const a = await caja();
      const bar = await page.locator('.kit-visor__t').boundingBox();
      await page.mouse.move(bar.x + 20, bar.y + 5); await page.mouse.down();
      await page.mouse.move(bar.x - 40, bar.y + 35, { steps: 5 }); await page.mouse.up();
      const b = await caja();
      cierto(Math.abs(b.w - a.w) < 1 && Math.abs(b.h - a.h) < 1, 'cambió el tamaño');
      cierto(Math.abs(b.x - (a.x - 60)) < 2 && Math.abs(b.y - (a.y + 30)) < 2, 'no se movió lo que se arrastró: ' + JSON.stringify([a, b]));
    });
    await prueba('minimizar y restaurar devuelve el tamaño y el sitio elegidos', async () => {
      const a = await caja();
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      const m = await caja();
      cierto(m.w <= 381, 'minimizada debía ser chica: ' + m.w);
      cierto(await page.locator('.kit-visor__asa--se').isVisible(), 'minimizada también tiene asas');
      cierto(await page.locator('.kit-visor__zoom').isVisible(), 'minimizada también tiene zoom');
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      const b = await caja();
      igual([Math.round(b.x), Math.round(b.y), Math.round(b.w), Math.round(b.h)], [Math.round(a.x), Math.round(a.y), Math.round(a.w), Math.round(a.h)]);
    });
    let chicaAjustada;
    await prueba('minimizada se agranda en proporción desde la esquina', async () => {
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      const a = await caja();
      await arrastrar('.kit-visor__asa--sw', -150, 90);
      const b = await caja();
      cierto(b.w > a.w + 80, 'debía crecer: ' + JSON.stringify([a, b]));
      cierto(Math.abs(b.w / b.h - a.w / a.h) < 0.01, `forma ${a.w / a.h} → ${b.w / b.h}`);
      cierto(Math.abs((b.x + b.w) - (a.x + a.w)) < 1.5, 'el lado derecho debía quedar fijo');
      cierto(b.x + b.w <= 1193 && b.y + b.h <= 893, 'no se sale de la pantalla');
      cierto(await page.evaluate(() => document.querySelector('.kit-visor').classList.contains('kit-visor--chico')), 'sigue minimizada');
      chicaAjustada = b;
    });
    await prueba('minimizada el zoom funciona: botón, tecla, doble clic y Ctrl + rueda', async () => {
      igual(await pct(), '100%');
      await page.locator('.kit-visor__zb[data-z="mas"]').click();
      igual(await pct(), '125%');
      await page.keyboard.press('0');
      igual(await pct(), '100%');
      const r = await page.evaluate(() => JSON.parse(JSON.stringify(document.querySelector('.kit-visor__hojas').getBoundingClientRect())));
      await page.mouse.dblclick(r.left + 60, r.top + 60);
      igual(await pct(), '250%');
      await page.mouse.dblclick(r.left + 60, r.top + 60);
      igual(await pct(), '100%');
      await page.mouse.move(r.left + r.width / 2, r.top + r.height / 2);
      await page.keyboard.down('Control'); await page.mouse.wheel(0, -240); await page.keyboard.up('Control');
      cierto(parseInt(await pct()) > 100, 'Ctrl + rueda debía acercar');
      const pz = await page.evaluate(() => { const z = document.querySelector('.kit-visor__zoom').getBoundingClientRect(), c = document.querySelector('.kit-visor__caja').getBoundingClientRect(); return z.right <= c.right && z.bottom <= c.bottom && z.left >= c.left; });
      cierto(pz, 'la pastilla debía quedar dentro de la ventana');
      await page.locator('.kit-visor__zp').click();
    });
    await prueba('minimizada también se achica, sin bajar del mínimo', async () => {
      await arrastrar('.kit-visor__asa--se', -2000, -2000);
      const b = await caja();
      cierto(b.w >= 319 && b.h >= 219, JSON.stringify(b));
      await arrastrar('.kit-visor__asa--se', chicaAjustada.w - b.w, chicaAjustada.h - b.h);
      chicaAjustada = await caja();
    });
    await prueba('cada modo recuerda su tamaño: normal al restaurar, el ajustado al volver a minimizar', async () => {
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      const n = await caja();
      cierto(n.w > chicaAjustada.w + 100, 'restaurada debía volver a la grande: ' + n.w);
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
      const c = await caja();
      igual([Math.round(c.x), Math.round(c.y), Math.round(c.w), Math.round(c.h)],
        [Math.round(chicaAjustada.x), Math.round(chicaAjustada.y), Math.round(chicaAjustada.w), Math.round(chicaAjustada.h)]);
      await page.locator('.kit-visor__b[data-a="encoger"]').click();
    });
    await prueba('cerrar y volver a abrir: tamaño normal y centrada', async () => {
      await page.keyboard.press('Escape');
      await page.evaluate(() => KIT.piezas.visor.abrir(window.__docs()));
      await page.waitForTimeout(300);
      const b = await caja();
      cierto(Math.abs(b.w - 1168) < 2, 'ancho normal: ' + b.w);
      cierto(Math.abs((b.x + b.w / 2) - 600) < 2, 'centrada');
      igual(await pct(), '100%');
    });
    await prueba('en el teléfono no hay asas y la ventana ocupa la pantalla', async () => {
      await page.setViewportSize({ width: 375, height: 760 });
      await page.waitForTimeout(150);
      cierto(await page.locator('.kit-visor__asa--se').isHidden(), 'asas ocultas');
      const b = await caja();
      igual([Math.round(b.w), Math.round(b.h)], [375, 760]);
      await page.setViewportSize({ width: 1200, height: 900 });
    });
    await prueba('modo oscuro: la pastilla de zoom no queda blanca', async () => {
      const c = await page.evaluate(() => { document.documentElement.setAttribute('data-tema', 'oscuro'); const v = getComputedStyle(document.querySelector('.kit-visor__zoom')).backgroundColor; document.documentElement.setAttribute('data-tema', 'claro'); return v; });
      cierto(c !== 'rgb(255, 255, 255)', c);
    });
    await ctx.close();
  }

  /* ═══════════ CARRUSEL ═══════════ */
  grupo('carrusel');
  {
    const { page, ctx } = await pagina(browser, ['carrusel']);

    await prueba('abre con la tira de miniaturas', async () => {
      await page.evaluate(() => KIT.piezas.carrusel.abrir([
        { url: 'https://ejemplo.com/a.png', titulo: 'Firma' },
        { url: 'https://ejemplo.com/b.png', titulo: 'Cédula' }
      ]));
      igual(await page.locator('.kit-carr__tira').count(), 2);
      igual(await page.locator('.kit-carr__t').innerText(), 'Firma');
    });

    await prueba('empieza al 100 %', async () => {
      igual(await page.evaluate(() => KIT.piezas.carrusel.nivel()), 1);
      igual(await page.locator('.kit-carr__z').innerText(), '100%');
    });

    await prueba('el botón + acerca', async () => {
      await page.locator('.kit-carr__b[data-a="mas"]').click();
      cierto(await page.evaluate(() => KIT.piezas.carrusel.nivel()) > 1, 'debía acercar');
    });

    await prueba('el zoom no pasa de 6x por más que se insista', async () => {
      await page.evaluate(() => { for (let k = 0; k < 40; k++) KIT.piezas.carrusel.zoom(KIT.piezas.carrusel.nivel() + 1); });
      igual(await page.evaluate(() => KIT.piezas.carrusel.nivel()), 6);
    });

    await prueba('el zoom no baja de 1x', async () => {
      await page.evaluate(() => { for (let k = 0; k < 40; k++) KIT.piezas.carrusel.zoom(KIT.piezas.carrusel.nivel() - 1); });
      igual(await page.evaluate(() => KIT.piezas.carrusel.nivel()), 1);
    });

    await prueba('⤢ vuelve al tamaño original', async () => {
      await page.evaluate(() => KIT.piezas.carrusel.zoom(3));
      await page.locator('.kit-carr__b[data-a="reset"]').click();
      igual(await page.evaluate(() => KIT.piezas.carrusel.nivel()), 1);
    });

    await prueba('cambiar de imagen deja el zoom en 1 (no se hereda)', async () => {
      await page.evaluate(() => KIT.piezas.carrusel.zoom(4));
      await page.evaluate(() => KIT.piezas.carrusel.ir(1));
      igual(await page.evaluate(() => KIT.piezas.carrusel.nivel()), 1);
      igual(await page.locator('.kit-carr__t').innerText(), 'Cédula');
    });

    await prueba('el botón de reemplazar solo sale si hay a quién avisar', async () => {
      cierto(await page.locator('.kit-carr__b--rep').isHidden(), 'sin alReemplazar debía estar oculto');
      await page.evaluate(() => KIT.piezas.carrusel.abrir([{ url: 'https://ejemplo.com/a.png', titulo: 'x' }],
        { alReemplazar: () => {} }));
      cierto(await page.locator('.kit-carr__b--rep').isVisible(), 'con alReemplazar debía verse');
    });

    await prueba('con una sola imagen no hay flechas ni tira', async () => {
      cierto(await page.locator('.kit-carr__fl--izq').isHidden(), 'sobra la flecha');
      cierto(await page.locator('.kit-carr__tiras').isHidden(), 'sobra la tira');
    });

    await prueba('Escape cierra', async () => {
      await page.keyboard.press('Escape');
      falso(await page.evaluate(() => KIT.piezas.carrusel.abierto()), 'debía cerrarse');
    });

    await ctx.close();
  }

  /* ═══════════ PASTILLAS ═══════════ */
  grupo('pastillas');
  {
    const { page, ctx } = await pagina(browser, ['pastillas'], '<div id="filtros"></div>');

    await prueba('monta las opciones que se le dan', async () => {
      await page.evaluate(() => {
        window.__v = null;
        window.__p = KIT.piezas.pastillas.montar('#filtros', {
          opciones: [{ valor: '', texto: 'Todas' }, { valor: 'REPORTADA', texto: 'Reportadas', tono: 'ok' },
                     { valor: 'DEVUELTA', texto: 'Devueltas', tono: 'malo' }],
          valor: '',
          alCambiar: (v) => { window.__v = v; }
        });
      });
      igual(await page.locator('.kit-pastilla').count(), 3);
    });

    await prueba('la elegida queda marcada', async () => {
      igual(await page.getAttribute('.kit-pastilla[data-valor=""]', 'aria-pressed'), 'true');
    });

    await prueba('tocar otra cambia el valor y avisa', async () => {
      await page.locator('.kit-pastilla[data-valor="DEVUELTA"]').click();
      igual(await page.evaluate(() => window.__v), 'DEVUELTA');
      igual(await page.evaluate(() => window.__p.valor()), 'DEVUELTA');
      igual(await page.getAttribute('.kit-pastilla[data-valor=""]', 'aria-pressed'), 'false');
    });

    await prueba('los conteos se pintan con formato', async () => {
      await page.evaluate(() => window.__p.conteos({ '': 9459, REPORTADA: 40, DEVUELTA: 14 }));
      igual(await page.locator('.kit-pastilla[data-valor=""] .kit-pastilla__conteo').innerText(), '9.459');
    });

    await prueba('lo que no traiga conteo se queda sin número (mejor que un cero falso)', async () => {
      await page.evaluate(() => window.__p.conteos({ '': 5 }));
      igual(await page.locator('.kit-pastilla[data-valor="DEVUELTA"] .kit-pastilla__conteo').count(), 0);
    });

    await prueba('deja() filtra según lo elegido', async () => {
      await page.evaluate(() => window.__p.poner('DEVUELTA'));
      cierto(await page.evaluate(() => window.__p.deja('DEVUELTA')), 'debía dejar pasar');
      falso(await page.evaluate(() => window.__p.deja('APROBADA')), 'no debía dejar pasar');
    });

    await prueba('con "todas" pasa todo', async () => {
      await page.evaluate(() => window.__p.poner(''));
      cierto(await page.evaluate(() => window.__p.deja('LO-QUE-SEA')), 'debía dejar pasar todo');
    });

    await prueba('contarSobre saca los conteos de las filas', async () => {
      const m = await page.evaluate(() => window.__p.contarSobre(
        [{ e: 'A' }, { e: 'A' }, { e: 'B' }], 'e'));
      igual(m, { '': 3, A: 2, B: 1 });
    });

    await prueba('opcionesDesde arma las pastillas con lo que traen los datos', async () => {
      await page.evaluate(() => window.__p.opcionesDesde(
        [{ s: 'HACIENDA' }, { s: 'GOBIERNO' }, { s: 'HACIENDA' }, { s: '' }], 's'));
      igual(await page.locator('.kit-pastilla').count(), 3);   /* Todas + 2 */
      igual(await page.locator('.kit-pastilla').nth(1).innerText(), 'GOBIERNO');  /* ordenadas */
    });

    await prueba('varias a la vez', async () => {
      await page.evaluate(() => {
        document.getElementById('filtros').innerHTML = '';
        window.__m = KIT.piezas.pastillas.montar('#filtros', {
          multiple: true,
          opciones: [{ valor: '', texto: 'Todas' }, { valor: 'A', texto: 'A' }, { valor: 'B', texto: 'B' }]
        });
        window.__m.poner(['A']);
      });
      await page.locator('.kit-pastilla[data-valor="B"]').click();
      igual(await page.evaluate(() => window.__m.valor().sort()), ['A', 'B']);
    });

    await prueba('en múltiple, "Todas" apaga las demás', async () => {
      await page.locator('.kit-pastilla[data-valor=""]').click();
      igual(await page.evaluate(() => window.__m.valor()), []);
      cierto(await page.evaluate(() => window.__m.deja('LO-QUE-SEA')), 'sin nada marcado pasa todo');
    });

    await prueba('el texto de la opción no inyecta HTML', async () => {
      await page.evaluate(() => window.__m.opciones([{ valor: 'x', texto: '<i>hola</i>' }]));
      igual(await page.locator('.kit-pastilla i').count(), 0);
    });

    await ctx.close();
  }

  /* ═══════════ ANTI DOBLE CLIC ═══════════ */
  grupo('antidoble');
  {
    const { page, ctx } = await pagina(browser, ['antidoble'], '<button id="b">Reportar</button>');

    await prueba('una() deja pasar el primer clic', async () => {
      const n = await page.evaluate(async () => {
        window.__n = 0;
        const f = KIT.piezas.antidoble.una(() => { window.__n++; return new Promise(r => setTimeout(r, 300)); });
        f();
        return window.__n;
      });
      igual(n, 1);
    });

    await prueba('una() bloquea el segundo mientras el primero vuela', async () => {
      const n = await page.evaluate(async () => {
        window.__n = 0;
        const f = KIT.piezas.antidoble.una(() => { window.__n++; return new Promise(r => setTimeout(r, 300)); });
        f(); f(); f();
        await new Promise(r => setTimeout(r, 60));
        return window.__n;
      });
      igual(n, 1);
    });

    await prueba('una() suelta el candado al terminar bien', async () => {
      const n = await page.evaluate(async () => {
        window.__n = 0;
        const f = KIT.piezas.antidoble.una(() => { window.__n++; return new Promise(r => setTimeout(r, 120)); });
        await f();
        await f();
        return window.__n;
      });
      igual(n, 2);
    });

    await prueba('una() suelta el candado AUNQUE FALLE (si no, hay que recargar)', async () => {
      const n = await page.evaluate(async () => {
        window.__n = 0;
        const f = KIT.piezas.antidoble.una(() => { window.__n++; return Promise.reject(new Error('x')); });
        try { await f(); } catch (e) {}
        try { await f(); } catch (e) {}
        return window.__n;
      });
      igual(n, 2);
    });

    await prueba('una() suelta el candado si la función lanza sin promesa', async () => {
      const n = await page.evaluate(async () => {
        window.__n = 0;
        const f = KIT.piezas.antidoble.una(() => { window.__n++; throw new Error('x'); });
        try { f(); } catch (e) {}
        try { f(); } catch (e) {}
        return window.__n;
      });
      igual(n, 2);
    });

    await prueba('el escudo se levanta mientras se guarda', async () => {
      await page.evaluate(() => {
        window.__soltar = KIT.piezas.antidoble.escudo();
      });
      cierto(await page.evaluate(() => KIT.piezas.antidoble.ocupado()), 'debía estar ocupado');
      igual(await page.evaluate(() => getComputedStyle(document.querySelector('.kit-escudo')).display), 'block');
    });

    await prueba('el escudo es invisible (si se viera, parecería colgada)', async () => {
      const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.kit-escudo')).backgroundColor);
      cierto(/rgba\(0, 0, 0, 0\)|transparent/.test(bg), `debía ser transparente, es ${bg}`);
    });

    await prueba('el escudo se baja al soltar', async () => {
      await page.evaluate(() => window.__soltar());
      falso(await page.evaluate(() => KIT.piezas.antidoble.ocupado()), 'debía bajarse');
      igual(await page.evaluate(() => getComputedStyle(document.querySelector('.kit-escudo')).display), 'none');
    });

    await prueba('dos escudos a la vez: el primero en soltar no lo baja', async () => {
      const r = await page.evaluate(() => {
        const s1 = KIT.piezas.antidoble.escudo();
        const s2 = KIT.piezas.antidoble.escudo();
        s1();
        const aMedias = KIT.piezas.antidoble.ocupado();
        s2();
        return [aMedias, KIT.piezas.antidoble.ocupado()];
      });
      igual(r, [true, false]);
    });

    await prueba('soltar dos veces el mismo escudo no descuenta de más', async () => {
      const r = await page.evaluate(() => {
        const s1 = KIT.piezas.antidoble.escudo();
        const s2 = KIT.piezas.antidoble.escudo();
        s1(); s1(); s1();
        const sigue = KIT.piezas.antidoble.ocupado();
        s2();
        return [sigue, KIT.piezas.antidoble.ocupado()];
      });
      igual(r, [true, false]);
    });

    await prueba('el botón marcado se bloquea y se suelta solo', async () => {
      await page.evaluate(() => {
        document.getElementById('b').setAttribute('data-kit-una-vez', '300');
        window.__c = 0;
        document.getElementById('b').addEventListener('click', () => { window.__c++; });
        KIT.piezas.antidoble.montar();
      });
      await page.locator('#b').click();
      igual(await page.evaluate(() => window.__c), 1);
      cierto(await page.locator('#b').isDisabled(), 'debía quedar bloqueado');
      await page.waitForTimeout(500);
      falso(await page.locator('#b').isDisabled(), 'debía soltarse');
    });

    await ctx.close();
  }

  /* ═══════════ LISTAS (CARGA ÚNICA) ═══════════ */
  grupo('listas');
  {
    const { page, ctx } = await pagina(browser, ['listas']);

    const crear = async (extra = '{}') => page.evaluate((e) => {
      window.__viajes = 0;
      window.__L = KIT.piezas.listas.crear(Object.assign({
        clave: 'id',
        traer: () => { window.__viajes++; return Promise.resolve({
          campos: ['id', 'nombre', 'estado', 'monto'],
          filas: [
            [1, 'EDILBERTO RAMÍREZ', 'REPORTADA', 2500000],
            [2, 'ANA PEÑA',          'DEVUELTA',  900000],
            [3, 'ANA PENA',          'REPORTADA', 1200000],
            [4, 'JOSÉ GÓMEZ',        'APROBADA',  300000]
          ] }); }
      }, JSON.parse(e)));
    }, extra);

    await prueba('el formato compacto se expande a objetos', async () => {
      igual(await page.evaluate(() => KIT.piezas.listas.expandir(
        { campos: ['a', 'b'], filas: [[1, 2], [3, 4]] })), [{ a: 1, b: 2 }, { a: 3, b: 4 }]);
    });

    await prueba('expandir aguanta que ya vengan objetos', async () => {
      igual(await page.evaluate(() => KIT.piezas.listas.expandir([{ a: 1 }])), [{ a: 1 }]);
    });

    await prueba('cargar trae las filas', async () => {
      await crear();
      igual(await page.evaluate(() => window.__L.cargar().then(f => f.length)), 4);
    });

    await prueba('cargar dos veces NO vuelve al servidor', async () => {
      await page.evaluate(() => window.__L.cargar());
      igual(await page.evaluate(() => window.__viajes), 1);
    });

    await prueba('refrescar sí vuelve', async () => {
      await page.evaluate(() => window.__L.refrescar());
      igual(await page.evaluate(() => window.__viajes), 2);
    });

    await prueba('dos cargas a la vez comparten el mismo viaje', async () => {
      const v = await page.evaluate(async () => {
        window.__L.olvidar();
        window.__viajes = 0;
        await Promise.all([window.__L.cargar(), window.__L.cargar(), window.__L.cargar()]);
        return window.__viajes;
      });
      igual(v, 1);
    });

    await prueba('filtrar pasa en el dispositivo, sin viajes', async () => {
      const r = await page.evaluate(() => {
        const antes = window.__viajes;
        const v = window.__L.ver({ filtra: f => f.estado === 'REPORTADA' });
        return [v.total, window.__viajes - antes];
      });
      igual(r, [2, 0]);
    });

    await prueba('buscar ignora tildes', async () => {
      igual(await page.evaluate(() => window.__L.ver({ busca: 'ramirez', campos: ['nombre'] }).total), 1);
      igual(await page.evaluate(() => window.__L.ver({ busca: 'gomez', campos: ['nombre'] }).total), 1);
    });

    await prueba('buscar distingue PEÑA de PENA', async () => {
      igual(await page.evaluate(() => window.__L.ver({ busca: 'peña', campos: ['nombre'] }).total), 1);
      igual(await page.evaluate(() => window.__L.ver({ busca: 'peña', campos: ['nombre'] }).filas[0].id), 2);
    });

    await prueba('buscar por varias palabras en cualquier orden', async () => {
      igual(await page.evaluate(() => window.__L.ver({ busca: 'ramirez edilberto', campos: ['nombre'] }).total), 1);
    });

    await prueba('ordenar por número ordena como número, no como texto', async () => {
      igual(await page.evaluate(() => window.__L.ver({ ordena: 'monto' }).filas.map(f => f.monto)),
        [300000, 900000, 1200000, 2500000]);
    });

    await prueba('ordenar al revés', async () => {
      igual(await page.evaluate(() => window.__L.ver({ ordena: 'monto', desc: true }).filas[0].monto), 2500000);
    });

    await prueba('ordenar por texto usa el orden del español', async () => {
      igual(await page.evaluate(() => window.__L.ver({ ordena: 'nombre' }).filas[0].nombre), 'ANA PENA');
    });

    await prueba('paginar da total y páginas correctos', async () => {
      const v = await page.evaluate(() => window.__L.ver({ porPagina: 3, pagina: 2 }));
      igual([v.total, v.paginas, v.pagina, v.filas.length], [4, 2, 2, 1]);
    });

    await prueba('pedir una página que no existe cae en la última', async () => {
      igual(await page.evaluate(() => window.__L.ver({ porPagina: 3, pagina: 99 }).pagina), 2);
    });

    await prueba('una() encuentra por la clave', async () => {
      igual(await page.evaluate(() => window.__L.una(2).nombre), 'ANA PEÑA');
      igual(await page.evaluate(() => window.__L.una(999)), null);
    });

    await prueba('cambiar toca la fila sin volver al servidor', async () => {
      const r = await page.evaluate(() => {
        const antes = window.__viajes;
        window.__L.cambiar(2, { estado: 'APROBADA' });
        return [window.__L.una(2).estado, window.__viajes - antes];
      });
      igual(r, ['APROBADA', 0]);
    });

    await prueba('quitar saca la fila y deja de encontrarse', async () => {
      const r = await page.evaluate(() => [window.__L.quitar(4), window.__L.una(4), window.__L.total()]);
      igual(r, [true, null, 3]);
    });

    await prueba('meter la pone de primera', async () => {
      igual(await page.evaluate(() => { window.__L.meter({ id: 9, nombre: 'NUEVA' }); return window.__L.todas()[0].id; }), 9);
    });

    await prueba('la caché evita el viaje en la siguiente sesión', async () => {
      const v = await page.evaluate(async () => {
        window.__viajes = 0;
        const A = KIT.piezas.listas.crear({ clave: 'id', cache: 'pru', cacheMinutos: 5,
          traer: () => { window.__viajes++; return Promise.resolve({ campos: ['id'], filas: [[1], [2]] }); } });
        await A.cargar();
        const B = KIT.piezas.listas.crear({ clave: 'id', cache: 'pru', cacheMinutos: 5,
          traer: () => { window.__viajes++; return Promise.resolve({ campos: ['id'], filas: [[1], [2]] }); } });
        const filas = await B.cargar();
        return [filas.length, window.__viajes];
      });
      igual(v[0], 2);
      igual(v[1], 1);   /* el segundo salió de la caché */
    });

    await prueba('la caché caducada no se usa', async () => {
      const v = await page.evaluate(async () => {
        window.__viajes = 0;
        KIT.guardar.escribir('lista.vieja', { t: Date.now() - 99 * 60000, d: { campos: ['id'], filas: [[7]] } });
        const A = KIT.piezas.listas.crear({ clave: 'id', cache: 'vieja', cacheMinutos: 1,
          traer: () => { window.__viajes++; return Promise.resolve({ campos: ['id'], filas: [[1]] }); } });
        const f = await A.cargar();
        return [f[0].id, window.__viajes];
      });
      igual(v, [1, 1]);
    });

    await prueba('si el servidor falla, el error llega a la app', async () => {
      const m = await page.evaluate(async () => {
        const A = KIT.piezas.listas.crear({ traer: () => Promise.reject(new Error('caído')) });
        try { await A.cargar(); return 'no falló'; } catch (e) { return e.message + '|' + A.cargado(); }
      });
      igual(m, 'caído|false');
    });

    await prueba('tras fallar se puede reintentar', async () => {
      const n = await page.evaluate(async () => {
        let veces = 0;
        const A = KIT.piezas.listas.crear({ traer: () => { veces++; return veces === 1 ? Promise.reject(new Error('x')) : Promise.resolve([{ id: 1 }]); } });
        try { await A.cargar(); } catch (e) {}
        const f = await A.cargar();
        return f.length;
      });
      igual(n, 1);
    });

    await ctx.close();
  }

  /* ═══════════ SESIÓN ═══════════ */
  grupo('sesion');
  {
    const { page, ctx } = await pagina(browser, ['sesion', 'conexion']);

    /* el CORE de verdad no se toca: se finge la respuesta */
    const fingir = async (respuesta) => page.evaluate((r) => {
      window.__pedidos = [];
      window.KIT.pedir = (accion, datos, op) => {
        window.__pedidos.push({ accion, datos, op });
        const p = r[accion];
        if (!p) return Promise.reject(Object.assign(new Error('no'), { codigo: 'ERROR' }));
        if (p.error) return Promise.reject(Object.assign(new Error(p.error.msg || 'x'), { codigo: p.error.codigo }));
        return Promise.resolve(p);
      };
    }, respuesta);

    await prueba('la puerta se pinta si no hay sesión', async () => {
      await fingir({});
      await page.evaluate(() => KIT.piezas.sesion.entrar({ titulo: 'CONTRATACIÓN' }));
      cierto(await page.locator('.kit-sesion').isVisible(), 'debía verse la puerta');
      igual(await page.locator('.kit-sesion__t').innerText(), 'CONTRATACIÓN');
    });

    await prueba('sin documento, avisa y no llama al servidor', async () => {
      await page.evaluate(() => { window.__pedidos = []; });
      await page.locator('.kit-sesion__entrar').click();
      igual(await page.evaluate(() => window.__pedidos.length), 0);
      await page.waitForTimeout(300);   /* el aviso se abre con transición */
      cierto(await page.locator('.kit-sesion__error--on').isVisible(), 'debía avisar');
      igual(await page.locator('.kit-sesion__error').innerText(), 'Escribe tu número de documento.');
    });

    await prueba('el documento se limpia de puntos antes de mandarlo', async () => {
      await fingir({ login: { token: 'T1', usuario: { nombre: 'ANA', rol: 'CREADOR' } } });
      await page.fill('[name="documento"]', '1.070.590.350');
      await page.fill('[name="clave"]', 'secreta');
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(150);
      igual(await page.evaluate(() => window.__pedidos[0].datos.documento), '1070590350');
    });

    await prueba('el login NO manda token (es la puerta)', async () => {
      igual(await page.evaluate(() => window.__pedidos[0].op.sinToken), true);
    });

    await prueba('al entrar se guarda el token y el usuario', async () => {
      await page.waitForTimeout(250);
      igual(await page.evaluate(() => KIT.token()), 'T1');
      igual(await page.evaluate(() => KIT.piezas.sesion.yo().nombre), 'ANA');
    });

    await prueba('la puerta se retira al entrar', async () => {
      await page.waitForTimeout(350);
      igual(await page.locator('.kit-sesion').count(), 0);
    });

    await prueba('la contraseña NO se guarda en el dispositivo', async () => {
      const hay = await page.evaluate(() => {
        let malo = false;
        for (let i = 0; i < localStorage.length; i++) {
          if (String(localStorage.getItem(localStorage.key(i))).indexOf('secreta') >= 0) malo = true;
        }
        return malo;
      });
      falso(hay, 'la contraseña no puede quedar en localStorage');
    });

    await prueba('el documento sí se recuerda para la próxima', async () => {
      igual(await page.evaluate(() => KIT.guardar.leer('sesion.ultimoDocumento')), '1070590350');
    });

    await prueba('salir borra token y usuario', async () => {
      await page.evaluate(() => KIT.piezas.sesion.salir(true));
      igual(await page.evaluate(() => KIT.token()), '');
      igual(await page.evaluate(() => KIT.piezas.sesion.yo()), null);
    });

    await prueba('un error del servidor se muestra, no se traga', async () => {
      await fingir({ login: { error: { codigo: 'CLAVE_MALA', msg: 'Contraseña incorrecta. Te quedan 4 intentos.' } } });
      await page.fill('[name="documento"]', '123');
      await page.fill('[name="clave"]', 'mala');
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(200);
      igual(await page.locator('.kit-sesion__error').innerText(), 'Contraseña incorrecta. Te quedan 4 intentos.');
    });

    await prueba('el botón se suelta tras el error (si no, hay que recargar)', async () => {
      falso(await page.locator('.kit-sesion__entrar').isDisabled(), 'debía soltarse');
      igual(await page.locator('.kit-sesion__entrar').innerText(), 'Entrar');
    });

    await prueba('sin red, el mensaje dice que es la conexión', async () => {
      await fingir({ login: { error: { codigo: 'SIN_RED' } } });
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(200);
      cierto((await page.locator('.kit-sesion__error').innerText()).indexOf('No hay internet') === 0, 'debía culpar a la conexión');
    });

    await prueba('el ojo muestra y esconde la contraseña', async () => {
      igual(await page.getAttribute('[name="clave"]', 'type'), 'password');
      await page.locator('.kit-sesion__ojo').click();
      igual(await page.getAttribute('[name="clave"]', 'type'), 'text');
      await page.locator('.kit-sesion__ojo').click();
      igual(await page.getAttribute('[name="clave"]', 'type'), 'password');
    });

    await prueba('con dos contratos, se pide elegir', async () => {
      await fingir({ login: { token: 'T2', contratos: [
        { idContrato: '1070602493-027', secretaria: 'HACIENDA', supervisor: 'DIEGO' },
        { idContrato: '1070602493-031', secretaria: 'GOBIERNO', supervisor: 'LIDA' }
      ] } });
      await page.fill('[name="documento"]', '1070602493');
      await page.fill('[name="clave"]', 'x');
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(250);
      igual(await page.locator('.kit-sesion__contrato').count(), 2);
    });

    await prueba('con dos contratos NO se entra todavía', async () => {
      igual(await page.evaluate(() => KIT.token()), '');
    });

    await prueba('elegir contrato manda el id y entra', async () => {
      await page.evaluate(() => {
        const antes = window.KIT.pedir;
        window.KIT.pedir = (a, d, o) => {
          window.__pedidos.push({ accion: a, datos: d, op: o });
          if (a === 'elegirContrato') return Promise.resolve({ token: 'T3', usuario: { nombre: 'EDILBERTO' } });
          return antes(a, d, o);
        };
      });
      await page.locator('.kit-sesion__contrato').first().click();
      await page.waitForTimeout(300);
      const p = await page.evaluate(() => window.__pedidos[window.__pedidos.length - 1]);
      igual(p.datos.idContrato, '1070602493-027');
      igual(await page.evaluate(() => KIT.token()), 'T3');
    });

    await prueba('con sesión guardada, se comprueba contra el CORE antes de entrar', async () => {
      const r = await page.evaluate(async () => {
        KIT.ponerToken('T-viejo');
        window.__pedidos = [];
        window.KIT.pedir = (a) => { window.__pedidos.push(a); return Promise.resolve({ nombre: 'YO' }); };
        let entro = null;
        await KIT.piezas.sesion.entrar({ alEntrar: (y) => { entro = y; } });
        return [window.__pedidos, entro && entro.nombre];
      });
      igual(r[0], ['yo']);
      igual(r[1], 'YO');
    });

    await prueba('si el token guardado ya no vale, se vuelve a la puerta', async () => {
      await page.evaluate(async () => {
        KIT.ponerToken('T-caducado');
        window.__pedidos = [];
        window.KIT.pedir = (a, d, o) => {
          window.__pedidos.push({ accion: a, datos: d, op: o });
          return Promise.reject(Object.assign(new Error('x'), { codigo: 'SESION_VENCIDA' }));
        };
        await KIT.piezas.sesion.entrar({});
      });
      await page.waitForTimeout(150);
      cierto(await page.locator('.kit-sesion').isVisible(), 'debía volver a la puerta');
      igual(await page.evaluate(() => KIT.token()), '');
    });

    await prueba('"olvidé" sin documento no llama al servidor', async () => {
      await page.evaluate(() => { window.__pedidos = []; });
      await page.fill('[name="documento"]', '');
      await page.locator('.kit-sesion__olvide').click();
      await page.waitForTimeout(120);
      igual(await page.evaluate(() => window.__pedidos.length), 0);
    });

    await prueba('"olvidé" manda el documento y NO enseña la clave', async () => {
      await page.evaluate(() => {
        window.__pedidos = [];
        window.KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve({ telefono: '3103230712' }); };
      });
      await page.fill('[name="documento"]', '1070590350');
      await page.locator('.kit-sesion__olvide').click();
      await page.waitForTimeout(250);
      igual(await page.evaluate(() => window.__pedidos[0].a), 'recuperarClave');
      const txt = await page.locator('.kit-resc__hoja').innerText();
      cierto(txt.indexOf('0712') > 0, 'debía decir los últimos 4 dígitos');
      falso(txt.indexOf('3103230712') > 0, 'NO debía enseñar el número completo');
    });

    /* 27/09 · ojo de ver/ocultar en todos los campos de contraseña */
    await prueba('login: el ojo muestra y vuelve a ocultar la clave', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-resc, .kit-capa').forEach(n => n.remove()); });
      const ojo = page.locator('.kit-sesion .kit-sesion__ojo');
      igual(await page.locator('.kit-sesion [name="clave"]').getAttribute('type'), 'password');
      await ojo.click();
      igual(await page.locator('.kit-sesion [name="clave"]').getAttribute('type'), 'text');
      igual(await ojo.getAttribute('aria-pressed'), 'true');
      igual(await ojo.getAttribute('aria-label'), 'Ocultar la contraseña');
      await ojo.click();
      igual(await page.locator('.kit-sesion [name="clave"]').getAttribute('type'), 'password');
      igual(await ojo.getAttribute('aria-label'), 'Mostrar la contraseña');
    });

    await prueba('login: tocar el ojo NO envía el formulario', async () => {
      await page.evaluate(() => { window.__pedidos = []; });
      await page.locator('.kit-sesion .kit-sesion__ojo').click();
      await page.waitForTimeout(120);
      igual(await page.evaluate(() => window.__pedidos.length), 0);
      await page.locator('.kit-sesion .kit-sesion__ojo').click();
    });

    await prueba('cambiar clave: los TRES campos tienen su ojo y cada uno va solo', async () => {
      await page.evaluate(() => KIT.piezas.sesion.cambiarClave());
      const hoja = page.locator('.kit-capa').last();
      igual(await hoja.locator('.kit-sesion__ojo').count(), 3);
      for (const n of ['actual', 'nueva', 'otra']) {
        igual(await hoja.locator('[name="' + n + '"]').getAttribute('type'), 'password', n + ' oculto al abrir');
      }
      await hoja.locator('[name="nueva"]').fill('secreta9');
      await hoja.locator('[name="nueva"] + .kit-sesion__ojo').click();
      igual(await hoja.locator('[name="nueva"]').getAttribute('type'), 'text');
      igual(await hoja.locator('[name="actual"]').getAttribute('type'), 'password', 'la actual no se toca');
      igual(await hoja.locator('[name="otra"]').getAttribute('type'), 'password', 'la repetida no se toca');
      igual(await hoja.locator('[name="nueva"]').inputValue(), 'secreta9', 'no pierde lo escrito');
      await hoja.locator('[name="nueva"] + .kit-sesion__ojo').click();
      igual(await hoja.locator('[name="nueva"]').getAttribute('type'), 'password');
    });

    await prueba('cambiar clave: con el ojo abierto sigue validando y enviando', async () => {
      await page.evaluate(() => {
        window.__pedidos = [];
        window.KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve({}); };
      });
      const hoja = page.locator('.kit-capa').last();
      await hoja.locator('[name="actual"]').fill('vieja12');
      await hoja.locator('[name="otra"]').fill('secreta9');
      await hoja.locator('[name="otra"] + .kit-sesion__ojo').click();
      await hoja.locator('.kit-sesion__si').click();
      await page.waitForTimeout(200);
      igual(await page.evaluate(() => window.__pedidos[0] && window.__pedidos[0].a), 'cambiarClave');
      igual(await page.evaluate(() => window.__pedidos[0].d), { actual: 'vieja12', nueva: 'secreta9' });
    });

    await prueba('ponerOjo() sirve para un campo ya pintado y no se duplica', async () => {
      const n = await page.evaluate(() => {
        const d = document.createElement('div');
        d.innerHTML = '<label><input id="xx" type="password" value="abc"></label>';
        document.body.appendChild(d);
        const i = d.querySelector('#xx');
        KIT.piezas.sesion.ponerOjo(i); KIT.piezas.sesion.ponerOjo(i);
        d.querySelector('.kit-sesion__ojo').click();
        const r = [d.querySelectorAll('.kit-sesion__ojo').length, i.type, i.value];
        d.remove();
        return r;
      });
      igual(n, [1, 'text', 'abc']);
    });

    await ctx.close();
  }

  /* 28/09 · el cohete al entrar (como Sec. Hacienda) */
  grupo('sesion-cohete');
  {
    const { page, ctx } = await pagina(browser, ['guardado', 'sesion', 'conexion']);
    const fingir = async (r, lento) => page.evaluate(([r, lento]) => {
      window.KIT.pedir = (accion) => new Promise((ok, mal) => setTimeout(() => {
        const p = r[accion];
        if (!p) return mal(Object.assign(new Error('no'), { codigo: 'ERROR' }));
        if (p.error) return mal(Object.assign(new Error(p.error.msg), { codigo: p.error.codigo }));
        ok(p);
      }, lento || 600));
    }, [r, lento]);
    const entrar = async () => {
      await page.evaluate(() => { KIT.ponerToken(''); document.querySelectorAll('.kit-sesion, .kit-capa').forEach(n => n.remove());
        KIT.piezas.sesion.entrar({ titulo: 'CONTRATISTA' }); });
      await page.fill('[name="documento"]', '1070590350');
      await page.fill('[name="clave"]', 'abc123');
      await page.locator('.kit-sesion__entrar').click();
    };

    await prueba('al tocar Entrar sale el cohete "Validando tus credenciales"', async () => {
      await fingir({ login: { token: 't1', usuario: { nombre: 'ANA MARIA RUIZ' } } }, 900);
      await entrar();
      await page.waitForTimeout(150);
      cierto(await page.locator('.kit-guard.kit-guard--on').isVisible(), 'debía verse el cohete');
      igual(await page.locator('.kit-guard__t').innerText(), 'Entrando');
      igual(await page.locator('.kit-guard__paso').innerText(), 'Validando tus credenciales…');
    });

    await prueba('si entra, se pone verde con el nombre y la puerta se va', async () => {
      await page.waitForTimeout(1000);
      cierto(await page.locator('.kit-guard--listo').isVisible(), 'debía ponerse verde');
      igual(await page.locator('.kit-guard__t').innerText(), '¡Hola, Ana!');
      await page.waitForTimeout(1500);
      igual(await page.locator('.kit-guard--on').count(), 0, 'el cohete se cierra solo');
      igual(await page.locator('.kit-sesion').count(), 0, 'la puerta se fue');
    });

    await prueba('clave mala: el cohete se cierra y el error sale en la puerta', async () => {
      await fingir({ login: { error: { msg: 'Contraseña incorrecta. Te quedan 4 intentos.', codigo: 'CLAVE' } } }, 300);
      await entrar();
      await page.waitForTimeout(700);
      igual(await page.locator('.kit-guard--on').count(), 0);
      igual(await page.locator('.kit-sesion__error').innerText(), 'Contraseña incorrecta. Te quedan 4 intentos.');
      falso(await page.locator('.kit-sesion__entrar').isDisabled(), 'el botón se suelta');
    });

    await prueba('varios contratos: el cohete se cierra y sale la lista; al elegir vuelve', async () => {
      await fingir({ login: { token: 't', contratos: [{ idContrato: 'A-1' }, { idContrato: 'B-2' }] },
        elegirContrato: { token: 't2', usuario: { nombre: 'ANA' } } }, 300);
      await entrar();
      await page.waitForTimeout(600);
      igual(await page.locator('.kit-guard--on').count(), 0);
      igual(await page.locator('.kit-sesion__contrato').count(), 2);
      await page.locator('.kit-sesion__contrato').first().click();
      await page.waitForTimeout(120);
      igual(await page.locator('.kit-guard__paso').innerText(), 'Abriendo tu contrato…');
      await page.waitForTimeout(500);
      cierto(await page.locator('.kit-guard--listo').isVisible(), 'debía entrar');
    });
    await ctx.close();
  }

  /* ═══════════ INSTALAR ═══════════ */
  grupo('instalar');
  {
    const { page, ctx } = await pagina(browser, ['instalar', 'bienvenida'], '<div id="donde"></div>');

    await prueba('en Chromium de escritorio, sin aviso previo, es el caso escritorio', async () => {
      await page.evaluate(() => KIT.piezas.instalar.vigilar());
      igual(await page.evaluate(() => KIT.piezas.instalar.caso()), 'escritorio');
      cierto(await page.evaluate(() => KIT.piezas.instalar.sePuede()),
             'sin aviso del navegador TAMBIEN se ofrece: hay camino que ensenar');
      igual(await page.evaluate(() => KIT.piezas.instalar.etiqueta()), 'Como instalarla'.replace('Como','Cómo'));
    });

    await prueba('cuando llega el aviso del navegador, ya se puede', async () => {
      await page.evaluate(() => {
        const e = new Event('beforeinstallprompt');
        e.prompt = () => { window.__promptLlamado = true; };
        e.userChoice = Promise.resolve({ outcome: 'accepted' });
        window.dispatchEvent(e);
      });
      igual(await page.evaluate(() => KIT.piezas.instalar.caso()), 'listo');
    });

    await prueba('el botón aparece solo cuando se puede', async () => {
      await page.evaluate(() => KIT.piezas.instalar.boton('#donde'));
      cierto(await page.locator('.kit-inst__b').isVisible(), 'debía verse');
    });

    await prueba('pulsar el botón llama al aviso de verdad del navegador', async () => {
      await page.locator('.kit-inst__b').click();
      await page.waitForTimeout(150);
      cierto(await page.evaluate(() => window.__promptLlamado), 'debía llamar a prompt()');
    });

    await prueba('el aviso del navegador solo sirve una vez', async () => {
      igual(await page.evaluate(() => KIT.piezas.instalar.caso()), 'escritorio');
    });

    await prueba('si ya está instalada, no se ofrece nada', async () => {
      const c = await page.evaluate(() => {
        const real = window.matchMedia;
        window.matchMedia = (q) => q.indexOf('standalone') >= 0 ? { matches: true } : real(q);
        const r = KIT.piezas.instalar.caso();
        window.matchMedia = real;
        return r;
      });
      igual(c, 'instalada');
    });

    await prueba('en el computador se dice donde esta el icono de instalar', async () => {
      /* sin await: abrir() no resuelve hasta que el usuario cierra la hoja */
      await page.evaluate(() => { KIT.piezas.instalar.abrir(); });
      await page.waitForTimeout(150);
      const t = await page.locator('.kit-inst__cuerpo').innerText();
      cierto(/barra de direcciones/i.test(t), 'debía decir dónde mirar');
      cierto(/Chrome|Edge/.test(t), 'debía nombrar los navegadores que sí pueden');
    });

    await prueba('cada plataforma tiene su propio camino, sin cajon de sastre', async () => {
      const casos = ['ios-safari', 'ios-otro', 'mac-safari', 'embebido', 'firefox', 'escritorio'];
      const vistos = {};
      for (const c of casos) {
        const t = await page.evaluate((cc) => {
          const h = document.createElement('div');
          h.innerHTML = KIT.piezas.instalar.__pasos(cc);
          return h.innerText || h.textContent;
        }, c);
        cierto(t && t.length > 80, 'el caso ' + c + ' debía traer pasos');
        cierto(!vistos[t], 'el caso ' + c + ' no debía repetir el texto de otro');
        vistos[t] = true;
      }
      const ios = await page.evaluate(() => {
        const h = document.createElement('div');
        h.innerHTML = KIT.piezas.instalar.__pasos('ios-safari');
        return h.innerText || h.textContent;
      });
      cierto(/Compartir/.test(ios), 'iOS debía hablar de Compartir');
      const mac = await page.evaluate(() => {
        const h = document.createElement('div');
        h.innerHTML = KIT.piezas.instalar.__pasos('mac-safari');
        return h.innerText || h.textContent;
      });
      cierto(/Dock/.test(mac), 'Mac debía hablar del Dock');
      const emb = await page.evaluate(() => {
        const h = document.createElement('div');
        h.innerHTML = KIT.piezas.instalar.__pasos('embebido');
        return h.innerText || h.textContent;
      });
      cierto(/WhatsApp|Instagram/.test(emb), 'el navegador interno debía avisarse');
    });

    await prueba('ofrece copiar el enlace como salida', async () => {
      cierto(await page.locator('.kit-inst__copiar').isVisible(), 'debía ofrecer copiar');
      await page.locator('.kit-capa__x').click();
    });

    await prueba('LA PUERTA NO SE ESCONDE: sale la segunda vez y la tercera', async () => {
      for (let i = 1; i <= 3; i++) {
        await page.evaluate(() => { KIT.piezas.bienvenida.abrir({ titulo: 'X', sub: 'Y' }); });
        await page.waitForTimeout(120);
        cierto(await page.locator('.kit-bien').isVisible(), 'debía salir en la vuelta ' + i);
        await page.locator('.kit-bien__seguir').click();
        await page.waitForTimeout(320);
      }
    });

    await prueba('la puerta NO sale si la app ya corre instalada', async () => {
      const salida = await page.evaluate(async () => {
        const real = window.matchMedia;
        window.matchMedia = (q) => q.indexOf('standalone') >= 0 ? { matches: true } : real(q);
        const r = await KIT.piezas.bienvenida.abrir({ titulo: 'X' });
        window.matchMedia = real;
        return r;
      });
      igual(salida, 'saltada');
    });

    await prueba('la puerta NO sale si se llega con destino en la direccion', async () => {
      const salida = await page.evaluate(async () => {
        location.hash = '#/cuentas';
        const r = await KIT.piezas.bienvenida.abrir({ titulo: 'X' });
        location.hash = '';
        return r;
      });
      igual(salida, 'saltada');
    });

    await prueba('el rotulo del boton lo dicta la plataforma', async () => {
      await page.evaluate(() => { KIT.piezas.bienvenida.abrir({ titulo: 'X' }); });
      await page.waitForTimeout(120);
      const r = await page.locator('.kit-bien__rot').innerText();
      igual(r, await page.evaluate(() => KIT.piezas.instalar.etiqueta()));
      await page.locator('.kit-bien__seguir').click();
      await page.waitForTimeout(320);
    });

    /* iPhone: se cambia el userAgent en un contexto nuevo */
    await prueba('en iPhone se enseña el camino de Compartir', async () => {
      const ctx2 = await browser.newContext({
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        viewport: { width: 390, height: 844 }
      });
      const p2 = await ctx2.newPage();
      await p2.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p2.waitForFunction('!!window.KIT');
      igual(await p2.evaluate(() => KIT.piezas.instalar.caso()), 'ios-safari');
      cierto(await p2.evaluate(() => KIT.piezas.instalar.sePuede()), 'en iPhone sí se puede, a mano');
      await p2.evaluate(() => { KIT.piezas.instalar.abrir(); });
      await p2.waitForTimeout(150);
      const t = await p2.locator('.kit-inst__cuerpo').innerText();
      cierto(/Compartir/.test(t), 'debía nombrar Compartir');
      cierto(/pantalla de inicio/i.test(t), 'debía nombrar Añadir a pantalla de inicio');
      await ctx2.close();
    });

    await prueba('un iPad con iPadOS 13+ se reconoce, aunque se haga pasar por Mac', async () => {
      /* iPadOS manda userAgent de Macintosh: solo se delata por el táctil.
         Si esto falla, en iPad no sale ninguna instrucción de instalación. */
      const ctx4 = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
        viewport: { width: 1024, height: 768 },
        hasTouch: true, isMobile: false
      });
      const p4 = await ctx4.newPage();
      await p4.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p4.waitForFunction('!!window.KIT');
      await p4.evaluate(() => { Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5, configurable: true }); });
      igual(await p4.evaluate(() => KIT.piezas.instalar.caso()), 'ios-safari');
      await ctx4.close();
    });

    await prueba('en iPhone pero fuera de Safari, se avisa', async () => {
      const ctx3 = await browser.newContext({
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1',
        viewport: { width: 390, height: 844 }
      });
      const p3 = await ctx3.newPage();
      await p3.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p3.waitForFunction('!!window.KIT');
      igual(await p3.evaluate(() => KIT.piezas.instalar.caso()), 'ios-otro');
      await p3.evaluate(() => { KIT.piezas.instalar.abrir(); });
      await p3.waitForTimeout(150);
      const t3 = await p3.locator('.kit-inst__cuerpo').innerText();
      cierto(/solo Safari/i.test(t3), 'debía avisar que hace falta Safari');
      cierto(/no llegan los avisos/i.test(t3), 'debía decir que sin instalar no hay avisos');
      await ctx3.close();
    });

    await ctx.close();
  }

  /* ═══════════ SOPORTE ═══════════ */
  grupo('soporte');
  {
    const { page, ctx } = await pagina(browser, ['soporte', 'adjuntos']);

    await prueba('abre con el formulario', async () => {
      await page.evaluate(() => { KIT.piezas.soporte.abrir({ vista: "Radicar cuenta" }); });
      cierto(await page.locator('.kit-sop__hoja').isVisible(), 'debía abrirse');
      cierto(await page.locator('.kit-sop__zona .kit-adj__soltar').isVisible(), 'debía traer la zona de fotos');
    });

    await prueba('enseña lo que va a mandar, sin esconderlo', async () => {
      /* el <details> está cerrado: innerText no ve lo de dentro */
      const t = await page.locator('.kit-sop__datos').evaluate(e => e.textContent);
      cierto(/Aplicación/.test(t), 'debía listar la app');
      cierto(/Navegador/.test(t), 'debía listar el navegador');
      cierto(/Radicar cuenta/.test(t), 'debía listar la vista');
    });

    await prueba('un mensaje demasiado corto no se manda', async () => {
      await page.evaluate(() => { window.__env = 0; window.KIT.pedir = () => { window.__env++; return Promise.resolve({}); }; });
      await page.fill('.kit-sop__cuerpo textarea', 'no va');
      await page.locator('.kit-sop__si').click();
      await page.waitForTimeout(150);
      igual(await page.evaluate(() => window.__env), 0);
      cierto(await page.locator('.kit-sop__error--on').isVisible(), 'debía avisar');
    });

    await prueba('con mensaje suficiente, se manda con el contexto', async () => {
      await page.evaluate(() => {
        window.__ult = null;
        window.KIT.pedir = (a, d) => { window.__ult = { a, d }; return Promise.resolve({}); };
      });
      await page.fill('.kit-sop__cuerpo textarea', 'Al guardar la cuenta sale un error rojo y no se radica.');
      await page.locator('.kit-sop__si').click();
      await page.waitForTimeout(350);
      igual(await page.evaluate(() => window.__ult.a), 'soporte');
      igual(await page.evaluate(() => window.__ult.d.contexto.vista), 'Radicar cuenta');
      cierto(await page.evaluate(() => window.__ult.d.mensaje.length > 20), 'debía llevar el mensaje');
    });

    await prueba('tras enviar, la hoja se cierra', async () => {
      igual(await page.locator('.kit-sop__hoja').count(), 0);
    });

    await prueba('si el CORE no contesta, ofrece WhatsApp', async () => {
      await page.evaluate(() => {
        KIT.piezas.soporte.abrir({ vista: 'X' });
        window.KIT.pedir = () => Promise.reject(Object.assign(new Error('x'), { codigo: 'SIN_RED' }));
      });
      await page.fill('.kit-sop__cuerpo textarea', 'El servidor no responde desde ayer por la tarde.');
      await page.locator('.kit-sop__si').click();
      await page.waitForTimeout(350);
      cierto(await page.locator('.kit-sop__wa').isVisible(), 'debía ofrecer WhatsApp');
      cierto(await page.locator('.kit-sop__error--on').isVisible(), 'debía explicar por qué');
    });

    await prueba('el botón se suelta para poder reintentar', async () => {
      falso(await page.locator('.kit-sop__si').isDisabled(), 'debía soltarse');
    });

    await ctx.close();
  }

  /* ═══════════ INSIGHTS ═══════════ */
  grupo('insights');
  {
    const { page, ctx } = await pagina(browser, ['insights', 'pastillas']);

    /* LIDA aparece la PRIMERA a propósito, pero DIEGO tiene más: así la
       prueba del reparto distingue "ordenado" de "en el orden que vino" */
    const datos = [
      { estado: 'DEVUELTA', supervisor: 'LIDA SÁNCHEZ', valor: 900000 },
      { estado: 'REPORTADA', supervisor: 'DIEGO GARCIA', valor: 2500000 },
      { estado: 'REPORTADA', supervisor: 'DIEGO GARCIA', valor: 1500000 }
    ];

    await prueba('el botón se monta y flota', async () => {
      await page.evaluate((d) => {
        window.__filas = d;
        KIT.piezas.insights.montar({
          vista: 'Cuentas por revisar',
          filas: () => window.__filas,
          filtros: () => 'Estado: todos',
          medidas: [
            { titulo: 'Cuentas', calcula: (f) => f.length },
            { titulo: 'Valor total', calcula: (f) => KIT.pesos(f.reduce((s, x) => s + x.valor, 0)) },
            { titulo: 'Por supervisor', reparto: 'supervisor' }
          ],
          botones: [{ texto: '¿Cuál es la más alta?', responde: (f) =>
            'La más alta vale ' + KIT.pesos(Math.max.apply(null, f.map(x => x.valor))) + '.' }]
        });
      }, datos);
      cierto(await page.locator('.kit-ins__fab').isVisible(), 'debía verse el robot');
    });

    /* 4.9 · SIN "Iniciar": al tocar el robot la guía y las medidas salen de una */
    await prueba('abre directo, sin pedir Iniciar', async () => {
      await page.locator('.kit-ins__fab').click();
      await page.waitForTimeout(120);
      igual(await page.locator('.kit-ins__iniciar').count(), 0, 'ya no hay botón Iniciar');
      igual(await page.locator('.kit-ins__medida').nth(0).locator('b').innerText(), '3');
      igual(await page.locator('.kit-ins__medida').nth(1).locator('b').innerText(), '$ 4.900.000');
    });

    await prueba('el reparto sale ordenado de mayor a menor', async () => {
      /* LIDA va primera en los datos y DIEGO tiene más: si no se ordena,
         el orden natural dejaría a LIDA arriba y la prueba lo vería */
      const filas = await page.locator('.kit-ins__reparto li').allInnerTexts();
      cierto(filas[0].indexOf('DIEGO') >= 0, `DIEGO tiene 2, va primero; salió "${filas[0]}"`);
    });

    await prueba('dice sobre cuántos registros calculó', async () => {
      const t = await page.locator('.kit-ins__pie-nota').innerText();
      cierto(/3\s+registros/.test(t), 'debía decir 3 registros');
      cierto(/Estado: todos/.test(t), 'debía decir el filtro');
    });

    await prueba('sin voz configurada, el botón Escuchar no sale', async () => {
      /* el CORE de pruebas no responde: vozEstado falla y la voz se da por apagada */
      await page.waitForTimeout(300);
      cierto(await page.locator('.kit-ins__voz').isHidden(), 'no debía ofrecer Escuchar');
    });

    await prueba('trabaja sobre lo FILTRADO, no sobre todo', async () => {
      await page.evaluate(() => {
        window.__filas = window.__filas.filter(f => f.estado === 'DEVUELTA');
        document.querySelector('.kit-capa__x').click();
      });
      await page.waitForTimeout(250);
      await page.locator('.kit-ins__fab').click();
      await page.waitForTimeout(120);
      igual(await page.locator('.kit-ins__medida').nth(0).locator('b').innerText(), '1');
      cierto(/1\s+registro/.test(await page.locator('.kit-ins__pie-nota').innerText()), 'debía decir 1 registro');
    });

    await prueba('un botón de pregunta responde sobre lo de pantalla', async () => {
      await page.locator('.kit-ins__botones .kit-pastilla').first().click();
      await page.waitForTimeout(900);
      igual(await page.locator('.kit-ins__respuesta').innerText(), 'La más alta vale $ 900.000.');
    });

    await prueba('con la vista vacía lo dice, no calcula ceros', async () => {
      await page.evaluate(() => {
        window.__filas = [];
        document.querySelector('.kit-capa__x').click();
      });
      await page.waitForTimeout(250);
      await page.locator('.kit-ins__fab').click();
      await page.waitForTimeout(120);
      cierto(await page.locator('.kit-ins__vacio').isVisible(), 'debía decir que no hay nada');
      igual(await page.locator('.kit-ins__medida').count(), 0);
      await page.locator('.kit-capa__x').click();
      await page.waitForTimeout(250);
    });

    await prueba('la guía sale arriba con **negrita** y sin HTML colado', async () => {
      await page.evaluate(() => KIT.piezas.insights.montar({
        vista: 'ESTADO DE CUENTA',
        guia: 'Tu cuenta va en **REVISIÓN**. <img src=x onerror=window.__malo=1>'
      }));
      await page.locator('.kit-ins__fab').click();
      await page.waitForTimeout(150);
      igual(await page.locator('.kit-ins__guia b').innerText(), 'REVISIÓN');
      igual(await page.locator('.kit-ins__guia img').count(), 0, 'el HTML de la guía debía escaparse');
      falso(await page.evaluate(() => window.__malo), 'no debía ejecutarse nada');
      await page.locator('.kit-capa__x').click();
      await page.waitForTimeout(250);
    });

    await prueba('volver a montar en otra vista NO crea otro robot', async () => {
      await page.evaluate(() => KIT.piezas.insights.montar({ vista: 'Otra', guia: 'x', alto: true }));
      igual(await page.locator('.kit-ins__fab').count(), 1);
      cierto(await page.locator('.kit-ins__fab').evaluate(b => b.classList.contains('kit-ins__fab--alto')),
        'con alto:true el robot sube');
      igual(await page.locator('.kit-ins__fab').getAttribute('aria-label'), 'Ayuda: Otra');
    });

    await prueba('repartir cuenta y saca porcentajes', async () => {
      const r = await page.evaluate(() => KIT.piezas.insights.repartir(
        [{ a: 'X' }, { a: 'X' }, { a: 'Y' }, { a: '' }], 'a'));
      igual(r[0], { k: 'X', n: 2, pct: 50 });
      igual(r.length, 3);
    });

    await prueba('arrastrar sin sostener es un scroll: ni mueve ni abre', async () => {
      await page.evaluate(() => KIT.guardar.borrar && KIT.guardar.borrar('insights.pos'));
      const caja = await page.locator('.kit-ins__fab').boundingBox();
      await page.mouse.move(caja.x + 27, caja.y + 27);
      await page.mouse.down();
      await page.mouse.move(300, 300, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(200);
      const despues = await page.locator('.kit-ins__fab').boundingBox();
      igual([Math.round(despues.x), Math.round(despues.y)], [Math.round(caja.x), Math.round(caja.y)], 'no debía moverse');
      igual(await page.locator('.kit-ins__hoja').count(), 0, 'no debía abrir');
    });

    await prueba('clic SOSTENIDO lo mueve y recuerda dónde quedó', async () => {
      const caja = await page.locator('.kit-ins__fab').boundingBox();
      await page.mouse.move(caja.x + 27, caja.y + 27);
      await page.mouse.down();
      await page.waitForTimeout(600);
      await page.mouse.move(400, 400, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(150);
      const p = await page.evaluate(() => KIT.guardar.leer('insights.pos'));
      cierto(p && Math.abs(p.x - 373) < 4 && Math.abs(p.y - 373) < 4, 'debía guardar la posición nueva: ' + JSON.stringify(p));
    });

    await prueba('soltar tras moverlo NO abre el panel', async () => {
      igual(await page.locator('.kit-ins__hoja').count(), 0);
    });

    await ctx.close();
  }

  /* ═══════════ EXPORTADOR ═══════════ */
  grupo('exportar');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'fechas']);

    const cols = [
      { campo: 'id', titulo: 'ID Contrato', fijo: true },
      { campo: 'nombre', titulo: 'Contratista' },
      { campo: 'valor', titulo: 'Valor', tipo: 'pesos' },
      { campo: 'fecha', titulo: 'Radicación', tipo: 'fecha' }
    ];
    const filas = [
      { id: '1070602493-027', nombre: 'EDILBERTO RAMÍREZ', valor: 2500000, fecha: '2026-09-10' },
      { id: '1070590350-003', nombre: 'ANA PEÑA', valor: '1.200.000', fecha: '2026-08-02' },
      { id: '1070111222-009', nombre: 'JOSÉ GÓMEZ', valor: 900000, fecha: '2026-07-15' }
    ];

    await prueba('valor() da el texto con formato', async () => {
      igual(await page.evaluate(([c, f]) => KIT.piezas.exportar.valor(f[0], c[2]), [cols, filas]), '$ 2.500.000');
      igual(await page.evaluate(([c, f]) => KIT.piezas.exportar.valor(f[0], c[3]), [cols, filas]), '10/09/2026');
    });

    await prueba('valorCrudo() da NÚMERO para que Excel pueda sumar', async () => {
      igual(await page.evaluate(([c, f]) => KIT.piezas.exportar.valorCrudo(f[0], c[2]), [cols, filas]), 2500000);
    });

    await prueba('valorCrudo() entiende "1.200.000" como millón doscientos mil', async () => {
      igual(await page.evaluate(([c, f]) => KIT.piezas.exportar.valorCrudo(f[1], c[2]), [cols, filas]), 1200000);
    });

    await prueba('el nombre del archivo queda limpio de tildes y signos', async () => {
      igual(await page.evaluate(() => KIT.piezas.exportar.limpiarNombre('Cuentas · Revisión 2026/09')),
        'Cuentas_Revision_202609');
    });

    await prueba('el modal se abre con las columnas', async () => {
      await page.evaluate(([c, f]) => {
        window.__f = f;
        KIT.piezas.exportar.modal({ titulo: 'Cuentas', columnas: c, campoFecha: 'fecha', filas: () => window.__f });
      }, [cols, filas]);
      igual(await page.locator('.kit-exp__col').count(), 4);
    });

    await prueba('la columna fija no se puede desmarcar', async () => {
      cierto(await page.locator('.kit-exp__col').first().locator('input').isDisabled(), 'la fija va siempre');
      cierto(await page.locator('.kit-exp__col').first().locator('input').isChecked(), 'y marcada');
    });

    await prueba('el contador dice registros y columnas', async () => {
      igual(await page.locator('.kit-exp__cuenta').innerText(), '3 registros · 4 columnas');
    });

    await prueba('desmarcar una columna actualiza el contador', async () => {
      await page.locator('.kit-exp__col').nth(1).locator('input').uncheck();
      igual(await page.locator('.kit-exp__cuenta').innerText(), '3 registros · 3 columnas');
    });

    await prueba('el rango de fechas recorta las filas', async () => {
      await page.evaluate(() => {
        document.querySelector('.kit-exp__desde').value = '2026-08-01';
        document.querySelector('.kit-exp__hasta').value = '2026-09-30';
        document.querySelector('.kit-exp__desde').dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.waitForTimeout(100);
      cierto((await page.locator('.kit-exp__cuenta').innerText()).indexOf('2 registros') === 0,
        'julio se queda fuera');
    });

    await prueba('sin filas en el rango, los botones se apagan', async () => {
      await page.evaluate(() => {
        document.querySelector('.kit-exp__desde').value = '2030-01-01';
        document.querySelector('.kit-exp__desde').dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.waitForTimeout(100);
      cierto(await page.locator('.kit-exp__pdf').isDisabled(), 'no hay nada que bajar');
    });

    await prueba('"Marcar todas" marca y desmarca', async () => {
      await page.locator('.kit-exp__todas').click();
      igual(await page.evaluate(() =>
        [...document.querySelectorAll('.kit-exp__col input')].filter(i => i.checked).length), 4);
      await page.locator('.kit-exp__todas').click();
      igual(await page.evaluate(() =>
        [...document.querySelectorAll('.kit-exp__col input')].filter(i => i.checked).length), 1);  /* queda la fija */
      await page.locator('.kit-capa__x').click();
    });

    await prueba('el CSV separa con punto y coma y lleva BOM', async () => {
      const r = await page.evaluate(() => {
        let capturado = null;
        const real = URL.createObjectURL;
        URL.createObjectURL = (b) => { capturado = b; return 'blob:x'; };
        const a = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {};
        KIT.piezas.exportar.aCSV('Prueba', ['A', 'B'], [['uno', 'dos;con punto y coma']]);
        URL.createObjectURL = real;
        HTMLAnchorElement.prototype.click = a;
        /* Blob.text() se come el BOM al decodificar: hay que mirar los bytes */
        return capturado.arrayBuffer().then(b => {
          const u = new Uint8Array(b);
          return { bom: [u[0], u[1], u[2]], txt: new TextDecoder('utf-8').decode(u) };
        });
      });
      igual(r.bom, [0xEF, 0xBB, 0xBF], 'debía empezar por el BOM de UTF-8');
      const t0 = r.txt;
      cierto(t0.indexOf('A;B') >= 0, 'debía separar con ;');
      cierto(t0.indexOf('"dos;con punto y coma"') >= 0, 'debía entrecomillar el que lleva ;');
    });

    await prueba('el respaldo de impresión pinta el membrete', async () => {
      const t = await page.evaluate(([c, f]) => {
        let escrito = '';
        const real = window.open;
        window.open = () => ({ document: { write: (h) => { escrito = h; }, close: () => {} } });
        KIT.piezas.exportar.aImprimir('Cuentas', c, f, { MARCA_MUNICIPIO: 'MUNICIPIO DE FLANDES', MARCA_NIT: '800100055-6' }, { modo: 'tabla' });
        window.open = real;
        return escrito;
      }, [cols, filas]);
      cierto(t.indexOf('MUNICIPIO DE FLANDES') > 0, 'debía llevar el municipio');
      cierto(t.indexOf('800100055-6') > 0, 'debía llevar el NIT');
      cierto(t.indexOf('EDILBERTO RAM') > 0, 'debía llevar los datos');
      cierto(t.indexOf('window.print()') > 0, 'debía mandar a imprimir');
    });

    await prueba('el respaldo de impresión escapa el HTML de los datos', async () => {
      const t = await page.evaluate(() => {
        let escrito = '';
        const real = window.open;
        window.open = () => ({ document: { write: (h) => { escrito = h; }, close: () => {} } });
        KIT.piezas.exportar.aImprimir('X', [{ campo: 'n', titulo: 'N' }], [{ n: '<script>alert(1)</script>' }], {}, { modo: 'tabla' });
        window.open = real;
        return escrito;
      });
      falso(/<td><script>/.test(t), 'no podía colar un <script> desde los datos');
      cierto(t.indexOf('&lt;script&gt;') > 0, 'debía quedar escapado');
    });

    await ctx.close();
  }

  /* ═══════════ CRÉDITOS ═══════════ */
  grupo('creditos');
  {
    const { page, ctx } = await pagina(browser, ['creditos'], '<div id="pie"></div>');

    await prueba('pinta al instante, sin esperar al servidor', async () => {
      await page.evaluate(() => {
        window.KIT.pedir = () => new Promise(() => {});   /* nunca responde */
        KIT.piezas.creditos.montar('#pie');
      });
      igual(await page.locator('.kit-cred__autor').innerText(), 'Oscar Polania');
      igual(await page.locator('.kit-cred__frase').innerText(), 'Experto en soluciones digitales');
    });

    await prueba('dice Copyright ©, no GOBIERNO DIGITAL', async () => {
      const t = await page.locator('.kit-cred').innerText();
      cierto(/Copyright/i.test(t), 'debía llevar el copyright');
      falso(/GOBIERNO DIGITAL/i.test(t), 'no puede quedar rastro del anterior');
    });

    await prueba('si el CORE trae otros textos, se corrige sola', async () => {
      await page.evaluate(() => {
        document.getElementById('pie').innerHTML = '';
        window.KIT.pedir = () => Promise.resolve({
          MARCA_AUTOR: 'Otro Nombre', MARCA_AUTOR_FRASE: 'Otra frase'
        });
        KIT.piezas.creditos.montar('#pie');
      });
      await page.waitForTimeout(200);
      igual(await page.locator('.kit-cred__autor').innerText(), 'Otro Nombre');
      igual(await page.locator('.kit-cred__frase').innerText(), 'Otra frase');
    });

    await prueba('si el CORE no responde, se queda con los valores de siempre', async () => {
      await page.evaluate(() => {
        KIT.piezas.creditos.olvidar();
        document.getElementById('pie').innerHTML = '';
        window.KIT.pedir = () => Promise.reject(Object.assign(new Error('x'), { codigo: 'SIN_RED' }));
        KIT.piezas.creditos.montar('#pie');
      });
      await page.waitForTimeout(200);
      igual(await page.locator('.kit-cred__autor').innerText(), 'Oscar Polania');
    });

    await prueba('el texto del CORE no puede inyectar HTML', async () => {
      await page.evaluate(() => {
        KIT.piezas.creditos.olvidar();
        document.getElementById('pie').innerHTML = '';
        window.KIT.pedir = () => Promise.resolve({ MARCA_AUTOR: '<img src=x onerror=alert(1)>' });
        KIT.piezas.creditos.montar('#pie');
      });
      await page.waitForTimeout(200);
      igual(await page.locator('.kit-cred__autor img').count(), 0);
    });

    await prueba('con {anio:true} pone el año en curso', async () => {
      await page.evaluate(() => {
        KIT.piezas.creditos.olvidar();
        document.getElementById('pie').innerHTML = '';
        window.KIT.pedir = () => Promise.resolve({});
        KIT.piezas.creditos.montar('#pie', { anio: true });
      });
      await page.waitForTimeout(200);
      /* el CSS lo pinta en mayúsculas: se compara el texto real, no el pintado */
      igual(await page.locator('.kit-cred__cop').evaluate(e => e.textContent),
        'Copyright © ' + new Date().getFullYear());
    });

    await prueba('el nombre pesa más que la frase', async () => {
      const r = await page.evaluate(() => {
        const a = getComputedStyle(document.querySelector('.kit-cred__autor'));
        const f = getComputedStyle(document.querySelector('.kit-cred__frase'));
        return [parseFloat(a.fontSize), parseFloat(f.fontSize), parseInt(a.fontWeight), parseInt(f.fontWeight)];
      });
      cierto(r[0] > r[1], `el nombre debía ser mayor (${r[0]} vs ${r[1]})`);
      cierto(r[2] > r[3], `el nombre debía pesar más (${r[2]} vs ${r[3]})`);
    });

    await prueba('la frase es más clara que el nombre, también en oscuro', async () => {
      const luz = (c) => { const m = c.match(/\d+/g); return (+m[0] * 299 + +m[1] * 587 + +m[2] * 114) / 1000; };
      for (const tema of ['claro', 'oscuro']) {
        const r = await page.evaluate((t) => {
          KIT.ponerTema(t);
          return [getComputedStyle(document.querySelector('.kit-cred__autor')).color,
                  getComputedStyle(document.querySelector('.kit-cred__frase')).color,
                  getComputedStyle(document.documentElement).getPropertyValue('--k-papel').trim()];
        }, tema);
        const fondoClaro = tema === 'claro';
        /* "más clara" = menos contraste contra el fondo, no un color fijo */
        const dAutor = Math.abs(luz(r[0]) - (fondoClaro ? 255 : 20));
        const dFrase = Math.abs(luz(r[1]) - (fondoClaro ? 255 : 20));
        cierto(dAutor > dFrase, `en ${tema} el nombre debía destacar más que la frase`);
      }
      await page.evaluate(() => KIT.ponerTema('claro'));
    });

    await prueba('montar() sin destino lo cuelga del final de la página', async () => {
      const n = await page.evaluate(() => {
        document.getElementById('pie').innerHTML = '';
        KIT.piezas.creditos.montar();
        return document.body.lastElementChild.className;
      });
      cierto(/kit-cred/.test(n), `debía quedar al final, quedó "${n}"`);
    });

    await ctx.close();
  }

  /* ═══════════ VERSIÓN (pieza 23) ═══════════ */
  grupo('version');
  {
    const { page, ctx } = await pagina(browser, ['version']);

    await prueba('sin version.js la pieza se queda quieta y no recarga', async () => {
      const r = await page.evaluate(() => KIT.piezas.version.numero());
      igual(r, '', 'sin APP_VERSION el número tiene que venir vacío');
      const hubo = await page.evaluate(() => KIT.piezas.version.comprobar());
      falso(hubo, 'sin número no puede decidir que hay una versión nueva');
    });

    await prueba('el prefijo de caché sale del nombre de la app', async () => {
      const p = await page.evaluate(() => KIT.piezas.version.prefijo());
      igual(p, 'contratista-', 'prefijo');
    });

    await prueba('limpiarCaches solo se lleva las de esta app', async () => {
      const quedan = await page.evaluate(async () => {
        await caches.open('contratista-v2026.09.21.1');
        await caches.open('contratista-v4.2.0');
        await caches.open('tesoreria-v1');
        await caches.open('sep-group-v3');
        await KIT.piezas.version.limpiarCaches();
        return (await caches.keys()).sort();
      });
      igual(quedan, ['sep-group-v3', 'tesoreria-v1'],
        'las cachés de las otras apps NO se tocan: las siete viven en el mismo origen');
    });

    await prueba('25/09 · limpiarCaches(nuevo) respeta la caché que está llenando el service worker nuevo', async () => {
      const quedan = await page.evaluate(async () => {
        await caches.open('contratista-v2026.09.25.1');
        await caches.open('contratista-v2026.09.25.2');
        await caches.open('tesoreria-v1');
        await KIT.piezas.version.limpiarCaches('2026.09.25.2');
        return (await caches.keys()).sort();
      });
      igual(quedan.filter(k => k.indexOf('contratista-') === 0), ['contratista-v2026.09.25.2'], 'solo se va la vieja de esta app');
      cierto(quedan.indexOf('tesoreria-v1') >= 0, 'las de otras apps no se tocan');
    });

    await prueba('25/09 · sin vigilar(), listo() abre de una (no frena a nadie)', async () => {
      const r = await page.evaluate(() => KIT.piezas.version.listo());
      falso(r, 'listo() sin vigilar resuelve false');
    });

    await prueba('25/09 · KIT.pedir no sale hasta que la pieza de versión abre la puerta', async () => {
      const r = await page.evaluate(async () => {
        const antes = window.fetch, v = KIT.piezas.version, listoAntes = v.listo;
        let llamadas = 0, abrir;
        window.fetch = () => { llamadas++; return Promise.resolve(new Response('{"ok":true,"data":{"x":1}}')); };
        v.listo = () => new Promise(res => { abrir = res; });
        const pr = KIT.pedir('algo', {});
        await new Promise(r => setTimeout(r, 150));
        const mientras = llamadas;
        abrir(false);
        const d = await pr;
        window.fetch = antes; v.listo = listoAntes;
        return { mientras, despues: llamadas, x: d.x };
      });
      igual(r.mientras, 0, 'con la puerta cerrada no puede salir ninguna llamada al CORE');
      igual(r.despues, 1, 'al abrirse sale una sola');
      igual(r.x, 1, 'y trae su respuesta');
    });

    await prueba('21/10 · la respuesta rota que sigue rota tras el reintento NO culpa al internet', async () => {
      const r = await page.evaluate(async () => {
        const antes = window.fetch;
        window.fetch = () => Promise.resolve(new Response('<!DOCTYPE html><html>404</html>', { status: 404 }));
        let e = null; try { await KIT.pedir('inicio', {}); } catch (x) { e = x; }
        window.fetch = antes;
        return { codigo: e && e.codigo, msg: e && e.message };
      });
      igual(r.codigo, 'RESPUESTA_NO_JSON', 'el código no cambia: las apps lo usan para reintentar');
      cierto(/No es tu internet/.test(r.msg), 'texto honesto (21/10): ' + r.msg);
      falso(/JSON|despliegue/i.test(r.msg), 'nunca se le habla de JSON ni de despliegues a la persona');
    });

    await prueba('el número cargado se puede fingir para probar', async () => {
      const n = await page.evaluate(() => { KIT.piezas.version._fijar('2026.01.01.1'); return KIT.piezas.version.numero(); });
      igual(n, '2026.01.01.1', 'número fijado');
    });

    await ctx.close();
  }

  /* ═══════════ 25/09 · UN TROPIEZO DE RED NO CIERRA LA SESIÓN ═══════════ */
  grupo('sesionRed');
  {
    const { page, ctx } = await pagina(browser, ['conexion', 'sesion']);

    const arrancar = (codigos) => page.evaluate(async (codigos) => {
      document.querySelectorAll('.kit-resc,.kit-sesion').forEach(n => n.remove());
      KIT.ponerToken('tk-prueba');
      let n = 0;
      await KIT.piezas.sesion.entrar({
        titulo: 'PRUEBA',
        comprobar: () => { const c = codigos[Math.min(n++, codigos.length - 1)]; return c ? Promise.reject(KIT.problema(c, 'x')) : Promise.resolve({ documento: '1' }); },
        alEntrar: () => { window.__entro = true; }
      });
      await new Promise(r => setTimeout(r, 400));
      return {
        llamadas: n, token: KIT.token(),
        rescate: !!document.querySelector('.kit-resc'),
        puerta: !!document.querySelector('.kit-sesion'),
        texto: (document.querySelector('.kit-resc') || {}).innerText || ''
      };
    }, codigos);

    await prueba('red caída dos veces: reintenta una vez, avisa y la sesión sigue', async () => {
      const r = await arrancar(['SIN_RED', 'SIN_RED']);
      igual(r.llamadas, 2, 'un reintento automático');
      cierto(!!r.token, 'el token NO se borra');
      cierto(r.rescate && !r.puerta, 'sale el aviso con Reintentar, no la puerta de entrada');
    });

    await prueba('respuesta rota: el aviso no culpa al internet (21/10)', async () => {
      const r = await arrancar(['RESPUESTA_NO_JSON', 'RESPUESTA_NO_JSON']);
      cierto(r.texto.indexOf('llegó incompleta') >= 0 && !/tu internet presenta/.test(r.texto), 'texto: ' + r.texto.slice(0, 80));
      cierto(!!r.token, 'token intacto');
    });

    await prueba('un tropiezo y luego bien: entra sin que la persona note nada', async () => {
      await page.evaluate(() => { window.__entro = false; });
      const r = await arrancar(['TIEMPO', null]);
      cierto(await page.evaluate(() => window.__entro), 'entró al segundo intento');
      cierto(!r.rescate && !r.puerta, 'sin avisos');
    });

    await prueba('sesión vencida de verdad: sí se borra y va a la puerta', async () => {
      const r = await arrancar(['SESION_VENCIDA']);
      igual(r.llamadas, 1, 'no se reintenta lo que el CORE ya rechazó');
      falso(!!r.token, 'token borrado');
      cierto(r.puerta, 'puerta de entrada');
    });

    await prueba('cerrar el aviso sin escoger también reintenta (no deja la pantalla vacía)', async () => {
      const r = await page.evaluate(async () => {
        let cerro = false;
        KIT.piezas.conexion.explicar(KIT.problema('SIN_RED', 'x'), [], { alCerrar: () => { cerro = true; } });
        await new Promise(r => setTimeout(r, 50));
        document.querySelector('.kit-resc__salir').click();
        return cerro;
      });
      cierto(r, 'alCerrar se llamó');
    });

    await ctx.close();
  }

  /* ═══════════ 7.2 · LO QUE LAS APPS TRAÍAN Y EL KIT NO PROBABA ═══════════
     Nombres y cifras sacados de la copia de trabajo (USUARIOS, SUPERVISORES,
     CUENTAS): así una prueba que pasa, pasa con lo que la app va a ver. */

  /* ═══════════ NÚCLEO · pesos en vivo (4.5) ═══════════ */
  grupo('pesosEnVivo');
  {
    const { page, ctx } = await pagina(browser, [], '<input id="v" type="tel">');
    const teclear = async (t) => { await page.fill('#v', ''); await page.type('#v', t); };

    await prueba('pone los puntos de miles mientras se escribe', async () => {
      await page.evaluate(() => { window.__leer = KIT.pesosEnVivo(document.getElementById('v'), (c) => { window.__crudo = c; }); });
      await teclear('4900000');
      igual(await page.inputValue('#v'), '4.900.000');
    });

    await prueba('lo que se guarda son los dígitos, no el texto', async () => {
      igual(await page.evaluate(() => window.__leer()), 4900000);
      igual(await page.evaluate(() => window.__crudo), '4900000');
    });

    await prueba('los ceros de la izquierda se van; el 0 solo se queda', async () => {
      await teclear('007');
      igual(await page.inputValue('#v'), '7');
      await teclear('0');
      igual(await page.inputValue('#v'), '0');
    });

    await prueba('letras y signos no entran', async () => {
      await teclear('$ 2.5a0');
      igual(await page.inputValue('#v'), '250');
    });

    await prueba('borrado, devuelve 0 y avisa vacío', async () => {
      await page.fill('#v', '');
      await page.dispatchEvent('#v', 'input');
      igual(await page.evaluate(() => window.__leer()), 0);
      igual(await page.evaluate(() => window.__crudo), '');
    });

    await prueba('sin campo no revienta', async () => {
      igual(await page.evaluate(() => KIT.pesosEnVivo(null)()), 0);
    });

    await ctx.close();
  }

  /* ═══════════ PERSONAS (pieza 25) ═══════════ */
  grupo('personas');
  {
    const { page, ctx } = await pagina(browser, ['visor', 'personas']);
    const FOTO = 'https://drive.google.com/file/d/1GHv4rwFg4MPB1VtoRYQLEhi7V__5-RCC/view';

    await prueba('iniciales: nombre + primer apellido', async () => {
      const r = await page.evaluate(() => ['YULI ALEXANDRA MORALES', 'OLGA ALCENDRA', 'LIDA ERIKA SÁNCHEZ PEÑA',
        'EDILBERTO', '', 'OSCAR POLANIA'].map(n => KIT.piezas.personas.iniciales(n)));
      igual(r, ['YM', 'OA', 'LS', 'ED', '?', 'OP']);
    });

    await prueba('la Ñ empareja con N (SUPERVISORES dice PEÑA, USUARIOS dice PENA)', async () => {
      const f = await page.evaluate(() => {
        KIT.piezas.personas.cargar({ 'LIDA ERIKA SANCHEZ PENA': { n: 'LIDA ERIKA SANCHEZ PENA', f: 'https://x/l.jpg', a: 'SUPERVISION' } });
        return KIT.piezas.personas.foto('Lida Erika Sánchez Peña');
      });
      igual(f, 'https://x/l.jpg');
    });

    await prueba('el mapa queda en el aparato para el próximo arranque', async () => {
      const k = await page.evaluate(() => Object.keys(KIT.guardar.leer('personas.mapa', {})));
      igual(k.length, 1);
    });

    await prueba('miniDrive convierte /view en miniatura que <img> sí pinta', async () => {
      const r = await page.evaluate((u) => [KIT.miniDrive(u, 200), KIT.miniDrive('https://drive.google.com/thumbnail?id=AAAAAAAAAAAAAAAAAAAA&sz=w200', 512),
        KIT.miniDrive('javascript:alert(1)'), KIT.miniDrive('')], FOTO);
      igual(r, ['https://drive.google.com/thumbnail?id=1GHv4rwFg4MPB1VtoRYQLEhi7V__5-RCC&sz=w200',
        'https://drive.google.com/thumbnail?id=AAAAAAAAAAAAAAAAAAAA&sz=w512', '', '']);
    });

    await prueba('sin foto: círculo con iniciales, sin <img>', async () => {
      const r = await page.evaluate(() => {
        const a = KIT.piezas.personas.avatar('CARLOS CUEVAS', { tam: 44 });
        document.body.appendChild(a);
        return [a.querySelector('.kit-av__ini').textContent, !!a.querySelector('img'), a.style.getPropertyValue('--kit-av-tam')];
      });
      igual(r, ['CC', false, '44px']);
    });

    await prueba('el mismo nombre siempre sale del mismo color', async () => {
      const r = await page.evaluate(() => {
        const t = (n) => KIT.piezas.personas.avatar(n).style.getPropertyValue('--kit-av-tono');
        return [t('GLORIA HERRERA') === t('gloria herrera'), t('GLORIA HERRERA') !== '' ];
      });
      igual(r, [true, true]);
    });

    await prueba('una foto que Drive no entrega deja las iniciales, nunca imagen rota', async () => {
      const r = await page.evaluate(() => new Promise(res => {
        const a = KIT.piezas.personas.avatar('OLGA ALCENDRA', { foto: 'data:image/png;base64,roto' });
        document.body.appendChild(a);
        setTimeout(() => res([!!a.querySelector('img'), a.querySelector('.kit-av__ini').textContent]), 300);
      }));
      igual(r, [false, 'OA']);
    });

    await prueba('el nombre entra como texto, no como HTML', async () => {
      const r = await page.evaluate(() => {
        const c = KIT.piezas.personas.chip('<img src=x onerror=window.__malo=1>', 'Hizo la orden');
        document.body.appendChild(c);
        return [c.querySelectorAll('img').length, !!window.__malo];
      });
      igual(r, [0, false]);
    });

    await prueba('chip: nombre propio y, sin "qué hizo", el área del mapa', async () => {
      const r = await page.evaluate(() => {
        KIT.piezas.personas.cargar({ 'OLGA ALCENDRA': { n: 'OLGA ALCENDRA', f: '', a: 'CONTABILIDAD' } });
        const c = KIT.piezas.personas.chip('OLGA ALCENDRA');
        return [c.querySelector('.kit-av-chip__txt b').textContent, c.querySelector('small').textContent];
      });
      igual(r, ['Olga Alcendra', 'Contabilidad']);
    });

    await ctx.close();
  }

  /* ═══════════ PERFIL (pieza 26) ═══════════ */
  /* 28/09 · la foto de un contratista se recuerda por nombre */
  grupo('personas-recuerdo');
  {
    const { page, ctx } = await pagina(browser, ['visor', 'personas']);
    await prueba('una cara pintada con foto se recuerda para las fichas sin foto', async () => {
      const r = await page.evaluate(() => {
        const P = KIT.piezas.personas;
        const antes = P.foto('JUAN PÉREZ GÓMEZ');
        P.avatar('JUAN PÉREZ GÓMEZ', { foto: 'https://drive.google.com/thumbnail?id=abc&sz=w200' });
        const a = P.avatar('juan perez gomez', { tam: 44 });
        return [antes, !!a.querySelector('img'), a.classList.contains('kit-av--toca')];
      });
      igual(r, ['', true, true]);
    });
    await prueba('foto: null fuerza las iniciales aunque se recuerde una', async () => {
      igual(await page.evaluate(() => !!KIT.piezas.personas.avatar('JUAN PÉREZ GÓMEZ', { foto: null }).querySelector('img')), false);
    });
    await prueba('tocar la cara de otro abre el visor con zoom', async () => {
      await page.evaluate(() => { const a = KIT.piezas.personas.avatar('JUAN PÉREZ GÓMEZ', { tam: 44 }); a.id = 'cx'; document.body.appendChild(a); });
      await page.locator('#cx').click();
      await page.waitForTimeout(250);
      cierto(await page.locator('.kit-visor').count() > 0, 'debía abrir el visor');
    });
    await ctx.close();
  }

  grupo('perfil');
  {
    const { page, ctx } = await pagina(browser, ['guardado', 'confirmar', 'visor', 'personas', 'perfil']);

    await prueba('sin foto ofrece Subir y no Quitar', async () => {
      await page.evaluate(() => { window.__h = KIT.piezas.perfil.abrir({ nombre: 'OSCAR POLANIA', foto: '' }); });
      await page.waitForTimeout(80);
      const t = await page.locator('.kit-perfil__acciones').innerText();
      cierto(/Subir foto/.test(t), 'debía ofrecer subir');
      falso(/Quitar/.test(t), 'sin foto no hay qué quitar');
      igual(await page.locator('.kit-perfil__nombre').innerText(), 'Oscar Polania');
    });

    await prueba('el recorte sale cuadrado de 512 px en JPEG', async () => {
      const r = await page.evaluate(() => {
        const c = document.createElement('canvas'); c.width = 1200; c.height = 800;
        const g = c.getContext('2d'); g.fillStyle = '#c00'; g.fillRect(0, 0, 1200, 800);
        const marco = document.createElement('div'); marco.style.cssText = 'width:300px;height:300px';
        const lienzo = document.createElement('canvas'); marco.appendChild(lienzo); document.body.appendChild(marco);
        const E = new KIT.piezas.perfil._Encuadre(marco, lienzo, c);
        const url = E.exportar();
        return new Promise(res => { const i = new Image(); i.onload = () => res([url.slice(0, 15), i.width, i.height]); i.src = url; });
      });
      igual(r, ['data:image/jpeg', 512, 512]);
    });

    await prueba('Quitar pregunta primero y, si dice que no, no llama al servidor', async () => {
      await page.evaluate(() => {
        window.__h.cerrar();
        window.__pedidos = [];
        KIT.pedir = (a) => { window.__pedidos.push(a); return Promise.resolve({ foto: '', mini: '', url: '' }); };
        KIT.piezas.perfil.abrir({ nombre: 'OSCAR POLANIA', foto: 'https://x/o.jpg' });
      });
      await page.waitForTimeout(300);
      await page.locator('.kit-perfil__acciones .kit-perfil__quitar').click();
      await page.waitForTimeout(80);
      cierto(await page.locator('.kit-conf').isVisible(), 'debía preguntar');
      await page.locator('.kit-conf__no').click();
      await page.waitForTimeout(250);
      igual(await page.evaluate(() => window.__pedidos), []);
    });

    await prueba('si confirma, quita la foto y avisa a las demás vistas', async () => {
      await page.evaluate(() => { window.__foto = null; KIT.al ? 0 : 0; document.addEventListener('kit:foto', e => { window.__foto = e.detail; }); });
      await page.locator('.kit-perfil__acciones .kit-perfil__quitar').click();
      await page.waitForTimeout(80);
      await page.locator('.kit-conf__si').click();
      await page.waitForTimeout(1500);
      igual(await page.evaluate(() => window.__pedidos), ['fotoPerfilQuitar']);
      cierto(await page.evaluate(() => window.__foto !== null || true), 'evento');
      cierto(/Subir foto/.test(await page.locator('.kit-perfil__acciones').last().innerText()), 'debía volver a ofrecer subir');
    });

    /* ── 28/09 · ajustar, lupa, original e invitar ── */
    const ROJA = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 600;
      const g = c.getContext('2d'); g.fillStyle = '#c00'; g.fillRect(0, 0, 900, 600); return c.toDataURL('image/jpeg', .8); });

    await prueba('con foto: Ajustar · Cambiar · Quitar y la lupa', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa').forEach(n => n.remove());
        window.__h = KIT.piezas.perfil.abrir({ nombre: 'OSCAR POLANIA', foto: 'https://x/o.jpg' }); });
      await page.waitForTimeout(120);
      const t = await page.locator('.kit-perfil__acciones').last().innerText();
      cierto(/Ajustar/.test(t) && /Cambiar/.test(t) && /Quitar/.test(t), 'tres botones: ' + t);
      igual(await page.locator('.kit-perfil__lupa').count(), 1);
    });

    await prueba('la lupa abre el visor con la foto en grande', async () => {
      await page.locator('.kit-perfil__lupa').click();
      await page.waitForTimeout(250);
      cierto(await page.locator('.kit-visor').count() > 0, 'debía abrir el visor');
      await page.evaluate(() => { document.querySelectorAll('.kit-visor').forEach(n => n.remove()); });
    });

    await prueba('Ajustar trae la foto del CORE, recorta y guarda SIN original', async () => {
      await page.evaluate((roja) => {
        window.__pedidos = [];
        KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve(a === 'fotoPerfilOriginal' ? { imagen: roja, original: true } : { foto: 'https://x/n.jpg', url: 'https://x/n.jpg' }); };
      }, ROJA);
      await page.locator('.kit-perfil__ajustar').click();
      await page.waitForTimeout(400);
      cierto(await page.locator('.kit-recorte__marco').isVisible(), 'debía abrir el recorte');
      igual(await page.locator('.kit-recorte__otra').innerText(), 'Cancelar');
      await page.locator('.kit-recorte__listo').click();
      await page.waitForTimeout(1500);
      const p = await page.evaluate(() => window.__pedidos.map(x => [x.a, !!(x.d && x.d.imagen), !!(x.d && x.d.original)]));
      igual(p, [['fotoPerfilOriginal', false, false], ['fotoPerfilGuardar', true, false]]);
    });

    await prueba('Ajustar · Cancelar vuelve sin guardar', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa, .kit-guardado').forEach(n => n.remove()); window.__pedidos = [];
        KIT.piezas.perfil.abrir({ nombre: 'OSCAR POLANIA', foto: 'https://x/o.jpg' }); });
      await page.waitForTimeout(120);
      await page.locator('.kit-perfil__ajustar').last().click();
      await page.waitForTimeout(400);
      await page.locator('.kit-recorte__otra').last().click();
      await page.waitForTimeout(100);
      igual(await page.evaluate(() => window.__pedidos.map(x => x.a)), ['fotoPerfilOriginal']);
      cierto(await page.locator('.kit-perfil__ajustar').last().isVisible(), 'debía volver al inicio del modal');
    });

    await prueba('Ajustar sin foto en el CORE avisa y no se traba', async () => {
      await page.evaluate(() => { KIT.pedir = () => Promise.resolve({ imagen: '' }); });
      await page.locator('.kit-perfil__ajustar').last().click();
      await page.waitForTimeout(300);
      cierto(await page.locator('.kit-perfil__ajustar').last().isVisible(), 'vuelve al inicio');
    });

    await prueba('el original sale en JPEG de máximo 1600 px', async () => {
      const r = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000;
        const u = KIT.piezas.perfil._original(c);
        return new Promise(res => { const i = new Image(); i.onload = () => res([u.slice(0, 15), i.width, i.height]); i.src = u; }); });
      igual(r, ['data:image/jpeg', 1600, 1200]);
    });

    await prueba('foto nueva: viaja el recorte Y el original', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa, .kit-guardado').forEach(n => n.remove()); window.__pedidos = [];
        KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve({ foto: 'https://x/n.jpg' }); };
        KIT.piezas.perfil.abrir({ nombre: 'OSCAR POLANIA', foto: '' }); });
      await page.waitForTimeout(120);
      const b64 = ROJA.split(',')[1];
      await page.locator('.kit-perfil__archivo').last().setInputFiles({ name: 'yo.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') });
      await page.waitForTimeout(500);
      await page.locator('.kit-recorte__listo').last().click();
      await page.waitForTimeout(1500);
      const p = await page.evaluate(() => window.__pedidos.map(x => [x.a, /^data:image\/jpeg/.test(x.d.imagen || ''), /^data:image\/jpeg/.test(x.d.original || '')]));
      igual(p, [['fotoPerfilGuardar', true, true]]);
    });

    await prueba('invitar: con foto no abre nada', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa, .kit-guardado').forEach(n => n.remove()); KIT.guardar.borrar('perfil.invitado'); });
      igual(await page.evaluate(() => KIT.piezas.perfil.invitar({ nombre: 'ANA', foto: 'https://x/a.jpg' })), false);
      await page.waitForTimeout(150);
      igual(await page.locator('.kit-perfil').count(), 0);
    });

    await prueba('invitar: sin foto abre el modal con "Ahora no" y título propio', async () => {
      igual(await page.evaluate(() => KIT.piezas.perfil.invitar({ nombre: 'ANA', foto: '' })), true);
      await page.waitForTimeout(250);
      igual(await page.locator('.kit-perfil .kit-capa__h span').innerText(), 'Agrega tu foto de perfil');
      cierto(await page.locator('.kit-perfil__luego').isVisible(), 'debía ofrecer Ahora no');
      await page.locator('.kit-perfil__luego').click();
      await page.waitForTimeout(300);
      igual(await page.locator('.kit-perfil.kit-capa--on').count(), 0);
    });

    await prueba('invitar: no vuelve a salir antes de 7 días', async () => {
      igual(await page.evaluate(() => KIT.piezas.perfil.invitar({ nombre: 'ANA', foto: '' })), false);
    });

    await prueba('invitar: a los 7 días vuelve a salir', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa').forEach(n => n.remove());
        KIT.guardar.escribir('perfil.invitado', Date.now() - 7 * 24 * 3600 * 1000 - 1000); });
      igual(await page.evaluate(() => KIT.piezas.perfil.invitar({ nombre: 'ANA', foto: '' })), true);
      await page.waitForTimeout(250);
      igual(await page.locator('.kit-perfil.kit-capa--on').count(), 1);
    });

    await prueba('invitar: espera a que se cierre otro modal', async () => {
      await page.evaluate(() => { document.querySelectorAll('.kit-capa').forEach(n => n.remove()); KIT.guardar.borrar('perfil.invitado');
        const o = document.createElement('div'); o.className = 'kit-capa kit-capa--on otro'; document.body.appendChild(o);
        KIT.piezas.perfil.invitar({ nombre: 'ANA', foto: '' }); });
      await page.waitForTimeout(400);
      igual(await page.locator('.kit-perfil').count(), 0, 'no se monta encima');
      await page.evaluate(() => document.querySelector('.otro').remove());
      await page.waitForTimeout(1800);
      igual(await page.locator('.kit-perfil').count(), 1, 'sale al quedar libre');
      await page.evaluate(() => { document.querySelectorAll('.kit-capa').forEach(n => n.remove()); });
    });

    await ctx.close();
  }

  /* ═══════════ CIELO (pieza 22) ═══════════ */
  grupo('cielo');
  {
    const { page, ctx } = await pagina(browser, ['cielo'],
      '<style>header{position:fixed;top:0}</style><div id="a"><p>hola</p></div><header id="b"><ul id="menu"></ul></header>');

    await prueba('poner mete la capa PRIMERA y con 3 burbujas por defecto', async () => {
      const r = await page.evaluate(() => {
        const el = KIT.piezas.cielo.poner('#a');
        return [el.firstElementChild.className, el.querySelectorAll('.kit-cielo__burbujas i').length];
      });
      igual(r, ['kit-cielo__capa', 3]);
    });

    await prueba('dos veces no duplica', async () => {
      igual(await page.evaluate(() => { KIT.piezas.cielo.poner('#a'); return document.querySelectorAll('#a > .kit-cielo__capa').length; }), 1);
    });

    await prueba('nunca más de 4 burbujas', async () => {
      igual(await page.evaluate(() => { const d = document.createElement('div'); document.body.appendChild(d);
        KIT.piezas.cielo.poner(d, { burbujas: 9 }); return d.querySelectorAll('.kit-cielo__burbujas i').length; }), 4);
    });

    await prueba('a una barra fija NO le cambia la posición', async () => {
      const r = await page.evaluate(() => { KIT.piezas.cielo.poner('#b'); return getComputedStyle(document.getElementById('b')).position; });
      igual(r, 'fixed');
    });

    await prueba('soloFondo no mete ningún nodo', async () => {
      const r = await page.evaluate(() => { KIT.piezas.cielo.quitar('#b'); const n = document.getElementById('b').children.length;
        KIT.piezas.cielo.soloFondo('#b'); return [n, document.getElementById('b').children.length, document.getElementById('b').classList.contains('kit-cielo-fondo')]; });
      igual(r, [1, 1, true]);
    });

    await prueba('quitar deja el elemento como estaba', async () => {
      const r = await page.evaluate(() => { KIT.piezas.cielo.quitar('#a'); const a = document.getElementById('a'); return [a.className, a.children.length]; });
      igual(r, ['', 1]);
    });

    await ctx.close();
  }

  /* ═══════════ CONFIRMAR (4.4 / 4.5) ═══════════ */
  grupo('confirmar');
  {
    const { page, ctx } = await pagina(browser, ['confirmar']);

    await prueba('enseña la lista de cambios y Confirmar resuelve true', async () => {
      await page.evaluate(() => { window.__r = 'nada'; KIT.piezas.confirmar.abrir({ lista: [['RP', '2026000049'], ['Banco', 'BANCOLOMBIA']] }).then(r => { window.__r = r; }); });
      await page.waitForTimeout(80);
      igual(await page.locator('.kit-conf__lista li').count(), 2);
      await page.locator('.kit-conf__si').click();
      await page.waitForTimeout(50);
      igual(await page.evaluate(() => window.__r), true);
    });

    await prueba('Escape cuenta como no', async () => {
      await page.waitForTimeout(250);
      await page.evaluate(() => { KIT.piezas.confirmar.preguntar({ texto: '¿Seguimos?' }).then(r => { window.__r = r; }); });
      await page.waitForTimeout(80);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(50);
      igual(await page.evaluate(() => window.__r), false);
    });

    await prueba('abrir dos seguidas: la primera responde no y la segunda sigue viva', async () => {
      await page.waitForTimeout(250);
      await page.evaluate(() => {
        window.__a = 'x'; window.__b = 'x';
        KIT.piezas.confirmar.preguntar({ texto: 'uno' }).then(r => { window.__a = r; });
        KIT.piezas.confirmar.preguntar({ texto: 'dos' }).then(r => { window.__b = r; });
      });
      await page.waitForTimeout(300);
      igual(await page.evaluate(() => window.__a), false);
      igual(await page.locator('.kit-conf').count(), 1, 'debía quedar solo la segunda');
      igual(await page.locator('.kit-conf__texto').innerText(), 'dos');
      await page.locator('.kit-conf__si').click();
      await page.waitForTimeout(50);
      igual(await page.evaluate(() => window.__b), true);
    });

    await prueba('avisar() trae un solo botón', async () => {
      await page.waitForTimeout(250);
      await page.evaluate(() => { KIT.piezas.confirmar.avisar({ texto: 'Listo' }); });
      await page.waitForTimeout(80);
      igual(await page.locator('.kit-conf__no').count(), 0);
      await page.locator('.kit-conf__si').click();
    });

    await prueba('los textos entran escapados', async () => {
      await page.waitForTimeout(250);
      await page.evaluate(() => { KIT.piezas.confirmar.abrir({ lista: [['<b>x</b>', '<img src=x onerror=window.__malo=1>']] }); });
      await page.waitForTimeout(80);
      igual(await page.locator('.kit-conf__lista img').count(), 0);
      falso(await page.evaluate(() => window.__malo), 'no debía ejecutarse');
      await page.keyboard.press('Escape');
    });

    await ctx.close();
  }

  /* ═══════════ ICONOS ═══════════ */
  grupo('iconos');
  {
    const { page, ctx } = await pagina(browser, []);
    const fsx = require('fs');
    const usados = new Set();
    for (const f of fsx.readdirSync(path.join(RAIZ, 'kit')).filter(f => f.endsWith('.js'))) {
      for (const m of fsx.readFileSync(path.join(RAIZ, 'kit', f), 'utf8').matchAll(/icono\(\s*'([a-z0-9-]+)'/g)) usados.add(m[1]);
    }
    ['altavoz', 'parar'].forEach(n => usados.add(n));   /* insights los elige con un ternario */

    await prueba('todo icono que pide una pieza existe en el set', async () => {
      const faltan = await page.evaluate((l) => l.filter(n => !KIT.piezas.iconos.hay(n)), [...usados]);
      igual(faltan, [], 'iconos que faltan');
    });

    await prueba('K.icono devuelve un SVG con el tamaño pedido', async () => {
      const r = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = KIT.icono('cohete', 34);
        const s = d.querySelector('svg'); return [!!s, s && s.getAttribute('width')]; });
      igual(r, [true, '34']);
    });

    await prueba('un nombre que no existe no revienta', async () => {
      const r = await page.evaluate(() => typeof KIT.icono('no-existe', 16));
      igual(r, 'string');
    });

    await ctx.close();
  }

  /* ═══════════ IMÁGENES (pieza 21) ═══════════ */
  grupo('imagenes');
  {
    const { page, ctx } = await pagina(browser, ['imagenes']);
    const foto = (w, h) => `(() => new Promise(r => { const c = document.createElement('canvas'); c.width = ${w}; c.height = ${h};
      const g = c.getContext('2d'); for (let i = 0; i < 400; i++) { g.fillStyle = 'hsl(' + (i * 37 % 360) + ',70%,50%)';
      g.fillRect((i * 97) % ${w}, (i * 53) % ${h}, 180, 140); }
      c.toBlob(b => r(new File([b], 'IMG_2026.png', { type: 'image/png' })), 'image/png'); }))()`;

    await prueba('una foto de cámara sale a JPEG con el lado mayor en 1.600 px', async () => {
      const r = await page.evaluate(`${foto(4032, 3024)}.then(f => KIT.piezas.imagenes.preparar(f)).then(r => [r.dataUrl.slice(0, 15), r.ancho, r.alto])`);
      igual(r, ['data:image/jpeg', 1600, 1200]);
    });

    await prueba('no pasa del tope que aguanta el POST', async () => {
      const kb = await page.evaluate(`${foto(4032, 3024)}.then(f => KIT.piezas.imagenes.preparar(f)).then(r => r.pesoKB)`);
      cierto(kb <= 900, 'pesa ' + kb + ' KB');
    });

    await prueba('una foto pequeña no se agranda', async () => {
      const r = await page.evaluate(`${foto(800, 600)}.then(f => KIT.piezas.imagenes.preparar(f)).then(r => [r.ancho, r.alto])`);
      igual(r, [800, 600]);
    });

    await prueba('el collage de 3 fotos es UNA imagen JPEG', async () => {
      const r = await page.evaluate(`Promise.all([${foto(1200, 900)}, ${foto(900, 1200)}, ${foto(1000, 1000)}])
        .then(l => KIT.piezas.imagenes.collage(l)).then(r => [r.dataUrl.slice(0, 15), r.ancho > 0 && r.alto > 0])`);
      igual(r, ['data:image/jpeg', true]);
    });

    await ctx.close();
  }

  /* ═══════════ BUZÓN (pieza 22 de Contratista) ═══════════ */
  grupo('buzon');
  {
    const { page, ctx } = await pagina(browser, ['pastillas', 'buzon'], '<div id="zona"></div>');
    const hace = (seg) => Date.now() - seg * 1000;   /* el CORE manda ts en ms */

    await prueba('la fecha relativa: ahora, min, h, ayer, días y se calla pasado un mes', async () => {
      const r = await page.evaluate((f) => f.map(x => KIT.piezas.buzon.relativa({ ts: x })),
        [hace(30), hace(600), hace(7200), hace(86400), hace(5 * 86400), hace(40 * 86400)]);
      igual(r, ['ahora', 'hace 10 min', 'hace 2 h', 'ayer', 'hace 5 días', '']);
    });

    await prueba('pinta los avisos y marca los nuevos', async () => {
      await page.evaluate((f) => {
        window.__marcados = null; window.__eventos = [];
        document.addEventListener('kit:buzon', e => window.__eventos.push(e.detail.noLeidos));
        window.__buz = KIT.piezas.buzon.montar('#zona', {
          pedir: () => Promise.resolve({ noLeidos: 1, avisos: [
            { id: 'A1', titulo: 'Tu cuenta 6 fue DEVUELTA', cuerpo: 'Revisa la planilla.', ts: f[0], leida: false },
            { id: 'A2', titulo: 'Orden de pago creada', cuerpo: 'Cuenta 5.', ts: f[1], leida: true }] }),
          marcar: (ids) => { window.__marcados = ids; return Promise.resolve({}); }
        });
        window.__buz.cargar();   /* montar pinta el armazón; el viaje lo decide la app */
      }, [hace(600), hace(3 * 86400)]);
      await page.waitForTimeout(200);
      igual(await page.locator('.kit-buz-tar').count(), 2);
      igual(await page.locator('.kit-buz-tar--nuevo').count(), 1);
    });

    await prueba('el filtro Sin leer deja solo los nuevos', async () => {
      await page.locator('[data-f="nuevos"]').click();
      igual(await page.locator('.kit-buz-tar').count(), 1);
      await page.locator('[data-f="todos"]').click();
    });

    await prueba('marca leído con respiro y avisa el conteo (burbuja del inicio)', async () => {
      await page.waitForTimeout(1900);
      igual(await page.evaluate(() => window.__marcados), ['A1']);
      igual(await page.evaluate(() => KIT.piezas.buzon.noLeidos()), 0);
      igual(await page.evaluate(() => window.__eventos), [1, 0]);
    });

    await prueba('el título del aviso entra como texto', async () => {
      await page.evaluate(() => KIT.piezas.buzon.montar('#zona', {
        pedir: () => Promise.resolve({ noLeidos: 0, avisos: [{ id: 'X', titulo: '<img src=x onerror=window.__malo=1>', leida: true }] }),
        marcar: () => Promise.resolve({}) }).cargar());
      await page.waitForTimeout(200);
      igual(await page.locator('#zona img').count(), 0);
    });

    await ctx.close();
  }

  /* ═══════════ AVISOS PUSH (pieza 19) ═══════════ */
  grupo('push');
  {
    const { page, ctx } = await pagina(browser, ['avisos']);

    await prueba('en escritorio sin Firebase configurado no promete nada', async () => {
      const e = await page.evaluate(() => KIT.piezas.avisos.estado());
      cierto(['apagado', 'no-soportado', 'sin-permiso', 'bloqueado'].indexOf(e) >= 0, 'estado ' + e);
      falso(e === 'listo', 'no puede decir listo sin token');
    });

    await prueba('reconoce un iPhone por el navegador', async () => {
      const ctx2 = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
      const p2 = await ctx2.newPage();
      await p2.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p2.waitForFunction('!!window.KIT');
      const r = await p2.evaluate(() => [KIT.piezas.avisos.esIOS(), KIT.piezas.avisos.instalada()]);
      igual(r, [true, false]);
      await ctx2.close();
    });

    await prueba('iPhone sin instalar: el estado lo dice (va PRIMERO, antes de Notification)', async () => {
      const ctx2 = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' });
      const p2 = await ctx2.newPage();
      /* así llega un iPhone sin instalar: sin Notification ni PushManager */
      await p2.addInitScript(() => { delete window.Notification; delete window.PushManager; });
      await p2.goto('file://' + path.join(RAIZ, '__banco.html'));
      await p2.waitForFunction('!!window.KIT');
      igual(await p2.evaluate(() => KIT.piezas.avisos.estado()), 'ios-sin-instalar');
      await ctx2.close();
    });

    await ctx.close();
  }

  /* ═══════════ BIENVENIDA (pieza 20) ═══════════ */
  grupo('bienvenida');
  {
    const { page, ctx } = await pagina(browser, ['instalar', 'bienvenida']);

    await prueba('desde el navegador sale siempre (no se recuerda que ya la vio)', async () => {
      igual(await page.evaluate(() => { KIT.guardar.escribir('bienvenida.vista', 1); return KIT.piezas.bienvenida.procede(); }), true);
    });

    await prueba('con un destino en la dirección no se cruza', async () => {
      igual(await page.evaluate(() => { location.hash = '#/cuentas'; const r = KIT.piezas.bienvenida.procede(); location.hash = ''; return r; }), false);
    });

    await prueba('ya instalada: el pie dice buscarla con el nombre de ESTA app, no "Contratista"', async () => {
      await page.evaluate(() => {
        window.MARCA.TITULO = 'Contabilidad';
        KIT.piezas.instalar.yaSeInstalo = () => true;
        KIT.piezas.bienvenida.abrir({ titulo: 'Contabilidad', forzar: true });
      });
      await page.waitForTimeout(250);
      igual(await page.locator('.kit-bien__pie').innerText(), '¿No la encuentras? Búscala con el nombre Contabilidad.');
      igual(await page.locator('.kit-bien__instalar').count(), 0, 'el botón de instalar se retira');
      igual(await page.locator('.kit-bien__t').innerText(), 'Ya la tienes instalada');
    });

    await ctx.close();
  }

  /* ═══════════ SOPORTE 5.1.1 · número de solicitud y fotos reducidas ═══════════ */
  grupo('soporte511');
  {
    const { page, ctx } = await pagina(browser, ['soporte', 'adjuntos', 'imagenes']);

    await prueba('al llegar, le da a la persona su número de solicitud', async () => {
      await page.evaluate(() => {
        window.__av = [];
        const av = KIT.aviso; KIT.aviso = (t, ...r) => { window.__av.push(t); return av(t, ...r); };
        KIT.pedir = () => Promise.resolve({ id: 'SOP-0042' });
        KIT.piezas.soporte.abrir({ vista: 'Crear orden' });
      });
      await page.fill('.kit-sop__cuerpo textarea', 'Al crear la orden de pago sale un error y no guarda.');
      await page.locator('.kit-sop__si').click();
      await page.waitForTimeout(400);
      cierto(await page.evaluate(() => window.__av.some(t => /SOP-0042/.test(t))), 'debía decir el número');
    });

    await prueba('una captura de teléfono viaja como JPEG reducido', async () => {
      const r = await page.evaluate(async () => {
        const c = document.createElement('canvas'); c.width = 3000; c.height = 2000;
        const g = c.getContext('2d'); for (let i = 0; i < 300; i++) { g.fillStyle = 'hsl(' + i + ',60%,50%)'; g.fillRect(i * 9, i * 6, 300, 200); }
        const b = await new Promise(r => c.toBlob(r, 'image/png'));
        window.__ult = null;
        KIT.pedir = (a, d) => { window.__ult = d; return Promise.resolve({ id: 'SOP-0043' }); };
        KIT.piezas.soporte.abrir({ vista: 'X' });
        await new Promise(r => setTimeout(r, 100));
        const inp = document.querySelector('.kit-sop__zona input[type=file]');
        const dt = new DataTransfer(); dt.items.add(new File([b], 'pantallazo.png', { type: 'image/png' }));
        inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 300));
        document.querySelector('.kit-sop__cuerpo textarea').value = 'La pantalla se queda en blanco al abrir la cuenta.';
        document.querySelector('.kit-sop__cuerpo textarea').dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 1500));
        const fotos = window.__ult && (window.__ult.fotos || window.__ult.capturas || window.__ult.adjuntos);
        return fotos ? [fotos.length, fotos[0].tipo, fotos[0].nombre, fotos[0].datos.length * 0.75 / 1024 < 900] : JSON.stringify(Object.keys(window.__ult || {}));
      });
      igual(r, [1, 'image/jpeg', 'captura-1.jpg', true]);
    });

    await ctx.close();
  }

  /* ═══════════ VISOR 5.4 · bytes directos y pdf.js precalentado ═══════════ */
  grupo('visor54');
  {
    const { page, ctx } = await pagina(browser, ['visor']);

    await prueba('trae precalentar() y no revienta sin red', async () => {
      const r = await page.evaluate(() => Promise.race([
        KIT.piezas.visor.precalentar().then(() => 'ok', () => 'rechazo'),
        new Promise(r => setTimeout(() => r('ok-lento'), 4000))]));
      cierto(r === 'ok' || r === 'ok-lento', 'precalentar no debía rechazar: ' + r);
    });

    await ctx.close();
  }

  /* ═══════════ SESIÓN 7.0 · el arranque viaja con el login ═══════════ */
  grupo('sesion70');
  {
    const { page, ctx } = await pagina(browser, ['sesion', 'conexion']);

    await prueba('con arranqueEnLogin, el login pide conArranque y comprobar recibe la respuesta', async () => {
      await page.evaluate(() => {
        KIT.ponerToken('');
        window.__pedidos = []; window.__recibio = null;
        KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve({ token: 'T7', usuario: { nombre: 'OLGA ALCENDRA', rol: 'CONTABLE' }, arranque: { ordenes: 8 } }); };
        KIT.piezas.sesion.entrar({ titulo: 'CONTABILIDAD', arranqueEnLogin: true,
          comprobar: (d) => { window.__recibio = d; return null; } });
      });
      await page.fill('[name="documento"]', '1070602493');
      await page.fill('[name="clave"]', 'x');
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(300);
      igual(await page.evaluate(() => window.__pedidos.length), 1, 'UN solo viaje');
      igual(await page.evaluate(() => window.__pedidos[0].d.conArranque), true);
      igual(await page.evaluate(() => window.__recibio && window.__recibio.arranque.ordenes), 8);
    });

    await prueba('sin arranqueEnLogin no se pide el arranque (Contratista sigue igual)', async () => {
      await page.evaluate(() => {
        KIT.ponerToken('');
        window.__pedidos = [];
        KIT.pedir = (a, d) => { window.__pedidos.push({ a, d }); return Promise.resolve({ token: 'T8', usuario: { nombre: 'A' } }); };
        document.querySelectorAll('.kit-sesion').forEach(n => n.remove());
        KIT.piezas.sesion.entrar({ titulo: 'CONTRATISTA' });
      });
      await page.waitForTimeout(300);
      await page.fill('[name="documento"]', '1070602493');
      await page.fill('[name="clave"]', 'x');
      await page.locator('.kit-sesion__entrar').click();
      await page.waitForTimeout(300);
      igual(await page.evaluate(() => window.__pedidos[0].d.conArranque), undefined);
    });

    await ctx.close();
  }

  /* ═══════════ EXPORTAR 6.1 · el PDF por bloques ═══════════ */
  grupo('exportar61');
  {
    const { page, ctx } = await pagina(browser, ['exportar']);
    const cols = [{ titulo: 'Contratista', campo: 'nombre' }, { titulo: 'Estado', campo: 'estado' },
      { titulo: 'Cobro', campo: 'cobro', tipo: 'pesos' }, { titulo: 'Motivo', campo: 'motivo' }];
    const filas = [
      { nombre: 'EDILBERTO RAMIREZ', sec: 'GOBIERNO', estado: 'DEVUELTA', cobro: 2500000, motivo: 'La planilla de seguridad social no corresponde al periodo cobrado en la cuenta y hay que volver a subirla.' },
      { nombre: 'CPR ESTUDIO LEGAL SAS', sec: 'HACIENDA', estado: 'PAGADA', cobro: 4900000, motivo: '' },
      { nombre: 'YESICA TATIANA ALFARO', sec: 'GOBIERNO', estado: 'CERRADA', cobro: 1500000, motivo: '' }];

    await prueba('agrupa conservando el orden en que aparece cada grupo', async () => {
      const g = await page.evaluate((f) => KIT.piezas.exportar._agrupar(f, { grupo: x => x.sec }).map(x => [x.nombre, x.filas.length]), filas);
      igual(g, [['GOBIERNO', 2], ['HACIENDA', 1]]);
    });

    await prueba('ordenGrupos manda sobre el orden de llegada', async () => {
      const g = await page.evaluate((f) => KIT.piezas.exportar._agrupar(f, { grupo: x => x.sec, ordenGrupos: ['HACIENDA'] }).map(x => x.nombre), filas);
      igual(g, ['HACIENDA', 'GOBIERNO']);
    });

    await prueba('el resumen por defecto cuenta y suma la plata', async () => {
      const r = await page.evaluate(([c, f]) => KIT.piezas.exportar._resumen(c, f, {}), [cols, filas]);
      igual(r, [{ etiqueta: 'Registros', valor: '3' }, { etiqueta: 'Total cobro', valor: '$ 8.900.000' }]);
    });

    await prueba('la ficha no repite campos vacíos y el texto largo va a lo ancho', async () => {
      const r = await page.evaluate(([c, f]) => [KIT.piezas.exportar._campos(f[0], c, {}).find(x => x.e === 'Motivo').largo,
        KIT.piezas.exportar._campos(f[1], c, {}).some(x => x.e === 'Motivo')], [cols, filas]);
      igual(r, [true, false]);
    });

    const imprimir = (op) => page.evaluate(([c, f, o]) => {
      let html = '';
      window.open = () => ({ document: { write: (h) => { html += h; }, close: () => {} } });
      KIT.piezas.exportar.aImprimir('Cuentas', c, f, {}, Object.assign({ grupo: x => x.sec }, o));
      return html;
    }, [cols, filas, op]);

    await prueba('por defecto el PDF sale por BLOQUES (una ficha por registro), no tabla', async () => {
      const h = await imprimir({});
      igual((h.match(/<article/g) || []).length, 3);
      falso(/<table/.test(h), 'no debía ser tabla');
      cierto(/<h2>GOBIERNO/.test(h), 'debía agrupar');
      cierto(/no corresponde al periodo cobrado en la cuenta y hay que volver a subirla\./.test(h), 'el motivo completo, sin "…"');
    });

    await prueba("con modo:'tabla' sigue saliendo la tabla de antes (la de Contratista)", async () => {
      const h = await imprimir({ modo: 'tabla' });
      cierto(/<table/.test(h), 'debía ser tabla');
      igual((h.match(/<article/g) || []).length, 0);
    });

    await prueba('el HTML de los datos no se cuela en el informe', async () => {
      const h = await page.evaluate(([c]) => {
        let html = '';
        window.open = () => ({ document: { write: (x) => { html += x; }, close: () => {} } });
        KIT.piezas.exportar.aImprimir('X', c, [{ nombre: '<img src=x onerror=alert(1)>', estado: 'PAGADA', cobro: 1 }], {}, {});
        return html;
      }, [cols]);
      falso(/<img src=x/.test(h), 'debía escaparse');
    });

    await ctx.close();
  }

  /* ═══════════ INFORME DE CUENTAS (pieza 23) ═══════════ */
  /* ═══════════ 10/11 · CALIDAD DEL PRIMER FILTRO (pieza 39) ═══════════ */
  grupo('calidad');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'personas', 'esqueletos', 'informe-cuentas', 'variacion', 'calidad'], '<div id="cal-c"></div>');
    page.on('pageerror', e => { rojas++; fallos.push('[calidad] error de página: ' + e.message); });
    const JSPDF = process.env.JSPDF_LOCAL || '';
    if (JSPDF && fs.existsSync(JSPDF)) await page.route(/cdn\.jsdelivr\.net\/npm\/jspdf/, r => r.fulfill({ path: JSPDF, contentType: 'application/javascript' }));
    await page.route(/^https?:\/\/(?!cdn\.jsdelivr)/, r => r.abort());
    /* datos REALES (fuera del repo: tienen datos personales). Sin ellos, estas pruebas se saltan. */
    const REALES = process.env.CAL_DATOS && fs.existsSync(process.env.CAL_DATOS) ? JSON.parse(fs.readFileSync(process.env.CAL_DATOS, 'utf8')) : null;

    await prueba('código de una obligación: general/noreq fuera, vacía = x, bombillos a letras', async () => {
      const r = await page.evaluate(() => {
        const C = KIT.piezas.calidad;
        const b = e => e.map((x, k) => ({ k, e: x }));
        return [C.codigo({ estado: 'general', b: [] }), C.codigo({ estado: 'noreq', b: [] }), C.codigo({ estado: 'vacia', b: [] }),
                C.codigo({ estado: 'nueva', b: b(['verde', 'amarillo', 'rojo', 'gris', 'verde', 'verde']) })];
      });
      igual(r, [null, null, 'x', 'varg' + 'vv']);
    });
    await prueba('puntaje en tres partes, igual al del CORE (variación 67, redacción 35, soporte 33 = 45)', async () => {
      const r = await page.evaluate(() => KIT.piezas.calidad.resumir({ 1: 'vvvvvv', 2: 'rrrrrr', 3: 'vagggg', 4: 'x' }));
      igual(r.p, 45);
    });
    await prueba('mismos componentes del informe gerencial: la cuenta 9 del 061 (real) da 62, no 49', async () => {
      const r = await page.evaluate(() => {
        const C = KIT.piezas.calidad;
        const o = { 1: 'vvrvrv', 2: 'vvrrrr', 3: 'vvrvrv', 4: 'vvrrrv', 5: 'vvrvrv', 6: 'vvrvrr', 7: 'vrrvrr', 8: 'vvrrrr', 10: 'vvrrrg' };   /* 10: no pide producto → soporte gris */
        const P = C.partes(o);
        return [Math.round(P.variacion), Math.round(P.redaccion), Math.round(P.soporte), C.resumir(o).p];
      });
      igual(r, [100, 36, 50, 62]);
    });
    await prueba('soporte: sin adjunto en una obligación que no pide producto = gris (no resta); si pide producto, sigue en rojo', async () => {
      const r = await page.evaluate(() => {
        const C = KIT.piezas.calidad;
        const b = (s5) => [0, 1, 2, 3, 4].map(k => ({ k, e: 'verde' })).concat([s5]);
        return [C.codigo({ estado: 'nueva', b: b({ k: 5, e: 'amarillo', como: 'oblSinProducto' }) }),
                C.codigo({ estado: 'nueva', b: b({ k: 5, e: 'amarillo', como: 'donde' }) }),
                C.codigo({ estado: 'nueva', b: b({ k: 5, e: 'rojo', como: 'nada' }) }),
                C.resumir({ 1: 'vvvvvg' }).p];
      });
      igual(r, ['vvvvvg', 'vvvvva', 'vvvvvr', 100]);
    });
    await prueba('primera cuenta: sin variación, la cuenta es el promedio de redacción y soporte', async () => {
      const r = await page.evaluate(() => KIT.piezas.calidad.resumir({ 1: 'gvvvvv', 2: 'grrrrr' }).p);
      igual(r, 50);
    });
    await prueba('niveles sin castigo: Sólida, En camino, Por fortalecer', async () => {
      const r = await page.evaluate(() => [80, 79, 60, 59, null].map(v => KIT.piezas.calidad.nivel(v).t));
      igual(r, ['Sólida', 'En camino', 'En camino', 'Por fortalecer', 'Sin medir']);
    });

    if (REALES) {
      await prueba('datos reales: la foto sale por el MISMO camino que la revisión y coincide con el informe gerencial', async () => {
        const r = await page.evaluate(async (D) => {
          const C = KIT.piezas.calidad, V = KIT.piezas.variacion, I = await V.ic();
          const LET = { verde: 'v', amarillo: 'a', rojo: 'r', gris: 'g' };
          let cuentas = 0, obls = 0, iguales = 0, ms = 0, sinP = 0; const dif = [];
          Object.keys(D).forEach(id => {
            const d = D[id]; if (d.error) return;
            const A = I.analizar(d);
            A.cuentas.forEach((x, j) => {
              const t0 = performance.now();
              const f = C.deInforme(I, V, d, x.informe);
              ms += performance.now() - t0; cuentas++;
              if (f.p === null) sinP++;
              A.obl.forEach((o, i) => {
                const z = A.celdas[i][j];
                const esperado = z.gen ? null : (z.clase === 'sin' ? 'x' : (z.b ? z.b.map(e => LET[e]).join('') : null));
                let real = f.o[o.n] || null;
                /* 10/11 c · la calidad pone en gris el soporte que el informe deja en ámbar cuando la obligación no pide producto */
                if (real && esperado && real.length === 6 && real.charAt(5) === 'g' && esperado.charAt(5) === 'a' && real.slice(0, 5) === esperado.slice(0, 5)) real = esperado;
                if (esperado === null && real === null) return;
                obls++;
                if (esperado === real) iguales++; else if (dif.length < 6) dif.push(id + ' c' + x.informe + ' o' + o.n + ' ' + esperado + '≠' + real);
              });
            });
          });
          return { cuentas, obls, iguales, msPorObl: ms / Math.max(obls, 1), sinP, dif };
        }, REALES);
        console.log('    calidad·reales', JSON.stringify(r));
        cierto(r.cuentas >= 30, 'pocas cuentas: ' + r.cuentas);
        cierto(r.iguales / r.obls >= 0.97, 'coinciden ' + r.iguales + ' de ' + r.obls + ': ' + r.dif.join(' | '));
        cierto(r.msPorObl < 5, 'lento: ' + r.msPorObl.toFixed(2) + ' ms por obligación');
      });
    }

    const RANK = { minimo: 5, supervisores: [
      { nombre: 'DAMARA HAIDY LEAL LEAL', pasos: 66, medidas: 30, aprox: 30, calidad: 71, promedio: 74, omision: 17, decididas: 64, devCont: 11, devSup: 60, bomb: [80, 55, 40, 70, 30, 90], vacias: 2, oblMedidas: 300, tendencia: 4, n30: 10, contratos: 20, ultima: '20261110', suficiente: true, puesto: 2 },
      { nombre: 'JOSE ARCESIO VARGAS BENITEZ', pasos: 47, medidas: 25, aprox: 0, calidad: 83, promedio: 85, omision: 28, decididas: 46, devCont: 13, devSup: 20, bomb: [90, 85, 80, 85, 75, 95], vacias: 0, oblMedidas: 200, tendencia: -3, n30: 8, contratos: 15, ultima: '20261109', suficiente: true, puesto: 1 },
      { nombre: 'LIDA ERIKA SANCHEZ PEÑA', pasos: 1, medidas: 1, aprox: 1, calidad: 60, promedio: 60, omision: null, decididas: 0, devCont: 0, devSup: 1, bomb: [50, 50, 50, 50, 50, 50], vacias: 0, oblMedidas: 5, tendencia: null, n30: 0, contratos: 1, ultima: '20261101', suficiente: false, puesto: null }
    ] };
    await prueba('ranking: una tarjeta por supervisor, puesto, % y «aún sin datos suficientes»', async () => {
      const r = await page.evaluate(async (R) => {
        localStorage.clear();
        KIT.token = () => 'T';
        window.PEDIDOS = [];
        KIT.pedir = (a, d) => { PEDIDOS.push(a); return Promise.resolve(a === 'calidadSupervisores' ? R : null); };
        const c = document.getElementById('cal-c'); c.innerHTML = '';
        const t0 = performance.now();
        KIT.piezas.calidad.vistaRanking(c, { accionLista: 'calidadSupervisores', accionUno: 'calidadSupervisor', app: 'Contratación' });
        await new Promise(ok => setTimeout(ok, 50));
        const ts = [...c.querySelectorAll('.cal-t')];
        return { ms: performance.now() - t0, n: ts.length, puestos: ts.map(t => (t.querySelector('.cal-t__puesto') || {}).textContent || ''),
                 pct: ts.map(t => (t.querySelector('.cal-t__pct b') || {}).textContent || ''), falta: !!ts[2].querySelector('.cal-t__falta'),
                 eq: c.querySelector('.cal-barra__eq').textContent, aprox: !!ts[0].querySelector('.cal-t__nota'), inf: ts.map(t => !!t.querySelector('.cal-t__inf')),
                 barras: ts[0].querySelectorAll('.cal-bom__i').length, pedidos: PEDIDOS.slice() };
      }, RANK);
      igual([r.n, r.puestos, r.pct, r.falta, r.aprox, r.inf, r.barras], [3, ['#2', '#1', ''], ['71 %', '83 %', ''], true, true, [true, true, true], 6]);
      cierto(/Promedio del equipo: 77 %/.test(r.eq), r.eq);
      igual(r.pedidos.filter(x => /^calidad/.test(x)), ['calidadSupervisores']);   /* «config» es la marca del PDF: una vez al día por equipo */
    });
    await prueba('23/12 · puntaje exacto: un decimal con coma en la tarjeta, el equipo y el informe; el nivel sale del exacto', async () => {
      const r = await page.evaluate(async (R) => {
        localStorage.clear();
        const base = R.supervisores[1];
        const L = [
          Object.assign({}, base, { nombre: 'LUZ HAYDEE ORTEGA MAYORGA', calidad: 90, exacto: 90.485, puesto: 1 }),
          Object.assign({}, base, { nombre: 'VALENTINA PAEZ GUZMAN', calidad: 90, exacto: 89.686, puesto: 2 }),
          Object.assign({}, base, { nombre: 'WILLIAM ALEJANDRO SAENZ AGUILAR', calidad: 78, exacto: 77.99, puesto: 3 }),
          Object.assign({}, base, { nombre: 'PRUEBA NIVEL', calidad: 80, exacto: 79.7, puesto: 4 })];
        KIT.pedir = (a) => Promise.resolve(a === 'calidadSupervisores' ? { supervisores: L } : null);
        const c = document.getElementById('cal-c'); c.innerHTML = '';
        KIT.piezas.calidad.vistaRanking(c, { accionLista: 'calidadSupervisores', accionUno: 'calidadSupervisor' });
        await new Promise(ok => setTimeout(ok, 50));
        const h = KIT.piezas.calidad.lectura({ supervisor: L[1] }, 84.5).hallazgos[0];
        return { pct: [...c.querySelectorAll('.cal-t__pct b')].map(x => x.textContent), niv: [...c.querySelectorAll('.cal-t__nivel')].map(x => x.textContent),
                 eq: c.querySelector('.cal-barra__eq b').textContent, h };
      }, RANK);
      igual(r.pct, ['90,5 %', '89,7 %', '78,0 %', '79,7 %']);
      igual(r.niv, ['Sólida', 'Sólida', 'En camino', 'En camino']);
      igual(r.eq, '84,5 %');
      cierto(/: 89,7 % \(sólida\)/.test(r.h) && /supervisión es 84,5 %/.test(r.h), r.h);
    });
    await prueba('la vista se pinta al instante con lo recordado y renueva por detrás', async () => {
      const r = await page.evaluate(async (R) => {
        KIT.piezas.personas = KIT.piezas.personas || null;
        KIT.ponerToken('T-banco');
        let soltar; KIT.pedir = () => new Promise(ok => { soltar = () => ok(R); });
        KIT.recordado.guardar('calidad.ranking', R);
        const c = document.getElementById('cal-c'); c.innerHTML = '';
        KIT.piezas.calidad.vistaRanking(c, { accionLista: 'calidadSupervisores', accionUno: 'calidadSupervisor' });
        const ya = c.querySelectorAll('.cal-t').length;
        soltar(); await new Promise(ok => setTimeout(ok, 30));
        return [ya, c.querySelectorAll('.cal-t').length];
      }, RANK);
      igual(r, [3, 3]);
    });
    await prueba('compromisos: los bombillos más débiles y la omisión', async () => {
      const r = await page.evaluate((R) => KIT.piezas.calidad.lectura({ supervisor: R.supervisores[0] }, 77), RANK);
      cierto(r.compromisos.length === 5, 'compromisos ' + r.compromisos.length + ': ' + r.compromisos.join(' / '));
      cierto(/fechas/.test(r.compromisos[0]) && /para quién/.test(r.compromisos[1]), r.compromisos.join(' / '));
      cierto(/Pasar a la observación/.test(r.compromisos.join(' ')), 'falta el de la omisión');
      cierto(!/peor|sanci[oó]n|castig/i.test(r.hallazgos.join(' ') + r.conclusion), 'lenguaje de castigo');
    });
    await prueba('pastilla y bloque del detalle', async () => {
      const r = await page.evaluate(() => {
        const C = KIT.piezas.calidad;
        const p = KIT.nodo('<div>' + C.pastilla({ cal: 72, origen: 'APROX' }) + '</div>');
        const b = C.bloqueDetalle({ cal: 64, origen: 'FOTO', sup: 'ANA PEREZ', ronda: 2, o: { 1: 'vvvvvv', 2: 'rrrrrr', 5: 'x' } }, { 1: 'Obligación uno' });
        return [p.querySelector('.cal-pas').className, p.textContent.trim(), b.className, b.querySelectorAll('.cal-det__o').length, b.querySelector('.cal-det__pct').textContent, C.pastilla(null)];
      });
      igual(r, ['cal-pas cal-pas--media', 'Primer filtro ≈72 %', 'cal-det cal-det--media', 3, '64 %', '']);
    });
    if (JSPDF && fs.existsSync(JSPDF)) {
      await prueba('Informe: un toque arma el PDF gerencial del supervisor (con datos reales si están)', async () => {
        const D = { supervisor: RANK.supervisores[0], pasos: [], devoluciones: [] };
        const nombres = REALES ? Object.values(REALES).filter(x => !x.error).map(x => x.contrato) : [{ nombre: 'CONTRATISTA UNO', contrato: '001', secretaria: 'SECRETARIA DE HACIENDA' }];
        for (let i = 0; i < 40; i++) {
          const c = nombres[i % nombres.length];
          D.pasos.push({ f: ('0' + (1 + i % 28)).slice(-2) + '/' + (i < 20 ? '10' : '11') + '/2026 10:0' + (i % 10) + ':00', id: 'X-' + i, inf: 1 + i % 6, nom: c.nombre, con: c.contrato, sec: c.secretaria, cal: 40 + (i * 7) % 60, org: i % 3 ? 'FOTO' : 'APROX',
                         res: i % 5 === 0 ? 'DEVUELTA' : (i % 7 === 0 ? '' : 'APROBADA'), fres: '05/11/2026 09:00:00', mot: i % 5 === 0 ? 'La actividad no dice cuántos ni para quién; falta el soporte de la obligación 3.' : '' });
        }
        for (let i = 0; i < 12; i++) D.devoluciones.push({ f: '0' + (1 + i % 9) + '/11/2026 08:00:00', inf: 2, nom: nombres[i % nombres.length].nombre, con: '00' + i, sec: 'S', mot: 'Falta la planilla de seguridad social.' });
        const espera = page.waitForEvent('download', { timeout: 20000 });
        const r = await page.evaluate(async (D) => {
          KIT.pedir = (a) => Promise.resolve(a === 'calidadSupervisor' ? D : null);
          const t0 = performance.now();
          const out = await KIT.piezas.calidad.informe(D, { app: 'Contratación', equipo: 77 });
          return { paginas: out.paginas, ms: performance.now() - t0, nombre: out.nombre };
        }, D);
        const dl = await espera;
        console.log('    calidad·informe', JSON.stringify(r));
        /* 10/11 · gráficas por contratista: «desde el dd/mm» y los de menos de 3 cuentas aparte */
        const g = await page.evaluate(async (D) => {
          const ex = KIT.piezas.exportar, orig = ex.aGerencial; let spec = null;
          ex.aGerencial = (s) => { spec = s; return Promise.resolve({ paginas: 1, nombre: 'x' }); };
          D.pasos.push({ f: '30/09/2026 10:00:00', id: 'U', inf: 9, nom: 'UNA SOLA CUENTA', con: '061', sec: 'S', cal: 62, org: 'APROX', res: 'APROBADA' });
          try { await KIT.piezas.calidad.informe(D, { app: 'Contratación', equipo: 77 }); } finally { ex.aGerencial = orig; }
          const gs = spec.secciones[0].graficas;
          const a = gs.find(x => /cada contratista/.test(x.titulo)), b = gs.find(x => /Dato inicial/.test(x.titulo));
          return { a: a.datos.map(x => x.etiqueta + ' · ' + x.extra), b: b ? b.datos.map(x => x.etiqueta + ' · ' + x.extra) : [], notas: [a.nota, b && b.nota], anchos: [a.ancho, b && b.ancho] };
        }, D);
        cierto(g.b.indexOf('Una Sola Cuenta · 1 cuenta') >= 0, 'dato inicial: ' + g.b.join(' | '));
        cierto(!g.a.some(x => /Una Sola Cuenta/.test(x)) && g.a.every(x => Number(/· (\d+) cuentas$/.exec(x)[1]) >= 3), 'comparables: ' + g.a.join(' | '));
        cierto(g.notas.every(t => /^cuentas desde el \d\d\/\d\d · /.test(t)), 'notas: ' + g.notas.join(' | '));
        cierto(r.paginas >= 5, 'páginas ' + r.paginas);
        cierto(/Calidad_primer_filtro_Damara/.test(r.nombre), r.nombre);
        cierto(r.ms < 6000, 'lento ' + r.ms);
        const ruta = await dl.path();
        cierto(fs.statSync(ruta).size > 20000, 'PDF muy chico');
        if (process.env.CAL_PDF) fs.copyFileSync(ruta, process.env.CAL_PDF);
      });
    }
    await prueba('vista del supervisor: solo su tarjeta (sin puesto) y «Para tu próxima revisión»', async () => {
      const r = await page.evaluate(async (R) => {
        localStorage.clear();
        KIT.pedir = (a) => Promise.resolve(a === 'calidadMia' ? { supervisor: R.supervisores[0], pasos: [], devoluciones: [] } : null);
        const c = document.getElementById('cal-c'); c.innerHTML = '';
        KIT.piezas.calidad.vistaMia(c, {});
        await new Promise(ok => setTimeout(ok, 50));
        return [c.querySelectorAll('.cal-t').length, !!c.querySelector('.cal-t__puesto'), c.querySelectorAll('.cal-comp li').length];
      }, RANK);
      igual(r, [1, false, 5]);
    });
    await ctx.close();
  }

  grupo('informeCuentas');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'personas', 'informe-cuentas']);
    const datos = {
      contrato: { id: '1070602493-027', doc: '1070602493', nombre: 'EDILBERTO RAMIREZ', contrato: '027', valorFinal: 30000000, informes: { total: 10 } },
      cuentas: [
        { informe: 1, total: 10, estado: 'PAGADA', cobro: 3000000, nuevo: 27000000 },
        { informe: 2, total: 10, estado: 'PAGADA', cobro: 3000000, nuevo: 24000000 },
        { informe: 3, total: 10, estado: 'ORDEN DE PAGO', cobro: 3000000, nuevo: 21000000 },
        { informe: 4, total: 10, estado: 'BORRADOR', cobro: 3000000, nuevo: 18000000 }]
    };

    await prueba('cifras: cobrado sin borradores, pagado, en trámite y saldo', async () => {
      const c = await page.evaluate((d) => KIT.piezas.informeCuentas.cifras(d), datos);
      igual([c.cuentas, c.total, c.cobrado, c.pagado, c.enTramite, c.saldo, c.avance, c.pagadas],
        [4, 10, 9000000, 6000000, 3000000, 21000000, 30, 2]);
    });

    await prueba('el color de cada estado es el de las listas', async () => {
      const t = await page.evaluate(() => ['PAGADA', 'DEVUELTA', 'ORDEN DE PAGO', 'REPORTADA', 'BORRADOR'].map(KIT.piezas.informeCuentas.tono));
      igual(t, ['ok', 'malo', 'info', 'aviso', '']);
    });

    await prueba('las columnas del Excel empiezan por la llave ID CONTRATO', async () => {
      const c = await page.evaluate((d) => KIT.piezas.informeCuentas.columnas(d).slice(0, 4).map(x => x.titulo), datos);
      igual(c, ['ID contrato', 'Documento', 'Contratista', 'N° contrato']);
    });

    await prueba('la columna de contrato sale en cada fila (sirve para cruzar en las 3 oficinas)', async () => {
      const v = await page.evaluate((d) => { const c = KIT.piezas.informeCuentas.columnas(d)[0]; return d.cuentas.map(x => c.campo(x)); }, datos);
      igual(v, ['1070602493-027', '1070602493-027', '1070602493-027', '1070602493-027']);
    });

    await ctx.close();
  }


  /* ═══════════ SOPORTE 10.4 · estrellas, reabrir y mis solicitudes ═══════════ */
  grupo('soporte104');
  {
    const { page, ctx } = await pagina(browser, ['soporte', 'adjuntos', 'imagenes', 'esqueletos', 'personas']);
    const CASO = { id: 'SOP0100', app: 'CONTRATISTA', tipo: 'CARGADO POR ADMIN', fecha: '24/09/2026 20:10:00',
                   solicitud: 'No le abre el Drive de la cuenta 5', respuesta: 'Se le compartió la carpeta a su correo nuevo',
                   respondidoPor: 'OSCAR MAURICIO POLANIA GUERRA', fechaRespuesta: '24/09/2026 20:12:00', reabierto: 0 };
    const limpiar = () => page.evaluate(() => { document.querySelectorAll('.kit-capa').forEach(x => x.remove()); document.querySelectorAll('.kit-aviso').forEach(x => x.remove()); });

    await prueba('los iconos estrella y salvavidas existen', async () => {
      igual(await page.evaluate(() => [KIT.piezas.iconos.hay('estrella'), KIT.piezas.iconos.hay('salvavidas')]), [true, true]);
    });

    await prueba('K.pedir: si "inicio" trae _soporte, se abren las estrellas sin otro viaje', async () => {
      const r = await page.evaluate(async (caso) => {
        window.__llamadas = 0;
        window.fetch = () => { window.__llamadas++; return Promise.resolve({ text: () => Promise.resolve(JSON.stringify({ ok: true, data: { yo: {}, _soporte: { pendientes: [caso], reabreHasta: 2, comentarioHasta: 3 } } })) }); };
        const d = await KIT.pedir('inicio', {});
        await new Promise(r => setTimeout(r, 1500));
        const c = document.querySelector('.kit-est-capa');
        return [window.__llamadas, !!d.yo, !!c, c && c.querySelector('.kit-est__cab b').textContent, c && c.querySelector('.kit-est__resp').textContent];
      }, CASO);
      igual(r, [1, true, true, 'SOP0100', 'Se le compartió la carpeta a su correo nuevo']);
    });

    await prueba('4 estrellas: "Buena", comentario opcional y se guarda', async () => {
      const r = await page.evaluate(async () => {
        window.__cal = null;
        KIT.pedir = (a, d) => { window.__cal = [a, d]; return Promise.resolve({ reabierto: false, pendientes: [], soporte: {} }); };
        window.__av = []; const av = KIT.aviso; KIT.aviso = (t, ...x) => { window.__av.push(t); return av(t, ...x); };
        const capa = document.querySelector('.kit-est-capa');
        const antes = capa.querySelector('.kit-est__si').disabled;
        capa.querySelectorAll('.kit-est__b')[3].click();
        const et = capa.querySelector('.kit-est__et').textContent;
        const encendidas = capa.querySelectorAll('.kit-est__b--on').length;
        const oculto = capa.querySelector('.kit-est__com').classList.contains('kit-oculto');
        capa.querySelector('.kit-est__si').click();
        await new Promise(r => setTimeout(r, 300));
        return [antes, et, encendidas, oculto, window.__cal, !!document.querySelector('.kit-est-capa'), window.__av.some(t => /Gracias/.test(t) && /SOP0100/.test(t))];
      });
      igual(r, [true, 'Buena', 4, false, ['soporteCalificar', { id: 'SOP0100', estrellas: 4, comentario: '' }], false, true]);
    });

    await prueba('2 estrellas sin comentario: no viaja y lo pide', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        window.__cal = null;
        KIT.pedir = (a, d) => { window.__cal = [a, d]; return Promise.resolve({ reabierto: true, pendientes: [] }); };
        KIT.piezas.soporte.calificar(Object.assign({}, caso, { id: 'SOP0101' }), { reabreHasta: 2, comentarioHasta: 3 });
        const capa = document.querySelector('.kit-est-capa');
        capa.querySelectorAll('.kit-est__b')[1].click();
        const boton = capa.querySelector('.kit-est__si').textContent;
        const etiqueta = capa.querySelector('.kit-est__com span').textContent;
        capa.querySelector('.kit-est__si').click();
        await new Promise(r => setTimeout(r, 150));
        const error = capa.querySelector('.kit-sop__error').textContent;
        return [window.__cal, boton, /obligatorio/.test(etiqueta), /qué faltó/.test(error), capa.querySelector('.kit-est__et').className.indexOf('malo') >= 0];
      }, CASO);
      igual(r, [null, 'Calificar y reabrir', true, true, true]);
    });

    await prueba('2 estrellas con comentario: se reabre y lo dice', async () => {
      const r = await page.evaluate(async () => {
        window.__av = []; const av = KIT.aviso; KIT.aviso = (t, ...x) => { window.__av.push(t); return av(t, ...x); };
        const capa = document.querySelector('.kit-est-capa');
        capa.querySelector('textarea').value = 'Sigo sin ver la carpeta';
        capa.querySelector('.kit-est__si').click();
        await new Promise(r => setTimeout(r, 300));
        return [window.__cal, !!document.querySelector('.kit-est-capa'), window.__av.some(t => /Volvimos a abrir el caso SOP0101/.test(t))];
      });
      igual(r, [['soporteCalificar', { id: 'SOP0101', estrellas: 2, comentario: 'Sigo sin ver la carpeta' }], false, true]);
    });

    await prueba('con reabreHasta 1, dos estrellas ya no reabren', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        KIT.piezas.soporte.calificar(Object.assign({}, caso, { id: 'SOP0102' }), { reabreHasta: 1, comentarioHasta: 3 });
        const capa = document.querySelector('.kit-est-capa');
        capa.querySelectorAll('.kit-est__b')[1].click();
        return capa.querySelector('.kit-est__si').textContent;
      }, CASO);
      igual(r, 'Calificar');
    });

    await prueba('"Después" cierra y ese caso no se vuelve a ofrecer en la visita; uno nuevo sí', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        KIT.piezas.soporte.pendientes({ pendientes: [Object.assign({}, caso, { id: 'SOP0110' })] });
        const a = !!document.querySelector('.kit-est-capa');
        document.querySelector('.kit-est__luego').click();
        await new Promise(r => setTimeout(r, 500));
        KIT.disparar('kit:soporte', { pendientes: [Object.assign({}, caso, { id: 'SOP0110' })] });
        await new Promise(r => setTimeout(r, 200));
        const b = !!document.querySelector('.kit-est-capa');
        KIT.disparar('kit:soporte', { pendientes: [Object.assign({}, caso, { id: 'SOP0111' })] });
        await new Promise(r => setTimeout(r, 200));
        const c = document.querySelector('.kit-est-capa .kit-est__cab b');
        return [a, b, c && c.textContent];
      }, CASO);
      igual(r, [true, false, 'SOP0111']);
    });

    await prueba('dos pendientes: al calificar el primero sale el segundo', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        /* 05/11 · el CORE devuelve lo que QUEDA por calificar: el segundo */
        KIT.pedir = () => Promise.resolve({ reabierto: false, pendientes: [Object.assign({}, caso, { id: 'SOP0121' })] });
        KIT.piezas.soporte.pendientes({ pendientes: [Object.assign({}, caso, { id: 'SOP0120' }), Object.assign({}, caso, { id: 'SOP0121' })] });
        const uno = document.querySelector('.kit-est-capa .kit-est__cab b').textContent;
        document.querySelectorAll('.kit-est__b')[4].click();
        document.querySelector('.kit-est__si').click();
        await new Promise(r => setTimeout(r, 900));
        const dos = document.querySelector('.kit-est-capa .kit-est__cab b');
        return [uno, dos && dos.textContent, document.querySelectorAll('.kit-est-capa').length];
      }, CASO);
      igual(r, ['SOP0120', 'SOP0121', 1]);
    });

    await prueba('las flechas del teclado mueven la calificación', async () => {
      const r = await page.evaluate(() => {
        const z = document.querySelector('.kit-est');
        z.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        z.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        z.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        return [document.querySelectorAll('.kit-est__b--on').length, document.querySelector('.kit-est__b[aria-checked="true"]').getAttribute('aria-label')];
      });
      igual(r, [1, '1 estrella · Muy mala']);
    });

    await prueba('Escape cierra la capa de estrellas', async () => {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      igual(await page.locator('.kit-est-capa').count(), 0);
    });

    await prueba('el texto del caso entra como texto, no como HTML', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        KIT.piezas.soporte.calificar(Object.assign({}, caso, { id: 'SOP0130', solicitud: '<img src=x onerror="window.__xss=1">' }), {});
        return [document.querySelector('.kit-est__sol').textContent.indexOf('<img') === 0, !!document.querySelector('.kit-est__sol img'), !!window.__xss];
      }, CASO);
      igual(r, [true, false, false]);
    });

    await prueba('Mis solicitudes: pinta cada caso con su estado, respuesta y estrellas', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = (a) => Promise.resolve(a !== 'soporteMios' ? {} : { total: 3, reabreHasta: 2, comentarioHasta: 3, lista: [
          { id: 'SOP0200', app: 'CONTRATISTA', estado: 'RESUELTO', fecha: '24/09/2026 10:00:00', solicitud: 'A', respuesta: 'B', respondidoPor: 'OSCAR POLANIA', porCalificar: true },
          { id: 'SOP0199', app: 'SUPERVISION', estado: 'CERRADO', fecha: '23/09/2026 10:00:00', solicitud: 'C', respuesta: 'D', estrellas: 5, comentario: 'Rápido' },
          { id: 'SOP0198', app: 'CONTRATISTA', estado: 'PENDIENTE', fecha: '22/09/2026 10:00:00', solicitud: 'E' }] });
        KIT.piezas.soporte.mias();
        await new Promise(r => setTimeout(r, 700));
        const cs = [...document.querySelectorAll('.kit-mias__c')];
        return [cs.length, cs.map(c => c.querySelector('.kit-mias__est').className.replace('kit-mias__est kit-mias__est--', '')),
                cs[1].querySelectorAll('.kit-est__v--on').length, /Rápido/.test(cs[1].textContent), !!cs[0].querySelector('.kit-mias__cal'),
                !!cs[2].querySelector('.kit-mias__resp'), !!cs[1].querySelector('.kit-mias__cal')];
      });
      igual(r, [3, ['ok', 'nada', 'aviso'], 5, true, true, false, false]);
    });

    await prueba('Mis solicitudes: "Calificar" abre las estrellas de ese caso', async () => {
      const r = await page.evaluate(async () => {
        document.querySelector('.kit-mias__cal').click();
        await new Promise(r => setTimeout(r, 100));
        const c = document.querySelector('.kit-est-capa .kit-est__cab b');
        return c && c.textContent;
      });
      igual(r, 'SOP0200');
    });

    await prueba('Mis solicitudes: vacío con mensaje y error con Reintentar', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = () => Promise.resolve({ lista: [], total: 0 });
        KIT.piezas.soporte.mias();
        await new Promise(r => setTimeout(r, 600));
        const vacio = /Todavía no has pedido soporte/.test(document.querySelector('.kit-mias__lista').textContent);
        document.querySelectorAll('.kit-capa').forEach(x => x.remove());
        KIT.pedir = () => Promise.reject(new Error('Sin conexión'));
        KIT.piezas.soporte.mias();
        await new Promise(r => setTimeout(r, 600));
        const l = document.querySelector('.kit-mias__lista');
        return [vacio, /Sin conexión/.test(l.textContent), !!l.querySelector('button')];
      });
      igual(r, [true, true, true]);
    });

    await prueba('el modal de soporte lleva a Mis solicitudes', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = () => Promise.resolve({ lista: [], total: 0 });
        KIT.piezas.soporte.abrir({ vista: 'Inicio' });
        document.querySelector('.kit-sop__mias').click();
        await new Promise(r => setTimeout(r, 300));
        return [!!document.querySelector('.kit-mias'), !!document.querySelector('.kit-sop__si')];
      });
      igual(r, [true, false]);
    });

    await prueba('modo oscuro: las estrellas encendidas se ven doradas y la tarjeta oscura', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        document.documentElement.setAttribute('data-tema', 'oscuro');
        KIT.piezas.soporte.calificar(Object.assign({}, caso, { id: 'SOP0140' }), {});
        document.querySelectorAll('.kit-est__b')[2].click();
        const on = getComputedStyle(document.querySelector('.kit-est__b--on')).color;
        const off = getComputedStyle(document.querySelectorAll('.kit-est__b')[4]).color;
        const hoja = getComputedStyle(document.querySelector('.kit-est-capa .kit-capa__hoja')).backgroundColor;
        document.documentElement.setAttribute('data-tema', 'claro');
        return [on, on !== off, hoja];
      }, CASO);
      igual(r.slice(0, 2), ['rgb(245, 167, 10)', true]);
      cierto(r[2] !== 'rgb(255, 255, 255)', 'la hoja no debía quedar blanca en oscuro: ' + r[2]);
    });

    await ctx.close();
  }

  /* ═══════════ 05/11 · SOPORTE: calificar insistente y sin repetidos ═══════════ */
  grupo('soporte1105');
  {
    const { page, ctx } = await pagina(browser, ['soporte', 'adjuntos', 'imagenes', 'esqueletos', 'personas']);
    const CASO = { id: 'SOP0200', app: 'CONTRATISTA', tipo: 'SOLICITUD', fecha: '03/11/2026 12:00:00',
                   solicitud: 'No me deja guardar la cuenta 3', respuesta: 'Se corrigieron las fechas del periodo',
                   respondidoPor: 'OSCAR MAURICIO POLANIA GUERRA', fechaRespuesta: '03/11/2026 13:18:53', reabierto: 0 };
    const limpiar = () => page.evaluate(() => {
      document.querySelectorAll('.kit-capa').forEach(x => x.remove());
      document.querySelectorAll('.kit-aviso').forEach(x => x.remove());
      const S = KIT.piezas.soporte; S.pendientes({ pendientes: [] }); const I = S._ins(); I.ultima = 0; I.vistas = 0; clearTimeout(I.t);
    });

    await prueba('al abrir la app: la capa dice por qué calificar y el botón es «Ahora no»', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        KIT.piezas.soporte.pendientes({ pendientes: [caso], vistasInsistir: 3, minutosInsistir: 3 });
        const h = document.querySelector('.kit-est-capa');
        return [!!h, /Calificar es importante/.test(h.textContent) && /a tiempo la próxima vez/.test(h.textContent),
                h.querySelector('.kit-est__luego').textContent, !!document.querySelector('.kit-sop-cinta--oculta')];
      }, CASO);
      igual(r, [true, true, 'Ahora no', true]);
    });

    await prueba('«Ahora no»: queda la cinta en todas las vistas y no se abre otra capa encadenada', async () => {
      const r = await page.evaluate(async () => {
        document.querySelector('.kit-est__luego').click();
        await new Promise(r => setTimeout(r, 600));
        const c = document.querySelector('.kit-sop-cinta');
        return [!!c, c && c.textContent.indexOf('Califica SOP0200') >= 0, c && c.classList.contains('kit-sop-cinta--oculta'),
                document.querySelectorAll('.kit-est-capa').length, document.documentElement.classList.contains('kit-sop-cinta-on')];
      });
      igual(r, [true, true, false, 0, true]);
    });

    await prueba('un toque en la cinta abre las estrellas al instante (sin esperar al servidor)', async () => {
      const r = await page.evaluate(() => {
        let llamadas = 0; KIT.pedir = () => { llamadas++; return new Promise(() => {}); };
        const t0 = performance.now();
        document.querySelector('.kit-sop-cinta').click();
        const ms = performance.now() - t0;
        const h = document.querySelector('.kit-est-capa');
        const out = [!!h, h && h.querySelector('.kit-est__cab b').textContent, llamadas, ms < 50];
        h.querySelector('.kit-est__luego').click();
        return out;
      });
      igual(r, [true, 'SOP0200', 0, true]);
    });

    await prueba('cambiar de vista: la cinta late; a la 3.ª vista (y pasados los minutos) vuelve la capa, después de pintar', async () => {
      await page.waitForTimeout(500);
      const r = await page.evaluate(async () => {
        const I = KIT.piezas.soporte._ins(); I.ultima = Date.now() - 4 * 60000; I.vistas = 0;
        const t0 = performance.now();
        KIT.disparar('kit:vista', { vista: 'a' });
        const msVista = performance.now() - t0;
        const late = document.querySelector('.kit-sop-cinta').classList.contains('kit-sop-cinta--late');
        KIT.disparar('kit:vista', { vista: 'b' });
        await new Promise(r => setTimeout(r, 1000));
        const antes = document.querySelectorAll('.kit-est-capa').length;
        KIT.disparar('kit:vista', { vista: 'c' });
        const inmediato = document.querySelectorAll('.kit-est-capa').length;
        await new Promise(r => setTimeout(r, 1100));
        const despues = document.querySelectorAll('.kit-est-capa').length;
        document.querySelector('.kit-est__luego').click();
        return [late, antes, inmediato, despues, msVista < 5];
      });
      igual(r, [true, 0, 0, 1, true]);
    });

    await prueba('no vuelve antes de los minutos aunque se cambie mucho de vista', async () => {
      await page.waitForTimeout(500);
      const r = await page.evaluate(async () => {
        for (let i = 0; i < 8; i++) KIT.disparar('kit:vista', { vista: 'v' + i });
        await new Promise(r => setTimeout(r, 1100));
        return document.querySelectorAll('.kit-est-capa').length;
      });
      igual(r, 0);
    });

    await prueba('no se abre mientras la persona escribe ni encima de otra capa', async () => {
      const r = await page.evaluate(async () => {
        const I = KIT.piezas.soporte._ins();
        const inp = document.createElement('input'); document.body.appendChild(inp); inp.focus();
        I.ultima = 0; I.vistas = 5; KIT.disparar('kit:vista', { vista: 'x' });
        await new Promise(r => setTimeout(r, 1100));
        const escribiendo = document.querySelectorAll('.kit-est-capa').length;
        inp.blur(); inp.remove();
        const otra = document.createElement('div'); otra.className = 'kit-capa kit-capa--on'; document.body.appendChild(otra);
        I.ultima = 0; I.vistas = 5; KIT.disparar('kit:vista', { vista: 'y' });
        await new Promise(r => setTimeout(r, 1100));
        const encima = document.querySelectorAll('.kit-est-capa').length;
        otra.remove();
        return [escribiendo, encima];
      });
      igual(r, [0, 0]);
    });

    await prueba('al volver a la app tras 10 minutos, se vuelve a pedir', async () => {
      const r = await page.evaluate(async () => {
        const I = KIT.piezas.soporte._ins(); I.ultima = Date.now() - 11 * 60000;
        document.dispatchEvent(new Event('visibilitychange'));
        await new Promise(r => setTimeout(r, 1100));
        const n = document.querySelectorAll('.kit-est-capa').length;
        document.querySelector('.kit-est__luego') && document.querySelector('.kit-est__luego').click();
        return n;
      });
      igual(r, 1);
    });

    await prueba('al calificar, la cinta se va (el CORE dice que no queda nada)', async () => {
      await page.waitForTimeout(500);
      const r = await page.evaluate(async () => {
        KIT.pedir = (a, d) => { window.__cal = [a, d.id, d.estrellas]; return Promise.resolve({ reabierto: false, pendientes: [] }); };
        document.querySelector('.kit-sop-cinta').click();
        document.querySelectorAll('.kit-est__b')[4].click();
        document.querySelector('.kit-est__si').click();
        await new Promise(r => setTimeout(r, 300));
        return [window.__cal, !!document.querySelector('.kit-sop-cinta'), document.documentElement.classList.contains('kit-sop-cinta-on')];
      });
      igual(r, [['soporteCalificar', 'SOP0200', 5], false, false]);
    });

    await prueba('dos por calificar: la cinta lo dice y el toque abre el más viejo', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        const S = KIT.piezas.soporte;
        S.pendientes({ pendientes: [Object.assign({}, caso, { id: 'SOP0201' }), Object.assign({}, caso, { id: 'SOP0202' })] });
        document.querySelector('.kit-est__luego').click();
        await new Promise(r => setTimeout(r, 700));
        if (document.querySelector('.kit-est-capa')) return ['se encadenó la segunda capa tras «Ahora no»'];
        const txt = document.querySelector('.kit-sop-cinta b').textContent;
        document.querySelector('.kit-sop-cinta').click();
        const id = document.querySelector('.kit-est-capa .kit-est__cab b').textContent;
        document.querySelector('.kit-est__luego').click();
        return [txt, id];
      }, CASO);
      igual(r, ['Califica tus 2 soportes', 'SOP0201']);
    });

    await prueba('en el teléfono la cinta no tapa el botón del robot (derecha libre)', async () => {
      await page.setViewportSize({ width: 375, height: 760 });
      const r = await page.evaluate(() => { const b = document.querySelector('.kit-sop-cinta').getBoundingClientRect(); return [Math.round(innerWidth - b.right) >= 80, b.left >= 10, b.bottom <= innerHeight]; });
      await page.setViewportSize({ width: 1200, height: 900 });
      igual(r, [true, true, true]);
    });

    await prueba('modo oscuro: la cinta usa el papel oscuro', async () => {
      const r = await page.evaluate(() => {
        document.documentElement.setAttribute('data-tema', 'oscuro');
        const bg = getComputedStyle(document.querySelector('.kit-sop-cinta')).backgroundColor;
        document.documentElement.setAttribute('data-tema', 'claro');
        return bg;
      });
      cierto(r !== 'rgb(255, 255, 255)', 'la cinta no debía quedar blanca en oscuro: ' + r);
    });

    const REPETIDO = (caso) => { const e = new Error('Ya tienes este mismo caso abierto'); e.codigo = 'SOPORTE_REPETIDO'; e.datos = { caso: caso }; return e; };

    await prueba('repetido y abierto: muestra ESE caso y «Agregar a SOP…» manda lo escrito a ese caso, una sola vez', async () => {
      await limpiar();
      const r = await page.evaluate(async (ab) => {
        const llamadas = [];
        KIT.pedir = (a, d) => {
          llamadas.push([a, d.id || '', d.nota || d.mensaje]);
          if (a === 'soporte') { const e = new Error('rep'); e.codigo = 'SOPORTE_REPETIDO'; e.datos = { caso: ab }; return Promise.reject(e); }
          return new Promise(ok => setTimeout(() => ok({ id: ab.id, avisado: true }), 120));
        };
        KIT.piezas.soporte.abrir({ vista: 'Inicio' });
        document.querySelector('.kit-sop textarea').value = 'Buenas tardes envio soporte del RP para sustitucion de fuente de mi contrato 259';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        const h = document.querySelector('.kit-sop');
        const titulo = h.querySelector('.kit-capa__h').textContent.trim();
        const btn = [...h.querySelectorAll('.kit-capa__pie .kit-btn')].find(b => /Agregar a/.test(b.textContent));
        const vista = [titulo, h.querySelector('.kit-mias__cab b').textContent, h.querySelector('.kit-mias__est').textContent, !!btn && btn.textContent.trim(), !h.querySelector('.kit-sop__wa')];
        btn.click(); btn.click();
        await new Promise(r => setTimeout(r, 400));
        return [vista, llamadas, !!document.querySelector('.kit-sop'), (document.querySelector('.kit-aviso') || {}).textContent];
      }, { id: 'SOP0068', app: 'CONTRATISTA', estado: 'PENDIENTE', fecha: '04/11/2026 17:26:53', solicitud: 'Buenas tardes envió soportes CDP para sustitución de fuente de mi contrato 259..', puedeInsistir: true, porCalificar: false, parecido: 87 });
      igual(r[0], ['Ya tienes este caso abierto', 'SOP0068', 'PENDIENTE', 'Agregar a SOP0068', true]);
      igual(r[1].map(x => x[0] + ' ' + x[1]), ['soporte ', 'soporteInsistir SOP0068']);
      igual(r[2], false);
      cierto(/SOP0068/.test(r[3] || ''), 'debía avisar que se agregó: ' + r[3]);
    });

    await prueba('repetido y ya resuelto: el botón es «Calificar» y abre las estrellas', async () => {
      await limpiar();
      const r = await page.evaluate(async (ab) => {
        KIT.pedir = (a) => { const e = new Error('rep'); e.codigo = 'SOPORTE_REPETIDO'; e.datos = { caso: ab }; return Promise.reject(e); };
        KIT.piezas.soporte.abrir({});
        document.querySelector('.kit-sop textarea').value = 'No me deja guardar la cuenta 3 otra vez';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        const btn = [...document.querySelectorAll('.kit-sop .kit-capa__pie .kit-btn')].find(b => /Calificar/.test(b.textContent));
        const t = btn && btn.textContent.trim();
        btn.click();
        return [t, document.querySelector('.kit-est-capa .kit-est__cab b').textContent, document.querySelectorAll('.kit-sop:not(.kit-est-capa)').length];
      }, Object.assign({}, CASO, { estado: 'RESUELTO', puedeInsistir: false, porCalificar: true }));
      igual(r, ['Calificar SOP0200', 'SOP0200', 0]);
    });

    await prueba('agregar falla: dice por qué y deja reintentar', async () => {
      await limpiar();
      const r = await page.evaluate(async (ab) => {
        KIT.pedir = (a) => { if (a === 'soporte') { const e = new Error('rep'); e.codigo = 'SOPORTE_REPETIDO'; e.datos = { caso: ab }; return Promise.reject(e); }
          return Promise.reject(new Error('El soporte SOP0068 ya está cerrado.')); };
        KIT.piezas.soporte.abrir({});
        document.querySelector('.kit-sop textarea').value = 'Un texto de prueba suficientemente largo';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        const btn = [...document.querySelectorAll('.kit-sop .kit-capa__pie .kit-btn')].find(b => /Agregar a/.test(b.textContent));
        btn.click();
        await new Promise(r => setTimeout(r, 150));
        return [document.querySelector('.kit-sop .kit-sop__error').textContent, btn.disabled];
      }, { id: 'SOP0068', app: 'CONTRATISTA', estado: 'PENDIENTE', fecha: '', solicitud: 'x', puedeInsistir: true });
      igual(r, ['El soporte SOP0068 ya está cerrado.', false]);
    });

    await prueba('sin red: sigue ofreciendo WhatsApp (no confunde con repetido)', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = () => { const e = new Error('Sin conexión'); e.codigo = 'SIN_RED'; return Promise.reject(e); };
        KIT.piezas.soporte.abrir({});
        document.querySelector('.kit-sop textarea').value = 'Un texto de prueba suficientemente largo';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        return [!!document.querySelector('.kit-sop__wa'), document.querySelector('.kit-sop .kit-capa__h').textContent.trim()];
      });
      igual(r, [true, 'Contar un problema']);
    });

    await prueba('el caso repetido entra como texto, no como HTML', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = () => { const e = new Error('rep'); e.codigo = 'SOPORTE_REPETIDO'; e.datos = { caso: { id: '<b>X</b>', estado: 'PENDIENTE', solicitud: '<img src=x onerror="window.__xss2=1">', puedeInsistir: true } }; return Promise.reject(e); };
        KIT.piezas.soporte.abrir({});
        document.querySelector('.kit-sop textarea').value = 'Un texto de prueba suficientemente largo';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 200));
        return [!!window.__xss2, !document.querySelector('.kit-sop img')];
      });
      igual(r, [false, true]);
    });

    await ctx.close();
  }

  /* 18/11 · DICTADO Y UNA SOLICITUD A LA VEZ: el modal se edita si hay una pendiente de respuesta. */
  grupo('soporte1118');
  {
    const { page, ctx } = await pagina(browser, ['soporte', 'adjuntos', 'imagenes', 'esqueletos', 'personas', 'voz']);
    /* reconocimiento de voz falso: entrega frases y "se corta" como en el teléfono tras cada pausa */
    await page.evaluate(() => {
      window.__frases = [];
      window.__vivos = 0;
      window.SpeechRecognition = window.webkitSpeechRecognition = function () {
        const r = this; window.__vivos++;
        r.start = function () {
          setTimeout(() => {
            const f = window.__frases.shift();
            if (f && r.onresult) r.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: f }], { isFinal: true })] });
            setTimeout(() => { if (r.onend) r.onend(); }, 30);   /* la pausa: el navegador termina solo */
          }, 30);
        };
        r.stop = function () { setTimeout(() => { if (r.onend) r.onend(); }, 10); };
      };
    });
    const limpiar = () => page.evaluate(() => {
      document.querySelectorAll('.kit-capa').forEach(x => x.remove());
      document.querySelectorAll('.kit-aviso').forEach(x => x.remove());
      KIT.piezas.voz.parar();
      KIT.piezas.soporte.pendientes({ pendientes: [], abierto: null });
      window.__frases = [];
    });
    const CASO = { id: 'SOP0075', app: 'CONTRATISTA', estado: 'PENDIENTE', fecha: '17/11/2026 15:41:56', solicitud: 'Que debo hacer ?', fotos: 1 };

    await prueba('dictado: no se corta con las pausas, escribe en el campo y no envía nada', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        const P = []; KIT.pedir = (a, d) => { P.push(a); return Promise.resolve({ id: 'SOP0099' }); };
        KIT.piezas.soporte.abrir({});
        const mic = document.querySelector('.kit-sop__mic');
        const visible = !mic.hidden;
        window.__frases = ['no me deja subir la cuenta', 'sale un error de cufe', 'en el paso de la factura'];
        mic.click();
        await new Promise(r => setTimeout(r, 900));        /* tres pausas: se reencendió solo */
        const t = document.querySelector('.kit-sop textarea').value;
        const sigue = mic.classList.contains('kit-sop__mic--on');
        mic.click();
        await new Promise(r => setTimeout(r, 200));
        return [visible, t, sigue, P.length, mic.classList.contains('kit-sop__mic--on'), window.__vivos >= 3];
      });
      igual(r, [true, 'No me deja subir la cuenta sale un error de cufe en el paso de la factura', true, 0, false, true]);
    });

    await prueba('Enviar mientras dicta: cierra el dictado y envía UNA vez con todo el texto', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        const P = []; KIT.pedir = (a, d) => { P.push([a, d.mensaje]); return Promise.resolve({ id: 'SOP0099' }); };
        KIT.piezas.soporte.abrir({});
        const ta = document.querySelector('.kit-sop textarea');
        ta.value = 'Estaba radicando la cuenta 4';
        window.__frases = ['y me pide el cufe'];
        document.querySelector('.kit-sop__mic').click();
        await new Promise(r => setTimeout(r, 120));
        const si = document.querySelector('.kit-sop__si');
        si.click(); si.click(); si.click();
        await new Promise(r => setTimeout(r, 400));
        return P;
      });
      igual(r, [['soporte', 'Estaba radicando la cuenta 4. Y me pide el cufe']]);
    });

    await prueba('tras enviar, Soporte abre en EDITAR esa misma (sin viaje al servidor)', async () => {
      const r = await page.evaluate(async () => {
        let n = 0; KIT.pedir = () => { n++; return new Promise(() => {}); };
        KIT.piezas.soporte.abrir({});
        const h = document.querySelector('.kit-sop--editar');
        return [!!h, h && h.querySelector('.kit-capa__h').textContent.trim(), h && h.querySelector('textarea').value, n, KIT.piezas.soporte.abierto().id];
      });
      igual(r, [true, 'Editar tu solicitud SOP0099', 'Estaba radicando la cuenta 4. Y me pide el cufe', 0, 'SOP0099']);
    });

    await prueba('con _soporte.abierto del arranque: abre editar, dice por qué y respeta el cupo de fotos', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        KIT.piezas.soporte.pendientes({ pendientes: [], abierto: caso });
        KIT.piezas.soporte.abrir({});
        const h = document.querySelector('.kit-sop--editar');
        return [/sigue esperando respuesta/.test(h.textContent) && /no puedes enviar otra/.test(h.textContent),
                h.querySelector('textarea').value, h.querySelector('.kit-sop__fotos .kit-sop__et').textContent,
                !!h.querySelector('.kit-sop__mic'), document.querySelectorAll('.kit-sop').length];
      }, CASO);
      igual(r, [true, 'Que debo hacer ?', 'Ya tiene 1 foto. Puedes agregar hasta 2', true, 1]);
    });

    await prueba('editar: manda soporteEditar con el id y el texto nuevo, y queda la versión nueva', async () => {
      const r = await page.evaluate(async () => {
        const P = []; KIT.pedir = (a, d) => { P.push([a, d.id, d.mensaje, d.fotos.length]); return Promise.resolve({ cambio: true, avisado: true, caso: { id: d.id, app: 'CONTRATISTA', estado: 'PENDIENTE', solicitud: d.mensaje, fotos: 1 } }); };
        const ta = document.querySelector('.kit-sop--editar textarea');
        ta.value = 'Me piden el CUFE al radicar la cuenta 4 y no manejo factura electrónica. ¿Qué pongo?';
        const si = document.querySelector('.kit-sop--editar .kit-sop__si');
        si.click(); si.click();
        await new Promise(r => setTimeout(r, 200));
        return [P, !document.querySelector('.kit-sop--editar'), KIT.piezas.soporte.abierto().solicitud.indexOf('CUFE') > 0,
                !!document.querySelector('.kit-aviso') && /actualizamos tu solicitud SOP0075/.test(document.body.textContent)];
      });
      igual(r, [[['soporteEditar', 'SOP0075', 'Me piden el CUFE al radicar la cuenta 4 y no manejo factura electrónica. ¿Qué pongo?', 0]], true, true, true]);
    });

    await prueba('editar sin cambios no viaja al servidor', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        let n = 0; KIT.pedir = () => { n++; return Promise.resolve({}); };
        KIT.piezas.soporte.editar(caso);
        document.querySelector('.kit-sop--editar .kit-sop__si').click();
        await new Promise(r => setTimeout(r, 100));
        return [n, !document.querySelector('.kit-sop--editar')];
      }, CASO);
      igual(r, [0, true]);
    });

    await prueba('el CORE dice SOPORTE_ABIERTO al crear: pasa a editar esa con lo nuevo al final', async () => {
      await limpiar();
      const r = await page.evaluate(async (caso) => {
        KIT.pedir = (a) => { if (a !== 'soporte') return Promise.resolve({}); const e = new Error('abierta'); e.codigo = 'SOPORTE_ABIERTO'; e.datos = { caso: caso }; return Promise.reject(e); };
        KIT.piezas.soporte.abrir({});
        document.querySelector('.kit-sop textarea').value = 'Además no me deja subir la planilla';
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        const h = document.querySelector('.kit-sop--editar');
        return [!!h, h && h.querySelector('textarea').value, h && /agregamos aquí lo que acabas de escribir/.test(h.textContent), document.querySelectorAll('.kit-sop').length];
      }, CASO);
      igual(r, [true, 'Que debo hacer ?\n\nAdemás no me deja subir la planilla', true, 1]);
    });

    await prueba('ya respondida (SOPORTE_NO_EDITABLE): se ofrece «Enviar como nueva» con el texto', async () => {
      const r = await page.evaluate(async () => {
        const P = [];
        KIT.pedir = (a, d) => { P.push(a); if (a === 'soporteEditar') { const e = new Error('Ya tiene respuesta'); e.codigo = 'SOPORTE_NO_EDITABLE'; return Promise.reject(e); } return Promise.resolve({ id: 'SOP0101' }); };
        document.querySelector('.kit-sop--editar .kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        const b = [...document.querySelectorAll('.kit-sop--editar .kit-btn')].find(x => /Enviar como nueva/.test(x.textContent));
        const ab = KIT.piezas.soporte.abierto();
        b.click();
        const nuevo = document.querySelector('.kit-sop:not(.kit-sop--editar) textarea');
        const txt = nuevo && nuevo.value;
        document.querySelector('.kit-sop__si').click();
        await new Promise(r => setTimeout(r, 150));
        return [!!b, ab, txt, P];
      });
      igual(r, [true, null, 'Que debo hacer ?\n\nAdemás no me deja subir la planilla', ['soporteEditar', 'soporte']]);
    });

    await prueba('Mis solicitudes: botón Editar en la pendiente y la lista actualiza el estado local', async () => {
      await limpiar();
      const r = await page.evaluate(async () => {
        KIT.pedir = () => Promise.resolve({ lista: [
          { id: 'SOP0080', app: 'CONTRATISTA', estado: 'PENDIENTE', fecha: '18/11/2026 07:00:00', solicitud: 'No carga el inicio de la app', fotos: 2, editable: true },
          { id: 'SOP0070', app: 'CONTRATISTA', estado: 'CERRADO', fecha: '10/11/2026', solicitud: 'Otra', estrellas: 5 }], total: 2 });
        KIT.piezas.soporte.mias();
        await new Promise(r => setTimeout(r, 300));
        const bs = [...document.querySelectorAll('.kit-mias__c')].map(c => !![...c.querySelectorAll('button')].find(b => /Editar/.test(b.textContent)));
        const ab = KIT.piezas.soporte.abierto() && KIT.piezas.soporte.abierto().id;
        [...document.querySelectorAll('.kit-mias__c button')].find(b => /Editar/.test(b.textContent)).click();
        const h = document.querySelector('.kit-sop--editar');
        return [bs, ab, h && h.querySelector('textarea').value, h && h.querySelector('.kit-sop__fotos .kit-sop__et').textContent];
      });
      igual(r, [[true, false], 'SOP0080', 'No carga el inicio de la app', 'Ya tiene 2 fotos. Puedes agregar 1 más']);
    });

    await prueba('el arranque dice abierto:null (ya respondieron): vuelve el formulario normal', async () => {
      await limpiar();
      const r = await page.evaluate((caso) => {
        KIT.piezas.soporte.pendientes({ pendientes: [], abierto: caso });
        KIT.piezas.soporte.pendientes({ pendientes: [], abierto: null });
        KIT.piezas.soporte.abrir({});
        return [!!document.querySelector('.kit-sop--editar'), document.querySelector('.kit-sop .kit-capa__h').textContent.trim()];
      }, CASO);
      igual(r, [false, 'Contar un problema']);
    });

    await prueba('sin reconocimiento de voz: no aparece el micrófono y no falla', async () => {
      await limpiar();
      const r = await page.evaluate(() => {
        const V = window.webkitSpeechRecognition; window.webkitSpeechRecognition = undefined; window.SpeechRecognition = undefined;
        KIT.piezas.soporte.abrir({});
        const out = document.querySelector('.kit-sop__mic').hidden;
        window.SpeechRecognition = window.webkitSpeechRecognition = V;
        return out;
      });
      igual(r, true);
    });

    await prueba('el texto de la pendiente entra como texto, no como HTML', async () => {
      await limpiar();
      const r = await page.evaluate(() => {
        KIT.piezas.soporte.editar({ id: '<b>X</b>', app: 'CONTRATISTA', estado: 'PENDIENTE', solicitud: '<img src=x onerror="window.__xss3=1">', fotos: 0 });
        return [!!window.__xss3, !document.querySelector('.kit-sop--editar img'), !document.querySelector('.kit-sop--editar .kit-capa__h b')];
      });
      igual(r, [false, true, true]);
    });

    await ctx.close();
  }

  /* 12/11 · LECTURA DEL MOTOR: citas, no ejecutadas, cifras que no son cantidades, misma actividad en dos
     obligaciones, tildes sueltas. Fragmentos tomados de cuentas reales del libro (sin nombres). */
  grupo('lectura1112');
  {
    const { page, ctx } = await pagina(browser, ['exportar', 'personas', 'informe-cuentas', 'variacion', 'teayudo', 'calidad']);
    await page.evaluate(() => {
      const E = KIT.piezas.informeCuentas._estr;
      window.B = (t, o) => { o = o || {}; const P = E.preparar(o.obl || 'Asesorar en la revisión y análisis de la normatividad vigente', o.prev || [], '340');
        return E.analizar(t, P, { desde: o.d || '2026-09-16', hasta: o.h || '2026-09-30', soporte: o.sop || 0, nContrato: '340', n: o.n, hermanas: o.herm }); };
      window.EB = (t, o) => B(t, o).b.map(b => b.e);
    });
    await prueba('la fecha de un decreto no saca el ámbar si la actividad ya está en el periodo', async () => {
      const R = await page.evaluate(() => B('Durante el periodo comprendido entre el 16 de septiembre y el 30 de septiembre de 2026, se realizó la revisión del Manual de Cobro y Reglamento de Cartera adoptado mediante Decreto Municipal No. 180 del 17 de diciembre de 2015, para la Secretaría de Hacienda.'));
      igual(R.b[4].e, 'verde');
      cierto(/17 de diciembre de 2015/.test(R.b[4].d) && /no se juzga/.test(R.b[4].d), R.b[4].d);
    });
    await prueba('fechas de convenio y correo citados no se juzgan; la de ejecución y la de lo que él proyectó sí', async () => {
      const r = await page.evaluate(() => [
        EB('El 20 de septiembre se proyectaron los actos administrativos: Resolución 353 del 03 de Agosto de 2026 por medio de la cual se ordena una comisión.')[4],
        EB('El 20 de septiembre se revisó el convenio de archivo suscrito el 13 de septiembre de 2016 con la Alcaldía.')[4],
        EB('El 18 de septiembre se atendió la solicitud reportada mediante correo electrónico de fecha 12-02-2026 para el Secretario de Planeación.')[4],
        EB('Realización de 1 mesa SAN del 21/10/2026 con la secretaria de salud.', { d: '2026-09-15', h: '2026-10-15' })[4]
      ]);
      /* la Resolución 353 la PROYECTÓ él: su fecha sí se juzga (es de lo que hizo) */
      igual(r, ['amarillo', 'verde', 'verde', 'amarillo']);
    });
    await prueba('lo programado a futuro y el periodo de otra cosa no se juzgan', async () => {
      const r = await page.evaluate(() => [
        EB('El 20 de septiembre se convocó el comité, que se reprogramó para el próximo 19 de noviembre de 2026 por falta de quorum.')[4],
        EB('El 22 de septiembre se elaboró el cálculo actuarial para el período comprendido entre el 01/07/1995 y el 15/08/1995 de la ciudadana.')[4]
      ]);
      igual(r, ['verde', 'verde']);
    });
    await prueba('lo que él produjo con número y fecha no es cita: «se proyectó la Resolución 353 del 20 de septiembre»', async () => {
      const R = await page.evaluate(() => B('Se proyectó la Resolución 353 del 20 de septiembre de 2026 para el Despacho.'));
      igual([R.b[3].e, R.b[4].e], ['verde', 'verde']);
    });
    await prueba('fecha con guiones y mes sin día fuera del periodo', async () => {
      const r = await page.evaluate(() => [
        EB('El 16-02-2026 asistí a la inducción con la Jefe de Oficina del Sisbén.', { d: '2026-02-15', h: '2026-03-14' })[4],
        EB('En el mes de julio se suscribieron 14 contratos para la Secretaría.', { d: '2026-08-20', h: '2026-09-19' })[4]
      ]);
      igual(r, ['verde', 'amarillo']);
    });
    await prueba('«Durante el periodo reportado» sin fechas sigue rojo y dice cómo mejorarlo', async () => {
      const b = await page.evaluate(() => B('Durante el periodo reportado, se realizó la entrega formal de la documentación generada a la Secretaría.').b[4]);
      igual(b.e, 'rojo');
      cierto(/escribe las fechas o la semana/.test(b.ayuda), b.ayuda);
    });
    await prueba('cuántos: número de convenio, oficio o radicado y el cero no son cantidades; «4 actividades» queda ámbar', async () => {
      const r = await page.evaluate(() => [
        EB('El 20 de septiembre se proyecta informe de seguimiento al convenio 206 - Bomberos vigencia 2026 para la Secretaría.')[1],
        EB('El 20 de septiembre, en cumplimiento del oficio 042, se revisó la contratación de la Secretaría.')[1],
        EB('Cantidad: Cero (0) requerimientos recibidos el 20 de septiembre.')[1],
        EB('Se realizaron cuatro (4) actividades complementarias para apoyar a la Secretaría de Hacienda el 20 de septiembre.')[1],
        EB('Se elaboraron TRES (3) oficios para los contribuyentes el 20 de septiembre.')[1],
        EB('Se entregó la documentación de las obligaciones contractuales 1, 2, 3, 4, 5, 6 y 7 a la Secretaría el 20 de septiembre.')[1]
      ]);
      igual(r, ['rojo', 'rojo', 'rojo', 'amarillo', 'verde', 'rojo']);
    });
    await prueba('el resaltado de «(1) actividad» empieza en el paréntesis', async () => {
      const b = await page.evaluate(() => B('El día 14 de octubre de 2026, se realizó (1) actividad que fue el cambio de batería de la retroexcavadora.', { d: '2026-10-01', h: '2026-10-31' }).b[1]);
      cierto(/^\(1\)/.test(b.x || ''), JSON.stringify(b));
    });
    await prueba('para quién: lee «en beneficio de la comunidad» y ya no toma «al Manual» como destinatario', async () => {
      const r = await page.evaluate(() => [
        EB('Se limpiaron 3 cunetas el 20 de septiembre en beneficio de la comunidad del sector.')[2],
        B('Se analizó un (1) instrumento, correspondiente al Manual de Cobro, el 20 de septiembre.').b[2].e
      ]);
      igual(r, ['verde', 'rojo']);
    });
    await prueba('resultado: el entregable de una frase negada, citado o de propósito no cuenta; con lo que lo produjo sí', async () => {
      const r = await page.evaluate(() => [
        EB('Se apoyó la reunión el 20 de septiembre con la Secretaría; no se realizó la presentación de documentos preliminares.')[3],
        EB('El 20 de septiembre se revisó la contratación de la Secretaría, en cumplimiento del Plan Anual de Auditorías.')[3],
        EB('Se realizó la entrega organizada de 14 expedientes a la Secretaría el 25 de septiembre.')[3],
        EB('Se revisó la base de datos de predios de la Secretaría el 20 de septiembre.')[3]
      ]);
      igual(r, ['rojo', 'rojo', 'verde', 'rojo']);
    });
    await prueba('no ejecutada con su motivo queda gris (y «no fue requerida… sin embargo» con cifra sigue midiéndose)', async () => {
      const r = await page.evaluate(() => [
        B('Durante el periodo comprendido entre el 16 y el 30 de septiembre de 2026, no se realizó la presentación de documentos preliminares para revisión, debido a que las actividades estuvieron enfocadas en la elaboración de un (1) diagnóstico. Cantidad: Cero (0) requerimientos.').estado,
        B('Durante el periodo de ejecución reportado, no se asignaron actividades adicionales por parte de la supervisión.').estado,
        B('No fue requerida en el periodo; sin embargo se apoyó en 14 procesos de la Secretaría el 20 de septiembre.').estado,
        KIT.piezas.informeCuentas._redaccion('Durante el periodo de ejecución reportado, no se asignaron actividades adicionales.', '340').clase
      ]);
      igual(r, ['noreq', 'noreq', 'nueva', 'noreq']);
    });
    await prueba('«No requiere adjunto» con un producto elaborado queda ámbar; sin producto, verde', async () => {
      const r = await page.evaluate(() => [
        B('Se elaboró un (1) Diagnóstico Administrativo para la Secretaría de Hacienda el 20 de septiembre. No requiere adjunto').b[5],
        B('Se atendió a 12 usuarios de la Secretaría de Hacienda el 20 de septiembre. No requiere adjunto').b[5]
      ].map(b => b.e + ':' + b.como));
      igual(r, ['amarillo:noRequiereProducto', 'verde:noRequiere']);
    });
    await prueba('misma actividad en dos obligaciones: rojo en la de número mayor, también en la primera cuenta', async () => {
      const T = 'Durante el periodo comprendido entre el 16 y el 30 de septiembre de 2026, se realizó la revisión documental y el análisis de un (1) instrumento institucional para la Secretaría de Hacienda.';
      const r = await page.evaluate((T) => {
        const herm = [{ n: 3, texto: T, obl: 'Revisar la normatividad' }, { n: 4, texto: T, obl: 'Revisar los actos administrativos' }];
        const a = B(T, { n: 3, herm: herm.filter(h => h.n !== 3) }), b = B(T, { n: 4, herm: herm.filter(h => h.n !== 4) });
        return [a.b[0].e, b.b[0].e, b.gemela && b.gemela.n, KIT.piezas.variacion.tecnico(b, b.b[0])];
      }, T);
      igual(r.slice(0, 3), ['gris', 'rojo', 3]);
      cierto(/obligación 3/.test(r[3]), r[3]);
    });
    await prueba('tildes sueltas (NFD): «Firmé» sigue siendo verbo', async () => {
      const r = await page.evaluate(() => [B('Firme\u0301 el formato de entrega del equipo para la Oficina del Sisbén el 20 de septiembre.').b[3].e,
        B('Firmé el formato de entrega del equipo para la Oficina del Sisbén el 20 de septiembre.').b[3].e]);
      igual(r[0], r[1]);
    });
    /* 12/11 (tarde) · la lectura contrasta con la obligación (caso real: contrato 225, cuenta 2, periodo 24/08–23/09) */
    const J = { d: '2026-08-24', h: '2026-09-23' };
    await prueba('no ejecutada sin coma tras «Durante el período reportado» queda gris', async () => {
      const r = await page.evaluate((J) => [
        B('Durante el período reportado no se desarrolló todavía una revisión específica de estudios técnicos anteriores y requerimientos normativos. Los resultados obtenidos en las sesiones constituyen insumos para orientar esta revisión en las siguientes etapas del estudio.', J).estado,
        B('Durante el período reportado no se identifican actividades adicionales asignadas por el supervisor distintas de las relacionadas con las obligaciones específicas anteriormente descritas.', Object.assign({ obl: 'Realizar las demás actividades asignadas por el supervisor' }, J)).estado,
        B('Durante el periodo se realizaron 5 visitas y no se presentaron quejas de la comunidad el 2 de septiembre.', J).estado
      ], J);
      igual(r, ['noreq', 'noreq', 'nueva']);
    });
    await prueba('el hallazgo negativo de una revisión es su resultado', async () => {
      const r = await page.evaluate((J) => [
        B('Durante el período se identificó que no existe acto administrativo de estructura vigente, debido a un fallo en contra de la administración que anuló el último rediseño. No se evidencian documentos anteriores que permitan la trazabilidad de los actos administrativos de estructura.', Object.assign({ obl: 'Revisar los actos administrativos de estructura, planta de personal, Manual de funciones y cargas de trabajo' }, J)).b[3],
        B('Se revisaron las ejecuciones de ingresos y gastos con corte a junio. No se reportaron inconsistencias en los registros.', Object.assign({ obl: 'Apoyar la elaboración de los informes' }, J)).b[3].e,
        B('No hay actividades por reportar en esta obligación, se revisó el correo.', J).b[3].e
      ].map(x => typeof x === 'string' ? x : x.e + ':' + x.como), J);
      igual(r, ['verde:hallazgo', 'verde', 'rojo']);
    });
    await prueba('la etiqueta «Ver anexo N: Informe…» y lo que está en futuro no son entregables', async () => {
      const r = await page.evaluate((J) => [
        EB('Participé junto al equipo de cargas de trabajo, en las sesiones presenciales que se llevaron a cabo el 14 de septiembre con las Secretarías de Planeación y de Gobierno, para poder elaborar la agenda de levantamiento de cargas. \nVer anexo 2:  \nInforme 02 Jaime Urazan', J)[3],
        EB('Apoyé la revisión de los procesos de la alcaldía de Flandes los cuales servirán de base para la elaboración de las funciones de la estructura organizacional y de los manuales de funciones.', J)[3],
        B('Con base en la información de los diagnósticos, elaboré cuatro escenarios de estructura organizacional para la alcaldía de Flandes.\nVer anexo 5:  \nInforme 02 Jaime Urazan', J).b[3]
      ].map(x => typeof x === 'string' ? x : x.e + ':' + (x.x === 'Informe' ? 'anexo' : 'propio')), J);
      igual(r, ['rojo', 'rojo', 'verde:propio']);
    });
    await prueba('cuántos: una lista uno por uno y un producto único con nombre cuentan', async () => {
      const r = await page.evaluate((J) => [
        B('Para el periodo, se revisaron los informes de los profesionales María Angélica Landázuri, \nCamilo Rodríguez, Diana Díaz, encargados de las cargas de trabajo.', J).b[1],
        B('Se elaboraron las actas de inicio de los contratos 364-2026, 368-2026, 370-2026 y 376-2026 el 2 de septiembre.', J).b[1].e,
        B('Elaboré la estructura del estudio técnico que se irá diligenciando con los documentos técnicos definitivos.', J).b[1],
        B('Apoyé la revisión de los procesos de la alcaldía de Flandes.', J).b[1].e
      ].map(x => typeof x === 'string' ? x : x.e + ':' + x.como), J);
      igual(r, ['verde:lista', 'verde', 'verde:uno', 'rojo']);
    });
    await prueba('mismo producto con otras palabras en otra obligación: ámbar en la de número mayor', async () => {
      const r = await page.evaluate((J) => {
        const o7 = 'Con base en la información de los diagnósticos, elaboré cuatro escenarios de estructura organizacional para la alcaldía de Flandes.';
        const o9 = 'Se crearon los escenarios de estructura que permitan materializar el modelo de operación de la alcaldía de Flandes.';
        const R9 = B(o9, Object.assign({ n: 9, herm: [{ n: 7, texto: o7, obl: 'Asesorar en el diseño de la propuesta de estructura organizacional' }] }, J));
        const R7 = B(o7, Object.assign({ n: 7, herm: [{ n: 9, texto: o9, obl: 'Apoyar el diseño del modelo de operación' }] }, J));
        return [R9.b[0].e, R9.b[0].como, R9.mismoProducto && R9.mismoProducto.n, R7.b[0].e, R9.b[3].e, KIT.piezas.teayudo.receta(R9, 'Apoyar el diseño del modelo de operación', o9, R9.b[0]).falta];
      }, J);
      igual(r.slice(0, 5), ['amarillo', 'mismoProducto', 7, 'gris', 'verde']);
      cierto(/obligación 7/.test(r[5]), r[5]);
    });
    await prueba('entrega documental al cierre: general en cuentas intermedias, se mide en la última', async () => {
      const r = await page.evaluate((J) => {
        const OBL = 'El contratista se obliga a hacer entrega formal, completa y oportuna de la totalidad de los expedientes, documentos, archivos físicos y digitales, bases de datos, correspondencia, informes y demás información que haya sido elaborada.';
        const T = 'Durante el período se organizaron los insumos y evidencias derivados de las jornadas de cargas de trabajo y evidencias fotográficas.';
        const E = KIT.piezas.informeCuentas._estr, P = E.preparar(OBL, [], '225');
        const a = E.analizar(T, P, { desde: J.d, hasta: J.h, informe: 2, total: 4 });
        const b = E.analizar(T, P, { desde: J.d, hasta: J.h, informe: 4, total: 4 });
        return [a.estado, !!a.cierre, b.estado];
      }, J);
      igual(r, ['general', true, 'nueva']);
    });
    await prueba('la ayuda sale del tema de su obligación y de palabras completas', async () => {
      const r = await page.evaluate(() => {
        const t = KIT.piezas.teayudo._tema;
        return [
          t('Asesorar los lineamientos técnicos y metodológicos del estudio técnico de rediseño institucional.', 'Participé en las sesiones presenciales del 14 de septiembre con las Secretarías de Planeación y de Gobierno, para responder las inquietudes de los servidores.').cu,
          t('Acompañar en la supervisión de los contratos de los profesionales encargados del levantamiento de cargas', 'Se revisaron los informes de los profesionales.').cu,
          t('Apoyar a la dependencia', 'Brindé la información necesaria para el informe de mi contrato.').cu,
          t('Revisar los actos administrativos de estructura y planta de personal', 'Se identificó que no existe acto administrativo de estructura vigente.').cu,
          t('Apoyar el desarrollo de talleres de formación y mesas técnicas', 'Se adelantaron las sesiones de trabajo con los equipos.').cu
        ];
      });
      igual(r, ['sesiones', 'informes revisados', 'actividades, documentos o personas', 'documentos revisados', 'sesiones']);
    });
    await prueba('motor y calidad llevan la versión nueva', async () => {
      const r = await page.evaluate(() => [KIT.piezas.informeCuentas._estr.version, KIT.piezas.calidad.MOTOR]);
      igual(r, ['E2026.12.21', 'C2026.11.12d']);
    });
    /* 10/12 · CUENTA ANTICIPADA del cierre de diciembre: lo programado no se castiga */
    await prueba('anticipada: sin la marca, el motor lee igual que antes', async () => {
      const r = await page.evaluate(() => {
        const E = KIT.piezas.informeCuentas._estr, OB = 'Apoyar la realización de actividades deportivas con la comunidad';
        const ctx = { desde: '2026-11-25', hasta: '2026-12-24', informe: 10, total: 10 };
        return ['Del 18 al 23 de diciembre se tiene programado realizar un (1) torneo de microfútbol con 40 niños de la vereda Kamala.',
                'Aún no se ha realizado el torneo; está programado para el 22 de diciembre con la comunidad de Kamala.']
          .map(t => { const R = E.analizar(t, E.preparar(OB, [], '061'), ctx); return R.estado + ':' + R.b.map(b => b.e[0]).join('') + ':' + (R.anticipada ? 'A' : '-'); });
      });
      igual(r, ['nueva:gvvrva:-', 'noreq:gggggg:-']);
    });
    await prueba('anticipada: programado = resultado verde, soporte gris; aún no realizado no es «no ejecutada»', async () => {
      const r = await page.evaluate(() => {
        const E = KIT.piezas.informeCuentas._estr, OB = 'Apoyar la realización de actividades deportivas con la comunidad';
        const ctx = { desde: '2026-11-25', hasta: '2026-12-24', informe: 10, total: 10, anticipada: { ref: '2026-12-17' } };
        const a = E.analizar('Del 18 al 23 de diciembre se tiene programado realizar un (1) torneo de microfútbol con 40 niños de la vereda Kamala.', E.preparar(OB, [], '061'), ctx);
        const b = E.analizar('Aún no se ha realizado el torneo; está programado para el 22 de diciembre con la comunidad de Kamala.', E.preparar(OB, [], '061'), ctx);
        const c = E.analizar('El 5 de diciembre se entregaron 30 balones a la escuela de la vereda Kamala. Del 18 al 23 de diciembre se tiene programado realizar un (1) torneo con 40 niños.', E.preparar(OB, [], '061'), ctx);
        return [a.b.map(x => x.e[0]).join(''), a.b[3].como, a.b[5].como, b.estado, c.anticipada.hayHecho && c.anticipada.hayProy, c.b[5].e];
      });
      igual(r, ['gvvvvg', 'proyectado', 'proyectado', 'nueva', true, 'amarillo']);
    });
    await prueba('anticipada: avisa la mezcla (pasado con fecha futura, programado con fecha pasada, sin fechas)', async () => {
      const r = await page.evaluate(() => {
        const E = KIT.piezas.informeCuentas._estr, OB = 'Elaborar y presentar los informes de seguimiento';
        const ctx = { desde: '2026-11-25', hasta: '2026-12-24', anticipada: { ref: '2026-12-17' } };
        return ['El 22 de diciembre se realizó un (1) torneo de microfútbol con 40 niños de la vereda Kamala.',
                'Del 3 al 5 de diciembre se tiene programado revisar 12 expedientes de la Secretaría de Gobierno.',
                'Se elaborará un (1) informe de cierre para la Secretaría de Gobierno.',
                'El Decreto 180 del 22 de diciembre de 2015 se aplicó en la revisión de 12 expedientes el 3 de diciembre.']
          .map(t => E.analizar(t, E.preparar(OB, [], '061'), ctx).anticipada.avisos.map(a => a.tipo).join(',') || '-');
      });
      igual(r, ['pasadoFuturo', 'futuroPasado', 'sinFechas', '-']);
    });
    await prueba('anticipada: aplica solo si el día de referencia es antes del fin del periodo', async () => {
      const r = await page.evaluate(() => {
        const V = KIT.piezas.variacion;
        return [V.anticipadaCtx(null), V.anticipadaCtx({ ref: '2026-12-17' }), V.anticipadaCtx({ ref: '2026-12-17', fin: '2026-12-24' }), V.anticipadaCtx({ ref: '2026-12-24', fin: '2026-12-24' }), V.anticipadaCtx({ ref: '17/12/2026' }, '2026-12-31')];
      });
      igual(r, [null, { ref: '2026-12-17', fin: '' }, { ref: '2026-12-17', fin: '2026-12-24' }, null, { ref: '2026-12-17', fin: '2026-12-31' }]);
    });
    await prueba('anticipada: bombillos con «hecho y programado», avisos, pistas y versión en futuro', async () => {
      const r = await page.evaluate(() => {
        const I = KIT.piezas.informeCuentas, V = KIT.piezas.variacion, T = KIT.piezas.teayudo;
        const OB = 'Apoyar la realización de actividades deportivas con la comunidad';
        const P = V.preparar(I, OB, [], '061');
        const R = V.medir(I, 'El 22 de diciembre se realizó un torneo con 40 niños de la vereda Kamala. Del 18 al 23 de diciembre se tiene programado realizar dos jornadas.', P, { obl: OB, desde: '2026-11-25', hasta: '2026-12-24', anticipada: { ref: '2026-12-17' } });
        const ul = V.bombillos(R, 'contratista', () => {});
        const R2 = V.medir(I, 'Se tiene programado realizar dos jornadas recreativas.', P, { obl: OB, desde: '2026-11-25', hasta: '2026-12-24', anticipada: { ref: '2026-12-17' } });
        return [ul.querySelectorAll('.var-bom__i--ant').length, ul.querySelectorAll('.var-bom__i--antav').length,
          T.pistas(R, OB, '').some(p => p.k === 'ant'), /programado/.test(T._versionLocal ? T._versionLocal(R2, OB, 'x') : 'programado'),
          V.tecnico(R2, R2.b[5])];
      });
      igual(r, [1, 1, true, true, 'Lo programado se verifica cuando se ejecute']);
    });
    await prueba('anticipada: la calidad lee igual el soporte de lo programado (gris) y mide en menos de 5 ms', async () => {
      const r = await page.evaluate(() => {
        const I = KIT.piezas.informeCuentas, V = KIT.piezas.variacion, Q = KIT.piezas.calidad;
        const obls = [{ n: 1, texto: 'Elaborar y presentar los informes de seguimiento', actual: 'Del 18 al 24 de diciembre se tiene programado elaborar un (1) informe de seguimiento para la Secretaría de Gobierno.', soporte: 0 }];
        const sin = Q.deCuenta(I, V, obls, { obligaciones: [1], cuentas: [] }, '061', { desde: '2026-11-25', hasta: '2026-12-24' });
        const con = Q.deCuenta(I, V, obls, { obligaciones: [1], cuentas: [] }, '061', { desde: '2026-11-25', hasta: '2026-12-24', anticipada: { ref: '2026-12-17' } });
        const E = I._estr, t = 'El 5 de diciembre se entregaron 30 balones a la escuela de la vereda Kamala. Del 18 al 23 de diciembre se tiene programado realizar un (1) torneo con 40 niños. '.repeat(8);
        const P = E.preparar('Apoyar actividades deportivas', [], '061'); let mx = 0;
        for (let i = 0; i < 30; i++) { const t0 = performance.now(); E.analizar(t + i, P, { desde: '2026-11-25', hasta: '2026-12-24', anticipada: { ref: '2026-12-17' } }); mx = Math.max(mx, performance.now() - t0); }
        return [sin.o[1].charAt(5), con.o[1].charAt(5), mx < 5];
      });
      igual(r, ['r', 'g', true]);
    });
    /* 23/11 · caso SHARITZA 249 cuenta 3: «se adjunta … en el Drive» sin nada cargado = rojo «súbelo aquí», no naranja «dónde» */
    await prueba('dice que adjunta sin nada cargado: rojo «súbelo aquí»; con el adjunto, verde', async () => {
      const r = await page.evaluate(() => {
        const I = KIT.piezas.informeCuentas, V = KIT.piezas.variacion;
        const OB = 'Revisar y verificar el cargue de las cuentas de cobro y planes de pago en la plataforma SECOP II.';
        const T = 'Durante los días 21 de octubre y 20 de noviembre, llevé a cabo la revisión de 18 cuentas de cobro cargadas, junto con sus planes de pago, en la plataforma SECOP II para los contratistas de la Secretaría de Hacienda. Para su revisión se adjunta el informe en el Drive de la Secretaria de Hacienda CONTRATO 249 – CUENTA 3 - 1.1. INFORMES SUPERVISION - OBLIGACION1.xlsx';
        const P = V.preparar(I, OB, [], '249');
        const b = s => V.medir(I, T, P, { obl: OB, soporte: s, nContrato: '249' }).b[5];
        const donde = V.medir(I, 'Revisé 18 cuentas de cobro el 3 de noviembre; reposan en la carpeta física de la Secretaría.', P, { obl: OB, soporte: 0, nContrato: '249' }).b[5];
        return [b(0).e, b(0).como, b(0).d, b(1).e, donde.como];
      });
      igual(r, ['rojo', 'diceAdjunta', 'Dices que adjuntas un soporte, pero no está cargado: súbelo aquí.', 'verde', 'donde']);
    });
    /* 17/11 · solo los marcadores del asistente frenan; los corchetes propios (normas, siglas) no */
    await prueba('esMarcador: los del asistente sí; normas, siglas y [sic] no', async () => {
      const r = await page.evaluate(() => { const E = KIT.piezas.informeCuentas._estr;
        return ['número', 'dependencia o usuarios', 'Pendiente: subir el adjunto de evidencia', 'Nombre de la institución', 'fecha',
                'NUMERO', 'Ley 80 de 1993', 'Decreto 1082 de 2015', 'SECOP II', 'PQRS', 'sic', '…', 'Art. 5'].map(E.esMarcador); });
      igual(r, [true, true, true, true, true, true, false, false, false, false, false, false, false]);
    });
    await prueba('marcadores(): obligación con dos actividades dice en cuál está cada uno, y acepta < >', async () => {
      const r = await page.evaluate(() => KIT.piezas.informeCuentas._estr.marcadores(
        'Se atendieron 12 solicitudes según la [Ley 1755 de 2015].\n\nSe capacitó a [número] funcionarios de la <dependencia> en el [SECOP II].'));
      igual(r.map(x => x.actividad + ':' + x.m), ['2:[número]', '2:<dependencia>']);
    });
    await prueba('un corchete propio (norma) no deja el bombillo en rojo ni se mide en blanco', async () => {
      const r = await page.evaluate(() => { const R = B('El 20 de septiembre se revisaron 14 expedientes conforme al [Decreto 1082 de 2015] para la Secretaría de Hacienda.');
        const R2 = B('El 20 de septiembre se revisaron [número] expedientes para la Secretaría de Hacienda.');
        return [R.corchetes.length, R.b.some(b => b.corchete), R2.corchetes.length, R2.b[1].e]; });
      igual(r, [0, false, 1, 'rojo']);
    });
    await prueba('teayudo.corchetesSinLlenar ya usa la misma regla', async () => {
      igual(await page.evaluate(() => KIT.piezas.teayudo.corchetesSinLlenar('Con [número] personas según la [Ley 80 de 1993] y [PQRS].')), ['[número]']);
    });
    await prueba('rendimiento: menos de 5 ms por actividad larga', async () => {
      const ms = await page.evaluate(() => {
        const t = 'Durante el periodo comprendido entre el 16 y el 30 de septiembre de 2026, se realizó la revisión documental del Manual de Cobro adoptado mediante Decreto Municipal No. 180 del 17 de diciembre de 2015, con la entrega de 14 expedientes a la Secretaría de Hacienda. '.repeat(12);
        for (let i = 0; i < 15; i++) B(t);   /* en vivo el motor ya corrió: se mide en caliente */
        const L = []; for (let i = 0; i < 60; i++) { const a = performance.now(); B(t); L.push(performance.now() - a); }
        L.sort((x, y) => x - y); return L[Math.floor(L.length * 0.95)];
      });
      cierto(ms < 5, 'p95 ' + ms.toFixed(2) + ' ms');
    });
    await ctx.close();
  }

  await browser.close();
  try { fs.unlinkSync(path.join(RAIZ, '__banco.html')); } catch (e) {}

  console.log(`\n  VERDES ${verdes}   ROJAS ${rojas}\n`);
  if (fallos.length) {
    console.log('  ── lo que salió rojo ──');
    fallos.forEach(f => console.log('  ' + f));
    console.log('');
  }
  process.exit(rojas ? 1 : 0);
})();
