'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from '../page.module.css';
import d from './dashboard.module.css';
import { useDashboard } from './DashboardContext';
import {
  useDashboardMetricas,
  descargarInformeDashboardPdf,
} from '../../hooks/dashboard/useDashboardMetricas';
import { useRepuestos } from '../../hooks/repuestos/useRepuestos';
import Skeleton from '../components/Skeleton';

// Etapas de una OT, en orden. La clase de color vive en dashboard.module.css
const ETAPAS = [
  { key: 'RECIBIDO', label: 'Recibido' },
  { key: 'DIAGNOSTICO', label: 'Diagnóstico' },
  { key: 'COTIZACION', label: 'Cotización' },
  { key: 'APROBADO', label: 'Aprobado' },
  { key: 'EN_REPARACION', label: 'En reparación' },
  { key: 'CONTROL_CALIDAD', label: 'Control de calidad' },
  { key: 'ENTREGADO', label: 'Entregado' },
];
const NOMBRE_ETAPA: Record<string, string> = Object.fromEntries(ETAPAS.map((e) => [e.key, e.label]));

export default function DashboardPage() {
  const router = useRouter();
  const { userRole } = useDashboard();

  // Filtros de fecha (SCRUM-38)
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaFin, setFechaFin] = useState<string>('');
  const [descargandoPdf, setDescargandoPdf] = useState(false);

  const { data: metricas, isLoading, isFetching } = useDashboardMetricas({
    fechaInicio: fechaInicio || undefined,
    fechaFin: fechaFin || undefined,
  });

  // Inventario en vivo (aprovecha la cache de TanStack Query sin peticiones adicionales)
  const { data: inventarioData, isLoading: cargandoInventario } = useRepuestos();
  const itemsInventario = inventarioData?.items || [];
  const totalRepuestos = itemsInventario.filter((i) => i.tipo !== 'INSUMO').length;
  const totalInsumos = itemsInventario.filter((i) => i.tipo === 'INSUMO').length;
  const totalCriticos = itemsInventario.filter((i) => i.stock <= (i.stockMinimo ?? 5)).length;

  const finanzas = metricas?.finanzas;
  const operaciones = metricas?.operaciones;
  const rankingRepuestos = metricas?.rankingRepuestos || [];
  const productividadMecanicos = metricas?.productividadMecanicos || [];

  // Mientras cargan las métricas se muestra un skeleton en vez de ceros que parecen datos reales
  const metrica = (contenido: React.ReactNode, ancho = 56, alto = 16) =>
    isLoading ? <Skeleton width={ancho} height={alto} /> : contenido;
  const metricaInventario = (contenido: React.ReactNode, ancho = 72, alto = 16) =>
    cargandoInventario ? <Skeleton width={ancho} height={alto} /> : contenido;

  async function handleDescargarInforme() {
    try {
      setDescargandoPdf(true);
      await descargarInformeDashboardPdf({
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
      });
    } catch (err: any) {
      alert(`Error al descargar el informe: ${err?.message || 'Error del servidor'}`);
    } finally {
      setDescargandoPdf(false);
    }
  }

  function formatearMoneda(val: number) {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      maximumFractionDigits: 0,
    }).format(val || 0);
  }

  const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

  return (
    <>
      {/* Encabezado y filtro de fechas (SCRUM-38) */}
      <header className={d.encabezado}>
        <div>
          <h1 className={d.pagina}>Dashboard</h1>
          <p className={d.bajada}>
            Resumen del taller{fechaInicio || fechaFin ? ' en el período seleccionado' : ''}.
            {isFetching && !isLoading && <span className={d.actualizando}> Actualizando…</span>}
          </p>
        </div>

        <div className={d.filtros}>
          <div className={styles.dateFieldWrapper}>
            <label htmlFor="fechaInicio">Desde</label>
            <input
              id="fechaInicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className={styles.dateInput}
            />
          </div>
          <div className={styles.dateFieldWrapper}>
            <label htmlFor="fechaFin">Hasta</label>
            <input
              id="fechaFin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className={styles.dateInput}
            />
          </div>
          {(fechaInicio || fechaFin) && (
            <button
              type="button"
              className={d.botonTexto}
              onClick={() => {
                setFechaInicio('');
                setFechaFin('');
              }}
            >
              Quitar filtro
            </button>
          )}

          {userRole === 'ADMINISTRADOR' && (
            <button
              type="button"
              className={d.botonPrincipal}
              onClick={handleDescargarInforme}
              disabled={descargandoPdf || isLoading}
              title="Descarga el informe del período filtrado en PDF"
            >
              {descargandoPdf ? 'Generando PDF…' : 'Exportar informe PDF'}
            </button>
          )}
        </div>
      </header>

      {/* Resumen: 4 indicadores en una sola banda (SCRUM-35) */}
      <section className={d.resumen} aria-label="Resumen del taller">
        {userRole === 'ADMINISTRADOR' && (finanzas || isLoading) ? (
          <div className={d.indicador}>
            <p className={d.indicadorNombre}>Ganancia bruta</p>
            <p className={d.indicadorValor}>{metrica(formatearMoneda(finanzas?.gananciaBruta ?? 0), 140, 34)}</p>
            <p className={d.indicadorDetalle}>Facturado {metrica(formatearMoneda(finanzas?.totalFacturado ?? 0), 80, 14)}</p>
            <p className={d.indicadorDetalle}>Margen promedio {metrica(`${finanzas?.margenPromedio ?? 0}%`, 36, 14)}</p>
            <Link href="/cotizaciones" className={d.enlace}>
              Ver cotizaciones{finanzas ? ` (${finanzas.cotizacionesAprobadas})` : ''}
            </Link>
          </div>
        ) : (
          <div className={d.indicador}>
            <p className={d.indicadorNombre}>Horas trabajadas</p>
            <p className={d.indicadorValor}>{metrica(`${operaciones?.horasInvertidasTotal || 0} h`, 80, 34)}</p>
            <p className={d.indicadorDetalle}>Horas hombre registradas en las órdenes.</p>
            <Link href="/ordenes" className={d.enlace}>
              Ver órdenes
            </Link>
          </div>
        )}

        <div className={d.indicador}>
          <p className={d.indicadorNombre}>Entregas a tiempo</p>
          <p className={d.indicadorValor}>{metrica(`${operaciones?.porcentajeATiempo ?? 100}%`, 70, 34)}</p>
          <p className={d.indicadorDetalle}>
            {metrica(plural(operaciones?.otCompletadasTotal || 0, 'orden entregada', 'órdenes entregadas'), 110, 14)}
          </p>
          <p className={d.indicadorDetalle}>{metrica(`${operaciones?.horasInvertidasTotal || 0} h invertidas`, 80, 14)}</p>
          <Link href="/ordenes" className={d.enlace}>
            Ir a órdenes
          </Link>
        </div>

        <div className={d.indicador}>
          <p className={d.indicadorNombre}>Órdenes en curso</p>
          <p className={d.indicadorValor}>{metrica(operaciones?.ordenesEnProceso || 0, 40, 34)}</p>
          <p className={d.indicadorDetalle}>{metrica(`${operaciones?.totalOT || 0} registradas en total`, 110, 14)}</p>
          <Link href="/ordenes" className={d.enlace}>
            Gestionar órdenes
          </Link>
        </div>

        <div className={d.indicador}>
          <p className={d.indicadorNombre}>Inventario</p>
          <p className={`${d.indicadorValor} ${!cargandoInventario && totalCriticos > 0 ? d.valorAlerta : ''}`}>
            {metricaInventario(totalCriticos > 0 ? plural(totalCriticos, 'en alerta', 'en alerta') : 'Sin alertas', 110, 34)}
          </p>
          <p className={d.indicadorDetalle}>
            {metricaInventario(
              `${plural(totalRepuestos, 'repuesto', 'repuestos')} y ${plural(totalInsumos, 'insumo', 'insumos')}`,
              120,
              14,
            )}
          </p>
          <div className={d.enlaces}>
            <Link href="/inventario?tipo=TODOS" className={d.enlace}>
              Ver inventario
            </Link>
            <Link href="/inventario?tipo=REPUESTO" className={d.enlaceSuave}>
              Repuestos
            </Link>
            <Link href="/inventario?tipo=INSUMO" className={d.enlaceSuave}>
              Insumos
            </Link>
          </div>
        </div>
      </section>

      {/* Órdenes por etapa (pipeline) */}
      <section className={d.panel}>
        <div className={d.panelCabecera}>
          <h2 className={d.seccion}>Órdenes por etapa</h2>
          <Link href="/ordenes" className={d.enlace}>
            Ver tablero
          </Link>
        </div>
        <ol className={d.etapas}>
          {ETAPAS.map((step) => {
            const count = operaciones?.pipelineEstados?.[step.key] ?? 0;
            return (
              <li key={step.key}>
                <Link
                  href={`/ordenes?estado=${step.key}`}
                  className={`${d.etapa} ${!isLoading && count === 0 ? d.etapaVacia : ''}`}
                >
                  <span className={d.etapaCuenta}>{isLoading ? <Skeleton width={22} height={24} /> : count}</span>
                  <span className={d.etapaNombre}>{step.label}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Últimas órdenes */}
      <section className={d.panel}>
        <div className={d.panelCabecera}>
          <h2 className={d.seccion}>Órdenes recientes</h2>
          <Link href="/ordenes" className={d.enlace}>
            Ver todas
          </Link>
        </div>

        {isLoading ? (
          <div className={d.cargando} aria-busy="true">
            {[0, 1, 2].map((n) => (
              <Skeleton key={n} height={18} />
            ))}
          </div>
        ) : !metricas?.ultimasOrdenes || metricas.ultimasOrdenes.length === 0 ? (
          <p className={d.vacio}>Todavía no hay órdenes. Crea la primera desde Órdenes de trabajo.</p>
        ) : (
          <div className={styles.recentTableWrapper}>
            <table className={styles.recentTable}>
              <thead>
                <tr>
                  <th>Patente</th>
                  <th>Vehículo</th>
                  <th>Cliente</th>
                  <th>Mecánico</th>
                  <th>Falla</th>
                  <th>Etapa</th>
                </tr>
              </thead>
              <tbody>
                {metricas.ultimasOrdenes.map((ot) => (
                  <tr
                    key={ot.id}
                    className={styles.clickableRow}
                    onClick={() => router.push(`/ordenes?id=${ot.id.slice(0, 8)}`)}
                    title={`Ver detalles de orden #${ot.id.slice(0, 8).toUpperCase()}`}
                  >
                    <td>
                      <span className={styles.plateBadge}>{ot.vehiculo?.patente || 'S/P'}</span>
                    </td>
                    <td>
                      {ot.vehiculo?.marca} {ot.vehiculo?.modelo}
                    </td>
                    <td>{ot.vehiculo?.cliente?.nombre || 'Particular'}</td>
                    <td>{ot.mecanico?.nombre || 'Sin asignar'}</td>
                    <td className={d.celdaFalla}>{ot.fallaReportada}</td>
                    <td>
                      <span className={`${d.estado} ${d[`estado_${ot.estado}`] || ''}`}>
                        {NOMBRE_ETAPA[ot.estado] || ot.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Repuestos más usados y productividad por mecánico (SCRUM-36 y SCRUM-37) */}
      <section className={d.dosColumnas}>
        <div className={d.panel}>
          <div className={d.panelCabecera}>
            <h2 className={d.seccion}>Repuestos e insumos más usados</h2>
            <Link href="/inventario?tipo=TODOS" className={d.enlace}>
              Ver inventario
            </Link>
          </div>

          {isLoading ? (
            <div className={d.cargando} aria-busy="true">
              {[0, 1, 2].map((n) => (
                <Skeleton key={n} height={18} />
              ))}
            </div>
          ) : rankingRepuestos.length === 0 ? (
            <p className={d.vacio}>No se usaron repuestos ni insumos en este período.</p>
          ) : (
            <ol className={d.ranking}>
              {rankingRepuestos.map((item, index) => (
                <li key={item.id}>
                  <Link
                    href={`/inventario?tipo=TODOS&search=${encodeURIComponent(item.codigo || item.nombre)}`}
                    className={d.rankingFila}
                    title={`Ver ${item.tipo === 'INSUMO' ? 'insumo' : 'repuesto'} ${item.nombre} (${item.codigo}) en Inventario`}
                  >
                    <span className={d.rankingPuesto}>{index + 1}</span>
                    <span className={d.rankingNombre}>
                      {item.nombre}
                      <span className={d.rankingMeta}>
                        <span
                          className={`${styles.itemTypeBadge} ${
                            item.tipo === 'INSUMO' ? styles.badgeInsumo : styles.badgeRepuesto
                          }`}
                        >
                          {item.tipo === 'INSUMO' ? 'Insumo' : 'Repuesto'}
                        </span>
                        Código {item.codigo}
                      </span>
                    </span>
                    <span className={d.rankingCifras}>
                      <strong>{item.cantidad} un.</strong>
                      {userRole === 'ADMINISTRADOR' && <span>{formatearMoneda(item.totalGenerado)}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className={d.panel}>
          <div className={d.panelCabecera}>
            <h2 className={d.seccion}>Productividad por mecánico</h2>
          </div>

          {isLoading ? (
            <div className={d.cargando} aria-busy="true">
              {[0, 1, 2].map((n) => (
                <Skeleton key={n} height={18} />
              ))}
            </div>
          ) : productividadMecanicos.length === 0 ? (
            <p className={d.vacio}>
              {userRole === 'MECANICO'
                ? 'Este panel muestra la carga de cada mecánico del taller.'
                : 'Ningún mecánico tiene órdenes en este período.'}
            </p>
          ) : (
            <ul className={d.mecanicos}>
              {productividadMecanicos.map((mec) => (
                <li key={mec.id} className={d.mecanico}>
                  <div className={d.mecanicoFila}>
                    <span className={d.mecanicoNombre}>{mec.nombre}</span>
                    <span className={d.mecanicoTasa}>{mec.eficiencia}% de cierre</span>
                  </div>
                  <div
                    className={d.barra}
                    role="progressbar"
                    aria-valuenow={Math.min(mec.eficiencia, 100)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Tasa de cierre de ${mec.nombre}`}
                  >
                    <div className={d.barraRelleno} style={{ width: `${Math.min(mec.eficiencia, 100)}%` }} />
                  </div>
                  <div className={d.mecanicoFila}>
                    <span className={d.mecanicoMeta}>
                      {mec.finalizadas} finalizadas, {mec.enCurso} en curso
                    </span>
                    <span className={d.mecanicoMeta}>{mec.horasHombre} h hombre</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
