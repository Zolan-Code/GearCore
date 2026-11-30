import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descontarStock, type TxStock } from '../src/ordenes-trabajo/stock.ts';

// Base en memoria que aplica la condición igual que Postgres: UPDATE ... WHERE stock >= cantidad
function baseFalsa(stockInicial: number): TxStock & { stock: number } {
  const base = {
    stock: stockInicial,
    repuesto: {
      async updateMany({ where, data }: { where: { stock: { gte: number } }; data: { stock: { decrement: number } } }) {
        if (base.stock < where.stock.gte) return { count: 0 };
        base.stock -= data.stock.decrement;
        return { count: 1 };
      },
      async findUniqueOrThrow() {
        return { stock: base.stock };
      },
    },
  };
  return base;
}

test('descuenta y devuelve el stock antes y después', async () => {
  const db = baseFalsa(5);
  assert.deepEqual(await descontarStock(db, 'r1', 2), { anterior: 5, nuevo: 3 });
  assert.equal(db.stock, 3);
});

test('no baja de cero: si no alcanza, no descuenta y devuelve null', async () => {
  const db = baseFalsa(1);
  assert.equal(await descontarStock(db, 'r1', 2), null);
  assert.equal(db.stock, 1);
});

test('dos cargas simultáneas del último stock: solo una pasa', async () => {
  const db = baseFalsa(3);
  const [a, b] = await Promise.all([descontarStock(db, 'r1', 3), descontarStock(db, 'r1', 3)]);
  assert.equal([a, b].filter(Boolean).length, 1);
  assert.equal(db.stock, 0);
});
