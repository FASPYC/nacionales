/* Formulario de inscripción de los clubes en un campeonato nacional. */
const TIPOS = { DEPORTISTA: 'Deportista', RESERVA: 'Reserva', CAPITAN: 'Capitán', ACOMPANANTE: 'Acompañante', CENA: 'Solo cena de clausura' };
const DATOS = [['dni', 'DNI', 2], ['nombre', 'Nombre', 3], ['apellidos', 'Apellidos', 4], ['nacimiento', 'Fecha nacimiento', 3], ['licFederativa', 'Lic. federativa', 2],
  ['licPesca', 'Lic. administrativa', 3], ['telefono', 'Teléfono', 3], ['email', 'Email', 4], ['direccion', 'Dirección', 5], ['localidad', 'Localidad', 3], ['municipio', 'Municipio', 4],
  ['provincia', 'Provincia', 4], ['cp', 'Código postal', 3]];
const COMPLETA = DATOS.map(x => x[0]);
const PIDE = { DEPORTISTA: COMPLETA, RESERVA: COMPLETA, CAPITAN: ['dni', 'nombre', 'apellidos', 'nacimiento', 'licFederativa', 'telefono', 'email'], ACOMPANANTE: ['nombre', 'apellidos', 'telefono'], CENA: ['nombre', 'apellidos'] };
const FALTA = { opcion: 'la opción', individual: 'la habitación', comparte: 'con quién comparte', ropa: 'la uniformidad', talla: 'la talla', nacimiento: 'la fecha de nacimiento' };
const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];

const cto = (new URLSearchParams(location.search).get('cto') || '').trim().toUpperCase();
let c = null, yo = {}, personas = [], ficha = null, indice = -1, pagado = { modulo: 0, ropa: 0 }, cubierto = false, just = {}, archivos = {}, cambios = false, estado = '';
const sesion = () => ({ cto, club: yo.codigo, clave: yo.clave });
const n2 = x => Math.round((Number(x) || 0) * 100) / 100;
const digitos = s => String(s || '').replace(/\D/g, '').replace(/^0+/, '');
function ver(id) { ['cargando', 'pEntrada', 'pForm', 'pEnviada'].forEach(x => $(x).classList.toggle('oculto', x !== id)); $('pAfi').classList.add('oculto'); scrollTo(0, 0); }

/* ---------- Entrada ---------- */
(async () => {
  if (!cto) { $('cargando').textContent = 'Abre el enlace que te ha enviado la Federación para el campeonato.'; return; }
  const r = await pedir('clubInicio', { cto });
  if (!r.ok) { $('cargando').textContent = r.error; return; }
  cabecera(r.campeonato);
  $('club').innerHTML = '<option value="">— Elige tu club —</option>' + r.clubes.map(x => `<option value="${esc(x.codigo)}">${esc(x.nombre)}</option>`).join('');
  ver('pEntrada');
})();
function cabecera(k) {
  document.title = k.codigo + ' · Inscripción · FASPYC';
  $('titulo').textContent = 'Inscripción · ' + k.nombre;
  $('subtitulo').textContent = `${k.escenario} · del ${larga(k.fechaInicio)} al ${larga(k.fechaFin)} · Código ${k.codigo}`;
  $('plazo').textContent = k.cerrado ? 'PLAZO CERRADO' : 'PLAZO DE INSCRIPCIÓN Y PAGO: HASTA EL ' + larga(k.plazoClubes).toUpperCase();
  $('plazo').classList.remove('oculto');
}
$('fEntrada').onsubmit = ev => {
  ev.preventDefault();
  ocupado($('bEntrar'), 'Entrando…', async () => {
    const clave = $('clave').value.trim(), r = await pedir('clubEntrar', { cto, club: $('club').value, clave });
    $('mEntrada').textContent = r.ok ? '' : r.error;
    if (!r.ok) return;
    if (r.estado === 'AFILIACION') { yo = Object.assign(r.club, { clave }); afi = r.afiliacion; return pintarAfi(); }
    c = r.campeonato; yo = Object.assign(r.club, { clave }); personas = r.personas; pagado = r.pagado; cubierto = r.capitanCubierto; just = r.justificantes || {}; estado = r.estado;
    if (estado === 'ENVIADA') return enviada('Inscripción enviada', r.envio);
    $('nombreClub').textContent = yo.nombre; $('responsable').value = yo.responsable || ''; $('tel').value = yo.telefono || '';
    $('avisoClub').textContent = estado === 'PERMISO' ? 'La Federación te ha dado permiso para modificar tu inscripción. Al enviarla sustituirá a la anterior.' : r.borrador ? 'Hemos recuperado lo que habías guardado.' : '';
    $('mas').innerHTML = permitidos().map(t => `<button class="o" data-tipo="${t}">+ ${TIPOS[t]}</button>`).join('');
    ver('pForm'); pintar(); if (!personas.length) abrir('DEPORTISTA');
  });
};
/* ---------- Cuota de afiliación: solo en la primera inscripción del año ---------- */
let afi = null, afiDoc = {};
function pintarAfi() {
  $('pAfi').classList.toggle('oculto', !afi); if (!afi) return;
  const a = afiDoc, espera = afi.pendiente;
  const s = afi.ok ? '<span class="ok">✓ Comprobado</span>' : a.leyendo ? '<span class="w">Comprobando…</span>' : espera ? '<span class="w">Lo está revisando la Federación. Vuelve a entrar cuando te avise</span>'
    : a.error ? `<span class="no">✗ ${esc(a.error)}</span>` : `<span class="no">${afi.denegada ? 'La Federación no ha aceptado el justificante. Adjunta otro' : 'Falta el justificante'}</span>`;
  const b = afi.ok ? `<span class="ok">Vale todo ${afi.anio}</span>` : espera || a.leyendo ? '' : `<label class="u subir">Adjuntar PDF o foto<input type="file" id="fAfi" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"></label>${a.revision ? '<button class="o u" id="bAfiRev" style="margin-top:5px;width:100%">Que lo revise la Federación</button>' : ''}`;
  $('pAfi').innerHTML = `<div class="s"><h3>Cuota de afiliación a la Federación <i>solo se pide una vez al año</i></h3><div class="tabla"><table><tr><th style="width:130px">Cuota<th class="n" style="width:90px">Importe<th>Concepto del ingreso<th>Situación<th style="width:170px"></tr>
    <tr><td><b>Afiliación ${afi.anio}</b><td class="n"><b>${euros(afi.importe).replace(' ', '&nbsp;')}</b><td>${esc(afi.concepto)}<td>${s}<td>${b}</tr></table></div>${afi.cuenta ? `<div style="margin-top:9px"><b>Cuenta de ingreso:</b> ${esc(String(afi.cuenta).replace(/(.{4})/g, '$1 ').trim())}</div>` : ''}</div>
    <div class="s"><div class="t"><h3 style="margin:0">Formulario de inscripción <span class="${afi.ok ? 'ok' : 'no'}" style="font-size:12px;margin-left:8px">${afi.ok ? 'ABIERTO' : 'CERRADO hasta que la cuota esté comprobada'}</span></h3>${afi.ok ? '<button id="bAfiEntrar">Entrar en el formulario</button>' : ''}</div></div>`;
  if ($('fAfi')) $('fAfi').onchange = ev => { if (ev.target.files[0]) adjuntarAfi(ev.target.files[0]); };
  if ($('bAfiRev')) $('bAfiRev').onclick = () => ocupado($('bAfiRev'), 'Enviando…', () => enviarAfi(true));
  if ($('bAfiEntrar')) $('bAfiEntrar').onclick = () => { afi = null; afiDoc = {}; pintarAfi(); $('fEntrada').requestSubmit(); };
}
async function adjuntarAfi(f) {
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) { afiDoc = { error: 'Solo PDF, JPG o PNG' }; return pintarAfi(); }
  if (f.size > 10 * 1024 * 1024 && f.type === 'application/pdf') { afiDoc = { error: 'Pesa más de 10 MB' }; return pintarAfi(); }
  const a = afiDoc = { leyendo: true }; pintarAfi();
  try { a.archivo = await leerArchivo(f); } catch (e) { if (a === afiDoc) { afiDoc = { error: 'No se puede abrir el archivo' }; pintarAfi(); } return; }
  if (a === afiDoc) await enviarAfi(false);
}
async function enviarAfi(revision) {
  const a = afiDoc, r = await pedir('clubAfiliacion', Object.assign(sesion(), { archivo: a.archivo, revision }));
  if (a !== afiDoc) return;
  a.leyendo = false; a.error = r.ok ? '' : r.error; a.revision = !!r.revision || (revision && !r.pendiente);
  if (r.ok) afi.ok = true; else if (r.pendiente) afi.pendiente = true;
  pintarAfi();
}
['club', 'clave'].forEach(x => $(x).addEventListener('input', () => { if (afi) { afi = null; afiDoc = {}; pintarAfi(); } }));
function permitidos() {
  const t = ['DEPORTISTA'];
  if (c.reservas === 'SI') t.push('RESERVA');
  if (c.vaCapitan === 'SI' || c.tipo === 'CLUBES') t.push('CAPITAN');
  if (c.acompanantes === 'SI') t.push('ACOMPANANTE');
  if (c.cenaSuelta === 'SI') t.push('CENA');
  return t;
}

/* ---------- Reglas ---------- */
const conRopa = t => c.hayRopa === 'SI' && (t === 'DEPORTISTA' || t === 'RESERVA' || (t === 'CAPITAN' && c.ropaCapitan === 'SI'));
const duerme = p => p.tipo === 'DEPORTISTA' ? p.opcion === 'A' : p.tipo !== 'CENA';
const precio = o => Number({ A: c.precioA, B: c.precioB, B2: c.precioB2 }[o]) || 0;
const pideLic = p => PIDE[p.tipo].includes('licFederativa'), pideComp = p => !!c.compromisoUrl && (p.tipo === 'DEPORTISTA' || p.tipo === 'RESERVA');
function dniBueno(t) {
  const s = String(t || '').toUpperCase().replace(/[\s.\-]/g, ''), m = /^([XYZ]?)(\d{1,8})([A-Z]?)$/.exec(s);
  if (!m || (m[1] && m[2].length !== 7)) return '';
  const n = m[1] ? m[2] : m[2].padStart(8, '0'), l = 'TRWAGMYFPDXBNJZSQVHLCKE'[Number({ '': '', X: '0', Y: '1', Z: '2' }[m[1]] + n) % 23];
  return m[3] && m[3] !== l ? '' : m[1] + n + l;
}
function dia(s) { const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || ''); if (!m) return null; const f = aDia(`${m[3]}-${m[2]}-${m[1]}`); return f && f.getDate() === +m[1] ? f : null; }
function edad(f, r) { const e = r.getFullYear() - f.getFullYear(); return r.getMonth() < f.getMonth() || (r.getMonth() === f.getMonth() && r.getDate() < f.getDate()) ? e - 1 : e; }
/** { campo: 'falta' o el motivo } */
function problemas(p) {
  const m = {}, v = k => String(p[k] ?? '').trim();
  PIDE[p.tipo].forEach(k => { if (!v(k)) m[k] = 'falta'; });
  if (v('dni') && !dniBueno(v('dni'))) m.dni = 'No es correcto';
  if (p.errorDni) m.dni = p.errorDni;
  if (v('dni') && personas.some((q, i) => i !== indice && q !== p && q.dni === p.dni)) m.dni = 'Ya está inscrito';
  if (v('nacimiento') && PIDE[p.tipo].includes('nacimiento')) { const f = dia(v('nacimiento')); if (!f || f > new Date()) m.nacimiento = 'dd/mm/aaaa'; else if (edad(f, aDia(c.fechaInicio)) < 18) m.nacimiento = 'Menor de edad: consulta con la Federación'; }
  if (v('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) m.email = 'No es correcto';
  if (v('telefono') && !/^\+?[\d\s]{9,15}$/.test(v('telefono'))) m.telefono = 'No es correcto';
  if (v('cp') && PIDE[p.tipo].includes('cp') && !/^\d{5}$/.test(v('cp'))) m.cp = '5 cifras';
  if (p.tipo === 'DEPORTISTA' && !p.opcion) m.opcion = 'falta';
  if (duerme(p)) { if (!p.individual) m.individual = 'falta'; else if (p.individual === 'NO' && !v('comparte')) m.comparte = 'falta'; }
  if (conRopa(p.tipo)) { if (!p.ropa) m.ropa = 'falta'; else if (p.ropa !== 'NO' && !p.talla) m.talla = 'falta'; }
  if (pideLic(p) && !p.licOk) m.LICENCIA = 'falta';
  if (pideComp(p) && !p.compOk) m.COMPROMISO = 'falta';
  return m;
}
/** Mismo cálculo que hace el receptor, que es el que vale. */
function importes() {
  let modulo = 0, ropa = 0, hab = 0, sub = 0, cebo = 0, prendas = 0, libre = cubierto; const partes = {};
  personas.forEach(p => {
    let m = 0, k = '';
    if (p.tipo === 'DEPORTISTA') {
      m = precio(p.opcion); k = 'Opción ' + p.opcion;
      if (p.subvencion) { const x = Math.min(m, precio(p.subvencion) * (Number(c.porcentaje) || 0) / 100); sub += x; m -= x; }
      else if (c.medio === 'MAR') { cebo += Number(c.cebo) || 0; m += Number(c.cebo) || 0; }
      partes[k] = partes[k] || [0, precio(p.opcion)];
    } else if (p.tipo === 'CENA') { m = Number(c.cena) || 0; k = 'Cena de clausura'; partes[k] = partes[k] || [0, m]; }
    else { m = Number(c.cuotaCapitan) || 0; k = p.tipo === 'CAPITAN' && libre ? 'Capitán, cuota cubierta' : TIPOS[p.tipo]; if (p.tipo === 'CAPITAN' && libre) { m = 0; libre = false; } partes[k] = partes[k] || [0, m]; }
    partes[k][0]++;
    if (p.individual === 'SI') { hab += Number(c.habIndividual) || 0; m += Number(c.habIndividual) || 0; }
    if (p.ropa === 'COMPRA') { ropa += Number(c.precioRopa) || 0; prendas++; }
    modulo += n2(m);
  });
  return { modulo: n2(modulo), ropa: n2(ropa), hab: n2(hab), sub: n2(sub), cebo: n2(cebo), prendas, partes };
}
const concepto = t => (t === 'ROPA' ? 'UNI' : c.codigo.replace(/\d{2}$/, '')) + ' ' + yo.nombre.toUpperCase();
function pendiente(t) { const i = importes(), k = t.toLowerCase(); return Math.max(0, n2(i[k] - pagado[k])); }

/* ---------- Ficha ---------- */
$('mas').onclick = ev => { const b = ev.target.closest('[data-tipo]'); if (b && dejar()) abrir(b.dataset.tipo); };
const empezada = () => ficha && indice < 0 && DATOS.some(([k]) => ficha[k]);
function dejar() { return !(ficha && ficha.tocada) || confirm('Hay una ficha sin añadir. ¿Dejarla?'); }
function abrir(tipo, i = -1) { indice = i; ficha = i < 0 ? { tipo } : Object.assign({}, personas[i], { tocada: false }); pintarFicha(); $('bFicha').scrollIntoView({ block: 'start' }); }
function lista(k, t, w, op) { return `<div class="f corto" id="q_${k}" style="grid-column:span ${w}"><label for="x_${k}">${t}</label><select id="x_${k}" data-k="${k}"><option value="">— Elige —</option>${op.map(([v, x]) => `<option value="${v}"${ficha[k] === v ? ' selected' : ''}>${x}</option>`).join('')}</select><div class="m"></div></div>`; }
function texto(k, t, w) { return `<div class="f" id="q_${k}" style="grid-column:span ${w}"><label for="x_${k}">${t}</label><input id="x_${k}" data-k="${k}" value="${esc(ficha[k] || '')}" autocomplete="off" maxlength="150" ${k === 'nacimiento' ? 'placeholder="dd/mm/aaaa" inputmode="numeric"' : ''}><div class="m"></div></div>`; }
function pintarFicha() {
  const p = ficha; $('bFicha').classList.toggle('oculto', !p); if (!p) { $('bFicha').innerHTML = ''; return; }
  const op = [['A', 'A · ' + euros(c.precioA)], ['B', 'B · ' + euros(c.precioB)]].concat(c.precioB2 ? [['B2', 'B2 · ' + euros(c.precioB2)]] : []);
  let h = DATOS.filter(([k]) => PIDE[p.tipo].includes(k)).map(([k, t, w]) => texto(k, t, w)).join('') + '<div style="grid-column:1/-1;height:0"></div>';
  if (p.tipo === 'DEPORTISTA') h += lista('opcion', 'Opción', 4, op) + `<div class="f corto fijo" style="grid-column:span 4"><label>Subvención de la Federación</label><input readonly tabindex="-1" value="${p.subvencion ? 'SÍ · módulo ' + esc(p.subvencion) : 'NO'}"></div>`;
  if (duerme(p)) h += lista('individual', '¿Habitación individual?', 4, [['SI', 'SÍ · ' + euros(c.habIndividual)], ['NO', 'NO, compartida']]);
  if (duerme(p) && p.individual === 'NO') h += `<div class="f" id="q_comparte" style="grid-column:span 12"><label for="x_comparte">Con quién comparte habitación</label><input id="x_comparte" data-k="comparte" list="l_comp" value="${esc(p.comparte || '')}" maxlength="150"><datalist id="l_comp"><option>Que la asigne la organización</option>${personas.filter((q, i) => i !== indice).map(q => `<option>${esc(q.nombre + ' ' + q.apellidos)}</option>`).join('')}</datalist><div class="m"></div></div>`;
  if (conRopa(p.tipo)) {
    h += lista('ropa', `¿Tiene la uniformidad (${esc(c.uniformidad)})?`, 6, [['TIENE', 'SÍ, ya la tiene'], ['COMPRA', `NO, se suman ${euros(c.precioRopa)}`]].concat(c.ropaObligatoria === 'SI' ? [] : [['NO', 'NO, y no la quiere']]));
    if (p.ropa !== 'NO') h += lista('talla', 'Talla', 3, [...new Set(TALLAS.concat(p.talla || []))].map(x => [x, x]));
  }
  const docs = [];
  if (pideLic(p)) docs.push(['LICENCIA', 'Licencia federativa de competición ' + c.anio, p.licOk, p.licRegistrada]);
  if (pideComp(p)) docs.push(['COMPROMISO', 'Compromiso del deportista ' + c.anio, p.compOk]);
  $('bFicha').innerHTML = `<h3>${indice < 0 ? 'Añadir' : 'Modificar'} ${TIPOS[p.tipo].toLowerCase()} ${PIDE[p.tipo].includes('dni') ? '<i>escribe el DNI y se rellena lo que ya tenemos</i>' : ''}</h3>${c.licenciaConcreta && p.tipo === 'DEPORTISTA' ? `<div class="w" style="margin-bottom:8px">Licencia de pesca que exige este campeonato: ${esc(c.licenciaConcreta)}</div>` : ''}<div class="g">${h}</div>
    ${docs.length ? `<div class="tabla" style="margin-top:10px"><table><tr><th>Documento (PDF o foto legible)<th>Situación<th style="width:190px"></tr>${docs.map(([t, n, ok, antes]) => filaDoc(t, n, ok ? (antes ? '✓ Ya entregada este año' : '✓ Comprobado') : '', ok)).join('')}</table></div>` : ''}
    ${pideComp(p) ? `<div class="lg"><a href="${esc(c.compromisoUrl)}" target="_blank" rel="noopener">Descargar el modelo de compromiso</a></div>` : ''}
    <div class="t" style="margin-top:10px"><span id="faltaFicha" class="no"></span><span class="bt"><button class="o" id="bCancelar">Cancelar</button><button id="bAnadir">${indice < 0 ? 'Añadir a la inscripción' : 'Guardar los cambios'}</button></span></div>`;
  if (p.ropaFija && $('x_ropa')) $('x_ropa').disabled = true;
  $('bAnadir').onclick = anadir;
  $('bCancelar').onclick = () => { ficha = null; indice = -1; pintarFicha(); pintar(); };
  revisarFicha();
}
function filaDoc(t, nombre, bien, ok) {
  const a = archivos[t] || {};
  const s = ok ? `<span class="ok">${bien}</span>` : a.leyendo ? '<span class="w">Comprobando…</span>' : a.error ? `<span class="no">✗ ${esc(a.error)}</span>` : (t === 'MODULO' || t === 'ROPA') && just[t] && just[t].pendiente ? '<span class="w">Lo está revisando la Federación</span>' : '<span class="no">Falta</span>';
  const boton = ok && bien.includes('Ya entregada') ? 'No hace falta' : `<label class="u subir${ok ? ' v' : ''}">${ok ? 'Cambiar' : 'Adjuntar PDF o foto'}<input type="file" data-doc="${t}" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"></label>`;
  return `<tr><td>${esc(nombre)}<td>${s}<td>${boton}${a.revision && !ok ? `<button class="o u" data-revisar="${t}" style="margin-top:5px;width:100%">Que lo revise la Federación</button>` : ''}</tr>`;
}
function revisarFicha() {
  if (!ficha) return;
  const m = problemas(ficha), sin = [];
  $('bFicha').querySelectorAll('[id^=q_]').forEach(e => {
    const k = e.id.slice(2), x = m[k]; e.classList.toggle('r', !!x); e.classList.toggle('a', !x && !!ficha[k] && (ficha.puestos || []).includes(k));
    const t = e.querySelector('.m'); if (t) t.textContent = x && x !== 'falta' ? x : '';
  });
  Object.keys(m).forEach(k => { const d = DATOS.find(x => x[0] === k); sin.push(k === 'LICENCIA' ? 'la licencia' : k === 'COMPROMISO' ? 'el compromiso' : FALTA[k] || d[1].toLowerCase()); });
  $('faltaFicha').textContent = sin.length ? 'No se puede añadir. Revisa: ' + sin.slice(0, 4).join(', ') + (sin.length > 4 ? ` y ${sin.length - 4} más` : '') : '';
  $('bAnadir').disabled = sin.length > 0;
}
$('bFicha').addEventListener('input', ev => {
  const k = ev.target.dataset.k; if (!k || ev.target.tagName === 'SELECT') return;
  if (k === 'nacimiento') { const x = ev.target.value.replace(/\D/g, '').slice(0, 8); ev.target.value = x.length > 4 ? x.slice(0, 2) + '/' + x.slice(2, 4) + '/' + x.slice(4) : x.length > 2 ? x.slice(0, 2) + '/' + x.slice(2) : x; }
  ficha[k] = ev.target.value; ficha.tocada = true; ficha.puestos = (ficha.puestos || []).filter(x => x !== k);
  if (k === 'dni') ficha.errorDni = '';
  if (k === 'licFederativa' && !ficha.licRegistrada) ficha.licOk = false;
  revisarFicha();
});
$('bFicha').addEventListener('change', async ev => {
  const k = ev.target.dataset.k; if (!k) return;
  if (ev.target.tagName === 'SELECT') { ficha[k] = ev.target.value; ficha.tocada = true; return pintarFicha(); }
  if (k === 'licFederativa') return pintarFicha();
  if (k !== 'dni') return;
  const d = dniBueno(ev.target.value), p = ficha; if (!d) return revisarFicha();
  p.dni = d; ev.target.value = d; delete archivos.LICENCIA; delete archivos.COMPROMISO;
  const r = await pedir('clubDni', Object.assign(sesion(), { dni: d }));
  if (ficha !== p || p.dni !== d) return;
  if (!r.ok) p.errorDni = r.error;
  else { const x = r.persona; p.puestos = Object.keys(x).filter(q => x[q] && q !== 'dni'); Object.keys(x).forEach(q => { if (x[q] !== '' || ['subvencion', 'ropaFija'].includes(q) || typeof x[q] === 'boolean') p[q] = x[q]; }); }
  pintarFicha();
});
function anadir() {
  if (Object.keys(problemas(ficha)).length) return revisarFicha();
  const p = Object.assign({}, ficha, { nombre: ficha.nombre.trim().toUpperCase(), apellidos: ficha.apellidos.trim().toUpperCase() });
  if (!duerme(p)) p.individual = p.comparte = ''; if (p.individual === 'SI') p.comparte = '';
  if (indice < 0) personas.push(p); else personas[indice] = p;
  ficha = null; indice = -1; delete archivos.LICENCIA; delete archivos.COMPROMISO; cambios = true; pintarFicha(); pintar();
}

/* ---------- Lista, importe y justificantes ---------- */
function filasLista(botones) {
  return personas.map((p, i) => { const mal = botones && p !== ficha && Object.keys(problemas(p)).length; return `<tr><td>${i + 1}<td>${esc(p.nombre + ' ' + p.apellidos)}<td>${TIPOS[p.tipo]}${equipo(i)}<td class="solo-papel-c">${esc(p.opcion || '')}<td>${mal ? '<span class="no">Incompleto</span>' : '<span class="ok">✓ Completado</span>'}${botones ? `<td class="no-papel"><span class="bt"><button class="o u" data-mod="${i}">Modificar</button><button class="o u" data-quitar="${i}">Quitar</button></span>` : ''}</tr>`; }).join('');
}
/** En dúos y en clubes, el orden de la lista forma los grupos. */
function equipo(i) {
  if (personas[i].tipo !== 'DEPORTISTA') return '';
  const n = personas.slice(0, i).filter(p => p.tipo === 'DEPORTISTA').length;
  if (c.tipo === 'DUOS') return ' · dúo ' + (Math.floor(n / 2) + 1);
  return c.tipo === 'CLUBES' && +c.porEquipo ? ' · equipo ' + String.fromCharCode(65 + Math.floor(n / c.porEquipo)) : '';
}
function tablaImporte() {
  const i = importes(), mod = Object.entries(i.partes).map(([k, [n, e]]) => `${k}: ${n} × ${euros(e)}`).concat(i.hab ? ['Habitación individual: ' + euros(i.hab)] : [], i.cebo ? ['Cebo: ' + euros(i.cebo)] : [], i.sub ? ['Subvención: − ' + euros(i.sub)] : []);
  const fila = (t, txt, k) => `<tr><td>${txt}<td class="n">${pagado[k] ? euros(pagado[k]) : '–'}<td class="n"><b>${euros(pendiente(t))}</b><td>${esc(concepto(t))}</tr>`;
  return `<table><tr><th>Ingreso<th class="n">Ya pagado<th class="n">A ingresar<th>Concepto</tr>${fila('MODULO', '<b>Módulo</b><br>' + (mod.map(esc).join('<br>') || '–'), 'modulo')}${c.hayRopa === 'SI' ? fila('ROPA', `<b>Uniformidad</b><br>${i.prendas} × ${euros(c.precioRopa)}`, 'ropa') : ''}</table><div style="margin-top:9px"><b>Cuenta de ingreso:</b> ${esc(String(c.cuenta).replace(/(.{4})/g, '$1 ').trim())}${c.hayRopa === 'SI' ? ' · dos ingresos por separado' : ''}</div>`;
}
const justBueno = t => pendiente(t) <= 0 || !!(just[t] && just[t].ok && just[t].importe + 0.001 >= pendiente(t));
function pintar() {
  $('lista').innerHTML = filasLista(true) || '<tr><td colspan="6">Todavía no hay nadie inscrito.</tr>';
  $('importe').innerHTML = tablaImporte();
  const docs = ['MODULO'].concat(c.hayRopa === 'SI' ? ['ROPA'] : []).filter(t => pendiente(t) > 0);
  $('bJust').classList.toggle('oculto', !docs.length);
  docs.forEach(t => { if (just[t] && just[t].ok && !justBueno(t)) archivos[t] = Object.assign({}, archivos[t], { error: `El justificante es de ${euros(just[t].importe)} y ahora tocan ${euros(pendiente(t))}` }); });
  $('just').innerHTML = `<table><tr><th>Ingreso<th>Situación<th style="width:190px"></tr>${docs.map(t => filaDoc(t, (t === 'ROPA' ? 'Uniformidad · ' : 'Módulo · ') + euros(pendiente(t)), '✓ Comprobado', justBueno(t))).join('')}</table>`;
  const m = [], dep = personas.filter(p => p.tipo === 'DEPORTISTA').length, eq = c.tipo === 'CLUBES' ? +c.porEquipo || 0 : 0;
  $('f_responsable').classList.toggle('r', !$('responsable').value.trim()); const tel = /^\+?[\d\s]{9,15}$/.test($('tel').value.trim()); $('f_tel').classList.toggle('r', !tel);
  if (!$('responsable').value.trim() || !tel) m.push('el responsable y su teléfono');
  if (!dep) m.push('inscribir al menos un deportista');
  if (c.tipo === 'DUOS' && dep % 2) m.push('el compañero del último dúo');
  if (eq && dep % eq) m.push(`completar el equipo (son ${eq} deportistas)`);
  if (personas.filter(p => p.tipo === 'RESERVA').length > (+c.numReservas || 0) * (eq ? Math.max(1, Math.floor(dep / eq)) : 1)) m.push('quitar reservas, hay más de las permitidas');
  if (personas.some(p => Object.keys(problemas(p)).length)) m.push('completar a los que están en rojo');
  if (ficha && ficha.tocada) m.push('terminar la ficha abierta');
  if (personas.length) docs.forEach(t => { if (!justBueno(t)) m.push(t === 'ROPA' ? 'el justificante de la uniformidad' : 'el justificante del módulo'); });
  $('faltan').textContent = m.length ? 'No se puede enviar. Falta ' + m.join(', ') : 'Todo completo'; $('faltan').className = m.length ? 'no' : 'ok';
  $('bEnviar').disabled = m.length > 0;
}
$('pForm').addEventListener('input', ev => { if (ev.target.id === 'responsable' || ev.target.id === 'tel') { cambios = true; pintar(); } else if (ficha) pintar(); });
$('lista').onclick = ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (b.dataset.mod) { if (dejar()) abrir(personas[+b.dataset.mod].tipo, +b.dataset.mod); return; }
  const p = personas[+b.dataset.quitar]; if (!confirm(`¿Quitar a ${p.nombre} ${p.apellidos}?`)) return;
  personas.splice(+b.dataset.quitar, 1); ficha = null; indice = -1; cambios = true; pintarFicha(); pintar();
};

/* ---------- Adjuntar ---------- */
$('pForm').addEventListener('change', ev => { const t = ev.target.dataset.doc; if (t && ev.target.files[0]) adjuntar(t, ev.target.files[0]); });
$('pForm').addEventListener('click', ev => { const b = ev.target.closest('[data-revisar]'); if (b) revisar(b.dataset.revisar, b); });
function repintar(t) { if (t === 'LICENCIA' || t === 'COMPROMISO') pintarFicha(); else pintar(); }
/** Las fotos grandes se reducen para que suban rápido y se sigan leyendo bien. */
function leerArchivo(f) {
  return new Promise((si, no) => {
    const l = new FileReader(); l.onerror = no;
    l.onload = () => {
      const tal = { tipo: f.type, base64: String(l.result).split(',')[1] };
      if (f.type === 'application/pdf' || f.size < 1500000) return si(tal);
      const im = new Image(); im.onerror = no;
      im.onload = () => { const e = Math.min(1, 2400 / Math.max(im.naturalWidth, im.naturalHeight)), k = document.createElement('canvas'); k.width = im.naturalWidth * e; k.height = im.naturalHeight * e; k.getContext('2d').drawImage(im, 0, 0, k.width, k.height); si({ tipo: 'image/jpeg', base64: k.toDataURL('image/jpeg', .88).split(',')[1] }); };
      im.src = l.result;
    };
    l.readAsDataURL(f);
  });
}
async function adjuntar(t, f) {
  const p = ficha, persona = t === 'LICENCIA' || t === 'COMPROMISO';
  if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) { archivos[t] = { error: 'Solo PDF, JPG o PNG' }; return repintar(t); }
  if (f.size > 10 * 1024 * 1024 && f.type === 'application/pdf') { archivos[t] = { error: 'Pesa más de 10 MB' }; return repintar(t); }
  const a = archivos[t] = { leyendo: true }; if (!persona) just[t] = {}; else if (t === 'LICENCIA') p.licOk = false; else p.compOk = false;
  repintar(t);
  let r;
  try { a.archivo = await leerArchivo(f); a.pendiente = persona ? 0 : pendiente(t); r = await pedir('clubDocumento', Object.assign(sesion(), { tipo: t, archivo: a.archivo, pendiente: a.pendiente, persona: persona ? { dni: p.dni, licFederativa: p.licFederativa } : null })); }
  catch (e) { r = { ok: false, error: 'No se puede abrir el archivo' }; }
  if (archivos[t] !== a) return;
  a.leyendo = false; a.error = r.ok ? '' : r.error; a.revision = !!r.revision;
  if (r.ok) { if (t === 'LICENCIA') p.licOk = true; else if (t === 'COMPROMISO') p.compOk = true; else just[t] = { ok: true, importe: r.importe }; }
  if (persona && ficha !== p) return; repintar(t); pintar();
}
/** Tras dos intentos, el club puede pedir que lo mire la Federación. Lo escrito queda guardado. */
function revisar(t, b) {
  const a = archivos[t], persona = t === 'LICENCIA' || t === 'COMPROMISO'; if (!a || !a.archivo) return;
  ocupado(b, 'Enviando…', async () => {
    const todos = persona ? (indice < 0 ? personas.concat(ficha) : personas.map((q, i) => i === indice ? ficha : q)) : personas;
    const r = await pedir('clubSolicitar', Object.assign(sesion(), { tipo: 'REVISION', documento: t, archivo: a.archivo, dni: persona ? ficha.dni : '', pendiente: a.pendiente, motivo: a.error, personas: limpias(todos), responsable: $('responsable').value, telefono: $('tel').value }));
    a.revision = !r.ok; a.error = r.ok ? 'Enviado a la Federación. Lo que has escrito queda guardado: vuelve a entrar cuando te avise' : r.error;
    if (r.ok) cambios = false;
  }).then(() => repintar(t));
}
function limpias(l) { return l.map(p => { const o = { tipo: p.tipo }; COMPLETA.concat(['opcion', 'individual', 'comparte', 'ropa', 'talla']).forEach(k => { o[k] = p[k] || ''; }); return o; }); }

/* ---------- Guardar y enviar ---------- */
$('bGuardar').onclick = () => ocupado($('bGuardar'), 'Guardando…', async () => {
  const r = await pedir('clubSolicitar', Object.assign(sesion(), { tipo: 'BORRADOR', personas: limpias(empezada() ? personas.concat(ficha) : personas), responsable: $('responsable').value, telefono: $('tel').value }));
  $('mForm').textContent = r.ok ? '' : r.error; if (r.ok) { cambios = false; $('avisoClub').textContent = 'Guardado. Todavía NO está enviada: entra otra vez con tu clave antes de que acabe el plazo.'; scrollTo(0, 0); }
});
$('bEnviar').onclick = () => ocupado($('bEnviar'), 'Enviando…', async () => {
  $('mForm').textContent = '';
  const r = await pedir('clubEnviar', Object.assign(sesion(), { personas: limpias(personas), responsable: $('responsable').value, telefono: $('tel').value }));
  if (!r.ok) { $('mForm').textContent = r.error; return; }
  cambios = false; enviada('Inscripción enviada y aceptada', r, r.copia ? 'Os hemos enviado una copia por correo.' : 'Guarda tu copia en PDF: el club no tiene correo registrado.');
}).then(() => { if (!$('pForm').classList.contains('oculto')) pintar(); });
function enviada(titulo, e, nota) {
  $('resultado').innerHTML = `<b>${esc(titulo)}</b><br>Envío ${esc(e.id)} · ${esc(e.fecha)}${nota ? '<br>' + esc(nota) : ''}`;
  $('resumen').innerHTML = `<p><b>${esc(yo.nombre)}</b> · Responsable: ${esc($('responsable').value || yo.responsable || '')}</p><table><tr><th style="width:40px">Nº<th>Nombre y apellidos<th>Participa como<th>Opción<th>Situación</tr>${filasLista(false).replace(/ class="solo-papel-c"/g, '')}</table><p><b>Módulo: ${euros(e.modulo)}${c.hayRopa === 'SI' ? ' · Uniformidad: ' + euros(e.ropa) : ''}</b></p>`;
  ver('pEnviada');
}
$('bMotivo').onclick = () => ocupado($('bMotivo'), 'Enviando…', async () => {
  const r = await pedir('clubSolicitar', Object.assign(sesion(), { tipo: 'MODIFICACION', motivo: $('motivo').value }));
  $('mMotivo').textContent = r.ok ? 'Solicitud enviada. Cuando la Federación la apruebe, vuelve a entrar para cambiarla.' : r.error; $('mMotivo').className = r.ok ? 'ok' : 'm'; if (r.ok) $('motivo').value = '';
});
$('bPdf').onclick = $('bPdf2').onclick = () => print();
addEventListener('beforeunload', ev => { if (cambios || (ficha && ficha.tocada)) ev.preventDefault(); });
