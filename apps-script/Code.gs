/** Dimas Escazú: conecta esta hoja de Google con la app en Cloudflare. No usa contraseñas. */
const APP_URL = '__URL__';
const HOJAS = {
  jugadoras: ['id', 'nombre', 'dorsal', 'posicion', 'pie', 'nacimiento', 'nacionalidad', 'altura', 'peso', 'contrato', 'situacion', 'notas'],
  partidos: ['id', 'fecha', 'hora', 'rival', 'competicion', 'jornada', 'condicion', 'sede', 'gf', 'gc', 'notas'],
  sesiones: ['id', 'fecha', 'hora', 'tipo', 'duracion', 'lugar', 'objetivo'],
  lesiones: ['id', 'jugadora', 'tipo', 'zona', 'desde', 'fase', 'previsto', 'alta', 'notas'],
  mediciones: ['id', 'jugadora', 'fecha', 'peso', 'grasa', 'musculo', 'v30', 'cmj', 'yoyo', 'valor'],
  viajes: ['id', 'destino', 'salida', 'regreso', 'transporte', 'hotel', 'responsable'],
  permisos: ['id', 'jugadora', 'tipo', 'desde', 'hasta', 'notas'],
  fuerza: ['id', 'jugadora', 'fecha', 'ej', 'kg', 'reps', 'rir', 'notas'],
  hidratacion: ['id', 'jugadora', 'fecha', 'antes', 'despues', 'liquido', 'minutos'],
  objetivos: ['id', 'jugadora', 'area', 'objetivo', 'avance', 'plazo', 'responsable', 'notas'],
  bienestar: ['fecha', 'jugadora', 'hs', 'cal', 'est', 'fat', 'dol', 'ani', 'zona', 'nota'],
  fases: ['id', 'nombre', 'tipo', 'desde', 'hasta', 'objetivo'],
};
const NUMEROS = ['dorsal', 'altura', 'peso'];

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Dimas Escazú')
    .addItem('Traer todo de la app', 'traerTodo')
    .addItem('Enviar cambios de jugadoras', 'enviarJugadoras')
    .addItem('Actualizar solo cada día', 'activarDiario')
    .addToUi();
}
function pedir_(ruta, metodo, cuerpo) {
  const o = { method: metodo || 'get', muteHttpExceptions: true };
  if (cuerpo) { o.contentType = 'application/json'; o.payload = JSON.stringify(cuerpo); }
  const r = UrlFetchApp.fetch(APP_URL + '/api/' + ruta, o), t = r.getContentText();
  if (r.getResponseCode() >= 300) throw new Error('La app respondió ' + r.getResponseCode() + ': ' + t.slice(0, 200));
  return JSON.parse(t);
}
/** Reemplaza el contenido de las pestañas con los datos de la app. */
function traerTodo() {
  const datos = pedir_('todo'), libro = SpreadsheetApp.getActive(), nombres = {};
  datos.jugadoras.forEach(function (j) { nombres[j.id] = j.nombre; });
  // Bienestar guarda un registro por día: aquí se abre en una fila por jugadora.
  datos.bienestar = datos.bienestar.reduce(function (a, d) {
    return a.concat(Object.keys(d.r || {}).map(function (j) { return Object.assign({ fecha: d.id, jugadora: j }, d.r[j]); }));
  }, []);
  Object.keys(HOJAS).forEach(function (col) {
    const cols = HOJAS[col], hoja = libro.getSheetByName(col) || libro.insertSheet(col);
    const filas = datos[col].map(function (r) {
      return cols.map(function (c) { const v = c === 'jugadora' ? (nombres[r[c]] || r[c]) : r[c]; return v === undefined || v === null ? '' : String(v); });
    });
    hoja.clearContents();
    // Formato texto: evita que Sheets altere fechas o ejecute fórmulas.
    hoja.getRange(1, 1, filas.length + 1, cols.length).setNumberFormat('@').setValues([cols].concat(filas));
    hoja.setFrozenRows(1); hoja.getRange(1, 1, 1, cols.length).setFontWeight('bold');
  });
}
/** Envía solo las filas de "jugadoras" que cambiaron. Una fila sin id crea una jugadora. No elimina. */
function enviarJugadoras() {
  const hoja = SpreadsheetApp.getActive().getSheetByName('jugadoras');
  if (!hoja) throw new Error('Primero usá "Traer todo de la app".');
  const v = hoja.getDataRange().getValues(), cab = v.shift().map(String), actuales = {}, zona = Session.getScriptTimeZone();
  pedir_('todo').jugadoras.forEach(function (j) { actuales[j.id] = j; });
  let n = 0;
  v.forEach(function (fila, i) {
    const f = {};
    cab.forEach(function (c, k) {
      if (HOJAS.jugadoras.indexOf(c) < 0) return;
      let x = fila[k]; x = x instanceof Date ? Utilities.formatDate(x, zona, 'yyyy-MM-dd') : String(x).trim();
      f[c] = NUMEROS.indexOf(c) >= 0 && x !== '' ? Number(x.replace(',', '.')) : x;
      if (typeof f[c] === 'number' && isNaN(f[c])) throw new Error('Fila ' + (i + 2) + ': ' + c + ' debe ser un número.');
    });
    if (!f.nombre) return;
    const id = f.id || Utilities.getUuid(), antes = actuales[id];
    if (f.id && !antes) return; // ya fue eliminada en la app
    delete f.id;
    const cambio = Object.keys(f).some(function (k) { return String((antes || {})[k] === undefined || (antes || {})[k] === null ? '' : antes[k]) !== String(f[k]); });
    if (!cambio) return;
    const nuevo = Object.assign({}, antes, f); delete nuevo.demo;
    pedir_('jugadoras/' + id, 'put', nuevo); n++;
    if (!antes) hoja.getRange(i + 2, cab.indexOf('id') + 1).setValue(id);
  });
  SpreadsheetApp.getActive().toast(n + ' jugadoras actualizadas en la app');
}
function activarDiario() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'traerTodo') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('traerTodo').timeBased().everyDays(1).atHour(5).create();
  SpreadsheetApp.getActive().toast('La hoja se actualizará cada mañana');
}
