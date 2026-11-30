import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quitarCostos } from '../src/common/ocultar-costos.ts';

test('quita costos y márgenes en cualquier nivel y deja el resto', () => {
  const fecha = new Date('2026-11-30T10:00:00Z');
  const respuesta = {
    items: [{ id: 'r1', nombre: 'Filtro', stock: 3, precioVenta: 9900, precioCompra: 6000, margenPorcentaje: 39.4 }],
    kpis: { totalRepuestos: 1, valorTotalInventario: 18000 },
    orden: {
      creadoEn: fecha,
      detalleRepuestos: [{ cantidad: 1, repuesto: { codigo: 'F-1', precioCompra: 6000 } }],
    },
  };
  const limpia = quitarCostos(respuesta);
  assert.deepEqual(limpia.items[0], { id: 'r1', nombre: 'Filtro', stock: 3, precioVenta: 9900 });
  assert.deepEqual(limpia.kpis, { totalRepuestos: 1 });
  assert.deepEqual(limpia.orden.detalleRepuestos[0].repuesto, { codigo: 'F-1' });
  assert.equal(limpia.orden.creadoEn, fecha); // las fechas no se tocan
  assert.equal(respuesta.items[0].precioCompra, 6000); // no modifica el original
});
