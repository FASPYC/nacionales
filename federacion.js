/* Página de la Federación: preparar un campeonato nacional y crear el enlace para los clubes. */
const SN = [['SI', 'SÍ'], ['NO', 'NO']];
const rio = d => d.medio === 'RIO', mar = d => d.medio === 'MAR';
const sub = d => d.haySubvencion === 'SI', cap = d => d.vaCapitan === 'SI', ropa = d => d.hayRopa === 'SI';
// clave, título, ancho, tipo, opciones: { op, si (cuándo se ve), libre (puede quedar vacío) }
const BLOQUES = [
  ['1. Datos de la convocatoria', 'vienen de la FEPYC, solo revisar', [
    ['nombre', 'Campeonato', 12, 'texto'],
    ['modalidad', 'Modalidad', 4, 'lista', { op: [['SALMONIDOS', 'Salmónidos'], ['MAR COSTA', 'Mar costa'], ['EMBARCACION FONDEADA', 'Embarcación fondeada'], ['CARNIVOROS', 'Carnívoros'], ['CIPRINIDOS', 'Ciprínidos'], ['CORCHEO', 'Corcheo'], ['PESCA DESDE ROCA', 'Pesca desde roca'], ['SPINNING', 'Spinning desde costa']] }],
    ['medio', 'Río o mar', 4, 'lista', { op: [['RIO', 'Río o agua dulce'], ['MAR', 'Mar']] }],
    ['tipo', 'Tipo', 4, 'lista', { op: [['INDIVIDUAL', 'Individual'], ['DUOS', 'Dúos'], ['CLUBES', 'Clubes (por equipos)']] }],
    ['fechaInicio', 'Primer día', 4, 'fecha'], ['fechaFin', 'Último día', 4, 'fecha'], ['cierreFepyc', 'Cierre FEPYC', 4, 'fecha'],
    ['escenario', 'Escenario', 6, 'texto'], ['concentracion', 'Concentración: lugar, día y hora', 6, 'texto'],
    ['precioA', 'Opción A', 3, 'euros'], ['precioB', 'Opción B', 3, 'euros'], ['precioB2', 'Opción B2, si la hay', 3, 'euros', { libre: 1 }], ['cuotaCapitan', 'Capitán / acompañante', 3, 'euros'],
    ['habIndividual', 'Habitación individual', 4, 'euros'], ['cena', 'Cena de clausura', 4, 'euros'], ['cebo', 'Cebo por deportista', 4, 'euros', { si: mar }]]],
  ['2. Código y plazos', '', [
    ['codigo', 'Código, el mismo del ingreso', 4, 'texto'], ['plazoClubes', 'Límite clubes: inscripción y pago', 4, 'fecha'],
    ['plazoGastos', 'Límite para presentar gastos', 4, 'fijo']]],
  ['3. Subvención de deportistas', 'si no hubo Campeonato de Asturias de esta especialidad, pon NO', [
    ['haySubvencion', '¿Hay subvención?', 3, 'lista', { op: SN }], ['porcentaje', 'Porcentaje del módulo', 3, 'numero', { si: sub }],
    ['vehiculos', 'Vehículos', 3, 'numero', { si: sub }], ['transporte', 'Viajan en', 3, 'lista', { op: [['COCHE', 'Coche'], ['AVION', 'Avión'], ['BARCO', 'Barco']], si: sub }],
    ['reparto', 'Reparto del viaje', 6, 'lista', { op: [['CONDUCTORES', 'Entre los conductores'], ['TODOS', 'Entre todos los subvencionados']], si: sub }],
    ['ayudaRio', 'Ayuda escenario río, cada uno', 6, 'euros', { si: d => sub(d) && rio(d) }]]],
  ['4. Capitán', '', [
    ['vaCapitan', '¿Va capitán?', 3, 'lista', { op: SN }], ['capitanCuota', 'Cuota subvencionada', 3, 'lista', { op: SN, si: cap }],
    ['capitanVehiculo', 'Vehículo subvencionado', 3, 'lista', { op: SN, si: cap }], ['capitanHotel', 'Hotel subvencionado', 3, 'lista', { op: SN, si: cap }]]],
  ['5. Equipo, acompañantes y reservas', '', [
    ['porEquipo', 'Deportistas por equipo', 3, 'numero', { si: d => d.tipo === 'CLUBES' }],
    ['acompanantes', '¿Acompañantes?', 3, 'lista', { op: SN }], ['cenaSuelta', '¿Cena de clausura suelta?', 3, 'lista', { op: SN }],
    ['reservas', '¿Reservas?', 3, 'lista', { op: SN }], ['numReservas', 'Cuántas reservas como máximo', 3, 'numero', { si: d => d.reservas === 'SI' }]]],
  ['6. Ropa', '', [
    ['hayRopa', '¿Hay uniformidad?', 3, 'lista', { op: SN }], ['uniformidad', 'Cuál', 3, 'texto', { si: ropa }], ['precioRopa', 'Precio', 2, 'euros', { si: ropa }],
    ['ropaObligatoria', '¿Obligatoria?', 2, 'lista', { op: SN, si: ropa }], ['ropaCapitan', '¿También capitán?', 2, 'lista', { op: SN, si: ropa }]]],
  ['7. Pagos y documentos', '', [
    ['cuenta', 'Cuenta de ingreso (IBAN)', 7, 'texto'], ['licenciaConcreta', 'Licencia de pesca concreta', 5, 'texto', { libre: 1, ph: 'No se exige' }],
    ['conceptoModulo', 'Concepto del módulo', 6, 'fijo'], ['conceptoRopa', 'Concepto de la ropa', 6, 'fijo', { si: ropa }]]]
];
const CAMPOS = BLOQUES.flatMap(b => b[2]).map(([k, t, w, tipo, o]) => Object.assign({ k, t, w, tipo }, o));
// Se rellenan solos según río o mar; se pueden cambiar
const PROPUESTA = { RIO: { reparto: 'TODOS', ayudaRio: '50' }, MAR: { reparto: 'CONDUCTORES' } };
const DE_ENTRADA = { porcentaje: '100', vehiculos: '2', transporte: 'COCHE' };

let pase = '', habituales = {}, d = {}, puestos = new Set(), nuevo = true, publicado = false, cambios = false, plazoAMano = false, aviso = '';
let convocatoria = leerEnlace();

/** Los datos de la convocatoria pueden venir en el propio enlace del aviso (#d=…). No llegan a GitHub. */
function leerEnlace() {
  const m = /[#&]d=([\w\-]+)/.exec(location.hash);
  if (!m) return null;
  try {
    const bytes = Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) { return null; }
}
function ver(id) { ['pEntrada', 'pLista', 'pFicha'].forEach(x => $(x).classList.toggle('oculto', x !== id)); scrollTo(0, 0); }

/* ---------- Entrada y lista ---------- */
$('fEntrada').onsubmit = ev => {
  ev.preventDefault();
  ocupado($('bEntrar'), 'Entrando…', async () => {
    const r = await pedir('fedEntrar', { clave: $('clave').value.trim() });
    $('mEntrada').textContent = r.ok ? '' : r.error;
    if (!r.ok) return;
    pase = r.pase; try { sessionStorage.setItem('pase', pase); } catch (e) { /* sin memoria: se vuelve a pedir la clave */ }
    habituales = r.habituales; $('clave').value = '';
    if (!$('pFicha').dataset.enCurso) { pintarLista(r.campeonatos); if (convocatoria) abrirNuevo(); else ver('pLista'); }
    else ver('pFicha');           // la sesión había caducado: se sigue donde estaba
    afiliacion('');
  });
};
function pintarLista(l) {
  $('lista').innerHTML = l.length ? l.map(c => {
    const fuera = c.estado === 'SI' && c.plazo && c.plazo < hoyIso();
    const s = c.estado === 'BORRADOR' ? '<span class="w">Borrador</span>' : c.estado === 'SI' && !fuera ? '<span class="ok">Abierto</span>' : `<span class="no">${fuera ? 'Plazo cerrado' : 'Cerrado'}</span>`;
    const b = c.estado === 'BORRADOR' ? '' : `<button class="o u" data-abrir="${c.estado === 'SI' ? 0 : 1}" data-c="${esc(c.codigo)}">${c.estado === 'SI' ? 'Cerrar' : 'Abrir'}</button>`;
    return `<tr><td><b>${esc(c.codigo)}</b><td>${esc(c.nombre)}<td>${corta(c.inicio)}<td>${corta(c.plazo)}<td class="n">${c.inscritos}<td>${s}<td><span class="bt"><button class="u" data-ver="${esc(c.codigo)}">Ver y cambiar</button>${b}${c.estado === 'BORRADOR' ? '' : `<a class="enlace" href="liquidacion.html?cto=${encodeURIComponent(c.codigo)}">Liquidación</a>`}</span></tr>`;
  }).join('') : '<tr><td colspan="7">Todavía no hay ninguno preparado.</tr>';
}
$('lista').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.ver) return ocupado(b, 'Abriendo…', async () => {
    const r = await pedir('fedLeer', { pase, codigo: b.dataset.ver });
    if (!r.ok) return fallo(r, 'mLista');
    d = r.datos; nuevo = false; publicado = d.estado !== 'BORRADOR'; puestos = new Set(); plazoAMano = !!d.plazoClubes;
    pintarFicha(); if (publicado) mostrarEnlace(r.enlace, 'Enlace para los clubes'); ver('pFicha');
  });
  ocupado(b, '…', async () => {
    const r = await pedir('fedAbrir', { pase, codigo: b.dataset.c, abierto: b.dataset.abrir === '1' });
    if (r.ok) { $('mLista').textContent = ''; pintarLista(r.campeonatos); } else fallo(r, 'mLista');
  });
};
function fallo(r, donde) {
  if (/sesión ha caducado/.test(r.error)) { $('mEntrada').textContent = r.error + ' No se pierde lo que has escrito.'; ver('pEntrada'); }
  else $(donde).textContent = r.error;
}
$('bNuevo').onclick = () => abrirNuevo();
function abrirNuevo() {
  d = Object.assign({ subvencionados: [] }, DE_ENTRADA, habituales, convocatoria || {});
  if (!Array.isArray(d.subvencionados)) d.subvencionados = [];
  puestos = new Set(Object.keys(d).filter(k => d[k] !== '' && k !== 'subvencionados'));
  convocatoria = null; nuevo = true; publicado = false; plazoAMano = !!d.plazoClubes;
  if (d.medio) proponer(); proponerPlazo();
  pintarFicha(); ver('pFicha');
}

/* ---------- Cuota de afiliación de los clubes ---------- */
{ const h = new Date(), y = h.getFullYear(), p = Math.max(2027, h.getMonth() >= 10 ? y + 1 : y);      // en noviembre y diciembre, la del año siguiente
  $('afiAnio').innerHTML = [p - 1, p, p + 1].filter(x => x >= 2027).map(x => `<option${x === p ? ' selected' : ''}>${x}</option>`).join(''); }
async function afiliacion(hacer, datos) {
  const anio = $('afiAnio').value, r = await pedir('fedAfiliacion', Object.assign({ pase, anio, hacer }, datos));
  if (anio !== $('afiAnio').value) return;
  $('mCuota').className = 'm'; if (!r.ok) return fallo(r, 'mCuota');
  $('mCuota').textContent = hacer === 'CUOTA' ? 'Cuota de ' + anio + ' guardada: ' + euros(r.importe) : ''; if (hacer === 'CUOTA') $('mCuota').className = 'ok';
  $('afiImporte').value = String(r.importe.toFixed(2)).replace('.', ',');
  const S = { PAGADA: '<span class="ok">✓ Pagada</span>', PENDIENTE: '<span class="w">Pide que lo revises</span>', DENEGADA: '<span class="no">Rechazada</span>', FALTA: '<span class="no">Falta</span>' };
  $('afiLista').innerHTML = r.clubes.map(c => `<tr><td>${esc(c.nombre)}<td>${S[c.estado] || S.FALTA}<td class="n">${c.importe ? euros(c.importe) : '–'}<td>${esc(c.fecha || (c.estado === 'PAGADA' ? 'La dio por buena la Federación' : '–'))}<td><span class="bt">${c.url ? `<a class="enlace" href="${esc(c.url)}" target="_blank" rel="noopener">Ver</a>` : ''}${c.estado === 'PAGADA' ? '' : `<button class="o u" data-afi="PAGADA" data-c="${esc(c.codigo)}" data-n="${esc(c.nombre)}">Dar por pagada</button>`}${c.estado === 'PENDIENTE' ? `<button class="o u" data-afi="DENEGADA" data-c="${esc(c.codigo)}" data-n="${esc(c.nombre)}">Rechazar</button>` : ''}</span></tr>`).join('');
}
$('afiAnio').onchange = () => afiliacion('');
$('fCuota').onsubmit = ev => { ev.preventDefault(); ocupado($('bCuota'), 'Guardando…', () => afiliacion('CUOTA', { importe: $('afiImporte').value })); };
$('afiLista').onclick = ev => {
  const b = ev.target.closest('[data-afi]'); if (!b) return;
  if (!confirm(b.dataset.afi === 'PAGADA' ? `¿Dar por pagada la cuota de ${b.dataset.n}?` : `¿Rechazar el justificante de ${b.dataset.n}?`)) return;
  ocupado(b, 'Guardando…', () => afiliacion(b.dataset.afi, { club: b.dataset.c }));
};

/* ---------- Ficha ---------- */
function proponer() {
  Object.entries(PROPUESTA[d.medio] || {}).forEach(([k, v]) => { if (!d[k] || puestos.has(k)) { d[k] = v; puestos.add(k); } });
}
/** 15 días antes del cierre de la FEPYC. Si a los clubes les queda menos de una semana, no se propone. */
function proponerPlazo() {
  aviso = '';
  if (plazoAMano || !aDia(d.cierreFepyc)) return;
  const p = sumarDias(d.cierreFepyc, -15);
  if (p < sumarDias(hoyIso(), 7)) { d.plazoClubes = ''; aviso = 'La convocatoria va justa: 15 días antes sería el ' + corta(p) + '. Pon tú la fecha.'; }
  else { d.plazoClubes = p; puestos.add('plazoClubes'); }
}
function ponerCodigo() {
  let c = String(d.codigo || '').toUpperCase().replace(/\s/g, '');
  const ini = aDia(d.fechaInicio);
  if (c && !/\d{2}$/.test(c) && ini) c += String(ini.getFullYear()).slice(-2);   // NSM → NSM27
  d.codigo = c;
}
const letras = () => String(d.codigo || '').replace(/\d{2}$/, '');
function fijos() {
  d.plazoGastos = d.fechaInicio ? 'Antes del ' + corta(d.fechaInicio) : '';
  d.conceptoModulo = letras() ? letras() + ' «nombre del club»' : '';
  d.conceptoRopa = 'UNI «nombre del club»';
}
const visible = c => !c.si || c.si(d);
const vacio = c => String(d[c.k] ?? '').trim() === '';

function pintarFicha() {
  fijos(); cambios = false; $('pFicha').dataset.enCurso = '1';
  $('hecho').classList.add('oculto'); $('mFicha').textContent = '';
  $('bloques').innerHTML = BLOQUES.map(([t, nota, campos], i) => `<div class="s${i ? '' : ' uno'}"><h3>${t}${nota ? `<i>${nota}</i>` : ''}</h3><div class="g">${campos.map(([k]) => casilla(CAMPOS.find(c => c.k === k))).join('')}</div>${i === 2 ? '<div id="subv"></div>' : ''}</div>`).join('');
  CAMPOS.forEach(c => {
    const e = $('c_' + c.k); if (c.tipo === 'fijo') return;
    e.addEventListener(c.tipo === 'lista' || c.tipo === 'fecha' ? 'change' : 'input', () => escribir(c, e));
    if (c.k === 'codigo') e.addEventListener('blur', () => { ponerCodigo(); refrescar(); });
  });
  $('c_codigo').readOnly = !nuevo;      // el código no se cambia una vez guardado
  pintarSubvencionados(); refrescar();
}
function casilla(c) {
  const id = 'c_' + c.k, corto = c.w <= 4 && c.tipo !== 'texto' ? ' corto' : '';
  let e;
  if (c.tipo === 'lista') e = `<select id="${id}"><option value="">— Elige —</option>${c.op.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>`;
  else e = `<input id="${id}" ${c.tipo === 'fecha' ? 'type="date"' : c.tipo === 'euros' || c.tipo === 'numero' ? 'inputmode="decimal"' : ''} ${c.tipo === 'fijo' ? 'readonly tabindex="-1"' : ''} placeholder="${esc(c.ph || (c.tipo === 'euros' ? '€' : ''))}" autocomplete="off" maxlength="300">`;
  return `<div class="f${corto}${c.tipo === 'fijo' ? ' fijo' : ''}" id="f_${c.k}" style="grid-column:span ${c.w}"><label for="${id}">${c.t}${c.tipo === 'euros' ? ' (€)' : ''}</label>${e}<div class="m" id="m_${c.k}"></div></div>`;
}
function escribir(c, e) {
  let v = e.value;
  if (c.tipo === 'euros' || c.tipo === 'numero') v = v.replace(/[€\s]/g, '').replace(',', '.');
  d[c.k] = v; puestos.delete(c.k); cambios = true;
  if (c.k === 'medio') proponer();
  if (c.k === 'plazoClubes') { plazoAMano = !!v; aviso = ''; }
  if (c.k === 'cierreFepyc') proponerPlazo();
  if (c.k === 'fechaInicio' && !d.fechaFin) d.fechaFin = v;
  if (c.k === 'fechaInicio' && d.codigo && nuevo) { d.codigo = letras(); ponerCodigo(); }
  refrescar(c.k);
}
/** Qué falla en una casilla, o '' si está bien. */
function problema(c) {
  if (c.tipo === 'fijo' || !visible(c)) return '';
  const v = String(d[c.k] ?? '').trim();
  if (!v) return c.libre ? '' : 'falta';
  if (c.tipo === 'euros' && !(Number(v) >= 0)) return 'Pon solo el importe';
  if (c.tipo === 'numero' && !(/^\d+$/.test(v) && Number(v) >= 1)) return 'Pon un número';
  if (c.k === 'porcentaje' && Number(v) > 100) return 'Máximo 100';
  if (c.k === 'codigo') {
    if (!/^[A-Z][A-Z0-9\-]{1,14}\d{2}$/.test(v)) return 'Letras y año, por ejemplo NSM27';
    if (aDia(d.fechaInicio) && v.slice(-2) !== d.fechaInicio.slice(2, 4)) return 'No acaba en el año del campeonato';
  }
  if (c.k === 'fechaFin' && d.fechaInicio && v < d.fechaInicio) return 'Es anterior al primer día';
  if (c.k === 'cierreFepyc' && d.fechaInicio && v >= d.fechaInicio) return 'Es posterior al campeonato';
  if (c.k === 'plazoClubes' && d.cierreFepyc && v > d.cierreFepyc) return 'Es posterior al cierre de la FEPYC';
  if (c.k === 'cuenta' && !ibanBueno(v)) return 'El IBAN no es correcto';
  return '';
}
function ibanBueno(v) {
  const s = v.toUpperCase().replace(/\s/g, '');
  if (!/^ES\d{22}$/.test(s)) return false;
  let r = 0; for (const x of (s.slice(4) + '1428' + s.slice(2, 4))) r = (r * 10 + +x) % 97;
  return r === 1;
}
function refrescar(escribiendo) {
  fijos();
  let faltan = 0, mal = 0;
  CAMPOS.forEach(c => {
    const e = $('c_' + c.k), caja = $('f_' + c.k), p = problema(c);
    caja.classList.toggle('oculto', !visible(c));
    if (c.k !== escribiendo || c.tipo === 'lista') e.value = c.tipo === 'euros' ? String(d[c.k] ?? '').replace('.', ',') : d[c.k] ?? '';
    caja.classList.toggle('r', !!p); caja.classList.toggle('a', !p && puestos.has(c.k));
    $('m_' + c.k).textContent = c.k === 'plazoClubes' && aviso ? aviso : p === 'falta' ? '' : p;
    if (p === 'falta') faltan++; else if (p) mal++;
  });
  $('subv').classList.toggle('oculto', !sub(d));
  const s = sub(d) ? problemaSub() : '';
  const partes = [];
  if (faltan) partes.push(faltan === 1 ? 'Falta 1 dato' : 'Faltan ' + faltan + ' datos');
  if (mal) partes.push(mal === 1 ? '1 dato no es correcto' : mal + ' datos no son correctos');
  if (s) partes.push(s);
  $('faltan').textContent = partes.join(' · ') || 'Todo completo';
  $('faltan').className = partes.length ? 'no' : 'ok';
  $('bCrear').textContent = publicado ? 'Guardar cambios' : 'Crear enlace de inscripción ' + (d.codigo || '');
  $('bCrear').disabled = partes.length > 0;
  $('bBorrador').classList.toggle('oculto', publicado);
  $('etiqueta').textContent = d.codigo || 'NUEVO';
  document.title = (d.codigo ? d.codigo + ' · ' : '') + 'Campeonato nacional · FASPYC';
}

/* ---------- Lista de subvencionados ---------- */
function problemaSub() {
  const l = d.subvencionados;
  if (!l.length) return 'Falta la lista de subvencionados';
  if (l.some(s => !s.dni || !s.nombre || !s.modulo || s.error)) return 'Revisa la lista de subvencionados';
  return new Set(l.map(s => s.dni)).size !== l.length ? 'Hay un DNI repetido en los subvencionados' : '';
}
function pintarSubvencionados() {
  $('subv').innerHTML = `<div class="tabla" style="margin-top:10px"><table><thead><tr><th style="width:34px">Nº<th style="width:150px">DNI<th>Nombre y apellidos<th style="width:130px">Módulo que se cubre<th class="no-papel" style="width:80px"></tr></thead><tbody>${d.subvencionados.map((s, i) => `<tr data-i="${i}"><td>${i + 1}<td class="${s.dni && !s.error ? '' : 'r'}"><input data-k="dni" value="${esc(s.dni)}" aria-label="DNI" autocomplete="off">${s.error ? `<div class="m">${esc(s.error)}</div>` : ''}<td class="${s.nombre ? '' : 'r'}"><input data-k="nombre" value="${esc(s.nombre)}" aria-label="Nombre y apellidos" autocomplete="off"><td class="${s.modulo ? '' : 'r'}"><select data-k="modulo" aria-label="Módulo"><option value="">— Elige —</option>${['A', 'B', 'B2'].map(m => `<option${m === s.modulo ? ' selected' : ''}>${m}</option>`).join('')}</select><td class="no-papel"><button type="button" class="o u" data-quitar="${i}">Quitar</button></tr>`).join('')}</tbody></table></div><div class="no-papel" style="margin-top:8px"><button type="button" class="o u" id="bMas">+ Subvencionado</button></div>`;
  $('bMas').onclick = () => { d.subvencionados.push({ dni: '', nombre: '', modulo: (d.subvencionados.at(-1) || {}).modulo || '' }); cambios = true; pintarSubvencionados(); refrescar(); $('subv').querySelector('tbody tr:last-child input').focus(); };
}
$('bloques').addEventListener('click', ev => {
  const q = ev.target.closest('[data-quitar]'); if (!q) return;
  d.subvencionados.splice(+q.dataset.quitar, 1); cambios = true; pintarSubvencionados(); refrescar();
});
$('bloques').addEventListener('input', ev => {
  const k = ev.target.dataset.k; if (!k) return;
  const s = d.subvencionados[+ev.target.closest('tr').dataset.i];
  s[k] = k === 'modulo' ? ev.target.value : ev.target.value.toUpperCase(); cambios = true;
  if (k === 'dni') s.error = '';
  ev.target.closest('td').classList.toggle('r', !s[k]); refrescar();
});
$('bloques').addEventListener('change', async ev => {      // al escribir el DNI sale el nombre
  if (ev.target.dataset.k !== 'dni') return;
  const s = d.subvencionados[+ev.target.closest('tr').dataset.i]; if (!s.dni) return;
  const pedido = s.dni, r = await pedir('fedDni', { pase, dni: pedido });
  if (s.dni !== pedido) return;
  if (r.ok) { s.dni = r.dni; s.error = ''; if (r.nombre) s.nombre = r.nombre; } else s.error = r.error;
  if (d.subvencionados.includes(s)) { pintarSubvencionados(); refrescar(); }
});

/* ---------- Guardar ---------- */
function guardar(modo, boton, texto) {
  ponerCodigo(); refrescar();
  if (modo === 'BORRADOR' && !d.codigo) { $('mFicha').textContent = 'Para guardar el borrador pon antes el código.'; $('c_codigo').focus(); return; }
  const datos = { subvencionados: sub(d) || modo === 'BORRADOR' ? d.subvencionados.map(({ dni, nombre, modulo }) => ({ dni, nombre, modulo })) : [] };
  CAMPOS.forEach(c => { if (c.tipo !== 'fijo') datos[c.k] = visible(c) ? d[c.k] ?? '' : ''; });
  $('mFicha').textContent = '';
  ocupado(boton, texto, async () => {
    const r = await pedir('fedGuardar', { pase, modo, nuevo, datos });
    if (!r.ok) return fallo(r, 'mFicha');
    const antes = publicado;
    ['cuenta', 'uniformidad', 'precioRopa'].forEach(k => { if (datos[k]) habituales[k] = datos[k]; });
    nuevo = false; cambios = false; publicado = r.estado !== 'BORRADOR'; $('c_codigo').readOnly = true; pintarLista(r.campeonatos);
    if (publicado) mostrarEnlace(r.enlace, antes ? 'Cambios guardados' : 'Campeonato ' + r.codigo + ' creado'); else { $('hecho').innerHTML = '<div class="caja">Borrador guardado en FASPYC MAESTRA.</div>'; $('hecho').classList.remove('oculto'); }
    scrollTo(0, 0);
  }).then(() => refrescar());
}
function mostrarEnlace(url, titulo) {
  $('hecho').innerHTML = `<div class="caja"><b>${esc(titulo)}</b><div class="t" style="margin-top:6px"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a><button type="button" class="u" id="bCopiar">Copiar enlace</button></div></div>`;
  $('hecho').classList.remove('oculto');
  $('bCopiar').onclick = async () => { try { await navigator.clipboard.writeText(url); $('bCopiar').textContent = 'Copiado'; } catch (e) { $('bCopiar').textContent = 'Cópialo a mano'; } };
}
$('bCrear').onclick = () => guardar('CREAR', $('bCrear'), 'Guardando…');
$('bBorrador').onclick = () => guardar('BORRADOR', $('bBorrador'), 'Guardando…');
$('bPdf').onclick = () => print();
$('bVolver').onclick = () => { if (cambios && !confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return; cambios = false; delete $('pFicha').dataset.enCurso; $('etiqueta').textContent = 'FASPYC'; ver('pLista'); };
addEventListener('beforeunload', ev => { if (cambios) ev.preventDefault(); });
