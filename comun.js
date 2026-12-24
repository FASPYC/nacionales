/* Común a las páginas de nacionales. Aquí no se guarda ningún dato personal ni ninguna clave. */
const RECEPTOR = 'https://script.google.com/macros/s/AKfycbynCeNoRuj8fzgCyGymuMCL6yLEiTzNWPWqx-5X_j8aMJx4zzI8fLJjoSJ85Hod8IAjuw/exec';   // dirección del receptor (proyecto NACIONALES)

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const euros = n => Number(n || 0).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: 'always' }) + ' €';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

function aDia(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function aIso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function sumarDias(iso, n) { const d = aDia(iso); if (!d) return ''; d.setDate(d.getDate() + n); return aIso(d); }
function corta(iso) { return iso ? iso.split('-').reverse().join('/') : ''; }
function larga(iso) { const d = aDia(iso); return d ? d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear() : ''; }
function hoyIso() { return aIso(new Date()); }

/** Envía al receptor y devuelve su respuesta. Nunca lanza error: { ok:false, error } */
async function pedir(accion, datos) {
  if (!RECEPTOR) return { ok: false, error: 'La página todavía no está conectada con FASPYC MAESTRA.' };
  try {
    const r = await fetch(RECEPTOR, { method: 'POST', body: JSON.stringify(Object.assign({ accion }, datos)) });
    if (!r.ok) throw new Error('respuesta ' + r.status);
    return await r.json();
  } catch (e) {
    return { ok: false, error: 'No hay conexión con la Federación. Vuelve a intentarlo en un momento.' };
  }
}

/** Botón ocupado mientras trabaja, para que no se pulse dos veces. */
async function ocupado(boton, texto, tarea) {
  const antes = boton.textContent;
  boton.disabled = true; boton.textContent = texto;
  try { return await tarea(); } finally { boton.disabled = false; boton.textContent = antes; }
}
