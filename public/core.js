// Lógica pura: fechas, estados, estadísticas, formaciones y exportación. Se prueba con `npm test`.
export const POS = ['POR', 'LD', 'DFC', 'LI', 'MCD', 'MC', 'MCO', 'ED', 'EI', 'SD', 'DC'];
export const POSN = { POR: 'Portera', LD: 'Lateral derecha', DFC: 'Defensa central', LI: 'Lateral izquierda', MCD: 'Mediocentro defensiva', MC: 'Mediocentro', MCO: 'Mediapunta', ED: 'Extremo derecha', EI: 'Extremo izquierda', SD: 'Segunda delantera', DC: 'Delantera centro' };
export const ATR = [['tecnica', 'Técnica'], ['tactica', 'Táctica'], ['velocidad', 'Velocidad'], ['fuerza', 'Fuerza'], ['resistencia', 'Resistencia'], ['mental', 'Mental']];
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date());
const ms = d => Date.parse(d + 'T00:00:00Z');
export const mas = (d, n) => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10);
export const dias = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const edad = (n, h = hoy()) => n ? +h.slice(0, 4) - +n.slice(0, 4) - (h.slice(5) < n.slice(5) ? 1 : 0) : '';
export const fmt = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => d ? new Intl.DateTimeFormat('es-CR', { ...o, timeZone: 'UTC' }).format(new Date(ms(d))) : '';
const dentro = (x, d) => x.desde && x.desde <= d && (!x.hasta || x.hasta >= d);

export const lesionActiva = (S, id, d = hoy()) => S.lesiones.find(l => l.jugadora === id && l.desde <= d && (!l.alta || l.alta > d));
export function estado(S, id, d = hoy()) {
  const l = lesionActiva(S, id, d);
  if (l) return l.fase === 'Readaptación' || l.fase === 'Entreno parcial' ? { t: l.fase, c: 'warn', no: true } : { t: 'Lesionada', c: 'mal', no: true };
  const p = S.permisos.find(p => p.jugadora === id && dentro(p, d));
  return p ? { t: p.tipo, c: 'info', no: true } : { t: 'Disponible', c: 'ok', no: false };
}
export function stats(S, id) {
  const r = { pj: 0, tit: 0, min: 0, g: 0, a: 0, am: 0, ro: 0, nota: null }; let n = 0, s = 0;
  for (const p of S.partidos) {
    const x = p.stats?.[id]; if (!x) continue; const m = +x.min || 0;
    if (m) r.pj++; if (x.rol === 'Titular') r.tit++; r.min += m;
    for (const k of ['g', 'a', 'am', 'ro']) r[k] += +x[k] || 0;
    if (+x.nota) { s += +x.nota; n++; }
  }
  if (n) r.nota = s / n; return r;
}
export const jugado = p => p.gf !== '' && p.gf != null && p.gc !== '' && p.gc != null;
export function balance(ps) { const r = { pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0 }; for (const p of ps.filter(jugado)) { r.pj++; r.gf += +p.gf; r.gc += +p.gc; +p.gf > +p.gc ? r.g++ : +p.gf < +p.gc ? r.p++ : r.e++; } return r; }
// Carga = minutos × esfuerzo percibido (RPE 0–10).
export function carga(S, id, d = hoy()) {
  const x = S.sesiones.filter(s => s.fecha <= d && +s.asist?.[id]?.rpe > 0).map(s => ({ f: s.fecha, c: (+s.duracion || 0) * +s.asist[id].rpe }));
  const suma = n => x.filter(k => dias(k.f, d) < n).reduce((a, k) => a + k.c, 0);
  const aguda = suma(7), cronica = suma(28) / 4, primera = x.map(k => k.f).sort()[0];
  const semanas = Array.from({ length: 6 }, (_, i) => { const fin = mas(d, -7 * (5 - i)), ini = mas(fin, -6); return { x: ini, y: x.filter(k => k.f >= ini && k.f <= fin).reduce((a, k) => a + k.c, 0) }; });
  return { aguda, cronica, semanas, ratio: primera && dias(primera, d) >= 21 && cronica ? aguda / cronica : null };
}
export const fasePos = (S, d) => S.fases.filter(f => dentro(f, d));

const L = (y, ...p) => p.map((q, i) => [q, p.length === 1 ? 50 : 50 + (i / (p.length - 1) - .5) * ({ 2: 34, 3: 52, 4: 74, 5: 82 }[p.length]), y]);
const D4 = L(74, 'LI', 'DFC', 'DFC', 'LD'), G = L(91, 'POR');
export const FORM = {
  '4-3-3': [G, D4, L(56, 'MC'), L(47, 'MC', 'MCO').map((a, i) => [i ? 'MC' : 'MC', i ? 70 : 30, 47]), L(24, 'EI', 'DC', 'ED')],
  '4-2-3-1': [G, D4, L(57, 'MCD', 'MCD'), L(38, 'EI', 'MCO', 'ED'), L(20, 'DC')],
  '4-4-2': [G, D4, L(49, 'EI', 'MC', 'MC', 'ED'), L(24, 'DC', 'DC')],
  '4-1-4-1': [G, D4, L(60, 'MCD'), L(43, 'EI', 'MC', 'MC', 'ED'), L(21, 'DC')],
  '4-4-2 rombo': [G, D4, L(60, 'MCD'), L(48, 'MC', 'MC').map((a, i) => [a[0], i ? 74 : 26, 48]), L(36, 'MCO'), L(20, 'DC', 'DC')],
  '3-5-2': [G, L(75, 'DFC', 'DFC', 'DFC'), L(50, 'LI', 'MC', 'MCD', 'MC', 'LD'), L(23, 'SD', 'DC')],
  '3-4-3': [G, L(75, 'DFC', 'DFC', 'DFC'), L(50, 'LI', 'MC', 'MC', 'LD'), L(24, 'EI', 'DC', 'ED')],
  '5-3-2': [G, L(74, 'LI', 'DFC', 'DFC', 'DFC', 'LD'), L(50, 'MC', 'MCD', 'MC'), L(24, 'DC', 'DC')],
  '5-4-1': [G, L(74, 'LI', 'DFC', 'DFC', 'DFC', 'LD'), L(50, 'EI', 'MC', 'MC', 'ED'), L(24, 'DC')],
};
const lim = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)) * 10) / 10;
export function crearSlots(f, previos = []) {
  return FORM[f].flat().map(([pos, x, y], i) => {
    const lat = ['LD', 'LI'].includes(pos), gk = pos === 'POR';
    return { pos, pid: previos[i]?.pid || '', rol: previos[i]?.rol || '', base: [lim(x, 6, 94), y],
      ataque: gk ? [50, 82] : [lim(lat ? 50 + (x - 50) * 1.15 : x, 6, 94), lim(y - (lat ? 26 : 13), 9, 90)],
      defensa: gk ? [50, 94] : [lim(50 + (x - 50) * .78, 6, 94), lim(y * .6 + 38, 9, 86)] };
  });
}
export const encaja = (j, pos) => !j ? 0 : j.posicion === pos ? 2 : (j.otras || []).includes(pos) ? 1 : 0;

// ---- ZIP sin compresión y bóveda de Obsidian ----
const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function zip(files) {
  const E = new TextEncoder(), out = [], cen = []; let off = 0;
  for (const [name, text] of files) {
    const n = E.encode(name), d = E.encode(text), h = new DataView(new ArrayBuffer(26));
    h.setUint16(0, 20, true); h.setUint16(2, 0x800, true); h.setUint16(8, 0x5c21, true); h.setUint32(10, crc(d), true); h.setUint32(14, d.length, true); h.setUint32(18, d.length, true); h.setUint16(22, n.length, true);
    const c = new Uint8Array(46); c.set([80, 75, 1, 2, 20, 0]); c.set(new Uint8Array(h.buffer), 6); new DataView(c.buffer).setUint32(42, off, true);
    out.push(new Uint8Array([80, 75, 3, 4]), new Uint8Array(h.buffer), n, d); cen.push(c, n); off += 30 + n.length + d.length;
  }
  const size = cen.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...out, ...cen, e.buffer], { type: 'application/zip' });
}
export function boveda(S) {
  const F = [], usados = new Set(), H = hoy();
  const nom = s => { const b = String(s || 'Sin nombre').replace(/[\\/:*?"<>|#^[\]\r\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'Sin nombre'; let n = b, i = 2; while (usados.has(n.toLowerCase())) n = `${b} ${i++}`; usados.add(n.toLowerCase()); return n; };
  const fm = o => '---\n' + Object.entries(o).filter(([, v]) => v !== '' && v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n') + '\n---\n\n';
  const J = Object.fromEntries(S.jugadoras.map(j => [j.id, nom(j.nombre)])), lk = id => J[id] ? `[[${J[id]}]]` : 'Sin asignar';
  const PT = Object.fromEntries(S.partidos.map(p => [p.id, nom(`${p.fecha} ${p.rival}`)]));
  for (const j of S.jugadoras) {
    const s = stats(S, j.id), le = S.lesiones.filter(l => l.jugadora === j.id), me = S.mediciones.filter(m => m.jugadora === j.id).sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    F.push([`Jugadoras/${J[j.id]}.md`, fm({ tags: ['jugadora'], dorsal: j.dorsal, posicion: j.posicion, otras: j.otras, nacimiento: j.nacimiento, edad: edad(j.nacimiento), altura_cm: j.altura, peso_kg: j.peso, pie: j.pie, nacionalidad: j.nacionalidad, contrato: j.contrato, estado: estado(S, j.id).t }) +
      `# ${j.nombre}\n\n${j.notas || ''}\n\n## Temporada\n${s.pj} partidos, ${s.min} minutos, ${s.g} goles, ${s.a} asistencias\n\n## Partidos\n${S.partidos.filter(p => p.stats?.[j.id]).map(p => `- [[${PT[p.id]}]]`).join('\n')}\n\n## Lesiones\n${le.map(l => `- ${l.desde}: ${l.tipo} (${l.zona || 'zona sin indicar'}), ${l.alta ? 'alta ' + l.alta : l.fase}`).join('\n')}\n\n## Evolución\n${me.length ? '| Fecha | Peso | Grasa % | 30 m | CMJ |\n|---|---|---|---|---|\n' + me.map(m => `| ${m.fecha} | ${m.peso ?? ''} | ${m.grasa ?? ''} | ${m.v30 ?? ''} | ${m.cmj ?? ''} |`).join('\n') : ''}\n`]);
  }
  for (const p of S.partidos) F.push([`Partidos/${PT[p.id]}.md`, fm({ tags: ['partido'], fecha: p.fecha, rival: p.rival, competicion: p.competicion, condicion: p.condicion, marcador: jugado(p) ? `${p.gf}-${p.gc}` : '' }) + `# vs ${p.rival}\n\n${p.plan || ''}\n\n${p.notas || ''}\n\n## Convocatoria\n${Object.entries(p.stats || {}).map(([k, v]) => `- ${lk(k)}: ${v.rol || ''}, ${v.min || 0} min`).join('\n')}\n`]);
  for (const t of S.tacticas) F.push([`Tácticas/${nom(t.nombre)}.md`, fm({ tags: ['tactica'], formacion: t.formacion }) + `# ${t.nombre}\n\n${t.notas || ''}\n\n${(t.slots || []).map(s => `- **${s.pos}** ${lk(s.pid)}${s.rol ? ': ' + s.rol : ''}`).join('\n')}\n`]);
  for (const v of S.viajes) F.push([`Viajes/${nom(`${v.salida} ${v.destino}`)}.md`, fm({ tags: ['viaje'], salida: v.salida, regreso: v.regreso, transporte: v.transporte, hotel: v.hotel }) + `# ${v.destino}\n\n${v.itinerario || ''}\n\n## Delegación\n${(v.delegacion || []).map(i => '- ' + lk(i)).join('\n')}\n`]);
  F.push(['Inicio.md', `# ${S.ajustes[0]?.nombre || 'Dimas Escazú'}\n\nExportado el ${H}.\n\n## Temporada\n${[...S.fases].sort((a, b) => a.desde < b.desde ? -1 : 1).map(f => `- ${f.desde} a ${f.hasta || '?'}: ${f.nombre}`).join('\n')}\n\n## Plantilla\n${S.jugadoras.map(j => '- ' + lk(j.id)).join('\n')}\n`]);
  return F;
}
export function csv(txt) {
  const sep = ['\t', ';', ','].find(s => txt.split('\n')[0].includes(s)) || ',', R = []; let r = [], c = '', q = false;
  for (let i = 0; i < txt.length; i++) { const k = txt[i]; if (q) { if (k === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += k; } else if (k === '"' && !c) q = true; else if (k === sep) { r.push(c.trim()); c = ''; } else if (k === '\n') { r.push(c.trim()); R.push(r); r = []; c = ''; } else if (k !== '\r') c += k; }
  r.push(c.trim()); R.push(r); return R.filter(r => r.some(Boolean));
}
const sinT = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const CAMPO = [['dorsal', /^(dorsal|numero|n|#|no\.?)$/], ['nombre', /nombre|jugador/], ['posicion', /^pos/], ['nacimiento', /nacim/], ['altura', /altura|estatura/], ['peso', /peso/], ['pie', /pie|perfil/], ['nacionalidad', /nacionalidad|pais/], ['contrato', /contrato/]];
export function leerPlantilla(txt) {
  const R = csv(txt); if (R.length < 2) return { error: 'Incluí la fila de títulos y al menos una jugadora.' };
  const cols = R[0].map(h => CAMPO.find(([, re]) => re.test(sinT(h)))?.[0]); if (!cols.includes('nombre')) return { error: 'Falta la columna "nombre" en la primera fila.' };
  const errores = [], filas = [];
  R.slice(1).forEach((r, i) => {
    const j = {}; cols.forEach((c, k) => { if (c && r[k]) j[c] = r[k]; }); const mal = m => errores.push(`Fila ${i + 2}: ${m}`);
    if (!j.nombre) return mal('sin nombre, omitida');
    for (const k of ['nacimiento', 'contrato']) if (j[k]) { const m = j[k].match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/); if (m) j[k] = `${m[3]}-${m[2].padStart(2, 0)}-${m[1].padStart(2, 0)}`; const t = Date.parse(j[k] + 'T00:00:00Z'); if (!/^\d{4}-\d\d-\d\d$/.test(j[k]) || isNaN(t) || new Date(t).toISOString().slice(0, 10) !== j[k]) { mal(`fecha "${j[k]}" no válida`); delete j[k]; } }
    for (const k of ['dorsal', 'altura', 'peso']) if (j[k]) { let n = parseFloat(j[k].replace(',', '.')); if (k === 'altura' && n < 3) n = Math.round(n * 100); if (isNaN(n)) { mal(`${k} no es un número`); delete j[k]; } else j[k] = n; }
    if (j.posicion) { const p = POS.find(p => p === j.posicion.toUpperCase() || sinT(POSN[p]) === sinT(j.posicion)); if (p) j.posicion = p; else { mal(`posición "${j.posicion}" no reconocida`); delete j.posicion; } }
    if (j.pie) j.pie = { d: 'Derecho', i: 'Izquierdo', a: 'Ambos' }[sinT(j.pie)[0]] || '';
    filas.push(j);
  });
  return { filas, errores };
}
