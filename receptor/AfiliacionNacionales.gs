/**
 * PROYECTO: NACIONALES  ·  ARCHIVO: AfiliacionNacionales.gs
 * Une la cuota de afiliación (Afiliacion.gs) con la página de los clubes y con la de la Federación.
 */
/** La cuota es la del año en que se celebra el campeonato. */
function nacAfiliacion_(d, club) { return afiEstado_(club, Number(nacTexto_(d.fechaInicio).slice(0, 4))); }

/** El club adjunta el justificante. Con p.revision, pide que lo mire la Federación. */
function nacClubAfiliacion_(p) {
  const d = nacPublicado_(p.cto), club = nacClub_(p);
  if (nacCerrado_(d)) return { ok: false, error: 'El plazo de inscripción está cerrado.' };
  return afiAdjuntar_(club, Number(d.fechaInicio.slice(0, 4)), p.archivo, p.revision === true);
}

/** Página de la Federación. p.hacer: '' (solo ver), CUOTA, PAGADA o DENEGADA. */
function nacFedAfiliacion_(p) {
  nacExigirPase_(p);
  const anio = Number(p.anio);
  if (p.hacer === 'CUOTA') afiGuardarCuota_(anio, p.importe);
  else if (p.hacer === 'PAGADA' || p.hacer === 'DENEGADA') {
    const c = afiListado_(anio).clubes.filter(function (x) { return x.codigo === nacMayus_(p.club); })[0];
    if (!c) return { ok: false, error: 'No existe ese club.' };
    afiResolver_(c, anio, p.hacer);
  }
  return Object.assign({ ok: true }, afiListado_(anio));
}
