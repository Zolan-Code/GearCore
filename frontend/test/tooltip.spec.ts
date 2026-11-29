import { test } from 'node:test';
import assert from 'node:assert/strict';
import { posicionTooltip } from '../lib/tooltip.ts';

const ventana = { width: 1000, height: 800 };
const burbuja = { width: 120, height: 28 };

test('Tooltip: va arriba y centrado cuando hay espacio', () => {
  const p = posicionTooltip({ top: 300, left: 500, width: 32, height: 32 }, burbuja, ventana);
  assert.deepEqual(p, { top: 300 - 28 - 8, left: 516 - 60, abajo: false });
});

test('Tooltip: pasa abajo si no cabe arriba', () => {
  const p = posicionTooltip({ top: 10, left: 500, width: 32, height: 32 }, burbuja, ventana);
  assert.equal(p.abajo, true);
  assert.equal(p.top, 10 + 32 + 8);
});

test('Tooltip: no se sale por los bordes de la ventana', () => {
  assert.equal(posicionTooltip({ top: 300, left: 2, width: 20, height: 20 }, burbuja, ventana).left, 8);
  assert.equal(posicionTooltip({ top: 300, left: 985, width: 10, height: 20 }, burbuja, ventana).left, 1000 - 120 - 8);
});
