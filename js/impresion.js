// ─────────────────────────────────────────────────────────────
// IMPRESIÓN DE TICKETS (impresora térmica de 58 mm, p. ej. COL-POS)
// Un ticket es una lista de renglones:
//   { texto, centro, negrita, grande }   → una línea de texto
//   { par: ['Total', '$45.000'] }        → izquierda y derecha
//   { linea: true }                      → separador ------
//   { espacio: true }                    → renglón vacío
// Se imprime de dos formas:
//  - 📱 Android: con la app gratuita RawBT (impresora USB por cable OTG).
//    Se le envían comandos ESC/POS, el "idioma" de las impresoras de tickets.
//  - 💻 Computador: con el diálogo de impresión del navegador (ticket de 58 mm).
// SEGURIDAD: todo se pinta con textContent; nunca innerHTML con datos.
// ─────────────────────────────────────────────────────────────
import { el, toast } from './ui.js';
import { abrirHoja } from './servicio/hoja.js';

export const ANCHO = 32; // letras por renglón al imprimir con RawBT (la impresora corta sola el ancho)
// Por el computador (driver de Windows) el área imprimible de una impresora de 58 mm es de ~48 mm,
// no los 58 mm del papel: por eso ahí se usan menos letras por renglón (si algo se corta, bájalo a 26).
export const ANCHO_NAVEGADOR = 28;
const esAndroid = () => /android/i.test(navigator.userAgent);

// ── Texto que la impresora entiende ──────────────────────────
// Página de códigos 437 (la que traen por defecto estas impresoras):
// tiene las tildes y la ñ del español. Lo demás (emojis, etc.) se quita.
const CP437 = { á: 0xa0, é: 0x82, í: 0xa1, ó: 0xa2, ú: 0xa3, ñ: 0xa4, Ñ: 0xa5, ü: 0x81, Ü: 0x9a, É: 0x90, '¿': 0xa8, '¡': 0xad, '°': 0xf8 };
const SIN_TILDE = { Á: 'A', Í: 'I', Ó: 'O', Ú: 'U', '·': '-', '–': '-', '—': '-', '→': '>', '“': '"', '”': '"', '‘': "'", '’': "'", '×': 'x', '−': '-' };

/** Quita emojis y caracteres que la impresora no tiene. */
export function limpiar(t) {
  return [...String(t ?? '')].map((c) => (CP437[c] || c.charCodeAt(0) < 128 ? c : SIN_TILDE[c] ?? ''))
    .join('').replace(/\s+/g, ' ').trim();
}

/** Corta un texto en renglones de "ancho" letras sin partir palabras. */
export function envolver(t, ancho = ANCHO) {
  const palabras = limpiar(t).split(' ').filter(Boolean);
  const renglones = [];
  let actual = '';
  for (let p of palabras) {
    while (p.length > ancho) { if (actual) { renglones.push(actual); actual = ''; } renglones.push(p.slice(0, ancho)); p = p.slice(ancho); }
    if (!actual) actual = p;
    else if (actual.length + 1 + p.length <= ancho) actual += ` ${p}`;
    else { renglones.push(actual); actual = p; }
  }
  if (actual) renglones.push(actual);
  return renglones.length ? renglones : [''];
}

/** "Total ................ $45.000" en un renglón (o dos si no cabe). */
export function par(izq, der, ancho = ANCHO) {
  const a = limpiar(izq);
  const b = limpiar(der);
  if (a.length + b.length + 1 <= ancho) return [a + ' '.repeat(ancho - a.length - b.length) + b];
  return [...envolver(a, ancho), ' '.repeat(Math.max(0, ancho - b.length)) + b];
}

/** Convierte el ticket a renglones de texto plano (sirve para la vista previa y el computador). */
export function aRenglones(ticket, ancho = ANCHO) {
  const salida = [];
  for (const r of ticket) {
    if (r.linea) salida.push({ texto: '-'.repeat(ancho) });
    else if (r.espacio) salida.push({ texto: '' });
    else if (r.par) par(r.par[0], r.par[1], ancho).forEach((t) => salida.push({ texto: t, negrita: r.negrita }));
    else {
      envolver(r.texto, r.grande ? Math.floor(ancho / 2) : ancho).forEach((t) => salida.push({ texto: t, centro: r.centro, negrita: r.negrita, grande: r.grande }));
    }
  }
  return salida;
}

// ── ESC/POS (para RawBT) ─────────────────────────────────────
const ESC = 0x1b;
const GS = 0x1d;

export function aEscPos(ticket) {
  const bytes = [ESC, 0x40, ESC, 0x74, 0x00]; // reiniciar + página de códigos 437
  const texto = (t) => { for (const c of t) bytes.push(CP437[c] ?? (c.charCodeAt(0) < 128 ? c.charCodeAt(0) : 0x3f)); };
  for (const r of aRenglones(ticket)) {
    bytes.push(ESC, 0x61, r.centro ? 1 : 0);   // alinear
    bytes.push(ESC, 0x45, r.negrita ? 1 : 0);  // negrita
    bytes.push(GS, 0x21, r.grande ? 0x11 : 0); // doble tamaño
    texto(r.texto);
    bytes.push(0x0a);
  }
  bytes.push(ESC, 0x61, 0, ESC, 0x45, 0, GS, 0x21, 0, ESC, 0x64, 4); // normal + avanzar 4 renglones para cortar
  return new Uint8Array(bytes);
}

const aBase64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };

function imprimirRawBT(ticket) {
  const datos = aBase64(aEscPos(ticket));
  location.href = `intent:base64,${datos}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;`;
}

// ── Computador: diálogo de impresión con ticket de 58 mm ─────
function imprimirNavegador(ticket) {
  const marco = document.createElement('iframe');
  marco.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  document.body.append(marco);
  const doc = marco.contentDocument;
  const estilo = doc.createElement('style');
  // 10 px en Courier = 6 px por letra: 28 letras = 168 px = 44,5 mm (cabe en los ~48 mm imprimibles)
  estilo.textContent = '@page{size:58mm auto;margin:0}html,body{margin:0}body{padding:2mm 0 2mm 2mm;font:700 10px/1.3 "Courier New",monospace;color:#000}'
    + 'p{margin:0;white-space:pre}.c{text-align:center}.g{font-size:20px;line-height:1.2}';
  doc.head.append(estilo);
  // Los renglones centrados se rellenan con espacios para centrarlos en el ancho real del ticket
  const renglones = [...aRenglones(ticket, ANCHO_NAVEGADOR), { texto: '' }, { texto: '' }, { texto: '' }, { texto: '.' }]; // espacio para rasgar
  for (const r of renglones) {
    const p = doc.createElement('p');
    p.className = [r.centro && 'c', r.grande && 'g'].filter(Boolean).join(' ');
    p.style.width = `${ANCHO_NAVEGADOR * 6}px`; // 6 px por letra a 10 px (en px, no en ch: la letra grande es el doble)
    p.textContent = r.texto || ' ';
    doc.body.append(p);
  }
  setTimeout(() => {
    marco.contentWindow.focus();
    marco.contentWindow.print();
    setTimeout(() => marco.remove(), 60_000);
  }, 100);
}

/** Vista previa (como se verá en el papel). */
function vistaPrevia(ticket) {
  return el('div', { class: 'ticket-previa', 'aria-label': 'Vista previa del ticket' },
    ...aRenglones(ticket).map((r) => el('p', { class: [r.centro && 'c', r.negrita && 'n', r.grande && 'g'].filter(Boolean).join(' '), text: r.texto || ' ' })));
}

const CLAVE_FORMA = 'rh-forma-imprimir';
const formaGuardada = () => { try { return localStorage.getItem(CLAVE_FORMA); } catch { return null; } };
const guardarForma = (f) => { try { localStorage.setItem(CLAVE_FORMA, f); } catch { /* sin almacenamiento */ } };

/** Abre la vista previa y deja escoger cómo imprimir. */
export async function imprimirTicket(titulo, ticket) {
  const recomendada = formaGuardada() ?? (esAndroid() ? 'rawbt' : 'navegador');
  const forma = await abrirHoja(`🖨️ ${titulo}`, (cerrar) => [
    vistaPrevia(ticket),
    el('div', { class: 'st-botones st-hoja-botones' },
      el('button', { type: 'button', class: `btn ${recomendada === 'rawbt' ? 'btn-principal' : 'btn-secundario'}`, onclick: () => cerrar('rawbt') }, '📱 Imprimir (celular · RawBT)'),
      el('button', { type: 'button', class: `btn ${recomendada === 'navegador' ? 'btn-principal' : 'btn-secundario'}`, onclick: () => cerrar('navegador') }, '💻 Imprimir (computador)')),
    el('p', { class: 'st-nota', text: 'En el celular Android se necesita la app gratuita RawBT y la impresora conectada con un cable OTG.' }),
  ]);
  if (!forma) return;
  guardarForma(forma);
  try {
    if (forma === 'rawbt') {
      if (!esAndroid()) toast('RawBT solo funciona en celulares Android.', 5000);
      imprimirRawBT(ticket);
    } else {
      imprimirNavegador(ticket);
    }
  } catch (error) {
    console.error(error);
    toast('No se pudo imprimir.', 5000);
  }
}
