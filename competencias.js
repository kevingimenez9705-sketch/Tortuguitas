// competencias.js — datos de "Perfil de competencias" por integrante. En
// pantalla se muestra solo el promedio de sus evaluaciones (COMPETENCIAS_PROMEDIO). Cada entrada de COMPETENCIAS_DATA usa
// la misma key que MEMBER_MAP en app.js (?miembro=agustina, ?miembro=rafael,
// etc.), y 'kevin' para el panel sin filtrar (dashboard.html sin ?miembro=).
// Si un integrante no tiene entrada acá (p. ej. "otros"), la sección de
// competencias directamente no se muestra en su dashboard — ver
// renderCompetencias en app.js.
//
// Las 10 competencias son siempre las mismas y en el mismo orden para todos,
// así que se definen una sola vez acá. "genero" (m/f) es el género
// gramatical del sustantivo (el liderazgo, la planificación...), usado en
// app.js para elegir el pronombre correcto ("lo"/"la") al armar el resumen
// — no tiene relación con el género de la persona evaluada.
window.COMPETENCIAS_CATEGORIAS = [
  { key: 'adaptabilidad', label: 'Adaptabilidad', genero: 'f' },
  { key: 'decisiones', label: 'Toma de decisiones', genero: 'f' },
  { key: 'planificacion', label: 'Planificación', genero: 'f' },
  { key: 'equipo', label: 'Trabajo en equipo', genero: 'm' },
  { key: 'liderazgo', label: 'Liderazgo', genero: 'm' },
  { key: 'conflictos', label: 'Resolución de conflictos', genero: 'f' },
  { key: 'innovacion', label: 'Innovación', genero: 'f' },
  { key: 'comunicacion', label: 'Comunicación', genero: 'f' },
  { key: 'problemas', label: 'Resolución de problemas', genero: 'f' },
  { key: 'creatividad', label: 'Creatividad', genero: 'f' },
];

// Tres evaluaciones por persona: autoevaluacion, real y tercera (dic 2026).
// A quien le falte "tercera" se le promedian las dos que tiene.
// "ajuste" (opcional): nota final puesta a mano por Kevin; reemplaza al promedio de esa competencia.
window.COMPETENCIAS_DATA = {
  agustin: {
    nombre: 'Agustín Márquez',
    autoevaluacion: [9, 9, 8, 9, 9, 9, 10, 8, 9, 10],
    real: [8, 7.5, 8.5, 7.5, 7, 7.5, 9, 8, 7.5, 8],
    tercera: [8, 8, 7, 10, 7, 7, 10, 9, 9, 10],
    ajuste: { adaptabilidad: 7.6, comunicacion: 6.3 },
  },
  agustina: {
    nombre: 'Agustina Castillo',
    autoevaluacion: [7.5, 7, 10, 8, 7, 7, 9, 8.5, 8, 10],
    real: [6, 5, 6, 9, 5, 4, 8, 5, 5, 10],
    tercera: [9, 7, 9, 10, 6, 7, 9, 6, 8, 8],
    ajuste: { liderazgo: 7, comunicacion: 7 },
  },
  rafael: {
    nombre: 'Rafael Barberi',
    autoevaluacion: [7.5, 6.5, 8.5, 9, 5, 7, 8, 9, 7, 6.5],
    real: [8.5, 7.5, 8.5, 9, 6, 7.5, 7, 8.5, 8, 6.5],
    tercera: [8, 8, 9, 10, 7, 8, 7, 7, 8, 8],
  },
  gustavo: {
    nombre: 'Gustavo Sotelo',
    autoevaluacion: [9, 8, 8.5, 9, 8.5, 8, 8, 9, 8, 8],
    real: [9, 9, 7, 10, 8, 8, 6, 7, 8, 7],
    tercera: [9, 8, 7, 9, 7, 7, 8, 8, 8, 8],
  },
  albana: {
    nombre: 'Albana Pais',
    autoevaluacion: [8, 8, 8, 8, 8, 8, 6, 9, 9, 7],
    real: [7, 9, 9, 10, 7, 8, 6, 8, 8, 6],
    tercera: [6, 8, 8, 8, 6, 7, 7, 10, 8, 7],
  },
  kevin: {
    nombre: 'Kevin García',
    autoevaluacion: [8.5, 8.5, 9, 8, 9.5, 9, 7, 7.5, 9, 6.5],
    real: [8, 9, 9, 8, 9, 9, 8, 9, 9, 7],
    tercera: [7, 8, 9, 8, 10, 9, 8, 6, 9, 6],
  },
};

// Promedio de cada competencia, con un decimal, en el orden de COMPETENCIAS_CATEGORIAS.
// Es lo único que muestran el dashboard, la ficha del personaje y el Wrapped.
window.COMPETENCIAS_PROMEDIO = (key) => {
  const c = window.COMPETENCIAS_DATA[key];
  if (!c) return null;
  const evs = [c.autoevaluacion, c.real, c.tercera].filter(Boolean);
  return window.COMPETENCIAS_CATEGORIAS.map(({ key: k }, i) => {
    if (c.ajuste && c.ajuste[k] != null) return c.ajuste[k];
    const notas = evs.map((e) => e[i]).filter((n) => n != null); // null: punto sin evaluar
    return Math.round(notas.reduce((a, n) => a + n, 0) / notas.length * 10) / 10;
  });
};

// Promedio general: el de las diez competencias ya promediadas, con un decimal.
window.COMPETENCIAS_GENERAL = (key) => {
  const p = window.COMPETENCIAS_PROMEDIO(key);
  return p && Math.round(p.reduce((a, n) => a + n, 0) / p.length * 10) / 10;
};
