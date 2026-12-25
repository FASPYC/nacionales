/**
 * PROYECTO: MAESTRA  ·  ARCHIVO: AfiliacionMaestra.gs
 * Une la cuota de afiliación (Afiliacion.gs) con el formulario de los autonómicos.
 */
/** null si el club puede inscribirse, o los datos de la cuota que le falta. La cuota es la del año del campeonato. */
function afiliacionPendiente_(club, resumen) {
  const e = afiEstado_({ codigo: String(club['CODIGO CLUB']).trim(), nombre: String(club['CLUB']).trim() }, afiliacionAnio_(resumen));
  return e.ok ? null : e;
}
function afiliacionAnio_(resumen) {
  return Number(String(resumen.fechaCelebracion || '').slice(-4)) || new Date().getFullYear();
}

/** Lo llama el formulario cuando el club adjunta el justificante. Con revision, pide que lo mire la Federación. */
function adjuntarAfiliacion(codigoCampeonato, codigoClub, clave, archivo, revision) {
  try {
    const resumen = resumenCampeonato_(buscarCampeonato_(codigoCampeonato));
    const club = comprobarClub_(codigoClub, clave);
    if (!resumen.plazoAbierto) return { ok: false, error: 'El plazo de inscripción de este campeonato está cerrado.' };
    return afiAdjuntar_({ codigo: String(club['CODIGO CLUB']).trim(), nombre: String(club['CLUB']).trim() }, afiliacionAnio_(resumen), archivo, revision === true);
  } catch (e) {
    return { ok: false, error: e.message };
  }
}
