import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipoCarroceria } from '../lib/carroceria.ts';

test('Carrocería: deduce el tipo desde marca y modelo', () => {
  assert.equal(tipoCarroceria('Toyota', 'Hilux'), 'pickup');
  assert.equal(tipoCarroceria('Toyota', '4 Runner'), 'suv');
  assert.equal(tipoCarroceria('Susuki', 'Aerio'), 'hatchback');
  assert.equal(tipoCarroceria('Chevrolet', 'Sail'), 'sedan');
  assert.equal(tipoCarroceria('Ford', 'Mustang'), 'sedan');
  assert.equal(tipoCarroceria('Hyundai', 'Tucson'), 'suv');
});
