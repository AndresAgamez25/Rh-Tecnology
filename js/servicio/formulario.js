// ─────────────────────────────────────────────────────────────
// PIEZAS DE FORMULARIO compartidas (Servicio técnico y Garantías):
// campos de texto, botones de la hoja, selectores tipo "chip" y secciones.
// ─────────────────────────────────────────────────────────────
import { el } from '../ui.js';
import { hacerDinero } from '../dinero.js';
import { prepararFoto } from '../media.js';

export function seccion(titulo, ...hijos) {
  return el('section', { class: 'tarjeta st-seccion' }, el('h4', { class: 'st-seccion-titulo', text: titulo }), ...hijos);
}

/** props.dinero = true: campo de plata que se ve con puntos al escribir (900.000). */
export function campoTexto(etiqueta, props = {}) {
  const entrada = el(props.multilinea ? 'textarea' : 'input', { class: 'st-input', rows: props.multilinea ? 3 : null, ...props, multilinea: null, dinero: null });
  if (props.dinero) hacerDinero(entrada);
  if (props.value != null) entrada.value = String(props.value); // <textarea> no usa el atributo value
  return { nodo: el('label', { class: 'campo' }, el('span', { text: etiqueta }), entrada), entrada };
}

export function botonesHoja(cerrar, textoOk, alOk, clase = 'btn-principal') {
  return el('div', { class: 'st-botones st-hoja-botones' },
    el('button', { type: 'button', class: 'btn btn-secundario', onclick: () => cerrar(null) }, 'Cancelar'),
    el('button', { type: 'button', class: `btn ${clase}`, onclick: alOk }, textoOk));
}

export function selectorUnico(opciones, actual, alCambiar) {
  const caja = el('div', { class: 'st-chips' });
  const pintar = (valor) => caja.replaceChildren(...opciones.map(([v, t]) => el('button', {
    type: 'button', class: `st-chip ${v === valor ? 'on' : ''}`, 'aria-pressed': String(v === valor),
    onclick: () => { alCambiar(v); pintar(v); },
  }, t)));
  pintar(actual);
  return caja;
}

export function selectorVarios(opciones, actuales, alCambiar) {
  const sel = new Set(actuales);
  const caja = el('div', { class: 'st-chips' });
  const pintar = () => caja.replaceChildren(...opciones.map((v) => el('button', {
    type: 'button', class: `st-chip ${sel.has(v) ? 'on' : ''}`, 'aria-pressed': String(sel.has(v)),
    onclick: () => { sel.has(v) ? sel.delete(v) : sel.add(v); alCambiar([...sel]); pintar(); },
  }, v)));
  pintar();
  return caja;
}

// ── Fotos: cámara o galería ──────────────────────────────────

/** Foto del celular → imagen reducida (JPEG) lista para subir. */
export async function fotoABlob(archivo, maxLado = 1100) {
  const foto = await prepararFoto(archivo, maxLado);
  return (await fetch(`data:${foto.mime};base64,${foto.base64}`)).blob();
}

/**
 * Dos botones: "📷 Tomar foto" (abre la cámara) y "🖼️ Galería" (elige una o varias fotos guardadas).
 * alElegir recibe la LISTA de archivos elegidos.
 */
export function botonesFoto(alElegir, { camara = '📷 Tomar foto', galeria = '🖼️ Galería' } = {}) {
  const entrada = (props) => el('input', { type: 'file', accept: 'image/*', hidden: true, ...props,
    onchange: async (e) => {
      const archivos = [...(e.target.files ?? [])];
      e.target.value = '';
      if (archivos.length) await alElegir(archivos);
    } });
  return el('div', { class: 'st-botones-foto' },
    el('label', { class: 'btn btn-secundario' }, camara, entrada({ capture: 'environment' })),
    el('label', { class: 'btn btn-secundario' }, galeria, entrada({ multiple: true })));
}
