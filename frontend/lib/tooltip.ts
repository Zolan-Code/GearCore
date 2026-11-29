// Posición de la burbuja del tooltip: arriba del elemento y centrada; abajo
// si no cabe arriba; siempre dentro de la ventana con un margen.

export interface Caja {
  top: number;
  left: number;
  width: number;
  height: number;
}

const SEPARACION = 8;
const MARGEN = 8;

export function posicionTooltip(
  ancla: Caja,
  burbuja: { width: number; height: number },
  ventana: { width: number; height: number }
): { top: number; left: number; abajo: boolean } {
  const abajo = ancla.top - burbuja.height - SEPARACION < MARGEN;
  const top = abajo ? ancla.top + ancla.height + SEPARACION : ancla.top - burbuja.height - SEPARACION;
  const centrado = ancla.left + ancla.width / 2 - burbuja.width / 2;
  const left = Math.min(Math.max(centrado, MARGEN), ventana.width - burbuja.width - MARGEN);
  return { top, left, abajo };
}
