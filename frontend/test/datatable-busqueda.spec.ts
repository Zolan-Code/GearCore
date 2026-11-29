import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterTableData, sinTildes } from '../app/components/dataTableHelpers.ts';

type Fila = { id: number; nombre: string; ot: { vehiculo: { marca: string } } };

const filas: Fila[] = [
  { id: 1, nombre: 'Benjamín González', ot: { vehiculo: { marca: 'Citroën' } } },
  { id: 2, nombre: 'Ana Pérez', ot: { vehiculo: { marca: 'Toyota' } } },
];

const columnas = [
  { id: 'nombre', accessor: 'nombre' as const, header: 'Nombre' },
  {
    id: 'marca',
    header: 'Marca',
    // Igual que los filterFn de los módulos: toLowerCase().includes(q)
    filterFn: (f: Fila, q: string) => f.ot.vehiculo.marca.toLowerCase().includes(q),
  },
];

test('DataTable: la búsqueda ignora tildes y mayúsculas', () => {
  assert.equal(sinTildes('Vehículo ÑANDÚ'), 'vehiculo nandu');
  assert.deepEqual(filterTableData(filas, 'gonzalez', {}, columnas).map((f) => f.id), [1]);
  assert.deepEqual(filterTableData(filas, 'PÉREZ', {}, columnas).map((f) => f.id), [2]);
});

test('DataTable: los filterFn de cada módulo también ignoran tildes (también anidados)', () => {
  assert.deepEqual(filterTableData(filas, 'citroen', {}, columnas).map((f) => f.id), [1]);
  assert.deepEqual(filterTableData(filas, '', { marca: 'citroën' }, columnas).map((f) => f.id), [1]);
});

test('DataTable: exporta a CSV con el texto de las celdas y omite columnas vacías', async () => {
  const React = (await import('react')).default;
  const { filasACsv } = await import('../app/components/dataTableHelpers.ts');
  const filasCsv = [{ id: 1, nombre: 'Ana; "Pérez"', total: 1500 }];
  const csv = filasACsv(filasCsv, [
    { id: 'nombre', header: 'Nombre', accessor: 'nombre' as const },
    {
      id: 'detalle',
      header: 'Detalle',
      cell: () => React.createElement('div', null, React.createElement('strong', null, 'COT-1'), ' aprobada'),
    },
    { id: 'total', header: 'Total', accessor: 'total' as const },
    { header: 'Acciones', cell: () => React.createElement('div', null, React.createElement('button', null, 'Gestionar')) },
  ]);
  assert.equal(csv, '﻿Nombre;Detalle;Total\r\n"Ana; ""Pérez""";COT-1 aprobada;1500');
});
