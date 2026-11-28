import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LimiteIntentos } from '../src/auth/limite-intentos.ts';

const MIN = 60_000;

test('bloquea al quinto fallo y libera al terminar la ventana', () => {
  const l = new LimiteIntentos(5, 15 * MIN);
  for (let i = 0; i < 4; i++) l.registrarFallo('a@x.cl', 0);
  assert.equal(l.esperaRestante('a@x.cl', 0), 0);

  l.registrarFallo('a@x.cl', 0);
  assert.equal(l.esperaRestante('a@x.cl', 5 * MIN), 10 * MIN);
  assert.equal(l.esperaRestante('a@x.cl', 15 * MIN), 0);
});

test('fallos viejos no cuentan y cada correo es independiente', () => {
  const l = new LimiteIntentos(5, 15 * MIN);
  for (let i = 0; i < 4; i++) l.registrarFallo('a@x.cl', 0);
  l.registrarFallo('a@x.cl', 16 * MIN); // la ventana anterior ya venció: reinicia en 1
  assert.equal(l.esperaRestante('a@x.cl', 16 * MIN), 0);

  for (let i = 0; i < 5; i++) l.registrarFallo('b@x.cl', 0);
  assert.ok(l.esperaRestante('b@x.cl', 0) > 0);
  assert.equal(l.esperaRestante('c@x.cl', 0), 0);
});

test('un login correcto limpia los fallos', () => {
  const l = new LimiteIntentos(5, 15 * MIN);
  for (let i = 0; i < 4; i++) l.registrarFallo('a@x.cl', 0);
  l.limpiar('a@x.cl');
  for (let i = 0; i < 4; i++) l.registrarFallo('a@x.cl', 0);
  assert.equal(l.esperaRestante('a@x.cl', 0), 0);
});
