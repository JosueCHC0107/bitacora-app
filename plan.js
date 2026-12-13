// Horario de Bitácora: compartido por la app (navegador) y el servidor (Cloudflare Worker, para Muse).
// Es un script normal, sin build: deja todo en globalThis.BITACORA_PLAN.
(function (g) {
  const B = (id, s, e, kind, title, sub, o = {}) => Object.assign({ id, s, e, kind, title, sub, track: true }, o);
  const T = (h, m = 0) => h + m / 60;
  function dayPlan(d) {
    const w = d.getDay();
    const desayuno = B('desayuno', T(5, 15), T(5, 30), 'comida', 'Desayuno', 'Muffins de huevo del domingo');
    const ida = B('ida', T(5, 30), T(6, 30), 'ingles', 'Noticias y novedades', 'Podcast en inglés, camino al trabajo');
    const toefl = (s) => B('regreso', s, s + 1, 'ingles', 'Podcast TOEFL', 'Camino a casa · puede cambiar');
    const bano = (id, s, e) => B(id, s, e, 'cuidado', 'Baño', 'Ducha y ropa limpia', { track: false });
    const sleep = B('dormir', 22, T(5, 15), 'sueno', 'Dormir', 'Siete horas y cuarto', { track: false });
    if (w >= 1 && w <= 5) {
      const ms = T(19, 20), me = w === 3 ? T(20, 5) : T(20, 20);
      const main = {
        1: B('main', ms, me, 'entreno', 'Boxeo', 'Técnica y rounds de sombra · 60 min', { act: 'boxeo' }),
        2: B('main', ms, me, 'datos', 'Análisis de datos', 'Concepto nuevo · 60 min', { act: 'datos', mode: 'concepto' }),
        3: B('main', ms, me, 'entreno', 'Fuerza ligera', 'Cuerpo completo · 45 min', { act: 'ligera' }),
        4: B('main', ms, me, 'datos', 'Análisis de datos', 'Práctica con datos reales · 60 min', { act: 'datos', mode: 'practica' }),
        5: B('main', ms, me, 'entreno', 'Boxeo', 'Técnica y rounds de sombra · 60 min', { act: 'boxeo' })
      }[w];
      const list = [desayuno, ida, B('trabajo', 7, 17, 'trabajo', 'Trabajo', 'Hasta las 5:00', { track: false }), toefl(17),
        B('descanso', 18, T(18, 35), 'cuidado', 'Descanso', 'Al menos 15 minutos, sin pantalla', { track: false }),
        B('cocina', T(18, 35), T(19, 20), 'comida', 'Cocina', 'La cena: plato fuerte del menú', { act: 'mesa' }), main,
        bano('bano2', me, T(20, 35)), B('cena', T(20, 35), T(21, 10), 'comida', 'Cena', 'Método del plato', { track: false, act: 'mesa' })];
      if (w <= 4) list.push(w % 2 ? B('corto', T(21, 15), T(21, 45), 'ingles', 'Diario en inglés', 'Diez líneas, en cama', { act: 'diario' }) : B('corto', T(21, 15), T(21, 45), 'ingles', 'Lectura en inglés', 'Finanzas y datos, en cama', { act: 'lectura' }));
      return [...list, sleep];
    }
    if (w === 6) return [desayuno, ida, B('trabajo', 7, 12, 'trabajo', 'Trabajo', 'Hasta las 12:00', { track: false }), toefl(12),
      B('comida', 13, 14, 'comida', 'Comida', 'Método del plato', { track: false }), B('main', T(15, 30), T(16, 45), 'entreno', 'Fuerza fuerte', 'Cuerpo completo · 75 min', { act: 'fuerte' }),
      bano('bano', T(16, 45), 17), B('datos', 18, T(19, 30), 'datos', 'Análisis de datos', 'Mini proyecto de la semana · 90 min', { act: 'datos', mode: 'proyecto' }), sleep];
    return [B('prep', 10, 12, 'comida', 'Desayunos de la semana', 'Muffins y bases opcionales'), B('revision', 12, 12.5, 'coach', 'Revisión con el coach', 'Peso, cintura y la semana', { act: 'coach' }), sleep];
  }
  const tracked = (plan) => plan.filter((b) => b.track);
  // Hora del cierre del día: al terminar el último bloque registrable, nunca antes de las 9 de la noche.
  const cierreHour = (d) => Math.max(21, ...tracked(dayPlan(d)).filter((b) => b.s < b.e).map((b) => b.e));
  const CAMBIOS = ['Comí fuera del menú', 'Cambié de horario', 'Me salté una sesión', 'Dormí menos de lo planeado', 'Otro cambio'];
  g.BITACORA_PLAN = { START: new Date(2027, 0, 4), T, B, dayPlan, tracked, cierreHour, CAMBIOS };
})(typeof window !== 'undefined' ? window : globalThis);
