'use client';

import React, { useState, useEffect } from 'react';
import styles from './inspeccion-carroceria.module.css';
import {
  DanioCarroceria,
  VistaCarroceria,
  TIPOS_DANIO,
  VISTAS_CONFIG,
  serializarRegistroCarroceria,
} from './inspeccion-carroceria.types';
import { SiluetasVehiculo } from './SiluetasVehiculo';

interface InspeccionCarroceriaModalProps {
  isOpen: boolean;
  onClose: () => void;
  daniosIniciales?: DanioCarroceria[];
  textoInicial?: string;
  readOnly?: boolean;
  onGuardar?: (danios: DanioCarroceria[], textoSerializado: string) => void;
}

export const InspeccionCarroceriaModal: React.FC<InspeccionCarroceriaModalProps> = ({
  isOpen,
  onClose,
  daniosIniciales = [],
  textoInicial = '',
  readOnly = false,
  onGuardar,
}) => {
  const [vistaActual, setVistaActual] = useState<VistaCarroceria>('LADO_IZQUIERDO');
  const [danios, setDanios] = useState<DanioCarroceria[]>(daniosIniciales);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [notaAdicional, setNotaAdicional] = useState<string>(textoInicial);

  useEffect(() => {
    if (isOpen) {
      setDanios(daniosIniciales);
      setNotaAdicional(textoInicial);
      setSelectedPinId(null);
    }
  }, [isOpen, daniosIniciales, textoInicial]);

  useEffect(() => {
    if (selectedPinId) document.getElementById(`danio-${selectedPinId}`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedPinId]);

  if (!isOpen) return null;

  // Filtrar daños pertenecientes a la vista activa
  const daniosVistaActual = danios.filter((d) => d.vista === vistaActual);

  // Manejo de clic o toque en el lienzo para estampar un nuevo pin
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly) return;

    // Si hizo clic en un pin existente, no crear otro
    if ((e.target as HTMLElement).closest(`.${styles.pinMarker}`)) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;

    const nuevoPin: DanioCarroceria = {
      id: `pin_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      numero: danios.length + 1,
      vista: vistaActual,
      x: Math.max(3, Math.min(97, x)),
      y: Math.max(3, Math.min(97, y)),
      tipo: 'Rayón',
      descripcion: '',
    };

    setDanios((prev) => [...prev, nuevoPin]);
    setSelectedPinId(nuevoPin.id);
  };

  // Actualizar tipo o descripción del pin seleccionado
  const handleUpdatePin = (id: string, updates: Partial<DanioCarroceria>) => {
    setDanios((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates } : d))
    );
  };

  // Eliminar pin
  const handleDeletePin = (id: string) => {
    setDanios((prev) => {
      const filtrados = prev.filter((d) => d.id !== id);
      // Renumerar correlativamente
      return filtrados.map((d, index) => ({
        ...d,
        numero: index + 1,
      }));
    });
    if (selectedPinId === id) {
      setSelectedPinId(null);
    }
  };

  // Guardar y cerrar
  const handleGuardar = () => {
    const serializado = serializarRegistroCarroceria(danios, notaAdicional);
    if (onGuardar) {
      onGuardar(danios, serializado);
    }
    onClose();
  };

  return (
    <div className={styles.modalOverlay} onClick={(e) => e.stopPropagation()}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <div className={styles.headerTitleBox}>
            <div>
              <h3 className={styles.headerTitle}>
                {readOnly ? 'Daños de carrocería' : 'Inspección de carrocería'}
              </h3>
              <p className={styles.headerSubtitle}>
                {readOnly
                  ? 'Daños marcados al recibir el vehículo.'
                  : 'Haz clic sobre el vehículo para marcar un daño.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Cerrar"
          >
            ✕
          </button>
        </div>

        {/* Selector de Perspectiva / Vistas */}
        <div className={styles.tabsContainer} role="tablist" aria-label="Vista del vehículo">
          {(Object.keys(VISTAS_CONFIG) as VistaCarroceria[]).map((v) => {
            const count = danios.filter((d) => d.vista === v).length;
            const isActive = vistaActual === v;
            return (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ''}`}
                onClick={() => {
                  setVistaActual(v);
                  setSelectedPinId(null);
                }}
              >
                <span>{VISTAS_CONFIG[v].shortLabel}</span>
                {count > 0 && <span className={styles.tabBadgeCount}>{count}</span>}
              </button>
            );
          })}
        </div>

        {/* Cuerpo Principal (Lienzo interactivo + Panel de detalle) */}
        <div className={styles.modalBody}>
          {/* Columna Izquierda: Lienzo Interactivo */}
          <div className={styles.canvasColumn}>
            <div className={styles.vehicleCanvasContainer}>
              <div
                className={styles.blueprintCard}
                style={{ aspectRatio: VISTAS_CONFIG[vistaActual].aspectRatio }}
                onClick={handleCanvasClick}
                title={readOnly ? undefined : 'Haz clic en el vehículo para fijar un detalle'}
              >
                <SiluetasVehiculo vista={vistaActual} />

                {/* Pines estampados en esta vista */}
                {daniosVistaActual.map((pin) => {
                  const isActive = pin.id === selectedPinId;
                  return (
                    <div
                      key={pin.id}
                      className={`${styles.pinMarker} ${isActive ? styles.pinMarkerActive : ''}`}
                      style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPinId(pin.id);
                      }}
                      title={`Punto #${pin.numero}: ${pin.tipo} ${pin.descripcion ? `(${pin.descripcion})` : ''}`}
                    >
                      {pin.numero}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Columna derecha: lista de daños; el daño elegido se edita en su propia fila */}
          <div className={styles.sidebarColumn}>
            <div className={styles.damageListTitle}>
              <span>Daños ({danios.length})</span>
              {danios.length > 0 && !readOnly && (
                <button
                  type="button"
                  className={styles.botonQuitarTodos}
                  onClick={() => {
                    setDanios([]);
                    setSelectedPinId(null);
                  }}
                >
                  Quitar todos
                </button>
              )}
            </div>

            {danios.length === 0 ? (
              <p className={styles.emptyStateList}>
                {readOnly
                  ? 'No se registraron daños en la carrocería.'
                  : 'Todavía no hay daños. Haz clic en el vehículo donde veas uno y aparecerá aquí.'}
              </p>
            ) : (
              <ol className={styles.damageItemsList}>
                {danios.map((d) => {
                  const isActive = d.id === selectedPinId;
                  return (
                    <li
                      key={d.id}
                      id={`danio-${d.id}`}
                      className={`${styles.damageItemRow} ${isActive ? styles.damageItemRowActive : ''}`}
                    >
                      <button
                        type="button"
                        className={styles.damageItemMain}
                        aria-expanded={readOnly ? undefined : isActive}
                        onClick={() => {
                          setVistaActual(d.vista);
                          setSelectedPinId(isActive && !readOnly ? null : d.id);
                        }}
                      >
                        <span className={styles.pinMiniBadge}>{d.numero}</span>
                        <span className={styles.damageItemInfo}>
                          <span className={styles.damageItemText}>
                            {TIPOS_DANIO.find((t) => t.id === d.tipo)?.label || d.tipo}
                          </span>
                          <span className={styles.damageItemVista}>{VISTAS_CONFIG[d.vista].label}</span>
                          {d.descripcion && !isActive && (
                            <span className={styles.damageItemNota}>{d.descripcion}</span>
                          )}
                        </span>
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          className={styles.btnQuitarFila}
                          onClick={() => handleDeletePin(d.id)}
                          aria-label={`Quitar daño ${d.numero}`}
                          title="Quitar"
                        >
                          ✕
                        </button>
                      )}

                      {isActive && !readOnly && (
                        <div className={styles.editorDanio}>
                          <div>
                            <span className={styles.rotulo}>Tipo de daño</span>
                            <div className={styles.damageChipsGroup}>
                              {TIPOS_DANIO.map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  aria-pressed={d.tipo === t.id}
                                  className={`${styles.damageChip} ${d.tipo === t.id ? styles.damageChipActive : ''}`}
                                  onClick={() => handleUpdatePin(d.id, { tipo: t.id })}
                                >
                                  {t.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <label className={styles.rotulo} htmlFor="insp-observacion">Observación (opcional)</label>
                            <input
                              id="insp-observacion"
                              type="text"
                              className={styles.pinDescInput}
                              placeholder="Ej: raya profunda en la puerta"
                              value={d.descripcion}
                              onChange={(e) => handleUpdatePin(d.id, { descripcion: e.target.value })}
                            />
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </div>

        {/* Footer del Modal */}
        <div className={styles.modalFooter}>
          <div className={styles.footerActions}>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={onClose}
            >
              {readOnly ? 'Cerrar' : 'Cancelar'}
            </button>
            {!readOnly && (
              <button
                type="button"
                className={styles.btnPrimary}
                onClick={handleGuardar}
              >
                Guardar inspección
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
