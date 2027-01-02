// app.js — dashboard de altas (dashboard.html). Arma los totales sobre
// window.ALTAS_DATA (data.js + los meses en vivo de vivo.js) y dibuja las
// pantallas Altas, Zonas, Ranking, Equipo, Años y Perfil.
//   ?miembro=<clave>  panel de un integrante: su color, su fondo y sus datos
//                     (sin ?miembro= es el de Kevin: todo el equipo)
//   #<pantalla>       altas | zonas | ranking | equipo | anios | perfil
(() => {
  const DATA = window.ALTAS_DATA;

  // ---------- Integrantes ----------
  // sels: "selector" de data.js que le corresponde (null = todo el equipo).
  // Los colores de cada uno están en dashboard.css (.p-<clave>); "color" es el
  // de su ficha y lo usa la transición de portal (transition.js).
  // "Otros" agrupa a los que ya no están en el equipo.
  const EX_EQUIPO = ['Emiliano', 'Mariano', 'Facundo', 'Alexis', 'Agustin Monte', 'Luana', 'Araceli', 'Giselle', 'Balbina'];
  const EQUIPO = {
    kevin: { nombre: 'Kevin', chapa: 'Kevin, equipo', sels: null, color: '#5c2430', cara: 'images/icono-kevin.png', tortuga: 'images/tortuga-kevin.jpg' },
    agustina: { nombre: 'Agustina', sels: ['Agustina'], color: '#cc2f2f', cara: 'images/icono-agustina.png', tortuga: 'images/tortuga-agustina.jpg' },
    rafael: { nombre: 'Rafael', sels: ['Rafael'], color: '#e2721f', cara: 'images/icono-rafael.png', tortuga: 'images/tortuga-rafael.jpg' },
    gustavo: { nombre: 'Gustavo', sels: ['Gustavo'], color: '#4f8fc9', cara: 'images/icono-gustavo.png', tortuga: 'images/tortuga-gustavo.jpg' },
    albana: { nombre: 'Albana', sels: ['Albana'], color: '#d4a017', cara: 'images/icono-albana.png', tortuga: 'images/tortuga-albana2.jpg' },
    agustin: { nombre: 'Agustín', sels: ['Agustin'], color: '#5b2d78', cara: 'images/icono-agustin.png', tortuga: 'images/tortuga-agustin.jpg' },
    otros: { nombre: 'Otros', sels: EX_EQUIPO, color: '#a9714a', cara: 'images/icono-otros.jpg', tortuga: 'images/muertos en el camino.jpg' },
  };
  // Sigue en el equipo pero ya no selecciona: no entra en las tarjetas de los demás.
  const NO_SELECTOR = ['Agustin'];
  const MARCAS = {
    Sabores: { nombre: 'Sabores Express', icono: 'sabores' },
    Extremas: { nombre: 'Hamburguesas Extremas', icono: 'extremas' },
  };
  // Cumplimiento de 2024 y 2025: solo el promedio anual del equipo (no hay
  // detalle por mes ni por selector). Se usa si el período cae entero en ese año.
  const CUMPL_ANUAL = { 2024: 0.76, 2025: 0.82 };
  const DETALLE_DESDE = 'dic 2026'; // demora, plazos y rechazos

  const PANTALLAS = {
    altas: { nombre: 'Altas', icono: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM10 20v-6h4v6"/>' },
    zonas: { nombre: 'Zonas', icono: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
    ranking: { nombre: 'Ranking', icono: '<path d="M4 17l5-6 4 4 7-9M15 6h5v5"/>' },
    equipo: { nombre: 'Equipo', icono: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5"/>' },
    anios: { nombre: 'Años', icono: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>' },
    perfil: { nombre: 'Perfil', icono: null }, // lleva la cara del integrante
  };

  // ---------- Estado ----------
  let quien = 'kevin';
  let pantalla = 'altas';
  let periodo = '12'; // '1' | '3' | '6' | '12' | '<año>' | 'todo' | 'elegir'
  let elegidos = new Set(); // meses de "Elegir meses"
  let D; // totales (ver armarTotales)
  let vivoListo = false;
  let tocoPeriodo = false; // eligió un período a mano: no se lo cambia al llegar los datos en vivo

  // ---------- Utilidades ----------
  const $ = (id) => document.getElementById(id);
  const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const capital = (s) => s.toLowerCase().replace(/(^|[\s(.])\p{L}/gu, (c) => c.toUpperCase());
  const mesTxt = (m) => `${MES[+m.slice(5) - 1]} ${m.slice(2, 4)}`;
  const inicial = (m) => MES[+m.slice(5) - 1][0];
  const ent = (n) => Math.round(n).toLocaleString('es-AR');
  const dec = (n, d = 1) => n.toLocaleString('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d });
  // Clampeado a 100%: algunas filas de la planilla tienen más enviados que vacantes.
  const pct = (n, d) => (d > 0 ? Math.min(1, n / d) : 0);
  const pctTxt = (x) => `${dec(x * 100)}%`;
  const sumar = (filas, campo) => filas.reduce((a, r) => a + r[campo], 0);
  const sinRepetir = (a) => [...new Set(a)];
  const anioDe = (m) => m.slice(0, 4);

  const miembro = () => EQUIPO[quien];
  const general = () => !miembro().sels;
  const esMio = (sel) => general() || miembro().sels.includes(sel);
  const soyYo = (sel) => !general() && miembro().sels.includes(sel);
  const mios = (filas) => (general() ? filas : filas.filter((r) => esMio(r.sel)));
  const enMeses = (filas, meses) => { const s = new Set(meses); return filas.filter((r) => s.has(r.mes)); };

  const claveDe = (sel) => Object.keys(EQUIPO).find((k) => k !== 'otros' && EQUIPO[k].sels && EQUIPO[k].sels.includes(sel));
  const nombreDe = (sel) => (claveDe(sel) ? EQUIPO[claveDe(sel)].nombre : sel);
  const paleta = (sel) => `pal p-${claveDe(sel) || (quien === 'otros' && soyYo(sel) ? 'otros' : 'gris')}`;
  const cara = (sel, clase) => (claveDe(sel)
    ? `<img class="cara ${clase}" src="${EQUIPO[claveDe(sel)].cara}" alt="">`
    : `<span class="cara ${clase}">${esc(sel[0])}</span>`);

  // ---------- Totales ----------
  const limitePlazo = { Crew: 3, Encargado: 5, Gerente: 7 }; // días hábiles de apertura a primer día
  function grupoPuesto(puesto) {
    const p = (puesto || '').toUpperCase();
    return p.startsWith('GERENTE') ? 'Gerente' : p.startsWith('ENCARGADO') ? 'Encargado' : 'Crew';
  }

  // Cuenta filas iguales: agrupar(altas, r => ({ mes, sel })) -> [{ mes, sel, n }]
  function agrupar(filas, campos) {
    const m = new Map();
    for (const r of filas) {
      const o = campos(r);
      const k = Object.values(o).join('|');
      if (!m.has(k)) m.set(k, { ...o, n: 0 });
      m.get(k).n++;
    }
    return [...m.values()];
  }

  // Se rearma cuando llegan los meses en vivo de El Dojo (vivo.js).
  function armarTotales() {
    const { altas, cumplimiento } = DATA;
    const cumpl = new Map();
    for (const r of cumplimiento) {
      const k = `${r.mes}|${r.selector}`;
      if (!cumpl.has(k)) cumpl.set(k, { mes: r.mes, sel: r.selector, env: 0, tot: 0, sem: new Set() });
      const o = cumpl.get(k);
      o.env += r.enviados || 0;
      o.tot += r.total || 0;
      o.sem.add(r.semana);
    }
    D = {
      altas: agrupar(altas, (r) => ({ mes: r.mes, sel: r.selector || '', marca: r.marca })),
      zonas: agrupar(altas.filter((r) => r.local), (r) => ({ mes: r.mes, zona: window.ZONAS.zonaFor(r.local) })), // ene/feb 2024 vienen sin local
      zonales: agrupar(altas.filter((r) => r.zonal), (r) => ({ mes: r.mes, sel: r.selector || '', marca: r.marca, nombre: r.zonal })),
      locales: agrupar(altas.filter((r) => r.local), (r) => ({ mes: r.mes, sel: r.selector || '', marca: r.marca, nombre: r.local })),
      cumpl: [...cumpl.values()].map((o) => ({ ...o, sem: o.sem.size })),
      // Una fila por alta con dato de demora. El plazo necesita además el puesto.
      demora: altas.filter((r) => r.demora != null).map((r) => {
        const puesto = grupoPuesto(r.puesto);
        return { mes: r.mes, sel: r.selector || '', puesto, dias: r.demora, conPlazo: r.puesto ? 1 : 0, fuera: r.puesto && r.demora > limitePlazo[puesto] ? 1 : 0 };
      }),
      rechazos: (DATA.rechazos || []).map((r) => ({ mes: r.mes, sel: r.selector, n: r.n || 0 })),
    };
    // Meses de las altas y los del cumplimiento: el mes en curso puede tener
    // vacantes antes de la primera alta.
    D.meses = sinRepetir(D.altas.concat(D.cumpl).map((r) => r.mes)).sort();
  }

  const misMeses = () => {
    if (general()) return D.meses;
    const s = new Set(mios(D.altas).concat(mios(D.cumpl)).map((r) => r.mes));
    return D.meses.filter((m) => s.has(m));
  };
  const misAnios = () => sinRepetir(misMeses().map(anioDe)).sort().reverse();

  // ---------- Período ----------
  function periodos() {
    const n = misMeses().length;
    // Los que ya no seleccionan no tienen datos del mes en curso.
    const alDia = misMeses().at(-1) === D.meses.at(-1);
    const cortos = [['1', alDia ? 'Mes actual' : 'Último mes'], ['3', '3 meses'], ['6', '6 meses'], ['12', '12 meses']].filter(([k]) => general() || +k <= n);
    const anios = misAnios().length > 1 ? misAnios().map((a) => [a, a]) : [];
    const todo = general() ? [['todo', 'Histórico']] : cortos.some(([k]) => +k === n) ? [] : [['todo', 'Todo']];
    return [...cortos, ...anios, ...todo, ['elegir', 'Elegir meses']];
  }
  function periodoInicial() {
    const ps = periodos().map(([k]) => k);
    return ps.includes('12') ? '12' : ps.includes('todo') ? 'todo' : String(misMeses().length);
  }
  function mesesActivos() {
    const todos = misMeses();
    if (periodo === 'todo') return todos;
    if (periodo === 'elegir') return todos.filter((m) => elegidos.has(m));
    if (periodo.length === 4) return todos.filter((m) => anioDe(m) === periodo);
    return todos.slice(-periodo);
  }
  const anioAntes = (m) => `${anioDe(m) - 1}${m.slice(4)}`;
  // Sin huecos contra los meses que tienen datos de este integrante.
  function seguidos(ms) {
    const todos = misMeses();
    return todos.indexOf(ms.at(-1)) - todos.indexOf(ms[0]) === ms.length - 1;
  }
  function rango(ms) {
    if (ms.length === 1) return mesTxt(ms[0]);
    if (ms.length === 12 && ms[0].endsWith('-01') && ms[11].endsWith('-12') && anioDe(ms[0]) === anioDe(ms[11])) return anioDe(ms[0]);
    return seguidos(ms) ? `${mesTxt(ms[0])} a ${mesTxt(ms.at(-1))}` : `${ms.length} meses elegidos`;
  }
  // Mismo período del año anterior, solo si están todos esos meses. Hasta abril
  // de 2025 las altas no tienen selector: a un integrante no se lo compara contra
  // esos meses (daría un aumento que no existe).
  function mesesAntes(ms, conDato = misMeses()) {
    const p = ms.map(anioAntes);
    return p.every((m) => conDato.includes(m)) ? p : null;
  }
  // Sin color de "bien/mal": más altas no es mejor.
  const flecha = (act, ant) => `<b>${act >= ant ? '▲' : '▼'} ${dec(Math.abs(act / ant - 1) * 100)}%</b>`;
  const contra = (act, ant, ms) => (ms && ant ? `${flecha(act, ant)} vs ${seguidos(ms) ? rango(ms) : 'un año antes'}` : '');
  // Los últimos n meses del calendario hasta el final del período.
  function ultimos(ms, n) {
    const i = D.meses.indexOf(ms.at(-1));
    return D.meses.slice(Math.max(0, i - n + 1), i + 1);
  }

  // ---------- Cálculos ----------
  const cumplDe = (filas) => pct(sumar(filas, 'env'), sumar(filas, 'tot'));
  const cumplMes = (m) => cumplDe(mios(D.cumpl).filter((r) => r.mes === m));

  // Cumplimiento del período. Si no hay meses en común con los datos de
  // cumplimiento se usa todo lo disponible, en vez de quedar vacío.
  function cumplimiento(ms) {
    const anio = anioDe(ms[0]);
    const conDato = sinRepetir(mios(D.cumpl).map((r) => r.mes)).sort();
    const comunes = conDato.filter((m) => ms.includes(m));
    if (general() && CUMPL_ANUAL[anio] && !comunes.length && ms.every((m) => anioDe(m) === anio)) {
      return { p: CUMPL_ANUAL[anio], anual: anio, meses: [] };
    }
    const meses = comunes.length ? comunes : conDato;
    const filas = enMeses(mios(D.cumpl), meses);
    return { p: cumplDe(filas), env: sumar(filas, 'env'), tot: sumar(filas, 'tot'), meses };
  }
  const rankingCumpl = (meses) => {
    const filas = enMeses(D.cumpl, meses);
    return sinRepetir(filas.map((r) => r.sel)).map((sel) => [sel, cumplDe(filas.filter((r) => r.sel === sel))]).sort((a, b) => b[1] - a[1]);
  };
  const demoraProm = (filas) => sumar(filas, 'dias') / filas.length;
  const rankingDemora = (ms) => {
    const filas = enMeses(D.demora, ms).filter((r) => r.sel);
    return sinRepetir(filas.map((r) => r.sel)).map((sel) => [sel, demoraProm(filas.filter((r) => r.sel === sel))]).sort((a, b) => a[1] - b[1]);
  };
  const puesto = (ranking) => {
    const i = general() || miembro().sels.length > 1 ? -1 : ranking.findIndex(([sel]) => soyYo(sel));
    return i < 0 ? '' : `<b>${i + 1}° en el ranking</b>`;
  };

  // Números de un selector en el período. El rechazo zonal se compara contra
  // las altas de los meses que tienen rechazos cargados.
  function resumen(filtro, ms) {
    const de = (filas) => enMeses(filas, ms).filter((r) => filtro(r.sel));
    const conRechazos = new Set(enMeses(D.rechazos, ms).map((r) => r.mes));
    const altas = de(D.altas), cumpl = de(D.cumpl), demora = de(D.demora), rech = sumar(de(D.rechazos), 'n');
    const altasRech = sumar(altas.filter((r) => conRechazos.has(r.mes)), 'n');
    const conPlazo = sumar(demora, 'conPlazo'), fuera = sumar(demora, 'fuera');
    const faltan = sinRepetir(cumpl.map((r) => r.sel)).reduce((a, sel) => {
      const f = cumpl.filter((r) => r.sel === sel);
      return a + Math.max(0, sumar(f, 'tot') - sumar(f, 'env'));
    }, 0);
    const vac = sumar(cumpl, 'tot');
    return {
      altas: sumar(altas, 'n'), vac, faltan, semanas: sumar(cumpl, 'sem'),
      dias: demora.length ? demoraProm(demora) : null,
      conPlazo, fuera, rech,
      pCubiertas: vac ? pct(vac - faltan, vac) : null,
      pFuera: conPlazo ? fuera / conPlazo : null,
      pRech: conRechazos.size && rech + altasRech ? rech / (rech + altasRech) : null,
    };
  }
  // Selectores activos con altas o vacantes en el período (uno mismo, primero).
  function activos(ms) {
    return sinRepetir(enMeses(D.altas.concat(D.cumpl), ms).map((r) => r.sel))
      .filter((sel) => sel && !EX_EQUIPO.includes(sel) && (!NO_SELECTOR.includes(sel) || soyYo(sel)))
      .map((sel) => ({ sel, ...resumen((s) => s === sel, ms) }))
      .filter((p) => p.altas || p.vac)
      .sort((a, b) => soyYo(b.sel) - soyYo(a.sel) || b.altas - a.altas);
  }

  // ---------- Piezas ----------
  const icono = (id, clase = '') => `<svg class="ico ${clase}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const titulo = (t, chico = '') => `<div class="tit"><h2>${t}</h2>${chico ? `<small>${chico}</small>` : ''}</div>`;
  const nota = (t) => `<p class="nota">${t}</p>`;

  // Anillo de porcentaje; al 100% se llena y lleva tilde.
  function anillo(p, t = 44) {
    const c = t / 2, r = c - 4, largo = 2 * Math.PI * r, lleno = p >= 0.9995, grueso = t > 30 ? 4 : 3;
    return `<svg class="anillo${lleno ? ' lleno' : ''}" width="${t}" height="${t}" viewBox="0 0 ${t} ${t}" stroke-width="${grueso}" role="img" aria-label="${pctTxt(p)}">
      <circle class="base" cx="${c}" cy="${c}" r="${r}"/>
      ${p > 0 ? `<circle class="arco" cx="${c}" cy="${c}" r="${r}" stroke-dasharray="${largo * p} ${largo}" transform="rotate(-90 ${c} ${c})"/>` : ''}
      ${lleno ? `<path d="M${t * 0.35} ${t * 0.51}l${t * 0.11} ${t * 0.11} ${t * 0.2}-${t * 0.22}"/>`
        : t > 40 ? `<text x="${c}" y="${c + 4.5}">${Math.round(p * 100)}</text>` : ''}</svg>`;
  }
  // Mini barras de los últimos 8 meses (los del período van con color).
  function tira(ms, valor, fmt = ent) {
    const meses = ultimos(ms, 8), v = meses.map(valor), max = Math.max(...v, 1e-9);
    return `<div class="tira">${meses.map((m, i) => `<span class="${ms.includes(m) ? 'en' : ''}${i === meses.length - 1 ? ' ult' : ''}" data-t="${mesTxt(m)}|${v[i] ? fmt(v[i]) : 'sin dato'}"><i style="--h:${v[i] / max * 100}%"></i>${inicial(m)}</span>`).join('')}</div>`;
  }
  // filas: [nombre, valor, clase del nombre, clase de la fila]
  function barras(filas, fmt = ent, tope) {
    const max = tope || Math.max(...filas.map((f) => f[1]), 1e-9);
    return `<ul class="barras">${filas.map(([n, v, cn = '', cf = '']) => `<li class="${cf}"><p><span class="${cn}">${esc(n)}</span><b>${fmt(v)}</b></p><div class="riel"><i style="width:${v / max * 100}%"></i></div></li>`).join('')}</ul>`;
  }
  const medida = (n, txt, ancho) => `<div><p>${n}<b>${txt}</b></p><div class="riel"><i class="luz" style="width:${Math.min(1, ancho || 0) * 100}%"></i></div></div>`;
  const medidaPct = (n, p) => medida(n, p == null ? 'S/D' : pctTxt(p), p);
  const tabla = (abrir, cols, filas) => `<details><summary>${abrir}</summary><div class="corre"><table><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div></details>`;

  // ---------- Gráfico de líneas (SVG, con cruz y globo) ----------
  // g: { x: [etiquetas], fmt, pct?, nombres?, series: [{ nombre, datos, clase }] }
  const graficos = new Map();
  function escala(max) {
    const p = 10 ** Math.floor(Math.log10(max));
    const paso = Math.max(1, [0.25, 0.5, 1, 2, 2.5, 5].find((k) => max / (k * p) <= 4) * p);
    return { paso, tope: Math.ceil(max / paso) * paso };
  }
  function dibujar(id) {
    const svg = $(id), g = graficos.get(id);
    if (!svg || !g || !svg.clientWidth) return;
    const W = svg.clientWidth, H = svg.clientHeight, izq = 44, der = g.nombres ? 58 : 26, arr = 18, aba = 28, n = g.x.length;
    const { paso, tope } = g.pct ? { paso: 0.25, tope: 1 } : escala(Math.max(1, ...g.series.flatMap((s) => s.datos).filter((v) => v != null)) * 1.05);
    const X = (i) => (n > 1 ? izq + (W - izq - der) * i / (n - 1) : (izq + W - der) / 2);
    const Y = (v) => H - aba - (H - arr - aba) * v / tope;
    let o = '';
    for (let v = 0; v <= tope + 1e-9; v += paso) o += `<path class="guia" d="M${izq} ${Y(v)}H${W - der}"/><text x="${izq - 9}" y="${Y(v) + 4}" text-anchor="end">${g.pct ? `${Math.round(v * 100)}%` : ent(v)}</text>`;
    const cada = Math.ceil(n / Math.max(2, Math.floor((W - izq - der) / 54)));
    g.x.forEach((t, i) => { if ((n - 1 - i) % cada === 0) o += `<text x="${X(i)}" y="${H - 7}" text-anchor="middle">${t}</text>`; });
    const finales = [];
    for (const s of g.series) {
      const p = s.datos.map((v, i) => (v == null ? null : [X(i), Y(v)])).filter(Boolean);
      if (!p.length) continue;
      const d = `M${p.map((a) => a.map((z) => z.toFixed(1)).join(' ')).join('L')}`;
      const fin = p.at(-1);
      if (s.clase === 'viva') o += `${p.length > 1 ? `<path d="${d}L${fin[0]} ${Y(0)}L${p[0][0]} ${Y(0)}Z" fill="url(#g-area)"/>` : ''}<path class="halo" d="${d}"/>`;
      o += `<path class="linea ${s.clase}" d="${d}"/><circle class="punto ${s.clase}" cx="${fin[0]}" cy="${fin[1]}" r="5"/>`;
      if (g.nombres) finales.push({ s, x: fin[0], y: fin[1] + 4 });
      else {
        const baja = p.length > 1 && fin[1] - p.at(-2)[1] > 12 && fin[1] + 24 < H - aba;
        o += `<text class="fuerte" x="${fin[0] - 2}" y="${baja ? fin[1] + 22 : Math.max(13, fin[1] - 13)}" text-anchor="${n > 1 ? 'end' : 'middle'}">${g.fmt(s.datos.filter((v) => v != null).at(-1))}</text>`;
      }
    }
    // Nombres al final de cada línea, sin pisarse.
    finales.sort((a, b) => a.y - b.y).forEach((f, i) => {
      const arriba = finales.slice(0, i).filter((z) => Math.abs(z.x - f.x) < 50).at(-1);
      if (arriba) f.y = Math.max(f.y, arriba.y + 16);
      o += `<text class="borde${f.s.clase === 'viva' ? ' fuerte' : ''}" x="${f.x + 11}" y="${f.y}">${f.s.nombre}</text>`;
    });
    svg.innerHTML = `${o}<g class="cruz"></g>`;
    svg.onpointermove = (ev) => {
      const i = Math.max(0, Math.min(n - 1, Math.round((ev.clientX - svg.getBoundingClientRect().left - izq) / ((W - izq - der) / Math.max(1, n - 1)))));
      const con = g.series.filter((s) => s.datos[i] != null);
      svg.querySelector('.cruz').innerHTML = `<path d="M${X(i)} ${arr}V${H - aba}"/>${con.map((s) => `<circle class="punto ${s.clase}" cx="${X(i)}" cy="${Y(s.datos[i])}" r="5"/>`).join('')}`;
      globo(ev, g.nombres ? `${g.x[i]}${con.map((s) => `<br>${s.nombre}: <strong>${g.fmt(s.datos[i])}</strong>`).join('')}` : `<b>${con.length ? g.fmt(con[0].datos[i]) : 'S/D'}</b>${g.x[i]}`);
    };
    svg.onpointerleave = () => { svg.querySelector('.cruz').innerHTML = ''; $('globo').classList.remove('ver'); };
  }
  const alCambiar = new ResizeObserver((es) => es.forEach((e) => dibujar(e.target.id)));
  function graficar(id, g) {
    graficos.set(id, g);
    alCambiar.observe($(id));
    dibujar(id);
  }
  function globo(ev, html) {
    const t = $('globo');
    t.innerHTML = html;
    t.classList.add('ver');
    t.style.left = `${Math.min(innerWidth - t.offsetWidth - 8, Math.max(8, ev.clientX + 14))}px`;
    t.style.top = `${Math.max(8, ev.clientY - t.offsetHeight - 12)}px`;
  }

  // ---------- Pantallas ----------
  const VER = {
    altas(ms) {
      const misAltas = mios(D.altas), act = enMeses(misAltas, ms);
      const prev = mesesAntes(ms), ant = prev ? enMeses(misAltas, prev) : [];
      const total = sumar(act, 'n'), c = cumplimiento(ms), yo = resumen(esMio, ms), ps = activos(ms);
      const delMes = (m, marca) => sumar(misAltas.filter((r) => r.mes === m && (!marca || r.marca === marca)), 'n');
      const tarjeta = (id, nombre, aro, num, sub, pie, clase = '') => `<article class="t ${clase}"><div class="cab">${icono(id)}${aro}</div><h3>${nombre}</h3><p class="num">${num}</p><p class="sub">${sub}</p>${pie}</article>`;
      const marca = (k) => {
        const n = sumar(act.filter((r) => r.marca === k), 'n'), a = sumar(ant.filter((r) => r.marca === k), 'n');
        return tarjeta(MARCAS[k].icono, MARCAS[k].nombre, anillo(pct(n, total)), ent(n),
          [`${pctTxt(pct(n, total))} del total`, contra(n, a, prev)].filter(Boolean).join('<br>'), tira(ms, (m) => delMes(m, k)));
      };
      const enPlazo = yo.pFuera == null ? null : 1 - yo.pFuera;
      const demoraMes = (m) => { const f = mios(D.demora).filter((r) => r.mes === m); return f.length ? demoraProm(f) : 0; };
      // Sin cubrir: en el panel general cuenta solo al equipo activo.
      const vac = general() ? sumar(ps, 'vac') : yo.vac, faltan = general() ? sumar(ps, 'faltan') : yo.faltan;
      const mejorar = [
        ['Fuera de plazo', yo.pFuera, `${ent(yo.fuera)} de ${ent(yo.conPlazo)} altas`],
        ['Rechazo del zonal', yo.pRech, `${ent(yo.rech)} rechazos`],
        ['Vacantes sin cubrir', vac ? faltan / vac : null, `${ent(faltan)} de ${ent(vac)}${general() ? ' del equipo actual' : ''}`],
      ];
      $('v-altas').innerHTML = `<div class="grid k5">
        ${tarjeta('altas', 'Altas totales', '', ent(total), contra(total, sumar(ant, 'n'), prev) || rango(ms), tira(ms, (m) => delMes(m)), 'luz')}
        ${marca('Sabores')}${marca('Extremas')}
        ${tarjeta('cumpl', 'Cumplimiento', anillo(c.p), pctTxt(c.p), c.anual ? 'Promedio anual, sin detalle por mes' : [`${ent(c.env)} de ${ent(c.tot)} vacantes cubiertas`, puesto(rankingCumpl(c.meses))].filter(Boolean).join('<br>'), tira(ms, cumplMes, pctTxt))}
        ${tarjeta('demora', 'Demora promedio', enPlazo == null ? '' : anillo(enPlazo), yo.dias == null ? 'S/D' : `${dec(yo.dias)}<small>días</small>`,
          yo.dias == null ? `Hay dato desde ${DETALLE_DESDE}` : [enPlazo == null ? 'Días hábiles' : `${pctTxt(enPlazo)} entró en plazo`, puesto(rankingDemora(ms)) || `desde ${DETALLE_DESDE}`].join('<br>'), tira(ms, demoraMes, (v) => `${dec(v)} días`))}
      </div>
      <div class="grid k21">
        <article class="t">${titulo('Altas por mes', ms.length > 1 ? rango(ms) : 'últimos 12 meses')}<svg class="grafico" id="g-altas" role="img" aria-label="Altas por mes"></svg>
          ${tabla('Ver tabla', ['Mes', 'Altas', 'Sabores', 'Extremas'], ms.map((m) => [mesTxt(m), ent(delMes(m)), ent(delMes(m, 'Sabores')), ent(delMes(m, 'Extremas'))]))}</article>
        <article class="t">${titulo('Equipo', 'vacantes cubiertas')}${ps.length ? `<ul class="lista">${ps.map((p) => `<li class="${paleta(p.sel)}${soyYo(p.sel) ? ' yo' : ''}">${cara(p.sel, 'ch')}<div><b>${esc(nombreDe(p.sel))}</b><small>${ent(p.altas)} altas</small></div>${p.vac ? anillo(p.pCubiertas, 50) : ''}</li>`).join('')}</ul>` : nota('El equipo actual no tiene altas en este período.')}</article>
      </div>
      <div class="sec"><h2>Para mejorar</h2><small>Plazos y rechazos tienen dato desde ${DETALLE_DESDE}</small></div>
      <div class="grid k3">${mejorar.map(([n, p, sub]) => `<article class="t mejorar"><div class="cab"><div><h3>${n}</h3><small>${p == null ? 'Sin dato en el período' : sub}</small></div><b>${p == null ? 'S/D' : pctTxt(p)}</b></div><div class="riel"><i class="luz" style="width:${(p || 0) * 100}%"></i></div></article>`).join('')}</div>`;
      const meses = ms.length > 1 ? ms : misMeses().slice(-12);
      graficar('g-altas', { x: meses.map(mesTxt), fmt: ent, series: [{ datos: meses.map((m) => delMes(m)), clase: 'viva' }] });
    },

    // Solo panel general. Qué zona es cada local: zonas.js (lo comparte con el
    // mapa 3D de la azotea). Mapa de calor contra el mín/máx de las 4 zonas.
    zonas(ms) {
      const MAPA = {
        norte: { nombre: 'Zona Norte', x: 185, y: 92, d: 'M145,15 L250,8 L330,50 L300,95 L355,130 L340,165 L295,145 L250,180 L200,150 L160,180 L120,145 L95,130 L100,70 Z' },
        capital: { nombre: 'Capital Federal', x: 322, y: 198, d: 'M250,180 L295,145 L340,165 L355,130 L410,175 L385,210 L385,245 L350,270 L330,235 L300,255 L270,230 Z' },
        oeste: { nombre: 'Zona Oeste', x: 165, y: 300, d: 'M95,130 L120,145 L160,180 L200,150 L250,180 L270,230 L240,270 L280,310 L250,350 L290,390 L260,420 L250,460 L215,420 L175,445 L130,400 L150,350 L95,330 L110,280 L55,250 L70,200 L30,165 L60,110 L95,130 Z' },
        sur: { nombre: 'Zona Sur', x: 362, y: 335, d: 'M270,230 L300,255 L330,235 L350,270 L385,245 L385,210 L440,235 L470,290 L460,345 L410,330 L420,380 L370,420 L330,400 L300,440 L250,460 L260,420 L290,390 L250,350 L280,310 L240,270 Z' },
      };
      const act = enMeses(D.zonas, ms), prev = mesesAntes(ms, D.zonas.map((r) => r.mes)), ant = prev ? enMeses(D.zonas, prev) : [];
      const cuenta = (filas, z) => sumar(filas.filter((r) => r.zona === z), 'n');
      const total = sumar(act, 'n'), zonas = Object.keys(MAPA), v = zonas.map((z) => cuenta(act, z));
      const min = Math.min(...v), max = Math.max(...v), calor = (n) => (max > min ? (n - min) / (max - min) : max > 0 ? 1 : 0);
      const filas = zonas.map((z) => [MAPA[z].nombre, cuenta(act, z), z]).sort((a, b) => b[1] - a[1]).concat([['Otros, fuera de zona', cuenta(act, 'otros'), 'otros']]);
      $('v-zonas').innerHTML = `<div class="grid k12">
        <article class="t">${titulo('Dónde entran las altas', rango(ms))}<svg class="mapa" viewBox="20 0 460 470" role="img" aria-label="Mapa de zonas: Norte, Oeste, Sur y Capital Federal">
          ${zonas.map((z, i) => `<path d="${MAPA[z].d}" style="--calor:${Math.round(calor(v[i]) * 100)}%" data-t="${MAPA[z].nombre}|${ent(v[i])} altas"/>`).join('')}
          ${zonas.map((z, i) => `<g class="${calor(v[i]) > 0.45 ? 'oscuro' : ''}"><text x="${MAPA[z].x}" y="${MAPA[z].y}">${MAPA[z].nombre}</text><text class="n" x="${MAPA[z].x}" y="${MAPA[z].y + 24}">${ent(v[i])}</text></g>`).join('')}
        </svg><small>Más claro, más altas.</small></article>
        <article class="t">${titulo('Peso de cada zona', `${ent(total)} altas con local`)}<ul class="lista">${filas.map(([n, x, z]) => `<li>${anillo(pct(x, total), 54)}<div><b>${n}</b><small>${contra(x, cuenta(ant, z), prev) || `${pctTxt(pct(x, total))} del total`}</small></div><b class="grande">${ent(x)}</b></li>`).join('')}</ul>
          ${nota('El anillo es el % del total. Otros suma La Plata, Mar del Plata, Rosario, Zárate y demás. Las altas de enero y febrero de 2024 no tienen local.')}</article>
      </div>`;
    },

    ranking(ms) {
      const top = (filas, marca) => {
        const m = new Map();
        for (const r of enMeses(mios(filas), ms)) if (r.marca === marca) m.set(r.nombre, (m.get(r.nombre) || 0) + r.n);
        return [...m].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, v]) => [capital(n), v]);
      };
      const lista = (t, filas) => `<article class="t">${titulo(t)}${filas.length ? barras(filas) : nota('Sin altas con este dato en el período.')}</article>`;
      $('v-ranking').innerHTML = Object.keys(MARCAS).map((k) => `<div class="sec marca"><h2>${icono(MARCAS[k].icono, 'ch')}${MARCAS[k].nombre}</h2><small>${rango(ms)}</small></div>
        <div class="grid k2">${lista('Zonales con más altas', top(D.zonales, k))}${lista('Locales con más altas', top(D.locales, k))}</div>`).join('');
    },

    equipo(ms) {
      const ps = activos(ms), c = cumplimiento(ms), ult = ultimos(ms, 7);
      const porSemana = (p) => (p.semanas ? p.altas / p.semanas : 0), maxSem = Math.max(1, ...ps.map(porSemana));
      const fila = ([sel, v]) => {
        const ex = EX_EQUIPO.includes(sel);
        return [nombreDe(sel) + (ex ? ' (ya no está)' : ''), v, ex ? 'ex' : '', `${paleta(sel)}${soyYo(sel) ? ' yo' : ''}`];
      };
      const dial = (sel) => `<div class="tira dial">${ult.map((m, i) => {
        const f = D.cumpl.filter((r) => r.mes === m && r.sel === sel);
        return `<span class="${i === ult.length - 1 ? 'ult' : ''}" data-t="${mesTxt(m)}|${f.length ? `${pctTxt(cumplDe(f))} cubierto` : 'sin vacantes'}">${anillo(f.length ? cumplDe(f) : 0, 26)}${inicial(m)}</span>`;
      }).join('')}</div>`;
      const plazos = enMeses(mios(D.demora), ms), puestos = Object.keys(limitePlazo).map((g) => {
        const f = plazos.filter((r) => r.puesto === g && r.conPlazo);
        return { g, n: f.length, fuera: sumar(f, 'fuera') };
      }).filter((x) => x.n);
      const demoras = rankingDemora(ms), sinDetalle = nota(`Hay dato desde ${DETALLE_DESDE}.`);
      const mesesC = c.meses.length > 1 ? c.meses : sinRepetir(mios(D.cumpl).map((r) => r.mes)).sort();
      $('v-equipo').innerHTML = `${ps.length ? `<div class="grid ${ps.length > 4 ? 'k5' : 'k4'}">${ps.map((p) => `<article class="t luz ${paleta(p.sel)}">
          <div class="cab">${cara(p.sel, '')}<div><h3>${esc(nombreDe(p.sel))}</h3><small>${ent(p.vac)} vacantes</small></div>${p.vac ? anillo(p.pCubiertas, 50) : ''}</div>
          <p class="num">${ent(p.altas)}<small>altas</small></p>${dial(p.sel)}
          <div class="medidas">${medida('Altas por semana', p.semanas ? dec(porSemana(p)) : 'S/D', porSemana(p) / maxSem)}${medidaPct(`Cubiertas${p.faltan ? `, faltan ${ent(p.faltan)}` : ''}`, p.pCubiertas)}${medidaPct('Rechazo zonal', p.pRech)}${medidaPct('Fuera de plazo', p.pFuera)}</div>
        </article>`).join('')}</div>${nota(`Cada círculo es un mes: se llena cuando cubrió el 100% de sus vacantes. Rechazo zonal y fuera de plazo tienen dato desde ${DETALLE_DESDE}.`)}` : `<article class="t solo">${nota('El equipo actual no tiene altas en este período.')}</article>`}
      <div class="grid k2">
        <article class="t">${titulo('Cumplimiento por mes', 'enviados sobre vacantes')}<svg class="grafico" id="g-cumpl" role="img" aria-label="Cumplimiento por mes"></svg>
          ${tabla('Ver tabla', ['Mes', 'Enviados', 'Vacantes', 'Cumplimiento'], mesesC.map((m) => { const f = mios(D.cumpl).filter((r) => r.mes === m); return [mesTxt(m), ent(sumar(f, 'env')), ent(sumar(f, 'tot')), pctTxt(cumplDe(f))]; }))}</article>
        <article class="t">${titulo('Ranking de cumplimiento', c.anual || rango(c.meses))}${c.anual ? `<p>En ${c.anual} solo hay promedio anual del equipo: <b>${pctTxt(c.p)}</b>.</p>` : barras(rankingCumpl(c.meses).map(fila), pctTxt, 1)}</article>
      </div>
      <div class="grid k2">
        <article class="t">${titulo('Demora por selector', 'días hábiles, menos es mejor')}${demoras.length ? barras(demoras.map(fila), (v) => `${dec(v)} días`) : sinDetalle}</article>
        <article class="t">${titulo('Fuera de plazo por puesto', general() ? '' : 'solo sus altas')}${puestos.length ? `<div class="medidas amplias">${puestos.map((x) => medidaPct(`${x.g}, hasta ${limitePlazo[x.g]} días (${ent(x.fuera)} de ${ent(x.n)})`, x.fuera / x.n)).join('')}</div>` : sinDetalle}</article>
      </div>`;
      graficar('g-cumpl', { x: mesesC.map(mesTxt), pct: true, fmt: pctTxt, series: [{ datos: mesesC.map(cumplMes), clase: 'viva' }] });
    },

    // Años completos, no depende del período. La variación compara solo los
    // mismos meses del año anterior, así un año en curso no va contra 12 meses.
    anios() {
      const anios = misAnios(), filas = mios(D.altas), MM = MES.map((_, i) => String(i + 1).padStart(2, '0'));
      const altas = (a, marca, mm) => sumar(filas.filter((r) => anioDe(r.mes) === a && (!marca || r.marca === marca) && (!mm || mm.includes(r.mes.slice(5)))), 'n');
      const mesesDe = (a) => MM.filter((m) => filas.some((r) => r.mes === `${a}-${m}`));
      const tramo = (mm) => (mm.length === 1 ? MES[+mm[0] - 1] : `${MES[+mm[0] - 1]} a ${MES[+mm.at(-1) - 1]}`);
      const variacion = (a) => {
        const ant = String(a - 1), mm = mesesDe(a);
        if (!anios.includes(ant)) return 'Primer año con datos';
        if (!mm.length || !mm.every((m) => mesesDe(ant).includes(m))) return `Sin los mismos meses en ${ant}`;
        return `${flecha(altas(a), altas(ant, null, mm))} vs ${mm.length === 12 ? '' : `${tramo(mm)} `}${ant}`;
      };
      const cumpl = (a) => {
        const f = mios(D.cumpl).filter((r) => anioDe(r.mes) === a);
        return sumar(f, 'tot') ? cumplDe(f) : general() && CUMPL_ANUAL[a] ? CUMPL_ANUAL[a] : null;
      };
      const pic = general() ? DATA.piccola || [] : [];
      $('v-anios').innerHTML = `<div class="grid k${Math.min(4, Math.max(2, anios.length))}">${anios.map((a, i) => {
        const mm = mesesDe(a), c = cumpl(a);
        return `<article class="t anio${i ? '' : ' luz'}"><div class="cab"><div><h3>${a}</h3><small>${mm.length === 12 || !mm.length ? '' : `${tramo(mm)}, `}${ent(altas(a) / Math.max(1, mm.length))} por mes</small></div>${c == null ? '' : anillo(c, 54)}</div>
          <p class="num">${ent(altas(a))}<small>altas</small></p><p class="sub">${variacion(a)}<br>${c == null ? 'Sin dato de cumplimiento' : `${pctTxt(c)} de cumplimiento`}</p></article>`;
      }).join('')}</div>
      <div class="grid k21">
        <article class="t">${titulo('Mes a mes, año contra año')}<svg class="grafico" id="g-anios" role="img" aria-label="Altas por mes de cada año"></svg>
          ${tabla('Ver tabla', ['Mes', ...anios], MES.map((m, i) => [m, ...anios.map((a) => (mesesDe(a).includes(MM[i]) ? ent(altas(a, null, [MM[i]])) : ''))]))}</article>
        <article class="t">${titulo('Por marca')}<div class="corre"><table class="marcas"><tr><th>Año</th><th>Sabores</th><th>Extremas</th></tr>${anios.map((a) => `<tr><td><b>${a}</b></td>${Object.keys(MARCAS).map((k) => `<td>${ent(altas(a, k))}<small>${pctTxt(pct(altas(a, k), altas(a)))}</small></td>`).join('')}</tr>`).join('')}</table></div>
          ${pic.length ? `${nota(`Piccola va aparte: ${ent(sumar(pic, 'altas'))} altas de ${mesTxt(pic[0].mes)} a ${mesTxt(pic.at(-1).mes)}, cerró en Nov 24. No tiene local ni selector.`)}${tabla('Ver Piccola por mes', ['Mes', 'Altas'], pic.map((r) => [mesTxt(r.mes), ent(r.altas)]))}` : ''}
          ${general() ? nota('2024 y Ene a Abr 2025 salen de la planilla de rotación. El cumplimiento de 2024 y 2025 es el promedio anual del equipo.') : ''}</article>
      </div>`;
      const clases = ['viva', 'hace1', 'hace2', 'hace3'];
      graficar('g-anios', { x: MES, fmt: ent, nombres: true, series: anios.map((a, i) => ({ nombre: a, clase: clases[Math.min(i, 3)], datos: MM.map((m) => (mesesDe(a).includes(m) ? altas(a, null, [m]) : null)) })).reverse() });
    },

    // Promedio de sus evaluaciones (competencias.js).
    perfil() {
      const cats = window.COMPETENCIAS_CATEGORIAS.map((c) => c.label), notas = window.COMPETENCIAS_PROMEDIO(quien), prom = window.COMPETENCIAS_GENERAL(quien), persona = window.COMPETENCIAS_DATA[quien].nombre;
      const cx = 230, cy = 180, R = 125;
      const punto = (i, r) => { const a = -Math.PI / 2 + i * 2 * Math.PI / cats.length; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      const poligono = (radio) => cats.map((_, i) => punto(i, radio(i)).map((z) => z.toFixed(1)).join(',')).join(' ');
      const rotulo = (t, i) => {
        const [x, y] = punto(i, 140), w = t.split(' '), lineas = t.length > 15 ? [w.slice(0, -1).join(' '), w.at(-1)] : [t];
        const lado = Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end';
        return lineas.map((l, j) => `<text x="${x}" y="${y + 4 + (j - (lineas.length - 1) / 2) * 15}" text-anchor="${lado}">${l}</text>`).join('');
      };
      const max = Math.max(...notas), min = Math.min(...notas);
      const con = (v) => { const l = cats.filter((_, i) => notas[i] === v); return (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]).toLowerCase(); };
      $('v-perfil').innerHTML = `<div class="grid k12">
        <article class="t luz"><div class="cab">${`<img class="cara" src="${miembro().cara}" alt="">`}<div><h3>${esc(persona)}</h3><small>Promedio de sus evaluaciones, de 0 a 10</small></div><b class="general">${dec(prom)}</b></div>
          <svg class="radar" viewBox="0 0 460 360" role="img" aria-label="Perfil de competencias">${[2, 4, 6, 8, 10].map((n) => `<polygon class="guia" points="${poligono(() => n * R / 10)}"/>`).join('')}${cats.map((_, i) => `<path class="guia" d="M${cx},${cy}L${punto(i, R)}"/>`).join('')}
            <polygon class="forma" points="${poligono((i) => notas[i] * R / 10)}"/>${notas.map((n, i) => { const [x, y] = punto(i, n * R / 10); return `<circle class="punto viva" cx="${x}" cy="${y}" r="5" data-t="${cats[i]}|${dec(n)}"/>`; }).join('')}${cats.map(rotulo).join('')}</svg></article>
        <article class="t">${titulo('De más alta a más baja')}${barras(cats.map((c, i) => [c, notas[i]]).sort((a, b) => b[1] - a[1]), (v) => dec(v), 10)}
          ${nota(`${esc(persona.split(' ')[0])} tiene un perfil ${max - min <= 2.5 ? 'bastante parejo' : 'con matices bien marcados'}: se destaca en ${con(max)} y tiene más margen para crecer en ${con(min)}.`)}</article>
      </div>`;
    },
  };

  // ---------- Pintar ----------
  // Las zonas y la comparación por año son del panel general; los años también
  // aparecen en el de un integrante cuando tiene datos de más de uno.
  function disponible(p) {
    if (p === 'zonas') return general();
    if (p === 'anios') return misAnios().length > 1;
    if (p === 'perfil') return !!(window.COMPETENCIAS_DATA && window.COMPETENCIAS_DATA[quien]);
    return !!PANTALLAS[p];
  }

  function pintarMeses() {
    const caja = $('meses');
    caja.hidden = periodo !== 'elegir' || $('periodos').hidden;
    if (caja.hidden) return;
    caja.innerHTML = misAnios().map((a) => `<div><b>${a}</b>${misMeses().filter((m) => anioDe(m) === a).map((m) => `<button type="button" data-m="${m}" aria-pressed="${elegidos.has(m)}" aria-label="${mesTxt(m)}">${MES[+m.slice(5) - 1]}</button>`).join('')}</div>`).join('');
  }

  function pintar() {
    const yo = miembro(), hay = misMeses().length > 0;
    document.body.className = `pal p-${quien}`;
    document.title = `${general() ? 'Altas de personal' : yo.nombre} · Dashboard`;
    // Color y fondo para la transición de portal al volver (transition.js).
    const hero = document.querySelector('.hero');
    hero.dataset.color = yo.color;
    hero.style.setProperty('--tortuga-bg', `url('${yo.tortuga}')`);

    if (!disponible(pantalla)) pantalla = 'altas';
    if (!periodos().some(([k]) => k === periodo)) periodo = periodoInicial();
    if (periodo === 'elegir' && !misMeses().some((m) => elegidos.has(m))) elegidos = new Set(misMeses().slice(-6));

    document.querySelectorAll('#quien button').forEach((b) => {
      const activo = b.dataset.quien === quien;
      b.setAttribute('aria-pressed', activo);
      if (activo) $('quien').scrollLeft = b.offsetLeft - $('quien').offsetLeft - 60;
    });
    document.querySelectorAll('nav button').forEach((b) => {
      b.hidden = !disponible(b.dataset.p);
      if (b.dataset.p === pantalla) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    document.querySelector('nav .yo img').src = yo.cara;
    $('titulo').textContent = PANTALLAS[pantalla].nombre;
    const conPeriodo = hay && pantalla !== 'anios' && pantalla !== 'perfil';
    $('periodos').hidden = $('busca').hidden = !conPeriodo;
    $('periodos').innerHTML = periodos().map(([k, n]) => `<button type="button" data-per="${k}" aria-pressed="${k === periodo}">${n}</button>`).join('');
    pintarMeses();

    document.querySelectorAll('.vista').forEach((s) => {
      const activa = s.id === `v-${pantalla}`;
      if (!activa) s.innerHTML = '';
      s.classList.toggle('on', activa);
    });
    if (hay || pantalla === 'perfil') VER[pantalla](mesesActivos());
    else $('v-altas').innerHTML = `<article class="t solo"><h2>Sin datos disponibles</h2><p>Todavía no hay altas ni cumplimiento a nombre de ${yo.nombre}. Cuando se registren, aparecen acá solos.</p></article>`;
    buscar();
    pintarFuente();
  }

  function pintarFuente() {
    const v = window.DatosVivos ? window.DatosVivos.estado : {};
    const vivo = v.altas ? `Desde ${mesTxt(v.ALTAS_DESDE)}, altas en vivo de El Dojo (vacantes en COMUNICADO).`
      : vivoListo ? 'El Dojo no respondió: faltan los meses en vivo. Recargá la página para reintentar.' : '';
    const cumpl = v.cumpl ? ` Cumplimiento en vivo desde ${mesTxt(v.CUMPL_DESDE)}.` : '';
    $('fuente').textContent = `Fuente: ${DATA.fuente}. ${vivo}${cumpl}`;
  }

  // Buscador: altas de un local o zonal en el período.
  function buscar() {
    const q = norm($('q').value.trim()), lista = $('resultados');
    lista.hidden = q.length < 2 || $('busca').hidden;
    if (lista.hidden) return;
    const ms = mesesActivos(), total = new Map();
    for (const [tipo, filas] of [['Zonal', D.zonales], ['Local', D.locales]]) {
      for (const r of enMeses(mios(filas), ms)) {
        if (!norm(r.nombre).includes(q)) continue;
        const k = `${tipo}|${r.marca}|${r.nombre}`;
        if (!total.has(k)) total.set(k, { tipo, marca: r.marca, nombre: r.nombre, n: 0 });
        total.get(k).n += r.n;
      }
    }
    lista.innerHTML = [...total.values()].sort((a, b) => b.n - a.n).slice(0, 6)
      .map((r) => `<li><div><b>${esc(capital(r.nombre))}</b><small>${r.tipo} de ${MARCAS[r.marca] ? MARCAS[r.marca].nombre : esc(r.marca)}</small></div><b>${ent(r.n)} altas</b></li>`).join('')
      || '<li>No hay locales ni zonales con ese nombre en el período.</li>';
  }

  // ---------- Navegación ----------
  function leerDireccion() {
    const m = new URLSearchParams(location.search).get('miembro'), p = location.hash.slice(1);
    quien = Object.hasOwn(EQUIPO, m || '') ? m : 'kevin';
    pantalla = Object.hasOwn(PANTALLAS, p) ? p : 'altas';
  }
  function ir(aQuien, aPantalla) {
    const cambia = aQuien !== quien;
    history.pushState(null, '', `${location.pathname}${aQuien === 'kevin' ? '' : `?miembro=${aQuien}`}#${aPantalla}`);
    mostrar(cambia);
  }
  function mostrar(suave) {
    const f = () => {
      const antes = quien;
      leerDireccion();
      // Al cambiar de integrante se mantiene el período elegido a mano, si lo tiene.
      if (quien !== antes && !(tocoPeriodo && periodos().some(([k]) => k === periodo && k !== 'elegir'))) {
        tocoPeriodo = false;
        periodo = periodoInicial();
      }
      pintar();
    };
    if (suave && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(f);
    else f();
  }

  document.querySelector('nav').insertAdjacentHTML('beforeend', Object.entries(PANTALLAS).map(([k, p]) => `<button type="button" data-p="${k}" class="${p.icono ? '' : 'yo'}">${p.icono ? `<svg viewBox="0 0 24 24" aria-hidden="true">${p.icono}</svg>` : '<img alt="">'}${p.nombre}</button>`).join(''));
  $('quien').innerHTML = Object.entries(EQUIPO).map(([k, e]) => `<button type="button" class="pal p-${k}" data-quien="${k}"><img src="${e.cara}" alt="">${e.chapa || e.nombre}</button>`).join('');

  $('quien').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.dataset.quien === quien) return;
    // El fondo se carga antes, para que el cambio de color no muestre un hueco.
    const fondo = new Image();
    fondo.onload = fondo.onerror = () => ir(b.dataset.quien, pantalla);
    fondo.src = `images/fondo-${b.dataset.quien}.jpg`;
  });
  document.querySelector('nav').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ir(quien, b.dataset.p);
    scrollTo(0, 0);
  });
  $('periodos').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    periodo = b.dataset.per;
    tocoPeriodo = true;
    const x = $('periodos').scrollLeft;
    pintar();
    $('periodos').scrollLeft = x;
    $('periodos').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  });
  $('meses').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const m = b.dataset.m;
    if (!elegidos.has(m)) elegidos.add(m);
    else if (mesesActivos().length > 1) elegidos.delete(m); // siempre queda uno
    pintar();
    $('meses').querySelector(`[data-m="${m}"]`).focus({ preventScroll: true });
  });
  $('q').addEventListener('input', buscar);
  $('q').addEventListener('focus', buscar);
  document.addEventListener('pointerdown', (e) => { if (!e.target.closest('#busca')) $('resultados').hidden = true; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('resultados').hidden = true; });
  document.addEventListener('pointerover', (e) => {
    const con = e.target.closest('[data-t]');
    if (con) { const [que, cuanto] = con.dataset.t.split('|'); globo(e, `<b>${esc(cuanto)}</b>${esc(que)}`); }
    else if (!e.target.closest('.grafico')) $('globo').classList.remove('ver');
  });
  window.addEventListener('popstate', () => mostrar(new URLSearchParams(location.search).get('miembro') !== (quien === 'kevin' ? null : quien)));

  armarTotales();
  leerDireccion();
  periodo = periodoInicial();
  pintar();
  // Meses en vivo de El Dojo (vivo.js): se rearman los totales y la pantalla.
  if (window.DatosVivos) window.DatosVivos.listo.then((v) => {
    vivoListo = true;
    if (!v.cumpl && !v.altas) { pintarFuente(); return; }
    armarTotales();
    if (!tocoPeriodo) periodo = periodoInicial();
    pintar();
  });
})();
