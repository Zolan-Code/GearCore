import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mensajeWhatsApp } from '../src/ordenes-trabajo/notificadores/mensaje-whatsapp.ts';

test('el mensaje al cliente muestra la etapa en palabras, no el código interno', () => {
  const texto = mensajeWhatsApp({
    clienteNombre: 'Ana Pérez',
    codigoOt: 'D93F86E6',
    patente: 'PS2197',
    estado: 'EN_REPARACION',
    detalle: 'Cambio de pastillas',
    taller: 'Taller Prueba',
  });
  assert.ok(texto.includes('*En reparación*'));
  assert.ok(!texto.includes('EN_REPARACION'));
  assert.ok(texto.includes('(orden de trabajo #D93F86E6)'));
  assert.ok(texto.includes('*Detalle:* Cambio de pastillas'));
});

test('sin detalle no agrega esa línea', () => {
  const texto = mensajeWhatsApp({ clienteNombre: 'A', codigoOt: 'X', patente: 'P', estado: 'DIAGNOSTICO', taller: 'T' });
  assert.ok(texto.includes('*Diagnóstico*'));
  assert.ok(!texto.includes('Detalle'));
});
