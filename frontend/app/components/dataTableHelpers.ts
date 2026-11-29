import React from 'react';

export interface Column<T> {
  id?: string;
  key?: string;
  header: React.ReactNode;
  accessor?: keyof T;
  cell?: (row: T, index: number) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  width?: string | number;
  className?: string;
  headerClassName?: string;
  style?: React.CSSProperties;
  headerStyle?: React.CSSProperties;
  sortable?: boolean;
  filterable?: boolean;
  sortFn?: (a: T, b: T) => number;
  filterFn?: (row: T, filterValue: string) => boolean;
}

export function getColumnId<T>(col: Column<T>, idx: number): string {
  return col.id || col.key || (typeof col.accessor === 'string' ? col.accessor : `col_${idx}`);
}

/** Minúsculas y sin tildes: "Vehículo" y "vehiculo" se comparan igual. */
export function sinTildes(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function esObjetoPlano(v: unknown): v is object {
  return Array.isArray(v) || Object.prototype.toString.call(v) === '[object Object]';
}

/**
 * Vista de la fila donde todo texto (también anidado) viene sin tildes.
 * Así los filterFn de cada módulo, que hacen toLowerCase().includes(q),
 * ignoran tildes sin tener que cambiarlos uno por uno.
 */
function filaSinTildes<T>(fila: T): T {
  if (!esObjetoPlano(fila)) return fila;
  return new Proxy(fila as object, {
    get(obj, prop, recv) {
      const v = Reflect.get(obj, prop, recv);
      if (typeof v === 'string') return sinTildes(v);
      return esObjetoPlano(v) ? filaSinTildes(v) : v;
    },
  }) as T;
}

function incluye(valor: unknown, q: string): boolean {
  return valor != null && sinTildes(String(valor)).includes(q);
}

export function filterTableData<T>(
  data: T[] | undefined,
  query: string,
  filters: Record<string, string>,
  columns: Column<T>[]
): T[] {
  if (!data) return [];
  const trimmedQuery = sinTildes(query.trim());
  const activeEntries = Object.entries(filters).filter(([, val]) => val && val.trim());

  if (!trimmedQuery && activeEntries.length === 0) return data;

  return data.filter((row) => {
    const fila = filaSinTildes(row);
    if (trimmedQuery) {
      const matchesQuery = columns.some((col, idx) => {
        const colId = getColumnId(col, idx);
        if (col.accessor && incluye(row[col.accessor], trimmedQuery)) return true;
        if (col.filterFn) {
          return col.filterFn(fila, trimmedQuery);
        }
        return incluye((row as Record<string, any>)[colId], trimmedQuery);
      });
      if (!matchesQuery) return false;
    }

    for (const [colId, filterVal] of activeEntries) {
      const valTrimmed = sinTildes(filterVal.trim());
      const col = columns.find((c, idx) => getColumnId(c, idx) === colId);
      if (!col) continue;

      if (col.filterFn) {
        if (!col.filterFn(fila, valTrimmed)) return false;
      } else if (col.accessor) {
        if (!incluye(row[col.accessor], valTrimmed)) return false;
      } else if (!incluye((row as Record<string, any>)[colId], valTrimmed)) {
        return false;
      }
    }
    return true;
  });
}

export function sortTableData<T>(
  filteredData: T[],
  activeSort: { id: string; direction: 'asc' | 'desc' } | null,
  columns: Column<T>[],
  hasExternalSort: boolean
): T[] {
  if (hasExternalSort || !activeSort) return filteredData;
  const col = columns.find((c, idx) => getColumnId(c, idx) === activeSort.id);
  if (!col) return filteredData;

  return [...filteredData].sort((a, b) => {
    if (col.sortFn) {
      const res = col.sortFn(a, b);
      return activeSort.direction === 'asc' ? res : -res;
    }
    if (col.accessor) {
      const valA = a[col.accessor];
      const valB = b[col.accessor];
      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return activeSort.direction === 'asc' ? valA - valB : valB - valA;
      }
      const strA = String(valA);
      const strB = String(valB);
      const cmp = strA.localeCompare(strB, 'es', { sensitivity: 'base' });
      return activeSort.direction === 'asc' ? cmp : -cmp;
    }
    return 0;
  });
}

/**
 * Texto plano de lo que dibuja una celda (spans, divs, textos), sin renderizar.
 * Los componentes propios (p. ej. una foto) no aportan texto y se ignoran.
 */
export function textoDeNodo(nodo: React.ReactNode): string {
  if (nodo == null || typeof nodo === 'boolean') return '';
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo);
  if (Array.isArray(nodo)) {
    return nodo.map(textoDeNodo).filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }
  // Los botones son acciones, no datos ("Gestionar", "Ver"...)
  if (React.isValidElement(nodo) && nodo.type === 'button') return '';
  if (React.isValidElement(nodo) && typeof nodo.type === 'string') {
    return textoDeNodo((nodo.props as { children?: React.ReactNode }).children);
  }
  if (React.isValidElement(nodo) && nodo.type === React.Fragment) {
    return textoDeNodo((nodo.props as { children?: React.ReactNode }).children);
  }
  return '';
}

function celdaCsv(valor: string): string {
  // Punto y coma como separador (Excel en español); comillas solo si hacen falta
  return /[";\n\r]/.test(valor) ? `"${valor.replace(/"/g, '""')}"` : valor;
}

/** CSV (con BOM para que Excel lea las tildes) de las filas y columnas dadas. */
export function filasACsv<T>(filas: T[], columnas: Column<T>[]): string {
  const valores = columnas.map((col) =>
    filas.map((fila, i) => {
      const v = col.accessor ? fila[col.accessor] : undefined;
      // Números tal cual (sirven para sumar en Excel); lo demás, como se ve en pantalla
      if (typeof v === 'number') return String(v);
      if (col.cell) return textoDeNodo(col.cell(fila, i));
      return v == null ? '' : String(v);
    })
  );
  // Columnas sin ningún texto (p. ej. Acciones) no se exportan
  const usadas = columnas.map((_, c) => c).filter((c) => valores[c].some((v) => v !== ''));
  const encabezado = usadas.map((c) => {
    const h = columnas[c].header;
    return celdaCsv(typeof h === 'string' ? h : textoDeNodo(h));
  });
  const cuerpo = filas.map((_, f) => usadas.map((c) => celdaCsv(valores[c][f])).join(';'));
  return '﻿' + [encabezado.join(';'), ...cuerpo].join('\r\n');
}
