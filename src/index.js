import { calendario } from './ics.js';

export const COLS = ['ajustes', 'jugadoras', 'staff', 'lesiones', 'mediciones', 'sesiones', 'partidos', 'viajes', 'permisos', 'tacticas', 'fases', 'bienestar', 'rutinas', 'fuerza', 'menus', 'hidratacion', 'objetivos'];
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_BODY = 1_500_000, MAX_REC = 400_000;

class Fallo extends Error { constructor(status, msg, extra) { super(msg); this.status = status; this.extra = extra; } }
const json = (d, status = 200) => Response.json(d, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex, nofollow' } });

async function cuerpo(request) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) throw new Fallo(415, 'Se espera JSON');
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) throw new Fallo(413, 'Demasiados datos en un solo envío');
  const reader = request.body?.getReader(); if (!reader) throw new Fallo(400, 'Falta el contenido');
  const partes = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; if (n > MAX_BODY) { await reader.cancel(); throw new Fallo(413, 'Demasiados datos en un solo envío'); } partes.push(value); }
  try { return JSON.parse(await new Blob(partes).text()); } catch { throw new Fallo(400, 'JSON inválido'); }
}
function validar(col, id, data) {
  if (!COLS.includes(col)) throw new Fallo(404, 'Colección desconocida');
  if (!ID.test(id || '')) throw new Fallo(400, 'Identificador inválido');
  if (data === undefined) return;
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Fallo(400, 'El registro debe ser un objeto');
  if (JSON.stringify(data).length > MAX_REC) throw new Fallo(413, 'El registro es demasiado grande');
}
const fila = r => ({ ...JSON.parse(r.data), id: r.id, _v: r.version });
const limpiar = ({ id, _v, ...d }) => d;
const guardarPrevio = (db, op, at, col, id) => db.prepare('INSERT INTO history (col,id,data,op,at) SELECT col,id,data,?,? FROM records WHERE col=? AND id=?').bind(op, at, col, id);
const podar = db => db.prepare('DELETE FROM history WHERE seq <= (SELECT MAX(seq) FROM history) - 5000');

async function todo(db) {
  const { results } = await db.prepare('SELECT col,id,data,version FROM records').all();
  const out = Object.fromEntries(COLS.map(c => [c, []]));
  for (const r of results) out[r.col]?.push(fila(r));
  return out;
}

async function api(request, env, url) {
  const db = env.DB, m = request.method, [, , a, b] = url.pathname.split('/'), at = new Date().toISOString();
  if (m !== 'GET') {
    // Otra página web no puede escribir desde el navegador de quien la visite.
    const o = request.headers.get('Origin');
    if (o && o !== url.origin) throw new Fallo(403, 'Origen no permitido');
  }
  if (m === 'GET' && a === 'todo') return json(await todo(db));
  if (m === 'GET' && a === 'historial') {
    const { results } = await db.prepare("SELECT seq,col,id,op,at,COALESCE(json_extract(data,'$.nombre'),json_extract(data,'$.rival'),json_extract(data,'$.destino'),json_extract(data,'$.tipo'),id) AS nombre FROM history ORDER BY seq DESC LIMIT 100").all();
    return json(results);
  }
  if (m === 'POST' && a === 'restaurar') {
    const { seq } = await cuerpo(request);
    const h = await db.prepare('SELECT * FROM history WHERE seq=?').bind(Number(seq) || 0).first();
    if (!h) throw new Fallo(404, 'Esa versión ya no está');
    await db.batch([guardarPrevio(db, 'editar', at, h.col, h.id),
      db.prepare('INSERT INTO records (col,id,data,version,updated_at) VALUES (?,?,?,1,?) ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=version+1, updated_at=excluded.updated_at').bind(h.col, h.id, h.data, at)]);
    return json({ ok: true });
  }
  // Cada jugadora responde desde su teléfono: se fusiona sin pisar las respuestas de las demás.
  if (m === 'POST' && a === 'control') {
    const { fecha, r } = await cuerpo(request);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha || '') || !r || typeof r !== 'object' || Array.isArray(r)) throw new Fallo(400, 'Control inválido');
    const limpio = {};
    for (const [id, x] of Object.entries(r)) {
      if (!ID.test(id) || !x || typeof x !== 'object') throw new Fallo(400, 'Control inválido');
      const o = limpio[id] = {};
      for (const k of ['cal', 'est', 'fat', 'dol', 'ani', 'hs']) { if (!(k in x)) continue; const v = x[k]; if (v === null || v === '') { o[k] = null; continue; } if (typeof v !== 'number' || (k === 'hs' ? v < 0 || v > 16 : !Number.isInteger(v) || v < 1 || v > 5)) throw new Fallo(400, 'Valor fuera de rango'); o[k] = v; }
      for (const k of ['zona', 'nota']) if (k in x) o[k] = x[k] ? String(x[k]).slice(0, 500) : null;
    }
    const f = await db.prepare("INSERT INTO records (col,id,data,version,updated_at) VALUES ('bienestar',?1,json_patch('{}',?2),1,?3) ON CONFLICT(col,id) DO UPDATE SET data=json_patch(data,?2), version=version+1, updated_at=?3 RETURNING id,data,version").bind(fecha, JSON.stringify({ r: limpio, demo: null }), at).first();
    return json(fila(f));
  }
  if (m === 'POST' && a === 'lote') {
    const { poner = [], borrar = [] } = await cuerpo(request);
    if (!Array.isArray(poner) || !Array.isArray(borrar) || poner.length + borrar.length > 1000) throw new Fallo(400, 'Lote inválido');
    poner.forEach(x => validar(x?.col, x?.id, x?.data ?? null)); borrar.forEach(x => validar(x?.col, x?.id));
    const P = JSON.stringify(poner.map(x => ({ col: x.col, id: x.id, data: JSON.stringify(limpiar(x.data)) }))), B = JSON.stringify(borrar.map(x => ({ col: x.col, id: x.id })));
    const previo = "INSERT INTO history (col,id,data,op,at) SELECT r.col,r.id,r.data,?,? FROM json_each(?) j JOIN records r ON r.col=json_extract(j.value,'$.col') AND r.id=json_extract(j.value,'$.id')";
    await db.batch([
      db.prepare(previo).bind('editar', at, P), db.prepare(previo).bind('borrar', at, B),
      db.prepare("INSERT INTO records (col,id,data,version,updated_at) SELECT json_extract(value,'$.col'),json_extract(value,'$.id'),json_extract(value,'$.data'),1,? FROM json_each(?) WHERE true ON CONFLICT(col,id) DO UPDATE SET data=excluded.data, version=version+1, updated_at=excluded.updated_at").bind(at, P),
      db.prepare("DELETE FROM records WHERE (col,id) IN (SELECT json_extract(value,'$.col'),json_extract(value,'$.id') FROM json_each(?))").bind(B), podar(db)]);
    return json({ ok: true });
  }
  if (m === 'PUT' && a && b) {
    const body = await cuerpo(request); validar(a, b, body);
    const v = Number(body._v || 0), data = JSON.stringify(limpiar(body));
    let r;
    if (v) {
      [, r] = await db.batch([
        db.prepare("INSERT INTO history (col,id,data,op,at) SELECT col,id,data,'editar',? FROM records WHERE col=? AND id=? AND version=?").bind(at, a, b, v),
        db.prepare('UPDATE records SET data=?, version=version+1, updated_at=? WHERE col=? AND id=? AND version=? RETURNING id,data,version').bind(data, at, a, b, v), podar(db)]);
      r = r.results[0];
    } else r = await db.prepare('INSERT INTO records (col,id,data,version,updated_at) VALUES (?,?,?,1,?) ON CONFLICT DO NOTHING RETURNING id,data,version').bind(a, b, data, at).first();
    if (!r) throw new Fallo(409, 'Otra persona cambió este registro mientras lo editabas. Se cargó la versión más reciente; volvé a aplicar tu cambio.');
    return json(fila(r));
  }
  if (m === 'DELETE' && a && b) {
    validar(a, b);
    await db.batch([guardarPrevio(db, 'borrar', at, a, b), db.prepare('DELETE FROM records WHERE col=? AND id=?').bind(a, b)]);
    return json({ ok: true });
  }
  throw new Fallo(404, 'Ruta no encontrada');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname === '/calendario.ics') return new Response(calendario(await todo(env.DB)), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'max-age=900', 'X-Robots-Tag': 'noindex' } });
      if (url.pathname.startsWith('/api/')) return await api(request, env, url);
      return env.ASSETS.fetch(request);
    } catch (e) {
      if (e instanceof Fallo) return json({ error: e.message }, e.status);
      console.error(JSON.stringify({ message: 'error', path: url.pathname, error: String(e) }));
      return json({ error: 'Error del servidor. Probá de nuevo.' }, 500);
    }
  },
};
