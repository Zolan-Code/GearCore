import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esImagenSoportada, cargarLogo } from '../src/cotizaciones/services/logo-taller.ts';

test('reconoce PNG y JPEG por sus primeros bytes y rechaza lo demás', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  assert.equal(esImagenSoportada(png), true);
  assert.equal(esImagenSoportada(jpg), true);
  assert.equal(esImagenSoportada(svg), false);
  assert.equal(esImagenSoportada(new Uint8Array([])), false);
});

test('sin dirección o con un esquema que no es http(s), no intenta descargar', async () => {
  assert.equal(await cargarLogo(null), null);
  assert.equal(await cargarLogo(''), null);
  assert.equal(await cargarLogo('file:///C:/Windows/win.ini'), null);
});

test('acepta el logo subido como data URL PNG/JPG y rechaza otros formatos', async () => {
  const { logoDesdeDataUrl } = await import('../src/cotizaciones/services/logo-taller.ts');
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]).toString('base64');
  assert.ok(logoDesdeDataUrl(`data:image/png;base64,${png}`));
  assert.ok(await cargarLogo(`data:image/png;base64,${png}`));
  // Dice ser PNG pero el contenido no lo es
  assert.equal(logoDesdeDataUrl(`data:image/png;base64,${Buffer.from('hola').toString('base64')}`), null);
  assert.equal(logoDesdeDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
});
