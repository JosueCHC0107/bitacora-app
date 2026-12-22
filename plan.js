// Horario de Bitácora: compartido por la app (navegador) y el servidor (Cloudflare Worker, para Muse).
// Es un script normal, sin build: deja todo en globalThis.BITACORA_PLAN.
(function (g) {
  const B = (id, s, e, kind, title, sub, o = {}) => Object.assign({ id, s, e, kind, title, sub, track: true }, o);
  const T = (h, m = 0) => h + m / 60;
  function dayPlanJosue(d) {
    const w = d.getDay();
    const desayuno = B('desayuno', T(5, 15), T(5, 30), 'comida', 'Desayuno', 'Muffins de huevo del domingo');
    const ida = B('ida', T(5, 30), T(6, 30), 'ingles', 'Noticias y novedades', 'Podcast en inglés, camino al trabajo');
    const toefl = (s) => B('regreso', s, s + 1, 'ingles', 'Podcast TOEFL', 'Camino a casa · puede cambiar');
    const bano = (id, s, e) => B(id, s, e, 'cuidado', 'Baño', 'Ducha y ropa limpia', { track: false });
    const sleep = B('dormir', 22, T(5, 15), 'sueno', 'Dormir', 'Siete horas y cuarto', { track: false });
    if (w >= 1 && w <= 5) {
      const ms = T(19, 20), me = w === 3 ? T(20, 5) : T(20, 20);
      const main = {
        1: B('main', ms, me, 'entreno', 'Hombro y brazos', 'Boxeo 20 min + fuerza 40 min', { act: 'fA', box: true }),
        2: B('main', ms, me, 'datos', 'Análisis de datos', 'Concepto nuevo · 60 min', { act: 'datos', mode: 'concepto' }),
        3: B('main', ms, me, 'entreno', 'Pecho alto y espalda alta', 'Fuerza · 45 min', { act: 'fB' }),
        4: B('main', ms, me, 'datos', 'Análisis de datos', 'Práctica con datos reales · 60 min', { act: 'datos', mode: 'practica' }),
        5: B('main', ms, me, 'entreno', 'Pierna y hombro lateral', 'Boxeo 20 min + fuerza 40 min', { act: 'fC', box: true })
      }[w];
      const list = [desayuno, ida, B('trabajo', 7, 17, 'trabajo', 'Trabajo', 'Hasta las 5:00', { track: false }), toefl(17),
        B('descanso', 18, T(18, 35), 'cuidado', 'Descanso', 'Al menos 15 minutos, sin pantalla', { track: false }),
        B('cocina', T(18, 35), T(19, 20), 'comida', 'Cocina', 'La cena: plato fuerte del menú', { act: 'mesa' }), main,
        bano('bano2', me, T(20, 35)), B('cena', T(20, 35), T(21, 10), 'comida', 'Cena', 'Método del plato', { track: false, act: 'mesa' })];
      if (w <= 4) list.push(w % 2 ? B('corto', T(21, 15), T(21, 45), 'ingles', 'Diario en inglés', 'Diez líneas, en cama', { act: 'diario' }) : B('corto', T(21, 15), T(21, 45), 'ingles', 'Lectura en inglés', 'Finanzas y datos, en cama', { act: 'lectura' }));
      return [...list, sleep];
    }
    if (w === 6) return [desayuno, ida, B('trabajo', 7, 12, 'trabajo', 'Trabajo', 'Hasta las 12:00', { track: false }), toefl(12),
      B('comida', 13, 14, 'comida', 'Comida', 'Método del plato', { track: false }), B('main', T(15, 30), T(16, 45), 'entreno', 'Torso completo', 'Fuerza · sesión larga', { act: 'fD' }),
      bano('bano', T(16, 45), 17), B('datos', 18, T(19, 30), 'datos', 'Análisis de datos', 'Mini proyecto de la semana · 90 min', { act: 'datos', mode: 'proyecto' }), sleep];
    return [B('prep', 10, 12, 'comida', 'Desayunos de la semana', 'Muffins y bases opcionales'), B('revision', 12, 12.5, 'coach', 'Revisión con el coach', 'Peso, cintura y la semana', { act: 'coach' }), sleep];
  }
  // Yari (perfil de prueba desde el 14 dic 2026): gimnasio comercial, enfoque glúteo; come con Josué.
  function dayPlanYari(d) {
    const w = d.getDay();
    const desayuno = B('desayuno', 8, T(8, 20), 'comida', 'Desayuno con proteína', 'Café + huevos o yogur griego');
    // Domingo: se pesa en ayunas antes del desayuno, así que el desayuno va después.
    const comida = B('comida', 13, T(13, 30), 'comida', 'Comida con proteína', 'Fruta + yogur, huevo, queso o atún');
    const cena = B('cena', T(20, 35), T(21, 10), 'comida', 'Cena con Josué', 'Tu porción: palma de proteína, mitad verdura', { track: false, act: 'mesa' });
    const pantallas = B('pantallas', T(22, 30), 23, 'cuidado', 'Pantallas fuera', 'Media hora antes de dormir', { track: false });
    const sleep = B('dormir', 23, 8, 'sueno', 'Dormir', 'Nueve horas', { track: false });
    if (w >= 1 && w <= 5) {
      const gym = {
        1: B('main', T(18, 20), T(19, 20), 'entreno', 'Glúteo A', 'Hip thrust y cadera · 60 min', { act: 'gluteoA' }),
        2: B('main', T(18, 20), T(19, 20), 'entreno', 'Torso', 'Espalda, pecho y hombro · 60 min', { act: 'torso' }),
        3: B('main', T(18, 30), 19, 'cuidado', 'Caminar 30 min', 'Opcional: descanso activo', { track: false }),
        4: B('main', T(18, 20), T(19, 20), 'entreno', 'Glúteo B', 'Pierna y glúteo · 60 min', { act: 'gluteoB' }),
        5: B('main', T(18, 30), 19, 'cuidado', 'Caminar 30 min', 'Opcional: descanso activo', { track: false })
      }[w];
      return [desayuno, B('trabajo', 9, 13, 'trabajo', 'Trabajo', 'Hasta la 1:00', { track: false }), comida,
        B('trabajo2', T(13, 30), 18, 'trabajo', 'Trabajo', 'Hasta las 6:00', { track: false }), gym, cena, pantallas, sleep];
    }
    if (w === 6) return [desayuno, B('main', T(9, 15), T(10, 15), 'entreno', 'Cuerpo completo', 'Glúteo, espalda y pecho · 60 min', { act: 'completo' }),
      comida, cena, pantallas, sleep];
    return [desayuno, B('revision', T(8, 30), T(8, 45), 'coach', 'Peso y revisión', 'Peso en ayunas y la semana', { act: 'coach' }), comida, cena, pantallas, sleep];
  }

  const tracked = (plan) => plan.filter((b) => b.track);
  const CAMBIOS = ['Comí fuera del menú', 'Cambié de horario', 'Me salté una sesión', 'Dormí menos de lo planeado', 'Otro cambio'];
  // Perfiles: cada persona tiene su horario, su fecha de arranque y la hora mínima del cierre del día.
  const PERFILES = {
    josue: { nombre: 'Josué', START: new Date(2027, 0, 4), dayPlan: dayPlanJosue, cierreMin: 21 },
    yari: { nombre: 'Yari', START: new Date(2026, 11, 14), dayPlan: dayPlanYari, cierreMin: 22 }
  };
  function forPerfil(id) {
    const P = PERFILES[id] || PERFILES.josue, dayPlan = P.dayPlan;
    // Hora del cierre del día: al terminar el último bloque registrable, nunca antes de cierreMin.
    const cierreHour = (d) => Math.max(P.cierreMin, ...tracked(dayPlan(d)).filter((b) => b.s < b.e).map((b) => b.e));
    return { id: PERFILES[id] ? id : 'josue', nombre: P.nombre, START: P.START, dayPlan, cierreHour };
  }
  // En el navegador el perfil sale de ?perfil=… (se recuerda en el teléfono); en el servidor se pide con forPerfil.
  let cur = 'josue';
  try {
    const q = new URLSearchParams(g.location.search).get('perfil');
    if (q && PERFILES[q]) g.localStorage.setItem('bitacora-perfil', q);
    cur = g.localStorage.getItem('bitacora-perfil') || 'josue';
    // Al instalarla en el iPhone, el ícono abre con su perfil (la app instalada no comparte datos con Safari).
    if (cur !== 'josue' && g.document) { const l = g.document.querySelector('link[rel=manifest]'); if (l) l.href = 'manifest-' + cur + '.webmanifest'; }
  } catch (e) {}
  g.BITACORA_PLAN = Object.assign({ T, B, tracked, CAMBIOS, PERFILES, forPerfil }, forPerfil(cur));
})(typeof window !== 'undefined' ? window : globalThis);
