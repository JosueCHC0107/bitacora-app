{
// ───────── Base ─────────
const PERFIL = window.BITACORA_PLAN.id, START = window.BITACORA_PLAN.START;
// Cada perfil guarda en sus propias llaves del teléfono (Josué conserva las originales).
const PK = PERFIL === 'josue' ? '' : '-' + PERFIL;
// Lo que cambia por persona fuera del horario: unidad de peso, desayuno en Mesa, contexto para el coach.
// Este código es público (GitHub Pages): aquí no van edad, estatura, peso ni metas en cifras; eso vive en privado/.
const PX = {
  josue: { peso: 'kg', pesoDias: [1, 4], pesoHora: 5, desayuno: 'Desayuno de las 5:15 · muffins de huevo del domingo',
    objetivos: 'recomposición corporal (perder grasa de cintura; hombros primero, luego pecho alto, espalda y brazos) con mancuernas lunes, miércoles y viernes, con boxeo solo como calentamiento técnico; reinventar su carrera hacia finanzas, datos e IA aplicada (certificado de Google, Excel, FP&A, Power BI, piloto de IA); el canal Black Frame; inglés intermedio-avanzado; y comida saciante y alta en proteína',
    vida: 'Trabajo físicamente pesado de 7 a 5, se levanta a las 5:15 y duerme a las 10. Entre semana: podcast de noticias en inglés de ida, listening en inglés de regreso, descanso, cocina a las 6:35, bloque principal de una hora a las 7:20, baño, cena a las 8:35 y lectura opcional a las 9:15. Si la semana fue pesada, el viernes baja la intensidad.' },
  yari: { peso: 'kg', pesoDias: [0], pesoHora: 8, desayuno: 'Tu día: desayuno con proteína a las 8:00, comida con proteína a la 1:00 y la cena con Josué en tu porción',
    objetivos: 'bajar grasa sin perder músculo, a un ritmo lento (0.25–0.35 kg por semana), fuerza en gimnasio con enfoque en glúteo y pierna 4 días por semana, y comer unos 90 g de proteína al día repartidos en tres comidas',
    vida: 'Mujer. Trabajo ligeramente físico de 9 a 6; se levanta a las 8 y duerme a las 11. Gimnasio lunes, martes y jueves a las 6:20 pm y sábado a las 9:15; cena con Josué a las 8:35. Su disposición al cambio es baja: pocos cambios y fáciles.' }
}[PERFIL];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hm = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.round((h - H) * 60); return (H % 12 === 0 ? 12 : H % 12) + ':' + String(M).padStart(2, '0'); };
const key = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const progDay = (d) => Math.round((midnight(d) - START) / 864e5) + 1;
const progWeek = (d) => Math.min(12, Math.max(1, Math.floor((progDay(d) - 1) / 7) + 1));
const fmtMin = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

const KINDS = {
  sueno: ['Sueño', 'var(--ink)'], trabajo: ['Trabajo', 'url(#rayado)'], ingles: ['Inglés', 'var(--slate)'],
  entreno: ['Entreno', 'var(--accent)'], datos: ['Carrera', 'var(--olive)'], marca: ['Black Frame', 'var(--ink)'], comida: ['Comida', 'var(--ochre)'], coach: ['Coach', 'var(--slate)'],
  cuidado: ['Cuidado personal', 'var(--soft)']
};
const { T, B, dayPlan, carrera, tracked, cierreHour, CAMBIOS } = window.BITACORA_PLAN;
const faltan = (n) => (n === 1 ? 'Falta 1 día' : `Faltan ${n} días`);
// Semana sin tope (negativa en el ensayo, mayor que 12 al terminar): para que el menú siga rotando.
const rawWeek = (d) => Math.floor((progDay(d) - 1) / 7);
// Entrenamiento 2027: ciclos de 12 semanas que se repiten (la semana 13 vuelve a base).
const cicloWeek = (d) => (rawWeek(d) < 0 ? 1 : rawWeek(d) % 12 + 1);
const menuWeek = (d) => ((rawWeek(d) % 2) + 2) % 2;

// ───────── Datos guardados ─────────
const S = { days: {}, perfil: { pesos: [] }, db: null, perfilRef: null, dias: null, q: {}, chat: [], chatMode: 'coach' };
const blank = () => ({ done: {}, sleep: 0, ses: {}, comida: null });
const getDay = (k) => (S.days[k] = Object.assign(blank(), S.days[k] || {}));
const noSel = (k, v) => (k === '_sel' ? undefined : v);
function saveLocal() { try { localStorage.setItem('bitacora-v2' + PK, JSON.stringify({ days: S.days, perfil: S.perfil }, noSel)); return true; } catch (e) { return false; } }
// Aviso breve con «Deshacer», sobre la barra de abajo.
let avisoFn = null, avisoT = null;
function aviso(txt, fn) { avisoFn = fn; $('avisoTxt').textContent = txt; $('aviso').hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { $('aviso').hidden = true; avisoFn = null; }, 6000); }
function marcar(dk, id, hecho) {
  const day = getDay(dk);
  if (hecho) day.done[id] = true; else if (nubeOn()) day.done[id] = false; else delete day.done[id];
  saveDay(dk); route(); if (sheet === 'dia:' + dk) openDia(dk, true);
}
function note(t) { $('saveNote').textContent = t; }
function saveDay(k) {
  const ok = saveLocal();
  if (!ok) note('No se pudo guardar en el teléfono. Copia tu respaldo en Avance.');
  if (nubeOn()) { nubeMark(k); if (ok) note('Guardado.'); return; }
  if (!S.dias) { if (ok) note('Guardado solo en este dispositivo.'); return; }
  const body = JSON.parse(JSON.stringify(getDay(k))); delete body._sel;
  S.q[k] = (S.q[k] || Promise.resolve()).then(() => S.dias.doc(k).set(body)).then(() => note('Guardado en tu cuenta.'), () => note('No se pudo guardar en tu cuenta; quedó en este dispositivo.'));
}
function savePerfil() {
  saveLocal();
  if (nubeOn()) nubeMark(null, true);
  if (!S.perfilRef) return;
  const body = JSON.parse(JSON.stringify(S.perfil));
  S.q.perfil = (S.q.perfil || Promise.resolve()).then(() => S.perfilRef.set(body)).catch(() => note('No se pudo guardar en tu cuenta.'));
}
function loadLocal() {
  let raw = null;
  try {
    raw = localStorage.getItem('bitacora-v2' + PK);
    const v = JSON.parse(raw || 'null');
    if (v) { S.days = v.days || {}; S.perfil = Object.assign({ pesos: [] }, v.perfil || {}); }
  } catch (e) {
    // No se pudo leer: se aparta una copia antes de que el siguiente guardado la pise.
    try { localStorage.setItem('bitacora-v2' + PK + '-danado-' + Date.now(), raw || ''); } catch (e2) {}
    setTimeout(() => note('Tus registros guardados no se pudieron leer. Se apartó una copia; restaura tu último respaldo en Avance.'), 800);
  }
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i), m = k && k.match(/^bitacora-(\d{4}-\d\d-\d\d)$/);
    if (m && !PK && !S.days[m[1]]) { try { S.days[m[1]] = Object.assign(blank(), JSON.parse(localStorage.getItem(k))); } catch (e) {} }
  }
}
async function connect() {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id();
    if (!id) return;
    const perfilRef = db.doc('data/users/' + id + '/perfil');
    const dias = perfilRef.collection('dias');
    const timer = setTimeout(() => note('Sin conexión con tu cuenta; se guarda en este dispositivo.'), 10000);
    const [ps, qs] = await Promise.all([perfilRef.get(), dias.get()]);
    clearTimeout(timer);
    S.perfilRef = perfilRef; S.dias = dias;
    const remote = {};
    qs.docs.forEach((d) => { if (d.exists) remote[d.id] = JSON.parse(JSON.stringify(d.data())); });
    const localOnly = Object.keys(S.days).filter((k) => !remote[k]);
    S.days = Object.assign({}, S.days, remote);
    if (ps.exists) S.perfil = Object.assign({ pesos: [] }, JSON.parse(JSON.stringify(ps.data())));
    else if (S.perfil.pesos.length) savePerfil();
    for (const k of localOnly) saveDay(k);
    saveLocal();
    note('Conectado a tu cuenta: lo que registres se guarda solo.');
    route();
  } catch (e) { S.dias = null; S.perfilRef = null; }
}

// ───────── Claude ─────────
async function ask(messages, onText) {
  const sample = window.claude && window.claude.use ? await window.claude.use('sample') : null;
  if (!sample) throw { code: 'not_granted' };
  const r = await sample(messages, { onText: ({ text }) => onText && onText(text), cache: false });
  return r.text;
}
function askError(e) { return e && e.code === 'rate_limited' ? 'Claude está ocupado. Intenta en un minuto.' : e && e.code === 'not_granted' ? 'El coach todavía no está conectado en esta versión. Lo demás funciona y se guarda en el teléfono.' : 'No se pudo consultar a Claude. Intenta de nuevo.'; }

// ───────── Anillo de Hoy ─────────
const f1 = (n) => n.toFixed(1);
// Anillo de Hoy: el aro grueso naranja es lo que ya pasó del bloque en curso; el aro fino de afuera, los bloques cumplidos del día.
function ringSVG(frac, dayFrac) {
  const C = 100, R = 76, R2 = 93, L = 2 * Math.PI * R, L2 = 2 * Math.PI * R2;
  const arc = (r, len, total, col, w) => (len > 0.5 ? `<circle class="grow" cx="${C}" cy="${C}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${f1(len)} ${f1(total)}" style="--len:${f1(len)};--tot:${f1(total)}"/>` : '');
  return `<g transform="rotate(-90 ${C} ${C})"><circle cx="${C}" cy="${C}" r="${R2}" fill="none" stroke="var(--line)" stroke-width="3"/>${arc(R2, L2 * Math.min(1, dayFrac), L2, 'var(--ink)', 3)}<circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="var(--line)" stroke-width="14"/>${frac > 0 ? arc(R, L * Math.min(1, Math.max(0.03, frac)), L, 'var(--accent)', 14) : ''}</g>`;
}
const inBlock = (b, h) => (b.s < b.e ? h >= b.s && h < b.e : h >= b.s || h < b.e);
const actHref = (b) => (b.act === 'mesa' ? '#mesa' : b.act === 'coach' ? (PERFIL === 'josue' ? '#semana' : '#avance') : b.act ? '#sesion-' + b.id : '');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const minsTxt = (m) => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) : '') : m + ' min');
const CHEV = '<svg class="chev" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 5l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// ───────── Hoy ─────────
// Primera pantalla: reloj y frase lado a lado, la acción, y solo lo que sigue. El día completo se abre aparte.
let hoyDrawn = false;
// Agua: vasos del día contra la meta (Ajustes). El ritmo reparte la meta entre el desayuno y la hora de dormir.
const aguaMeta = () => Math.min(20, Math.max(1, Math.round(+S.perfil.aguaMeta || 8)));
function rapidosHTML(day, plan) {
  const meta = aguaMeta(), v = day.agua || 0, bat = plan.find((b) => b.rapido), ok = bat && !!day.done[bat.id];
  return `<div class="rapidos${bat ? '' : ' solo'}"><div class="rap"><span><b class="serif">Agua</b><small>${v} de ${meta} vasos</small></span><span class="bt"><button type="button" class="menos" data-agua="-1" aria-label="Quitar un vaso"${v ? '' : ' disabled'}>−</button><button type="button" class="mas" data-agua="1" aria-label="Sumar un vaso">+1</button></span></div>
    ${bat ? `<button type="button" class="rap bat${ok ? ' ok' : ''}" data-toggle="${bat.id}" aria-pressed="${ok}"><span><b class="serif">Batido</b><small>${ok ? 'Hecho' : 'Proteína y creatina'}</small></span><span class="m" aria-hidden="true">${ok ? '✓' : ''}</span></button>` : ''}</div>`;
}
// Una sola cosa manda: lo de ahora (o lo siguiente), un botón para marcarlo, y debajo el día completo.
function renderHoy() {
  const now = new Date(), k = key(now), day = getDay(k), plan = dayPlan(now), h = now.getHours() + now.getMinutes() / 60;
  const lista = plan.filter((b) => !b.rapido), cands = lista.filter((b) => b.kind !== 'sueno');
  const cur = cands.find((b) => inBlock(b, h) && !day.done[b.id]);
  const sig = (desde) => cands.filter((b) => b.s >= desde && b.s > h && !day.done[b.id]).sort((a, b) => a.s - b.s)[0];
  const next = sig(0), focus = cur ? { b: cur, now: true } : next ? { b: next, now: false } : null;
  const tr = tracked(plan), n = tr.filter((b) => day.done[b.id]).length, zz = plan.find((b) => b.kind === 'sueno');
  let when, head, sub, btn = '', big, unit, frac = 0, luego = null;
  if (focus) {
    const b = focus.b, span = ((b.e - b.s) + 24) % 24 || 24, left = Math.max(1, Math.round((focus.now ? ((b.e - h + 24) % 24) : b.s - h) * 60)), lleva = Math.round((((h - b.s) + 24) % 24) * 60);
    when = focus.now ? 'Ahora' : 'Sigue'; head = esc(b.title);
    big = left < 60 ? String(left) : Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    unit = (left < 60 ? 'min ' : 'h ') + (focus.now ? 'quedan' : 'faltan');
    frac = focus.now ? (((h - b.s) + 24) % 24) / span : 0;
    sub = focus.now ? `Desde las ${hm(b.s)} · ${lleva < 1 ? 'acaba de empezar' : 'llevas ' + minsTxt(lleva)}` : `A las ${hm(b.s)}`;
    luego = focus.now ? next : sig(b.e - 1e-9);
    const abrir = b.act ? `<a class="btn ghost" href="${actHref(b)}">${b.act === 'mesa' ? 'Ver el menú' : b.act === 'coach' ? 'Ver la semana' : resumable(b.id) ? 'Seguir sesión' : 'Abrir sesión'}</a>` : '';
    btn = (focus.now && b.track ? `<button class="btn grande" type="button" data-toggle="${b.id}">Marcar hecho ✓</button>` : '') + abrir;
  } else { when = 'Listo por hoy'; head = zz && h < zz.s ? 'Descansa.' : 'Buenas noches.'; sub = zz ? `A dormir a las ${hm(zz.s)}` : ''; big = '✓'; unit = 'por hoy'; frac = 1; }
  const medir = PERFIL === 'josue' && PX.pesoDias.includes(now.getDay()) && !(S.perfil.pesos || []).some((p) => p.fecha === k && p.peso), cerrar = !day.cierre && h >= cierreHour(now);
  $('view').innerHTML = `
    <div class="hero">
      <div class="dial${hoyDrawn ? '' : ' first'}"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(when + ': ' + (focus ? focus.b.title : 'nada pendiente'))}; ${n} de ${tr.length} bloques hechos">${ringSVG(frac, tr.length ? n / tr.length : 0)}</svg>
        <div class="center" aria-hidden="true"><span class="num">${big}</span><span class="unit">${unit}</span></div></div>
      <div><span class="when">${when}</span><h1>${head}</h1><p class="sub serif">${esc(sub)}</p>${focus && focus.b.sub ? `<p class="det">${esc(focus.b.sub)}</p>` : ''}</div>
    </div>
    ${btn ? `<div class="actions hoybtn">${btn}</div>` : ''}
    ${luego ? `<p class="luego">${focus.now ? 'Sigue' : 'Después'}: <b>${esc(luego.title)}</b> a las ${hm(luego.s)}</p>` : ''}
    ${rapidosHTML(day, plan)}
    <p class="label">Tu día · ${n} de ${tr.length}</p>
    <div class="dia">${lista.map((b) => rowHTML(b, day, !!(focus && focus.now && focus.b.id === b.id), b.s < b.e && b.e <= h)).join('')}</div>
    ${!day.sleep ? `<div class="card sleep"><p class="serif">¿Cómo dormiste? Del 1 al 5</p><div class="scale" role="group" aria-label="Calidad del sueño del 1 al 5">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-sleep="${v}">${v}</button>`).join('')}</div></div>` : ''}
    ${medir || cerrar ? `<div class="actions">${medir ? '<button class="btn ghost" type="button" data-act="peso">Anotar peso y cintura</button>' : ''}${cerrar ? '<button class="btn ghost" type="button" data-act="cerrar-dia">Cerrar el día</button>' : ''}</div>` : ''}`;
  hoyDrawn = true;
}
// Fila: hora, actividad y estado. El círculo marca o desmarca con un toque, también después de la hora.
function rowHTML(b, day, isNow, past, noLinks, noMark) {
  const done = !!day.done[b.id];
  const cls = ['row', done ? 'done' : '', isNow ? 'now' : '', past && !done ? 'past' : '', b.track ? '' : 'quiet'].join(' ');
  const href = noLinks ? '' : actHref(b), est = done ? 'Hecho' : isNow ? 'Ahora' : b.opt ? 'Opcional' : past && b.track ? 'Sin marcar' : '';
  const left = `<span class="t serif">${hm(b.s)}</span><span class="n"><b class="serif">${esc(b.title)}</b><small>${est ? `<i>${est}</i> · ` : ''}${esc(b.sub)}</small></span>`;
  const main = href ? `<a class="main" href="${href}">${left}</a>` : `<span class="main">${left}</span>`;
  const mark = b.track && !noMark ? `<button type="button" class="mk" data-toggle="${b.id}" aria-pressed="${done}" aria-label="${done ? 'Desmarcar' : 'Marcar'} ${esc(b.title)}"><span class="m">${done ? '✓' : ''}</span></button>` : '<span class="gap"></span>';
  return `<div class="${cls}">${main}${mark}</div>`;
}

// ───────── Sesiones ─────────
let sess = null, tick = null;
function buildSession(b, d) {
  const w = progWeek(d);
  if (b.act === 'boxeo') {
    const [tema, desc, cues] = BOXEO[w - 1];
    return { type: 'boxeo', title: 'Boxeo', subtitle: `Semana ${w} · ${tema}`, entreno: true, parts: [
      { name: 'Calentamiento', min: 10, body: `<p class="prose serif">Movilidad de cuello, hombros y cadera; luego saltos simulando cuerda y desplazamientos suaves.</p><ul class="cues"><li>2 min de movilidad</li><li>3 rondas de 1 min de saltos y 30 s de descanso</li><li>2 min de desplazamientos en guardia</li></ul>` },
      ...boxParts(w, 20, 5),
      { name: 'Core', min: 5, body: `<ul class="cues"><li>Plancha 40 s</li><li>Dead bug 12 por lado</li><li>Plancha lateral 30 s por lado</li></ul>` },
      { name: 'Estirar', min: 5, body: `<p class="prose serif">Hombros, pecho, cadera y pantorrillas, 30 segundos cada uno, respirando lento.</p>` }] };
  }
  if (/^g[A-C]$/.test(b.act)) return sesion2027(b, d, false);
  if (FUERZA[b.act]) {
    const prog = PROG(b.act), list = prog ? FUERZA[b.act].map((x) => [x[0], setsFor(x, w), repsFor(x, w), x[3], x[4] || {}]) : FUERZA[b.act];
    const last = lastSes(b.act, d), prev = (last && last.sets) || {}, prevRpe = (last && last.rpe) || {};
    if (prog) {
      const box = b.box ? boxParts(w, 8, 3) : [];
      const warm = b.box ? [] : [{ name: 'Calentamiento', min: b.act === 'fD' ? 8 : 6, body: `<p class="prose serif">Prepara el hombro sin cansarlo.</p><ul class="cues"><li>Círculos de brazos, 30 s hacia cada lado</li><li>Rotación externa acostado de lado con 2 kg, 12 por brazo</li><li>Una serie ligera del primer ejercicio, con la mitad del peso</li></ul>` }];
      const ej = 60 - box.reduce((a, p) => a + p.min, 0) - warm.reduce((a, p) => a + p.min, 0) - 4;
      return { type: b.act, title: b.title, subtitle: `Semana ${w} · ${FASE[fase(w)]}`, entreno: true, sets: {}, rpe: {}, prev, prevRpe, list, w, parts: [...box, ...warm,
        { name: 'Ejercicios', min: b.act === 'fD' ? 55 : b.act === 'fB' ? 33 : ej, strength: true, body: `<p class="sub serif">${b.box ? 'El boxeo ya te calentó: haz una serie ligera del primer ejercicio y empieza.' : 'Toca un video para verlo grande.'}</p>` },
        { name: 'Estirar', min: 4, body: `<p class="prose serif">Pecho en el marco de una puerta, hombros cruzando el brazo y espalda alta, 30 segundos cada uno.</p>` }] };
    }
    return { type: b.act, title: b.title, subtitle: `Semana ${w} · ${w % 4 === 0 ? 'semana suave: baja un poco el peso' : 'progresión doble'}`, entreno: true, sets: {}, rpe: {}, prev, prevRpe, list, w, parts: [
      { name: 'Calentamiento', min: b.act === 'fuerte' ? 10 : 8, body: b.act === 'fuerte' || b.act === 'ligera' ? `<p class="prose serif">Cinco minutos de movilidad y luego una serie ligera de cada ejercicio, sin cansarte.</p>` : `<p class="prose serif">Cinco minutos de bicicleta o caminadora, 10 sentadillas sin peso y 10 puentes de glúteo. Luego una serie ligera del primer ejercicio.</p>` },
      { name: 'Ejercicios', min: b.act === 'fuerte' ? 55 : b.act === 'ligera' ? 32 : 47, strength: true, body: Object.keys(MEDIA_FUERZA).length ? '<p class="sub serif">Toca un video para verlo grande.</p>' : '' },
      { name: 'Estirar', min: 5, body: `<p class="prose serif">Cadera, isquios, pecho y espalda, 30 segundos cada uno.</p>` }] };
  }
  if (b.act === 'datos' && CARRERA_MODO[b.mode] != null) {
    const c = carrera(d), plan = window.CARRERA[c.semana < 1 ? 0 : c.mantenimiento ? 'mantenimiento' : c.semana], tasks = plan[1 + CARRERA_MODO[b.mode]] || [];
    const min = Math.round((b.e - b.s) * 60);
    return { type: 'datos', title: b.title, subtitle: plan[0], tasks, checks: {}, parts: [{ name: b.mode === 'sab' ? 'Trabajo profundo' : b.mode === 'dom' ? 'Repaso y avance' : 'Avance', min, data: true, body: `<p class="prose serif">Fase: ${esc(c.fase)}.</p><p class="sub serif">Regla: 15 minutos por tu cuenta antes de pedir ayuda, y toda cifra de la IA se verifica. Si no terminas, sigue donde te quedaste.</p>` }] };
  }
  if (b.act === 'datos') {
    const [tema, concepto, practica] = DATOS[w - 1];
    const min = b.mode === 'proyecto' ? 90 : 60;
    const tasks = b.mode === 'concepto' ? [`Lee y explica con tus palabras: ${concepto}`, 'Pide a Claude un ejemplo con números y verifícalo a mano', 'Anota una duda para el jueves'] :
      b.mode === 'practica' ? [practica, 'Compara el resultado de Claude con tu propia fuente', 'Anota cada diferencia y su causa'] :
      ['Integra lo de la semana en un mini análisis de una página', 'Audita tres cifras de Claude contra la fuente', 'Escribe la conclusión en tres frases'];
    return { type: 'datos', title: 'Análisis de datos', subtitle: `Semana ${w} · ${tema}`, tasks, checks: {}, parts: [{ name: b.mode === 'concepto' ? 'Concepto' : b.mode === 'practica' ? 'Práctica' : 'Proyecto', min, data: true, body: `<p class="prose serif">${esc(b.mode === 'concepto' ? concepto : b.mode === 'practica' ? practica : `Mini proyecto: integra «${tema.toLowerCase()}» en un análisis corto de una página, con cifras verificadas.`)}</p><p class="sub serif">Regla: 15 minutos por tu cuenta antes de pedir ayuda, y toda cifra de Claude se verifica.</p>` }] };
  }
  if (b.act === 'diario') return { type: 'diario', title: 'Diario en inglés', subtitle: 'Diez líneas sobre tu día', parts: [{ name: 'Escribir', min: 30, writing: true, body: `<p class="prose serif">Write ten lines about your day: what you did, how you felt and one thing you learned.</p>` }] };
  if (b.act === 'lectura') return { type: 'lectura', title: 'Lectura en inglés', subtitle: 'O lectura libre', parts: [{ name: 'Leer', min: 30, reading: true, body: `<p class="prose serif">Lee lo que quieras, en inglés o libre. Si aparece una palabra nueva que valga la pena, anótala.</p>` }] };
  return null;
}
const CARRERA_MODO = { mar: 0, jue: 1, sab: 2, dom: 3 };
// Lunes, miércoles y viernes: 10 min de boxeo como calentamiento, fuerza y estirar; 60 en total. suave = viernes de semana pesada.
function sesion2027(b, d, suave) {
  const w = cicloWeek(d), n = Math.max(1, rawWeek(d) + 1), v = variante(d);
  const base = v === 'base' ? FUERZA[b.act].map((x) => [x[0], setsFor(x, w), repsFor(x, w), x[3], x[4] || {}]) : window.FUERZA_SIN_BANCO[b.act].map((x) => [v === 'trans' ? window.CON_BANCO[x[0]] || x[0] : x[0], ...x.slice(1, 4), {}]);
  const list = suave ? base.filter((x) => !x[4].exp).map((x) => [x[0], Math.min(2, x[1]), ...x.slice(2)]) : base;
  const [tema, desc, cues, clip] = window.BOXEO_BASE[(n - 1) % window.BOXEO_BASE.length];
  // Lunes y miércoles con esfuerzo 8 o más: la app propone el viernes suave, pero no lo aplica sola.
  const duro = b.act === 'gC' && [2, 4].some((i) => { const s = ((S.days[key(addDays(d, -i))] || {}).ses || {}).main; return s && s.effort >= 8; });
  const vt = { sin: 'sin banco', trans: 'con banco, mismas series' }[v];
  return { type: b.act, simple: true, variante: v, title: b.title, subtitle: `Semana ${n} · ${suave ? 'viernes suave' : vt || FASE[fase(w)]}`, entreno: true, puedeSuave: b.act === 'gC', suave, duro, sets: {}, rpe: {}, prev: previas(list, d), prevRpe: {}, list, w, parts: [
    { name: 'Boxeo', min: 10, clip: MEDIA_BOXEO[clip], body: `<p class="label" style="margin-top:0">${esc(tema)}</p><p class="prose serif">${esc(desc)}</p><ul class="cues">${cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul><p class="sub serif">Es solo calentamiento, en sombra: 3 minutos de movilidad de hombros, cadera y tobillos, y 7 de técnica suave. Debes terminar con calor, no cansado.</p>` },
    { name: 'Fuerza', min: 46, strength: true, body: `<p class="sub serif">${suave ? 'Hoy dos series por ejercicio, con 3 o 4 repeticiones de sobra.' : 'Termina la última serie con unas 2 repeticiones buenas de sobra. Sube de peso cuando todas lleguen al tope del rango con técnica limpia.' + (v === 'base' ? ' El explosivo va primero: rápido y limpio, nunca al fallo.' : '')} Si duele una articulación, deja ese ejercicio.`.trim() + `</p>` },
    { name: 'Estirar', min: 4, body: `<p class="prose serif">Pecho en el marco de una puerta, hombros cruzando el brazo y cadera, 30 segundos cada uno.</p>` }] };
}
// Banco: sin él hasta el 10 ene (o hasta que Josué toque «Ya llegó»); luego 7 días con dos cambios; después, la rutina base.
function variante(d) {
  const desde = S.perfil.bancoDesde || '2027-01-11', k = key(d);
  return desde === 'no' || k < desde ? 'sin' : k < key(addDays(fromKey(desde), 7)) ? 'trans' : 'base';
}
// Lo último que se cargó en cada ejercicio, sin importar el día.
function previas(list, d) {
  const keys = Object.keys(S.days).filter((k) => fromKey(k) < midnight(d)).sort().reverse(), out = {};
  list.forEach(([n]) => { for (const k of keys) { const m = (S.days[k].ses || {}).main, st = m && m.sets && m.sets[n]; if (st && st.some((x) => x && numW(x.w))) { out[n] = st; break; } } });
  return out;
}
function lastSes(type, d) {
  const keys = Object.keys(S.days).filter((k) => fromKey(k) < midnight(d)).sort().reverse();
  for (const k of keys) { const s = S.days[k].ses && S.days[k].ses.main; if (s && s.type === type && s.sets) return s; }
  return null;
}
// Boxeo: técnica de la semana y rounds de sombra (la sesión completa de 60 min o la parte corta antes de la fuerza).
function boxParts(w, tecMin, rounds) {
  const [tema, desc, cues] = BOXEO[w - 1];
  return [{ name: rounds < 5 ? 'Boxeo' : 'Técnica', min: tecMin, boxTec: true, body: `<p class="label" style="margin-top:0">Semana ${w} · ${esc(tema)}</p><p class="prose serif">${esc(desc)}</p><ul class="cues">${cues.map((c) => `<li>${esc(c)}</li>`).join('')}</ul><p class="sub serif">${rounds < 5 ? 'Empieza con un minuto de saltos y desplazamientos; luego la técnica, lento frente al espejo.' : 'Lento frente al espejo. Graba un minuto al final para compararlo.'}</p>` },
    { name: 'Rounds', min: rounds * 4, rounds, body: `<p class="prose serif">${rounds === 5 ? 'Cinco' : 'Tres'} rounds de sombra de 3 minutos con 1 de descanso. Aplica «${esc(tema.toLowerCase())}» en cada uno.</p>` }];
}
// ───────── Programa de fuerza de Josué (desde el 4 ene 2027) ─────────
// Ciclos de 4 semanas: base (1–3), volumen (5–7), fuerza (9–11); las semanas 4, 8 y 12 son suaves.
// Doble progresión: mismo peso hasta completar todas las series en el tope del rango; la app solo sugiere y él decide.
const PROG = (t) => /^(f[A-D]|g[A-C])$/.test(t);
const fase = (w) => (w % 4 === 0 ? 'suave' : w >= 9 ? 'fuerza' : w >= 5 ? 'volumen' : 'base');
const FASE = { base: 'base: técnica primero', volumen: 'volumen: una serie más en lo prioritario', fuerza: 'fuerza: rangos más bajos y más peso', suave: 'semana suave: una serie menos' };
const setsFor = (x, w) => { const f = fase(w), o = x[4] || {}; return f === 'suave' ? Math.max(2, x[1] - 1) : f === 'volumen' && o.prio ? x[1] + 1 : x[1]; };
const repsFor = (x, w) => (fase(w) === 'fuerza' && !(x[4] || {}).chico && !(x[4] || {}).exp && rango(x[2]) && rango(x[2])[0] >= 10 ? String(x[2]).replace(/^(\d+)(–(\d+))?/, (m, a, b, c) => (a - 2) + (c ? '–' + (c - 2) : '')) : x[2]);
const rango = (reps) => { const t = String(reps); if (/\d\s*(s|m)\b/.test(t)) return null; const m = t.match(/^(\d+)(?:–(\d+))?/); return m ? [+m[1], +(m[2] || m[1])] : null; };
const numW = (v) => { const n = parseFloat(String(v || '').replace(',', '.')); return n > 0 ? n : 0; };
const fmtW = (n) => String(Math.round(n * 10) / 10);
// Sugerencia para un ejercicio a partir de la última vez: { txt, w } (w = carga que se puede aplicar con un toque).
function sugerencia(x, sets, rpe, w) {
  const [name, , reps, , o = {}] = x, r = rango(reps), u = PX.peso, done = (sets || []).filter((s) => s && (s.ok || s.r));
  const W = Math.max(0, ...done.map((s) => numW(s.w)));
  if (!W) { const t = TECNICA[name]; return t && t[0] !== 'Peso corporal' ? { txt: 'Carga inicial sugerida: ' + t[0] + (o.exp ? '. Todas deben salir rápidas; si se frenan, baja el peso.' : '. Ajusta hasta que las últimas dos repeticiones cuesten.') } : null; }
  if (!r) return null;
  // Explosivos: sube solo si sobró; la meta es la velocidad.
  if (o.exp) return rpe === 1 && fase(w) !== 'suave' ? { txt: `Sube a ${fmtW(W + 1)} ${u} si todas salieron rápidas.`, w: W + 1 } : { txt: `Repite ${fmtW(W)} ${u} y busca más velocidad.`, w: W };
  if (fase(w) === 'suave') return { txt: `Semana suave: ${fmtW(W)} ${u}, una serie menos y deja 3 repeticiones de sobra.`, w: W };
  const reps_ = done.map((s) => +s.r || 0), bajo = reps_.filter((n) => n < r[0]).length;
  const meta = o.chico && W < 13 ? r[1] + 2 : r[1];
  if (bajo >= 2) return { txt: `Repite ${fmtW(W)} ${u}: quedaste debajo del mínimo. Si vuelve a pasar, baja un 10 %.`, w: W };
  if (reps_.length && reps_.every((n) => n >= meta)) {
    if (rpe === 3) return { txt: `Repite ${fmtW(W)} ${u}: llegaste arriba, pero al límite.`, w: W };
    const N = W + (o.chico ? 1 : 2);
    return { txt: `Sube a ${fmtW(N)} ${u} (o el salto más chico de tus mancuernas): completaste todo arriba.`, w: N };
  }
  return { txt: `Repite ${fmtW(W)} ${u} y busca una repetición más${o.chico && W < 13 && reps_.every((n) => n >= r[1]) ? ` (en este, sube cuando llegues a ${meta})` : ''}.`, w: W };
}
// Video de apoyo (Higgsfield): solo si existe el archivo en media.js; si no, no se muestra nada.
const MEDIA_FUERZA = (window.MEDIA && window.MEDIA.fuerza) || {}, MEDIA_BOXEO = (window.MEDIA && window.MEDIA.boxeo) || {};
// Un .svg es un diagrama (cuando la IA no logró la técnica correcta): se muestra como imagen y se agranda igual.
const clipHTML = (src, label, thumb) => (src && /\.svg$/.test(src) ? `<img class="clip${thumb ? ' mini' : ''}"${thumb ? ' role="button" tabindex="0" title="Toca para agrandar"' : ''} src="${esc(src)}" width="340" height="340" alt="${esc(label)}: diagrama" onerror="this.hidden=true">` : src ? `<video class="clip${thumb ? ' mini' : ''}"${thumb ? ' role="button" tabindex="0" title="Toca para agrandar"' : ''} src="${esc(src)}" width="340" height="340" muted loop playsinline autoplay preload="metadata" onerror="this.hidden=true" aria-label="${esc(label)}"></video>` : '');
const elapsed = () => (sess.acc + (sess.runStart ? Date.now() - sess.runStart : 0)) / 1000;
// La sesión en curso se guarda en el teléfono a cada toque: si iOS cierra la app, se recupera al volver.
const SESS_KEY = 'bitacora-sesion' + PK;
function persistSess() { if (!sess) return; sess.savedAt = Date.now(); try { localStorage.setItem(SESS_KEY, JSON.stringify(sess)); } catch (e) {} }
function dropSess() { try { localStorage.removeItem(SESS_KEY); } catch (e) {} }
function loadSess() { try { return JSON.parse(localStorage.getItem(SESS_KEY) || 'null'); } catch (e) { return null; } }
// Vale la sesión de hoy, o la de ayer si se tocó hace menos de 6 horas (una sesión que cruzó la medianoche).
function sessFresh(x, id, now) {
  if (!x || x.blockId !== id || !Array.isArray(x.parts)) return false;
  if (x.dayKey === key(now)) return true;
  return x.dayKey === key(addDays(now, -1)) && Date.now() - (x.savedAt || 0) < 6 * 36e5;
}
function resumable(id) { const x = loadSess(); return !!x && (!id || x.blockId === id) && sessFresh(x, x.blockId, new Date()); }
function startSession(id) {
  const now = new Date();
  const cand = sess && sess.blockId === id ? sess : loadSess();
  if (sessFresh(cand, id, now)) {
    sess = cand;
    // Si la app estuvo cerrada más de 20 min con el reloj corriendo, se pausa en el último toque.
    if (sess.runStart && sess.savedAt && Date.now() - sess.savedAt > 20 * 6e4) { sess.acc += Math.max(0, sess.savedAt - sess.runStart); sess.runStart = null; sess.rest = null; persistSess(); }
  }
  else {
    const b = dayPlan(now).find((x) => x.id === id);
    if (!b || !b.act) { location.hash = '#hoy'; return; }
    const def = buildSession(b, now);
    if (!def) { location.hash = '#hoy'; return; }
    sess = Object.assign(def, { blockId: id, dayKey: key(now), idx: 0, acc: 0, spent: [], runStart: null, effort: 0, text: '', reply: '', notes: '', ending: false });
    persistSess();
  }
  document.body.classList.add('in-session');
  wake(true);
  renderSesion();
  clearInterval(tick); tick = setInterval(tickSession, 1000);
}
function sessionRing() {
  const p = sess.parts[sess.idx], e = elapsed(), total = p.min * 60;
  const R = 118, C = 145, rad = (deg) => (deg - 90) * Math.PI / 180;
  const arc = (d1, d2) => { const x1 = C + R * Math.cos(rad(d1)), y1 = C + R * Math.sin(rad(d1)), x2 = C + R * Math.cos(rad(d2)), y2 = C + R * Math.sin(rad(d2)); return `M${f1(x1)} ${f1(y1)} A${R} ${R} 0 ${d2 - d1 > 180 ? 1 : 0} 1 ${f1(x2)} ${f1(y2)}`; };
  let svg = `<circle cx="145" cy="145" r="${R}" fill="none" stroke="var(--line)" stroke-width="14"/>`, big, top, low;
  if (p.rounds) {
    const n = p.rounds, seg = 360 / n, cyc = 240, r = Math.min(n, Math.floor(e / cyc) + 1), inC = e - (r - 1) * cyc, work = inC < 180;
    for (let i = 0; i < n; i++) { const a = i * seg + 3, z = (i + 1) * seg - 3; svg += `<path d="${arc(a, z)}" fill="none" stroke="${i < r - 1 ? 'var(--ink)' : 'var(--line)'}" stroke-width="14"/>`; if (i === r - 1) { const fr = Math.min(1, inC / cyc); if (fr > 0.003) svg += `<path d="${arc(a, a + (z - a) * fr)}" fill="none" stroke="var(--accent)" stroke-width="14"/>`; } }
    top = `Round ${r} de ${n}`; big = fmtMin(work ? 180 - inC : cyc - inC); low = e >= total ? 'rounds terminados' : work ? 'trabajo' : 'descanso';
  } else if (p.strength) {
    const totalSets = sess.list.reduce((a, x) => a + x[1], 0), doneSets = Object.values(sess.sets).reduce((a, x) => a + x.filter((s) => s && s.ok).length, 0), fr = totalSets ? doneSets / totalSets : 0;
    if (fr > 0.003) svg += `<path d="${arc(0, Math.min(359.9, 360 * fr))}" fill="none" stroke="var(--accent)" stroke-width="14"/>`;
    top = `${doneSets} de ${totalSets} ${sess.simple ? 'hechos' : 'series'}`; big = fmtMin(e);
    low = resting() ? `descanso ${fmtMin(restLeft())}` : 'tiempo de sesión';
  } else {
    const fr = Math.min(1, e / total);
    if (fr > 0.003) svg += `<path d="${arc(0, Math.min(359.9, 360 * fr))}" fill="none" stroke="var(--accent)" stroke-width="14"/>`;
    top = p.name; big = fmtMin(Math.max(0, total - e)); low = e >= total ? '¡tiempo!' : `de ${p.min} min`;
  }
  return { svg, top, big, low };
}
// Descanso entre series: 90 s. La barra de abajo lo deja siempre a la vista, aunque bajes por los ejercicios.
const REST = 90, restLen = () => (sess && sess.restLen) || REST, resting = () => !!(sess && sess.rest && Date.now() - sess.rest < restLen() * 1000), restLeft = () => Math.max(0, restLen() - (Date.now() - sess.rest) / 1000);
function setsCount() {
  if (sess.simple) return [sess.list.filter((x) => ((sess.sets[x[0]] || [])[0] || {}).ok).length, sess.list.length];
  const total = sess.list.reduce((a, x) => a + x[1], 0), done = Object.values(sess.sets).reduce((a, x) => a + x.filter((s) => s && s.ok).length, 0); return [done, total]; }
function updateRest() {
  const root = $('restRoot'), p = sess && sess.parts[sess.idx];
  if (!p || !p.strength) { root.innerHTML = ''; document.body.classList.remove('has-rest'); return; }
  document.body.classList.add('has-rest');
  const on = resting(), [done, total] = setsCount();
  const t = on ? fmtMin(restLeft()) : fmtMin(elapsed()), l = (on ? 'Descanso' : sess.runStart ? 'Sesión en marcha' : 'Sesión en pausa') + ` · ${done} de ${total} ${sess.simple ? 'ejercicios' : 'series'}`;
  let bar = root.querySelector('.restbar');
  if (!bar || bar.classList.contains('resting') !== on) {
    root.innerHTML = `<div class="restbar${on ? ' resting' : ''}" role="status"><span class="t" id="rbT"></span><span class="l" id="rbL"></span><button type="button" data-act="${on ? 'rest-skip' : 'rest'}">${on ? 'Saltar' : `Descanso ${restLen()} s`}</button></div>`;
    bar = root.querySelector('.restbar');
  }
  $('rbT').textContent = t; $('rbL').textContent = l;
}
// Aviso al terminar el descanso: destello de la barra y dos tonos cortos (el sonido se prepara con el primer toque).
let actx = null;
function audioOn() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function restDone() {
  updateRest(); const bar = document.querySelector('.restbar'); if (bar) { bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash'); }
  try { if (navigator.vibrate) navigator.vibrate(200); } catch (e) {}
  if (!actx) return;
  try { [0, 0.28].forEach((t0) => { const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + t0; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2); o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + 0.22); }); } catch (e) {}
}
// Pantalla encendida durante la sesión (iOS 18.4+ en la app instalada); se suelta al salir.
let wakeLock = null;
async function wake(on) {
  try {
    if (on && !wakeLock && navigator.wakeLock && document.visibilityState === 'visible') { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch (e) { wakeLock = null; }
}
// Un ejercicio = un toque. El peso es opcional y queda guardado para la próxima vez.
function simpleHTML(x, ei) {
  const [name, sets, reps, rest, o = {}] = x, s = (sess.sets[name] || [])[0] || {}, pv = (sess.prev[name] || []).find((q) => q && numW(q.w)) || {}, tec = TECNICA[name], n = esc(name), corporal = tec && tec[0] === 'Peso corporal';
  return `<div class="ex simple${s.ok ? ' ok' : ''}">${clipHTML(MEDIA_FUERZA[name], name, true)}<b class="serif">${n}</b><small>${sets} × ${esc(reps)}${rest ? ` · descanso ${rest} s` : ''}</small>${o.exp ? '<small class="par">Explosivo</small>' : ''}${o.par ? '<small class="par">En pareja con el siguiente, sin descanso.</small>' : ''}${corporal ? '' : `<small>${pv.w ? `La vez pasada: ${esc(pv.w)} kg` : tec ? `Para empezar: ${esc(tec[0])}` : ''}</small>`}
    <div class="uno">${corporal ? '' : `<label class="sr" for="w${ei}-0">Peso en kilos de ${n}, opcional</label><input id="w${ei}-0" inputmode="decimal" enterkeyhint="done" placeholder="kg" value="${esc(s.w || pv.w || '')}" class="${!s.w && pv.w ? 'prev' : ''}" data-ex="${n}" data-si="0" data-f="w">`}<button type="button" class="btn ${s.ok ? '' : 'ghost'}" aria-pressed="${!!s.ok}" data-ex="${n}" data-si="0" data-ei="${ei}" data-f="ok">${s.ok ? 'Hecho ✓' : 'Marcar hecho'}</button></div>
    ${tec ? `<details class="como"><summary>Cómo se hace</summary><ul class="cues">${tec[1].map((c) => `<li>${esc(c)}</li>`).join('')}</ul><p class="err"><span aria-hidden="true">✕</span> Error común: ${esc(tec[2])}</p></details>` : ''}</div>`;
}
// El banco llega hacia el 10 de enero: un toque cambia la variante. Se ofrece solo antes de marcar ejercicios.
function bancoHTML(p) {
  if (!sess.simple || sess.idx > 1 || setsCount()[0] || sess.dayKey > '2027-01-31') return '';
  const sin = sess.variante === 'sin';
  if (!sin && S.perfil.bancoDesde) return '';
  return `<div class="card" style="margin-bottom:var(--s3)"><p class="serif">${sin ? 'Sesión sin banco.' : 'Sesión con banco.'}</p><div class="actions"><button class="btn ghost" type="button" data-act="banco">${sin ? 'Ya llegó el banco' : 'Todavía no llega'}</button></div></div>`;
}
// Viernes: botón para bajar la intensidad cuando la semana pesó. Se puede cambiar mientras no haya series marcadas.
function suaveHTML(p) {
  if (!sess.puedeSuave || sess.idx > 1 || setsCount()[0]) return '';
  return `<div class="card" style="margin-bottom:var(--s3)"><p class="serif">${sess.suave ? 'Viernes suave activado.' : sess.duro ? 'Esta semana fue dura. ¿Bajamos la intensidad?' : '¿Llegas muy cargado?'}</p><div class="actions"><button class="btn ghost" type="button" data-act="suave">${sess.suave ? 'Volver a la sesión normal' : 'Hacer la versión suave'}</button></div></div>`;
}
function renderSesion() {
  const p = sess.parts[sess.idx], ring = sessionRing();
  const partsHTML = sess.parts.map((x, i) => `<span class="${i < sess.idx ? 'd' : i === sess.idx ? 'c' : ''}">${esc(x.name)}</span>`).join('<span>·</span>');
  let extra = '';
  if (p.strength && sess.simple) extra = sess.list.map(simpleHTML).join('');
  else if (p.strength) extra = sess.list.map((x, ei) => {
    const [name, sets, reps, rest, o = {}] = x, prev = sess.prev[name] || [], cur = sess.sets[name] || [];
    const tgt = (String(reps).match(/^\d+/) || [''])[0], tec = TECNICA[name], prog = PROG(sess.type), rpe = (sess.rpe || {})[name];
    const sug = prog ? sugerencia(x, prev, (sess.prevRpe || {})[name], sess.w) : null;
    const tecHTML = tec ? `<ul class="cues tec">${tec[1].map((c) => `<li>${esc(c)}</li>`).join('')}</ul><p class="err"><span aria-hidden="true">✕</span> Error común: ${esc(tec[2])}</p>` : '';
    const sugHTML = sug ? `<p class="sug">${esc(sug.txt)}${sug.w ? ` <button type="button" class="usar" data-usar="${esc(name)}" data-uw="${fmtW(sug.w)}">Usar ${fmtW(sug.w)} ${PX.peso}</button>` : ''}</p>` : '';
    const rpeHTML = prog ? `<div class="rpe" role="group" aria-label="Esfuerzo en ${esc(name)}">${['Sobró', 'Justo', 'Al límite'].map((t, i) => `<button type="button" data-rpe="${i + 1}" data-ex="${esc(name)}" aria-pressed="${rpe === i + 1}">${t}</button>`).join('')}</div>` : '';
    return `<div class="ex">${clipHTML(MEDIA_FUERZA[name], name, true)}<b class="serif">${esc(name)}</b>${o.exp ? '<small class="par">Explosivo</small>' : ''}<small>${sets} × ${esc(reps)}${prog && rest ? ` · descanso ${rest} s` : ''}${prev.length ? ' · la vez pasada: ' + prev.filter(Boolean).map((s) => `${esc(s.w || '—')}×${esc(s.r || '—')}`).join(', ') : ''}</small>${o.par ? '<small class="par">En pareja con el siguiente: sin descanso entre los dos.</small>' : ''}${tecHTML}${sugHTML}
      ${Array.from({ length: sets }, (_, si) => {
        // Se prellenan con lo de la vez pasada (en gris): lo normal es solo tocar ✓.
        const s = cur[si] || {}, pv = prev[si] || {}, wP = !s.w && !!pv.w, rP = !s.r && !!pv.r;
        return `<div class="set"><span class="serif">${si + 1}</span><label class="sr" for="w${ei}-${si}">Peso en ${PX.peso === 'kg' ? 'kilos' : 'libras'}</label><input id="w${ei}-${si}" class="${wP ? 'prev' : ''}" inputmode="decimal" enterkeyhint="next" placeholder="${PX.peso}" value="${esc(s.w || pv.w || '')}" data-ex="${esc(name)}" data-si="${si}" data-f="w"><label class="sr" for="r${ei}-${si}">Repeticiones</label><input id="r${ei}-${si}" class="${rP ? 'prev' : ''}" inputmode="numeric" enterkeyhint="done" placeholder="${tgt || 'reps'}" value="${esc(s.r || pv.r || '')}" data-ex="${esc(name)}" data-si="${si}" data-f="r"><button type="button" class="ok" aria-pressed="${!!s.ok}" aria-label="Serie ${si + 1} de ${esc(name)} hecha" data-ex="${esc(name)}" data-si="${si}" data-ei="${ei}" data-f="ok">✓</button></div>`; }).join('')}${rpeHTML}</div>`;
  }).join('');
  if (p.data) extra = `<p class="label">Tareas</p>${sess.tasks.map((t, i) => `<div class="row${sess.checks[i] ? ' done' : ''}"><span class="n"><b class="serif" style="font-size:17px">${esc(t)}</b></span><button type="button" class="mk" data-check="${i}" aria-pressed="${!!sess.checks[i]}" aria-label="Tarea ${i + 1} hecha"><span class="m">${sess.checks[i] ? '✓' : ''}</span></button></div>`).join('')}
    <p class="label">Notas y preguntas</p><label class="sr" for="sNotes">Notas</label><textarea id="sNotes" placeholder="Lo que entendiste, lo que no y lo que vas a verificar">${esc(sess.notes)}</textarea>
    <div class="actions"><button class="btn ghost" type="button" data-ask="datos">Preguntarle a Claude</button></div><div class="reply serif" id="sReply" aria-live="polite">${sess.reply ? '<span class="who">Coach</span>' + esc(sess.reply) : ''}</div>`;
  if (p.writing) extra = `<label class="sr" for="sText">Tu diario en inglés</label><textarea id="sText" placeholder="Today I…">${esc(sess.text)}</textarea>
    <div class="actions"><button class="btn ghost" type="button" data-ask="diario">Corregir con Claude</button></div><div class="reply serif" id="sReply" aria-live="polite">${sess.reply ? '<span class="who">Coach</span>' + esc(sess.reply) : ''}</div>`;
  if (p.reading) extra = `<p class="label">Palabras nuevas</p><label class="sr" for="sText">Palabras nuevas</label><textarea id="sText" style="min-height:110px" placeholder="Una por línea">${esc(sess.text)}</textarea>
    <div class="actions"><button class="btn ghost" type="button" data-ask="lectura">Explícame estas palabras</button></div><div class="reply serif" id="sReply" aria-live="polite">${sess.reply ? '<span class="who">Coach</span>' + esc(sess.reply) : ''}</div>`;
  const last = sess.idx === sess.parts.length - 1;
  const proxima = sess.ending && !sess.simple && PROG(sess.type) ? sess.list.map((x) => { const g = sugerencia(x, sess.sets[x[0]], (sess.rpe || {})[x[0]], sess.w % 12 + 1); return g && g.w ? `<li><b>${esc(x[0])}:</b> ${esc(g.txt)}</li>` : ''; }).join('') : '';
  const ending = sess.ending ? `<div class="card">${proxima ? `<p class="label" style="margin-top:0">Para la próxima vez</p><ul class="cues">${proxima}</ul><p class="count">Es solo una sugerencia: la aplicas tú con «Usar» en la siguiente sesión.</p>` : ''}<p class="serif">${sess.entreno ? '¿Qué tan dura fue la sesión?' : '¿Terminamos?'}</p>${sess.simple ? `<div class="scale" role="group" aria-label="Cómo estuvo">${[['Ligera', 4], ['Normal', 6], ['Muy pesada', 9]].map(([x, v]) => `<button type="button" data-effort="${v}" aria-pressed="${sess.effort === v}" style="font-size:15px">${x}</button>`).join('')}</div><label class="sr" for="sNotes">Nota corta</label><input class="field" id="sNotes" placeholder="Nota corta, si quieres" value="${esc(sess.notes || '')}" style="margin-top:var(--s2)">` : sess.entreno ? `<div class="scale ten" role="group" aria-label="Esfuerzo del 1 al 10">${Array.from({ length: 10 }, (_, i) => `<button type="button" data-effort="${i + 1}" aria-pressed="${sess.effort === i + 1}">${i + 1}</button>`).join('')}</div>` : ''}<div class="actions"><button class="btn accent" type="button" data-act="save">Guardar y volver</button><button class="btn ghost" type="button" data-act="unend">Seguir</button></div></div>` : '';
  $('view').innerHTML = `
    <div class="sesbar"><a href="#hoy" class="count">← Hoy · se guarda</a><span class="count">${esc(sess.subtitle)}</span></div>
    <h2 class="serif">${esc(sess.title)}</h2>
    <div class="parts">${partsHTML}</div>
    <div class="ring${p.strength ? ' small' : ''}"><svg id="sRing" viewBox="0 0 290 290" role="img" aria-label="Temporizador">${ring.svg}</svg>
      <div class="center"><span class="when" id="sTop">${esc(ring.top)}</span><span class="big" id="sBig">${ring.big}</span><span class="count" id="sLow">${esc(ring.low)}</span></div></div>
    <div class="actions"><button class="btn wide" type="button" data-act="play">${sess.runStart ? 'Pausar' : sess.acc ? 'Seguir' : 'Iniciar'}</button><button class="btn ghost" type="button" data-act="${last ? 'end' : 'next'}">${last ? 'Terminar' : 'Siguiente parte'}</button></div>
    <p class="label">${esc(p.name)} · ${p.min} min</p>${bancoHTML(p)}${suaveHTML(p)}${p.clip ? clipHTML(p.clip, 'Técnica de hoy') : p.boxTec ? clipHTML(MEDIA_BOXEO[progWeek(fromKey(sess.dayKey)) - 1], 'Técnica de la semana') : ''}${p.body}${extra}${ending}
    <div class="actions" style="margin-top:var(--s6)"><button class="btn danger" type="button" data-act="discard">Descartar sesión</button></div>`;
  updateRest();
}
function tickSession() {
  if (!sess || !(location.hash || '').startsWith('#sesion-')) { clearInterval(tick); return; }
  if (sess.rest && !resting()) { sess.rest = null; persistSess(); restDone(); }
  const r = sessionRing(), svg = $('sRing');
  if (!svg) return;
  updateRest();
  svg.innerHTML = r.svg; $('sTop').textContent = r.top; $('sBig').textContent = r.big; $('sLow').textContent = r.low;
  const pb = document.querySelector('[data-act=play]'); if (pb) pb.textContent = sess.runStart ? 'Pausar' : sess.acc ? 'Seguir' : 'Iniciar';
}
function saveSession() {
  const day = getDay(sess.dayKey);
  // Minutos reales: lo que corrió el reloj en cada parte, no la duración planeada.
  const rec = { type: sess.type, min: Math.round(((sess.spent || []).reduce((a, x) => a + (x || 0), 0) + elapsed()) / 60), effort: sess.effort || null, at: Date.now() };
  if (sess.sets) rec.sets = sess.sets;
  if (sess.rpe) { const r = {}; for (const k in sess.rpe) if (sess.rpe[k]) r[k] = sess.rpe[k]; if (Object.keys(r).length) rec.rpe = r; }
  if (sess.text) rec.text = sess.text;
  if (sess.notes) rec.notes = sess.notes;
  if (sess.reply) rec.reply = sess.reply.slice(0, 4000);
  if (sess.checks) rec.checks = sess.checks;
  if (sess.suave) rec.suave = true;
  day.ses[sess.blockId] = rec;
  day.done[sess.blockId] = true;
  saveDay(sess.dayKey);
  sess = null; dropSess(); clearInterval(tick);
  location.hash = '#hoy';
}
async function sessionAsk(kind) {
  const txt = kind === 'datos' ? sess.notes : sess.text;
  if (!txt.trim()) { $('sReply').textContent = kind === 'diario' ? 'Escribe primero tu diario.' : 'Escribe primero tus notas o palabras.'; return; }
  const prompt = kind === 'diario' ? `Eres coach de inglés de un hispanohablante mexicano de nivel intermedio-avanzado. Corrige este diario. Responde en español: primero la versión corregida en inglés, luego hasta cinco errores importantes con su explicación breve, y termina con una frase de ánimo concreta. Diario:\n\n${txt}` :
    kind === 'lectura' ? `Explica en español, breve y con un ejemplo en inglés cada una, estas palabras o expresiones que encontró un lector de finanzas de nivel intermedio-avanzado:\n\n${txt}` :
    `Eres tutor de finanzas, datos e IA aplicada. El tema de la semana es «${sess.subtitle}». El estudiante es contador y quiere entender la teoría y auditar lo que hace la IA, no memorizar código. Responde en español, claro y en menos de 200 palabras, a sus notas y preguntas:\n\n${txt}`;
  $('sReply').innerHTML = '<span class="who">Coach</span>Pensando…';
  try { sess.reply = await ask([{ role: 'user', content: prompt }], (t) => { $('sReply').innerHTML = '<span class="who">Coach</span>' + esc(t); }); $('sReply').innerHTML = '<span class="who">Coach</span>' + esc(sess.reply); persistSess(); }
  catch (e) { $('sReply').textContent = askError(e); }
}

// ───────── Semana ─────────
let weekSel = null;
function weekDays(d) { const w = d.getDay() || 7, mon = addDays(midnight(d), 1 - w); return Array.from({ length: 7 }, (_, i) => addDays(mon, i)); }
function ratio(d) { const tr = tracked(dayPlan(d)), day = S.days[key(d)]; if (!tr.length || !day) return 0; return tr.filter((b) => day.done && day.done[b.id]).length / tr.length; }
function progLabel(d) { const pd = progDay(d); return pd < 1 ? `Ensayo · ${faltan(1 - pd).toLowerCase()} para el arranque` : pd > 84 ? (PERFIL === 'josue' ? `Semana ${rawWeek(d) + 1} · ${carrera(d).fase}` : 'Programa completo') : `Semana ${progWeek(d)} del programa`; }
// Cada bloque registrable cae en una habilidad; la cuadrícula muestra la semana de un vistazo.
const SKILL = (b) => (!b.track || b.opt ? null : b.kind === 'marca' ? 'marca' : b.act === 'boxeo' ? 'boxeo' : FUERZA[b.act] ? 'fuerza' : b.kind === 'ingles' ? 'ingles' : b.kind === 'datos' ? 'datos' : b.kind === 'comida' ? 'comida' : b.kind === 'coach' ? 'coach' : 'otro');
const SKN = { boxeo: 'Boxeo', fuerza: PERFIL === 'yari' ? 'Gimnasio' : 'Entreno', ingles: 'Inglés', datos: 'Carrera', marca: 'Black Frame', comida: 'Comida', coach: 'Revisión', otro: 'Otros' };
function renderSemana() {
  const today = midnight(new Date()), days = weekDays(today);
  let doneN = 0, totN = 0;
  days.forEach((d) => { if (d <= today) { const tr = tracked(dayPlan(d)), day = S.days[key(d)] || {}; totN += tr.length; doneN += tr.filter((b) => day.done && day.done[b.id]).length; } });
  const word = ['', 'Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis', 'Siete', 'Ocho', 'Nueve', 'Diez'];
  const plans = days.map((d) => dayPlan(d)), rows = Object.keys(SKN).filter((s) => plans.some((p) => p.some((b) => SKILL(b) === s)));
  const tc = (d) => (+d === +today ? ' t' : '');
  const cell = (d, i, s, last) => {
    const day = S.days[key(d)] || {}, bs = plans[i].filter((b) => SKILL(b) === s);
    if (!bs.length) return `<span class="c${tc(d)}${last ? ' last' : ''}"></span>`;
    const n = bs.filter((b) => day.done && day.done[b.id]).length, st = n === bs.length ? 'y' : n ? 'h' : d < today ? 'n' : '';
    const txt = st === 'y' ? 'hecho' : st === 'h' ? `${n} de ${bs.length}` : st === 'n' ? 'sin marcar' : 'pendiente';
    return `<span class="c${tc(d)}${last ? ' last' : ''}" role="img" aria-label="${SKN[s]}, ${DAYS[d.getDay()]}: ${txt}"><i class="dot ${st}"></i></span>`;
  };
  $('view').innerHTML = `
    <h1 class="serif">${totN ? `${doneN <= 10 ? word[doneN] || '0' : doneN} de ${totN} bloques <em>hasta hoy.</em>` : 'La semana empieza.'}</h1>
    <p class="sub serif">${progLabel(today)} · ${days[0].getDate()}${days[0].getMonth() !== days[6].getMonth() ? ' de ' + MONTHS[days[0].getMonth()] : ''} – ${days[6].getDate()} de ${MONTHS[days[6].getMonth()]}</p>
    <div class="wgrid"><span></span>${days.map((d) => `<button type="button" class="dh${tc(d)}" data-dia="${key(d)}" aria-label="Ver ${DAYS[d.getDay()]} ${d.getDate()}"><small>${DAYS[d.getDay()][0].toUpperCase()}</small><b>${d.getDate()}</b></button>`).join('')}
      ${rows.map((s) => `<span class="sk">${SKN[s]}</span>${days.map((d, i) => cell(d, i, s, false)).join('')}`).join('')}
      <span class="sk">Sueño</span>${days.map((d) => { const v = (S.days[key(d)] || {}).sleep; return `<span class="c${tc(d)} last">${v ? `<span class="num" aria-label="Sueño ${v} de 5">${v}</span>` : ''}</span>`; }).join('')}</div>
    <div class="wkey"><span><i class="dot y"></i>Hecho</span><span><i class="dot h"></i>A medias</span><span><i class="dot n"></i>Sin marcar</span><span><i class="dot"></i>Pendiente</span></div>
    ${PERFIL === 'josue' ? semanaExtra(days, today) : ''}<p class="sub serif" style="margin-top:var(--s4)">Toca un día para ver o marcar sus bloques.</p>`;
}
// Agua y batido de la semana, con lo ya guardado.
function semanaExtra(days, today) {
  const v = days.filter((d) => d <= today).map((d) => S.days[key(d)] || {}), ag = v.filter((x) => x.agua), bat = v.filter((x) => x.done && x.done.batido).length;
  return `<p class="serif" style="margin-top:var(--s4)">Batido: ${bat} de ${v.length} días. Agua: ${ag.length ? `${(ag.reduce((a, x) => a + x.agua, 0) / ag.length).toFixed(1).replace('.0', '')} vasos al día en promedio` : 'sin registro'}.</p>`;
}
function openDia(dk, keep) {
  const d = fromKey(dk), today = midnight(new Date()), day = getDay(dk), plan = dayPlan(d), fut = d > today;
  showSheet(`<h3 class="serif" id="sheetTitle">${cap(DAYS[d.getDay()])} ${d.getDate()} de ${MONTHS[d.getMonth()]}${+d === +today ? ' · <em>hoy</em>' : ''}</h3>
    <p class="sub serif">${fut ? 'Así viene ese día.' : 'Toca el círculo para marcar o desmarcar.'}</p>
    <div style="margin-top:var(--s3)">${plan.filter((b) => b.kind !== 'sueno').map((b) => rowHTML(b, day, false, d < today, +d !== +today, fut)).join('')}</div>
    ${day.sleep ? `<p class="count" style="margin-top:var(--s2)">Sueño: ${day.sleep} de 5</p>` : ''}
    <div class="actions"><button class="btn ghost wide" type="button" data-sheetclose="1">Cerrar</button></div>`, 'dia:' + dk, keep);
}

// ───────── Mesa ─────────
const R = (code) => RECETAS.find((r) => r.code === code);
function menuFor(d) { const w = d.getDay(); if (w < 1 || w > 5) return null; return MENU[menuWeek(d) * 5 + (w - 1)]; }
const MEDIA_RECETAS = (window.MEDIA && window.MEDIA.recetas) || {};
function rxHTML(code) {
  const r = R(code); if (!r) return '';
  return `<div class="rx">${MEDIA_RECETAS[code] ? `<img class="photo" src="${esc(MEDIA_RECETAS[code])}" width="800" height="602" decoding="async" alt="${esc(r.name)}">` : ''}<h4>${esc(r.name)}</h4><p class="count">${esc(code)} · ${esc(r.yield)}</p><p class="label">Ingredientes</p><ul>${r.ing.map((i) => `<li>${esc(i)}</li>`).join('')}</ul><p class="label">Pasos</p><ol>${r.steps.map((i) => `<li>${esc(i)}</li>`).join('')}</ol>${r.note ? `<p class="sub serif">${esc(r.note)}</p>` : ''}</div>`;
}
function openReceta(codes) {
  showSheet(`<h3 class="sr" id="sheetTitle">${esc(codes.map((c) => R(c) && R(c).name).join(' y '))}</h3>${codes.map(rxHTML).join('')}<div class="actions"><button class="btn ghost wide" type="button" data-sheetclose="1">Cerrar</button></div>`, 'receta');
}
const short = (code, low) => { const n = R(code).name.split(' con ')[0]; return low ? n.toLowerCase() : n; };
const thumbImg = (code, eager) => (MEDIA_RECETAS[code] ? `<img src="${esc(MEDIA_RECETAS[code])}" width="52" height="52" loading="${eager ? 'eager' : 'lazy'}" decoding="async" alt="">` : '');
let mesaTab = 'noche';
function renderMesa() {
  const now = new Date();
  const tabs = [['noche', 'Esta noche'], ['super', 'Súper'], ['recetas', 'Recetas']];
  const seg = `<div class="seg" role="tablist" aria-label="Mesa">${tabs.map(([id, t]) => `<button type="button" role="tab" data-mesa="${id}" aria-selected="${mesaTab === id}">${t}</button>`).join('')}</div>`;
  $('view').innerHTML = seg + (mesaTab === 'super' ? compraHTML(now) : mesaTab === 'recetas' ? recetasHTML(now) : nocheHTML(now));
}
function nocheHTML(now) {
  const k = key(now), day = getDay(k), m = menuFor(now), wk = menuWeek(now) + 1, plan = dayPlan(now), cocina = plan.find((b) => b.id === 'cocina'), cena = plan.find((b) => b.id === 'cena');
  const plate = `<svg role="img" aria-label="El plato: mitad verdura, un cuarto proteína, un cuarto leguminosa" width="96" height="96" viewBox="0 0 150 150" style="flex:none"><circle cx="75" cy="75" r="70" fill="none" stroke="var(--line)"/><path d="M75 15 A60 60 0 0 1 75 135 L75 75 Z" fill="var(--slate)"/><path d="M75 135 A60 60 0 0 1 15 75 L75 75 Z" fill="var(--accent)"/><path d="M15 75 A60 60 0 0 1 75 15 L75 75 Z" fill="var(--ochre)"/><line x1="75" y1="15" x2="75" y2="135" stroke="var(--bg)" stroke-width="2"/><line x1="15" y1="75" x2="75" y2="75" stroke="var(--bg)" stroke-width="2"/></svg>`;
  const c = day.comida;
  const fila = (code, what) => `<button type="button" class="list-row" data-receta="${code}">${thumbImg(code, true)}<span class="n"><b>${esc(R(code).name)}</b><small>${what} · ver receta</small></span><span class="chv" aria-hidden="true">›</span></button>`;
  return `
    ${m ? `<h1 class="serif">Esta noche, <em>${esc(short(m[0], true))}</em> con ${esc(short(m[1], true))}.</h1><p class="sub serif">A la estufa ${cocina ? hm(cocina.s) : ''} · a la mesa ${cena ? hm(cena.s) : ''} · menú semana ${wk} de 2</p>
      <div class="card">${fila(m[0], 'Plato fuerte')}${fila(m[1], 'Complemento')}</div>` :
      `<h1 class="serif">Fin de semana, <em>sin menú fijo.</em></h1><p class="sub serif">Usa el método del plato con lo que tengas, o adelanta los desayunos del domingo.</p>`}
    <p class="label">Después de cenar</p>
    <div class="actions" style="margin-top:var(--s2)"><button class="btn wide ${c && c.ok === true ? '' : 'ghost'}" type="button" data-food="ok">Seguí el menú</button><button class="btn wide ${c && c.ok === false ? 'accent' : 'ghost'}" type="button" data-food="off">Me salí</button></div>
    ${c && c.ok === false ? `<label class="sr" for="foodNote">Qué comiste</label><input class="field" id="foodNote" placeholder="¿Qué comiste? Una línea basta" value="${esc(c.nota || '')}">` : ''}
    <p class="label">Para la mañana</p><p class="sub serif" style="font-style:normal;color:var(--ink)">${esc(PX.desayuno)}</p>
    <details class="plate-d" style="margin-top:var(--s3)"><summary>¿Cómo armo el plato? ›</summary><div class="plate">${plate}<div><span><span style="color:var(--slate)">●</span> Mitad verdura</span><span><span style="color:var(--accent)">●</span> Un cuarto proteína, tu palma</span><span><span style="color:var(--ochre)">●</span> Un cuarto leguminosa o arroz</span></div></div></details>`;
}
function recetasHTML(now) {
  const m = menuFor(now), ti = m ? MENU.indexOf(m) : -1;
  const grupos = [['A', 'Platos fuertes'], ['B', 'Complementos'], ['C', 'Dulces y para hornear'], ['D', 'Para llevar']];
  return `<h1 class="serif">Recetas.</h1><p class="sub serif">El menú se repite cada dos semanas. Toca un platillo para ver cómo se hace.</p>
    <p class="label">Menú de dos semanas</p>
    ${MENU.map((x, i) => `<button type="button" class="list-row${i === ti ? ' today' : ''}" data-menu="${i}">${thumbImg(x[0])}<span class="n"><b>${esc(short(x[0]))} + ${esc(short(x[1], true))}</b><small>Semana ${i < 5 ? 1 : 2} · ${DAYS[(i % 5) + 1]}${i === ti ? ' · hoy' : ''}</small></span><span class="chv" aria-hidden="true">›</span></button>`).join('')}
    ${grupos.map(([g, t]) => { const rs = RECETAS.filter((r) => r.code[0] === g); return rs.length ? `<p class="label">${t}</p>${rs.map((r) => `<button type="button" class="list-row" data-receta="${r.code}">${thumbImg(r.code)}<span class="n"><b>${esc(r.name)}</b><small>${esc(r.yield.split(' · ').slice(0, 2).join(' · '))}</small></span><span class="chv" aria-hidden="true">›</span></button>`).join('')}` : ''; }).join('')}`;
}

// Lista de compra: palomitas guardadas en el teléfono por ciclo de dos semanas.
// El ciclo empieza el sábado anterior al lunes de la semana 1 o 3, 5…, para que la compra del fin de semana cuente.
const compraCycle = (d) => Math.floor(Math.floor((progDay(d) + 1) / 7) / 2);
let compraOpen = false;
function compraState(d) {
  const c = compraCycle(d);
  try { const v = JSON.parse(localStorage.getItem('bitacora-compra' + PK) || 'null'); if (v && v.cycle === c && v.checked) return v; } catch (e) {}
  return { cycle: c, checked: {} };
}
function compraSave(v) { try { localStorage.setItem('bitacora-compra' + PK, JSON.stringify(v)); } catch (e) {} }
function compraCount(v) { const total = COMPRA.secciones.reduce((a, x) => a + x[1].length, 0); return `${Object.keys(v.checked).filter((k) => v.checked[k]).length} de ${total} en el carrito`; }
function compraHTML(d) {
  if (!window.COMPRA) return '<h1 class="serif">Lista del súper.</h1><p class="sub serif">Todavía no hay lista.</p>';
  const v = compraState(d);
  return `<h1 class="serif">Lista del súper.</h1><p class="sub serif">Para dos semanas · <span id="compraN">${compraCount(v)}</span></p>
    ${COMPRA.secciones.map(([sec, items], si) => `<p class="label">${esc(sec)}</p>${items.map(([name, qty, uso], ii) => { const id = si + '-' + ii, ok = !!v.checked[id]; return `<label class="row${ok ? ' done' : ''}" style="cursor:pointer"><input type="checkbox" data-compra="${id}" ${ok ? 'checked' : ''} class="chk"><span class="n"><b class="serif" style="font-size:17px">${esc(name)}</b>${qty || uso ? `<small>${esc([qty, uso].filter(Boolean).join(' · '))}</small>` : ''}</span></label>`; }).join('')}`).join('')}
    <p class="label">Notas</p><ul class="rx">${COMPRA.notas.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    <div class="actions"><button class="btn ghost" type="button" data-act="compra-reset">Empezar la lista de nuevo</button></div>`;
}

// ───────── Avance ─────────
// Josué: el avance va por bloques de 12 semanas y los totales salen del horario mismo.
const bloque12 = (d) => addDays(START, PERFIL === 'josue' ? 84 * Math.max(0, Math.floor((progDay(d) - 1) / 84)) : 0);
function avanceJosue(ini) {
  const c = { fuerza: [0, 0], ingles: [0, 0], datos: [0, 0], marca: [0, 0] };
  for (let i = 0; i < 84; i++) {
    const d = addDays(ini, i), done = (S.days[key(d)] || {}).done || {};
    dayPlan(d).forEach((b) => { const s = c[SKILL(b)]; if (s) { s[1]++; if (done[b.id]) s[0]++; } });
  }
  return [['Entreno', 'var(--accent)', 'fuerza', 66], ['Inglés', 'var(--slate)', 'ingles', 53], ['Carrera', 'var(--olive)', 'datos', 40], ['Black Frame', 'var(--ink)', 'marca', 27]]
    .filter(([, , k]) => c[k][1] && (k !== 'marca' || new Date() >= new Date(2027, 2, 1))).map(([n, col, k, r]) => [n, col, c[k][0] / c[k][1], r, c[k][0], c[k][1]]);
}
function renderAvance() {
  const today = midnight(new Date()), pd = progDay(today);
  const ini = bloque12(today), counts = { fuerza: 0, comida: 0 };
  Object.keys(S.days).forEach((k) => {
    const d = fromKey(k); if (d < START) return;
    const day = S.days[k], plan = dayPlan(d);
    plan.forEach((b) => { if (!day.done || !day.done[b.id]) return;
      if (FUERZA[b.act]) counts.fuerza++; else if (b.kind === 'comida' && b.track) counts.comida++; });
  });
  const skills = PERFIL === 'yari' ? [['Gimnasio', 'var(--accent)', counts.fuerza / 48, 66, counts.fuerza, 48], ['Comidas con proteína', 'var(--ochre)', counts.comida / 168, 53, counts.comida, 168]] : avanceJosue(ini);
  const rings = skills.map(([, col, p, r]) => { const c = 2 * Math.PI * r; return `<circle cx="75" cy="75" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="75" cy="75" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-dasharray="${f1(c * Math.min(1, p))} ${f1(c)}" transform="rotate(-90 75 75)"/>`; }).join('');
  const grid = Array.from({ length: 12 }, (_, i) => `<span class="wk" aria-hidden="true">${i + 1}</span>`).join('') + Array.from({ length: 84 }, (_, i) => { const col = i % 12, row = Math.floor(i / 12), n = col * 7 + row, d = addDays(ini, n); let cls = ''; if (d <= today) { const r = ratio(d); cls = r >= 1 ? 'c' : r > 0 ? 'p' : d < today ? 'n' : ''; } if (+d === +today) cls += ' h'; return `<span class="${cls}" title="${d.getDate()} ${MONTHS[d.getMonth()]}"></span>`; }).join('');
  const pesos = (S.perfil.pesos || []).filter((p) => p.peso).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  let pesoHTML = `<p class="sub serif">Escribe tu peso aquí, en ayunas${PERFIL === 'josue' ? ', los lunes y jueves' : ', una vez por semana'}; con dos registros aparece la línea.</p>`;
  if (pesos.length >= 2) {
    // Escala mínima de ±5 lb (±2 kg): dos registros cercanos no se dibujan como una caída fuerte.
    const vals = pesos.map((p) => +p.peso), mn = Math.min(...vals), mx = Math.max(...vals), mid = (mx + mn) / 2, half = Math.max((mx - mn) / 2, PX.peso === 'kg' ? 2 : 5), W = 300, H = 70;
    const pts = vals.map((v, i) => `${f1(10 + i * (W - 20) / (vals.length - 1))},${f1(10 + (mid + half - v) / (2 * half) * (H - 20))}`).join(' ');
    const diff = vals[vals.length - 1] - vals[0], fch = (f) => { const d = fromKey(f); return d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
    pesoHTML = `<p class="big-line">${diff <= 0 ? '−' : '+'}${Math.abs(diff).toFixed(1)} ${PX.peso} desde el primer registro</p><svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Peso: de ${vals[0]} a ${vals[vals.length - 1]} ${PX.peso}"><polyline points="${pts}" fill="none" stroke="var(--ink)" stroke-width="1.6"/><circle cx="${pts.split(' ').pop().split(',')[0]}" cy="${pts.split(' ').pop().split(',')[1]}" r="4" fill="var(--accent)"/></svg><div class="count" style="display:flex;justify-content:space-between"><span>${fch(pesos[0].fecha)} · ${vals[0]} ${PX.peso}</span><span>${fch(pesos[pesos.length - 1].fecha)} · ${vals[vals.length - 1]} ${PX.peso}</span></div>`;
  } else if (pesos.length === 1) pesoHTML = `<p class="big-line">Primer registro: ${esc(pesos[0].peso)} ${PX.peso}. La línea aparece con el segundo.</p>`;
  const hoyMed = (S.perfil.pesos || []).find((p) => p.fecha === key(today)) || {};
  // Marcas de los ejercicios principales: la mejor serie de la primera sesión contra la más reciente.
  const MARCAS = ['Press inclinado con mancuernas', 'Press de hombro con mancuernas', 'Remo a una mano con mancuerna', 'Elevaciones laterales', 'Press de piso con mancuernas', 'Press banca con mancuernas'];
  const marcas = PERFIL !== 'josue' ? '' : MARCAS.map((n) => {
    const hist = Object.keys(S.days).filter((k) => fromKey(k) >= START).sort().map((k) => { const m = S.days[k].ses && S.days[k].ses.main, st = m && m.sets && m.sets[n]; if (!st) return null; const best = st.filter((x) => x && x.ok !== false && numW(x.w)).sort((a, b) => numW(b.w) - numW(a.w) || (b.r || 0) - (a.r || 0))[0]; return best ? fmtW(numW(best.w)) + (best.r ? ' × ' + best.r : ' kg') : null; }).filter(Boolean);
    return hist.length ? `<div class="skill"><span>${esc(n)}</span><b>${hist.length > 1 ? esc(hist[0]) + ' → ' : ''}${esc(hist[hist.length - 1])}</b></div>` : '';
  }).join('');
  const last7 = Array.from({ length: 7 }, (_, i) => S.days[key(addDays(today, -i))]).filter((d) => d && d.sleep);
  const sleepAvg = last7.length ? (last7.reduce((a, d) => a + d.sleep, 0) / last7.length).toFixed(1) : null;
  $('view').innerHTML = `
    <h1 class="serif">${pd < 1 ? `${faltan(1 - pd)}. <em>Esto es el ensayo.</em>` : pd > 84 ? (PERFIL === 'josue' ? `Vas en la semana ${rawWeek(today) + 1}. <em>${carrera(today).fase}.</em>` : 'Programa completo. <em>Doce semanas recorridas.</em>') : `Vas en la semana ${progWeek(today)}. <em>${pd >= 77 ? 'La recta final.' : pd >= 56 ? 'Dos tercios del camino.' : pd >= 28 ? 'Un tercio del camino.' : 'El arranque.'}</em>`}</h1>
    <div class="split"><svg width="136" height="136" viewBox="0 0 150 150" role="img" aria-label="Avance por habilidad" style="flex:none">${rings}</svg>
      <div style="flex:1">${skills.map(([n, col, p, , cnt, tot]) => `<div class="skill"><span><i style="background:${col}"></i>${n}</span><b>${cnt} <small class="count">de ${tot}</small></b></div>`).join('')}</div></div>
    <p class="count" style="margin-top:8px">Hechas sobre las de este bloque de 12 semanas.</p>
    <p class="label">Los 84 días</p><div class="grid84" role="img" aria-label="Días del programa: ${Array.from({ length: 84 }, (_, i) => addDays(ini, i)).filter((d) => d <= today && ratio(d) >= 1).length} cumplidos de 84">${grid}</div>
    <p class="count" style="margin-top:8px">Cada columna es una semana. Lleno: cumplido · medio: parcial · gris: sin marcar · contorno: por venir · aro naranja: hoy.</p>
    <p class="label">Peso y cintura</p>
    <div class="pair" style="margin-top:var(--s2)"><div><label for="peso">Peso en ayunas</label><input class="field" id="peso" inputmode="decimal" placeholder="— ${PX.peso}" value="${esc(hoyMed.peso || '')}"></div><div><label for="cintura">Cintura</label><input class="field" id="cintura" inputmode="decimal" placeholder="— cm" value="${esc(hoyMed.cintura || '')}"></div></div>
    <div class="actions"><button class="btn ghost" type="button" data-act="medidas">Guardar medidas</button><span class="count" id="medMsg" aria-live="polite"></span></div>
    <div style="margin-top:var(--s3)">${pesoHTML}</div>
${PERFIL === 'josue' ? `<p class="label">Marcas de fuerza</p>${marcas || '<p class="sub serif">Aparecen con tu primera sesión: la mejor serie de cada ejercicio principal, de la primera vez a la última.</p>'}<p class="count" style="margin-top:8px">Peso en ${PX.peso} × repeticiones.</p>` : ''}
    <p class="label">Sueño</p><p class="big-line">${sleepAvg ? `Promedio de ${sleepAvg} de 5 en los últimos días registrados.` : 'Responde cada mañana cómo dormiste y aquí verás el promedio.'}</p>
`;
}
// Ajustes: respaldo, nube y Muse. Salieron de Avance para que no se toquen por error.
function openAjustes() {
  showSheet(`<h3 class="serif" id="sheetTitle">Ajustes</h3><p class="sub serif">Perfil de ${esc((window.BITACORA_PLAN && BITACORA_PLAN.nombre) || 'Bitácora')}.</p>
    <p class="label">Respaldo</p><p class="sub serif">${nubeOn() ? 'Tus registros se guardan en el teléfono y en la nube. Aun así, copia el respaldo de vez en cuando' : 'Tus registros viven solo en este teléfono. Copia el respaldo de vez en cuando'} y guárdalo en Notas o mándatelo por correo.</p>
    <div class="actions"><button class="btn ghost" type="button" data-act="backup-copy">Copiar respaldo</button><button class="btn ghost" type="button" data-act="backup-restore">Restaurar respaldo</button></div>
    <div id="backupBox" aria-live="polite"></div>
    <p class="label">Nube y Muse</p><div id="nubeBox"></div>
    <p class="label">Agua</p><p class="sub serif">Vasos al día. El conteo empieza de cero cada mañana.</p>
    <div class="pair"><div><label for="aguaMeta">Meta diaria</label><input class="field" id="aguaMeta" inputmode="numeric" value="${aguaMeta()}"></div><div style="align-self:end"><button class="btn ghost wide" type="button" data-act="agua-meta">Guardar meta</button></div></div>
    <p class="count" id="aguaMsg" aria-live="polite"></p>
    <p class="label">Coach</p><p class="sub serif">El coach dentro de la app todavía no está conectado. Mientras tanto te acompaña Muse por mensaje, con tus mismos datos.</p>
    <div class="actions"><button class="btn ghost wide" type="button" data-sheetclose="1">Cerrar</button></div>`, 'ajustes');
  nubeStatus();
}
function openPeso() {
  const hoy = new Date(), dia = DAYS[hoy.getDay()];
  showSheet(`<h3 class="serif" id="sheetTitle">${dia[0].toUpperCase() + dia.slice(1)} de medidas. <em>¿Cuánto pesas hoy?</em></h3><p class="sub serif">En ayunas, después de ir al baño. ${PERFIL === 'josue' ? 'La cintura, a la altura del ombligo, sin apretar.' : 'La cintura, cada dos semanas.'}</p>
    <div class="pair"><div><label for="sPeso">Peso</label><input class="field" id="sPeso" inputmode="decimal" placeholder="— ${PX.peso}"></div><div><label for="sCintura">Cintura</label><input class="field" id="sCintura" inputmode="decimal" placeholder="— cm"></div></div>
    <p class="sub serif" id="sMsg" aria-live="polite"></p>
    <div class="actions"><button class="btn accent wide" type="button" data-act="medidas-s">Guardar</button></div>
    <div class="actions" style="margin-top:6px"><button class="btn ghost wide" type="button" data-sheetclose="1">Ahora no</button></div>`, 'peso');
}
function guardarMedidas(pi, ci, msg) {
  const k = key(new Date()), peso = numIn(pi.value), cin = numIn(ci.value), kg = PX.peso === 'kg', lo = kg ? 25 : 50, hi = kg ? 320 : 700;
  if (peso === null && cin === null) { msg('Escribe tu peso o tu cintura.'); return false; }
  if (Number.isNaN(peso) || (peso !== null && (peso < lo || peso > hi))) { msg(`El peso no se entendió. Escríbelo en ${kg ? 'kilos' : 'libras'}, solo el número: por ejemplo ${kg ? 70 : 180}.`); pi.focus(); return false; }
  if (Number.isNaN(cin) || (cin !== null && (cin < 30 || cin > 250))) { msg('La cintura no se entendió. Escríbela en centímetros, solo el número: por ejemplo 90.'); ci.focus(); return false; }
  const prev = (S.perfil.pesos || []).find((p) => p.fecha === k) || {};
  S.perfil.pesos = (S.perfil.pesos || []).filter((p) => p.fecha !== k).concat([{ fecha: k, peso: peso !== null ? peso : prev.peso || null, cintura: cin !== null ? cin : prev.cintura || null }]);
  pi.defaultValue = pi.value; ci.defaultValue = ci.value;
  savePerfil(); return true;
}

// ───────── Nube (Cloudflare) ─────────
// La app guarda primero en el teléfono; si hay clave, sube cada día cambiado y baja lo que marcó Muse.
// Cada día lleva la marca de tiempo del servidor: si el servidor tiene algo más nuevo, se combinan sin perder nada.
// En la computadora (localhost) se puede apuntar a un servidor de prueba con localStorage 'bitacora-nube-url'.
const NUBE_URL = (location.hostname === 'localhost' && localStorage.getItem('bitacora-nube-url')) || 'https://bitacora.projectjcc.workers.dev';
const NUBE_KEY = 'bitacora-nube' + PK;
let nube = (() => { try { return JSON.parse(localStorage.getItem(NUBE_KEY) || 'null'); } catch (e) { return null; } })();
const nubeOn = () => !!(nube && nube.key);
function nubeSave() { try { localStorage.setItem(NUBE_KEY, JSON.stringify(nube)); } catch (e) {} }
function nubeMark(k, perfil) { if (k) nube.pend[k] = (nube.pend[k] || 0) + 1; if (perfil) nube.pendP = 1; nubeSave(); nubeFlushSoon(); }
let nubeTimer = null, nubeBusy = false;
function nubeFlushSoon() { clearTimeout(nubeTimer); nubeTimer = setTimeout(nubeSync, 800); }
async function nubeFetch(path, opt = {}) {
  const r = await fetch(NUBE_URL + path, { ...opt, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + nube.key }, cache: 'no-store' });
  if (r.status === 401) { const e = new Error('clave'); e.code = 401; throw e; }
  return r;
}
// Al desmarcar con nube queda done[id] = false hasta subirlo, para que al combinar no reviva la marca vieja.
const sinFalsos = (d) => { for (const i in d.done || {}) if (!d.done[i]) delete d.done[i]; return d; };
const cleanDay = (d) => { const b = JSON.parse(JSON.stringify(d || blank(), noSel)); delete b._sel; return b; };
// Baja lo nuevo del servidor y sube lo pendiente. Devuelve true si todo quedó al día.
async function nubeSync(full) {
  if (!nubeOn() || nubeBusy) return false;
  nubeBusy = true;
  try {
    const r = await nubeFetch('/api/estado?since=' + (full ? 0 : nube.since || 0));
    const st = await r.json();
    let changed = false, otra = false;
    for (const [k, v] of Object.entries(st.days || {})) {
      if (v.updated <= (nube.upd[k] || 0)) continue;
      S.days[k] = nube.pend[k] ? mergeDay(cleanDay(S.days[k]), v.data) : v.data;
      nube.upd[k] = v.updated; changed = true;
    }
    if (st.perfil && st.perfil.updated > (nube.updP || 0)) {
      S.perfil = nube.pendP ? Object.assign({}, st.perfil.data, S.perfil.aguaMeta ? { aguaMeta: S.perfil.aguaMeta } : {}, S.perfil.bancoDesde ? { bancoDesde: S.perfil.bancoDesde } : {}, { pesos: mergePesos(S.perfil.pesos, st.perfil.data.pesos) }) : Object.assign({ pesos: [] }, st.perfil.data);
      nube.updP = st.perfil.updated; changed = true;
    }
    nube.since = st.now;
    for (const k of Object.keys(nube.pend)) {
      const n = nube.pend[k];
      let res = await nubeFetch('/api/dia/' + k, { method: 'PUT', body: JSON.stringify({ base: nube.upd[k] || 0, data: sinFalsos(cleanDay(S.days[k])) }) });
      if (res.status === 409) { const c = await res.json(); S.days[k] = mergeDay(cleanDay(S.days[k]), c.data); nube.upd[k] = c.updated; changed = true; res = await nubeFetch('/api/dia/' + k, { method: 'PUT', body: JSON.stringify({ base: c.updated, data: sinFalsos(cleanDay(S.days[k])) }) }); }
      if (res.ok) { nube.upd[k] = (await res.json()).updated; if (nube.pend[k] === n) { delete nube.pend[k]; sinFalsos(S.days[k]); } else otra = true; }
    }
    if (nube.pendP) {
      let res = await nubeFetch('/api/perfil', { method: 'PUT', body: JSON.stringify({ base: nube.updP || 0, data: S.perfil }) });
      if (res.status === 409) { const c = await res.json(); S.perfil.pesos = mergePesos(S.perfil.pesos, c.data.pesos); nube.updP = c.updated; res = await nubeFetch('/api/perfil', { method: 'PUT', body: JSON.stringify({ base: c.updated, data: S.perfil }) }); }
      if (res.ok) { nube.updP = (await res.json()).updated; nube.pendP = 0; }
    }
    nube.at = Date.now(); nube.err = ''; nubeSave(); saveLocal();
    if (changed && !typing() && !sheet && !(location.hash || '').startsWith('#sesion-')) route();
    else nubeStatus();
    if (otra) nubeFlushSoon(); // se tocó algo mientras subía
    return !Object.keys(nube.pend).length && !nube.pendP;
  } catch (e) {
    nube.err = e.code === 401 ? 'La clave no es correcta.' : 'Sin señal: se sube cuando vuelva.'; nubeSave(); nubeStatus();
    return false;
  } finally { nubeBusy = false; }
}
function mergePesos(a, b) { const m = {}; for (const p of b || []) m[p.fecha] = p; for (const p of a || []) m[p.fecha] = Object.assign({}, m[p.fecha] || {}, p); return Object.values(m); }
const agoTxt = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? 'hace ' + m + ' min' : 'hace ' + Math.round(m / 60) + ' h'; };
function nubeStatus() {
  const box = $('nubeBox'); if (!box) return;
  if (!nubeOn()) {
    box.innerHTML = `<p class="sub serif">Conecta la nube para que tus registros no vivan solo en este teléfono y para que Muse pueda consultarlos y marcarlos. Antes, copia tu respaldo.</p>
      <label class="sr" for="nubeKey">Clave de la app</label><input id="nubeKey" class="field" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pega la clave de la app">
      <div class="actions"><button class="btn accent" type="button" data-act="nube-on">Conectar</button></div><p class="sub serif" id="nubeMsg" aria-live="polite"></p>`;
    return;
  }
  const n = Object.keys(nube.pend).length + (nube.pendP ? 1 : 0);
  box.innerHTML = `<p class="sub serif">${nube.err ? esc(nube.err) : n ? `Faltan ${n} por subir.` : nube.at ? 'Todo en la nube · ' + agoTxt(nube.at) + '.' : 'Conectando…'}</p>
    <div class="actions"><button class="btn ghost" type="button" data-act="nube-sync">Sincronizar ahora</button><button class="btn ghost" type="button" data-act="nube-off">Desconectar</button></div>`;
}
async function nubeConnect(k) {
  k = (k || '').trim();
  if (!/^bit_app_[A-Za-z0-9_-]{20,}$/.test(k)) { $('nubeMsg').textContent = 'Esa no parece la clave de la app. Empieza con «bit_app_».'; return; }
  nube = { key: k, since: 0, upd: {}, pend: {}, pendP: S.perfil.pesos.length ? 1 : 0, at: 0, err: '' };
  // La primera vez sube todo lo que ya hay en el teléfono (combinado con lo que tenga el servidor).
  for (const [dk, d] of Object.entries(S.days)) { const c = cleanDay(d); if (Object.keys(c.done || {}).length || c.sleep || Object.keys(c.ses || {}).length || c.comida || c.cierre) nube.pend[dk] = 1; }
  nubeSave(); $('nubeMsg').textContent = 'Conectando…';
  const ok = await nubeSync(true);
  if (nube.err === 'La clave no es correcta.') { nube = null; try { localStorage.removeItem(NUBE_KEY); } catch (e) {} nubeStatus(); $('nubeMsg').textContent = 'La clave no es correcta. Revísala y vuelve a pegarla.'; return; }
  nubeStatus(); note(ok ? 'Conectado: tus registros ya están en la nube.' : 'Conectado; lo que falte se sube cuando haya señal.');
}

// ───────── Respaldo ─────────
function backupText() { return JSON.stringify({ app: 'bitacora', v: 1, at: new Date().toISOString(), days: S.days, perfil: S.perfil }, noSel); }
async function backupCopy() {
  const txt = backupText(), n = Object.values(S.days).filter((d) => d && (Object.keys(d.done || {}).length || d.sleep || Object.keys(d.ses || {}).length || d.comida || d.cierre)).length;
  try { await navigator.clipboard.writeText(txt); $('backupBox').innerHTML = `<p class="sub serif">Respaldo copiado: ${n} días. Pégalo en Notas o en un correo para ti.</p>`; }
  catch (e) {
    $('backupBox').innerHTML = `<p class="sub serif">No se pudo copiar solo. Mantén el dedo sobre el texto, elige «Seleccionar todo» y luego «Copiar».</p><label class="sr" for="backupOut">Respaldo</label><textarea id="backupOut" readonly></textarea>`;
    const ta = $('backupOut'); ta.value = txt; ta.defaultValue = txt; ta.focus(); ta.select();
  }
}
const DKEY = /^\d{4}-\d\d-\d\d$/, isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
// Revisa la forma del respaldo; devuelve el texto del problema o null si está bien.
function backupCheck(v) {
  if (!isObj(v) || !isObj(v.days)) return 'Ese texto no parece un respaldo de Bitácora.';
  for (const [k, d] of Object.entries(v.days)) {
    if (!DKEY.test(k) || !isObj(d)) return 'El respaldo tiene un día con formato raro (' + String(k).slice(0, 12) + ').';
    if (d.done != null && !isObj(d.done)) return 'El respaldo tiene bloques con formato raro.';
    if (d.ses != null && !isObj(d.ses)) return 'El respaldo tiene sesiones con formato raro.';
  }
  if (v.perfil != null && (!isObj(v.perfil) || (v.perfil.pesos != null && !Array.isArray(v.perfil.pesos)))) return 'El respaldo tiene medidas con formato raro.';
  return null;
}
// Combina sin borrar: lo que ya está en el teléfono gana; del respaldo se toma lo que aquí falta.
function mergeDay(mine, theirs) {
  if (!mine) return JSON.parse(JSON.stringify(theirs));
  const out = Object.assign({}, theirs, mine);
  out.done = Object.assign({}, theirs.done || {}, mine.done || {});
  out.ses = Object.assign({}, theirs.ses || {}, mine.ses || {});
  ['sleep', 'comida', 'cierre'].forEach((f) => { if (!mine[f] && theirs[f]) out[f] = theirs[f]; });
  out.agua = Math.max(mine.agua || 0, theirs.agua || 0) || undefined; if (!out.agua) delete out.agua;
  return out;
}
function backupApply(txt) {
  let v; try { v = JSON.parse(String(txt || '').trim()); } catch (e) { v = null; }
  const bad = backupCheck(v);
  if (bad) { { const msg = bad + ' Revisa que lo pegaste completo.', old = $('backupErr'); if (old) old.textContent = msg; else $('backupBox').insertAdjacentHTML('beforeend', `<p class="sub serif" id="backupErr">${esc(msg)}</p>`); } return; }
  const keys = Object.keys(v.days), pesos = (v.perfil && v.perfil.pesos) || [];
  const nuevos = keys.filter((k) => !S.days[k]).length;
  if (!confirm(`El respaldo trae ${keys.length} días (${nuevos} que no están en este teléfono) y ${pesos.length} medidas. ¿Combinarlo con lo que ya hay aquí? Nada de lo que tienes se borra.`)) return;
  keys.forEach((k) => { S.days[k] = mergeDay(S.days[k], v.days[k]); });
  const mine = S.perfil.pesos || [];
  S.perfil.pesos = mine.concat(pesos.filter((p) => isObj(p) && p.fecha && !mine.some((m) => m.fecha === p.fecha))).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  saveLocal(); keys.forEach((k) => { if (S.dias) saveDay(k); }); savePerfil();
  route(); $('backupBox').innerHTML = `<p class="sub serif">Listo: respaldo combinado, ${keys.length} días revisados.</p>`;
}

// ───────── Coach ─────────
// Número tolerante: «180 lb», «180,5» o « 180 » valen; vacío da null; basura da NaN.
const numIn = (v) => { const t = String(v || '').trim(); if (!t) return null; const m = t.replace(',', '.').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };
function weekSummary() {
  const today = midnight(new Date()), lines = [];
  for (let i = 6; i >= 0; i--) {
    const d = addDays(today, -i), plan = dayPlan(d), day = S.days[key(d)] || blank(), tr = tracked(plan);
    const hechos = tr.filter((b) => day.done && day.done[b.id]).map((b) => b.title), faltan = tr.filter((b) => !(day.done && day.done[b.id])).map((b) => b.title);
    const ses = Object.values(day.ses || {}).map((s) => `${s.type}${s.effort ? ' esfuerzo ' + s.effort : ''}`).join(', ');
    lines.push(`${DAYS[d.getDay()]} ${d.getDate()}: hecho [${hechos.join(', ')}]; pendiente [${faltan.join(', ')}]; sueño ${day.sleep || 's/d'}/5; ${ses ? 'sesiones: ' + ses + '; ' : ''}cierre: ${day.cierre ? (day.cierre.igual ? 'todo según el plan' : [...day.cierre.cambios, day.cierre.nota].filter(Boolean).join(', ')) : 's/d'}; comida: ${day.comida ? (day.comida.ok ? 'siguió el menú' : 'se salió' + (day.comida.nota ? ' (' + day.comida.nota + ')' : '')) : 's/d'}`);
  }
  const pesos = (S.perfil.pesos || []).slice(-4).map((p) => `${p.fecha}: ${p.peso || '—'} ${PX.peso}, cintura ${p.cintura || '—'} cm`).join('; ');
  return `${PERFIL === 'josue' ? `Fase de carrera: ${carrera(today).fase}. ` : ''}Programa de 12 semanas que empieza el ${START.getDate()} de ${MONTHS[START.getMonth()]} de ${START.getFullYear()} (${progDay(today) < 1 ? `hoy es ensayo: faltan ${1 - progDay(today)} días para el arranque` : progDay(today) > 84 ? (PERFIL === 'josue' ? `ya va en la semana ${rawWeek(today) + 1}` : 'el programa ya terminó') : `hoy es día ${progDay(today)}, semana ${progWeek(today)}`}). Objetivos: ${PX.objetivos}. ${PX.vida}\nÚltimos 7 días:\n${lines.join('\n')}\nMedidas recientes: ${pesos || 'sin registros'}.`;
}
function renderCoach() {
  const today = new Date(), k = key(today), last = (S.perfil.pesos || []).find((p) => p.fecha === k) || {};
  $('view').innerHTML = `
    <h1 class="serif">${S.chatMode === 'ingles' ? 'Let’s talk, <em>in English.</em>' : today.getDay() === 0 ? 'Domingo de <em>revisión.</em>' : 'Tu coach, <em>cuando lo necesites.</em>'}</h1>
    <div class="pair"><div><label for="peso">Peso en ayunas</label><input class="field" id="peso" inputmode="decimal" placeholder="— ${PX.peso}" value="${esc(last.peso || '')}"></div><div><label for="cintura">Cintura</label><input class="field" id="cintura" inputmode="decimal" placeholder="— cm" value="${esc(last.cintura || '')}"></div></div>
    <div class="actions"><button class="btn ghost" type="button" data-act="medidas">Guardar medidas</button></div>
    <div class="chips"><button type="button" data-chip="resumen">Resumen de la semana</button><button type="button" data-chip="ajustes">¿Qué ajusto?</button><button type="button" data-chip="ingles" aria-pressed="${S.chatMode === 'ingles'}">${S.chatMode === 'ingles' ? 'Volver al español' : 'Practicar inglés'}</button></div>
    <div class="msgs" id="msgs" aria-live="polite">${S.chat.map((m) => m.role === 'user' ? `<div class="msg me">${esc(m.content)}</div>` : `<div class="msg"><span class="who">Coach</span><p class="serif">${esc(m.content)}</p></div>`).join('')}</div>
    <form class="composer" id="composer"><label class="sr" for="msgIn">Mensaje para el coach</label><textarea id="msgIn" rows="1" placeholder="${S.chatMode === 'ingles' ? 'Write in English…' : 'Escribe…'}"></textarea><button class="btn accent" type="submit" aria-label="Enviar">↑</button></form>`;
}
async function coachSend(text, hidden) {
  const sys = S.chatMode === 'ingles'
    ? 'You are a friendly English conversation partner for an upper-intermediate Mexican Spanish speaker. Keep replies short (under 80 words), ask one question back, and at the end add a line in Spanish starting with "Corrección:" fixing up to two of their mistakes, or "Sin errores" if none.'
    : 'Eres el coach personal del usuario dentro de su app Bitácora. Hablas en español mexicano, directo y cálido, sin rodeos ni listas largas; máximo 150 palabras. Basa tus consejos en sus datos reales y propone ajustes concretos y pequeños. No des consejo médico; si algo parece de salud, sugiere consultar a un profesional.';
  if (!hidden) S.chat.push({ role: 'user', content: text });
  const history = S.chat.slice(-10);
  const msgs = [{ role: 'user', content: `${sys}\n\nContexto de sus datos:\n${weekSummary()}\n\n(Comienza la conversación.)` }, { role: 'assistant', content: S.chatMode === 'ingles' ? 'Ready.' : 'Entendido.' }, ...history];
  if (hidden) msgs.push({ role: 'user', content: text });
  renderCoach();
  const box = $('msgs'), el = document.createElement('div');
  el.className = 'msg'; el.innerHTML = '<span class="who">Coach</span><p class="serif">Pensando…</p>'; box.appendChild(el);
  el.scrollIntoView({ block: 'nearest' });
  try { const t = await ask(msgs, (x) => { el.querySelector('p').textContent = x; }); S.chat.push({ role: 'assistant', content: t }); }
  catch (e) { el.querySelector('p').textContent = askError(e); if (!hidden) S.chat.pop(); }
  try { sessionStorage.setItem('bitacora-chat', JSON.stringify({ chat: S.chat.slice(-20), mode: S.chatMode })); } catch (e) {}
}


// ───────── Preguntas del día (hojas emergentes) ─────────
// «Ahora no» se recuerda en el teléfono por fecha (sobrevive a que iOS cierre la app); se limpian las de hace más de 3 días.
const OMIT = 'bitacora-omitir' + PK;
const omitted = () => { try { return JSON.parse(localStorage.getItem(OMIT) || '{}') || {}; } catch (e) { return {}; } };
const dismissed = (id) => !!omitted()[id];
const dismiss = (id) => {
  try {
    const o = omitted(), lim = key(addDays(new Date(), -3));
    Object.keys(o).forEach((k) => { const m = k.match(/\d{4}-\d\d-\d\d$/); if (!m || m[0] < lim) delete o[k]; });
    o[id] = 1; localStorage.setItem(OMIT, JSON.stringify(o));
  } catch (e) {}
  const m = id.match(/^cierre-(.+)$/); if (m && S.days[m[1]]) delete S.days[m[1]]._sel;
};
let sheet = null;
function closeSheet() { sheet = null; $('sheetRoot').innerHTML = ''; }
// «Ahora no», tocar fuera o Escape: el sueño, el cierre y el peso no vuelven a preguntar hoy; las demás solo se cierran.
function closeAny() {
  const k = key(new Date());
  if (sheet === 'sleep') dismiss('sleep-' + k); else if (sheet && sheet.startsWith('cierre:')) dismiss('cierre-' + sheet.split(':')[1]); else if (sheet === 'peso') dismiss('peso-' + k);
  closeSheet();
}
// Cabecera fija de cada hoja: la barrita para deslizar hacia abajo y el botón de cerrar, siempre a la vista aunque bajes.
const SHEET_TOP = '<div class="sheet-top"><div class="grab" aria-hidden="true"></div><button type="button" class="sheet-x" data-sheetclose="1" aria-label="Cerrar"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div>';
function showSheet(html, id, keep) {
  const cur = $('sheetRoot').querySelector('.sheet');
  if (keep && cur && sheet === id) { const y = cur.scrollTop; cur.innerHTML = SHEET_TOP + html; cur.scrollTop = y; return; }
  sheet = id;
  $('sheetRoot').innerHTML = `<div class="sheet-bg" data-sheetbg="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle">${SHEET_TOP}${html}</div></div>`;
  const dlg = $('sheetRoot').querySelector('.sheet'); dlg.setAttribute('tabindex', '-1'); dlg.focus({ preventScroll: true });
}
// Deslizar la hoja hacia abajo la cierra (desde la cabecera, o desde cualquier parte si ya está arriba del todo).
{
  let drag = null;
  document.addEventListener('touchstart', (e) => {
    const sh = e.target.closest && e.target.closest('.sheet');
    if (!sh || e.touches.length !== 1 || e.target.closest('input,textarea,video,.clip')) { drag = null; return; }
    drag = { sh, y0: e.touches[0].clientY, t0: Date.now(), dy: 0, top: !!e.target.closest('.sheet-top'), on: false };
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    if (!drag) return;
    const dy = e.touches[0].clientY - drag.y0;
    if (!drag.on) { if (dy > 8 && (drag.top || drag.sh.scrollTop <= 0)) { drag.on = true; drag.sh.style.transition = 'none'; drag.sh.style.animation = 'none'; } else if (dy < -4 || drag.sh.scrollTop > 0) { drag = null; return; } else return; }
    drag.dy = Math.max(0, dy - 8); drag.sh.style.transform = `translateY(${drag.dy}px)`;
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (!drag || !drag.on) { drag = null; return; }
    const { sh, dy, t0 } = drag, fast = dy / Math.max(1, Date.now() - t0) > 0.5; drag = null;
    sh.style.transition = 'transform .25s ease';
    if (dy > 110 || (fast && dy > 40)) { sh.style.transform = 'translateY(100%)'; setTimeout(closeAny, 200); }
    else sh.style.transform = '';
  });
}
function checkPrompts() {
  if (sheet || (location.hash || '').startsWith('#sesion-') || typing()) return;
  if (PERFIL === 'josue') return; // Josué (31 dic 2026): nada tapa la pantalla Hoy; sueño, peso y cierre están al final de la lista.
  const now = new Date(), k = key(now), h = now.getHours() + now.getMinutes() / 60, day = getDay(k);
  if (h >= 3 && h < 21 && !day.sleep && !dismissed('sleep-' + k)) {
    showSheet(`<h3 class="serif" id="sheetTitle">${h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'}. <em>¿Qué tal dormiste?</em></h3><p class="sub serif">Del 1, muy mal, al 5, de maravilla.</p>
      <div class="scale" role="group" aria-label="Calidad del sueño">${[1, 2, 3, 4, 5].map((v) => `<button type="button" data-ssleep="${v}">${v}</button>`).join('')}</div>
      <div class="actions"><button class="btn ghost wide" type="button" data-sclose="sleep-${k}">Ahora no</button></div>`, 'sleep');
    return;
  }
  if (PX.pesoDias.includes(now.getDay()) && h >= PX.pesoHora && h < 21 && !(S.perfil.pesos || []).some((p) => p.fecha === k && p.peso) && !dismissed('peso-' + k)) { openPeso(); return; }
  const yk = key(addDays(now, -1)), yday = S.days[yk];
  const target = h >= cierreHour(now) ? k : h < 12 && yday && Object.keys(yday.done || {}).length ? yk : null;
  if (target && !getDay(target).cierre && !dismissed('cierre-' + target)) openCierre(target);
}
function openCierre(dk) {
  const tday = getDay(dk), isToday = dk === key(new Date()), sel = (tday._sel = tday._sel || {});
  showSheet(`<h3 class="serif" id="sheetTitle">${isToday ? 'Cierre del día.' : 'Antes de empezar, sobre ayer.'} <em>¿Algo fue distinto?</em></h3>
    <p class="sub serif">Marca lo que cambió; si todo salió según el plan, toca «Sin cambios».</p>
    <div class="opts">${CAMBIOS.map((c, i) => `<button type="button" data-scambio="${i}" aria-pressed="${!!sel[i]}">${c}</button>`).join('')}</div>
    <label class="sr" for="cierreNota">Detalle</label><input class="field" id="cierreNota" placeholder="Detalle, si quieres: qué comiste, a qué hora…" style="margin-top:12px">
    <div class="actions"><button class="btn wide" type="button" data-scierre="igual">Sin cambios</button><button class="btn accent wide" type="button" data-scierre="cambios">Guardar cambios</button></div>
    <div class="actions" style="margin-top:6px"><button class="btn ghost wide" type="button" data-sclose="cierre-${dk}">Ahora no</button></div>`, 'cierre:' + dk);
}
// Videos de fuerza: miniatura junto al nombre; un toque la agranda y otro la regresa.
const toggleClip = (v) => { v.classList.toggle('big'); v.setAttribute('aria-expanded', v.classList.contains('big')); };
document.addEventListener('click', (e) => { const v = e.target.closest('.clip.mini'); if (v) toggleClip(v); });
document.addEventListener('keydown', (e) => { const v = e.target.closest && e.target.closest('.clip.mini'); if (v && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleClip(v); } });
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-ssleep],[data-sclose],[data-scambio],[data-scierre],[data-sheetbg],[data-sheetclose]');
  if (!t || !sheet) return;
  if (t.dataset.sheetbg && e.target !== t) return;
  const k = key(new Date());
  if (t.dataset.sheetbg || t.dataset.sheetclose) { closeAny(); return; }
  if (t.dataset.ssleep) { getDay(k).sleep = +t.dataset.ssleep; saveDay(k); closeSheet(); route(); setTimeout(checkPrompts, 500); return; }
  if (t.dataset.sclose) { dismiss(t.dataset.sclose); closeSheet(); route(); return; }
  const dk = sheet.split(':')[1], day = getDay(dk);
  if (t.dataset.scambio) { const i = +t.dataset.scambio; day._sel = day._sel || {}; day._sel[i] = !day._sel[i]; t.setAttribute('aria-pressed', !!day._sel[i]); return; }
  if (t.dataset.scierre) {
    const nota = ($('cierreNota').value || '').trim().slice(0, 400), sel = day._sel || {};
    const cambios = t.dataset.scierre === 'igual' ? [] : CAMBIOS.filter((_, i) => sel[i]);
    if (t.dataset.scierre === 'cambios' && !cambios.length && !nota) { $('cierreNota').focus(); $('cierreNota').placeholder = 'Marca un cambio o escribe qué fue distinto'; return; }
    day.cierre = { igual: !cambios.length && !nota, cambios, nota, at: Date.now() };
    if (cambios.includes(CAMBIOS[0])) day.comida = { ok: false, nota: nota || (day.comida && day.comida.nota) || '' };
    delete day._sel; saveDay(dk); closeSheet(); route();
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet) closeAny(); });

// ───────── Navegación y eventos ─────────
let vista = null; // última vista dibujada
function route() {
  const h = (location.hash || '#hoy').slice(1), now = new Date(), pd = progDay(now);
  // Coach salió de la barra hasta que esté conectado; un enlace viejo a #coach abre Avance.
  const name = h.startsWith('sesion-') ? 'sesion' : ['hoy', 'semana', 'mesa', 'avance'].includes(h) ? h : h === 'coach' ? 'avance' : 'hoy';
  $('dayNo').textContent = pd > 84 ? (PERFIL === 'josue' ? `Semana ${rawWeek(now) + 1}` : 'Programa completo') : pd >= 1 ? `Día ${pd} de 84` : `${faltan(1 - pd)} · ensayo`;
  $('dateTxt').textContent = `${DAYS[now.getDay()]} ${now.getDate()} · ${MONTHS[now.getMonth()]}`;
  const v = $('view'), same = vista === name, abiertos = same ? [...v.querySelectorAll('details')].map((d, i) => d.open ? i : -1).filter((i) => i >= 0) : [], y = window.scrollY || 0;
  if (!same) { v.classList.remove('view'); void v.offsetWidth; v.classList.add('view'); }
  if (!h.startsWith('sesion-')) { document.body.classList.remove('in-session', 'has-rest'); $('restRoot').innerHTML = ''; clearInterval(tick); wake(false); }
  document.querySelectorAll('nav a').forEach((a) => a.setAttribute('aria-current', a.getAttribute('href') === '#' + name ? 'page' : 'false'));
  if (name === 'sesion') { vista = name; return startSession(h.slice(7)); }
  ({ hoy: renderHoy, semana: renderSemana, mesa: renderMesa, avance: renderAvance, coach: renderCoach })[name]();
  vista = name; v.querySelectorAll('details[open]').forEach((d) => { if (!d.parentElement.closest('details:not([open])')) fotos(d); });
  // Al redibujar la misma vista (volver a la app, sincronía con la nube) las recetas abiertas siguen abiertas.
  if (abiertos.length) { const ds = v.querySelectorAll('details'); abiertos.forEach((i) => { if (ds[i]) { ds[i].open = true; fotos(ds[i]); } }); window.scrollTo(0, y); }
}
// Las fotos de receta se piden al abrir la receta (Safari no siempre carga las perezosas dentro de un details).
function fotos(el) { el.querySelectorAll('img[data-src]').forEach((i) => { if (i.closest('details:not([open])')) return; i.src = i.dataset.src; i.removeAttribute('data-src'); }); }
document.addEventListener('toggle', (e) => { if (e.target.open) fotos(e.target); }, true);
window.addEventListener('hashchange', () => { weekSel = (location.hash === '#semana') ? weekSel : null; route(); window.scrollTo(0, 0); });

document.addEventListener('click', (e) => {
  const t = e.target.closest('button,[data-wsel]'); if (!t) return;
  const k = key(new Date());
  if (t.dataset.toggle) {
    const dk = sheet && sheet.startsWith('dia:') ? sheet.slice(4) : k, day = getDay(dk);
    const id = t.dataset.toggle, hecho = !day.done[id], b = dayPlan(fromKey(dk)).find((x) => x.id === id);
    marcar(dk, id, hecho); aviso((b ? b.title : 'Bloque') + (hecho ? ': hecho' : ': sin marcar'), () => marcar(dk, id, !hecho)); return;
  }
  if (t.dataset.act === 'ajustes') { if (sheet) closeSheet(); openAjustes(); return; }
  if (t.dataset.dia) { openDia(t.dataset.dia); return; }
  if (t.dataset.mesa) { mesaTab = t.dataset.mesa; renderMesa(); window.scrollTo(0, 0); return; }
  if (t.dataset.receta) { openReceta([t.dataset.receta]); return; }
  if (t.dataset.menu) { openReceta(MENU[+t.dataset.menu]); return; }
  if (t.dataset.sleep) { getDay(k).sleep = +t.dataset.sleep; saveDay(k); route(); return; }
  if (t.dataset.agua) {
    const antes = getDay(k).agua || 0, pon = (v) => { getDay(k).agua = v; saveDay(k); route(); };
    pon(Math.max(0, antes + +t.dataset.agua)); aviso(`Agua: ${getDay(k).agua} de ${aguaMeta()}`, () => pon(antes)); return;
  }
  if (t.dataset.act === 'deshacer') { const f = avisoFn; avisoFn = null; $('aviso').hidden = true; if (f) f(); return; }
  if (t.dataset.act === 'peso') { openPeso(); return; }
  if (t.dataset.act === 'cerrar-dia') { openCierre(k); return; }
  if (t.dataset.act === 'agua-meta') { const v = Math.round(numIn($('aguaMeta').value)); if (!(v >= 1 && v <= 20)) { $('aguaMsg').textContent = 'Escribe un número de vasos entre 1 y 20.'; return; } S.perfil.aguaMeta = v; savePerfil(); $('aguaMsg').textContent = 'Meta guardada: ' + v + ' vasos al día.'; route(); return; }
  if (t.dataset.wsel) { weekSel = +t.dataset.wsel; renderSemana(); return; }
  if (t.dataset.food) { const day = getDay(k), ok = t.dataset.food === 'ok'; day.comida = { ok, nota: ok ? '' : (day.comida && day.comida.nota) || '' }; saveDay(k); renderMesa(); return; }
  if (t.dataset.chip) {
    if (t.dataset.chip === 'ingles') { S.chatMode = S.chatMode === 'ingles' ? 'coach' : 'ingles'; S.chat = []; renderCoach(); return; }
    coachSend(t.dataset.chip === 'resumen' ? 'Hazme el resumen de mi semana: qué cumplí, qué patrón ves y una sola cosa que debería cambiar.' : 'Con mis datos, ¿qué ajuste concreto me recomiendas para la próxima semana?'); return;
  }
  if (t.dataset.act === 'compra-reset') { if (confirm('¿Quitar todas las palomitas de la lista de compra?')) { compraSave({ cycle: compraCycle(new Date()), checked: {} }); compraOpen = true; renderMesa(); } return; }
  if (t.dataset.act === 'backup-copy') { backupCopy(); return; }
  if (t.dataset.act === 'nube-on') { nubeConnect($('nubeKey').value); return; }
  if (t.dataset.act === 'nube-sync') { nube.err = ''; nubeStatus(); nubeSync(); return; }
  if (t.dataset.act === 'nube-off') { if (confirm('¿Desconectar este teléfono de la nube? Tus registros se quedan aquí y en la nube; solo deja de sincronizar.')) { nube = null; try { localStorage.removeItem(NUBE_KEY); } catch (e) {} nubeStatus(); } return; }
  if (t.dataset.act === 'backup-restore') { $('backupBox').innerHTML = `<label class="sr" for="restoreIn">Respaldo</label><textarea id="restoreIn" placeholder="Pega aquí el respaldo que copiaste"></textarea><div class="actions"><button class="btn accent" type="button" data-act="backup-apply">Revisar y restaurar</button></div>`; $('restoreIn').focus(); return; }
  if (t.dataset.act === 'backup-apply') { backupApply($('restoreIn').value); return; }
  if (t.dataset.act === 'medidas') { if (guardarMedidas($('peso'), $('cintura'), (m) => { $('medMsg').textContent = m; })) { renderAvance(); $('medMsg').textContent = 'Medidas guardadas.'; } return; }
  if (t.dataset.act === 'medidas-s') { if (guardarMedidas($('sPeso'), $('sCintura'), (m) => { $('sMsg').textContent = m; })) { closeSheet(); route(); note('Medidas guardadas.'); } return; }
  if (!sess) return;
  audioOn();
  if (t.dataset.act === 'play') { if (sess.runStart) { sess.acc += Date.now() - sess.runStart; sess.runStart = null; } else { sess.runStart = Date.now(); wake(true); } renderSesion(); }
  else if (t.dataset.act === 'next') { (sess.spent = sess.spent || [])[sess.idx] = elapsed(); sess.acc = 0; sess.runStart = sess.runStart ? Date.now() : null; sess.idx++; renderSesion(); window.scrollTo(0, 0); }
  else if (t.dataset.act === 'end') { sess.ending = true; renderSesion(); setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50); }
  else if (t.dataset.act === 'unend') { sess.ending = false; renderSesion(); }
  else if (t.dataset.act === 'suave' || t.dataset.act === 'banco') {
    const banco = t.dataset.act === 'banco';
    if (banco) { S.perfil.bancoDesde = sess.variante === 'sin' ? sess.dayKey : 'no'; savePerfil(); }
    const d = fromKey(sess.dayKey), b = dayPlan(d).find((x) => x.id === sess.blockId), n = sesion2027(b, d, banco ? !!sess.suave : !sess.suave);
    Object.assign(sess, { suave: n.suave, variante: n.variante, prev: n.prev, list: n.list, parts: n.parts, subtitle: n.subtitle }); persistSess(); renderSesion();
  }
  else if (t.dataset.act === 'save') saveSession();
  else if (t.dataset.act === 'discard') { if (confirm('¿Descartar esta sesión? No se guarda nada de ella.')) { sess = null; dropSess(); clearInterval(tick); location.hash = '#hoy'; } return; }
  else if (t.dataset.act === 'rest') { sess.rest = Date.now(); if (!sess.runStart) sess.runStart = Date.now(); tickSession(); }
  else if (t.dataset.act === 'rest-skip') { sess.rest = null; tickSession(); }
  else if (t.dataset.effort) { sess.effort = +t.dataset.effort; renderSesion(); }
  else if (t.dataset.rpe) { const r = sess.rpe = sess.rpe || {}, v = +t.dataset.rpe; r[t.dataset.ex] = r[t.dataset.ex] === v ? undefined : v; renderSesion(); }
  else if (t.dataset.usar) { const n = t.dataset.usar, ei = sess.list.findIndex((x) => x[0] === n), arr = sess.sets[n] = sess.sets[n] || []; for (let i = 0; i < sess.list[ei][1]; i++) { arr[i] = arr[i] || {}; arr[i].w = t.dataset.uw; } renderSesion(); }
  else if (t.dataset.f === 'ok' && sess.simple) {
    const arr = sess.sets[t.dataset.ex] = sess.sets[t.dataset.ex] || [{}], s = arr[0], wi = $('w' + t.dataset.ei + '-0'); s.ok = !s.ok;
    if (s.ok && wi && !s.w && wi.value) s.w = wi.value;
    if (s.ok && !sess.runStart) sess.runStart = Date.now();
    const caja = t.closest('.ex'); caja.classList.toggle('ok', s.ok); t.classList.toggle('ghost', !s.ok); t.setAttribute('aria-pressed', s.ok); t.textContent = s.ok ? 'Hecho ✓' : 'Marcar hecho'; tickSession();
  }
  else if (t.dataset.f === 'ok') {
    const arr = sess.sets[t.dataset.ex] = sess.sets[t.dataset.ex] || []; const s = arr[+t.dataset.si] = arr[+t.dataset.si] || {}; s.ok = !s.ok;
    if (s.ok) {
      // Al confirmar, lo prellenado (la vez pasada o las reps meta) queda guardado como la serie de hoy.
      const wi = $('w' + t.dataset.ei + '-' + t.dataset.si), ri = $('r' + t.dataset.ei + '-' + t.dataset.si);
      if (wi) { if (!s.w && wi.value) s.w = wi.value; wi.classList.remove('prev'); }
      if (ri) { if (!s.r) s.r = ri.value || (/^\d+$/.test(ri.placeholder) ? ri.placeholder : ''); if (!ri.value && s.r) ri.value = s.r; ri.classList.remove('prev'); }
      // Descanso del ejercicio (en pareja: ninguno, se pasa directo al siguiente).
      const ex = sess.list[+t.dataset.ei], rl = ex && ex[3] != null ? ex[3] : REST;
      if (rl > 0) { sess.restLen = rl; sess.rest = Date.now(); } else sess.rest = null;
      if (!sess.runStart) sess.runStart = Date.now();
    }
    t.setAttribute('aria-pressed', s.ok); tickSession();
  }
  else if (t.dataset.check != null) { sess.checks[t.dataset.check] = !sess.checks[t.dataset.check]; renderSesion(); }
  else if (t.dataset.ask) sessionAsk(t.dataset.ask);
  persistSess();
});
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'msgIn') { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 160) + 'px'; return; }
  if (sess && t.dataset.ex) { const arr = sess.sets[t.dataset.ex] = sess.sets[t.dataset.ex] || []; const s = arr[+t.dataset.si] = arr[+t.dataset.si] || {}; s[t.dataset.f] = t.value; t.classList.remove('prev'); }
  else if (sess && t.id === 'sText') sess.text = t.value;
  else if (sess && t.id === 'sNotes') sess.notes = t.value;
  else return;
  persistSess();
});
document.addEventListener('change', (e) => {
  const c = e.target.dataset && e.target.dataset.compra;
  if (c) { const v = compraState(new Date()); v.checked[c] = e.target.checked; if (!e.target.checked) delete v.checked[c]; compraSave(v); e.target.closest('.row').classList.toggle('done', e.target.checked); $('compraN').textContent = compraCount(v); }
});
document.addEventListener('toggle', (e) => { if (e.target.id === 'compra') compraOpen = e.target.open; }, true);
document.addEventListener('change', (e) => { if (e.target.id === 'foodNote') { const k = key(new Date()), day = getDay(k); day.comida = { ok: false, nota: e.target.value.slice(0, 300) }; e.target.defaultValue = e.target.value; saveDay(k); } });
document.addEventListener('submit', (e) => { if (e.target.id !== 'composer') return; e.preventDefault(); const v = $('msgIn').value.trim(); if (v) coachSend(v.slice(0, 2000)); });

try { const c = JSON.parse(sessionStorage.getItem('bitacora-chat') || 'null'); if (c) { S.chat = c.chat || []; S.chatMode = c.mode || 'coach'; } } catch (e) {}
loadLocal();
if (!location.hash || location.hash === '#hoy') { const x = loadSess(); if (resumable() && x) location.hash = '#sesion-' + x.blockId; }
route(); setTimeout(checkPrompts, 700); connect().then(() => setTimeout(checkPrompts, 300));
// No volver a dibujar si hay algo a medio escribir (mensaje al coach, peso, nota): se perdería.
function typing() {
  const v = $('view'), a = document.activeElement;
  if (a && v.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.type !== 'checkbox') return true;
  return [...v.querySelectorAll('input:not([type=checkbox]),textarea')].some((x) => x.value !== x.defaultValue);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!typing()) route(); checkPrompts(); nubeSync(); if (sess && (location.hash || '').startsWith('#sesion-')) wake(true); } });
nubeSync(); setInterval(() => { if (!document.hidden) nubeSync(); }, 60000);
let lastKey = key(new Date());
setInterval(() => { const h = location.hash || '#hoy'; if (key(new Date()) !== lastKey) { if (!typing()) { lastKey = key(new Date()); route(); } } else if (h === '#hoy' && !sheet) renderHoy(); checkPrompts(); }, 30000);
}
