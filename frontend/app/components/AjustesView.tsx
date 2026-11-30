'use client';

import React, { useState, useEffect } from 'react';
import styles from './ajustes.module.css';
import {
  useConfiguracionTaller,
  useActualizarConfiguracionTaller,
  ActualizarConfiguracionPayload,
} from '../../hooks/ajustes/useAjustes';

export default function AjustesView() {
  const { data: config, isLoading, isFetching, isError, error } = useConfiguracionTaller();
  const actualizarMutation = useActualizarConfiguracionTaller();

  // Estado del formulario
  const [nombreComercial, setNombreComercial] = useState('');
  const [rut, setRut] = useState('');
  const [direccion, setDireccion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [ivaPorDefecto, setIvaPorDefecto] = useState<number>(19);
  const [validezDiasPorDefecto, setValidezDiasPorDefecto] = useState<number>(15);

  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Sincronizar formulario con datos de la BD al cargar
  useEffect(() => {
    if (config) {
      setNombreComercial(config.nombreComercial || '');
      setRut(config.rut || '');
      setDireccion(config.direccion || '');
      setTelefono(config.telefono || '');
      setEmail(config.email || '');
      setLogoUrl(config.logoUrl || '');
      setIvaPorDefecto(config.ivaPorDefecto ?? 19);
      setValidezDiasPorDefecto(config.validezDiasPorDefecto ?? 15);
    }
  }, [config]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackSuccess(null);
    setFeedbackError(null);

    if (!nombreComercial.trim()) {
      setFeedbackError('Falta el nombre del taller.');
      return;
    }

    if (!rut.trim()) {
      setFeedbackError('Falta el RUT del taller.');
      return;
    }

    const payload: ActualizarConfiguracionPayload = {
      nombreComercial: nombreComercial.trim(),
      rut: rut.trim(),
      direccion: direccion.trim() || undefined,
      telefono: telefono.trim() || undefined,
      email: email.trim() || undefined,
      logoUrl: logoUrl.trim() || undefined,
      ivaPorDefecto: Number(ivaPorDefecto),
      validezDiasPorDefecto: Math.round(Number(validezDiasPorDefecto)),
    };

    try {
      await actualizarMutation.mutateAsync(payload);
      setFeedbackSuccess('Ajustes guardados. Las próximas cotizaciones usarán estos datos.');
      setTimeout(() => setFeedbackSuccess(null), 5000);
    } catch (err: any) {
      setFeedbackError(err.message || 'No se pudieron guardar los ajustes.');
    }
  };

  const encabezado = (
    <div className={styles.headerSection}>
      <div>
        <h2 className={styles.headerTitle}>Ajustes del taller</h2>
        <p className={styles.headerSubtitle}>
          Datos que aparecen en las cotizaciones y en sus PDF.
          {isFetching && !isLoading && <span className={styles.actualizando}> Actualizando…</span>}
        </p>
      </div>
    </div>
  );

  if (isLoading) {
    return (
      <div className={styles.container}>
        {encabezado}
        <div className={styles.settingsCard}>
          <p className={styles.estadoCarga}>Cargando ajustes…</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.container}>
        {encabezado}
        <div className={styles.alertError} role="alert">
          <span>{error?.message || 'No se pudieron cargar los ajustes del taller.'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {encabezado}

      <form onSubmit={handleSubmit} className={styles.settingsCard}>
        {/* Sección 1: datos del taller */}
        <section className={styles.seccion} aria-labelledby="ajustes-taller">
          <div className={styles.seccionTexto}>
            <h3 id="ajustes-taller" className={styles.seccionNombre}>Datos del taller</h3>
            <p className={styles.seccionAyuda}>
              Van en el encabezado de cada cotización. El nombre y el RUT son obligatorios.
            </p>
          </div>

          <div className={styles.campos}>
            <div className={styles.gridTwo}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-nombre">
                  Nombre o razón social <span className={styles.labelRequired}>*</span>
                </label>
                <input
                  id="aj-nombre"
                  type="text"
                  required
                  className={styles.input}
                  placeholder="Ej: Taller Mecánico San Cristóbal"
                  value={nombreComercial}
                  onChange={(e) => setNombreComercial(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-rut">
                  RUT <span className={styles.labelRequired}>*</span>
                </label>
                <input
                  id="aj-rut"
                  type="text"
                  required
                  className={styles.input}
                  placeholder="Ej: 76.123.456-7"
                  value={rut}
                  onChange={(e) => setRut(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="aj-direccion">Dirección</label>
              <input
                id="aj-direccion"
                type="text"
                className={styles.input}
                placeholder="Ej: Av. Vicuña Mackenna 4560, Macul"
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
              />
            </div>

            <div className={styles.gridTwo}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-telefono">Teléfono</label>
                <input
                  id="aj-telefono"
                  type="text"
                  className={styles.input}
                  placeholder="Ej: +56 9 8765 4321"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-email">Correo</label>
                <input
                  id="aj-email"
                  type="email"
                  className={styles.input}
                  placeholder="contacto@taller.cl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label} htmlFor="aj-logo">Logo (dirección web de la imagen)</label>
              <input
                id="aj-logo"
                type="url"
                className={styles.input}
                placeholder="https://ejemplo.com/logo.png"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
              />
              <span className={styles.helperText}>Opcional. Imagen PNG o JPG en una dirección pública. Aparece en el PDF de las cotizaciones.</span>
            </div>
          </div>
        </section>

        {/* Sección 2: valores por defecto de cotizaciones */}
        <section className={styles.seccion} aria-labelledby="ajustes-cotizaciones">
          <div className={styles.seccionTexto}>
            <h3 id="ajustes-cotizaciones" className={styles.seccionNombre}>Cotizaciones nuevas</h3>
            <p className={styles.seccionAyuda}>
              Valores con que parte cada cotización. Se pueden cambiar en cada una.
            </p>
          </div>

          <div className={styles.campos}>
            <div className={styles.gridTwo}>
              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-iva">
                  IVA (%) <span className={styles.labelRequired}>*</span>
                </label>
                <input
                  id="aj-iva"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  required
                  className={styles.input}
                  value={ivaPorDefecto}
                  onChange={(e) => setIvaPorDefecto(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className={styles.formGroup}>
                <label className={styles.label} htmlFor="aj-validez">
                  Validez (días) <span className={styles.labelRequired}>*</span>
                </label>
                <input
                  id="aj-validez"
                  type="number"
                  min="1"
                  max="365"
                  step="1"
                  required
                  className={styles.input}
                  value={validezDiasPorDefecto}
                  onChange={(e) => setValidezDiasPorDefecto(parseInt(e.target.value, 10) || 1)}
                />
                <span className={styles.helperText}>Días antes de que la cotización venza.</span>
              </div>
            </div>
          </div>
        </section>

        <div className={styles.cardFooter}>
          <div className={styles.avisos} aria-live="polite">
            {feedbackSuccess && <span className={styles.avisoOk}>{feedbackSuccess}</span>}
            {feedbackError && <span className={styles.avisoError} role="alert">{feedbackError}</span>}
          </div>
          <button type="submit" className={styles.btnSave} disabled={actualizarMutation.isPending}>
            {actualizarMutation.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </div>
      </form>
    </div>
  );
}
