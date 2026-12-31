import { S, J, $, $$, h, plantel, guardar, api, cargar, aviso } from './app.js';
import { FORM, POS, POSN, crearSlots, encaja, estado } from './core.js';
const FASES = { base: 'Parado inicial', ataque: 'Con balón', defensa: 'Sin balón' };
const corto = n => { const p = n.trim().split(/\s+/); return p.length > 1 ? p[0][0] + '. ' + p[1] : p[0]; };
export function campoSVG(t, fase, D, sel = -1, fecha) {
  const l = 'fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"';
  return `<svg viewBox="0 0 680 1000" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Cancha con el parado ${h(t.formacion || '')}"><defs><marker id="pt" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ffe08a"/></marker></defs>${Array.from({ length: 10 }, (_, i) => `<rect y="${i * 100}" width="680" height="100" fill="${i % 2 ? '#2f7d43' : '#35874a'}"/>`).join('')}<g ${l}><rect x="12" y="12" width="656" height="976"/><path d="M12 500H668"/><circle cx="340" cy="500" r="88"/><rect x="140" y="12" width="400" height="152"/><rect x="250" y="12" width="180" height="54"/><path d="M268 164a88 88 0 0 0 144 0"/><rect x="140" y="836" width="400" height="152"/><rect x="250" y="934" width="180" height="54"/><path d="M268 836a88 88 0 0 1 144 0"/></g>
  <g id="flechas">${(t.flechas?.[fase] || []).map(f => `<line x1="${+f[0] * 6.8}" y1="${+f[1] * 10}" x2="${+f[2] * 6.8}" y2="${+f[3] * 10}" stroke="#ffe08a" stroke-width="7" stroke-dasharray="16 9" marker-end="url(#pt)"/>`).join('')}</g>
  ${(t.slots || []).map((s, i) => { const j = D.jugadoras.find(x => x.id === s.pid), no = j && estado(D, j.id, fecha).no, [x, y] = s[fase] || s.base; return `<g class="ficha-j" data-slot="${i}" style="transform:translate(${+x * 6.8}px,${+y * 10}px)"><circle r="38" fill="${s.pos === 'POR' ? '#f2b632' : '#fff'}" stroke="${i === sel ? '#ffe08a' : no ? '#d33a2f' : '#0f2f1a'}" stroke-width="${i === sel || no ? 8 : 3}"/><text text-anchor="middle" y="11" font-family="Barlow Condensed,sans-serif" font-weight="700" font-size="34" fill="#17191c">${h(j ? j.dorsal || '–' : s.pos)}</text><text text-anchor="middle" y="66" font-family="Barlow,sans-serif" font-weight="600" font-size="25" fill="#fff" stroke="#1d4f2b" stroke-width="6" paint-order="stroke">${h(j ? corto(j.nombre) : 'Vacante')}</text></g>`; }).join('')}</svg>`;
}
let t = null, fase = 'base', sel = -1, sucio = false, flecha = false;
const clon = x => structuredClone(x);
const nueva = () => ({ nombre: 'Parado nuevo', formacion: '4-3-3', slots: crearSlots('4-3-3'), flechas: {}, notas: '' });
export const vistaTactica = {
  sucio: () => sucio, soltar() { t = null; sucio = false; sel = -1; flecha = false; },
  html(id) {
    if (!t) t = clon(S.tacticas.find(x => x.id === id) || S.tacticas[0] || nueva());
    const s = t.slots[sel], puestas = new Set(t.slots.map(x => x.pid)), libres = plantel().filter(j => !puestas.has(j.id));
    const av = t.slots.flatMap(x => { const j = J(x.pid); if (!j) return []; const e = estado(S, j.id), o = []; if (e.no) o.push(`${j.nombre}: ${e.t.toLowerCase()} hoy`); if (!encaja(j, x.pos)) o.push(`${j.nombre} no tiene registrada la posición ${x.pos}`); return o; });
    const cand = s ? plantel().sort((a, b) => encaja(b, s.pos) - encaja(a, s.pos)) : [];
    return `<div class="cab"><div><h1>Pizarra táctica</h1><p>Arrastrá a las jugadoras. Tocá una para cambiarla.</p></div><div class="fila"><button data-t="nueva">Nuevo</button><button data-t="copia">Duplicar</button><button data-t="imprimir">Imprimir o PDF</button><button class="pri" data-t="guardar">${sucio ? 'Guardar cambios' : 'Guardar'}</button></div></div>
    <div class="tac"><div><div class="fila noimp" style="margin-bottom:10px">${Object.entries(FASES).map(([k, l]) => `<button data-fase="${k}" aria-pressed="${k === fase}">${l}</button>`).join('')}<button data-t="flecha" aria-pressed="${flecha}">Dibujar flechas</button>${t.flechas?.[fase]?.length ? '<button data-t="borraf">Quitar última flecha</button>' : ''}</div><div class="campo" id="campo">${campoSVG(t, fase, S, sel)}</div></div>
    <aside><div class="noimp"><label for="t-cual">Parado guardado</label><select id="t-cual">${t._v ? '' : '<option>Sin guardar</option>'}${S.tacticas.map(x => `<option value="${h(x.id)}"${x.id === t.id ? ' selected' : ''}>${h(x.nombre)}</option>`).join('')}</select><br><br></div><label for="t-nom">Nombre</label><input id="t-nom" value="${h(t.nombre)}"><br><br><label for="t-for">Formación</label><select id="t-for">${Object.keys(FORM).map(f => `<option${f === t.formacion ? ' selected' : ''}>${f}</option>`).join('')}</select><br><br>
    ${s ? `<section class="sec noimp"><h2>${POSN[s.pos] || h(s.pos)}</h2><br><label for="t-jug">Jugadora</label><select id="t-jug"><option value="">Vacante</option>${cand.map(j => `<option value="${h(j.id)}"${j.id === s.pid ? ' selected' : ''}>${h(j.nombre)} (${h([j.posicion, ...(j.otras || [])].join(', '))})${estado(S, j.id).no ? ' · ' + h(estado(S, j.id).t) : ''}</option>`).join('')}</select><br><br><label for="t-pos">Posición</label><select id="t-pos">${POS.map(p => `<option value="${p}"${p === s.pos ? ' selected' : ''}>${POSN[p]}</option>`).join('')}</select><br><br><label for="t-rol">Rol e instrucciones</label><textarea id="t-rol">${h(s.rol)}</textarea></section>` : ''}
    ${av.length ? `<div class="aviso"><b>Revisar</b><br>${av.map(h).join('<br>')}</div>` : ''}<label for="t-not">Instrucciones del equipo</label><textarea id="t-not" style="min-height:130px">${h(t.notas)}</textarea><br><br><h3>Banca (${libres.length})</h3><p>${libres.map(j => `${h(j.dorsal || '')} ${h(j.nombre)} <small>${h(j.posicion || '')}</small>`).join('<br>')}</p>${t._v ? '<br><button class="mal noimp" data-t="borrar">Eliminar parado</button>' : ''}</aside></div>`;
  },
  on(pintar) {
    const marca = () => { sucio = true; const b = $('[data-t=guardar]'); if (b) b.textContent = 'Guardar cambios'; }, re = () => { sucio = true; pintar(); };
    const puede = () => !sucio || confirm('Hay cambios sin guardar. ¿Descartarlos?');
    $$('[data-fase]').forEach(b => b.onclick = () => { fase = b.dataset.fase; $$('[data-slot]').forEach((g, i) => { const [x, y] = t.slots[i][fase]; g.style.transform = `translate(${x * 6.8}px,${y * 10}px)`; }); setTimeout(pintar, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 460); });
    $('#t-cual').onchange = e => { if (!puede()) return pintar(); const x = S.tacticas.find(k => k.id === e.target.value); t = clon(x); sel = -1; sucio = false; pintar(); };
    $('#t-nom').oninput = e => { t.nombre = e.target.value; marca(); }; $('#t-not').oninput = e => { t.notas = e.target.value; marca(); };
    $('#t-for').onchange = e => { t.formacion = e.target.value; t.slots = crearSlots(t.formacion, t.slots); sel = -1; re(); };
    if ($('#t-jug')) { $('#t-jug').onchange = e => { const v = e.target.value, o = t.slots.find(x => x.pid === v && v); if (o) o.pid = t.slots[sel].pid; t.slots[sel].pid = v; re(); }; $('#t-pos').onchange = e => { t.slots[sel].pos = e.target.value; re(); }; $('#t-rol').oninput = e => { t.slots[sel].rol = e.target.value; marca(); }; }
    const A = {
      nueva() { if (puede()) { t = nueva(); sel = -1; re(); } }, copia() { const { id, _v, demo, ...r } = t; t = { ...r, nombre: t.nombre + ' (copia)' }; re(); }, imprimir: () => print(),
      flecha() { flecha = !flecha; pintar(); }, borraf() { t.flechas[fase].pop(); re(); },
      async guardar() { if (!t.nombre.trim()) return aviso('Ponele un nombre al parado.'); const id = t.id; try { t = clon(await guardar('tacticas', t)); sucio = false; pintar(); aviso('Parado guardado'); } catch (e) { if (id) { const n = S.tacticas.find(x => x.id === id); if (n) t._v = n._v; } aviso(e.message); } },
      async borrar() { if (!confirm('¿Eliminar este parado? Podés recuperarlo en Datos.')) return; try { await api('tacticas/' + t.id, 'DELETE'); await cargar(); vistaTactica.soltar(); pintar(); } catch (e) { aviso(e.message); } } };
    $$('[data-t]').forEach(b => b.onclick = () => A[b.dataset.t]());
    const svg = $('#campo svg'), pt = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [Math.min(97, Math.max(3, p.x / 6.8)), Math.min(97, Math.max(3, p.y / 10))].map(v => Math.round(v * 10) / 10); };
    svg.onpointerdown = e => {
      const p0 = pt(e), g = e.target.closest('[data-slot]'); svg.setPointerCapture(e.pointerId); let movio = false, fin = p0;
      if (!flecha && !g) return; let ln;
      if (flecha) { ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'); for (const [k, v] of Object.entries({ x1: p0[0] * 6.8, y1: p0[1] * 10, x2: p0[0] * 6.8, y2: p0[1] * 10, stroke: '#ffe08a', 'stroke-width': 7, 'marker-end': 'url(#pt)' })) ln.setAttribute(k, v); $('#flechas').append(ln); }
      svg.onpointermove = m => { const p = pt(m); if (Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 1.2) movio = true; if (!movio) return; fin = p; if (ln) { ln.setAttribute('x2', p[0] * 6.8); ln.setAttribute('y2', p[1] * 10); } else { g.classList.add('mov'); g.style.transform = `translate(${p[0] * 6.8}px,${p[1] * 10}px)`; } };
      svg.onpointerup = svg.onpointercancel = () => { svg.onpointermove = svg.onpointerup = svg.onpointercancel = null; if (ln) { if (!movio) return ln.remove(); (t.flechas ||= {})[fase] = [...(t.flechas[fase] || []), [...p0, ...fin]]; return re(); } const i = +g.dataset.slot; if (movio) { t.slots[i][fase] = fin; sucio = true; } sel = i; pintar(); };
    };
  },
};
