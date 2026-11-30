/**
 * Descuenta stock solo si alcanza, en una sola operación atómica
 * (UPDATE ... WHERE stock >= cantidad). Con dos cargas simultáneas del
 * mismo repuesto, la segunda no encuentra stock suficiente y no baja de cero.
 * Devuelve el stock antes y después, o null si no había suficiente.
 */
export interface TxStock {
  repuesto: {
    updateMany(args: {
      where: { id: string; stock: { gte: number } };
      data: { stock: { decrement: number } };
    }): Promise<{ count: number }>;
    findUniqueOrThrow(args: { where: { id: string }; select: { stock: true } }): Promise<{ stock: number }>;
  };
}

export async function descontarStock(
  tx: TxStock,
  repuestoId: string,
  cantidad: number,
): Promise<{ anterior: number; nuevo: number } | null> {
  const { count } = await tx.repuesto.updateMany({
    where: { id: repuestoId, stock: { gte: cantidad } },
    data: { stock: { decrement: cantidad } },
  });
  if (count === 0) return null;
  const { stock } = await tx.repuesto.findUniqueOrThrow({ where: { id: repuestoId }, select: { stock: true } });
  return { anterior: stock + cantidad, nuevo: stock };
}
