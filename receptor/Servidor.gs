/**
 * PROYECTO: NACIONALES  ·  ARCHIVO: Servidor.gs
 * Recibe lo que envían las páginas de GitHub y guarda en FASPYC MAESTRA.
 * Aquí está la parte de la Federación: entrar con la clave, guardar y crear campeonatos nacionales.
 * Solo escribe en NACIONALES y NAC SUBVENCIONADOS. No toca ninguna otra pestaña.
 * La clave está en Configuración del proyecto → Propiedades del script → CLAVE_FEDERACION.
 */
const NAC_WEB = 'https://faspyc.github.io/nacionales/';
const NAC_ZONA = 'Europe/Madrid';
const NAC_MODALIDADES = ['SALMONIDOS', 'MAR COSTA', 'EMBARCACION FONDEADA', 'CARNIVOROS', 'CIPRINIDOS', 'CORCHEO'];
const NAC_ACCIONES = {
  fedEntrar: 'nacFedEntrar_',
  fedLeer: 'nacFedLeer_',
  fedDni: 'nacFedDni_',
  fedGuardar: 'nacFedGuardar_',
  fedAbrir: 'nacFedAbrir_',
  fedAfiliacion: 'nacFedAfiliacion_',
  clubInicio: 'nacClubInicio_',
  clubEntrar: 'nacClubEntrar_',
  clubAfiliacion: 'nacClubAfiliacion_',
  clubDni: 'nacClubDni_',
  clubDocumento: 'nacClubDocumento_',
  clubEnviar: 'nacClubEnviar_',
  clubSolicitar: 'nacClubSolicitar_',
  liqLeer: 'nacLiqLeer_',
  liqGuardar: 'nacLiqGuardar_'
};

function doGet() {
  return nacJson_({ ok: true, servicio: 'NACIONALES FASPYC en marcha' });
}

function doPost(e) {
  try {
    const p = JSON.parse(e.postData.contents);
    const nombre = Object.prototype.hasOwnProperty.call(NAC_ACCIONES, p.accion) ? NAC_ACCIONES[p.accion] : '';
    const funcion = nombre ? globalThis[nombre] : null;
    if (typeof funcion !== 'function') return nacJson_({ ok: false, error: 'Esa opción todavía no está preparada.' });
    return nacJson_(funcion(p));
  } catch (err) {
    Logger.log(err.stack || err.message);
    return nacJson_({ ok: false, error: err.message });
  }
}

function nacJson_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ================= HOJA ================= */
let NAC_LIBRO_ = null;
function nacLibro_() {
  if (!NAC_LIBRO_) NAC_LIBRO_ = SpreadsheetApp.openById(NAC_ID_MAESTRA);
  return NAC_LIBRO_;
}

/** Lee una pestaña: cada fila es un objeto con sus cabeceras y _fila. */
function nacTabla_(nombre) {
  const hoja = nacLibro_().getSheetByName(nombre);
  if (!hoja) throw new Error('No existe la pestaña ' + nombre + ' en FASPYC MAESTRA.');
  const datos = hoja.getDataRange().getValues();
  const cabeceras = datos[0].map(function (c) { return String(c).trim().toUpperCase(); });
  const filas = [];
  for (let i = 1; i < datos.length; i++) {
    if (datos[i].every(function (v) { return v === '' || v === null; })) continue;
    const o = { _fila: i + 1 };
    cabeceras.forEach(function (c, j) { if (c) o[c] = datos[i][j]; });
    filas.push(o);
  }
  return { hoja: hoja, cabeceras: cabeceras, filas: filas };
}

/** Un texto que empiece por = + - @ se guarda como texto, nunca como fórmula. */
function nacCelda_(v) {
  if (v === undefined || v === null) return '';
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

/** Cambia solo las columnas indicadas de una fila. */
function nacCambiar_(tabla, fila, campos) {
  Object.keys(campos).forEach(function (c) {
    const col = tabla.cabeceras.indexOf(c);
    if (col === -1) throw new Error('Falta la columna ' + c + ' en ' + tabla.hoja.getName() + '.');
    tabla.hoja.getRange(fila, col + 1).setNumberFormat(NAC_FORMATOS[c] || 'General').setValue(nacCelda_(campos[c]));
  });
}

/** Añade filas al final. */
function nacAnadir_(tabla, objetos) {
  if (!objetos.length) return;
  const h = tabla.hoja;
  const primera = h.getLastRow() + 1;
  const faltan = primera + objetos.length - 1 - h.getMaxRows();
  if (faltan > 0) h.insertRowsAfter(h.getMaxRows(), faltan);
  const rango = h.getRange(primera, 1, objetos.length, tabla.cabeceras.length);
  rango.setNumberFormats(objetos.map(function () {
    return tabla.cabeceras.map(function (c) { return NAC_FORMATOS[c] || 'General'; });
  }));
  rango.setValues(objetos.map(function (o) {
    return tabla.cabeceras.map(function (c) { return nacCelda_(o[c]); });
  }));
}

/* ================= TEXTOS, FECHAS Y DNI ================= */
function nacTexto_(v) { return String(v === undefined || v === null ? '' : v).trim(); }
function nacMayus_(v) { return nacTexto_(v).toUpperCase(); }

/** '2027-06-03' → fecha. Con finDeDia, a las 23:59. Devuelve null si no vale. */
function nacFecha_(iso, finDeDia) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nacTexto_(iso));
  if (!m) return null;
  const f = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), finDeDia ? 23 : 0, finDeDia ? 59 : 0);
  return f.getMonth() === Number(m[2]) - 1 && f.getDate() === Number(m[3]) ? f : null;
}
function nacIso_(v) {
  return v instanceof Date && !isNaN(v) ? Utilities.formatDate(v, NAC_ZONA, 'yyyy-MM-dd') : '';
}

function nacDni_(texto) {
  const s = nacMayus_(texto).replace(/[\s.\-]/g, '');
  const m = /^([XYZ]?)(\d{1,8})([A-Z]?)$/.exec(s);
  if (!m || (m[1] && m[2].length !== 7)) return { ok: false, error: 'DNI o NIE no válido' };
  const numero = m[1] ? m[2] : ('00000000' + m[2]).slice(-8);
  const letra = 'TRWAGMYFPDXBNJZSQVHLCKE'.charAt(Number({ '': '', X: '0', Y: '1', Z: '2' }[m[1]] + numero) % 23);
  if (m[3] && m[3] !== letra) return { ok: false, error: 'La letra del DNI no es correcta' };
  return { ok: true, valor: m[1] + numero + letra };
}

/* ================= CLAVE DE LA FEDERACIÓN ================= */
function nacFedEntrar_(p) {
  const cache = CacheService.getScriptCache();
  const fallos = Number(cache.get('NAC_FALLOS') || 0);
  if (fallos >= 8) return { ok: false, error: 'Demasiados intentos. Espera 15 minutos.' };
  const buena = nacTexto_(PropertiesService.getScriptProperties().getProperty('CLAVE_FEDERACION'));
  if (!buena) return { ok: false, error: 'Falta la propiedad CLAVE_FEDERACION en el proyecto NACIONALES.' };
  if (nacTexto_(p.clave) !== buena) {
    cache.put('NAC_FALLOS', String(fallos + 1), 900);
    return { ok: false, error: 'Clave incorrecta.' };
  }
  cache.remove('NAC_FALLOS');
  const pase = Utilities.getUuid();
  cache.put('NAC_PASE_' + pase, 'SI', 21600);
  return { ok: true, pase: pase, campeonatos: nacLista_(), habituales: nacHabituales_(), modalidades: NAC_MODALIDADES };
}

function nacExigirPase_(p) {
  if (!p.pase || CacheService.getScriptCache().get('NAC_PASE_' + p.pase) !== 'SI') {
    throw new Error('La sesión ha caducado. Vuelve a entrar con tu clave.');
  }
}

/* ================= CAMPEONATOS ================= */
function nacDatos_(fila) {
  try { return JSON.parse(fila['DATOS'] || '{}'); } catch (e) { return {}; }
}

function nacLista_() {
  const inscritos = {};
  nacTabla_('NAC INSCRITOS').filas.forEach(function (i) {
    if (nacMayus_(i['PARTICIPA COMO']).indexOf('DEPORTISTA') === 0) {
      const c = nacMayus_(i['CODIGO']);
      inscritos[c] = (inscritos[c] || 0) + 1;
    }
  });
  return nacTabla_('NACIONALES').filas.filter(function (f) { return nacTexto_(f['CODIGO']); }).map(function (f) {
    const c = nacMayus_(f['CODIGO']);
    return { codigo: c, nombre: nacTexto_(f['NOMBRE']), inicio: nacIso_(f['FECHA INICIO']),
             plazo: nacIso_(f['PLAZO CLUBES']), estado: nacMayus_(f['ABIERTO']), inscritos: inscritos[c] || 0 };
  }).sort(function (a, b) { return b.inicio.localeCompare(a.inicio); });
}

/** Lo que casi nunca cambia: la cuenta queda fija desde la primera vez; el resto, del último campeonato guardado. */
function nacHabituales_() {
  const filas = nacTabla_('NACIONALES').filas;
  const ultimo = filas.length ? nacDatos_(filas[filas.length - 1]) : {};
  const h = {};
  ['cuenta', 'uniformidad', 'precioRopa'].forEach(function (c) { if (ultimo[c]) h[c] = ultimo[c]; });
  const fija = nacTexto_(PropertiesService.getScriptProperties().getProperty('CUENTA_INGRESO'));
  if (fija) h.cuenta = fija;
  return h;
}

/** Datos de un campeonato. Lo que esté escrito en las columnas de la hoja manda sobre lo guardado. */
function nacCampeonato_(codigo) {
  const c = nacMayus_(codigo);
  const f = nacTabla_('NACIONALES').filas.filter(function (x) { return nacMayus_(x['CODIGO']) === c; })[0];
  if (!f) return null;
  const d = nacDatos_(f);
  d.codigo = c;
  d.nombre = nacTexto_(f['NOMBRE']);
  d.modalidad = nacMayus_(f['MODALIDAD']);
  d.tipo = nacMayus_(f['TIPO INSCRIPCION']);
  d.fechaInicio = nacIso_(f['FECHA INICIO']);
  d.fechaFin = nacIso_(f['FECHA FIN']);
  d.escenario = nacTexto_(f['ESCENARIO']);
  d.concentracion = nacTexto_(f['CONCENTRACION']);
  d.cierreFepyc = nacIso_(f['CIERRE FEPYC']);
  d.plazoClubes = nacIso_(f['PLAZO CLUBES']);
  d.estado = nacMayus_(f['ABIERTO']);
  d.subvencionados = nacTabla_('NAC SUBVENCIONADOS').filas
      .filter(function (s) { return nacMayus_(s['CODIGO']) === c; })
      .map(function (s) {
        return { dni: nacMayus_(s['DNI']), nombre: nacTexto_(s['NOMBRE COMPLETO']), modulo: nacMayus_(s['MODULO']) };
      });
  return d;
}

function nacFedLeer_(p) {
  nacExigirPase_(p);
  const d = nacCampeonato_(p.codigo);
  return d ? { ok: true, datos: d, enlace: nacEnlace_(d.codigo) } : { ok: false, error: 'No existe el campeonato ' + p.codigo + '.' };
}

/** Busca un deportista por DNI para poner su nombre en la lista de subvencionados. */
function nacFedDni_(p) {
  nacExigirPase_(p);
  const n = nacDni_(p.dni);
  if (!n.ok) return n;
  const d = nacTabla_('DEPORTISTAS').filas.filter(function (f) { return nacMayus_(f['DNI']) === n.valor; })[0];
  return { ok: true, dni: n.valor, nombre: d ? (nacTexto_(d['NOMBRE']) + ' ' + nacTexto_(d['APELLIDOS'])).toUpperCase() : '' };
}

function nacEnlace_(codigo) { return NAC_WEB + '?cto=' + encodeURIComponent(codigo); }

/** Especialidades de los nacionales. */
const NAC_ESPECIALIDADES = ['SALMONIDOS', 'MAR COSTA', 'EMBARCACION FONDEADA', 'CARNIVOROS', 'CIPRINIDOS', 'CORCHEO',
  'PESCA DESDE ROCA', 'SPINNING'];

/** Devuelve la lista de fallos. Con soloBorrador solo se exige el código. */
function nacFallos_(d, soloBorrador) {
  const m = [];
  if (!/^[A-Z][A-Z0-9\-]{1,14}\d{2}$/.test(d.codigo)) m.push('Código');
  if (soloBorrador) return m;
  const texto = function (c, t) { if (!nacTexto_(d[c])) m.push(t); };
  const fecha = function (c, t) { if (!nacFecha_(d[c])) m.push(t); };
  const euros = function (c, t) { if (nacTexto_(d[c]) === '' || !(Number(d[c]) >= 0)) m.push(t); };
  const siNo = function (c, t) { if (['SI', 'NO'].indexOf(d[c]) === -1) m.push(t); };
  texto('nombre', 'Campeonato');
  if (NAC_ESPECIALIDADES.indexOf(d.modalidad) === -1) m.push('Modalidad');
  if (['INDIVIDUAL', 'DUOS', 'CLUBES'].indexOf(d.tipo) === -1) m.push('Tipo');
  if (d.tipo === 'CLUBES' && !(Number(d.porEquipo) >= 2)) m.push('Deportistas por equipo');
  if (['RIO', 'MAR'].indexOf(d.medio) === -1) m.push('Río o mar');
  fecha('fechaInicio', 'Primer día'); fecha('fechaFin', 'Último día');
  texto('escenario', 'Escenario'); texto('concentracion', 'Concentración');
  fecha('cierreFepyc', 'Cierre FEPYC'); fecha('plazoClubes', 'Límite para los clubes');
  euros('precioA', 'Precio opción A'); euros('precioB', 'Precio opción B');
  euros('cuotaCapitan', 'Cuota capitán / acompañante'); euros('habIndividual', 'Habitación individual');
  euros('cena', 'Cena de clausura');
  if (d.medio === 'MAR') euros('cebo', 'Cebo');
  siNo('haySubvencion', '¿Hay subvención?');
  if (d.haySubvencion === 'SI') {
    if (!d.subvencionados.length) m.push('Lista de subvencionados');
    euros('porcentaje', 'Porcentaje'); euros('vehiculos', 'Vehículos');
    if (['CONDUCTORES', 'TODOS'].indexOf(d.reparto) === -1) m.push('Reparto del viaje');
    if (['COCHE', 'AVION', 'BARCO'].indexOf(d.transporte) === -1) m.push('Cómo viajan');
    if (d.medio === 'RIO') euros('ayudaRio', 'Ayuda escenario río');
  }
  siNo('vaCapitan', '¿Va capitán?');
  if (d.vaCapitan === 'SI') {
    siNo('capitanCuota', 'Cuota del capitán subvencionada'); siNo('capitanVehiculo', 'Vehículo del capitán');
    siNo('capitanHotel', 'Hotel del capitán');
  }
  siNo('acompanantes', '¿Acompañantes?'); siNo('cenaSuelta', '¿Cena suelta?'); siNo('reservas', '¿Reservas?');
  if (d.reservas === 'SI' && !(Number(d.numReservas) >= 1)) m.push('Cuántas reservas');
  siNo('hayRopa', '¿Hay uniformidad?');
  if (d.hayRopa === 'SI') {
    texto('uniformidad', 'Nombre de la uniformidad'); euros('precioRopa', 'Precio de la ropa');
    siNo('ropaObligatoria', '¿Ropa obligatoria?'); siNo('ropaCapitan', '¿Ropa del capitán?');
  }
  if (!/^ES\d{22}$/.test(d.cuenta || '')) m.push('Cuenta de ingreso');
  const ini = nacFecha_(d.fechaInicio), fin = nacFecha_(d.fechaFin);
  const cierre = nacFecha_(d.cierreFepyc), plazo = nacFecha_(d.plazoClubes);
  if (ini && fin && fin < ini) m.push('El último día es anterior al primero');
  if (ini && d.codigo.slice(-2) !== String(ini.getFullYear()).slice(-2)) m.push('El código no acaba en el año del campeonato');
  if (ini && cierre && cierre >= ini) m.push('El cierre de la FEPYC es posterior al campeonato');
  if (plazo && cierre && plazo > cierre) m.push('El límite de los clubes es posterior al cierre de la FEPYC');
  return m;
}

const NAC_CAMPOS = ['codigo', 'nombre', 'modalidad', 'tipo', 'porEquipo', 'medio', 'fechaInicio', 'fechaFin', 'escenario', 'concentracion',
  'cierreFepyc', 'plazoClubes', 'precioA', 'precioB', 'precioB2', 'cuotaCapitan', 'habIndividual', 'cena', 'cebo',
  'haySubvencion', 'porcentaje', 'vehiculos', 'reparto', 'transporte', 'ayudaRio',
  'vaCapitan', 'capitanCuota', 'capitanVehiculo', 'capitanHotel', 'acompanantes', 'cenaSuelta', 'reservas', 'numReservas',
  'hayRopa', 'uniformidad', 'precioRopa', 'ropaObligatoria', 'ropaCapitan', 'cuenta', 'licenciaConcreta'];

/** p.modo: 'BORRADOR' o 'CREAR'. p.nuevo: true si es un campeonato que no estaba guardado. */
function nacFedGuardar_(p) {
  nacExigirPase_(p);
  const d = {};
  NAC_CAMPOS.forEach(function (c) { d[c] = nacTexto_((p.datos || {})[c]).slice(0, 300); });
  d.codigo = d.codigo.toUpperCase().replace(/\s/g, '');
  d.cuenta = d.cuenta.toUpperCase().replace(/\s/g, '');
  d.subvencionados = [];
  const vistos = {};
  ((p.datos || {}).subvencionados || []).forEach(function (s) {
    if (!nacTexto_(s.dni) && !nacTexto_(s.nombre)) return;
    const n = nacDni_(s.dni);
    if (!n.ok) throw new Error('Subvencionados · ' + (nacTexto_(s.nombre) || s.dni) + ': ' + n.error + '.');
    if (vistos[n.valor]) throw new Error('Subvencionados · el DNI ' + n.valor + ' está repetido.');
    if (['A', 'B', 'B2'].indexOf(nacMayus_(s.modulo)) === -1) throw new Error('Subvencionados · falta el módulo de ' + n.valor + '.');
    vistos[n.valor] = true;
    d.subvencionados.push({ dni: n.valor, nombre: nacMayus_(s.nombre), modulo: nacMayus_(s.modulo) });
  });

  const borrador = p.modo !== 'CREAR';
  const fallos = nacFallos_(d, borrador);
  if (fallos.length) return { ok: false, error: 'Falta o no es correcto: ' + fallos.join(', ') + '.' };

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    let tabla = nacTabla_('NACIONALES');
    let fila = tabla.filas.filter(function (f) { return nacMayus_(f['CODIGO']) === d.codigo; })[0];
    if (fila && p.nuevo) return { ok: false, error: 'El código ' + d.codigo + ' ya existe. Ábrelo en la lista para cambiarlo.' };
    const antes = fila ? nacMayus_(fila['ABIERTO']) : '';
    if (borrador && antes && antes !== 'BORRADOR') {
      return { ok: false, error: d.codigo + ' ya está publicado. Usa «Guardar cambios».' };
    }
    if (!fila) {
      nacAnadir_(tabla, [{ 'CODIGO': d.codigo }]);
      tabla = nacTabla_('NACIONALES');
      fila = tabla.filas.filter(function (f) { return nacMayus_(f['CODIGO']) === d.codigo; })[0];
    }
    const inicio = nacFecha_(d.fechaInicio);
    const resto = {};
    NAC_CAMPOS.forEach(function (c) { resto[c] = d[c]; });
    const estado = borrador ? 'BORRADOR' : (antes === 'NO' ? 'NO' : 'SI');
    nacCambiar_(tabla, fila._fila, {
      'NOMBRE': d.nombre, 'MODALIDAD': d.modalidad, 'TIPO INSCRIPCION': d.tipo,
      'FECHA INICIO': inicio || '', 'FECHA FIN': nacFecha_(d.fechaFin) || '',
      'ESCENARIO': d.escenario, 'CONCENTRACION': d.concentracion,
      'CIERRE FEPYC': nacFecha_(d.cierreFepyc) || '', 'PLAZO CLUBES': nacFecha_(d.plazoClubes, true) || '',
      'PLAZO GASTOS': inicio ? new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() - 1) : '',
      'ABIERTO': estado, 'DATOS': JSON.stringify(resto)
    });
    if (!borrador) {
      tabla.hoja.getRange(fila._fila, tabla.cabeceras.indexOf('ENLACE CLUBES') + 1).setRichTextValue(
          SpreadsheetApp.newRichTextValue().setText('Inscripción ' + d.codigo).setLinkUrl(nacEnlace_(d.codigo)).build());
    }
    if (/^ES\d{22}$/.test(d.cuenta)) PropertiesService.getScriptProperties().setProperty('CUENTA_INGRESO', d.cuenta);
    nacGuardarSubvencionados_(d.codigo, d.haySubvencion === 'NO' ? [] : d.subvencionados);
    SpreadsheetApp.flush();
    return { ok: true, codigo: d.codigo, estado: estado, enlace: borrador ? '' : nacEnlace_(d.codigo), campeonatos: nacLista_() };
  } finally {
    lock.releaseLock();
  }
}

/** Sustituye la lista de ese campeonato, conservando las OBSERVACIONES. No toca los demás campeonatos. */
function nacGuardarSubvencionados_(codigo, lista) {
  const tabla = nacTabla_('NAC SUBVENCIONADOS');
  const suyas = tabla.filas.filter(function (f) { return nacMayus_(f['CODIGO']) === codigo; });
  const notas = {};
  suyas.forEach(function (f) { notas[nacMayus_(f['DNI'])] = f['OBSERVACIONES']; });
  nacAnadir_(tabla, lista.map(function (s) {
    return { 'CODIGO': codigo, 'DNI': s.dni, 'NOMBRE COMPLETO': s.nombre, 'MODULO': s.modulo, 'OBSERVACIONES': notas[s.dni] || '' };
  }));
  suyas.map(function (f) { return f._fila; }).sort(function (a, b) { return b - a; })
      .forEach(function (n) { tabla.hoja.deleteRow(n); });
}

/** Abre o cierra la inscripción de un campeonato ya publicado. */
function nacFedAbrir_(p) {
  nacExigirPase_(p);
  const tabla = nacTabla_('NACIONALES');
  const f = tabla.filas.filter(function (x) { return nacMayus_(x['CODIGO']) === nacMayus_(p.codigo); })[0];
  if (!f || nacMayus_(f['ABIERTO']) === 'BORRADOR') return { ok: false, error: 'Ese campeonato no está publicado.' };
  nacCambiar_(tabla, f._fila, { 'ABIERTO': p.abierto ? 'SI' : 'NO' });
  SpreadsheetApp.flush();
  return { ok: true, campeonatos: nacLista_() };
}
