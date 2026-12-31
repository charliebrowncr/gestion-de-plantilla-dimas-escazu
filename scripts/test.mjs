// Uso: npm run dev (en otra terminal) y npm test
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import vm from 'node:vm'; import * as C from '../public/core.js';
const B = process.env.URL_APP || 'http://localhost:8787', call = async (r, method = 'GET', body, hd = {}) => { const x = await fetch(B + '/api/' + r, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...hd }, body: body && JSON.stringify(body) }); return [x.status, await x.json()]; };
let n = 0; const t = async (nom, f) => { await f(); n++; console.log('ok', nom); };
await t('formaciones de 11', () => { for (const f in C.FORM) { const s = C.crearSlots(f); assert.equal(s.length, 11, f); for (const x of s) for (const k of ['base', 'ataque', 'defensa']) assert(x[k].every(v => v >= 3 && v <= 97), f); } });
await t('edad y fechas', () => { assert.equal(C.edad('2000-06-15', '2026-06-14'), 25); assert.equal(C.edad('2000-06-15', '2026-06-15'), 26); assert.equal(C.mas('2026-12-31', 1), '2027-01-01'); });
await t('estado de jugadora', () => { const S = { lesiones: [{ jugadora: 'a', desde: '2026-01-01', alta: '2026-01-10', fase: 'Tratamiento' }], permisos: [{ jugadora: 'a', desde: '2026-01-10', hasta: '2026-01-12', tipo: 'Vacaciones' }] }; assert.equal(C.estado(S, 'a', '2026-01-09').t, 'Lesionada'); assert.equal(C.estado(S, 'a', '2026-01-10').t, 'Vacaciones'); assert.equal(C.estado(S, 'a', '2026-01-13').t, 'Disponible'); });
await t('carga aguda y crónica', () => { const S = { sesiones: ['2026-01-01', '2026-01-08', '2026-01-15', '2026-01-22', '2026-01-28'].map(fecha => ({ fecha, duracion: 60, asist: { a: { rpe: 5 } } })) }; const c = C.carga(S, 'a', '2026-01-28'); assert.equal(c.aguda, 600); assert.equal(c.cronica, 375); assert.equal(c.ratio, 1.6); });
await t('importar plantilla', () => { const r = C.leerPlantilla('Nombre;Dorsal;Posición;Fecha de nacimiento;Estatura;Pie\n"Ana; Ruiz";9;dc;3/4/2001;1,68;izquierda\nEva;x;zzz;31/2/2001;170;d'); assert.deepEqual(r.filas[0], { nombre: 'Ana; Ruiz', dorsal: 9, posicion: 'DC', nacimiento: '2001-04-03', altura: 168, pie: 'Izquierdo' }); assert.equal(r.errores.length, 3); });
await t('crear, editar, conflicto, borrar, restaurar', async () => {
  let [s, r] = await call('staff/test-1', 'PUT', { nombre: 'Uno', cargo: 'x' }); assert.equal(s, 200); assert.equal(r._v, 1);
  [s, r] = await call('staff/test-1', 'PUT', { ...r, nombre: 'Dos' }); assert.equal(r._v, 2);
  [s] = await call('staff/test-1', 'PUT', { nombre: 'Viejo', _v: 1 }); assert.equal(s, 409);
  [s] = await call('staff/test-1', 'DELETE'); assert.equal(s, 200);
  let [, hist] = await call('historial'); assert.equal(hist[0].op, 'borrar'); assert.equal(hist[0].nombre, 'Dos');
  await call('restaurar', 'POST', { seq: hist[0].seq }); let [, d] = await call('todo'); assert.equal(d.staff.find(x => x.id === 'test-1').nombre, 'Dos');
  await call('lote', 'POST', { borrar: [{ col: 'staff', id: 'test-1' }] }); [, d] = await call('todo'); assert(!d.staff.some(x => x.id === 'test-1'));
});
await t('rechazos', async () => { assert.equal((await call('staff/x1', 'PUT', { a: 1 }, { Origin: 'https://otro.example' }))[0], 403); assert.equal((await call('nada/x1', 'PUT', { a: 1 }))[0], 404); assert.equal((await call('staff/x1', 'PUT', []))[0], 400); assert.equal((await call('lote', 'POST', { poner: [null] }))[0], 404); });
await t('calendario sin salud', async () => { const x = await (await fetch(B + '/calendario.ics')).text(); assert(x.includes('BEGIN:VEVENT') && x.includes('\r\n')); assert(!/isquio|rodilla|Vacaciones/i.test(x)); assert(x.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); });
await t('bóveda y zip', async () => { const [, d] = await call('todo'), f = C.boveda(d); assert.equal(new Set(f.map(x => x[0].toLowerCase())).size, f.length); assert((await C.zip(f).arrayBuffer()).byteLength > 1000); });
await t('Apps Script (simulado)', async () => {
  const [, d] = await call('todo'), hojas = {}, env = []; if (!d.jugadoras.length) return;
  const hoja = () => { const g = { v: [], clearContents() { g.v = []; }, setFrozenRows() { }, getRange: (r, c) => { const x = { setNumberFormat: () => x, setFontWeight: () => x, setValues: v => { g.v = v.map(a => [...a]); return x; }, setValue: v => { g.v[r - 1][c - 1] = v; } }; return x; }, getDataRange: () => ({ getValues: () => g.v.map(a => [...a]) }) }; return g; };
  const libro = { getSheetByName: k => hojas[k], insertSheet: k => hojas[k] = hoja(), toast() { } };
  const cx = vm.createContext({ SpreadsheetApp: { getActive: () => libro }, Session: { getScriptTimeZone: () => 'x' }, Utilities: { getUuid: () => 'nuevo-1' }, UrlFetchApp: { fetch: (u, o) => { if (o.method === 'put') env.push([u, JSON.parse(o.payload)]); return { getResponseCode: () => 200, getContentText: () => JSON.stringify(d) }; } } });
  vm.runInContext(readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8') + ';traerTodo();enviarJugadoras()', cx); assert.equal(env.length, 0, 'sin cambios no envía');
  const v = hojas.jugadoras.v; v[1][v[0].indexOf('altura')] = '180'; v.push(v[0].map(c => c === 'nombre' ? 'Nueva' : '')); vm.runInContext('enviarJugadoras()', cx);
  assert.equal(env.length, 2); assert.equal(env[0][1].altura, 180); assert(env[0][1]._v && env[0][1].posicion); assert.equal(v.at(-1)[0], 'nuevo-1');
});
console.log(n, 'pruebas pasaron');
