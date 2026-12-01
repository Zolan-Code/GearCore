import { test } from 'node:test';
import assert from 'node:assert/strict';
import { alternarAtajo, tieneAtajo } from '../lib/atajos-falla.ts';

const frenos = 'Frenos: ruido al frenar';
const aceite = 'Aceite: mantención';

test('Atajos: el primer clic agrega la frase', () => {
  assert.equal(alternarAtajo('', frenos), frenos);
  assert.equal(alternarAtajo('No arranca', frenos), `No arranca. ${frenos}`);
});

test('Atajos: el segundo clic la quita sin tocar el resto', () => {
  assert.equal(alternarAtajo(frenos, frenos), '');
  assert.equal(alternarAtajo(`No arranca. ${frenos}`, frenos), 'No arranca');
  assert.equal(alternarAtajo(`${frenos}. ${aceite}`, frenos), aceite);
  assert.equal(alternarAtajo(`${frenos}. ${aceite}`, aceite), frenos);
});

test('Atajos: hacer clic dos veces no duplica la frase', () => {
  const una = alternarAtajo('', frenos);
  assert.equal(tieneAtajo(una, frenos), true);
  assert.equal(tieneAtajo(alternarAtajo(una, frenos), frenos), false);
});
