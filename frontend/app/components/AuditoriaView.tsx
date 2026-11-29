'use client';

import { useState } from 'react';
import styles from './auditoria.module.css';
import DataTable from './DataTable';
import { useAuditoria, RegistroAuditoria } from '../../hooks/usuarios/useUsuarios';
import { NOMBRE_ACCION, NOMBRE_MODULO, NOMBRE_CODIGO, detalleLegible } from '../../lib/auditoria';

interface Props {
  userRole: 'ADMINISTRADOR' | 'RECEPCIONISTA' | 'MECANICO';
}

export default function AuditoriaView({ userRole }: Props) {
  const [sortAuditoria, setSortAuditoria] = useState<{ id: string; direction: 'asc' | 'desc' }>({
    id: 'creadoEn',
    direction: 'desc',
  });

  const {
    data: auditorias = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAuditoria({
    sortBy: sortAuditoria.id,
    sortOrder: sortAuditoria.direction,
  });

  if (userRole !== 'ADMINISTRADOR') {
    return (
      <div className={styles.emptyState}>
        <h3>Acceso restringido</h3>
        <p>Solo un administrador puede revisar la auditoría.</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerSection}>
        <div>
          <h2 className={styles.headerTitle}>Auditoría</h2>
          <p className={styles.headerSubtitle}>
            Registro de cambios sensibles: usuarios, precios, stock, cotizaciones y eliminaciones.
            {isFetching && !isLoading && <span className={styles.actualizando}> Actualizando…</span>}
          </p>
        </div>
      </div>

      <DataTable<RegistroAuditoria>
        data={auditorias}
        keyExtractor={(a) => a.id}
        storageKey="auditoria-table-layout"
        searchPlaceholder="Buscar por acción, persona o detalle..."
        sort={sortAuditoria}
        onSortChange={setSortAuditoria}
        loading={isLoading}
        loadingMessage="Cargando registros…"
        error={isError ? error : null}
        errorMessage={`No se pudo cargar la auditoría: ${(error as any)?.message || 'error de conexión'}`}
        onRetry={() => refetch()}
        emptyMessage="Aún no hay registros."
        renderCard={(a) => (
          <div key={a.id} className={styles.tarjeta}>
            <div className={styles.tarjetaFila}>
              <span className={`${styles.accion} ${a.accion.startsWith('ELIMINACION') ? styles.accionEliminacion : ''}`}>
                {NOMBRE_ACCION[a.accion] || a.accion}
              </span>
              <span className={styles.fechaHora}>
                {new Date(a.creadoEn).toLocaleString('es-CL', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            <p className={styles.auditDetailsText}>{a.detalles ? detalleLegible(a.detalles) : 'Sin detalle'}</p>
            <span className={styles.celdaSecundaria}>
              {a.usuario ? a.usuario.nombre : 'Sistema'} en {NOMBRE_MODULO[a.entidad] || a.entidad}
            </span>
          </div>
        )}
        columns={[
          {
            id: 'creadoEn',
            accessor: 'creadoEn',
            header: 'Fecha',
            cell: (a) => {
              const f = new Date(a.creadoEn);
              return (
                <div className={styles.fecha}>
                  <span className={styles.fechaDia}>
                    {f.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                  <span className={styles.fechaHora}>
                    {f.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              );
            },
          },
          {
            id: 'accion',
            accessor: 'accion',
            header: 'Acción',
            cell: (a) => (
              <span
                className={`${styles.accion} ${a.accion.startsWith('ELIMINACION') ? styles.accionEliminacion : ''}`}
              >
                {NOMBRE_ACCION[a.accion] || a.accion}
              </span>
            ),
            filterFn: (a, q) => `${a.accion} ${NOMBRE_ACCION[a.accion] || ''}`.toLowerCase().includes(q),
          },
          {
            header: 'Persona',
            sortable: false,
            cell: (a) => (
              <div>
                <span className={styles.celdaPrincipal}>{a.usuario ? a.usuario.nombre : 'Sistema'}</span>
                {a.usuario && (
                  <span className={styles.celdaSecundaria}>{NOMBRE_CODIGO[a.usuario.rol] || a.usuario.rol}</span>
                )}
              </div>
            ),
            filterFn: (a, q) => `${a.usuario?.nombre || 'sistema'}`.toLowerCase().includes(q),
          },
          {
            id: 'entidad',
            accessor: 'entidad',
            header: 'Módulo',
            cell: (a) => <span className={styles.modulo}>{NOMBRE_MODULO[a.entidad] || a.entidad}</span>,
          },
          {
            header: 'Detalle',
            cell: (a) => (
              <span className={styles.auditDetailsText}>
                {a.detalles ? detalleLegible(a.detalles) : 'Sin detalle'}
              </span>
            ),
            filterFn: (a, q) => (a.detalles || '').toLowerCase().includes(q),
          },
        ]}
      />
    </div>
  );
}
