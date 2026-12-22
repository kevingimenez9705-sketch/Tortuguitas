// wrapped.js — "Tu Wrapped": el año de cada integrante contado a pantalla completa.
// Se abre desde la chapa "Tu Wrapped" de "Elegí tu personaje" (personajes.js).
//
// Solo LEE los datos del dashboard (window.ALTAS_DATA, con los meses en vivo de El Dojo que suma
// vivo.js, y COMPETENCIAS_DATA): se calcula al abrir. Período fijo: enero a diciembre de YEAR.
// Las escenas de altas, meses, marca y demora comparten un canvas donde cada punto es un alta.
// No hay escena por día de la semana a propósito: en varios meses la fecha de las altas viene
// cargada como día 1 del mes, así que daría un dato falso.
//
//   Wrapped.meses(selectores) → altas por mes del año (barritas de la banda)
//   Wrapped.abrir({ key, label, color, tinta, arte, retrato, selectores, comp, retratos, exEquipo, alCerrar })
window.Wrapped = (() => {
  const YEAR = 2026;
  const DUR = 7500; // ms por escena (la escena puede traer su propio dur)
  const POR_COLECTIVO = 45; // personas sentadas por colectivo, para la comparación
  // Cumplimiento promedio del equipo en años sin detalle (el mismo dato que CUMPL_ANUAL de app.js)
  const CUMPL_ANUAL = { 2024: 0.76, 2025: 0.82 };
  const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => n.toLocaleString('es-AR');
  const pc = (x) => (x * 100).toFixed(1).replace('.', ',') + '%';
  const pct = (n, t) => (t > 0 ? Math.min(1, n / t) : 0); // mismo tope que app.js
  const suma = (filas, k) => filas.reduce((a, r) => a + (r[k] || 0), 0);
  const sum = (a) => a[0] + a[1];
  const tit = (s) => String(s).toLowerCase().replace(/^aper /, 'apertura ').replace(/(^|[\s.])\S/g, (c) => c.toUpperCase());
  const titE = (s) => esc(tit(s));
  const iniciales = (n) => String(n || '').trim().split(/\s+/).map((w) => w[0] || '').slice(0, 2).join('').toUpperCase();
  // Igual que app.js: demora en días hábiles y plazo por puesto (crew 3, encargado 5, gerente 7).
  const demoraProm = (filas) => Math.round(suma(filas, 'demora') / filas.length * 10) / 10;
  const limitePlazo = (p) => { p = (p || '').toUpperCase(); return p.startsWith('GERENTE') ? 7 : p.startsWith('ENCARGADO') ? 5 : 3; };

  // Aura de cada integrante (definida por el equipo): estilo de percepción
  // + dos rasgos. El estilo elige la paleta de la escena.
  const AURAS = {
    agustina: ['Kinestésica', 'Organizadora', 'Amable'],
    agustin: ['Visual', 'Perfeccionista', 'Correcto'],
    kevin: ['Visual', 'Serio', 'Resolutivo'],
    rafael: ['Auditivo', 'Reservado', 'Paciente'],
    gustavo: ['Visual', 'Carismático', 'Colaborador'],
    albana: ['Auditiva', 'Tranquila', 'Independiente'],
  };

  // Quién habla en el reconocimiento final y cómo arranca: [nombre, saludo, cierre].
  const VOCES = {
    kevin: ['Splinter', 'Equipo, siéntense un momento.', 'Un maestro cuenta los logros de sus alumnos antes que los propios. Kevin, esto también es tuyo. Gracias a todos por el año.'],
    agustin: ['Donatello', 'Agustín, revisé los números dos veces.', 'Los datos no mienten: dejaste tu marca en este equipo. Gracias por el año.'],
    agustina: ['Raphael', 'Agustina, no suelo regalar elogios. Hoy sí.', 'Te lo ganaste peleando cada vacante. Gracias por el año.'],
    rafael: ['Michelangelo', '¡Cowabunga, Rafael! Dejé la pizza para decirte esto.', 'Con vos en la azotea todo es más fácil. ¡Gracias por el año!'],
    gustavo: ['Leonardo', 'Gustavo, un equipo se sostiene con gente que cumple.', 'Es un honor tenerte de este lado. Gracias por el año.'],
    albana: ['April', 'Albana, tengo una primicia y sos la protagonista.', 'Esta nota va en tapa. Gracias por el año.'],
    otros: ['Desde el otro lado', 'Ya no están en la azotea, pero su trabajo quedó.', 'Gracias por el camino recorrido.'],
  };

  // Fotos de regionales y zonales: las del Mapa de equipos de El Dojo, por nombre y marca
  // (Extremas: hex-nombre.png o .jpg · Sabores: sabores-nombre.jpg). Sin foto quedan las iniciales.
  const FOTOS_BASE = 'https://raw.githubusercontent.com/kevingimenez9705-sketch/ascensos-/main/assets/photos/';
  const slug = (n) => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  function cara(nombre, marca) {
    const sl = slug(nombre);
    const urls = !sl || sl.startsWith('sin-') ? [] : marca === 'Extremas'
      ? [`hex-${sl}.png`, `hex-${sl}.jpg`, `sabores-${sl}.jpg`]
      : [`sabores-${sl}.jpg`, `hex-${sl}.png`, `hex-${sl}.jpg`];
    return `<div class="cara">${esc(iniciales(nombre))}${urls.length
      ? `<img src="${FOTOS_BASE}${urls[0]}" data-otras="${urls.slice(1).join('|')}" alt="" referrerpolicy="no-referrer">` : ''}</div>`;
  }
  // Nombres que el Excel escribe distinto que El Dojo: se usan los de El Dojo (así encuentran su
  // foto y no se parten en dos cuando el año mezcla las dos fuentes).
  const NOMBRE_DOJO = {
    'FERNANDO BOUSI': 'FERNANDO BUOSI', 'FRANCO PEDRAZA': 'FRANCO PEDRAZZA',
    'LESLEY DUGARTE': 'LESLEY DUARTE', 'MARIANELLA MAZZEO': 'MARIANELA MAZZEO',
    'MAURO DALA VALLE': 'MAURO DALLA VALLE',
  };
  const nombreDojo = (n) => { const k = String(n || '').trim().toUpperCase(); return NOMBRE_DOJO[k] || k; };
  // Empanada Manía es un local de Sabores con marca propia.
  const logo = (m, l = '') => `images/logo-${/MANIA/i.test(l) ? 'mania' : m.toLowerCase()}.png`;

  // ---------- Números del año ----------
  const delAnio = (r) => r.mes.startsWith(YEAR + '-');
  const mesDe = (r) => Number(r.mes.slice(5, 7)) - 1;
  function altasDe(selectores) {
    const set = selectores ? new Set(selectores) : null;
    return ((window.ALTAS_DATA || {}).altas || []).filter((r) => delAnio(r) && (!set || set.has(r.selector)));
  }
  function meses(selectores) {
    const m = Array(12).fill(0);
    altasDe(selectores).forEach((r) => { m[mesDe(r)]++; });
    return m;
  }
  // Los que más se repiten: [nombre, altas, marca predominante]
  function top(filas, clave, n) {
    const m = new Map();
    filas.forEach((r) => {
      const k = clave(r);
      if (!k) return;
      const x = m.get(k) || [0, 0];
      x[r.marca === 'Extremas' ? 1 : 0]++;
      m.set(k, x);
    });
    return [...m].map(([k, x]) => [k, sum(x), x[1] > x[0] ? 'Extremas' : 'Sabores']).sort((a, b) => b[1] - a[1]).slice(0, n);
  }
  // Total de altas por año, solo para el equipo. Piccola va aparte, como en el dashboard.
  function porAnio() {
    return [YEAR - 2, YEAR - 1, YEAR]
      .map((y) => ({ y, total: window.ALTAS_DATA.altas.filter((r) => r.mes.startsWith(y + '-')).length }))
      .filter((a) => a.total);
  }
  // Mejora de un selector: cumplimiento de julio a septiembre contra octubre en adelante.
  // Da null si le falta uno de los dos períodos o si no mejoró: en ese caso no hay escena.
  function mejoraDe(cum) {
    const [a, b] = [[6, 8], [9, 11]].map(([de, a]) => {
      const f = cum.filter((r) => mesDe(r) >= de && mesDe(r) <= a), env = suma(f, 'enviados'), tot = suma(f, 'total');
      return { env, tot, p: tot ? pct(env, tot) : null };
    });
    return a.p != null && b.p != null && b.p > a.p ? [a, b] : null;
  }
  function calcular(ctx) {
    const D = window.ALTAS_DATA;
    const set = ctx.selectores ? new Set(ctx.selectores) : null;
    const uno = !!set && set.size === 1;
    const mias = altasDe(ctx.selectores);
    if (!mias.length) return null;
    const porMes = Array.from({ length: 12 }, () => [0, 0]);
    mias.forEach((r) => { porMes[mesDe(r)][r.marca === 'Sabores' ? 0 : 1]++; });
    const activos = porMes.filter(sum).length;

    // Demora: hay dato desde dic 2026 (El Dojo). hist = altas por cantidad de días [en plazo, fuera].
    const conDem = mias.filter((r) => r.demora != null);
    const tarde = (r) => !!r.puesto && r.demora > limitePlazo(r.puesto);
    const hist = Array.from({ length: 11 }, () => [0, 0]);
    conDem.forEach((r) => { hist[Math.min(10, Math.max(0, Math.round(r.demora)))][tarde(r) ? 1 : 0]++; });
    const md = [...new Set(conDem.map(mesDe))].sort((a, b) => a - b).map((m) => MES[m].toLowerCase());

    // Rankings del equipo (mismo criterio que app.js): cumplimiento y demora, nunca volumen.
    const anio = altasDe(null);
    const rankDem = [...new Set(anio.map((r) => r.selector))]
      .map((s) => [s, anio.filter((r) => r.selector === s && r.demora != null)]).filter(([, f]) => f.length)
      .map(([s, f]) => [s, demoraProm(f)]).sort((a, b) => a[1] - b[1]);
    const cumAnio = (D.cumplimiento || []).filter(delAnio);
    const rankCum = [...new Set(cumAnio.map((r) => r.selector))].map((s) => {
      const f = cumAnio.filter((r) => r.selector === s);
      return [s, pct(suma(f, 'enviados'), suma(f, 'total'))];
    }).sort((a, b) => b[1] - a[1]);
    const cum = set ? cumAnio.filter((r) => set.has(r.selector)) : cumAnio;
    // Semanas del año (mes + semana de la planilla o de El Dojo): enviados y total de cada una.
    const ORD = ['Primer', 'Segunda', 'Tercer', 'Cuarta', 'Quinta'];
    const sem = new Map();
    cum.forEach((r) => {
      const n = ORD.findIndex((o) => String(r.semana || '').startsWith(o));
      if (n < 0 || !r.total) return;
      const x = sem.get(r.mes + n) || { mes: mesDe(r), env: 0, tot: 0 };
      x.env += r.enviados; x.tot += r.total;
      sem.set(r.mes + n, x);
    });
    const semanas = [...sem].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([, x]) => ({ mes: x.mes, p: pct(x.env, x.tot) }));
    // Altas por zona geográfica (zonas.js)
    const zonas = {};
    if (window.ZONAS) mias.forEach((r) => { if (r.local) { const z = window.ZONAS.zonaFor(r.local); zonas[z] = (zonas[z] || 0) + 1; } });
    const pos = (lista) => (uno ? lista.findIndex(([n]) => set.has(n)) : -1);

    // Se usa la evaluación real; si todavía no está cargada, la autoevaluación.
    const cats = window.COMPETENCIAS_CATEGORIAS || [];
    const eva = (ctx.comp && (ctx.comp.real || ctx.comp.autoevaluacion)) || [];
    const comp = eva.map((v, i) => [cats[i] ? cats[i].label : '', v]).filter(([l, v]) => l && v != null).sort((a, b) => b[1] - a[1])[0] || null;

    return {
      total: mias.length, meses: porMes, activos, avg: Math.round(mias.length / Math.max(1, activos)),
      prev: D.altas.filter((r) => r.mes.startsWith(YEAR - 1 + '-') && (!set || set.has(r.selector))).length,
      regionales: top(mias, (r) => nombreDojo(r.regional), 3),
      locales: top(mias, (r) => r.local, 5),
      zonal: top(mias, (r) => nombreDojo(r.zonal), 1)[0] || null,
      cum: cum.length ? pct(suma(cum, 'enviados'), suma(cum, 'total')) : null, env: suma(cum, 'enviados'), tot: suma(cum, 'total'),
      pos: pos(rankCum), n: rankCum.length, orden: rankCum.map(([n]) => n), posDem: pos(rankDem), nRD: rankDem.length,
      rank: (set ? rankCum.filter(([n]) => set.has(n)) : rankCum).slice(0, 8),
      dem: conDem.length ? demoraProm(conDem) : null, nDem: conDem.length, hist,
      fuera: conDem.filter(tarde).length, nPlazo: conDem.length,
      mesesDem: md.length > 1 ? `de ${md[0]} a ${md[md.length - 1]}` : `de ${md[0]}`,
      anios: set ? [] : porAnio(),
      // Cumplimiento por mes [enviados, vacantes] y altas de cada apertura ("APER X"), solo para el equipo
      cumMes: set ? [] : MES.map((_, m) => { const f = cum.filter((r) => mesDe(r) === m); return [suma(f, 'enviados'), suma(f, 'total')]; }),
      aperturas: set ? [] : top(mias.filter((r) => /^APER(TURA)?\s/i.test(r.local || '')), (r) => r.local.replace(/^APER(TURA)?\s+/i, ''), 12),
      mejora: uno ? mejoraDe(cum) : null,
      semanas, perfectas: semanas.filter((s) => s.p >= 1).length, zonas,
      aura: AURAS[ctx.key] || null, comp,
    };
  }

  // ---------- Música (Web Audio, sin archivos) ----------
  // Cada integrante tiene su propio tema, armado según su perfil (ver
  // PERFILES): tempo, tonalidad, timbre y ritmo distintos. Se genera en
  // vivo en el navegador y arranca con el clic del botón (los navegadores no
  // dejan reproducir audio sin un gesto del usuario).
  // Patrones en una grilla de 16 semicorcheas por compás; bass: 1 = raíz,
  // 2 = raíz una octava arriba.
  const TEMAS = {
    // Visual, serio, resolutivo: menor, firme, graves marcados.
    kevin: {
      bpm: 90, prog: [[60, 63, 67, 70], [56, 60, 63, 67], [55, 58, 63, 67], [58, 62, 65, 70]],
      pad: 'sawtooth', padGain: 0.022, padCut: 900,
      kick: [0, 8, 10], snare: [4, 12], hat: 2, hatGain: 0.025,
      bass: [1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0], bassWave: 'square', bassGain: 0.08,
      arp: { wave: 'sine', gain: 0.03, oct: 1, steps: [0, 4, 8, 12], order: 'down', len: 3 },
    },
    // Visual, perfeccionista, correcto: arpegio de semicorcheas exacto, sin swing.
    agustin: {
      bpm: 100, prog: [[62, 65, 69, 72], [58, 62, 65, 69], [53, 57, 60, 64], [55, 60, 64, 67]],
      pad: 'triangle', padGain: 0.035, padCut: 1800,
      kick: [0, 4, 8, 12], snare: [4, 12], hat: 1, hatGain: 0.018,
      bass: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], bassWave: 'sine', bassGain: 0.2,
      arp: { wave: 'sine', gain: 0.025, oct: 1, steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], order: 'up', len: 0.9 },
    },
    // Kinestésica, organizadora, amable: mayor, cálido, con groove y swing.
    agustina: {
      bpm: 104, swing: 0.16, prog: [[53, 57, 60, 64], [55, 59, 62, 67], [52, 55, 59, 62], [57, 60, 64, 67]],
      pad: 'triangle', padGain: 0.04, padCut: 2200,
      kick: [0, 6, 8], snare: [4, 12], hat: 1, hatGain: 0.03,
      bass: [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 1, 0, 0, 2, 0], bassWave: 'triangle', bassGain: 0.2,
      arp: { wave: 'triangle', gain: 0.035, oct: 1, steps: [0, 2, 3, 6, 8, 10, 11, 14], order: 'updown', len: 1.5 },
    },
    // Auditivo, reservado, paciente: lento, espacioso, notas largas.
    rafael: {
      bpm: 72, prog: [[63, 67, 70, 74], [60, 63, 67, 70], [56, 60, 63, 67], [58, 62, 65, 67]],
      pad: 'sine', padGain: 0.05, padCut: 1400,
      kick: [0], snare: [12], snareGain: 0.06, hat: 4, hatGain: 0.015,
      bass: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], bassWave: 'sine', bassGain: 0.2, bassLen: 14,
      arp: { wave: 'sine', gain: 0.035, oct: 1, steps: [0, 6, 10], order: 'up', len: 6 },
    },
    // Visual, carismático, colaborador: mayor, funky, alegre.
    gustavo: {
      bpm: 112, prog: [[55, 59, 62, 67], [57, 62, 66, 69], [55, 59, 64, 67], [55, 60, 64, 67]],
      pad: 'triangle', padGain: 0.03, padCut: 2400,
      kick: [0, 3, 8, 11], snare: [4, 12], clap: true, hat: 1, hatGain: 0.025,
      bass: [1, 0, 2, 0, 0, 1, 0, 2, 1, 0, 2, 0, 0, 1, 2, 0], bassWave: 'square', bassGain: 0.07,
      arp: { wave: 'square', gain: 0.018, oct: 1, steps: [2, 6, 7, 10, 14, 15], order: 'random', len: 0.6 },
    },
    // Auditiva, tranquila, independiente: suave, aireado, sin apuro.
    albana: {
      bpm: 76, prog: [[57, 61, 64, 68], [54, 57, 61, 64], [50, 54, 57, 61], [52, 57, 59, 64]],
      pad: 'sine', padGain: 0.05, padCut: 1600,
      kick: [0, 10], snare: [], hat: 4, hatGain: 0.02,
      bass: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], bassWave: 'sine', bassGain: 0.18, bassLen: 8,
      arp: { wave: 'triangle', gain: 0.03, oct: 1, steps: [0, 3, 6, 9, 12], order: 'random', len: 4 },
    },
    // "Otros" y cualquier otro caso: base lo-fi neutra.
    default: {
      bpm: 92, prog: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]],
      pad: 'triangle', padGain: 0.045, padCut: 1600,
      kick: [0, 10], snare: [4, 12], hat: 2, hatGain: 0.035,
      bass: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], bassWave: 'sine', bassGain: 0.22,
      arp: { wave: 'triangle', gain: 0.03, oct: 1, steps: [2, 6, 10, 14], order: 'up', len: 3 },
    },
  };

  // Canciones propias por integrante (archivos en /audio). Quien no tenga
  // una, usa su tema generado de TEMAS.
  const CANCIONES = {
    kevin: 'audio/kevin.mp3',
    agustina: 'audio/agustina.mp3?v=2', // desde el seg. 86 del video: antes hay silencio
  };

  const Music = (() => {
    let ac = null, master = null, pad = null, noiseBuf = null, timer = null, nextT = 0, step = 0, on = false;
    let T = TEMAS.default;
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function tone(t, f, dur, type, gain, dest) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || master);
      o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(t, dur, gain, freq) {
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = freq;
      g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t); src.stop(t + dur + 0.02);
    }
    function kick(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    }
    let arpN = 0;
    function arpNote(chord) {
      const n = chord.length, k = arpN++;
      if (T.arp.order === 'down') return chord[n - 1 - (k % n)];
      if (T.arp.order === 'updown') { const seq = [0, 1, 2, 3, 2, 1]; return chord[seq[k % seq.length] % n]; }
      if (T.arp.order === 'random') return chord[(k * 7 + (k >> 2) * 3) % n]; // "aleatorio" pero repetible
      return chord[k % n];
    }
    function play(s, t0) {
      const S = 60 / T.bpm / 4;
      const s16 = s % 16;
      const t = t0 + (T.swing && s16 % 4 === 2 ? T.swing * S : 0);
      const chord = T.prog[Math.floor(s / 16) % T.prog.length];
      if (s16 === 0) chord.forEach(n => tone(t, hz(n), S * 16, T.pad, T.padGain, pad));
      if (T.kick.includes(s16)) kick(t);
      if (T.snare.includes(s16)) {
        noise(t, 0.16, T.snareGain || 0.12, 1200);
        if (T.clap) noise(t + 0.012, 0.1, 0.08, 1800);
      }
      if (T.hat && s16 % T.hat === 0) noise(t, 0.035, T.hatGain * (s16 % 4 === 0 ? 1 : 0.6), 7000);
      if (T.bass[s16]) {
        let r = chord[0];
        while (r > 45) r -= 12;
        tone(t, hz(r + (T.bass[s16] === 2 ? 12 : 0)), S * (T.bassLen || 2.5), T.bassWave, T.bassGain);
      }
      if (T.arp.steps.includes(s16)) tone(t, hz(arpNote(chord) + 12 * T.arp.oct), S * T.arp.len, T.arp.wave, T.arp.gain, pad);
    }
    function tick() {
      while (nextT < ac.currentTime + 0.12) { play(step, nextT); nextT += 60 / T.bpm / 4; step++; }
    }
    function startSynth(key) {
      if (key) T = TEMAS[key] || TEMAS.default;
      try {
        if (!ac) {
          ac = new (window.AudioContext || window.webkitAudioContext)();
          const comp = ac.createDynamicsCompressor();
          master = ac.createGain(); master.gain.value = 0;
          pad = ac.createBiquadFilter(); pad.type = 'lowpass'; pad.connect(master);
          master.connect(comp); comp.connect(ac.destination);
          noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
          const ch = noiseBuf.getChannelData(0);
          for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
        }
        ac.resume();
        pad.frequency.value = T.padCut;
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.setTargetAtTime(0.55, ac.currentTime, 0.4);
        nextT = ac.currentTime + 0.05; step = 0; arpN = 0;
        clearInterval(timer); timer = setInterval(tick, 25);
        on = true;
      } catch (e) { on = false; }
      return on;
    }
    function stopSynth() {
      if (!ac) return;
      master.gain.setTargetAtTime(0, ac.currentTime, 0.15);
      setTimeout(() => { if (!on) clearInterval(timer); }, 400);
    }

    // Canción propia (CANCIONES): suena en loop con fundido de entrada y
    // salida. Si el archivo no carga, se usa el tema generado.
    let song = null, fade = 0;
    function fadeTo(target, ms, done) {
      clearInterval(fade);
      const from = song.volume, t0 = performance.now();
      fade = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        song.volume = from + (target - from) * k;
        if (k >= 1) { clearInterval(fade); if (done) done(); }
      }, 30);
    }
    function start(key) {
      const src = CANCIONES[key];
      on = true;
      if (!src) return startSynth(key);
      if (!song || song.dataset.key !== key) {
        if (song) song.pause();
        song = new Audio(src);
        song.loop = true;
        song.dataset.key = key;
        // Si el archivo no se puede reproducir, se pasa al tema generado.
        song.addEventListener('error', () => { song = null; if (on) startSynth(key); }, { once: true });
      }
      song.volume = 0;
      song.play().then(() => fadeTo(0.8, 1200)).catch(() => { song = null; startSynth(key); });
      return on;
    }
    function stop() {
      on = false;
      if (song) fadeTo(0, 400, () => { if (!on && song) song.pause(); });
      stopSynth();
    }
    // Voz de la tortuga: un sonidito grave de videojuego por sílaba
    function blip(f) { if (on && ac) tone(ac.currentTime, f * (0.92 + Math.random() * 0.2), 0.05, 'square', 0.09, ac.destination); }
    return { start, stop, blip, isOn: () => on };
  })();

  // ---------- Escenas ----------
  // Cada escena: c (clase), f (fondo), t (color del texto), p (trama), pts (forma que arman los
  // puntos), tono (color de cada punto), h (html). .e + --d: entrada escalonada.
  let root = null, d = null, ctx = null, E = [], i = 0, t = 0, pausa = false, fija = false, sonaba = false, ult = 0, raf = 0, rz = 0, baja = 0;
  let P = [], lado = 6, desde = 0, visible = false, cv = null, cx = null;
  const q$ = (s) => root.querySelector(s);

function pizza(){
  const pep=[[0,-58],[42,-28],[-46,-30],[14,-12],[-20,18],[52,22],[-60,28],[22,56],[-22,62],[66,-8],[-8,-88],[-78,-4],[50,66],[-52,-68],[48,-68],[-50,68]];
  let r='';for(let k=0;k<8;k++){const a=k*Math.PI/4;r+=`<path d="M0 0L${120*Math.sin(a)} ${-120*Math.cos(a)}" stroke="#c98a1a" stroke-width="3"/>`}
  return `<svg class="pizza" viewBox="-130 -130 260 260" aria-hidden="true"><circle r="124" fill="#0b102033" stroke="#fff" stroke-width="3" stroke-dasharray="7 9"/><clipPath id="wzCorte"><path d=""/></clipPath><g clip-path="url(#wzCorte)"><circle r="124" fill="#d08a35"/><circle r="108" fill="#ffd257"/>${r}${pep.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="#c92f22"/><circle cx="${x-4}" cy="${y-4}" r="3" fill="#ea6a55"/>`).join('')}</g></svg>`;
}
// Colectivo de línea visto de costado, con la gente en las ventanillas
  const bus = (k) => `<svg class="bus" style="--d:${k}" viewBox="0 0 64 34" aria-hidden="true"><path d="M3 4h54q4 0 4 5v18H3z" fill="#e23a2b"/><path d="M3 20h58v4H3z" fill="#fff8e8"/>${[7, 18, 29, 40].map((x) => `<path d="M${x} 8h8v9h-8z" fill="#bfe9ff"/><circle cx="${x + 4}" cy="12.5" r="2.3" fill="#0b1020"/><path d="M${x + 1} 17q3-4 6 0z" fill="#0b1020"/>`).join('')}<path d="M51 8h8v10h-8z" fill="#bfe9ff"/><circle cx="16" cy="28" r="4.5" fill="#0b1020"/><circle cx="48" cy="28" r="4.5" fill="#0b1020"/><circle cx="16" cy="28" r="1.8" fill="#fff"/><circle cx="48" cy="28" r="1.8" fill="#fff"/></svg>`;
  // Mapa de zonas: mismos contornos que el dashboard, más intenso cuantas más altas
  const EN_MAPA = { norte: [215, 95], oeste: [165, 285], sur: [356, 318], capital: [340, 205] };
  function mapa(top) {
    const Z = window.ZONAS, mx = Math.max(...Z.ORDEN.map((z) => d.zonas[z] || 0), 1);
    const orden = Z.ORDEN.filter((z) => z !== top).concat(Z.ORDEN.includes(top) ? top : []);
    return `<svg class="mapa e" viewBox="20 0 460 470" aria-hidden="true">${orden.map((z) => `<polygon class="${z === top ? 'top' : ''}" points="${Z.FORMAS[z].join(' ')}" fill="${z === top ? '#ffc52e' : `rgba(120,220,255,${0.14 + 0.5 * (d.zonas[z] || 0) / mx})`}"/>`).join('')}${orden.map((z) => `<text x="${EN_MAPA[z][0]}" y="${EN_MAPA[z][1]}" fill="${z === top ? '#0b1020' : '#fff'}" font-size="${z === 'capital' ? 25 : 38}">${fmt(d.zonas[z] || 0)}</text>`).join('')}</svg>`;
  }
  // Lo que se destaca de cada uno sale de sus datos: cumplimiento, rapidez, semanas perfectas o su
  // mejor mes. Nunca se compara por volumen de altas.
  function masQueAntes() {
    const [antes, hoy] = d.anios.slice(-2);
    return hoy && hoy.total > antes.total ? `Son ${fmt(hoy.total - antes.total)} más que en ${antes.y}.` : '';
  }
  function discurso(grupo, mesTop, maxMes) {
    const v = VOCES[ctx.key] || VOCES.otros;
    const logro = grupo
      ? [masQueAntes(), d.cum != null ? `Cumplieron el ${pc(d.cum)} de lo que les pidieron.` : ''].join(' ').trim()
      : d.pos === 0 ? `Nadie cumplió más que vos: ${pc(d.cum)} en el año.`
        : d.posDem === 0 ? `Fuiste quien más rápido cubrió las vacantes ${d.mesesDem}: ${d.dem.toFixed(1).replace('.', ',')} días en promedio.`
          : d.perfectas > 4 ? `Cerraste ${d.perfectas} semanas al 100%, sin una vacante pendiente.`
            : `En ${mesTop.toLowerCase()} sumaste ${fmt(maxMes)} ingresos en un solo mes.`;
    const fuerte = !grupo && d.comp ? `Y se nota en ${d.comp[0].toLowerCase()}: ${String(d.comp[1]).replace('.', ',')} de 10.` : '';
    return [v[1], `${fmt(d.total)} personas empezaron a trabajar gracias a ${grupo ? 'ustedes' : 'vos'}.`, logro, fuerte, v[2]].filter(Boolean).join(' ');
  }
  // La tortuga habla: el texto se escribe letra por letra, con un blip por sílaba si hay sonido.
  let escribiendo = 0;
  function hablar() {
    const caja = q$('.x-voz .texto'), todo = caja.dataset.t, escena = q$('.x-voz');
    clearTimeout(escribiendo);
    let k = 0;
    caja.textContent = '';
    escena.classList.add('habla');
    const paso = () => {
      if (!root || E[i].c !== 'x-voz') return;
      if (!pausa && !fija) {
        k++;
        caja.textContent = todo.slice(0, k);
        if (k % 3 === 0 && /\S/.test(todo[k - 1])) Music.blip(VOZ_HZ[ctx.key] || 150);
      }
      if (k < todo.length) escribiendo = setTimeout(paso, /[.:!]/.test(todo[k - 1]) && todo[k] === ' ' ? 380 : 26);
      else callar();
    };
    if (quieto) callar(); else escribiendo = setTimeout(paso, 900);
  }
  function callar() {
    clearTimeout(escribiendo);
    const caja = q$('.x-voz .texto');
    caja.textContent = caja.dataset.t;
    q$('.x-voz').classList.remove('habla');
  }
  const VOZ_HZ = { kevin: 105, agustin: 170, agustina: 125, rafael: 210, gustavo: 145, albana: 260 };
  function cortar(p) {
    const a = Math.min(0.9999, p) * 2 * Math.PI;
    q$('#wzCorte path').setAttribute('d', `M0 0L0 -130A130 130 0 ${a > Math.PI ? 1 : 0} 1 ${130 * Math.sin(a)} ${-130 * Math.cos(a)}Z`);
  }
  function escenas() {
  const team=!ctx.selectores,grupo=team||ctx.selectores.length>1,Quien=team?'El equipo':'El grupo',de=team?'del equipo':'del grupo';
  const nom=ctx.label.split(' ')[0],art=`url('${esc(encodeURI(ctx.arte))}')`,cara1=esc(encodeURI(ctx.retrato||ctx.arte)),RETRO=ctx.retratos||{},col=ctx.color;
  // Retrato del juego; una tumba para quien ya no está en el equipo
  const ficha=n=>ctx.exEquipo&&ctx.exEquipo.has(n)?'<div class="cara tumba" role="img" aria-label="Ya no está en el equipo">🪦</div>':`<div class="cara">${RETRO[n]?`<img src="${RETRO[n]}" alt="">`:esc(n[0])}</div>`;
  const tot=d.meses.map(sum),mx=Math.max(...tot),mb=tot.indexOf(mx),sa=d.meses.reduce((a,m)=>a+m[0],0),ext=d.total-sa;
  const gana=sa>=ext?['Sabores Express',sa]:['Hamburguesas Extremas',ext],R=d.regionales,L=d.locales,Z=d.zonal;
  const est=!d.aura?[]:/^audit/i.test(d.aura[0])?['#0f9e86','#8fdc1f','#ffc52e']:/^kinest/i.test(d.aura[0])?['#d63a7a','#ffc52e','#ff7a3c']:['#3546d8','#59d3ff','#fff'];
  const nd=x=>x.toFixed(1).replace('.',',');
  const S=[];
  S.push({c:'x-tapa',art,h:`<h1 class="e">${grupo?Quien:esc(nom)}<span>${YEAR}</span></h1><p class="e" style="--d:1">${grupo?`El año ${de} ya está listo para ver.`:'Tu año en Selección ya está listo para ver.'}</p><div class="fila e" style="--d:2"><button class="btn" data-a="ver">▶ Ver ${grupo?'el':'mi'} Wrapped</button><button class="btn dos" data-a="no">Ahora no</button></div>`});
  S.push({c:'x-altas',f:'#ffc52e',t:'#0b1020',pts:'numero',tono:()=>'#0b1020',h:`<h2 class="e">${grupo?Quien+' hizo':'Hiciste'}</h2><div class="fin"><h2 class="e" style="--d:5">altas en ${d.activos} ${d.activos===1?'mes':'meses'}</h2><p class="e" style="--d:7">Cada punto es una persona que ingresó. En promedio, ${fmt(d.avg)} por mes${d.prev?` y ${pc(Math.abs(d.total-d.prev)/d.prev)} ${d.total>=d.prev?'más':'menos'} que en ${YEAR-1}`:''}.</p></div>`});
  S.push({c:'x-mes',f:'#141b45',p:'#fff1',pts:'meses',tono:q=>q.m===mb?'#ffc52e':'#7f8fe0',h:`<h2 class="e">${MES[mb]} fue ${grupo?'el':'tu'} mes</h2><p class="e" style="--d:1">${fmt(mx)} personas ingresaron en ${MES[mb].toLowerCase()}, el pico del año.</p><div class="ejes e" style="--d:3">${tot.map((n,k)=>`<div><b>${k===mb?fmt(n):''}</b><span>${MES[k].slice(0,3)}</span></div>`).join('')}</div>`});
  // Comparación con otros años (solo en el Wrapped del equipo): total de altas y cumplimiento
  const A=d.anios;
  if(A.length>1){
   const hoy=A[A.length-1],pri=A[0],top=Math.max(...A.map(a=>a.total)),dif=hoy.total/pri.total-1;
   const cumDe=a=>a.y===YEAR?d.cum:CUMPL_ANUAL[a.y];
   S.push({c:'x-anios',f:'#0b3b4f',p:'#fff1',h:`<h2 class="e">De ${fmt(pri.total)} a ${fmt(hoy.total)} altas</h2><p class="e" style="--d:1">El equipo ${dif>=0?'creció':'bajó'} ${pc(Math.abs(dif))} entre ${pri.y} y ${hoy.y}.</p><div class="anios">${A.map((a,k)=>`<div class="anio${a===hoy?' hoy':''}" style="--d:${k}"><b class="b">${fmt(a.total)}</b><div class="col" style="--h:${a.total/top}">${cumDe(a)!=null?`<strong class="b">${pc(cumDe(a)).replace(',0%','%')}</strong><small>cumplimiento</small>`:''}</div><span class="b">${a.y}</span></div>`).join('')}</div>`});
  }
  S.push({c:'x-marca',f:'#fff8e8',p:'#0b10201a',t:'#0b1020',pts:'marcas',tono:q=>q.s?'#f08a00':'#d3242b',h:`<h2 class="e">${grupo?Quien+' es':'Sos'} ${gana[1]/d.total>.9?'puro':'más'} ${gana[0].split(' ').pop()==='Express'?'Sabores':'Extremas'}</h2><p class="e" style="--d:1">${pc(gana[1]/d.total)} de ${grupo?'las':'tus'} altas fue para ${gana[0]}.</p>
   ${['sabores','extremas'].map((m,k)=>`<div class="pila e" data-k="${k}" style="--d:3"><img src="images/logo-${m}.png" alt=""></div><div class="dato e" data-k="${k}" style="--d:5"><b class="b">${fmt(k?ext:sa)}</b>${k?'Extremas':'Sabores'}</div>`).join('')}`});
  const nb=Math.floor(d.total/POR_COLECTIVO);
  if(nb>0&&!team)S.push({c:'x-bus',f:'#59b7e8',p:'#fff3',t:'#0b1020',h:`<h2 class="e">${grupo?'Llenaron':'Llenaste'} ${fmt(nb)} ${nb===1?'colectivo':'colectivos'}</h2><p class="e" style="--d:1">Si viajaran todos juntos, a ${POR_COLECTIVO} personas por colectivo.</p><div class="flota" data-n="${nb}">${Array.from({length:nb},(_,k)=>bus(k)).join('')}</div>`});
  const zs=window.ZONAS?Object.entries(d.zonas).filter(([z])=>z!=='otros').sort((a,b)=>b[1]-a[1]):[],zt=zs.reduce((a,z)=>a+z[1],0)+(d.zonas.otros||0);
  if(zs.length)S.push({c:'x-mapa',f:'#0f2a4a',p:'#fff1',h:`<div class="dosc">${mapa(zs[0][0])}<div><h2 class="e">${grupo?'Su':'Tu'} territorio: ${ZONAS.NOMBRES[zs[0][0]]}</h2><p class="e" style="--d:1">${pc(zs[0][1]/zt)} de las altas ${zs[0][0]==='capital'?'fue en':'fue en la'} ${ZONAS.NOMBRES[zs[0][0]]}.</p><ul class="zonas">${[...zs,...(d.zonas.otros?[['otros',d.zonas.otros]]:[])].map(([z,n],k)=>`<li class="e" style="--d:${k+2};--v:${n/zs[0][1]>1?1:n/zs[0][1]}"><span>${z==='otros'?'Fuera de zona':ZONAS.NOMBRES[z]}</span><b>${fmt(n)}</b><i></i></li>`).join('')}</ul></div></div>`});
  const mr=R[0]?.[1];
  if(R.length)S.push({c:'x-reg',f:col,t:ctx.tinta,h:`<h2 class="e">${grupo?'Los':'Tus'} regionales del año</h2><p class="e" style="--d:1">Con ${titE(R[0][0])} ${grupo?'se concretaron':'concretaste'} ${fmt(mr)} altas, más que con nadie.</p><div class="podio">${[1,0,2].filter(k=>R[k]).map(k=>`<div class="${k?'':'uno'}" style="--d:${2-k}">${cara(R[k][0],R[k][2])}<div class="paso" style="--h:${[34,24,18][k]}vh"><b class="b">${fmt(R[k][1])}</b>${titE(R[k][0])}</div></div>`).join('')}</div>`});
  if(L.length)S.push({c:'x-local',f:'#1c2f6b',p:'#fff2',h:`<h2 class="e">${grupo?'El':'Tu'} local del año</h2><div class="cuadra"><div class="local e" style="--d:1"><div class="cartel b">${titE(L[0][0])}</div><div class="toldo"></div><div class="vidriera"><img src="${logo(L[0][2],L[0][0])}" alt=""><b class="b">${L[0][1]}</b><span>altas</span></div></div><ol class="otros">${L.slice(1).map((l,k)=>`<li class="e" style="--d:${k+3}"><img src="${logo(l[2],l[0])}" alt="">${titE(l[0])}<b>${l[1]}</b></li>`).join('')}</ol></div>`});
  const ap=d.aperturas;
  if(ap.length>1)S.push({c:'x-aper',f:'#7a2e1d',p:'#fff1',h:`<h2 class="e">${ap.length} aperturas de locales</h2><p class="e" style="--d:1">${fmt(ap.reduce((a,x)=>a+x[1],0))} personas ingresaron para armar esos equipos.</p><div class="cuadras">${ap.map(([l,n,m],k)=>`<div class="tienda" style="--d:${k}"><span class="b">${titE(l)}</span><i></i><div><img src="${logo(m,l)}" alt=""><b class="b">${n}</b></div></div>`).join('')}</div>`});
  if(Z)S.push({c:'x-zonal',f:'#24407e',p:'#fff2',h:`<h2 class="e">${grupo?'La':'Tu'} dupla del año</h2><div class="dupla"><figure class="uno" style="--m:${col}"><div class="cara"><img src="${cara1}" alt="" style="object-position:${ctx.retrato?'50% 30%':'50% 20%'}"></div><figcaption class="b">${grupo?Quien:esc(nom)}</figcaption></figure><span class="mas b">+</span><figure class="dos" style="--m:#ffc52e">${cara(Z[0],Z[2])}<figcaption class="b">${titE(Z[0].split(' ')[0])}</figcaption></figure></div><p class="e" style="--d:5"><b class="b">${fmt(Z[1])}</b> altas trabajando con ${titE(Z[0])}, ${grupo?'el':'tu'} zonal del año.</p>`});
  if(d.dem!=null)S.push({c:'x-dem',f:'#0d5a4c',p:'#fff2',pts:'dias',tono:q=>q.dt?'#ff8a5c':'#ffe9a8',h:`<h2 class="e">${nd(d.dem)} días de demora</h2><p class="e" style="--d:1">Días hábiles promedio entre abrir la vacante y el primer día, en las ${fmt(d.nDem)} altas ${d.mesesDem}. <b style="color:#ffe9a8">${d.nPlazo-d.fuera} en plazo</b> y <b style="color:#ffab8a">${d.fuera} fuera de plazo</b>.</p><div class="ejes dias e" style="--d:3">${d.hist.map((_,k)=>`<div><b></b><span>${k===10?'10+':k}</span></div>`).join('')}</div>`});
  if(d.cum!=null)S.push({c:'x-cum',f:'#d8352a',al:()=>contar(d.cum),h:`<div class="dosc">${pizza()}<div><h2 class="e" style="font-size:clamp(28px,4vw,52px)">${grupo?`Cumplimiento ${de}`:'Tu cumplimiento'}</h2><div class="num e" style="--d:1">${pc(d.cum)}</div><p class="e" style="--d:3">${grupo?Quien+' envió':'Enviaste'} ${fmt(d.env)} de ${fmt(d.tot)} vacantes.</p></div></div>`});
  // La remontada: cumplimiento mes a mes. Sale solo si el último mes cerró mejor que el primero.
  const cm=d.cumMes.map(([e,v],k)=>({k,p:v?pct(e,v):null})).filter(x=>x.p!=null),c0=cm[0],c1=cm[cm.length-1];
  if(cm.length>5&&c1.p>c0.p){
   const falta=(a,b)=>d.cumMes.slice(a,b).reduce((s,[e,v])=>s+v-e,0),f0=falta(0,3),f1=falta(9,12);
   const piso=Math.min(...cm.map(x=>x.p))-.12,X=k=>(k+.5)/12*100,Y=p=>(1-(p-piso)/(1-piso))*100,pts=cm.map(x=>`${X(x.k)},${Y(x.p)}`);
   S.push({c:'x-rem',f:'#0c1a14',p:'#8fdc1f1f',h:`<h2 class="e">La remontada</h2><p class="e" style="--d:1">${f0>f1&&f1>0?`Cumplimiento mes a mes: de ${fmt(f0)} vacantes sin cubrir entre enero y marzo a solo ${fmt(f1)} desde octubre.`:'El cumplimiento del equipo, mes a mes.'}</p><div class="curva"><div class="lienzo"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline pathLength="1" points="${pts.join(' ')}"/></svg>${cm.map((x,k)=>`<i style="left:${X(x.k)}%;top:${Y(x.p)}%;--d:${k}"></i>`).join('')}<b class="b ini" style="left:${X(c0.k)}%;top:${Y(c0.p)}%">${pc(c0.p)}</b><div class="meta" style="left:${X(c1.k)}%;top:${Y(c1.p)}%"><b class="b">${pc(c1.p)}</b><img src="${cara1}" alt=""></div></div><div class="pie">${MES.map(m=>`<span>${m.slice(0,3)}</span>`).join('')}</div></div>`});
  }
  if(d.mejora){
   const [a,b]=d.mejora,q=x=>pc(x).replace(',0%','%');
   S.push({c:'x-mej',f:'#0c3a2a',p:'#8fdc1f1f',h:`<h2 class="e">Tu remontada</h2><p class="e" style="--d:1">Subiste ${nd((Math.round(b.p*1000)-Math.round(a.p*1000))/10)} puntos de cumplimiento en el último tramo del año.</p><div class="anios">${[[a,'Jul a sep'],[b,'Desde oct']].map(([x,l],k)=>`<div class="anio${k?' hoy':''}" style="--d:${k*2}">${k?`<img src="${cara1}" alt="">`:''}<b class="b">${q(x.p)}</b><div class="col" style="--h:${x.p/b.p}"><strong class="b">${fmt(x.env)} de ${fmt(x.tot)}</strong><small>vacantes cubiertas</small></div><span class="b">${l}</span></div>`).join('')}</div>`});
  }
  if(d.perfectas)S.push({c:'x-sem',f:'#5a2a86',p:'#fff2',h:`<h2 class="e">${d.perfectas} ${d.perfectas===1?'semana perfecta':'semanas perfectas'}</h2><p class="e" style="--d:1">Cada pizza es una semana con el 100% de las vacantes cubiertas${grupo?' entre todos':''}, sobre ${d.semanas.length} semanas del año.</p><div class="pizzas">${MES.map((m,k)=>[m,d.semanas.filter(s=>s.mes===k)]).filter(([,s])=>s.length).map(([m,s],k)=>`<div style="--d:${k}"><div>${s.map(x=>x.p>=1?'<span class="ok">🍕</span>':`<span>${Math.floor(x.p*100)}%</span>`).join('')}</div><b>${m.slice(0,3)}</b></div>`).join('')}</div>`});
  const filas=grupo?d.rank.map(([n,v],k)=>`<li class="e" style="--d:${k}"><span>${k+1}</span>${ficha(n)}<span>${esc(n)}</span><span>${pc(v)}</span></li>`)
   :Array.from({length:d.n},(_,k)=>k===d.pos?`<li class="yo" style="--d:${k}"><span>${k+1}</span><div class="cara"><img src="${cara1}" alt=""></div><span>${esc(nom)}</span><span>${pc(d.cum)}</span></li>`:`<li class="e" style="--d:${k}"><span>${k+1}</span>${ficha(d.orden[k])}<span>· · · · ·</span><span></span></li>`);
  if(grupo?d.rank.length:d.pos>=0)S.push({c:'x-rank',f:'#05070f',p:'#8fdc1f2b',h:`<h2 class="e" style="color:var(--slime)">${grupo?`Ranking ${de}`:d.pos===0?'Primer puesto':'Puesto '+(d.pos+1)}</h2><p>Cumplimiento del año${grupo?'':`, entre ${d.n} selectores${d.posDem>=0?`. En demora: puesto ${d.posDem+1} de ${d.nRD}`:''}`}</p><ol class="tabla">${filas.join('')}</ol>`});
  if(d.aura)S.push({c:'x-aura',f:est[0],h:`<div class="dosc"><div class="halo e" style="--c1:${est[1]};--c2:${est[2]}"><img src="${cara1}" alt=""></div><div class="pal"><p class="e" style="--d:1">Tu aura</p>${d.aura.map((w,k)=>`<h2 class="e" style="--d:${k*2+2}">${w}</h2>`).join('')}${d.comp?`<p class="e" style="--d:9">Tu punto más fuerte: ${esc(d.comp[0].toLowerCase())}, ${d.comp[1]}/10.</p>`:''}</div></div>`});
  const voz=VOCES[ctx.key]||VOCES.otros,dice=discurso(grupo,MES[mb],mx);
  S.push({c:'x-voz',f:'#070b18',p:'#fff1',dur:dice.length*26+9500,al:hablar,h:`<div class="quien" style="background-image:${art}"></div><div class="globo e" style="--d:2;--m:${col};--mt:${ctx.tinta}"><strong class="b">${esc(voz[0])}</strong><p><span class="fantasma">${esc(dice)}</span><span class="texto" data-t="${esc(dice)}"></span></p></div>`});
  const datos=[['Altas '+YEAR,fmt(d.total)],['Mejor mes',MES[mb]],...(L.length?[['Local',tit(L[0][0])]]:[]),...(Z?[['Zonal',tit(Z[0])]]:[]),['Marca',gana[0]],...(d.cum!=null?[['Cumplimiento',pc(d.cum)]]:[]),...(d.dem!=null?[['Demora',nd(d.dem)+' días']]:[]),...(d.aura?[['Aura',d.aura[0]]]:[])];
  S.push({c:'x-carta',al:()=>prepararImagen(datos),f:col,fin:1,h:`<div class="carta e" style="--a:${art}"><div class="foto"><h2>${esc(ctx.label)}</h2></div><dl>${datos.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div><div class="fila e" style="--d:3;justify-content:center"><button class="btn" data-a="bajar">Descargar</button><button class="btn dos" data-a="otra">Ver de nuevo</button><button class="btn dos" data-a="no">Volver</button></div>`});
  return S;
  }

  // ---------- Carta para compartir ----------
  // Imagen vertical de 1080 x 1920 (tamaño de estado de WhatsApp) dibujada en un canvas. Usa solo
  // imágenes de este sitio. Se prepara al llegar a la carta: compartir exige responder al toque.
  let imagen = null;
  const cargar = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  function prepararImagen(datos) {
    if (!imagen) imagen = dibujarCarta(ctx, datos).catch(() => null);
  }
  async function dibujarCarta(c, datos) {
    const [arte, escudo] = await Promise.all([cargar(c.arte), cargar('images/tortuguitas-logo.jpg'),
      document.fonts.load('40px Bungee'), document.fonts.load('700 40px Rubik'), document.fonts.load('500 40px Rubik')]);
    const W = 1080, H = 1920, lz = document.createElement('canvas'), g = lz.getContext('2d');
    lz.width = W; lz.height = H;
    g.fillStyle = c.color; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(0,0,0,.13)';
    for (let y = 0; y < H; y += 32) for (let x = 0; x < W; x += 32) { g.beginPath(); g.arc(x + 16, y + 16, 5, 0, 7); g.fill(); }
    // Texto que se achica hasta entrar en el ancho
    const texto = (s, x, y, max, tam, letra, color, lado = 'left') => {
      g.textAlign = lado; g.fillStyle = color;
      do { g.font = letra.replace('$', tam); } while (g.measureText(s).width > max && --tam > 16);
      g.fillText(s, x, y);
    };
    g.save();
    g.beginPath(); g.roundRect(60, 60, W - 120, 1690, 56); g.fillStyle = '#fff8e8'; g.fill();
    g.beginPath(); g.roundRect(90, 90, W - 180, 800, 36); g.clip();
    g.fillStyle = '#0b1020'; g.fillRect(90, 90, W - 180, 800);
    if (arte) { const e = Math.max(900 / arte.width, 800 / arte.height); g.drawImage(arte, 540 - arte.width * e * 0.5, 90, arte.width * e, arte.height * e); }
    const som = g.createLinearGradient(0, 480, 0, 890);
    som.addColorStop(0, 'rgba(11,16,32,0)'); som.addColorStop(1, 'rgba(11,16,32,.95)');
    g.fillStyle = som; g.fillRect(90, 90, W - 180, 800);
    texto(c.label, 130, 760, 820, 92, '$px Bungee', '#fff');
    texto(`Wrapped ${YEAR}`, 130, 840, 820, 60, '$px Bungee', '#ffc52e');
    g.restore();
    const alto = 820 / datos.length;
    datos.forEach(([k, v], n) => {
      const y = 910 + n * alto;
      if (n) { g.fillStyle = 'rgba(11,16,32,.12)'; g.fillRect(130, y, W - 260, 4); }
      texto(k, 130, y + alto / 2 + 14, 380, 40, '500 $px Rubik', '#0b1020');
      texto(String(v), W - 130, y + alto / 2 + 15, 480, 44, '$px Bungee', '#0b1020', 'right');
    });
    if (escudo) { g.save(); g.beginPath(); g.arc(120, 1835, 52, 0, 7); g.clip(); g.drawImage(escudo, 68, 1783, 104, 104); g.restore(); }
    texto('Las Tortuguitas Ninja', 200, 1850, 800, 42, '$px Bungee', c.tinta);
    const blob = await new Promise((ok) => lz.toBlob(ok, 'image/png'));
    return blob && new File([blob], `wrapped-${YEAR}-${slug(c.label)}.png`, { type: 'image/png' });
  }
  // En el celular abre el menú de compartir (WhatsApp, etc.); en la compu descarga el archivo.
  async function bajar(b) {
    const f = await imagen;
    if (!f) { imagen = null; b.textContent = 'No se pudo'; return; }
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(f);
    a.download = f.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    b.textContent = '¡Lista!';
    setTimeout(() => { b.textContent = 'Descargar'; }, 2500);
  }

  // ---------- Puntos ----------
  // Colectivos lo más grandes posible que entren todos
  function estacionar(){
  const f=q$('.esc.on .flota');if(!f)return;
  const n=+f.dataset.n,W=f.clientWidth,H=f.clientHeight;let w=Math.min(W,300);
  while(w>14){const c=Math.floor(W/w);if(Math.ceil(n/c)*w*.6<=H)break;w*=.97}
  f.style.setProperty('--w',Math.floor(w)+'px');
  }
  function colocar(){
  estacionar();
  const W=cv.clientWidth,H=cv.clientHeight,dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;cx.setTransform(dpr,0,0,dpr,0,0);
  const s=E[i],n=P.length;visible=!!s.pts;if(!visible)return;
  const mv=W<700,px=Math.max(20,Math.min(90,W*.06));let q=[];
  if(s.pts==='numero'){
    const y0=Math.max(150,H*.2),alto=H*(mv?.4:.5),o=document.createElement('canvas'),c=o.getContext('2d',{willReadFrequently:true});o.width=W;o.height=H;
    const txt=fmt(n);c.font='200px Bungee';const fs=Math.min(alto/.72,200*(W-2*px)/c.measureText(txt).width);
    c.font=fs+'px Bungee';c.textBaseline='alphabetic';c.fillText(txt,px,y0+(alto+fs*.72)/2);
    const im=c.getImageData(0,0,W,H).data,en=p=>{const r=[];for(let y=y0;y<y0+alto+4;y+=p)for(let x=px;x<W;x+=p)if(im[((y|0)*W+(x|0))*4+3]>128)r.push([x,y]);return r};
    let a=1.5,b=60;for(let k=0;k<13;k++){const m=(a+b)/2;en(m).length>=n?a=m:b=m}
    q=en(a);while(q.length>n)q.splice(Math.random()*q.length|0,1);while(q.length<n)q.push(q[Math.random()*q.length|0]||[W/2,H/2]);
    q.sort(()=>Math.random()-.5);lado=a*.86;
  }else if(s.pts==='meses'||s.pts==='dias'){
    const dias=s.pts==='dias',nc=dias?11:12;P.forEach(p=>{p.col=dias?-1:p.m;p.dt=0});
    if(dias){let j=P.length;d.hist.forEach(([a,b],k)=>{for(let z=0;z<a+b;z++){const p=P[--j];p.col=k;p.dt=z<b}})}
    const y1=H-Math.max(76,H*.12),y0=mv?H*(dias?.44:.36):H*(dias?.4:.34),cw=(W-2*px)/nc,g=cw*.12,tot=(dias?d.hist:d.meses).map(sum),mx=Math.max(...tot);
    let c=Math.min(26,Math.sqrt((cw-g)*(y1-y0)/mx));let por=Math.max(1,Math.floor((cw-g)/c));while(Math.ceil(mx/por)*c>y1-y0)c*=.97,por=Math.max(1,Math.floor((cw-g)/c));
    const cont=Array(12).fill(0);q=P.map(p=>{if(p.col<0)return[Math.random()*W,-60-Math.random()*200];const k=cont[p.col]++;return[px+p.col*cw+(cw-por*c)/2+(k%por+.5)*c,y1-(Math.floor(k/por)+.5)*c]});lado=c*.84;
    const ej=q$('.esc.on .ejes');ej.style.cssText+=`;left:${px}px;width:${W-2*px}px;top:${y1+4}px`;
    ej.querySelectorAll('b').forEach((b,k)=>{if(dias)b.textContent=tot[k]||'';b.style.cssText=`position:absolute;left:${(k+.5)*cw}px;transform:translateX(-50%);top:${-4-Math.ceil(tot[k]/por)*c-34}px;font-size:22px`});
  }else{
    const sa=P.filter(p=>p.s).length,N=[sa,n-sa],r0=48,top=mv?H*.32:H*.27,bot=H-(mv?96:110),h=bot-top;
    const cen=mv?[[W*.5,top+h*.22],[W*.5,top+h*.76]]:[[W*.27,top+h/2],[W*.71,top+h/2]];
    const Rm=mv?Math.min(W*.42,h*.24):Math.min(W*.22,h*.48),k=Math.min(Math.sqrt((Rm*Rm-r0*r0)/Math.max(...N)),13);
    if(mv&&N[0]!==N[1]){const r=N.map(v=>Math.sqrt(r0*r0+v*k*k)),libre=h-2*r[0]-2*r[1]-60;cen[0][1]=top+r[0];cen[1][1]=top+2*r[0]+60+Math.max(0,libre)*.3+r[1]}
    const co=[0,0];q=P.map(p=>{const z=p.s?0:1,j=co[z]++,r=Math.sqrt(r0*r0+j*k*k),a=j*2.39996;return[cen[z][0]+r*Math.cos(a),cen[z][1]+r*Math.sin(a)]});lado=k*1.5;
    root.querySelectorAll('.pila').forEach(e=>{const z=+e.dataset.k;e.style.left=cen[z][0]-39+'px';e.style.top=cen[z][1]-39+'px';e.style.transform='none'});
    root.querySelectorAll('.dato').forEach(e=>{const z=+e.dataset.k,R=Math.sqrt(r0*r0+N[z]*k*k);e.style.top=cen[z][1]+R+8+'px';e.style.left='0';e.style.width='160px';e.style.marginLeft=cen[z][0]-80+'px';e.style.transform='none'});
  }
  desde=performance.now();P.forEach((p,j)=>{p.ax=p.x;p.ay=p.y;p.bx=q[j][0];p.by=q[j][1];p.r=quieto?0:Math.random()*600;p.co=s.tono(p)});
}
function dibujar(n){
  cx.clearRect(0,0,cv.width,cv.height);if(!visible)return;
  const red=lado>4.5;let u='';
  for(const p of P){let k=quieto?1:Math.max(0,Math.min(1,(n-desde-200-p.r)/1000));const e=k<.5?4*k*k*k:1-(-2*k+2)**3/2,arco=Math.sin(e*Math.PI)*60;
    p.x=p.ax+(p.bx-p.ax)*e+(p.r-300)/300*arco;p.y=p.ay+(p.by-p.ay)*e;
    if(p.co!==u)cx.fillStyle=u=p.co;
    if(red){cx.beginPath();cx.arc(p.x,p.y,lado/2,0,7);cx.fill()}else cx.fillRect(p.x-lado/2,p.y-lado/2,lado,lado)}
}

  // ---------- Historia ----------
  function contar(v) {
    const t0 = performance.now() + 500, el = q$('.num');
    const paso = (n) => {
      if (!root || E[i].c !== 'x-cum') return;
      const k = quieto ? 1 : Math.max(0, Math.min(1, (n - t0) / 1500)), e = 1 - (1 - k) ** 3;
      cortar(v * e);
      el.textContent = pc(v * e);
      if (k < 1) requestAnimationFrame(paso);
    };
    paso(performance.now());
  }
  function ir(k) {
    k = Math.max(0, Math.min(E.length - 1, k));
    root.querySelectorAll('.bg').forEach((e, j) => { e.classList.toggle('antes', j === i && j !== k); e.classList.toggle('on', j === k); });
    root.querySelectorAll('.esc').forEach((e, j) => e.classList.toggle('on', j === k));
    i = k; t = 0;
    root.classList.toggle('tapa', k === 0);
    root.classList.toggle('final', !!E[k].fin);
    root.querySelectorAll('.barras i').forEach((b, j) => { b.style.width = j < k - 1 || (j === k - 1 && E[k].fin) ? '100%' : '0'; });
    colocar();
    if (E[k].al) E[k].al();
  }
  function cuadro(n) {
    if (!root) return;
    const dt = Math.min(100, n - ult);
    ult = n;
    dibujar(n);
    if (!pausa && !fija && i > 0 && !E[i].fin) {
      t += dt;
      root.querySelectorAll('.barras i')[i - 1].style.width = Math.min(100, t / (E[i].dur || DUR) * 100) + '%';
      if (t > (E[i].dur || DUR)) ir(i + 1);
    }
    raf = requestAnimationFrame(cuadro);
  }
  function sonido(on) {
    if (on) Music.start(ctx.key); else Music.stop();
    const b = q$('.son');
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', on ? 'Silenciar música' : 'Activar música');
    b.querySelector('.onda').setAttribute('d', on ? 'M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13' : 'M16 9l6 6M22 9l-6 6');
  }
  // Pausa del botón o la barra espaciadora: queda fija hasta reanudar, aunque se cambie de escena.
  // (pausa, en cambio, es la de mantener apretado.) Detiene también la música, que sigue al reanudar.
  function pausar(si) {
    if (si && !fija) { sonaba = Music.isOn(); if (sonaba) sonido(false); }
    if (!si && fija && sonaba) { sonaba = false; sonido(true); }
    fija = si;
    const b = q$('.pau');
    b.setAttribute('aria-label', si ? 'Reanudar' : 'Pausar');
    b.querySelector('path').setAttribute('d', si ? 'M7 4l13 8-13 8z' : 'M8 5v14M16 5v14');
    root.classList.toggle('quieta', si);
  }
  function tecla(e) {
    // La pantalla de atrás también escucha las flechas y Enter: con el Wrapped abierto no le llegan.
    e.stopImmediatePropagation();
    if (e.key === 'Escape') cerrar();
    else if (i && e.key === 'ArrowRight') ir(i + 1);
    else if (i && e.key === 'ArrowLeft') ir(Math.max(1, i - 1));
    else if (i && e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); pausar(!fija); }
  }
  const soltar = () => { pausa = false; };
  const medir = () => { clearTimeout(rz); rz = setTimeout(() => { if (root) colocar(); }, 150); };

  function abrir(c) {
    if (root) return;
    ctx = c;
    imagen = null;
    d = calcular(c);
    if (!d) return;
    E = escenas();
    root = document.createElement('section');
    root.className = 'wz tapa';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', `Wrapped ${YEAR} de ${c.label}`);
    root.innerHTML = `
      ${E.map((s) => `<div class="bg ${s.art ? 'art' : 'trama'}" style="${s.art ? `--f:#0b1020;background-image:${s.art}` : `--f:${s.f};--p:${s.p || '#0002'}`}"></div>`).join('')}
      <canvas class="puntos" aria-hidden="true"></canvas>
      ${E.map((s) => `<article class="esc ${s.c}" style="--t:${s.t || '#fff'}">${s.h}</article>`).join('')}
      <div class="barras" aria-hidden="true">${E.slice(1).map(() => '<span><i></i></span>').join('')}</div>
      <div class="ctrl">
        <button type="button" class="pau"><svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg></button>
        <button type="button" class="son"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="onda"/></svg></button>
        <button type="button" data-a="no" aria-label="Cerrar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>
      </div>`;
    // Foto que no existe: se prueba la siguiente; sin ninguna, quedan las iniciales.
    root.querySelectorAll('img[data-otras]').forEach((img) => img.addEventListener('error', () => {
      const otras = img.dataset.otras ? img.dataset.otras.split('|') : [];
      if (otras.length) { img.dataset.otras = otras.slice(1).join('|'); img.src = FOTOS_BASE + otras[0]; } else img.remove();
    }));
    document.body.appendChild(root);
    document.body.classList.add('wz-abierto');
    cv = q$('.puntos');
    cx = cv.getContext('2d');
    // Un punto por alta, con su mes y su marca.
    P = [];
    d.meses.forEach(([a, b], m) => { for (let k = 0; k < a + b; k++) P.push({ m, s: k < a, x: Math.random() * innerWidth, y: -40 - Math.random() * 300 }); });

    // Tocar: derecha avanza, izquierda vuelve; mantener apretado pausa.
    root.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; baja = performance.now(); pausa = true; });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) {
        if (b.classList.contains('pau')) pausar(!fija);
        else if (b.classList.contains('son')) { sonaba = false; sonido(!Music.isOn()); }
        else if (b.dataset.a === 'ver') { sonido(true); ir(1); }
        else if (b.dataset.a === 'bajar') bajar(b);
        else if (b.dataset.a === 'otra') { pausar(false); ir(1); }
        else cerrar();
        return;
      }
      if (performance.now() - baja > 350 || i === 0 || E[i].fin) return;
      // Primer toque mientras habla: completa el texto; el siguiente avanza.
      if (q$('.x-voz.on.habla') && e.clientX >= innerWidth * 0.3) { callar(); return; }
      ir(e.clientX < innerWidth * 0.3 ? Math.max(1, i - 1) : i + 1);
    });
    root.addEventListener('pointermove', (e) => { // la carta final se inclina con el mouse
      const carta = q$('.x-carta.on .carta');
      if (!carta || quieto) return;
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      carta.style.setProperty('--ry', x * 26 + 'deg');
      carta.style.setProperty('--rx', -y * 18 + 'deg');
      carta.style.setProperty('--bx', 50 + x * 120 + '%');
    });
    addEventListener('pointerup', soltar);
    addEventListener('pointercancel', soltar);
    addEventListener('resize', medir);
    addEventListener('keydown', tecla, true);
    document.fonts?.load('40px Bungee', '0123456789'); // el número de altas se dibuja con esta letra

    i = 0; pausa = false; ult = performance.now();
    fija = false; sonaba = false;
    sonido(false);
    pausar(false);
    ir(0);
    void root.offsetWidth;
    root.classList.add('abierto');
    raf = requestAnimationFrame(cuadro);
    q$('[data-a="ver"]').focus({ preventScroll: true });
  }

  function cerrar() {
    if (!root) return;
    Music.stop();
    cancelAnimationFrame(raf);
    removeEventListener('pointerup', soltar);
    removeEventListener('pointercancel', soltar);
    removeEventListener('resize', medir);
    removeEventListener('keydown', tecla, true);
    const r = root;
    root = null;
    r.classList.remove('abierto');
    setTimeout(() => r.remove(), quieto ? 0 : 700);
    document.body.classList.remove('wz-abierto');
    if (ctx.alCerrar) ctx.alCerrar();
  }

  return { YEAR, meses, abrir, cerrar };
})();
