// vivo.js — los meses nuevos salen en vivo de El Dojo (Supabase), no de data.js:
//   - cumplimiento desde nov 2026 (rpc/cumplimiento_vivo: vacantes del portal por semana y selector
//     + las semanas cargadas en cumplimiento_planilla, con el ajuste de nov)
//   - altas desde dic 2026 (rpc/altas_vivo: vacantes en COMUNICADO con su primer día)
// En los dos, la semana cuenta entera para el mes que tiene más días (el de su jueves): la del
// 30/11 al 06/12 es de diciembre. Lo anterior sigue saliendo de data.js (informe_anual).
// Reemplaza esos meses en window.ALTAS_DATA y avisa con el evento "datos-vivos";
// si El Dojo no responde, queda data.js tal cual.
window.DatosVivos = (() => {
  const CUMPL_DESDE = '2026-11';
  const ALTAS_DESDE = '2026-12';
  const estado = { cumpl: false, altas: false, CUMPL_DESDE, ALTAS_DESDE };

  async function cargar() {
    const D = window.ALTAS_DATA;
    if (!window.SB || !D) return estado;
    const [c, a, d] = await Promise.allSettled([
      window.SB.pedir('rpc/cumplimiento_vivo', { desde: CUMPL_DESDE }),
      window.SB.pedir('rpc/altas_vivo', { desde: ALTAS_DESDE }),
      window.SB.pedir('rpc/detalle_vivo', { desde: ALTAS_DESDE }),
    ]);
    if (c.status === 'fulfilled' && Array.isArray(c.value) && c.value.length) {
      D.cumplimiento = D.cumplimiento.filter(r => r.mes < CUMPL_DESDE).concat(c.value.map(f => ({
        mes: f.mes, semana: f.semana, selector: f.selector, cumplimiento: Number(f.cumplimiento) || 0,
        enviados: f.enviados, restantes: f.restantes, total: f.total,
      })));
      estado.cumpl = true;
    } else if (c.status === 'rejected') {
      console.warn('Cumplimiento en vivo (El Dojo):', c.reason?.message || c.reason);
    }
    if (a.status === 'fulfilled' && Array.isArray(a.value)) {
      D.altas = D.altas.filter(r => r.mes < ALTAS_DESDE).concat(a.value.map(f => ({
        selector: f.selector || '', regional: f.regional || '', zonal: f.zonal || '', local: f.local || '',
        fecha: f.fecha || '', mes: f.mes, presente: f.presente ?? null, marca: f.marca || '',
        demora: f.demora ?? null, puesto: f.puesto || '',
      })));
      estado.altas = true;
    } else if (a.status === 'rejected') {
      console.warn('Altas en vivo (El Dojo):', a.reason?.message || a.reason);
    }
    // Detalle (desde dic 2026): rechazos del zonal por selector.
    if (d.status === 'fulfilled' && d.value && typeof d.value === 'object') {
      D.rechazos = Array.isArray(d.value.rechazos) ? d.value.rechazos : [];
      estado.detalle = true;
    } else if (d.status === 'rejected') {
      console.warn('Detalle en vivo (El Dojo):', d.reason?.message || d.reason);
    }
    if (estado.cumpl || estado.altas) window.dispatchEvent(new CustomEvent('datos-vivos', { detail: estado }));
    return estado;
  }

  return { estado, listo: cargar().catch((e) => { console.warn('Datos en vivo (El Dojo):', e); return estado; }) };
})();
