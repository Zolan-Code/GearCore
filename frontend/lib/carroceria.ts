// Tipo de carrocería deducido del nombre del vehículo (para elegir la silueta de la ficha)
export type Carroceria = 'sedan' | 'hatchback' | 'suv' | 'pickup';

// shortcut: el tipo se deduce del nombre del modelo; si algún día se guarda la carrocería en el vehículo, usar ese dato.
const PALABRAS: Record<Exclude<Carroceria, 'sedan'>, string[]> = {
  pickup: ['hilux', 'ranger', 'navara', 'l200', 'd-max', 'dmax', 'amarok', 'frontier', 'tacoma', 'f-150', 'f150', 'silverado', 'colorado', 'ram ', 'strada', 'saveiro', 'triton', 'bt-50', 'bt50', 'wingle', 'poer', 'maverick', 'tundra', 'gladiator', 'oroch', 'alaskan', 'landtrek', 'montana', 'hunter', 'np300'],
  suv: ['rav4', 'cr-v', 'crv', 'hr-v', 'hrv', 'tucson', 'santa fe', 'sportage', 'sorento', '4runner', 'runner', 'x-trail', 'xtrail', 'qashqai', 'kicks', 'cx-3', 'cx-5', 'cx-9', 'cx3', 'cx5', 'outlander', 'forester', 'cherokee', 'explorer', 'tiguan', 'creta', 'duster', 'jimny', 'vitara', 'captiva', 'trailblazer', 'tracker', 'land cruiser', 'prado', 'pajero', 'rush', 'fortuner', 'territory', 'ecosport', 'wrangler', 'compass', 'renegade', 'tahoe', 'suburban', 'xc60', 'xc90', 'x1', 'x3', 'x5', 'q3', 'q5', 'q7', 'glc', 'gle', 'koleos', 'arkana', 'seltos', 'venue', 'kona', 'palisade', 'stonic', 'mg zs', 'zs', 'hs', 't-cross', 'taos', 'jolion', 'h6', 'tiggo', 'coolray', 'groove'],
  hatchback: ['swift', 'spark', 'i10', 'i20', 'morning', 'picanto', 'fit', 'jazz', 'march', 'polo', 'golf', 'baleno', 'celerio', 'alto', 'aerio', 'clio', 'sandero', 'mazda 2', 'mazda2', 'yaris', 'onix', 'gol', 'up', 'kwid', 'micra', 'corsa', 'fiesta', 'ka', 'i30', 'mazda 3 sport', 'note', 'beat', 'dzire', 's-presso', 'ignis', 'grand i10', 'rio 5', 'mini'],
};

export function tipoCarroceria(marca: string, modelo: string): Carroceria {
  const texto = ` ${marca} ${modelo} `.toLowerCase();
  for (const tipo of ['pickup', 'suv', 'hatchback'] as const) {
    if (PALABRAS[tipo].some((p) => texto.includes(` ${p} `) || texto.includes(` ${p}`))) return tipo;
  }
  return 'sedan';
}

export const NOMBRE_CARROCERIA: Record<Carroceria, string> = {
  sedan: 'sedán',
  hatchback: 'hatchback',
  suv: 'SUV',
  pickup: 'camioneta',
};
