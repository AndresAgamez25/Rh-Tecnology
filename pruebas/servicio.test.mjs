// Pruebas del servicio técnico: trabajos con precio y mensajes de WhatsApp
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as wa from '../js/servicio/whatsapp.js';

// trabajos.js usa la interfaz (ui.js), que busca elementos de la página: le damos una página falsa mínima
globalThis.document ??= { getElementById: () => null, querySelector: () => null, createElement: () => ({}) };
const { limpiarTrabajos, sumaTrabajos, trabajosDe } = await import('../js/servicio/trabajos.js');

test('limpia trabajos: sin vacíos, precios enteros y no negativos', () => {
  const t = limpiarTrabajos([{ descripcion: ' Pantalla ', precio: '180000' }, { descripcion: '', precio: 5 }, { descripcion: 'Tapa', precio: -3 }]);
  assert.deepEqual(t, [{ descripcion: 'Pantalla', precio: 180000 }, { descripcion: 'Tapa', precio: 0 }]);
  assert.equal(sumaTrabajos(t), 180000);
});

test('órdenes viejas sin trabajos muestran un solo renglón con su precio', () => {
  assert.deepEqual(trabajosDe({ precio: 45000, problema: 'No carga' }), [{ descripcion: 'No carga', precio: 45000 }]);
  assert.deepEqual(trabajosDe({ precio: 0 }), []);
});

test('teléfono colombiano a formato internacional', () => {
  assert.equal(wa.telefonoInternacional('300 123 4567'), '573001234567');
});

test('los mensajes nunca llevan el número de orden y sí el detalle de trabajos', () => {
  const o = { numero: 145, cliente: 'Ana Ruiz', equipo: 'iPhone 11', precio: 200000, descuento: 20000, pagado: 50000,
    trabajos: [{ descripcion: 'Pantalla', precio: 180000 }, { descripcion: 'Tapa', precio: 40000 }] };
  for (const m of [wa.mensajeRecibido(o, 50000), wa.mensajeListo(o, ['Pantalla'], ''), wa.mensajePrecio(o, 180000, ''), wa.mensajeRecordatorio(o, 3)]) {
    assert.ok(!m.includes('145'), m);
  }
  const listo = wa.mensajeListo(o, ['Pantalla', 'Limpieza'], '');
  assert.match(listo, /• Pantalla: \$180\.000/);
  assert.match(listo, /• Descuento: −\$20\.000/);
  assert.match(listo, /Por pagar:\* \$150\.000/);
  assert.match(listo, /También:\*\n• Limpieza/);
});

test('faltantes: mismo producto aunque cambien mayúsculas, tildes, espacios o guiones', async () => {
  const { claveFaltante } = await import('../js/categorias.js');
  const a = { categoria: 'vidrios', subtipo: 'blindado', modelo: 'Samsung A15', detalle: '' };
  assert.equal(claveFaltante(a), claveFaltante({ ...a, modelo: 'samsung  a-15' }));
  assert.equal(claveFaltante({ ...a, modelo: 'Batería Moto' }), claveFaltante({ ...a, modelo: 'bateria moto' }));
  assert.notEqual(claveFaltante(a), claveFaltante({ ...a, subtipo: 'titanio' }), 'otro tipo de vidrio es otro producto');
  assert.notEqual(claveFaltante(a), claveFaltante({ ...a, modelo: 'Samsung A25' }));
});

test('dinero: separador de miles como en Colombia', async () => {
  const { conPuntos } = await import('../js/dinero.js');
  assert.equal(conPuntos('900000'), '900.000');
  assert.equal(conPuntos('1.250.000'), '1.250.000');
  assert.equal(conPuntos('0045000'), '45.000');
  assert.equal(conPuntos(''), '');
});

test('aviso al técnico: sin claves y sin número interno', async () => {
  const { mensajeTecnico } = await import('../js/servicio/whatsapp.js');
  const m = mensajeTecnico({ numero: 88, tecnico: 'Osman', cliente: 'Ana', equipo: 'Redmi 13C', claves: [{ tipo: 'pin', valor: '4321' }] });
  assert.match(m, /Técnico asignado: Osman/);
  assert.match(m, /tiene 1 clave/);
  assert.ok(!m.includes('4321') && !m.includes('88'));
});

test('el aviso del taller siempre va a Osman', async () => {
  const { AVISO_TALLER, telefonoInternacional } = await import('../js/servicio/whatsapp.js');
  assert.equal(AVISO_TALLER.nombre, 'Osman');
  assert.equal(telefonoInternacional(AVISO_TALLER.telefono), '573107356970');
});

test('sin WhatsApp: no se envía nada aunque tenga teléfono', async () => {
  const { puedeWhatsApp } = await import('../js/servicio/whatsapp.js');
  assert.equal(puedeWhatsApp({ telefono: '3001112233' }), true);
  assert.equal(puedeWhatsApp({ telefono: '3001112233', sin_whatsapp: true }), false);
  assert.equal(puedeWhatsApp({ telefono: '  ' }), false);
  assert.equal(puedeWhatsApp({}), false);
});

test('el mensaje de "listo" lleva el enlace al resumen y a las fotos', async () => {
  const { mensajeListo } = await import('../js/servicio/whatsapp.js');
  const m = mensajeListo({ cliente: 'Ana', equipo: 'Redmi', precio: 50000, pagado: 0 }, ['Pantalla'], 'https://x.test/orden.html?c=abc');
  assert.match(m, /resumen de su equipo/);
  assert.match(m, /orden\.html\?c=abc/);
});
