// app.js — filtros de período y agregaciones sobre window.ALTAS_DATA
(() => {
  const DATA = window.ALTAS_DATA;

  // ---------- Filtro por miembro (?miembro=) ----------
  // Cada integrante del equipo mapea a uno o más "selector" de data.js.
  // selectors: [] => todavía no tiene altas cargadas a su nombre -> pantalla S/D.
  // "otros" agrupa a los selectores que no tienen tarjeta propia en el equipo
  // (Emiliano, Mariano, Facundo, Alexis, Agustin Monte, Luana, Araceli,
  // Giselle y Balbina). Desde informe_anual_drive_12.xlsx ya no quedan altas
  // "sin selector asignado": cada una tiene su selector real.
  // color: mismo acento que su tarjeta en index.html, para que el header de su
  // dashboard se sienta "de esa persona" (el equipo sin filtrar usa KEVIN_COLOR).
  // avatar/tortuga: mismas fotos que usa index.html (avatar circular chico
  // y la foto "tortuga-*" grande) — se reusan acá como retrato del hero,
  // así el dashboard de cada uno se siente realmente "suyo" y no un molde
  // genérico con el nombre cambiado.
  const MEMBER_MAP = {
    agustin: { label: 'Agustín Márquez', selectors: ['Agustin'], color: '#5b2d78', avatar: 'images/agustin-marquez.jpg', tortuga: 'images/tortuga-agustin.jpg' },
    agustina: { label: 'Agustina Castillo', selectors: ['Agustina'], color: '#cc2f2f', avatar: 'images/agustina-castillo.jpg', tortuga: 'images/tortuga-agustina.jpg' },
    rafael: { label: 'Rafael Barberi', selectors: ['Rafael'], color: '#e2721f', avatar: 'images/rafael-barberi.jpg', tortuga: 'images/tortuga-rafael.jpg' },
    gustavo: { label: 'Gustavo Sotelo', selectors: ['Gustavo'], color: '#4f8fc9', avatar: 'images/gustavo-sotelo.jpg', tortuga: 'images/tortuga-gustavo.jpg' },
    albana: { label: 'Albana Pais', selectors: ['Albana'], color: '#d4a017', avatar: 'images/Albana-pais.jpeg', tortuga: 'images/tortuga-albana2.jpg' },
    otros: { label: 'Otros', selectors: ['Emiliano', 'Mariano', 'Facundo', 'Alexis', 'Agustin Monte', 'Luana', 'Araceli', 'Giselle', 'Balbina'], color: '#a9714a', avatar: null, tortuga: 'images/muertos en el camino.jpg' },
  };
  // Puesto de cada selector agrupado dentro de "Otros" (no tienen tarjeta
  // propia en index.html, pero sí un puesto real dentro del equipo): se usa
  // para armar los badges del hero de su dashboard (ver renderHeroBadges),
  // tomados con el mismo criterio que Agustín/Agustina en el organigrama.
  const OTROS_ROLES = {
    Emiliano: { label: 'Emiliano Pravato', puesto: 'Capacitador' },
    Mariano: { label: 'Mariano', puesto: 'Selector' },
    Facundo: { label: 'Facundo', puesto: 'Selector' },
    Alexis: { label: 'Alexis', puesto: 'Selector' },
    'Agustin Monte': { label: 'Agustín Monte', puesto: 'Selector' },
    Luana: { label: 'Luana', puesto: 'Selectora' },
    Araceli: { label: 'Araceli', puesto: 'Selectora' },
    Giselle: { label: 'Giselle', puesto: 'Selectora' },
    Balbina: { label: 'Balbina', puesto: 'Selectora' },
  };
  // Selectores que ya no forman parte del equipo: llevan una lápida junto
  // al nombre en todos lados (rankings, insignias de "Otros", resumen).
  const EX_EQUIPO = new Set(['Alexis', 'Agustin Monte', 'Luana', 'Araceli', 'Giselle', 'Balbina', 'Emiliano', 'Facundo', 'Mariano']);
  window.EX_EQUIPO = EX_EQUIPO;
  function nombreSel(n, label) {
    const txt = label || n;
    return EX_EQUIPO.has(n) ? `<span class="ex-equipo" title="Ya no forma parte del equipo">🪦 ${txt}</span>` : txt;
  }
  const KEVIN_COLOR = '#5c2430';
  // Panel sin filtrar (sin ?miembro=): también es "de alguien" — Kevin.
  const KEVIN = { label: 'Kevin García', color: KEVIN_COLOR, avatar: 'images/kevin-garcia.jpg', tortuga: 'images/tortuga-kevin.jpg' };

  const MIEMBRO_KEY = new URLSearchParams(location.search).get('miembro');
  const member = MIEMBRO_KEY ? MEMBER_MAP[MIEMBRO_KEY] : null;
  const memberSelectorSet = member ? new Set(member.selectors) : null;

  // Tematiza el header con el color de la persona (equipo completo = color de Kevin).
  function darken(hex, factor) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * factor);
    const g = Math.round(((n >> 8) & 255) * factor);
    const b = Math.round((n & 255) * factor);
    return `rgb(${r},${g},${b})`;
  }
  function tint(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const mix = (c) => Math.round(c + (255 - c) * amount);
    return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
  }
  (function themeHero() {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    const person = member || KEVIN;
    hero.style.background = `linear-gradient(135deg, ${person.color}, ${darken(person.color, 0.6)})`;
    hero.dataset.color = person.color; // lo usa transition.js para el portal de vuelta
    // --theme: acento de la persona para el resto de la hoja (títulos de
    // sección, chip activo, íconos de KPI, su fila en los rankings).
    document.documentElement.style.setProperty('--theme', person.color);
    if (person.tortuga) hero.style.setProperty('--tortuga-bg', `url('${person.tortuga}')`);
    const avatarEl = document.getElementById('heroAvatar');
    if (avatarEl && person.avatar) {
      avatarEl.src = person.avatar;
      avatarEl.alt = person.label;
    }
  })();

  // ---------- Perfil de competencias (radar autoevaluación vs. real) ----------
  // Arma el resumen narrativo siguiendo los números puntuales de cada
  // persona (no una plantilla fija): de dónde sale su fortaleza, si se
  // sostiene puertas afuera, si el punto más flojo es en realidad más fuerte
  // de lo que cree, y si hay alguna competencia con una distancia notable
  // que valga la pena nombrar aparte. round1 se declara más abajo en este
  // mismo archivo (function, así que queda "hoisteada" y disponible acá).
  function buildResumenCompetencias(nombreCorto, cats, self, real, topI, weakI) {
    const labels = cats.map(c => c.label);
    const pronombre = (i) => cats[i].genero === 'm' ? 'lo' : 'la';
    const parejo = (i) => cats[i].genero === 'm' ? 'parejo' : 'pareja';
    const sentences = [];
    const spread = round1(Math.max(...self) - Math.min(...self));
    const perfilTxt = spread <= 2.5
      ? 'presenta un perfil bastante parejo entre sus diez competencias evaluadas'
      : 'presenta un perfil con matices bien marcados entre sus diez competencias evaluadas';
    sentences.push(
      `${nombreCorto} ${perfilTxt}, con ${labels[topI].toLowerCase()} como su fortaleza más marcada (${self[topI]}/10) y ${labels[weakI].toLowerCase()} como la competencia con más margen para seguir creciendo (${self[weakI]}/10).`
    );

    if (!real) {
      sentences.push('Todavía no hay una evaluación real cargada para comparar, así que este resumen se basa únicamente en su autoevaluación.');
      return sentences.join(' ');
    }

    const gaps = self.map((v, i) => round1(v - real[i])); // >0: se autoevalúa más alto que la mirada externa
    let maxGapI = 0, minGapI = 0;
    gaps.forEach((g, i) => {
      if (g > gaps[maxGapI]) maxGapI = i;
      if (g < gaps[minGapI]) minGapI = i;
    });
    const avgGap = round1(gaps.reduce((a, b) => a + b, 0) / gaps.length);

    // ¿La fortaleza que más destaca se sostiene puertas afuera, o es ahí
    // donde más se abre la distancia con la mirada externa?
    if (gaps[topI] >= 2) {
      sentences.push(
        `Vale la pena nombrarlo: es justo en ${labels[topI].toLowerCase()} donde más se abre la distancia con la mirada externa (${real[topI]}/10 contra ${self[topI]}/10) — más que una debilidad, una buena oportunidad para confirmar puertas afuera lo que ya sabe que puede dar.`
      );
    } else if (gaps[topI] <= 0.5) {
      sentences.push(
        `Y no es solo autopercepción: la evaluación externa también ubica a ${labels[topI].toLowerCase()} entre lo más sólido (${real[topI]}/10), así que es un rasgo bien afianzado.`
      );
    }

    // ¿El punto más flojo en la autoevaluación en realidad se ve igual o
    // mejor desde afuera? Es una forma de nombrar la debilidad sin que
    // suene tan dura.
    if (gaps[weakI] <= 0) {
      sentences.push(
        `En ${labels[weakI].toLowerCase()} —lo que menos destaca en su propia mirada— la evaluación externa ${pronombre(weakI)} ubica ${parejo(weakI)} o incluso mejor (${real[weakI]}/10), así que probablemente no sea un punto tan flojo como parece.`
      );
    }

    // Mayor distancia puntual en el resto del perfil (si no fue mencionada ya).
    if (maxGapI !== topI && gaps[maxGapI] >= 2) {
      sentences.push(
        `También aparece una distancia a tener en cuenta en ${labels[maxGapI].toLowerCase()}: ${self[maxGapI]}/10 en su autoevaluación contra ${real[maxGapI]}/10 en la mirada externa.`
      );
    }

    // Cierre con la brecha general del perfil completo.
    if (avgGap > 1.2) {
      sentences.push(
        `En conjunto, la autoevaluación resulta más generosa que la mirada externa en casi todas las competencias —unos ${avgGap} puntos de diferencia en promedio—, algo para tener presente sin que le reste mérito a las fortalezas reales de fondo.`
      );
    } else if (avgGap < -0.3) {
      sentences.push(
        'En conjunto, la evaluación externa puntúa incluso por encima de la propia autopercepción, lo que habla más de una mirada autocrítica que de una limitación real.'
      );
    } else {
      sentences.push(
        'En conjunto, la autopercepción y la evaluación externa están bastante alineadas, sin diferencias relevantes entre ambas.'
      );
    }
    return sentences.join(' ');
  }

  // Se muestra en el dashboard de cualquier integrante con entrada en
  // COMPETENCIAS_DATA (competencias.js) — sin ?miembro= se usa 'kevin' (el
  // panel general es "el suyo", mismo criterio que themeHero más arriba).
  // No depende del período elegido en el toolbar, así que se arma una sola vez.
  function renderCompetencias() {
    const section = document.getElementById('competenciasSection');
    if (!section) return;
    const compKey = MIEMBRO_KEY || 'kevin';
    const comp = window.COMPETENCIAS_DATA && window.COMPETENCIAS_DATA[compKey];
    if (!comp) { section.style.display = 'none'; return; }
    section.style.display = '';

    const labels = window.COMPETENCIAS_CATEGORIAS.map(c => c.label);
    const self = comp.autoevaluacion;
    const real = comp.real; // puede no existir todavía para algún integrante
    const selfColor = member ? member.color : KEVIN_COLOR;
    const realColor = Charts.COLORS.orange;

    document.getElementById('competenciasNombre').textContent = `Perfil de competencias — ${comp.nombre}`;

    const datasets = [{ label: 'Autoevaluación', data: self, color: selfColor }];
    if (real) datasets.push({ label: 'Evaluación real', data: real, color: realColor, dashed: true, hidden: true });
    const chart = Charts.radar('chartCompetencias', labels, datasets);

    // Botón "Real": superpone la segunda serie sobre la primera, sin volver
    // a crear el gráfico (mismo canvas, mismos ejes) para que se vea "una
    // arriba de la otra" con su propio color/trazo (línea punteada). Si
    // todavía no hay evaluación real cargada para este integrante, el botón
    // queda deshabilitado en vez de escondido, para que quede claro que la
    // función existe pero falta el dato.
    const toggleBtn = document.getElementById('toggleReal');
    if (!real) {
      toggleBtn.disabled = true;
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.textContent = 'Evaluación real: sin datos';
      toggleBtn.onclick = null;
    } else {
      toggleBtn.disabled = false;
      const setToggle = (on) => {
        chart.data.datasets[1].hidden = !on;
        chart.update();
        toggleBtn.setAttribute('aria-pressed', String(on));
        toggleBtn.textContent = on ? 'Ocultar evaluación real' : 'Ver evaluación real';
      };
      setToggle(false);
      toggleBtn.onclick = () => setToggle(toggleBtn.getAttribute('aria-pressed') !== 'true');
    }

    // Punto más alto / más flojo, según la autoevaluación (el radar de base,
    // siempre visible), con el valor real al lado como referencia cuando existe.
    let topI = 0, weakI = 0;
    self.forEach((v, i) => {
      if (v > self[topI]) topI = i;
      if (v < self[weakI]) weakI = i;
    });
    const realSuffix = (i) => real ? ` (real: ${real[i]})` : '';
    document.getElementById('compTop').textContent = `${labels[topI]} · ${self[topI]}/10${realSuffix(topI)}`;
    document.getElementById('compWeak').textContent = `${labels[weakI]} · ${self[weakI]}/10${realSuffix(weakI)}`;

    // Resumen: se arma en base a los datos (no está escrito a mano), como el
    // texto descriptivo de la imagen de referencia. Cada persona tiene un
    // patrón de números distinto (dónde coincide con la mirada externa, dónde
    // se aleja, qué tan parejo es su perfil), así que el texto sigue esos
    // datos en vez de una plantilla fija — para que no todos los resúmenes
    // digan lo mismo con el nombre cambiado. El tono es honesto pero cuidado:
    // una brecha grande se nombra (con el número y la competencia puntual),
    // pero siempre encuadrada como algo a tener en cuenta, nunca como un
    // reproche ("se autopercibe mejor" quedó afuera a propósito). Se evitan
    // pronombres con género (lo/la, "consigo mismo/a") porque no sabemos el
    // género de cada integrante desde los datos.
    const nombreCorto = comp.nombre.split(' ')[0];
    document.getElementById('compSummary').textContent =
      buildResumenCompetencias(nombreCorto, window.COMPETENCIAS_CATEGORIAS, self, real, topI, weakI);
  }
  renderCompetencias();

  // Paleta del informe: en la vista de un integrante (o "Otros"), todos los
  // gráficos "agregados" (no desglosados por selector) usan tonos de su
  // propio color en vez de la paleta azul/gris genérica, para que todo el
  // informe se sienta "de esa persona". El panel general también es "de
  // alguien" (Kevin) y ahora usa su color con el mismo criterio en vez de
  // reservarlo solo para el header. Los widgets que sí necesitan distinguir
  // selectores entre sí (los 3 rankings) NO
  // pasan por col() — usan colorFor(selector), así que siguen multicolor
  // sin importar este THEME.
  const THEME = {
    base: member ? member.color : KEVIN_COLOR,
    light: tint(member ? member.color : KEVIN_COLOR, 0.45),
    lighter: tint(member ? member.color : KEVIN_COLOR, 0.75),
  };
  function col(key) {
    if (key === 'blueLight') return THEME.light;
    if (key === 'grey') return THEME.lighter;
    return THEME.base; // blue, purple, green, navy...
  }

  // Se rearma cuando llegan los meses en vivo de El Dojo (vivo.js: cumplimiento desde
  // nov 2026, altas desde dic 2026).
  const VIVO = window.DatosVivos ? window.DatosVivos.estado : { cumpl: false, altas: false };
  let ALTAS, CUMPL, CUMPL_MONTHS = [], ALL_MONTHS = [], YEARS = [];
  function aplicarDatos() {
    const set = member && member.selectors.length ? new Set(member.selectors) : null;
    ALTAS = set ? DATA.altas.filter(r => set.has(r.selector)) : member ? [] : DATA.altas;
    CUMPL = set ? DATA.cumplimiento.filter(r => set.has(r.selector)) : member ? [] : DATA.cumplimiento;
    CUMPL_MONTHS = [...new Set(CUMPL.map(r => r.mes))].sort();
    // Meses del período: los de las altas y los del cumplimiento (el mes en curso puede
    // tener vacantes antes de la primera alta), así "Mes actual" es el mes donde vamos.
    ALL_MONTHS = [...new Set(ALTAS.map(r => r.mes).concat(CUMPL_MONTHS))].sort();
    YEARS = [...new Set(ALL_MONTHS.map(m => m.slice(0, 4)))];
  }
  aplicarDatos();

  // Cumplimiento de 2024 y 2025: solo el promedio anual del equipo (no hay detalle por
  // mes ni por selector). Se usa cuando el período cae entero en uno de esos años.
  const CUMPL_ANUAL = { '2024': 0.76, '2025': 0.82 };
  function cumplAnual(months) {
    if (member || !months.length) return null;
    const y = months[0].slice(0, 4);
    if (!(y in CUMPL_ANUAL) || months.some(m => !m.startsWith(y + '-'))) return null;
    if (CUMPL_MONTHS.some(m => months.includes(m))) return null;
    return { anio: y, pct: CUMPL_ANUAL[y] };
  }

  // Mapa de zonas: es contexto general del equipo, así que solo se muestra
  // en el panel sin filtrar (Kevin). En la vista de un integrante se oculta
  // junto con su section-label para no ocupar espacio con algo que no aplica
  // a su propio informe.
  if (member) {
    const zonaLabel = document.getElementById('zonaSectionLabel');
    const zonaCard = document.getElementById('zonaMapCard');
    if (zonaLabel) zonaLabel.style.display = 'none';
    if (zonaCard) zonaCard.style.display = 'none';
    // Piccola tampoco: no tiene selector, así que no es de nadie del equipo.
    for (const id of ['piccolaSectionLabel', 'piccolaCard']) {
      const el = document.getElementById(id);
      if (el) el.style.display = 'none';
    }
  }

  if (member) {
    const breadcrumb = document.getElementById('heroBreadcrumb');
    const title = document.getElementById('heroTitle');
    const subtitle = document.getElementById('heroSubtitle');
    if (breadcrumb) breadcrumb.textContent = `Selección · Equipo · ${member.label}`;
    if (title) title.textContent = `Resultados — ${member.label}`;
    if (subtitle) subtitle.textContent = member.label === 'Otros'
      ? 'Altas, demora y cumplimiento agrupados de los selectores sin tarjeta propia en el equipo.'
      : `Altas, demora y cumplimiento de ${member.label}.`;
  }

  // Sin ninguna alta ni cumplimiento cargado a su nombre -> pantalla S/D en vez de dashboard vacío.
  if (member && ALTAS.length === 0 && CUMPL.length === 0) {
    document.getElementById('mainContent').style.display = 'none';
    const sd = document.getElementById('sdState');
    document.getElementById('sdMessage').textContent =
      `Todavía no hay altas ni cumplimiento cargados a nombre de ${member.label}. En cuanto se registren datos, los gráficos van a aparecer acá automáticamente.`;
    sd.style.display = 'block';
    return; // no hace falta inicializar el resto del dashboard
  }

  const MES_ABBR = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const monthLabel = (m) => {
    const [y, mm] = m.split('-');
    return `${MES_ABBR[parseInt(mm, 10) - 1]} ${y.slice(2)}`;
  };

  // Colores fijos por selector (no por orden de aparición): así el color de
  // Agustín/Agustina en "Presentismo", "Cumplimiento", etc. es
  // siempre el mismo que el de su propia tarjeta/dashboard, en cualquier
  // página donde aparezcan (Kevin, Otros...).
  const SELECTOR_COLORS = {
    Agustin: '#5b2d78',
    Agustina: '#cc2f2f',
    Rafael: '#e2721f',
    Gustavo: '#4f8fc9',
    Seleccion: '#0f1c3f',
    Facundo: '#3fbf7f',
    Mariano: '#f0a94c',
    Emiliano: '#06b6d4',
  };
  const PALETTE = ['#7c5cf0', '#4c7cf0', '#e05263', '#3fbf7f', '#f0a94c', '#06b6d4', '#c74fb0', '#0f1c3f'];
  function colorFor(selector) {
    if (!SELECTOR_COLORS[selector]) {
      const used = Object.keys(SELECTOR_COLORS).length;
      SELECTOR_COLORS[selector] = PALETTE[used % PALETTE.length];
    }
    return SELECTOR_COLORS[selector];
  }

  // Medalla + color acorde al puesto, usada en los 3 rankings de "Por
  // selector"/"Cumplimiento de selección" (y en las insignias del hero).
  const MEDAL_COLORS = ['#b8860b', '#6b7280', '#b5651d']; // oro, plata, bronce
  function medal(i) { return i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`; }
  function medalColor(i) { return MEDAL_COLORS[i] || null; }
  function rankIdxHtml(i) {
    const cls = medalColor(i) ? 'idx idx--medal' : 'idx';
    return `<span class="${cls}">${medal(i)}</span>`;
  }
  function rankColorCss(i) {
    const c = medalColor(i);
    return c ? `color:${c};` : '';
  }

  // ---------- Mapa de zonas (solo panel general de Kevin) ----------
  // Qué zona es cada local: zonas.js (lo comparte con el mapa 3D de la azotea).
  const zonaFor = (local) => window.ZONAS.zonaFor(local);
  const ZONA_INFO = {
    norte: { label: 'Zona Norte', pathClass: 'zona-norte', svgId: 'zonaSvgNorte' },
    oeste: { label: 'Zona Oeste', pathClass: 'zona-oeste', svgId: 'zonaSvgOeste' },
    sur: { label: 'Zona Sur', pathClass: 'zona-sur', svgId: 'zonaSvgSur' },
    capital: { label: 'Capital Federal', pathClass: 'zona-capital', svgId: 'zonaSvgCapital' },
    otros: { label: 'Otros (fuera de zona)', pathClass: null, svgId: null },
  };
  // Mapa de calor: rojo más intenso = más altas, más pálido = menos. La
  // escala se recalcula en cada render() contra el mín/máx de las 4 zonas
  // del período activo (no incluye "Otros", que no tiene forma en el mapa
  // y se mantiene gris neutro en la leyenda, como categoría aparte).
  const ZONA_HEAT_LIGHT = { r: 0xfd, g: 0xe4, b: 0xe1 }; // rosado pálido
  const ZONA_HEAT_DARK = { r: 0x7f, g: 0x1d, b: 0x1d };  // rojo intenso
  const ZONA_OTROS_COLOR = '#94a3b8';
  function heatColor(value, min, max) {
    const t = max > min ? (value - min) / (max - min) : (max > 0 ? 1 : 0);
    const r = Math.round(ZONA_HEAT_LIGHT.r + (ZONA_HEAT_DARK.r - ZONA_HEAT_LIGHT.r) * t);
    const g = Math.round(ZONA_HEAT_LIGHT.g + (ZONA_HEAT_DARK.g - ZONA_HEAT_LIGHT.g) * t);
    const b = Math.round(ZONA_HEAT_LIGHT.b + (ZONA_HEAT_DARK.b - ZONA_HEAT_LIGHT.b) * t);
    return `rgb(${r},${g},${b})`;
  }
  function renderZonas(altasF) {
    if (member) return; // sección oculta para vistas por integrante
    const legend = document.getElementById('zonaLegend');
    if (!legend) return;
    const counts = { norte: 0, oeste: 0, sur: 0, capital: 0, otros: 0 };
    const conLocal = altasF.filter(r => r.local); // ene/feb 2024 vienen sin local
    for (const r of conLocal) counts[zonaFor(r.local)]++;
    const total = conLocal.length;

    const zonaKeys = ['norte', 'oeste', 'sur', 'capital'];
    const zonaVals = zonaKeys.map(z => counts[z]);
    const minVal = Math.min(...zonaVals);
    const maxVal = Math.max(...zonaVals);
    const zonaColors = {};
    zonaKeys.forEach(z => {
      const c = heatColor(counts[z], minVal, maxVal);
      zonaColors[z] = c;
      const path = document.querySelector('.' + ZONA_INFO[z].pathClass);
      if (path) path.style.fill = c;
      const el = document.getElementById(ZONA_INFO[z].svgId);
      if (el) el.textContent = total ? `${fmtInt(counts[z])} altas` : 'sin datos';
    });
    zonaColors.otros = ZONA_OTROS_COLOR;

    legend.innerHTML = ['norte', 'oeste', 'sur', 'capital', 'otros'].map(z => {
      const info = ZONA_INFO[z];
      return `
        <li class="${z === 'otros' ? 'otros' : ''}"><span><span class="dot" style="background:${zonaColors[z]}"></span>${info.label}</span><span>${fmtInt(counts[z])} · ${fmtPct(pct(counts[z], total))}</span></li>`;
    }).join('');
  }

  // Meses de cumplimiento a usar para un período seleccionado: intersección
  // con los meses que realmente tienen datos de cumplimiento cargados: si el
  // filtro de altas no tiene equivalente en cumplimiento, se muestra el rango
  // completo disponible en vez de quedar vacío.
  function activeCumMonths(months) {
    const monthSet = new Set(months);
    const cumMonths = CUMPL_MONTHS.filter(m => monthSet.has(m));
    return cumMonths.length ? cumMonths : CUMPL_MONTHS;
  }

  let periodType = '12';
  let customSelected = new Set();

  function activeMonths() {
    if (periodType === 'historico') return ALL_MONTHS;
    if (periodType === 'custom') return ALL_MONTHS.filter(m => customSelected.has(m)).sort();
    if (periodType.startsWith('anio:')) return ALL_MONTHS.filter(m => m.startsWith(periodType.slice(5) + '-'));
    const n = parseInt(periodType, 10);
    return ALL_MONTHS.slice(-n);
  }

  // ---------- Aggregation helpers ----------
  function groupCount(rows, keyFn) {
    const map = new Map();
    for (const r of rows) {
      const k = keyFn(r);
      map.set(k, (map.get(k) || 0) + 1);
    }
    return map;
  }

  // Clampeado a 100%: algunas filas de la planilla fuente tienen "enviados" >
  // "total" por errores de carga (p. ej. Agustina, jul-2026, semana 1: total=3
  // cuando debería ser mayor). Un cumplimiento no puede superar el 100%.
  function pct(n, d) { return d > 0 ? Math.min(1, n / d) : 0; }
  function fmtPct(x) { return (x * 100).toFixed(1) + '%'; }
  function fmtInt(x) { return x.toLocaleString('es-AR'); }
  function fmtDias(x) { return x.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' d'; }
  // Promedio de demora (días hábiles) de un grupo de altas con dato.
  function demoraProm(rows) { return rows.length ? round1(rows.reduce((a, r) => a + r.demora, 0) / rows.length) : 0; }
  function round1(x) { return Math.round(x * 10) / 10; } // 1 decimal para valores que Chart.js grafica/muestra en tooltip

  // ---------- Render ----------
  function render() {
    const months = activeMonths();
    const monthSet = new Set(months);
    const altasF = ALTAS.filter(r => monthSet.has(r.mes));
    // Para el ranking de volumen (insignias del hero) y "Presentismo por selector": si hay un
    // integrante filtrado, esos dos widgets igual se calculan sobre TODO el
    // equipo (no solo sus selectores), para que se vea dónde queda parado
    // respecto al resto en vez de un ranking de una sola fila.
    const allAltasF = member ? DATA.altas.filter(r => monthSet.has(r.mes)) : altasF;

    renderZonas(altasF);
    renderKpis(altasF, months);
    renderAltasMes(months, altasF);
    renderTops(altasF);
    renderPiccola(months);
    const { rankVolumen, rankDemora } = renderPorSelector(months, altasF, allAltasF);
    const rankCumplimiento = renderCumplimiento(months);
    renderHeroBadges(rankVolumen, rankDemora, rankCumplimiento);

    document.getElementById('fuenteNote').textContent = 'Fuente: ' + DATA.fuente
      + (VIVO.altas ? ` · desde ${monthLabel(VIVO.ALTAS_DESDE)}: altas en vivo de El Dojo (vacantes en COMUNICADO)` : '');
  }

  // Insignias del hero: en qué puesto queda el integrante (dentro de todo el
  // equipo) en cada uno de los tres rankings. Solo tiene sentido para un
  // selector individual real (no el panel de Kevin ni el grupo "Otros",
  // que mezcla varios selectores sin un puesto propio único).
  function renderHeroBadges(rankVolumen, rankDemora, rankCumplimiento) {
    const el = document.getElementById('heroBadges');
    if (!el) return;
    // medal() está definido más arriba (se reusa en los rankings de "Por selector").
    // Grupo con más de un selector (p. ej. "Otros"): no tiene un puesto único
    // en el ranking general, pero cada selector adentro sí tiene el suyo —
    // se muestra su puesto en el equipo + el lugar que ocupa en cada uno de
    // los tres rankings, con el mismo criterio (medal/#N) que un selector
    // individual más abajo.
    if (member && member.selectors.length > 1) {
      const findRank = (arr, name) => arr.findIndex(([n]) => n === name);
      el.innerHTML = member.selectors
        .map(s => {
          const role = OTROS_ROLES[s];
          if (!role) return null;
          const ranks = [
            ['demora', findRank(rankDemora, s)],
            ['cumplimiento', findRank(rankCumplimiento, s)],
          ]
            .filter(([, i]) => i > -1)
            .map(([label, i]) => `${medal(i)} ${label}`);
          const rankText = ranks.length ? ` — ${ranks.join(' · ')}` : '';
          return `${nombreSel(s, role.label)} · ${role.puesto}${rankText}`;
        })
        .filter(Boolean)
        .map((t, i) => `<span class="hero-badge" style="--i:${i}">${t}</span>`)
        .join('');
      return;
    }
    if (!member || member.selectors.length !== 1) { el.innerHTML = ''; return; }
    const findMine = (arr) => arr.findIndex(([n]) => memberSelectorSet.has(n));
    const items = [
      ['demora', findMine(rankDemora)],
      ['cumplimiento', findMine(rankCumplimiento)],
    ];
    el.innerHTML = items
      .filter(([, i]) => i > -1)
      .map(([label, i], n) => `<span class="hero-badge" style="--i:${n}">${medal(i)} en ${label}</span>`)
      .join('');
  }

  // Íconos de las tarjetas KPI (trazo simple, toman el color --theme).
  const KPI_ICONS = {
    altas: '<circle cx="9" cy="8" r="4"/><path d="M15 20a6 6 0 0 0-12 0"/><path d="M19 8v6M16 11h6"/>',
    demora: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
    sabores: '<path d="M4 10v10h16V10"/><path d="M3 10l2-6h14l2 6z"/><path d="M10 20v-5h4v5"/>',
    extremas: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3 14.5h18"/><path d="M4 17.5h16a2 2 0 0 1-2 2.5H6a2 2 0 0 1-2-2.5z"/>',
    cumplimiento: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
  };
  // Mini tendencia mensual dentro de cada KPI (mismos datos del período).
  let sparkSeq = 0;
  function sparkline(vals) {
    if (vals.length < 2) return '';
    const w = 200, h = 36;
    const min = Math.min(...vals), max = Math.max(...vals);
    const span = max - min || 1;
    const pts = vals.map((v, i) => [i / (vals.length - 1) * w, h - 3 - (v - min) / span * (h - 8)]);
    const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('');
    const gid = `kpiSpark${++sparkSeq}`;
    return `<svg class="kpi-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${THEME.base}" stop-opacity=".3"/><stop offset="1" stop-color="${THEME.base}" stop-opacity="0"/></linearGradient></defs>
      <path class="kpi-spark-area" d="${d}L${w},${h}L0,${h}Z" fill="url(#${gid})"/>
      <path class="kpi-spark-line" d="${d}" pathLength="1" fill="none" stroke="${THEME.base}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  }
  // Contador animado: arranca desde el valor que mostraba antes (o 0) y
  // termina exactamente en el valor real, con el mismo formato.
  const kpiPrev = {};
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(el, key, to, fmt) {
    const from = kpiPrev[key] != null ? kpiPrev[key] : 0;
    kpiPrev[key] = to;
    if (reduceMotion || from === to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 900;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 3);
      const v = from + (to - from) * e;
      el.textContent = fmt(k < 1 ? (Number.isInteger(to) ? Math.round(v) : v) : to);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderKpis(altasF, months) {
    const total = altasF.length;
    // Demora: días hábiles de apertura de la vacante a primer día (dato del
    // portal, desde dic 2026). Las altas sin dato (historial del Excel) no cuentan.
    const conDemora = altasF.filter(r => r.demora != null);
    const sabores = altasF.filter(r => r.marca === 'Sabores').length;
    const extremas = altasF.filter(r => r.marca === 'Extremas').length;

    // Antes usaba CUMPL entero sin filtrar por período: el KPI quedaba fijo
    // sin importar el filtro de meses elegido. Ahora usa el mismo rango de
    // meses (con el mismo fallback) que el ranking de abajo (renderCumplimiento).
    const anual = cumplAnual(months);
    const cumMonths = anual ? [] : activeCumMonths(months);
    const cumplRows = CUMPL.filter(r => cumMonths.includes(r.mes));
    const totalEnv = cumplRows.reduce((a, r) => a + (r.enviados || 0), 0);
    const totalVac = cumplRows.reduce((a, r) => a + (r.total || 0), 0);
    const cumplProm = anual ? anual.pct : pct(totalEnv, totalVac);

    // Tendencia mes a mes de cada KPI, para la mini línea de la tarjeta.
    const porMes = (fn) => months.map(m => fn(altasF.filter(r => r.mes === m)));
    const trendAltas = porMes(rows => rows.length);
    const trendDemora = months
      .map(m => altasF.filter(r => r.mes === m && r.demora != null))
      .filter(rows => rows.length)
      .map(demoraProm);
    const trendSabores = porMes(rows => rows.filter(r => r.marca === 'Sabores').length);
    const trendExtremas = porMes(rows => rows.filter(r => r.marca === 'Extremas').length);
    const trendCumpl = cumMonths.map(m => {
      const rows = cumplRows.filter(r => r.mes === m);
      return pct(rows.reduce((a, r) => a + (r.enviados || 0), 0), rows.reduce((a, r) => a + (r.total || 0), 0));
    });

    // Peso del último mes en el período: cuánto mueve el total (p. ej. un mes
    // con pocas altas o vacantes casi no cambia el promedio del año).
    const ultMes = months[months.length - 1];
    const subAltas = months.length > 1 && total
      ? `${monthLabel(ultMes)} es el ${pctEntero(altasF.filter(r => r.mes === ultMes).length, total)} del total` : '';
    const ultCum = cumMonths[cumMonths.length - 1];
    const vacUlt = cumplRows.filter(r => r.mes === ultCum).reduce((a, r) => a + (r.total || 0), 0);
    const subCumpl = anual ? `Promedio anual ${anual.anio} · sin detalle por mes`
      : cumMonths.length > 1 && totalVac
      ? `${monthLabel(ultCum)} es el ${pctEntero(vacUlt, totalVac)} de las vacantes` : 'Enviados / vacantes totales';
    // Sin dato de demora en el período (meses del Excel anual): S/D, no 0.
    const fmtDem = (x) => (conDemora.length ? fmtDias(x) : 'S/D');

    // Mismo período del año anterior (solo si esos meses tienen datos).
    const prevMonths = months.map(m => `${Number(m.slice(0, 4)) - 1}${m.slice(4)}`);
    const prevOk = prevMonths.length && prevMonths.every(m => ALL_MONTHS.includes(m));
    const prevRows = prevOk ? ALTAS.filter(r => prevMonths.includes(r.mes)) : [];
    const prevLbl = prevMonths.length === 1 ? monthLabel(prevMonths[0])
      : `${monthLabel(prevMonths[0])}–${monthLabel(prevMonths[prevMonths.length - 1])}`;
    const vsAnt = (act, ant) => {
      if (!prevOk || !ant) return '';
      const v = (act - ant) / ant * 100;
      return `${v >= 0 ? '▲ +' : '▼ '}${v.toFixed(1).replace('.', ',')}% vs ${prevLbl} (${fmtInt(ant)})`;
    };
    const prevSab = prevRows.filter(r => r.marca === 'Sabores').length;
    const prevExt = prevRows.filter(r => r.marca === 'Extremas').length;

    const kpis = [
      { key: 'altas', label: 'ALTAS TOTALES', num: total, fmt: fmtInt, sub: vsAnt(total, prevRows.length) || subAltas, cls: 'c-blue', trend: trendAltas },
      { key: 'demora', label: 'DEMORA PROMEDIO', num: demoraProm(conDemora), fmt: fmtDem, sub: conDemora.length ? `Días hábiles de apertura a primer día · ${fmtInt(conDemora.length)} altas` : 'Sin dato de demora en el período (desde dic 2026)', cls: 'c-green', trend: trendDemora },
      { key: 'sabores', label: 'SABORES EXPRESS', num: sabores, fmt: fmtInt, sub: [`${fmtPct(pct(sabores, total))} del total`, vsAnt(sabores, prevSab)].filter(Boolean).join(' · '), cls: 'c-blue', trend: trendSabores },
      { key: 'extremas', label: 'HAMBURGUESAS EXTREMAS', num: extremas, fmt: fmtInt, sub: [`${fmtPct(pct(extremas, total))} del total`, vsAnt(extremas, prevExt)].filter(Boolean).join(' · '), cls: 'c-blue', trend: trendExtremas },
      { key: 'cumplimiento', label: 'CUMPLIMIENTO PROMEDIO', num: cumplProm, fmt: fmtPct, sub: subCumpl, cls: 'c-purple', trend: trendCumpl },
    ];

    // Las 5 tarjetas comparten el color de THEME (en vez de azul/verde/violeta
    // genéricos) para que el panel se sienta "de esa persona" — Kevin
    // incluido, con el suyo.
    const kpisEl = document.getElementById('kpis');
    kpisEl.innerHTML = kpis.map((k, i) => `
      <div class="kpi ${k.cls}" style="border-top-color:${THEME.base};--i:${i}">
        <div class="kpi-head">
          <span class="kpi-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KPI_ICONS[k.key]}</svg></span>
          <div class="label">${k.label}</div>
        </div>
        <div class="value">${k.fmt(k.num)}</div>
        <div class="sub">${k.sub}</div>
        ${sparkline(k.trend)}
      </div>`).join('');
    kpisEl.querySelectorAll('.kpi .value').forEach((el, i) => countUp(el, kpis[i].key, kpis[i].num, kpis[i].fmt));
  }

  // % entero para leer rápido ("6%"); lo que no llega a 1% queda "<1%"
  function pctEntero(n, tot) {
    if (!tot || !n) return '0%';
    const v = n / tot * 100;
    return v < 1 ? '<1%' : Math.round(v) + '%';
  }

  function renderAltasMes(months, altasF) {
    const counts = groupCount(altasF, r => r.mes);
    const data = months.map(m => counts.get(m) || 0);
    const tot = data.reduce((a, n) => a + n, 0);
    Charts.line('chartAltasMes', months.map(monthLabel), data, { color: col('blue'),
      afterLabel: (i) => tot ? ` Es el ${pctEntero(data[i], tot)} de las altas del período` : '' });
  }

  function topN(rows, keyFn, n = 5) {
    const map = groupCount(rows, keyFn);
    map.delete(''); // altas sin zonal/local asignado (2024 y ene-abr 2025) no cuentan como uno más
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  }

  function renderTops(altasF) {
    const sab = altasF.filter(r => r.marca === 'Sabores');
    const ext = altasF.filter(r => r.marca === 'Extremas');

    const tz1 = topN(sab, r => r.zonal);
    const tz2 = topN(ext, r => r.zonal);
    const tl1 = topN(sab, r => r.local);
    const tl2 = topN(ext, r => r.local);

    Charts.horizontalBar('chartTopZonalSabores', tz1.map(x => x[0]), tz1.map(x => x[1]), col('blue'));
    Charts.horizontalBar('chartTopZonalExtremas', tz2.map(x => x[0]), tz2.map(x => x[1]), col('blueLight'));
    Charts.horizontalBar('chartTopLocalSabores', tl1.map(x => x[0]), tl1.map(x => x[1]), col('blue'));
    Charts.horizontalBar('chartTopLocalExtremas', tl2.map(x => x[0]), tl2.map(x => x[1]), col('blueLight'));
  }

  // ---------- Comparación por año ----------
  // Años completos (no depende del período): una línea por año en Ene–Dic y
  // una tabla de totales. La variación compara solo los mismos meses del año
  // anterior, para que un año en curso (p. ej. 2026 hasta octubre) no se
  // compare contra 12 meses. Sin color de "bien/mal": más altas no es mejor.
  function renderAnios() {
    const tabla = document.getElementById('aniosTabla');
    if (!tabla) return;
    const porAnio = new Map(YEARS.map(y => [y, ALTAS.filter(r => r.mes.startsWith(y + '-'))]));
    const mesesDe = (y) => [...new Set(porAnio.get(y).map(r => r.mes.slice(5)))].sort();
    const rangoMeses = (mm) => mm.length === 12 ? '12 meses'
      : `${MES_ABBR[+mm[0] - 1]}–${MES_ABBR[+mm[mm.length - 1] - 1]}`;

    // Gráfico: el año más nuevo con el color de la persona, los anteriores
    // más claros y el más viejo punteado.
    const n = YEARS.length;
    const datasets = YEARS.map((y, i) => {
      const counts = groupCount(porAnio.get(y), r => r.mes.slice(5));
      const back = n - 1 - i; // 0 = año más nuevo
      return {
        label: y,
        data: MES_ABBR.map((_, k) => counts.get(String(k + 1).padStart(2, '0')) ?? null),
        color: back === 0 ? THEME.base : tint(member ? member.color : KEVIN_COLOR, Math.min(0.7, 0.4 * back)),
        dashed: back >= 2,
      };
    });
    Charts.multiLine('chartAnios', MES_ABBR, datasets);

    // Cumplimiento del año: enviados / vacantes de los meses cargados; 2024 y 2025 solo
    // tienen el promedio anual del equipo (CUMPL_ANUAL).
    const cumplDeAnio = (y) => {
      const rows = CUMPL.filter(r => r.mes.startsWith(y + '-'));
      const tot = rows.reduce((a, r) => a + (r.total || 0), 0);
      if (tot) return fmtPct(pct(rows.reduce((a, r) => a + (r.enviados || 0), 0), tot));
      return !member && CUMPL_ANUAL[y] != null ? fmtPct(CUMPL_ANUAL[y]) : '—';
    };
    tabla.innerHTML = `<thead><tr><th>Año</th><th>Altas</th><th>Sabores</th><th>Extremas</th><th>Prom./mes</th><th>Cumplimiento</th><th>vs. año ant.</th></tr></thead><tbody>` +
      YEARS.slice().reverse().map(y => {
        const rows = porAnio.get(y);
        const mm = mesesDe(y);
        const prev = String(+y - 1);
        let varTxt = '—', varSub = '';
        if (porAnio.has(prev)) {
          const prevMeses = new Set(mesesDe(prev));
          if (mm.every(m => prevMeses.has(m))) {
            const mismos = new Set(mm);
            const base = porAnio.get(prev).filter(r => mismos.has(r.mes.slice(5))).length;
            const v = base ? rows.length / base - 1 : null;
            if (v != null) {
              varTxt = `${v >= 0 ? '▲ +' : '▼ '}${(v * 100).toFixed(1)}%`;
              varSub = mm.length === 12 ? `vs. ${prev}` : `vs. ${rangoMeses(mm)} ${prev}`;
            }
          } else {
            varSub = 'sin los mismos meses';
          }
        }
        return `<tr>
          <td class="anio">${y}<small>${rangoMeses(mm)}</small></td>
          <td class="total">${fmtInt(rows.length)}</td>
          <td>${fmtInt(rows.filter(r => r.marca === 'Sabores').length)}</td>
          <td>${fmtInt(rows.filter(r => r.marca === 'Extremas').length)}</td>
          <td>${fmtInt(Math.round(rows.length / Math.max(1, mm.length)))}</td>
          <td>${cumplDeAnio(y)}</td>
          <td class="var">${varTxt}${varSub ? `<small>${varSub}</small>` : ''}</td>
        </tr>`;
      }).join('') + '</tbody>';

    const desc = document.getElementById('aniosDesc');
    if (desc) desc.textContent = 'La variación compara los mismos meses del año anterior.' +
      (YEARS.includes('2024') ? ' 2024 y Ene–Abr 2025 salen de la planilla de rotación.' : '') +
      (!member ? ' Cumplimiento de 2024 y 2025: promedio anual del equipo.' : '');
  }

  // ---------- Piccola (apartado, solo panel general) ----------
  // Marca aparte: viene como totales mensuales (crew + gerenciales) de la hoja
  // "Rotacion" de Rotacion_mensual_Anual.xlsx, sin local ni selector, así que
  // no suma en los KPIs ni en los gráficos de altas. Cerró en noviembre 2024.
  const PICCOLA = DATA.piccola || [];
  const PICCOLA_CIERRE = 'cerró en Nov 24';
  function renderPiccola(months) {
    if (member) return; // sección oculta para vistas por integrante
    const desc = document.getElementById('piccolaDesc');
    const wrap = document.getElementById('piccolaChartWrap');
    if (!desc || !wrap) return;
    const monthSet = new Set(months);
    const rows = PICCOLA.filter(r => monthSet.has(r.mes));
    const rango = PICCOLA.length
      ? `${monthLabel(PICCOLA[0].mes)} a ${monthLabel(PICCOLA[PICCOLA.length - 1].mes)}`
      : 'sin datos';
    wrap.style.display = rows.length ? '' : 'none';
    if (!rows.length) {
      desc.textContent = `Sin datos en este período · Piccola solo tiene datos de ${rango} (${PICCOLA_CIERRE}; elegí Histórico o esos meses).`;
      return;
    }
    const total = rows.reduce((a, r) => a + r.altas, 0);
    desc.textContent = `${fmtInt(total)} altas en el período (crew + gerenciales) · no suman en Altas totales · sin desglose por local ni selector · datos de ${rango} · ${PICCOLA_CIERRE}`;
    Charts.line('chartPiccola', rows.map(r => monthLabel(r.mes)), rows.map(r => r.altas), { color: col('blue') });
  }

  function renderPorSelector(months, altasF, allAltasF) {
    // Ranking por volumen (todo el equipo): ya no se muestra como tarjeta,
    // pero se usa para la insignia del hero y el orden de presentismo.
    // .filter(Boolean): las altas de 2024 no tienen selector asignado.
    const rankOrder = [...new Set(allAltasF.map(r => r.selector))]
      .filter(Boolean)
      .map(s => [s, allAltasF.filter(r => r.selector === s).length])
      .sort((a, b) => b[1] - a[1]);
    const rankNames = rankOrder.map(x => x[0]);
    const isMe = (n) => memberSelectorSet && memberSelectorSet.has(n);
    // Demora por selector (todo el equipo): menos días hábiles = mejor puesto.
    // Solo selectores con dato de demora en el período.
    const order2 = rankNames
      .map(s => [s, allAltasF.filter(r => r.selector === s && r.demora != null)])
      .filter(([, rows]) => rows.length)
      .map(([s, rows]) => [s, demoraProm(rows)])
      .sort((a, b) => a[1] - b[1]);
    const maxDem = Math.max(1, ...order2.map(([, d]) => d));
    document.getElementById('rankDemora').innerHTML = order2.map(([n, d], i) => `
      <li class="${isMe(n) ? 'me' : ''}">
        ${rankIdxHtml(i)}
        <span class="name" style="${rankColorCss(i)}">${nombreSel(n)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${d / maxDem * 100}%;background:${colorFor(n)};--d:${i * 70}ms"></span></span>
        <span class="val" style="${rankColorCss(i)}">${fmtDias(d)}</span>
      </li>`).join('') || '<li class="desc">Sin dato de demora en el período (desde dic 2026).</li>';

    renderResumenSelector(months, allAltasF, rankNames, isMe);
    renderPlazoPuesto(altasF);

    return { rankVolumen: rankOrder, rankDemora: order2 };
  }

  // Plazo de demora por puesto (días hábiles de apertura a primer día).
  function limitePlazo(puesto) {
    const p = (puesto || '').toUpperCase();
    return p.startsWith('GERENTE') ? 7 : p.startsWith('ENCARGADO') ? 5 : 3;
  }
  function grupoPuesto(puesto) {
    const p = (puesto || '').toUpperCase();
    return p.startsWith('GERENTE') ? 'Gerente' : p.startsWith('ENCARGADO') ? 'Encargado' : 'Crew';
  }
  const conPlazo = (rows) => rows.filter(r => r.demora != null && r.puesto);
  const fueraPlazo = (rows) => rows.filter(r => r.demora > limitePlazo(r.puesto));
  const pctTxt = (n, d) => d ? fmtPct(pct(n, d)) : '—';

  // Volumen en contexto (altas por semana y vacantes asignadas), vacantes sin
  // cubrir, rechazo del zonal y fuera de plazo, por selector (todo el equipo).
  function renderResumenSelector(months, allAltasF, rankNames, isMe) {
    const el = document.getElementById('selResumen');
    if (!el) return;
    const cumF = DATA.cumplimiento.filter(r => months.includes(r.mes));
    const rech = (DATA.rechazos || []).filter(r => months.includes(r.mes));
    const hayRech = rech.length > 0;
    // Solo los selectores activos: sin los que ya no están (EX_EQUIPO) ni quienes
    // siguen en el equipo pero ya no seleccionan (NO_SELECTOR).
    const NO_SELECTOR = new Set(['Agustin']);
    const nombres = [...new Set([...rankNames, ...cumF.map(r => r.selector)])].filter(s => s && !EX_EQUIPO.has(s) && !NO_SELECTOR.has(s));
    // El rechazo zonal existe solo en los meses con dato: se compara contra las altas de esos meses.
    const mesesRech = new Set(rech.map(r => r.mes));
    const filas = nombres.map(s => {
      const altas = allAltasF.filter(r => r.selector === s);
      const cum = cumF.filter(r => r.selector === s);
      const vac = cum.reduce((a, r) => a + (r.total || 0), 0);
      const env = cum.reduce((a, r) => a + (r.enviados || 0), 0);
      const semanas = new Set(cum.map(r => `${r.mes}|${r.semana}`)).size;
      const rz = rech.filter(r => r.selector === s).reduce((a, r) => a + (r.n || 0), 0);
      const cp = conPlazo(altas);
      const altasRech = altas.filter(r => mesesRech.has(r.mes)).length;
      return { s, altas: altas.length, altasRech, vac, faltan: Math.max(0, vac - env), semanas, rz, cp: cp.length, fuera: fueraPlazo(cp).length };
    }).filter(f => f.altas || f.vac).sort((a, b) => b.altas - a.altas);
    const num = (x) => fmtInt(x);
    const dec = (x) => x.toFixed(1).replace('.', ',');
    const maxSem = Math.max(1, ...filas.map(f => f.semanas ? f.altas / f.semanas : 0));
    // Promedio del equipo (marca vertical en cada barra) para comparar de un vistazo.
    const sum = (k) => filas.reduce((a, f) => a + f[k], 0);
    const eq = {
      cub: pct(sum('vac') - sum('faltan'), sum('vac')),
      rech: pct(sum('rz'), sum('rz') + sum('altasRech')),
      fuera: pct(sum('fuera'), sum('cp')),
      sem: sum('semanas') ? sum('altas') / sum('semanas') : 0,
    };
    // marca = posición del promedio del equipo (triángulo + línea), marcaTxt = su valor escrito.
    const barra = (lbl, val, w, color, sub, marca, marcaTxt) => `
      <div class="sr-met">
        <div class="sr-met-top"><span>${lbl}</span><b>${val}</b></div>
        <div class="sr-track"><span class="sr-fill" style="width:${Math.max(0, Math.min(100, w))}%;background:${color}"></span>${marca != null ? `<i class="sr-mark" style="left:${Math.max(0, Math.min(100, marca))}%" title="Promedio del equipo: ${marcaTxt}"></i>` : ''}</div>
        <div class="sr-met-sub"><span>${sub || ''}</span>${marca != null ? `<span class="sr-eq">▼ Equipo ${marcaTxt}</span>` : ''}</div>
      </div>`;
    el.innerHTML = filas.map((f, i) => {
      const c = THEME.base;
      const sem = f.semanas ? f.altas / f.semanas : 0;
      const cub = pct(f.vac - f.faltan, f.vac);
      const rech = pct(f.rz, f.rz + f.altasRech);
      const fuera = pct(f.fuera, f.cp);
      return `<div class="sr-card${isMe(f.s) ? ' me' : ''}" style="--c:${c};--i:${i}">
        <div class="sr-head"><span class="sr-dot"></span><span class="sr-name">${nombreSel(f.s)}</span></div>
        <div class="sr-big">${num(f.altas)}<small>altas</small></div>
        <div class="sr-ctx">${f.vac ? `${num(f.vac)} vacantes · ${num(f.faltan)} sin cubrir` : 'Sin vacantes en el período'}</div>
        ${barra('Altas por semana', f.semanas ? dec(sem) : '—', sem / maxSem * 100, THEME.base, f.semanas ? `${f.semanas} semanas con vacantes` : '', eq.sem / maxSem * 100, dec(eq.sem))}
        ${barra('Cubiertas', f.vac ? fmtPct(cub) : '—', cub * 100, THEME.light, '', eq.cub * 100, fmtPct(eq.cub))}
        ${barra('Rechazo zonal', hayRech && f.altasRech + f.rz ? fmtPct(rech) : '—', rech * 100, THEME.light, hayRech ? `${num(f.rz)} rechazos` : '', hayRech ? eq.rech * 100 : null, fmtPct(eq.rech))}
        ${barra('Fuera de plazo', f.cp ? fmtPct(fuera) : '—', fuera * 100, THEME.base, f.cp ? `${num(f.fuera)} de ${num(f.cp)} altas` : '', f.cp ? eq.fuera * 100 : null, fmtPct(eq.fuera))}
      </div>`;
    }).join('') || '<p class="desc">Sin datos en el período.</p>';
    const desc = document.getElementById('selResumenDesc');
    if (desc) desc.textContent = 'Equipo activo · ▼ marca el promedio del equipo en cada barra · Rechazo zonal: rechazos sobre (rechazos + altas), desde dic 2026'
      + (hayRech ? '' : ' · sin dato de rechazos ni plazos antes de dic 2026');
  }

  function renderPlazoPuesto(altasF) {
    const el = document.getElementById('plazoPuesto');
    if (!el) return;
    const cp = conPlazo(altasF);
    if (!cp.length) { el.innerHTML = '<p class="desc">Sin dato de plazo en el período (desde dic 2026).</p>'; return; }
    const grupos = ['Crew', 'Encargado', 'Gerente'].map(g => {
      const rows = cp.filter(r => grupoPuesto(r.puesto) === g);
      return { g, lim: limitePlazo(g), n: rows.length, fuera: fueraPlazo(rows).length, prom: demoraProm(rows) };
    }).filter(x => x.n);
    const tot = { n: cp.length, fuera: fueraPlazo(cp).length };
    const fila = (titulo, sub, n, fuera) => {
      const pf = pct(fuera, n) * 100, pe = 100 - pf;
      return `<div class="pz-row">
        <div class="pz-lbl"><b>${titulo}</b><span>${sub}</span></div>
        <div class="pz-bar">
          <span class="pz-ok" style="width:${pe}%">${pe >= 12 ? `${Math.round(pe)}% en plazo` : ''}</span>
          <span class="pz-out" style="width:${pf}%">${pf >= 12 ? `${Math.round(pf)}% fuera` : ''}</span>
        </div>
        <div class="pz-val"><b>${fmtInt(fuera)}</b><span>de ${fmtInt(n)}</span></div>
      </div>`;
    };
    el.innerHTML = `<div class="pz-hero"><b>${fmtPct(pct(tot.fuera, tot.n))}</b><span>de las altas del período llegó fuera de plazo (${fmtInt(tot.fuera)} de ${fmtInt(tot.n)})</span></div>`
      + grupos.map(x => fila(x.g, `plazo ${x.lim} d · prom. ${fmtDias(x.prom)}`, x.n, x.fuera)).join('')
      + `<div class="pz-leg"><span><i class="pz-ok"></i>En plazo</span><span><i class="pz-out"></i>Fuera de plazo</span></div>`;
  }

  function renderCumplimiento(months) {
    const anual = cumplAnual(months);
    if (anual) {
      // 2024 / 2025: un solo número del año para todo el equipo.
      const cumplDesc = document.getElementById('cumplDesc');
      if (cumplDesc) cumplDesc.textContent = `${anual.anio}: ${fmtPct(anual.pct)} de cumplimiento promedio del equipo · sin detalle por mes ni por selector`;
      Charts.line('chartCumplimientoMes', [anual.anio], [round1(anual.pct * 100)], { color: col('purple'), suffix: '%', insights: false });
      document.getElementById('rankCumplimiento').innerHTML =
        `<li class="rank-vacio"><span class="name">Sin detalle por selector en ${anual.anio}</span></li>`;
      return [];
    }
    const cumMonths = activeCumMonths(months);

    const rangeLabel = cumMonths.length
      ? `${monthLabel(cumMonths[0])} a ${monthLabel(cumMonths[cumMonths.length - 1])}`
      : 'sin datos';
    const cumplDesc = document.getElementById('cumplDesc');
    if (cumplDesc) cumplDesc.textContent = `Enviados vs. vacantes totales · datos disponibles solo para ${rangeLabel}`
      + (VIVO.cumpl ? ` · desde ${monthLabel(VIVO.CUMPL_DESDE)}, en vivo de El Dojo` : '');

    const cumF = CUMPL.filter(r => cumMonths.includes(r.mes));

    const dataByMonth = cumMonths.map(m => {
      const rows = cumF.filter(r => r.mes === m);
      const env = rows.reduce((a, r) => a + (r.enviados || 0), 0);
      const tot = rows.reduce((a, r) => a + (r.total || 0), 0);
      return round1(pct(env, tot) * 100);
    });
    // Promedio marcado = total enviados / total vacantes del período: el
    // mismo número que el KPI "Cumplimiento promedio" y el ranking de abajo.
    const avg = round1(pct(cumF.reduce((a, r) => a + (r.enviados || 0), 0), cumF.reduce((a, r) => a + (r.total || 0), 0)) * 100);
    // Peso de cada mes en el promedio = sus vacantes sobre las del período
    const vacMes = cumMonths.map(m => cumF.filter(r => r.mes === m).reduce((a, r) => a + (r.total || 0), 0));
    const vacTot = vacMes.reduce((a, n) => a + n, 0);
    Charts.line('chartCumplimientoMes', cumMonths.map(monthLabel), dataByMonth, { color: col('purple'), suffix: '%', avg,
      afterLabel: (i) => vacTot ? ` ${fmtInt(vacMes[i])} vacantes: el ${pctEntero(vacMes[i], vacTot)} de las del período` : '' });

    // Ranking de cumplimiento: todo el equipo en el mismo rango de meses (ver
    // comentario de allAltasF en render() — mismo criterio, para comparar
    // contra el resto en vez de mostrar una sola fila cuando hay un
    // integrante filtrado).
    const allCumF = member ? DATA.cumplimiento.filter(r => cumMonths.includes(r.mes)) : cumF;
    const selectores = [...new Set(allCumF.map(r => r.selector))];
    const ranking = selectores.map(s => {
      const rows = allCumF.filter(r => r.selector === s);
      const env = rows.reduce((a, r) => a + (r.enviados || 0), 0);
      const tot = rows.reduce((a, r) => a + (r.total || 0), 0);
      return [s, pct(env, tot)];
    }).sort((a, b) => b[1] - a[1]);

    document.getElementById('rankCumplimiento').innerHTML = ranking.map(([n, p], i) => `
      <li class="${memberSelectorSet && memberSelectorSet.has(n) ? 'me' : ''}">
        ${rankIdxHtml(i)}
        <span class="name" style="${rankColorCss(i)}">${nombreSel(n)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${p * 100}%;background:${colorFor(n)};--d:${i * 70}ms"></span></span>
        <span class="val" style="${rankColorCss(i)}">${fmtPct(p)}</span>
      </li>`).join('');

    return ranking;
  }

  // ---------- Toolbar ----------
  function buildMonthsPicker() {
    const el = document.getElementById('monthsPicker');
    el.innerHTML = ALL_MONTHS.map(m => `<span class="m-chip${customSelected.has(m) ? ' sel' : ''}" data-m="${m}">${monthLabel(m)}</span>`).join('');
    el.querySelectorAll('.m-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const m = chip.dataset.m;
        if (customSelected.has(m)) { customSelected.delete(m); chip.classList.remove('sel'); }
        else { customSelected.add(m); chip.classList.add('sel'); }
        if (periodType === 'custom') render();
      });
    });
  }

  // Un botón por año con datos ("Todo 2025"), antes de "Meses específicos...".
  // Se vuelve a armar cuando llegan los meses en vivo (puede aparecer un año nuevo).
  function buildYearChips() {
    document.querySelectorAll('#toolbar .chip[data-period^="anio:"]').forEach(b => b.remove());
    const custom = document.querySelector('#toolbar .chip[data-period="custom"]');
    for (const y of YEARS) {
      const b = document.createElement('button');
      b.className = 'chip' + (periodType === 'anio:' + y ? ' active' : '');
      b.dataset.period = 'anio:' + y;
      b.textContent = 'Todo ' + y;
      custom.before(b);
    }
  }

  function initToolbar() {
    const toolbar = document.getElementById('toolbar');
    toolbar.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip[data-period]');
      if (!chip) return;
      toolbar.querySelectorAll('.chip[data-period]').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      periodType = chip.dataset.period;
      document.getElementById('monthsPicker').classList.toggle('open', periodType === 'custom');
      if (periodType === 'custom' && customSelected.size === 0) {
        ALL_MONTHS.slice(-6).forEach(m => customSelected.add(m));
        document.querySelectorAll('#monthsPicker .m-chip').forEach(c => {
          if (customSelected.has(c.dataset.m)) c.classList.add('sel');
        });
      }
      render();
    });
    document.querySelector('#toolbar .chip[data-period="12"]').classList.add('active');
  }

  // Las tarjetas aparecen (fade + subida) a medida que entran en pantalla.
  // Las barras de los rankings esperan a que su tarjeta sea visible para
  // crecer (ver .sr en styles.css).
  function initScrollReveal() {
    if (!('IntersectionObserver' in window) || reduceMotion) return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('sr-in');
      io.unobserve(e.target);
    }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('#mainContent .card, #kpis').forEach((el) => {
      el.classList.add('sr');
      io.observe(el);
    });
  }

  buildMonthsPicker();
  buildYearChips();
  initToolbar();
  render();
  renderAnios();
  initScrollReveal();
  // Meses en vivo de El Dojo (vivo.js): se rearman meses, botones de año y gráficos.
  if (window.DatosVivos) window.DatosVivos.listo.then((est) => {
    if (!est.cumpl && !est.altas) return;
    aplicarDatos();
    buildMonthsPicker();
    buildYearChips();
    render();
    renderAnios();
  });

  // Botón "Resumen de tu año" (resumen.js): solo lee los mismos datos.
  if (window.ResumenAnual) {
    const person = member || KEVIN;
    window.ResumenAnual.init({
      key: MIEMBRO_KEY || 'kevin',
      data: DATA,
      selectors: member ? member.selectors : null,
      name: person.label.split(' ')[0],
      label: person.label,
      color: person.color,
      avatar: person.avatar,
      tortuga: person.tortuga,
      comp: (window.COMPETENCIAS_DATA && window.COMPETENCIAS_DATA[MIEMBRO_KEY || 'kevin']) || null,
      // Foto de cada selector para el ranking del resumen
      fotos: Object.assign({ Emiliano: 'images/emiliano-pravato.jpg' }, ...Object.values(MEMBER_MAP)
        .filter(m => m.avatar && m.selectors.length === 1).map(m => ({ [m.selectors[0]]: m.avatar }))),
    });
  }
})();
