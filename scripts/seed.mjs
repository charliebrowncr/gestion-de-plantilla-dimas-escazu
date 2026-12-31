// Genera los datos iniciales. Jugadoras ficticias (demo:true); fases y dos resultados son reales.
import { writeFileSync } from 'node:fs'; import { crearSlots, mas } from '../public/core.js';
const O = [], p = (col, id, data, demo = true) => O.push({ col, id, data: demo ? { ...data, demo: true } : data });
let s = 7; const R = (a, b, d = 0) => { s = (s * 16807) % 2147483647; return +(a + s / 2147483647 * (b - a)).toFixed(d); };
const N = `Valeria Montero Ejemplo|1|POR||171|Derecho
Renata Solano Ejemplo|13|POR||174|Derecho
Camila Ureña Ejemplo|2|LD|DFC,ED|163|Derecho
Lucía Barrantes Ejemplo|4|DFC|MCD|172|Derecho
Abril Quirós Ejemplo|5|DFC||170|Izquierdo
Mariana Céspedes Ejemplo|3|LI|EI|162|Izquierdo
Elena Fallas Ejemplo|15|DFC|LD|169|Derecho
Noelia Brenes Ejemplo|12|LI|DFC|164|Izquierdo
Paula Zamora Ejemplo|22|LD||161|Derecho
Isabel Mora Ejemplo|6|MCD|MC,DFC|167|Derecho
Daniela Pacheco Ejemplo|8|MC|MCO|164|Derecho
Sofía Aguilar Ejemplo|10|MCO|MC,SD|160|Ambos
Gabriela Lizano Ejemplo|14|MC|MCD|166|Izquierdo
Antonella Rojas Ejemplo|16|MC||163|Derecho
Carolina Vega Ejemplo|7|ED|SD|159|Derecho
Fiorella Méndez Ejemplo|11|EI|ED|161|Izquierdo
Julieta Campos Ejemplo|17|ED|EI|160|Derecho
Ariana Salas Ejemplo|9|DC|SD|168|Derecho
Regina Chaves Ejemplo|19|DC||170|Derecho
Emma Villalobos Ejemplo|21|SD|DC,MCO|165|Izquierdo`.split('\n').map(l => l.split('|'));
const id = i => 'demo-j' + (i + 1), T = '2026-12-31';
N.forEach(([nombre, d, posicion, o, a, pie], i) => { const peso = R(55, 66, 1);
  p('jugadoras', id(i), { nombre, dorsal: +d, posicion, otras: o ? o.split(',') : [], altura: +a, peso, pie, nacimiento: `${R(1996, 2007)}-${String(R(1, 12)).padStart(2, 0)}-${String(R(1, 28)).padStart(2, 0)}`, nacionalidad: 'Costa Rica', contrato: i % 6 === 2 ? '2027-02-28' : i % 2 ? '2027-06-30' : '2027-12-31', situacion: 'Primer equipo', capitania: i === 3 ? 'Capitana' : i === 9 ? 'Segunda capitana' : '', ...Object.fromEntries(['tecnica', 'tactica', 'velocidad', 'fuerza', 'resistencia', 'mental'].map(k => ['atr_' + k, R(62, 90)])), notas: 'Perfil de ejemplo. Editalo o quitá los ejemplos en Datos.' });
  ['2026-08-03', '2026-09-14', '2026-10-26', '2026-12-07'].forEach((fecha, k) => p('mediciones', `demo-m${i + 1}-${k}`, { jugadora: id(i), fecha, peso: +(peso + (3 - k) * .4 + R(-.3, .3, 1)).toFixed(1), grasa: +(R(18, 21, 1) - k * .4).toFixed(1), musculo: +(peso * .42 + k * .2).toFixed(1), v30: +(R(4.35, 4.7, 2) - k * .03).toFixed(2), cmj: +(R(27, 34, 1) + k * .7).toFixed(1), yoyo: Math.round((R(1000, 1600) + k * 80) / 40) * 40, valor: +(R(6, 7.6, 1) + k * .2).toFixed(1) })); });
[[4, 'Distensión de isquiotibial', 'Isquiotibial', 'Izquierdo', 'Entrenamiento', 'Moderada (8 a 28 días)', '2026-12-10', 'Readaptación', '2027-01-08', ''], [13, 'Esguince de rodilla', 'Rodilla', 'Derecho', 'Partido', 'Grave (más de 28 días)', '2026-11-22', 'Tratamiento', '2027-02-20', ''], [6, 'Esguince de tobillo', 'Tobillo', 'Derecho', 'Partido', 'Moderada (8 a 28 días)', '2026-09-20', 'Entreno parcial', '2026-10-08', '2026-10-10'], [16, 'Contractura de gemelo', 'Pantorrilla', 'Izquierdo', 'Entrenamiento', 'Leve (1 a 7 días)', '2026-10-15', 'Entreno parcial', '2026-10-20', '2026-10-21']].forEach(([j, tipo, zona, lado, origen, gravedad, desde, fase, previsto, alta], i) => p('lesiones', 'demo-l' + i, { jugadora: id(j), tipo, zona, lado, origen, gravedad, desde, fase, previsto, alta, notas: 'Caso ficticio' }));
const TI = ['Táctico', 'Fuerza', 'Técnico', 'Físico', 'Balón parado'];
for (let d = '2026-11-16', k = 0; d <= '2027-01-15'; d = mas(d, 1)) { const w = new Date(d + 'T00:00Z').getUTCDay(); if (![1, 2, 4, 5].includes(w) || (d > '2026-12-19' && d < '2027-01-04')) continue; const tipo = d === '2027-01-08' ? 'Activación' : TI[k++ % 5];
  p('sesiones', 'demo-s' + d, { fecha: d, hora: '18:00', tipo, duracion: { Fuerza: 60, Activación: 45 }[tipo] || 90, lugar: 'Cancha de entrenamiento', objetivo: { Táctico: 'Salida desde atrás', Fuerza: 'Tren inferior', Técnico: 'Control y pase', Físico: 'Resistencia', 'Balón parado': 'Córners a favor', Activación: 'Preparar el partido' }[tipo], asist: d < T ? Object.fromEntries(N.map((_, i) => [id(i), (i === 13 || (i === 4 && d >= '2026-12-10')) ? { est: 'Ausente' } : { est: 'Completa', rpe: R(4, 8), ...(tipo === 'Fuerza' ? {} : { dist: R(3800, 6400), hsr: R(120, 520), spr: R(4, 18), vmax: R(24, 29.5, 1) }) }])) : {} }); }
for (const f of ['2026-12-26', '2026-12-28', '2026-12-30']) p('sesiones', 'demo-s' + f, { fecha: f, tipo: 'Trabajo individual', duracion: 45, lugar: 'En casa', objetivo: 'Mantener la condición', asist: Object.fromEntries(N.flatMap((_, i) => [1, 4, 8, 10, 13, 14, 18].includes(i) ? [] : [[id(i), { est: 'Completa', rpe: R(4, 7) }]])) });
const on = [0, 2, 3, 6, 5, 9, 10, 11, 15, 17, 14], tac = (idt, nombre, f, el, notas, fl = {}) => p('tacticas', idt, { nombre, formacion: f, slots: crearSlots(f).map((x, i) => ({ ...x, pid: id(el[i]) })), flechas: fl, notas });
// Orden de los puestos: POR, LI, DFC, DFC, LD, …
tac('demo-t1', 'Base 4-3-3', '4-3-3', [0, 5, 3, 6, 2, 9, 12, 10, 15, 17, 14], 'Presión tras pérdida durante 5 segundos.\nLa lateral del lado del balón da amplitud.\nLa mediocentro queda por detrás del balón.', { ataque: [[7, 45, 9, 22], [93, 45, 91, 22]] });
tac('demo-t2', 'Cierre 5-4-1', '5-4-1', [0, 5, 3, 6, 7, 2, 15, 12, 9, 14, 17], 'Para proteger ventaja. Bloque bajo y salida por fuera.');
tac('demo-t3', 'Presión alta 4-2-3-1', '4-2-3-1', [0, 5, 3, 6, 2, 9, 10, 15, 11, 14, 17], 'La mediapunta tapa a la mediocentro rival.');
const st = (g, a) => Object.fromEntries([...on.map(i => [id(i), { rol: 'Titular', min: 90, nota: R(6, 8, 0), rpe: R(7, 9), dist: R(8600, 10800), hsr: R(450, 1100), spr: R(14, 32), vmax: R(26, 30.5, 1), ...(g[i] ? { g: g[i] } : {}), ...(a[i] ? { a: a[i] } : {}) }]), ...[1, 12, 18].map(i => [id(i), { rol: 'Suplente', min: i === 1 ? 0 : 20 }])]);
p('partidos', 'demo-p1', { rival: 'Rival de ejemplo A', fecha: '2026-12-05', hora: '15:00', competicion: 'Amistoso', condicion: 'Casa', gf: 2, gc: 1, stats: st({ 17: 1, 15: 1 }, { 11: 2 }), tactica: 'demo-t1', notas: 'Partido ficticio' });
p('partidos', 'demo-p2', { rival: 'Rival de ejemplo B', fecha: '2027-01-09', hora: '10:00', competicion: 'Pretemporada', condicion: 'Visita', sede: 'Liberia, Guanacaste', tactica: 'demo-t1', stats: {}, notas: 'Partido ficticio' });
p('viajes', 'demo-v1', { destino: 'Liberia, Guanacaste', motivo: 'demo-p2', salida: '2027-01-08', horaSalida: '13:00', regreso: '2027-01-09', transporte: 'Bus', hotel: 'Por definir', responsable: 'Por definir', delegacion: [...on, 1, 7, 12, 16, 18].map(id), itinerario: 'Viernes: salida, cena y charla.\nSábado: desayuno, partido y regreso.', pendientes: 'Confirmar hotel\nLista de alimentación\nBotiquín' });
[[1, 'Vacaciones', '2026-12-20', '2027-01-03'], [8, 'Vacaciones', '2026-12-20', '2027-01-03'], [10, 'Vacaciones', '2026-12-20', '2027-01-03'], [14, 'Vacaciones', '2026-12-20', '2027-01-03'], [18, 'Vacaciones', '2026-12-20', '2027-01-03'], [19, 'Permiso personal', '2027-01-08', '2027-01-11'], [11, 'Selección nacional', '2027-02-08', '2027-02-16']].forEach(([j, tipo, desde, hasta], i) => p('permisos', 'demo-v' + j, { jugadora: id(j), tipo, desde, hasta, notas: '' }));
p('fases', 'demo-f1', { nombre: 'Descanso navideño', tipo: 'Descanso', desde: '2026-12-20', hasta: '2027-01-03', objetivo: 'Fechas de ejemplo' });
p('fases', 'demo-f2', { nombre: 'Pretemporada', tipo: 'Pretemporada', desde: '2027-01-04', hasta: '2027-01-16', objetivo: 'Fechas de ejemplo' });
const real = (i, nombre, tipo, desde, hasta, objetivo) => p('fases', i, { nombre, tipo, desde, hasta, objetivo }, false);
real('cl27-regular', 'Clausura 2027, fase regular', 'Competencia', '2027-01-17', '2027-04-18', '14 jornadas, clasifican las cuatro mejores. Fuente: UNIFFUT');
real('cl27-semis', 'Clausura 2027, semifinales', 'Fase final', '2027-04-25', '2027-05-03', 'Ida 25 de abril, vuelta 3 de mayo. Fuente: UNIFFUT');
real('cl27-final', 'Clausura 2027, final', 'Fase final', '2027-05-09', '2027-05-16', 'Ida 9 de mayo, vuelta 16 de mayo. Fuente: UNIFFUT');
real('gran-final', 'Posible Gran Final', 'Fase final', '2027-05-23', '2027-05-30', 'Solo si corresponde por reglamento. Fuente: UNIFFUT');
p('partidos', 'cl27-j1', { rival: 'Rival por confirmar', fecha: '2027-01-17', competicion: 'Clausura 2027', jornada: 'Jornada 1', condicion: 'Por confirmar', sede: '', stats: {}, notas: 'Fecha de la jornada según UNIFFUT. Falta rival, hora y sede.' }, false);
p('partidos', 'ap26-j1', { rival: 'Saprissa FF', fecha: '2026-08-09', competicion: 'Apertura 2026', jornada: 'Jornada 1', condicion: 'Casa', gf: 0, gc: 3, stats: {}, notas: 'Marcador de prensa. La fecha es la de la nota; confirmala.' }, false);
p('partidos', 'ap26-j10', { rival: 'AD Chorotega', fecha: '2026-10-11', competicion: 'Apertura 2026', jornada: 'Jornada 10', condicion: 'Casa', gf: 6, gc: 0, stats: {}, notas: 'Marcador de prensa. La fecha es la de la nota; confirmala.' }, false);
p('ajustes', 'club', { nombre: 'Dimas Escazú', color: '#17377f', temporada: 'Temporada 2026-2027', sede: '' }, false);
['Director técnico', 'Preparación física', 'Fisioterapia', 'Entrenador de porteras'].forEach((cargo, i) => p('staff', 'demo-c' + i, { nombre: 'Por definir', cargo }));
// Bienestar: un registro por día con las respuestas de todas.
for (let d = '2026-12-04'; d <= T; d = mas(d, 1)) { const r = {}; N.forEach((_, i) => { if ((i * 7 + +d.slice(8)) % 11 === 0 && d !== T) return; const alto = i === 11 && d > '2026-12-24', mal = i === 16 && d > '2026-12-28';
  r[id(i)] = { hs: mal ? 5 : R(6.5, 9), cal: mal ? 2 : R(3, 5), est: alto ? (d > '2026-12-29' ? 5 : 4) : mal ? 4 : R(1, 3), fat: mal ? 4 : R(1, 3), dol: i === 5 && d > '2026-12-29' ? 4 : R(1, 3), ani: alto ? 2 : R(3, 5), ...(i === 5 && d > '2026-12-29' ? { zona: 'Aductor' } : {}), ...(alto && d === T ? { nota: 'Semana difícil con los estudios' } : {}) }; }); p('bienestar', d, { r }); }
const ru = (i, nombre, enfoque, dia, duracion, ej, jug = []) => p('rutinas', 'demo-r' + i, { nombre, enfoque, dia, duracion, jugadoras: jug, notas: 'Rutina de ejemplo. El preparador físico debe ajustar las cargas.', ejercicios: ej.map(([ej, series, reps, carga, desc]) => ({ ej, series, reps, carga, desc })) });
ru(1, 'Fuerza de tren inferior', 'Fuerza máxima', 'MD-4', 55, [['Sentadilla trasera', '4', '4', '80 a 85 %', '3 min'], ['Peso muerto rumano', '3', '6', '75 %', '2 min'], ['Sentadilla búlgara', '3', '6 por lado', 'Mancuernas', '90 s'], ['Curl nórdico', '3', '5', 'Peso corporal', '2 min'], ['Plancha Copenhague', '3', '20 s por lado', '', '60 s']]);
ru(2, 'Potencia y tren superior', 'Potencia', 'MD-3', 40, [['Salto con contramovimiento', '4', '4', 'Peso corporal', '2 min'], ['Arrastre de trineo', '4', '15 m', 'Moderada', '2 min'], ['Press de banca', '3', '6', '75 %', '2 min'], ['Dominadas', '3', '6', 'Con banda', '2 min'], ['Pallof press', '3', '10 por lado', 'Banda', '45 s']]);
ru(3, 'Activación previa', 'Activación', 'MD-1', 20, [['Equilibrio a una pierna', '2', '30 s', '', ''], ['Salto al cajón', '3', '3', 'Peso corporal', '60 s'], ['Dead bug', '2', '8 por lado', '', '30 s']]);
ru(4, 'Retorno de isquiotibial', 'Readaptación', '', 35, [['Empuje de cadera', '3', '8', 'Moderada', '90 s'], ['Peso muerto a una pierna', '3', '8', 'Ligera', '90 s'], ['Elevación de gemelo', '3', '12', '', '60 s']], [id(4)]);
N.forEach((_, i) => { if (i === 13) return; [['2026-08-10', 0], ['2026-10-05', 4], ['2026-11-30', 8]].forEach(([fecha, m], k) => { p('fuerza', `demo-g${i}-${k}a`, { jugadora: id(i), fecha, ej: 'Sentadilla trasera', kg: Math.round((58 + (i * 5) % 22 + m) / 2.5) * 2.5, reps: 5, rir: 2 }); p('fuerza', `demo-g${i}-${k}b`, { jugadora: id(i), fecha, ej: 'Empuje de cadera', kg: Math.round((82 + (i * 7) % 30 + m * 1.5) / 2.5) * 2.5, reps: 6, rir: 2 }); }); });
const me = (i, nombre, tipo, cho, prot, c) => p('menus', 'demo-n' + i, { nombre, tipo, cho, prot, comidas: c.map(([mom, hora, plato]) => ({ mom, hora, plato })), notas: 'Plan y cantidades de ejemplo. Los define la nutricionista del club.' });
me(1, 'Día de partido', 'Partido', 6, 1.8, [['Desayuno', '07:30', 'Gallo pinto, huevo, pan y fruta'], ['Comida previa', '11:30', 'Arroz o pasta, pollo, vegetales cocidos y jugo'], ['Antes de calentar', '14:00', 'Banano o barra de cereal y agua'], ['Medio tiempo', '16:00', 'Bebida deportiva y gajos de naranja'], ['Al terminar', '17:15', 'Batido de leche con banano y sándwich'], ['Cena', '19:30', 'Arroz, carne o pescado, puré y ensalada']]);
me(2, 'Carga de energía', 'Víspera de partido', 6, 1.8, [['Desayuno', '07:30', 'Avena con fruta, tostadas y yogur'], ['Almuerzo', '12:30', 'Pasta con pollo, pan y fruta'], ['Merienda', '16:00', 'Sándwich y jugo natural'], ['Cena', '19:30', 'Arroz, pescado, papa y vegetales cocidos']]);
me(3, 'Recuperar', 'Recuperación', 6, 2, [['Desayuno', '08:30', 'Huevos, pinto, fruta y pan'], ['Almuerzo', '12:30', 'Casado con pescado y plátano maduro'], ['Merienda', '16:00', 'Yogur con granola'], ['Cena', '19:00', 'Sopa, arroz, pollo y aguacate']]);
me(4, 'Entrenamiento fuerte', 'Entrenamiento intenso', 6, 1.8, [['Desayuno', '07:30', 'Pinto, huevo, queso y fruta'], ['Almuerzo', '12:30', 'Casado con carne y ensalada'], ['Antes de entrenar', '16:30', 'Pan con jalea y banano'], ['Cena', '20:30', 'Pasta con atún y vegetales']]);
me(5, 'Entrenamiento normal', 'Entrenamiento moderado', 4.5, 1.8, [['Desayuno', '07:30', 'Avena, huevo y fruta'], ['Almuerzo', '12:30', 'Arroz, frijoles, pollo y ensalada'], ['Antes de entrenar', '16:30', 'Fruta y yogur'], ['Cena', '20:30', 'Pescado, papa y vegetales']]);
me(6, 'Día libre', 'Descanso', 4, 1.8, [['Desayuno', '08:30', 'Huevos, tortillas y fruta'], ['Almuerzo', '12:30', 'Olla de carne con arroz'], ['Merienda', '16:00', 'Fruta con semillas'], ['Cena', '19:00', 'Ensalada completa con pollo y pan']]);
[[2, 62.1, 61.2, 700], [10, 62.7, 61.2, 400], [15, 60.4, 59.7, 900], [17, 63.2, 62.3, 650]].forEach(([i, antes, despues, liquido]) => p('hidratacion', 'demo-h' + i, { jugadora: id(i), fecha: '2026-12-17', antes, despues, liquido, minutos: 90 }));
[[11, 'Táctica', 'Recibir de espaldas y girar en zona de tres cuartos', 45], [11, 'Mental', 'Rutina de respiración antes de cada partido', 30], [17, 'Técnica', 'Definir con pierna izquierda dentro del área', 60], [4, 'Física', 'Completar retorno y fuerza de isquiotibial', 70], [3, 'Táctica', 'Liderar la línea en la presión alta', 55]].forEach(([i, area, objetivo, avance], k) => p('objetivos', 'demo-o' + k, { jugadora: id(i), area, objetivo, avance, plazo: '2027-04-18', responsable: 'Por definir' }));
for (const o of O) if (o.col === 'jugadoras') { const i = +o.id.slice(6) - 1; if (i === 7) o.data.alergias = 'Maní'; if (i === 12) o.data.alergias = 'Lactosa'; if (i === 9) o.data.dieta = 'Vegetariana'; }
writeFileSync(new URL('./seed.json', import.meta.url), JSON.stringify({ poner: O })); console.log(O.length, 'registros');
