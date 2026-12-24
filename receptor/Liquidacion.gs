/**
 * PROYECTO: NACIONALES  ·  ARCHIVO: Liquidacion.gs
 * Hoja de liquidación de gastos de un nacional. Solo se entra con la clave de la Federación.
 * Lee el campeonato, los subvencionados y los inscritos; guarda en NAC LIQUIDACION. No toca nada más.
 */
function nacLiqLeer_(p) {
  nacExigirPase_(p);
  const d = nacCampeonato_(p.codigo);
  if (!d) return { ok: false, error: 'No existe el campeonato ' + p.codigo + '.' };
  const inscritos = nacTabla_('NAC INSCRITOS').filas.filter(function (i) { return nacMayus_(i['CODIGO']) === d.codigo; });
  const deportistas = (d.haySubvencion === 'SI' ? d.subvencionados : []).map(function (s) {
    const i = inscritos.filter(function (x) { return nacMayus_(x['DNI']) === s.dni; })[0];
    return { dni: s.dni, nombre: s.nombre || (i ? nacTexto_(i['NOMBRE COMPLETO']).split(' | ').slice(0, 2).join(' ') : ''),
             modulo: s.modulo, opcion: i ? nacMayus_(i['OPCION']) : '', inscrito: !!i };
  });
  const c = inscritos.filter(function (x) { return nacMayus_(x['PARTICIPA COMO']) === 'CAPITAN'; })[0];
  const f = c ? nacTabla_('DEPORTISTAS').filas.filter(function (x) { return nacMayus_(x['DNI']) === nacMayus_(c['DNI']); })[0] : null;
  const capitan = c ? { nombre: nacTexto_(c['NOMBRE COMPLETO']).split(' | ').slice(0, 2).join(' '), nif: nacMayus_(c['DNI']),
                        telefono: f ? nacTexto_(f['TELEFONO']) : '', mail: f ? nacTexto_(f['EMAIL']) : '' } : null;
  const g = nacTabla_('NAC LIQUIDACION').filas.filter(function (x) { return nacMayus_(x['CODIGO']) === d.codigo; })[0];
  let guardado = null;
  if (g) { try { guardado = JSON.parse(g['DATOS']); } catch (e) { guardado = null; } }
  const datos = {};
  ['codigo', 'nombre', 'medio', 'fechaInicio', 'fechaFin', 'escenario', 'concentracion', 'precioA', 'precioB', 'precioB2', 'cebo',
    'haySubvencion', 'porcentaje', 'vehiculos', 'reparto', 'transporte', 'ayudaRio', 'vaCapitan', 'capitanVehiculo', 'capitanHotel']
      .forEach(function (k) { datos[k] = d[k] === undefined ? '' : d[k]; });
  return { ok: true, campeonato: datos, deportistas: deportistas, capitan: capitan, guardado: guardado };
}

function nacLiqGuardar_(p) {
  nacExigirPase_(p);
  const d = nacCampeonato_(p.codigo);
  if (!d) return { ok: false, error: 'No existe el campeonato ' + p.codigo + '.' };
  const texto = JSON.stringify(p.datos || {});
  if (texto.length > 40000) return { ok: false, error: 'Demasiados datos.' };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const t = nacTabla_('NAC LIQUIDACION');
    const g = t.filas.filter(function (x) { return nacMayus_(x['CODIGO']) === d.codigo; })[0];
    const v = { 'FECHA': new Date(), 'ESTADO': 'GUARDADA', 'TOTAL': Math.round((Number(p.total) || 0) * 100) / 100, 'DATOS': texto };
    if (g) nacCambiar_(t, g._fila, v); else nacAnadir_(t, [Object.assign({ 'CODIGO': d.codigo }, v)]);
    const n = nacTabla_('NACIONALES'), f = n.filas.filter(function (x) { return nacMayus_(x['CODIGO']) === d.codigo; })[0];
    n.hoja.getRange(f._fila, n.cabeceras.indexOf('ENLACE LIQUIDACION') + 1).setRichTextValue(SpreadsheetApp.newRichTextValue()
        .setText('Liquidación ' + d.codigo).setLinkUrl(NAC_WEB + 'liquidacion.html?cto=' + encodeURIComponent(d.codigo)).build());
    SpreadsheetApp.flush();
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/** EJECUTAR UNA VEZ: apunta en la pestaña ENLACES los enlaces de los nacionales, con texto corto. No repite ni cambia los que ya hay. */
function ponerEnlacesNacionales() {
  const h = nacLibro_().getSheetByName('ENLACES');
  if (!h) throw new Error('No encuentro la pestaña ENLACES. No se ha cambiado nada.');
  const hay = h.getRange(1, 1, h.getLastRow(), 1).getValues().map(function (r) { return nacTexto_(r[0]); });
  const nuevas = [
    ['Nacionales · Preparar campeonato', 'Preparar campeonato', NAC_WEB + 'federacion.html', 'Tu página, con la clave de la Federación'],
    ['Nacionales · Liquidación de gastos', 'Liquidación', NAC_WEB + 'liquidacion.html', 'Con la clave de la Federación'],
    ['Nacionales · Guía de trabajo (PDF)', 'Guía PDF', NAC_WEB + 'guia.pdf', 'Qué hacer cuando llega una convocatoria'],
    ['Nacionales · Páginas (GitHub)', 'GitHub nacionales', 'https://github.com/FASPYC/nacionales', '']
  ].filter(function (n) { return hay.indexOf(n[0]) === -1; });
  nuevas.forEach(function (n) {
    const f = h.getLastRow() + 1;
    h.getRange(f, 1).setValue(n[0]); h.getRange(f, 3).setValue(n[3]);
    h.getRange(f, 2).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(n[1]).setLinkUrl(n[2]).build());
    h.getRange(f, 1, 1, 3).setBorder(true, true, true, true, true, true);
  });
  Logger.log('ENLACES CORRECTOS · añadidos: ' + nuevas.length);
}
