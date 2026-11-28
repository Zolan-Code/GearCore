'use client';

import { useState } from 'react';
import { fetchWithAuth } from '../../lib/api';
import { guardarToken } from '../../lib/sesion';
import styles from './login.module.css';

// Etapas reales de una orden de trabajo (enum EstadoOT del backend)
const ETAPAS_OT = [
  'Recibido',
  'Diagnóstico',
  'Cotización',
  'Aprobado',
  'En reparación',
  'Control de calidad',
  'Entregado',
];

// Cuentas de prueba (seed del backend: npm run seed:users)
const CUENTAS_PRUEBA = [
  { rol: 'Administrador', email: 'admin@gearcore.cl' },
  { rol: 'Asesor de servicios', email: 'recepcion@gearcore.cl' },
  { rol: 'Mecánico', email: 'mecanico@gearcore.cl' },
];
const CLAVE_PRUEBA = 'Password123!';

export default function LoginPage() {
  const [view, setView] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const { token } = await fetchWithAuth<{ token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      guardarToken(token);

      setSuccess('Sesión iniciada. Cargando el panel…');
      window.location.href = '/';
    } catch (err: any) {
      setError(err?.message || 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  }

  function cambiarVista(vista: 'login' | 'reset') {
    setError(null);
    setSuccess(null);
    setView(vista);
  }

  return (
    <main className={styles.pantalla}>
      <aside className={styles.panel}>
        <div className={styles.marca}>
          <img src="/icons/icon-192.png" alt="" width={40} height={40} />
          <span className={styles.marcaNombre}>GearCore</span>
        </div>

        <div className={styles.flujo}>
          <p className={styles.flujoIntro}>
            Cada orden de trabajo, desde la recepción del vehículo hasta su entrega.
          </p>
          <ol className={styles.etapas}>
            {ETAPAS_OT.map((etapa) => (
              <li key={etapa}>{etapa}</li>
            ))}
          </ol>
        </div>

        <p className={styles.panelPie}>Inventario, cotizaciones y clientes en el mismo sistema.</p>
      </aside>

      <section className={styles.acceso} aria-labelledby="encabezado-login">
        <div className={styles.contenido}>
          {view === 'login' ? (
            <>
              <h1 id="encabezado-login" className={styles.encabezado}>
                Iniciar sesión
              </h1>
              <p className={styles.bajada}>Usa el correo y la contraseña que te asignó el taller.</p>

              <form onSubmit={handleLoginSubmit} className={styles.formulario}>
                <div className={styles.campo}>
                  <label htmlFor="login-correo" className={styles.rotulo}>
                    Correo
                  </label>
                  <input
                    id="login-correo"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={styles.entrada}
                    required
                  />
                </div>

                <div className={styles.campo}>
                  <div className={styles.rotuloFila}>
                    <label htmlFor="login-clave" className={styles.rotulo}>
                      Contraseña
                    </label>
                    <button type="button" onClick={() => cambiarVista('reset')} className={styles.enlace}>
                      ¿La olvidaste?
                    </button>
                  </div>
                  <div className={styles.conBoton}>
                    <input
                      id="login-clave"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={styles.entrada}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={styles.botonMostrar}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className={styles.aviso} role="alert">
                    {error}
                  </p>
                )}
                {success && (
                  <p className={styles.avisoOk} role="status">
                    {success}
                  </p>
                )}

                <button type="submit" disabled={loading} className={styles.botonPrincipal}>
                  {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
                </button>
              </form>

              <div className={styles.pruebas}>
                <p className={styles.pruebasTexto}>
                  Cuentas de prueba (clave {CLAVE_PRUEBA}). Selecciona una para completar el formulario.
                </p>
                <div className={styles.pruebasLista}>
                  {CUENTAS_PRUEBA.map((c) => (
                    <button
                      key={c.email}
                      type="button"
                      className={styles.cuenta}
                      aria-label={`Usar cuenta de prueba: ${c.rol}, ${c.email}`}
                      onClick={() => {
                        setEmail(c.email);
                        setPassword(CLAVE_PRUEBA);
                      }}
                    >
                      <span className={styles.cuentaRol}>{c.rol}</span>
                      <span className={styles.cuentaCorreo}>{c.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <h1 id="encabezado-login" className={styles.encabezado}>
                Recuperar contraseña
              </h1>
              <p className={styles.bajada}>
                Pide al administrador del taller que la restablezca desde «Usuarios y Roles». Te
                entregará una contraseña temporal que luego puedes cambiar en «Mi Perfil».
              </p>
              <button type="button" onClick={() => cambiarVista('login')} className={styles.botonPrincipal}>
                Volver a iniciar sesión
              </button>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
