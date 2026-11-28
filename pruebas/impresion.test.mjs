// Impresión: ticket de 58 mm (32 letras) y comandos ESC/POS para la impresora
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document ??= { getElementById: () => null, querySelector: () => null, createElement: () => ({}) };
const { aEscPos, aRenglones, par, limpiar } = await import('../js/impresion.js');
const { ticketOrden } = await import('../js/tickets.js');

test('par: nombre a la izquierda y precio a la derecha en 32 letras', () => {
  assert.deepEqual(par('Pin de carga', '$45.000'), ['Pin de carga             $45.000']);
  assert.equal(par('Pin de carga', '$45.000')[0].length, 32);
});

test('quita emojis pero deja tildes y ñ', () => {
  assert.equal(limpiar('📱 Señor Pérez · iPhone'), 'Señor Pérez - iPhone');
});

test('ESC/POS: reinicia, usa la página 437 y codifica la ñ y las tildes', () => {
  const b = aEscPos([{ texto: 'Peña ó', negrita: true }]);
  assert.deepEqual([...b.slice(0, 5)], [0x1b, 0x40, 0x1b, 0x74, 0x00]);
  const texto = [...b].map((x) => x);
  assert.ok(texto.includes(0xa4), 'ñ = 0xA4');
  assert.ok(texto.includes(0xa2), 'ó = 0xA2');
  assert.ok(texto.join(',').includes([0x1b, 0x45, 1].join(',')), 'negrita');
});

test('el comprobante nunca lleva el número interno ni las claves', () => {
  const o = { numero: 141, cliente: 'Carlos Pérez', equipo: 'Redmi A7 Pro', precio: 70000, pagado: 20000, estado: 'activo',
    claves: [{ tipo: 'pin', valor: '9876' }], trabajos: [{ descripcion: 'Pin de carga', precio: 70000 }] };
  const texto = aRenglones(ticketOrden(o, [])).map((r) => r.texto).join('\n');
  assert.ok(!texto.includes('141'));
  assert.ok(!texto.includes('9876'));
  assert.match(texto, /POR PAGAR +\$50\.000/);
});
