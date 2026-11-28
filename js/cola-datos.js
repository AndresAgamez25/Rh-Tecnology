// ─────────────────────────────────────────────────────────────
// COLA DE IMPRESIÓN · datos
// Un jefe (p. ej. desde su iPhone) envía un ticket; el dispositivo de la
// tienda que tiene la impresora lo recibe al instante y lo imprime.
// Modo Supabase: tabla cola_impresion + tiempo real.
// Modo demo: localStorage (funciona entre pestañas del mismo navegador).
// ─────────────────────────────────────────────────────────────
import { obtenerCliente } from './supabase.js';

const CLAVE_DEMO = 'rh-cola-demo';
const oyentes = new Set();
let modo = 'demo';
let canal = null;
let temporizador = null;

const avisar = () => { clearTimeout(temporizador); temporizador = setTimeout(() => oyentes.forEach((fn) => fn()), 200); };
const nuevoId = () => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export async function usar(m) {
  await detener();
  modo = m;
  if (m === 'supabase') {
    canal = obtenerCliente().channel('cola-impresion');
    canal.on('postgres_changes', { event: '*', schema: 'public', table: 'cola_impresion' }, avisar);
    canal.subscribe();
  }
}

export async function detener() {
  if (canal) await obtenerCliente().removeChannel(canal);
  canal = null;
}

export function suscribir(fn) { oyentes.add(fn); return () => oyentes.delete(fn); }

// El teléfono "duerme" la conexión: al volver a la app se vuelve a revisar
document.addEventListener('visibilitychange', () => { if (!document.hidden) avisar(); });
window.addEventListener('storage', (e) => { if (e.key === CLAVE_DEMO) avisar(); });

const leerDemo = () => { try { return JSON.parse(localStorage.getItem(CLAVE_DEMO) || '[]'); } catch { return []; } };
const guardarDemo = (l) => { try { localStorage.setItem(CLAVE_DEMO, JSON.stringify(l.slice(-50))); } catch { /* lleno */ } avisar(); };

/** Tickets que esperan impresión, del más viejo al más nuevo. */
export async function pendientes() {
  if (modo === 'demo') return leerDemo().filter((t) => t.estado === 'pendiente');
  const { data, error } = await obtenerCliente().from('cola_impresion').select('id, titulo, ticket, creado_en, creado_por')
    .eq('estado', 'pendiente').order('creado_en');
  if (error) throw error;
  return data;
}

export async function enviar(titulo, ticket) {
  if (modo === 'demo') {
    guardarDemo([...leerDemo(), { id: nuevoId(), titulo, ticket, creado_en: new Date().toISOString(), creado_por: 'Tú', estado: 'pendiente' }]);
    return;
  }
  const { error } = await obtenerCliente().rpc('enviar_a_imprimir', { p_titulo: titulo, p_ticket: ticket });
  if (error) throw new Error(error.message || 'No se pudo enviar');
}

export async function resolver(id, estado) {
  if (modo === 'demo') { guardarDemo(leerDemo().map((t) => (t.id === id ? { ...t, estado } : t))); return; }
  const { error } = await obtenerCliente().rpc('resolver_impresion', { p_id: id, p_estado: estado });
  if (error) throw new Error(error.message || 'No se pudo guardar');
}
