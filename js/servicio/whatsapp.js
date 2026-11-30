// ─────────────────────────────────────────────────────────────
// WHATSAPP DEL NEGOCIO
// Se abre WhatsApp con el mensaje ya escrito y solo se toca "Enviar".
// En Android se pide directamente WhatsApp Business (vinculado al número
// de la tienda); si no está instalado, se abre el WhatsApp normal.
// El número de orden NUNCA va en los mensajes (es solo interno).
// ─────────────────────────────────────────────────────────────
export const NEGOCIO = {
  nombre: 'RH Tecnology',
  lugar: 'Corozal, Sucre',
  horario: 'Lunes a sábado, 8 a. m. a 7 p. m. · Domingos y festivos, 8:30 a. m. a 2 p. m.',
  condiciones: 'Después de 30 días de dejar su equipo sin reclamarlo, RH Tecnology no responde por él.',
  firma: 'Atentamente, la Administración.',
};

// A quién se avisa SIEMPRE cuando llega un equipo (aunque se asigne a otro técnico).
// Número solo con dígitos (con o sin el 57). Si queda vacío, WhatsApp se abre para elegir el contacto a mano.
export const AVISO_TALLER = { nombre: 'Osman', telefono: '3107356970' };

/** ¿Se le puede mandar WhatsApp a este cliente/garantía? Necesita teléfono y que no esté marcado "sin WhatsApp". */
export const puedeWhatsApp = (x) => Boolean(String(x?.telefono ?? '').trim()) && !x?.sin_whatsapp;

export const pesos = (n) => `$${Number(n || 0).toLocaleString('es-CO')}`;
export const primerNombre = (nombre) => String(nombre || '').trim().split(/\s+/)[0] || '';
export const pie = () => `📍 ${NEGOCIO.nombre} · ${NEGOCIO.lugar}\n${NEGOCIO.horario.split(' · ').map((h) => `🕗 ${h}`).join('\n')}`;

/** Detalle del valor: "• Pantalla: $180.000", descuento y total. */
function lineasValor(o, titulo = 'Valor') {
  const trabajos = Array.isArray(o.trabajos) ? o.trabajos : [];
  if (!trabajos.length) return o.precio ? [`💵 ${titulo}: ${pesos(o.precio)}`] : [];
  return [
    `*${titulo}:*`,
    ...trabajos.map((t) => `• ${t.descripcion}: ${pesos(t.precio)}`),
    ...(o.descuento ? [`• Descuento: −${pesos(o.descuento)}`] : []),
    `*Total: ${pesos(o.precio)}*`,
  ];
}

/** "300 123 4567" → "573001234567" (Colombia). */
export function telefonoInternacional(tel) {
  const d = String(tel || '').replace(/\D/g, '');
  if (d.length === 10 && d.startsWith('3')) return `57${d}`;
  return d;
}

export function abrirWhatsApp(telefono, mensaje) {
  const numero = telefonoInternacional(telefono);
  const texto = encodeURIComponent(mensaje);
  const web = `https://wa.me/${numero}?text=${texto}`;
  if (/android/i.test(navigator.userAgent)) {
    location.href = `intent://send/?phone=${numero}&text=${texto}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;`
      + `S.browser_fallback_url=${encodeURIComponent(web)};end`;
  } else {
    window.open(web, '_blank', 'noopener');
  }
}

/** Enlace a la página que ve el cliente (en la misma app publicada). */
export function enlaceCliente(codigo) {
  const base = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}`;
  return `${base}orden.html?c=${codigo}`;
}

export function mensajeRecibido(o, abono) {
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}* 📱`,
    '',
    `Recibimos su *${o.equipo || 'equipo'}*.`,
    o.problema ? `🔧 ${o.problema}` : '',
    '',
    ...lineasValor(o, 'Valor cotizado'),
    abono ? `✅ Abonó: ${pesos(abono)}` : '',
    '',
    'Le avisaremos por este medio cuando esté listo.',
    '',
    `_${NEGOCIO.condiciones}_`,
    `_${NEGOCIO.firma}_`,
    '',
    pie(),
  ].filter((l, i, t) => l !== '' || (t[i - 1] !== '' && i > 0)).join('\n');
}

/** o ya trae los trabajos y el precio NUEVOS; antes = total anterior. */
export function mensajePrecio(o, antes, motivo) {
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}*.`,
    '',
    motivo ? `Revisando su *${o.equipo || 'equipo'}* encontramos lo siguiente: ${motivo}` : `Actualizamos el valor del arreglo de su *${o.equipo || 'equipo'}*.`,
    '',
    ...lineasValor(o, 'Nuevo valor'),
    `(antes ${pesos(antes)})`,
    '',
    o.precio > antes ? '¿Desea que sigamos con el arreglo?' : 'Cualquier duda, con gusto le atendemos.',
  ].join('\n');
}

export function mensajeListo(o, pasosTodos, enlace) {
  const falta = Math.max(0, o.precio - (o.pagado || 0));
  // Los trabajos ya salen con su precio: aquí solo van los pasos extra
  const nombres = new Set((o.trabajos ?? []).map((t) => t.descripcion.toLowerCase()));
  const pasos = pasosTodos.filter((p) => !nombres.has(p.toLowerCase()));
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}* 📱`,
    '',
    `Su *${o.equipo || 'equipo'}* ya está *listo* ✅ y puede pasar a recogerlo.`,
    '',
    ...(o.trabajos?.length ? lineasValor(o, 'Lo que se le hizo') : []),
    ...(pasos.length ? ['', o.trabajos?.length ? '*También:*' : '*Lo que se le hizo:*', ...pasos.map((p) => `• ${p}`), ''] : []),
    ...(o.trabajos?.length ? [] : [`*Total:* ${pesos(o.precio)}`]),
    o.pagado ? `*Abonó:* ${pesos(o.pagado)}` : '',
    falta ? `*Por pagar:* ${pesos(falta)}` : '*Ya está pagado* ✅',
    ...(enlace ? ['', '🔗 *Mire aquí el resumen de su equipo:* cómo llegó, lo que se le hizo y las fotos.', enlace] : []),
    '',
    pie(),
  ].filter((l) => l !== null).filter((l, i, t) => l !== '' || (i > 0 && t[i - 1] !== '')).join('\n');
}

/** Aviso interno al técnico cuando llega un equipo (sin claves: se ven en la app). */
export function mensajeTecnico(o) {
  const trabajos = Array.isArray(o.trabajos) ? o.trabajos : [];
  const lista = (arr, otro) => [...(arr ?? []), otro].filter(Boolean).join(', ');
  return [
    '🔧 *Llegó un equipo nuevo al taller*',
    '',
    `📱 *${o.equipo || 'Equipo'}*`,
    `👤 Cliente: ${o.cliente}`,
    o.problema ? `⚠️ Problema: ${o.problema}` : null,
    trabajos.length ? `🧾 Trabajos: ${trabajos.map((t) => `${t.descripcion} ${pesos(t.precio)}`).join(' + ')}${o.descuento ? ` (descuento ${pesos(o.descuento)})` : ''}` : null,
    o.precio ? `💵 Total cotizado: ${pesos(o.precio)}` : null,
    lista(o.llego_con, o.llego_con_otro) ? `📦 Llegó con: ${lista(o.llego_con, o.llego_con_otro)}` : null,
    lista(o.estado_recibido, o.estado_recibido_otro) ? `🔍 Estado: ${lista(o.estado_recibido, o.estado_recibido_otro)}` : null,
    Array.isArray(o.claves) && o.claves.length ? `🔒 Bloqueo: ${o.claves.length === 1 ? 'tiene 1 clave' : `tiene ${o.claves.length} claves posibles`} (míralas en la app)` : '🔓 Sin clave',
    o.tecnico ? `🛠️ Técnico asignado: ${o.tecnico}` : null,
    o.creado_por ? `📥 Lo recibió: ${o.creado_por}` : null,
    '',
    'Míralo en la app: Servicio técnico › Activos.',
  ].filter((l) => l !== null).join('\n');
}

/** Al entregar el equipo: agradecimiento. */
export function mensajeEntregado(o, enlace = '') {
  const reparado = o.resultado !== 'no_reparado';
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}*.`,
    '',
    `✅ Su *${o.equipo || 'equipo'}* fue entregado${o.precio ? ` y el pago de *${pesos(o.precio)}* quedó completo` : ''}.`,
    '',
    reparado ? '¡Muchas gracias por confiar en nosotros! 🙌 Esperamos que disfrute su equipo.'
      : '¡Muchas gracias por confiar en nosotros! 🙌 Lamentamos no haber podido repararlo esta vez.',
    'Si necesita algo más (accesorios, repuestos o una revisión), aquí estamos para servirle.',
    ...(enlace ? ['', '🔗 *Resumen y fotos de su equipo:*', enlace] : []),
    '',
    pie(),
  ].join('\n');
}

export function mensajeDevuelto(o, motivo) {
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}*.`,
    '',
    `Su *${o.equipo || 'equipo'}* está listo para recoger, pero *no se pudo reparar*: ${motivo}`,
    o.precio ? `\nValor a pagar (revisión): ${pesos(Math.max(0, o.precio - (o.pagado || 0)))}` : '',
    '',
    pie(),
  ].join('\n');
}

export function mensajeRecordatorio(o, dias) {
  return [
    `Hola ${primerNombre(o.cliente)} 👋, le escribe *${NEGOCIO.nombre}*.`,
    '',
    `Le recordamos que su *${o.equipo || 'equipo'}* está listo desde hace ${dias} ${dias === 1 ? 'día' : 'días'} y puede pasar a recogerlo.`,
    '',
    `_${NEGOCIO.condiciones}_`,
    `_${NEGOCIO.firma}_`,
    '',
    pie(),
  ].join('\n');
}
