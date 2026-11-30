// Prueba manual contra la base configurada en .env: crea un artículo temporal con
// stock 3, lanza dos descuentos de 3 a la vez en transacciones separadas y verifica
// que solo uno pase y que el stock no baje de cero. Al final borra el artículo.
// Uso: node --experimental-strip-types scripts/prueba-stock-concurrente.mjs
import { PrismaClient } from '@prisma/client';
import { descontarStock } from '../src/ordenes-trabajo/stock.ts';

process.loadEnvFile?.();
const prisma = new PrismaClient();
const codigo = `PRUEBA-STOCK-${Date.now()}`;
const art = await prisma.repuesto.create({
  data: { codigo, nombre: 'Prueba de stock concurrente', stock: 3, stockMinimo: 0, precioCompra: 1, precioVenta: 1 },
});
try {
  const intento = () => prisma.$transaction((tx) => descontarStock(tx, art.id, 3));
  const resultados = await Promise.all([intento(), intento()]);
  const final = await prisma.repuesto.findUniqueOrThrow({ where: { id: art.id } });
  const pasaron = resultados.filter(Boolean).length;
  console.log({ pasaron, stockFinal: final.stock });
  if (pasaron !== 1 || final.stock !== 0) throw new Error('FALLA: el stock no quedó protegido');
  console.log('OK: solo un descuento pasó y el stock quedó en 0');
} finally {
  await prisma.repuesto.delete({ where: { id: art.id } });
  await prisma.$disconnect();
}
