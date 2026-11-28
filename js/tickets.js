// ─────────────────────────────────────────────────────────────
// TICKETS DE LA TIENDA (qué se imprime en cada caso)
// Nunca llevan el número interno de la orden ni las claves del celular.
// Para cambiar textos o el encabezado, este es el archivo.
// ─────────────────────────────────────────────────────────────
import { NEGOCIO, pesos } from './servicio/whatsapp.js';

const METODOS = { efectivo: 'Efectivo', qr: 'QR', transferencia: 'Transferencia' };
const fechaHora = (d = new Date()) => new Date(d).toLocaleString('es-CO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const fecha = (iso) => { const [a, m, d] = String(iso).split('-'); return `${d}/${m}/${a}`; };

function encabezado(titulo) {
  return [
    { texto: 'RH TECNOLOGY', centro: true, negrita: true, grande: true },
    { texto: NEGOCIO.lugar, centro: true },
    { linea: true },
    { texto: titulo, centro: true, negrita: true },
    { texto: fechaHora(), centro: true },
    { linea: true },
  ];
}

function pie({ condiciones = false } = {}) {
  return [
    { linea: true },
    ...(condiciones ? [{ texto: NEGOCIO.condiciones }, { texto: NEGOCIO.firma }, { espacio: true }] : []),
    ...NEGOCIO.horario.split(' · ').map((h) => ({ texto: h, centro: true })),
    { espacio: true },
    { texto: 'Gracias por su confianza', centro: true, negrita: true },
  ];
}

const dato = (etiqueta, valor) => (valor ? [{ texto: `${etiqueta}: ${valor}` }] : []);

function valores(o) {
  const t = Array.isArray(o.trabajos) ? o.trabajos : [];
  return [
    ...t.map((x) => ({ par: [x.descripcion, pesos(x.precio)] })),
    ...(o.descuento ? [{ par: ['Descuento', `-${pesos(o.descuento)}`] }] : []),
    { par: ['TOTAL', pesos(o.precio)], negrita: true },
  ];
}

/** Servicio técnico: comprobante al recibir (o mientras está en el taller / por entregar). */
export function ticketOrden(o, pagos = []) {
  const falta = Math.max(0, (o.precio || 0) - (o.pagado || 0));
  const lista = (arr, otro) => [...(arr ?? []), otro].filter(Boolean).join(', ');
  return [
    ...encabezado(o.estado === 'por_entregar' ? 'EQUIPO LISTO' : 'COMPROBANTE DE RECIBIDO'),
    ...dato('Cliente', o.cliente), ...dato('Tel', o.telefono),
    ...dato('Equipo', o.equipo), ...dato('IMEI', o.imei),
    ...dato('Problema', o.problema),
    ...dato('Llegó con', lista(o.llego_con, o.llego_con_otro)),
    ...dato('Estado', lista(o.estado_recibido, o.estado_recibido_otro)),
    ...dato('Recibió', o.creado_por),
    { linea: true },
    ...(o.resultado === 'no_reparado' ? [{ texto: `No se reparó: ${o.resumen}` }, { par: ['Revisión', pesos(o.precio)], negrita: true }] : valores(o)),
    ...pagos.map((p) => ({ par: [`${p.tipo === 'abono' ? 'Abono' : 'Pago'} ${METODOS[p.metodo] ?? ''}`, pesos(p.monto)] })),
    { par: ['POR PAGAR', pesos(falta)], negrita: true },
    ...pie({ condiciones: true }),
  ];
}

/** Servicio técnico: recibo de entrega y pago. */
export function ticketEntrega(o, pagos = []) {
  return [
    ...encabezado('RECIBO DE ENTREGA'),
    ...dato('Cliente', o.cliente), ...dato('Equipo', o.equipo),
    ...dato('Entregó', o.entregado_por), ...dato('Fecha', o.entregado_en && fechaHora(o.entregado_en)),
    { linea: true },
    ...(o.resultado === 'no_reparado' ? [{ texto: 'Entregado sin reparar' }, { par: ['Revisión', pesos(o.precio)], negrita: true }] : valores(o)),
    { linea: true },
    { texto: 'Pagos:', negrita: true },
    ...pagos.map((p) => ({ par: [`${fecha(p.creado_en.slice(0, 10))} ${METODOS[p.metodo] ?? ''}`, pesos(p.monto)] })),
    { par: ['PAGADO', pesos(pagos.reduce((s, p) => s + p.monto, 0))], negrita: true },
    ...pie(),
  ];
}

/** Garantía de cliente: comprobante con la fecha máxima de respuesta. */
export function ticketGarantia(g, { nombreEquipo, fechaMaxima }) {
  return [
    ...encabezado('GARANTÍA - RECIBIDO'),
    ...dato('Cliente', g.cliente), ...dato('Cédula', g.cedula), ...dato('Tel', g.telefono),
    ...dato('Equipo', nombreEquipo), ...dato('IMEI/serial', g.serial),
    ...dato('Comprado', g.fecha_compra && fecha(g.fecha_compra)),
    ...(g.valor_compra ? dato('Valor', pesos(g.valor_compra)) : []),
    ...dato('Factura', g.factura),
    ...dato('Falla', g.falla),
    ...dato('Llegó con', [...(g.llego_con ?? []), g.llego_con_otro].filter(Boolean).join(', ')),
    ...dato('Estado', [...(g.estado_recibido ?? []), g.estado_recibido_otro].filter(Boolean).join(', ')),
    { linea: true },
    { texto: 'Tiempo de respuesta: hasta 30 días hábiles (desde el día siguiente).' },
    { texto: 'FECHA MÁXIMA DE RESPUESTA:', negrita: true, centro: true },
    { texto: fechaMaxima, negrita: true, centro: true },
    { espacio: true },
    { texto: 'Presente este comprobante y su cédula para reclamar.' },
    ...pie(),
  ];
}

/** Caja del día (servicio técnico). */
export function ticketCaja(porMetodo, total, cantidad) {
  return [
    ...encabezado('CAJA DEL DÍA - SERVICIO TÉCNICO'),
    ...Object.entries(porMetodo).map(([m, v]) => ({ par: [METODOS[m] ?? m, pesos(v)] })),
    { linea: true },
    { par: ['TOTAL', pesos(total)], negrita: true },
    { texto: `${cantidad} ${cantidad === 1 ? 'pago' : 'pagos'}` },
    { espacio: true },
  ];
}
