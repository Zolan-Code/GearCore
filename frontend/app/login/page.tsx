'use client';

import { useState } from 'react';
import { fetchWithAuth } from '../../lib/api';
import { guardarToken } from '../../lib/sesion';
import styles from './login.module.css';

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
  // Cada error alterna el nombre de la animación para que la etiqueta vuelva a balancearse
  const [balanceos, setBalanceos] = useState(0);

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

      setSuccess('Sesión iniciada. Abriendo el taller…');
      window.location.href = '/';
    } catch (err: any) {
      setError(err?.message || 'No se pudo iniciar sesión. Revisa tu conexión e inténtalo de nuevo.');
      setBalanceos((n) => n + 1);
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
    <main className={styles.tablero}>
      <header className={styles.marca}>
        <img src="/icons/icon-192.png" alt="" width={44} height={44} className={styles.marcaLogo} />
        <div>
          <p className={styles.marcaNombre}>GearCore</p>
          <p className={styles.marcaLema}>Órdenes de trabajo, inventario y cotizaciones de tu taller.</p>
        </div>
      </header>

      <div className={styles.colgador}>
        <section
          className={`${styles.etiqueta} ${balanceos % 2 ? styles.balanceoB : styles.balanceoA}`}
          aria-labelledby="encabezado-login"
        >
          <span className={styles.ojal} aria-hidden="true" />

          {view === 'login' ? (
            <>
              <h1 id="encabezado-login" className={styles.encabezado}>
                Iniciar sesión
              </h1>

              <form onSubmit={handleLoginSubmit} className={styles.formulario}>
                <div className={styles.campo}>
                  <label htmlFor="login-correo" className={styles.rotulo}>Correo</label>
                  <input
                    id="login-correo"
                    type="email"
                    autoComplete="username"
                    placeholder="tu@taller.cl"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={styles.entrada}
                    required
                  />
                </div>

                <div className={styles.campo}>
                  <label htmlFor="login-clave" className={styles.rotulo}>Contraseña</label>
                  <span className={styles.conOjo}>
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
                      className={styles.botonOjo}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </span>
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

                <button type="submit" disabled={loading} className={styles.botonEntrar}>
                  {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
                </button>

                <button type="button" onClick={() => cambiarVista('reset')} className={styles.enlace}>
                  ¿Olvidaste tu contraseña?
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 id="encabezado-login" className={styles.encabezado}>
                Recuperar contraseña
              </h1>
              <p className={styles.explicacion}>
                Pide al administrador del taller que la restablezca desde «Usuarios y Roles». Te
                entregará una contraseña temporal que luego puedes cambiar en «Mi Perfil».
              </p>
              <button type="button" onClick={() => cambiarVista('login')} className={styles.botonEntrar}>
                Volver a iniciar sesión
              </button>
            </>
          )}
        </section>
      </div>

      {view === 'login' && (
        <aside className={styles.pruebas} aria-label="Cuentas de prueba">
          <p className={styles.pruebasTexto}>
            Cuentas de prueba. Toca una para completar el formulario (clave {CLAVE_PRUEBA}).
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
                <strong>{c.rol}</strong>
                <span>{c.email}</span>
              </button>
            ))}
          </div>
        </aside>
      )}
    </main>
  );
}
