// Calendario suscribible: partidos, sesiones, viajes y fases. Nunca incluye salud ni permisos.
const esc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const F = /^\d{4}-\d{2}-\d{2}$/;
const compacto = d => d.replaceAll('-', '');
const mas = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
// Costa Rica es UTC-6 todo el año.
const utc = (d, h, min = 0) => new Date(Date.parse(`${d}T${h}:00-06:00`) + min * 6e4).toISOString().replace(/[-:]|\.\d+/g, '');
const doblar = l => { const o = []; let t = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { o.push(t); t = ' '; n = 1; } t += c; n += b; } o.push(t); return o.join('\r\n'); };
export function calendario(D) {
  const club = D.ajustes[0]?.nombre || 'Dimas Escazú', L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dimas Escazu//App//ES', 'X-WR-CALNAME:' + esc(club)];
  const ev = (id, tit, d, h, min, fin, lugar, nota) => {
    if (!F.test(d || '')) return;
    L.push('BEGIN:VEVENT', `UID:${id}@dimas-escazu`, 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''));
    if (/^\d{2}:\d{2}$/.test(h || '')) L.push('DTSTART:' + utc(d, h), 'DTEND:' + utc(d, h, min));
    else L.push('DTSTART;VALUE=DATE:' + compacto(d), 'DTEND;VALUE=DATE:' + compacto(mas(F.test(fin || '') && fin >= d ? fin : d, 1)));
    L.push('SUMMARY:' + esc(tit)); if (lugar) L.push('LOCATION:' + esc(lugar)); if (nota) L.push('DESCRIPTION:' + esc(nota)); L.push('END:VEVENT');
  };
  for (const p of D.partidos) ev(p.id, p.condicion === 'Visita' ? `${p.rival} vs ${club}` : `${club} vs ${p.rival}`, p.fecha, p.hora, 120, '', p.sede, [p.competicion, p.jornada].filter(Boolean).join(' · '));
  for (const s of D.sesiones) ev(s.id, 'Entrenamiento: ' + (s.tipo || ''), s.fecha, s.hora, Number(s.duracion) || 90, '', s.lugar, s.objetivo);
  for (const v of D.viajes) ev(v.id, 'Viaje: ' + v.destino, v.salida, '', 0, v.regreso, v.hotel, v.transporte);
  for (const f of D.fases) ev(f.id, f.nombre, f.desde, '', 0, f.hasta, '', f.objetivo);
  L.push('END:VCALENDAR'); return L.map(doblar).join('\r\n') + '\r\n';
}
