// Campos de costo y margen del taller que el mecánico no debe recibir.
export const CAMPOS_COSTO = new Set([
  'precioCompra',
  'margenMoneda',
  'margenPorcentaje',
  'valorTotalInventario',
  'costoHoraHombre',
  'costoRepuestos',
  'costoManoObra',
  'costoTotal',
  'margenNeto',
  'porcentajeMargen',
]);

function esObjetoPlano(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== 'object') return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** Copia de la respuesta sin los campos de costo, en cualquier nivel (listas y objetos anidados). */
export function quitarCostos<T>(valor: T): T {
  if (Array.isArray(valor)) return valor.map(quitarCostos) as T;
  if (!esObjetoPlano(valor)) return valor; // fechas, Buffers, textos y números quedan igual
  const copia: Record<string, unknown> = {};
  for (const [clave, v] of Object.entries(valor)) {
    if (!CAMPOS_COSTO.has(clave)) copia[clave] = quitarCostos(v);
  }
  return copia as T;
}
