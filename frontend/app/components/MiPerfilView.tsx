'use client';

import { useState, useEffect } from 'react';
import styles from './mi-perfil.module.css';
import { useMiPerfil, useActualizarMiPerfil, Rol, getNombreRol } from '../../hooks/usuarios/useUsuarios';
import { fetchWithAuth } from '../../lib/api';

// Qué puede hacer cada rol, en palabras del taller
const PERMISOS: Record<Rol, { nombre: string; detalle: string }[]> = {
  ADMINISTRADOR: [
    { nombre: 'Todo el taller', detalle: 'Clientes, vehículos, órdenes, inventario y cotizaciones.' },
    { nombre: 'Usuarios y roles', detalle: 'Crear cuentas, cambiar roles, restablecer claves y desactivar cuentas.' },
    { nombre: 'Auditoría y ajustes', detalle: 'Revisar los cambios sensibles y editar los datos del taller.' },
  ],
  RECEPCIONISTA: [
    { nombre: 'Clientes y vehículos', detalle: 'Registrar clientes, sus vehículos y hacer seguimiento.' },
    { nombre: 'Órdenes de trabajo', detalle: 'Abrir órdenes, registrar kilometraje y coordinar con los mecánicos.' },
    { nombre: 'Inventario y cotizaciones', detalle: 'Consultar repuestos y preparar presupuestos para el cliente.' },
  ],
  MECANICO: [
    { nombre: 'Diagnóstico y reparación', detalle: 'Registrar hallazgos, trabajos realizados y fotos de las órdenes asignadas.' },
    { nombre: 'Horas y repuestos', detalle: 'Cargar horas de trabajo y los repuestos usados en cada orden.' },
    { nombre: 'Consulta de inventario', detalle: 'Ver qué repuestos hay disponibles en bodega.' },
  ],
};

export default function MiPerfilView() {
  const { data: perfil, isLoading, isError, refetch } = useMiPerfil();
  const actualizarPerfilMutation = useActualizarMiPerfil();

  // Estados de edición de Nombre
  const [nombre, setNombre] = useState('');
  const [nombreGuardado, setNombreGuardado] = useState(false);
  const [errorNombre, setErrorNombre] = useState<string | null>(null);

  // Estados de Cambio de Contraseña
  const [passwordActual, setPasswordActual] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswordActual, setShowPasswordActual] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [cambiandoPassword, setCambiandoPassword] = useState(false);
  const [successPassword, setSuccessPassword] = useState(false);
  const [errorPassword, setErrorPassword] = useState<string | null>(null);

  // Sincronizar input de nombre con el perfil cargado
  useEffect(() => {
    if (perfil?.nombre) {
      setNombre(perfil.nombre);
    }
  }, [perfil?.nombre]);

  // Manejador: Actualizar Nombre
  async function handleGuardarNombre(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setErrorNombre('Escribe tu nombre.');
      return;
    }

    try {
      setErrorNombre(null);
      setNombreGuardado(false);
      await actualizarPerfilMutation.mutateAsync({ nombre: nombre.trim() });
      setNombreGuardado(true);
      setTimeout(() => setNombreGuardado(false), 3500);
    } catch (err: any) {
      setErrorNombre(err.message || 'No se pudo guardar el nombre.');
    }
  }

  // Manejador: Cambiar Contraseña (el backend verifica la contraseña actual)
  async function handleCambiarPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorPassword(null);
    setSuccessPassword(false);

    if (!passwordActual.trim()) {
      setErrorPassword('Escribe tu contraseña actual.');
      return;
    }

    if (password.length < 8) {
      setErrorPassword('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorPassword('Las contraseñas nuevas no coinciden.');
      return;
    }

    if (password === passwordActual) {
      setErrorPassword('La nueva contraseña debe ser distinta de la actual.');
      return;
    }

    try {
      setCambiandoPassword(true);

      await fetchWithAuth('/perfil/password', {
        method: 'PATCH',
        body: JSON.stringify({ actual: passwordActual, nueva: password }),
      });

      setSuccessPassword(true);
      setPasswordActual('');
      setPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccessPassword(false), 5000);
    } catch (err: any) {
      setErrorPassword(err.message || 'No se pudo cambiar la contraseña.');
    } finally {
      setCambiandoPassword(false);
    }
  }

  if (isLoading) {
    return (
      <div className={styles.pagina}>
        <p className={styles.estadoCarga}>Cargando tu perfil…</p>
      </div>
    );
  }

  if (isError || !perfil) {
    return (
      <div className={styles.pagina}>
        <div className={styles.avisoError} role="alert">
          <span>No se pudo cargar tu perfil.</span>
          <button type="button" className={styles.botonSecundario} onClick={() => refetch()}>
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const rol = (perfil.rol || 'MECANICO') as Rol;
  const iniciales = (perfil.nombre || perfil.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');

  return (
    <div className={styles.pagina}>
      {/* Encabezado */}
      <div className={styles.encabezado}>
        <div className={styles.iniciales} aria-hidden="true">{iniciales}</div>
        <div>
          <h2 className={styles.nombrePagina}>Mi perfil</h2>
          <p className={styles.bajada}>
            Entraste como {perfil.email}.
          </p>
        </div>
      </div>

      <div className={styles.hoja}>
        {/* Sección 1: datos */}
        <section className={styles.seccion} aria-labelledby="perfil-datos">
          <div>
            <h3 id="perfil-datos" className={styles.seccionNombre}>Tus datos</h3>
            <p className={styles.seccionAyuda}>
              Tu nombre aparece en las órdenes y en la auditoría. El correo y el rol los cambia un administrador.
            </p>
          </div>

          <form onSubmit={handleGuardarNombre} className={styles.campos}>
            <div className={styles.campo}>
              <label className={styles.rotulo} htmlFor="perfil-nombre">Nombre</label>
              <input
                id="perfil-nombre"
                type="text"
                className={styles.entrada}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Nombre y apellido"
                required
              />
            </div>

            <dl className={styles.datosFijos}>
              <div>
                <dt>Correo para entrar</dt>
                <dd>{perfil.email}</dd>
              </div>
              <div>
                <dt>Rol</dt>
                <dd>{getNombreRol(rol)}</dd>
              </div>
            </dl>

            <div className={styles.acciones}>
              <div aria-live="polite">
                {nombreGuardado && <span className={styles.textoOk}>Nombre guardado.</span>}
                {errorNombre && <span className={styles.textoError} role="alert">{errorNombre}</span>}
              </div>
              <button
                type="submit"
                className={styles.botonPrincipal}
                disabled={actualizarPerfilMutation.isPending || nombre.trim() === perfil.nombre}
              >
                {actualizarPerfilMutation.isPending ? 'Guardando…' : 'Guardar nombre'}
              </button>
            </div>
          </form>
        </section>

        {/* Sección 2: contraseña */}
        <section className={styles.seccion} aria-labelledby="perfil-clave">
          <div>
            <h3 id="perfil-clave" className={styles.seccionNombre}>Contraseña</h3>
            <p className={styles.seccionAyuda}>
              Usa al menos 8 caracteres. Si te dieron una contraseña temporal, cámbiala aquí.
            </p>
          </div>

          <form onSubmit={handleCambiarPassword} className={styles.campos}>
            <div className={styles.campo}>
              <label className={styles.rotulo} htmlFor="perfil-actual">Contraseña actual</label>
              <div className={styles.conBoton}>
                <input
                  id="perfil-actual"
                  type={showPasswordActual ? 'text' : 'password'}
                  className={styles.entrada}
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className={styles.botonMostrar}
                  onClick={() => setShowPasswordActual(!showPasswordActual)}
                  aria-label={showPasswordActual ? 'Ocultar contraseña actual' : 'Mostrar contraseña actual'}
                >
                  {showPasswordActual ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>

            <div className={styles.dosColumnas}>
              <div className={styles.campo}>
                <label className={styles.rotulo} htmlFor="perfil-nueva">Nueva contraseña</label>
                <div className={styles.conBoton}>
                  <input
                    id="perfil-nueva"
                    type={showPassword ? 'text' : 'password'}
                    className={styles.entrada}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={8}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className={styles.botonMostrar}
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Ocultar contraseña nueva' : 'Mostrar contraseña nueva'}
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>
              </div>

              <div className={styles.campo}>
                <label className={styles.rotulo} htmlFor="perfil-repetir">Repite la nueva</label>
                <input
                  id="perfil-repetir"
                  type={showPassword ? 'text' : 'password'}
                  className={styles.entrada}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>

            <div className={styles.acciones}>
              <div aria-live="polite">
                {successPassword && <span className={styles.textoOk}>Contraseña cambiada.</span>}
                {errorPassword && <span className={styles.textoError} role="alert">{errorPassword}</span>}
              </div>
              <button
                type="submit"
                className={styles.botonPrincipal}
                disabled={cambiandoPassword || !passwordActual || !password || !confirmPassword}
              >
                {cambiandoPassword ? 'Cambiando…' : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        </section>

        {/* Sección 3: permisos del rol */}
        <section className={styles.seccion} aria-labelledby="perfil-permisos">
          <div>
            <h3 id="perfil-permisos" className={styles.seccionNombre}>Qué puedes hacer</h3>
            <p className={styles.seccionAyuda}>Según tu rol de {getNombreRol(rol).toLowerCase()}.</p>
          </div>

          <ul className={styles.permisos}>
            {PERMISOS[rol].map((p) => (
              <li key={p.nombre}>
                <span className={styles.permisoNombre}>{p.nombre}</span>
                <span className={styles.permisoDetalle}>{p.detalle}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
