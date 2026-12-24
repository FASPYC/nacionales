/* Liquidación de gastos: la hoja de siempre, con las cuentas hechas. */
let pase = '', d = null, dep = [], v = {}, cambios = false;
const N = x => { const n = Number(String(x ?? '').replace(/[€\s]/g, '').replace(',', '.')); return isFinite(n) && n > 0 ? n : 0; };
const n2 = x => Math.round(x * 100) / 100;
const pedido = (new URLSearchParams(location.search).get('cto') || '').toUpperCase();
function ver(id) { ['pEntrada', 'pElegir', 'pBarra'].forEach(x => $(x).classList.toggle('oculto', x !== id)); $('hoja').classList.toggle('oculto', id !== 'pBarra'); }

/* ---------- Entrar ---------- */
$('fEntrada').onsubmit = ev => {
  ev.preventDefault();
  ocupado($('bEntrar'), 'Entrando…', async () => {
    const r = await pedir('fedEntrar', { clave: $('clave').value.trim() }); $('mEntrada').textContent = r.ok ? '' : r.error; if (!r.ok) return;
    pase = r.pase; $('clave').value = ''; try { sessionStorage.setItem('pase', pase); } catch (e) { /* sin memoria */ }
    if (d) return ver('pBarra');      // había caducado la sesión: se sigue donde estaba
    if (pedido) return abrir(pedido);
    const l = r.campeonatos.filter(c => c.estado !== 'BORRADOR');
    $('elegir').innerHTML = l.map(c => `<button class="o" data-c="${esc(c.codigo)}">${esc(c.codigo)} · ${esc(c.nombre)}</button>`).join('') || 'Todavía no hay campeonatos publicados.'; ver('pElegir');
  });
};
$('elegir').onclick = ev => { const b = ev.target.closest('[data-c]'); if (b) abrir(b.dataset.c); };
(async () => { try { pase = sessionStorage.getItem('pase') || ''; } catch (e) { pase = ''; } if (pase && pedido) { $('mEntrada').textContent = 'Abriendo…'; await abrir(pedido); } })();
async function abrir(codigo) {
  const r = await pedir('liqLeer', { pase, codigo });
  if (!r.ok) { $('mEntrada').textContent = $('mElegir').textContent = /caducado/.test(r.error) ? 'Escribe tu clave.' : r.error; if (/caducado/.test(r.error)) ver('pEntrada'); return; }
  d = r.campeonato; const k = r.capitan || {}, g = r.guardado || {};
  const lugar = String(d.escenario).split(',').pop().trim();
  v = Object.assign({ capitan: k.nombre || '', nif: k.nif || '', telefono: k.telefono || '', mail: k.mail || '', lugar: d.escenario, destino: lugar, km: '', peaje: '', combustible: '', vehiculos: d.transporte === 'COCHE' ? d.vehiculos || '2' : '0',
    billetes: d.transporte === 'COCHE' ? '' : String(r.deportistas.length), precioBillete: '', cebo: d.medio === 'MAR' ? d.cebo : '', rio: d.medio === 'RIO' ? d.ayudaRio : '', reparto: d.reparto, alojamiento: '', alojamientoImporte: '',
    capPeaje: '', capCombustible: '', capKm: '', capRio: d.vaCapitan === 'SI' && d.medio === 'RIO' ? d.ayudaRio : '', otros: '', otrosImporte: '', metalico: '', iban: '', plazas: [] }, g);
  // Los nombres salen siempre de la lista de subvencionados; el vehículo de cada uno es lo que se guardó
  dep = r.deportistas; const antes = Object.fromEntries((g.plazas || []).map(x => [x.dni, x]));
  v.plazas = dep.map((x, i) => Object.assign({ dni: x.dni }, antes[x.dni] || { coche: i % Math.max(1, N(v.vehiculos)) + 1, conduce: i < N(v.vehiculos) }));
  $('etiqueta').textContent = d.codigo; document.title = 'Liquidación ' + d.codigo; cambios = false; pintar(); ver('pBarra');
}

/* ---------- Cuentas ---------- */
const precio = o => Number({ A: d.precioA, B: d.precioB, B2: d.precioB2 }[o]) || 0;
function cuentas() {
  const n = dep.length, coches = Math.round(N(v.vehiculos)), ida = N(v.peaje) + N(v.combustible), viaje = n2(ida * 2 * coches), avion = n2(N(v.billetes) * N(v.precioBillete));
  const conductores = v.plazas.filter(p => p.conduce).length;
  const cada = dep.map((x, i) => {
    const p = v.plazas[i], q = { viaje: 0, avion: n ? n2(avion / n) : 0, cebo: N(v.cebo), rio: N(v.rio), dif: 0 };
    if (coches) q.viaje = v.reparto === 'TODOS' ? n2(viaje / n) : p.conduce && conductores ? n2(viaje / conductores) : 0;
    if (x.opcion && x.opcion !== x.modulo) q.dif = n2(Math.max(0, precio(x.modulo) * (N(d.porcentaje) || 0) / 100 - precio(x.opcion)));
    return q;
  });
  // Los céntimos del reparto se ajustan en el primero para que la suma sea exacta
  [['viaje', viaje], ['avion', avion]].forEach(([k, total]) => { const con = cada.filter(q => q[k] > 0); if (con.length) con[0][k] = n2(con[0][k] + total - con.reduce((s, q) => s + q[k], 0)); });
  cada.forEach(q => { q.total = n2(q.viaje + q.avion + q.cebo + q.rio + q.dif); });
  const cebo = n2(N(v.cebo) * n), rio = n2(N(v.rio) * n), dif = n2(cada.reduce((s, q) => s + q.dif, 0)), quienes = cada.filter(q => q.dif).length;
  const capViaje = n2(N(v.capPeaje) + N(v.capCombustible)), cap = n2(N(v.alojamientoImporte) + capViaje + N(v.capRio) + N(v.otrosImporte));
  return { viaje, avion, cebo, rio, dif, quienes, cada, conductores, coches, capViaje, cap, total: n2(cada.reduce((s, q) => s + q.total, 0) + cap) };
}

/* ---------- Hoja ---------- */
const I = (k, w) => `<input data-k="${k}" aria-label="${k}" value="${esc(v[k])}" ${w ? `style="flex:none;width:${w}px"` : ''} autocomplete="off">`;
const E = (k, w = 70) => `<input class="x0" data-k="${k}" aria-label="${k}" value="${esc(String(v[k] ?? '').replace('.', ','))}" style="width:${w}px" inputmode="decimal" autocomplete="off">`;
const T = k => `<span class="X0" data-t="${k}"></span>`, F = (...x) => `<div class="w0">${x.join('')}</div>`, sp = '<span class="e0"></span>', U = (t, w) => `<span class="u0"${w ? ` style="flex:none;width:${w}px"` : ''}>${esc(t)}</span>`;
const S = (t, ...x) => `<div class="s0"><div class="h0">${t}</div><div class="i0">${x.join('')}</div></div>`;
function fechas() { const a = aDia(d.fechaInicio), b = aDia(d.fechaFin); return (a.getMonth() === b.getMonth() ? `DEL ${a.getDate()} AL ${b.getDate()} DE ${MESES[b.getMonth()]}` : `DEL ${a.getDate()} DE ${MESES[a.getMonth()]} AL ${b.getDate()} DE ${MESES[b.getMonth()]}`).toUpperCase(); }
function pintar() {
  const n = dep.length, anio = d.fechaInicio.slice(0, 4), coches = Math.round(N(v.vehiculos));
  const nombres = (coche, conduce) => dep.filter((x, i) => v.plazas[i].coche === coche && !!v.plazas[i].conduce === conduce).map(x => x.nombre).join(', ');
  $('hoja').innerHTML = `<div class="t0"><img src="logo.png" alt=""><b>FEDERACIÓN ASTURIANA DE PESCA Y CASTING</b><span>AÑO ${anio} - JUSTIFICACIÓN DE GASTOS POR INDEMNIZACIONES DE CARÁCTER INDIVIDUAL</span><i>${esc(d.codigo)}</i></div>
<div class="a0">SOLO SE ABONARÁN LOS GASTOS SOLICITADOS ANTES DEL ${larga(d.fechaInicio).toUpperCase()}</div>
<div class="s0" style="margin-top:0;border-top:0"><div class="i0">${F('Nombre y apellidos del capitán:', I('capitan'))}${F('NIF:', I('nif', 130), 'Teléfono:', I('telefono', 130), 'Mail:', I('mail'))}${F('Motivo del desplazamiento:', U(d.nombre.toUpperCase()))}${F('Lugar:', I('lugar'), 'Duración:', U(fechas(), 215))}</div></div>
${S('GASTOS DE LOCOMOCIÓN APROBADOS EN ASAMBLEA', F('Itinerario:', U('OVIEDO'), '–', I('destino'), '–', U('OVIEDO'), 'Km destino según VÍA MICHELIN:', I('km', 60)),
    F('Peajes ida:', E('peaje'), 'Combustible ida:', E('combustible'), '×', E('vehiculos', 34), 'vehículos × ida y vuelta', sp, T('viaje')),
    ...Array.from({ length: coches }, (_, i) => F(`Vehículo ${i + 1} · Conductor:`, U(nombres(i + 1, true)), 'Viaja con él:', U(nombres(i + 1, false)))),
    F('Viaje en avión / barco · Nº de billetes:', E('billetes', 44), 'Precio por billete:', E('precioBillete'), sp, T('avion')))}
${S('GASTOS DE CAMPEONATOS APROBADOS EN ASAMBLEA', F(`Cebo, ${n} deportistas`, sp, E('cebo'), '× ' + n, T('cebo')), F(`Por desplazamientos en los escenarios de río, ${n} deportistas`, sp, E('rio'), '× ' + n, T('rio')), F('Diferencia entre módulos, a quien le corresponda', sp, 'Nº de deportistas: <span class="X0" data-t="quienes" style="width:44px;font-weight:400"></span>', T('dif')))}
${S('GASTOS DEL CAPITÁN APROBADOS EN ASAMBLEA, es necesario presentar factura o ticket', F('Alojamiento:', I('alojamiento'), E('alojamientoImporte', 96)), F('Peaje ida y vuelta:', E('capPeaje'), 'Combustible:', E('capCombustible'), 'Km Vía Michelin ida y vuelta:', E('capKm', 56), sp, T('capViaje')), F('Por desplazamientos en los escenarios de río', sp, E('capRio', 96)), F('Otros gastos aprobados en Asamblea:', I('otros'), E('otrosImporte', 96)),
    '<table style="margin-top:6px"><tr><td style="width:150px;height:38px">Importe capitán<td style="width:100px" class="c0 B0"><span data-t="cap"></span><td style="vertical-align:top">Recibí, fecha y firma</table>')}
<div class="w0" style="margin-top:7px"><span>Cobro en METÁLICO SÍ / NO:</span><select data-k="metalico" aria-label="metálico" style="flex:none;width:60px">${['', 'SÍ', 'NO'].map(x => `<option${x === v.metalico ? ' selected' : ''}>${x}</option>`).join('')}</select>${sp}<b style="font-size:14px">TOTAL GASTOS</b><span class="X0" data-t="total" style="width:120px;border-width:2px;font-size:15px"></span></div>
<table style="margin-top:6px"><tr><td style="height:50px;vertical-align:top;width:55%">Para pagos mediante transferencia · Nº de cuenta con el IBAN (24 dígitos)<div class="w0">${I('iban')}</div><td style="vertical-align:top">En Oviedo, a ........................................ de ${anio}<br>RECIBÍ: EL CAPITÁN (firma)</table>
<div style="font-size:9.5px;margin-top:4px">La hoja de gastos deberá ser remitida a la FEDERACIÓN ASTURIANA DE PESCA Y CASTING: contafaspyc@gmail.com</div>
${n ? `<div class="k0"><span>✂ Cortar por aquí</span></div><div style="text-align:center;font-weight:700;font-size:10.5px">${esc(d.codigo)} · ${esc(d.nombre.toUpperCase())}<br>${esc(String(v.lugar).toUpperCase())} · ${fechas()}</div>` : '<div class="a0" style="margin-top:12px">ESTE CAMPEONATO NO TIENE DEPORTISTAS SUBVENCIONADOS</div>'}
${dep.map((x, i) => { const p = v.plazas[i]; return `<table class="q0"><tr><th colspan="5">DEPORTISTA BENEFICIARIO ${i + 1}${coches ? ` · ${p.conduce ? 'CONDUCTOR' : 'VIAJA EN EL'} VEHÍCULO ${p.coche}<span class="no-papel" style="float:right"><select data-coche="${i}" aria-label="vehículo" style="height:17px;font-size:10px;padding:0 2px">${Array.from({ length: coches }, (_, k) => `<option value="${k + 1}C"${p.coche === k + 1 && p.conduce ? ' selected' : ''}>Conduce el ${k + 1}</option><option value="${k + 1}V"${p.coche === k + 1 && !p.conduce ? ' selected' : ''}>Viaja en el ${k + 1}</option>`).join('')}</select></span>` : ''}<th style="width:84px" class="c0">IMPORTE<th style="width:225px">Recibí, fecha, firma y DNI</tr><tr><td colspan="5" class="nm">Nombre y apellidos: <b>${esc(x.nombre)}</b>${x.opcion ? '' : '<span class="no-papel no"> · no está inscrito</span>'}<td rowspan="2" class="c0 B0"><span data-d="${i}.total"></span><td rowspan="2" style="vertical-align:bottom;font-size:9px">${esc(x.dni)}</tr><tr>${[['viaje', 'Viaje'], ['avion', 'Avión / barco'], ['cebo', 'Cebo'], ['rio', 'Río'], ['dif', 'Dif. módulos']].map(([k, t]) => `<td class="d0">${t}<br><b data-d="${i}.${k}"></b>`).join('')}</tr></table>`; }).join('')}`;
  numeros();
}
function numeros() {
  const c = cuentas();
  $('hoja').querySelectorAll('[data-t]').forEach(e => { e.textContent = e.dataset.t === 'quienes' ? c.quienes : euros(c[e.dataset.t]); });
  $('hoja').querySelectorAll('[data-d]').forEach(e => { const [i, k] = e.dataset.d.split('.'); e.textContent = euros(c.cada[i][k]); });
  const m = [], fuera = dep.filter(x => !x.opcion).length;
  if (dep.length && c.coches && !c.viaje) m.push('faltan el peaje y el combustible de ViaMichelin');
  if (c.coches && dep.length && c.conductores !== c.coches) m.push(`hay ${c.conductores} conductores para ${c.coches} vehículos`);
  if (fuera) m.push(`${fuera} subvencionado${fuera > 1 ? 's' : ''} sin inscribir`);
  if (!v.capitan) m.push('falta el capitán');
  $('aviso').textContent = m.length ? 'Revisa: ' + m.join(' · ') : 'Todo completo'; $('aviso').className = m.length ? 'no' : 'ok';
}
$('hoja').addEventListener('input', ev => { const k = ev.target.dataset.k; if (!k) return; v[k] = ev.target.value; cambios = true; numeros(); });
$('hoja').addEventListener('change', ev => {
  const x = ev.target.dataset;
  if (x.coche !== undefined) { const p = v.plazas[+x.coche]; p.coche = parseInt(ev.target.value, 10); p.conduce = ev.target.value.endsWith('C'); if (p.conduce) v.plazas.forEach(q => { if (q !== p && q.coche === p.coche) q.conduce = false; }); cambios = true; pintar(); }
  if (x.k === 'vehiculos') { const n = Math.min(9, Math.round(N(v.vehiculos))); v.vehiculos = String(n); v.plazas.forEach((p, i) => { if (p.coche > n || p.coche < 1) { p.coche = n ? i % n + 1 : 1; p.conduce = false; } }); for (let k = 1; k <= n; k++) if (!v.plazas.some(p => p.coche === k && p.conduce)) { const q = v.plazas.find(p => p.coche === k) || v.plazas.find(p => !p.conduce); if (q) { q.coche = k; q.conduce = true; } } pintar(); }
});
$('bGuardar').onclick = () => ocupado($('bGuardar'), 'Guardando…', async () => {
  const r = await pedir('liqGuardar', { pase, codigo: d.codigo, datos: v, total: cuentas().total });
  if (r.ok) { cambios = false; $('aviso').textContent = 'Guardada en FASPYC MAESTRA'; $('aviso').className = 'ok'; }
  else if (/caducado/.test(r.error)) { $('mEntrada').textContent = r.error + ' No se pierde lo que has escrito.'; ver('pEntrada'); } else { $('aviso').textContent = r.error; $('aviso').className = 'no'; }
});
$('bPdf').onclick = () => print();
addEventListener('beforeunload', ev => { if (cambios) ev.preventDefault(); });
