'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import styles from './clientes-vehiculos.module.css';
import { fetchWithAuth } from '../../lib/api';
import {
  validarRutChileno,
  formatearRut,
  validarPatenteChilena,
  formatearPatente,
} from '../../lib/validators';
import VehiclePhoto from './VehiclePhoto';
import DataTable from './DataTable';
import {
  useClientes,
  useCrearCliente,
  useActualizarCliente,
  useActualizarVehiculo,
  useCrearVehiculo,
  useDecodificarVin,
} from '../../hooks/clientes/useClientes';

interface Cliente {
  id: string;
  nombre: string;
  rut: string;
  telefono?: string | null;
  email?: string | null;
  creadoEn: string;
  vehiculos?: Vehiculo[];
  _count?: {
    vehiculos: number;
  };
}

interface Vehiculo {
  id: string;
  patente: string;
  marca: string;
  modelo: string;
  vin?: string | null;
  anio?: number | null;
  kilometraje?: number | null;
  clienteId: string;
  cliente?: Cliente;
  creadoEn: string;
  _count?: {
    ordenes: number;
  };
}

interface OrdenTrabajoHistorial {
  id: string;
  vehiculoId: string;
  fallaReportada: string;
  estado: string;
  horasHombre: number;
  fechaRecepcion: string;
  fechaEntrega?: string | null;
  creadoEn: string;
  mecanico?: {
    id: string;
    nombre: string;
    email: string;
  } | null;
  detalleRepuestos?: Array<{
    id: string;
    cantidad: number;
    precioUnitario: number;
    repuesto: {
      id: string;
      codigo: string;
      nombre: string;
    };
  }>;
}

interface ClientesVehiculosProps {
  userRole?: string;
}

// Nombre legible de cada etapa de la OT
const NOMBRE_ESTADO_OT: Record<string, string> = {
  RECIBIDO: 'Recibido',
  DIAGNOSTICO: 'Diagnóstico',
  COTIZACION: 'Cotización',
  APROBADO: 'Aprobado',
  EN_REPARACION: 'En reparación',
  CONTROL_CALIDAD: 'Control de calidad',
  ENTREGADO: 'Entregado',
};

// Fecha como en el resto del sistema: "13 sept 2026"
function fechaCorta(fecha: string): string {
  return new Date(fecha).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ClientesVehiculosView({ userRole }: ClientesVehiculosProps) {
  // Estado para autocompletado y búsqueda
  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState<Vehiculo[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const skipSearchRef = useRef(false);
  const searchWrapperRef = useRef<HTMLDivElement | null>(null);
  const vehicleSectionRef = useRef<HTMLDivElement | null>(null);
  const patenteInputRef = useRef<HTMLInputElement | null>(null);

  // Búsqueda predictiva de cliente en modal Nuevo Vehículo
  const [clienteSearchModal, setClienteSearchModal] = useState('');
  const [showClienteSuggestions, setShowClienteSuggestions] = useState(false);
  const clienteSearchModalRef = useRef<HTMLDivElement | null>(null);

  // Cerrar menú al hacer clic fuera del buscador
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
      if (
        clienteSearchModalRef.current &&
        !clienteSearchModalRef.current.contains(event.target as Node)
      ) {
        setShowClienteSuggestions(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  if (userRole === 'MECANICO') {
    return (
      <div className={styles.emptyState} style={{ padding: '48px 24px' }}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <div className={styles.emptyStateTitle} style={{ color: '#0f172a' }}>Acceso restringido</div>
        <div className={styles.emptyStateText}>
          El rol <strong>Mecánico</strong> no tiene permisos para acceder a la Gestión de Clientes y Vehículos.
          Este módulo está reservado para <strong>Asesor de servicios</strong> y <strong>Administrador</strong>.
        </div>
      </div>
    );
  }

  // Vehículo seleccionado y su historial de OTs
  const [selectedVehiculo, setSelectedVehiculo] = useState<Vehiculo | null>(null);
  const [otHistory, setOtHistory] = useState<OrdenTrabajoHistorial[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Queries TanStack
  const {
    data: clientes = [],
    isLoading: loadingClientes,
    isFetching: fetchingClientes,
    isError: errorClientes,
    error: errClientes,
    refetch: refetchClientes,
  } = useClientes();

  const crearClienteMutation = useCrearCliente();
  const actualizarClienteMutation = useActualizarCliente();
  const actualizarVehiculoMutation = useActualizarVehiculo();
  const crearVehiculoMutation = useCrearVehiculo();
  const decodificarVinMutation = useDecodificarVin();
  const [vinFeedback, setVinFeedback] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null);

  async function handleDecodificarVin() {
    const rawVin = formVehiculo.vin.trim();
    if (!rawVin) {
      setVinFeedback({ tipo: 'error', texto: 'Escribe el VIN para completar los datos.' });
      return;
    }
    setVinFeedback(null);
    try {
      const res = await decodificarVinMutation.mutateAsync(rawVin);
      if (res.valido && (res.marca || res.modelo)) {
        setFormVehiculo((prev) => ({
          ...prev,
          marca: res.marca || prev.marca,
          modelo: res.modelo || prev.modelo,
          anio: res.anio ? String(res.anio) : prev.anio,
        }));
        if (res.requiereModeloManual || !res.modelo) {
          setVinFeedback({
            tipo: 'ok',
            texto: `✓ Detectado: ${res.marca} ${res.anio || ''} (Ingresa el modelo manualmente)`.trim(),
          });
        } else {
          setVinFeedback({
            tipo: 'ok',
            texto: `✓ Detectado: ${res.marca} ${res.modelo} ${res.anio || ''}`.trim(),
          });
        }
      } else {
        setVinFeedback({ tipo: 'error', texto: res.mensaje || 'VIN no encontrado en la base global.' });
      }
    } catch {
      setVinFeedback({ tipo: 'error', texto: 'Error al consultar servicio VIN.' });
    }
  }

  // Modales
  const [showModalCliente, setShowModalCliente] = useState(false);
  const [showModalVehiculo, setShowModalVehiculo] = useState(false);
  // Cliente creado desde «Nuevo vehículo»: al guardarlo se vuelve al vehículo con ese dueño elegido
  const [volverAVehiculo, setVolverAVehiculo] = useState(false);
  // Edición: los mismos modales de alta, con los datos del registro cargados
  const [editandoClienteId, setEditandoClienteId] = useState<string | null>(null);
  const [editandoVehiculoId, setEditandoVehiculoId] = useState<string | null>(null);
  const [clienteRecienCreado, setClienteRecienCreado] = useState<(typeof clientes)[number] | null>(null);

  // Formulario Nuevo Cliente
  const [formCliente, setFormCliente] = useState({
    nombre: '',
    rut: '',
    telefono: '',
    email: '',
  });
  const [clienteError, setClienteError] = useState<string | null>(null);
  const [clienteSuccess, setClienteSuccess] = useState<string | null>(null);
  const [savingCliente, setSavingCliente] = useState(false);

  const initialFormVehiculo = {
    clienteId: '',
    patente: '',
    marca: '',
    modelo: '',
    vin: '',
    anio: '',
    kilometraje: '',
  };

  // Formulario Nuevo Vehículo
  const [formVehiculo, setFormVehiculo] = useState(initialFormVehiculo);
  const [vehiculoError, setVehiculoError] = useState<string | null>(null);
  const [vehiculoSuccess, setVehiculoSuccess] = useState<string | null>(null);
  const [savingVehiculo, setSavingVehiculo] = useState(false);

  function handleAbrirModalVehiculo(clienteIdPreseleccionado?: string) {
    setVehiculoError(null);
    setVehiculoSuccess(null);
    setVinFeedback(null);
    setClienteSearchModal('');
    setShowClienteSuggestions(false);
    setFormVehiculo({
      ...initialFormVehiculo,
      clienteId: clienteIdPreseleccionado || '',
    });
    setShowModalVehiculo(true);
  }

  function abrirEditarVehiculo(v: Vehiculo) {
    setVehiculoError(null);
    setVehiculoSuccess(null);
    setVinFeedback(null);
    setClienteSearchModal('');
    setShowClienteSuggestions(false);
    setFormVehiculo({
      clienteId: v.clienteId || v.cliente?.id || '',
      patente: v.patente,
      marca: v.marca,
      modelo: v.modelo,
      vin: v.vin || '',
      anio: v.anio ? String(v.anio) : '',
      kilometraje: v.kilometraje != null ? String(v.kilometraje) : '',
    });
    setEditandoVehiculoId(v.id);
    setShowModalVehiculo(true);
  }

  function handleCerrarModalVehiculo() {
    setEditandoVehiculoId(null);
    setShowModalVehiculo(false);
    setVinFeedback(null);
    setVehiculoError(null);
    setVehiculoSuccess(null);
    setClienteSearchModal('');
    setShowClienteSuggestions(false);
    setFormVehiculo(initialFormVehiculo);
  }

  // Desde «Nueva orden»: /clientes?nuevo=vehiculo&patente=XX abre el registro con la patente escrita
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('nuevo') !== 'vehiculo') return;
    handleAbrirModalVehiculo();
    const patente = params.get('patente');
    if (patente) setFormVehiculo((f) => ({ ...f, patente }));
    window.history.replaceState(null, '', window.location.pathname);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ficha de detalle de cliente y sus vehículos (Modal)
  const [selectedClienteModal, setSelectedClienteModal] = useState<Cliente | null>(null);
  const [loadingClienteModal, setLoadingClienteModal] = useState(false);
  const [showClienteDetailModal, setShowClienteDetailModal] = useState(false);

  async function handleOpenClienteModal(clienteId: string) {
    setShowClienteDetailModal(true);
    setLoadingClienteModal(true);
    setSelectedClienteModal(null);
    try {
      const data = await fetchWithAuth<Cliente>(`/clientes/${clienteId}`);
      setSelectedClienteModal(data);
    } catch (err) {
      console.error('Error cargando ficha de cliente:', err);
    } finally {
      setLoadingClienteModal(false);
    }
  }

  // Autocompletado de patente predictivo
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Si la búsqueda fue generada por una selección de vehículo, no volver a disparar el dropdown
    if (skipSearchRef.current) {
      skipSearchRef.current = false;
      return;
    }

    const term = searchTerm.trim();
    if (term.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const results = await fetchWithAuth<Vehiculo[]>(
          `/vehiculos/buscar?patente=${encodeURIComponent(term)}`,
        );
        setSuggestions(results || []);
        setShowDropdown(true);
      } catch (err) {
        console.error('Error en búsqueda predictiva:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchTerm]);

  // Seleccionar vehículo y cargar su historial de OTs
  async function handleSelectVehiculo(vehiculo: Vehiculo) {
    skipSearchRef.current = true;
    setSelectedVehiculo(vehiculo);
    setShowDropdown(false);
    setSuggestions([]);
    setSearchTerm(vehiculo.patente);
    setLoadingHistory(true);

    setTimeout(() => {
      vehicleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    try {
      const [vehiculoDetalle, historial] = await Promise.all([
        fetchWithAuth<Vehiculo>(`/vehiculos/${vehiculo.id}`),
        fetchWithAuth<OrdenTrabajoHistorial[]>(`/vehiculos/${vehiculo.id}/historial`),
      ]);
      setSelectedVehiculo(vehiculoDetalle);
      setOtHistory(historial || []);
    } catch (err: any) {
      console.error('Error cargando historial de OT:', err);
    } finally {
      setLoadingHistory(false);
    }
  }

  function abrirClienteDesdeVehiculo() {
    const texto = clienteSearchModal.trim();
    const pareceRut = /\d/.test(texto) && /^[\d.\-kK\s]+$/.test(texto);
    setFormCliente({ nombre: pareceRut ? '' : texto, rut: pareceRut ? texto : '', telefono: '', email: '' });
    setClienteError(null);
    setClienteSuccess(null);
    setVolverAVehiculo(true);
    setShowModalVehiculo(false);
    setShowModalCliente(true);
  }

  function abrirEditarCliente(c: Cliente) {
    setFormCliente({ nombre: c.nombre, rut: c.rut, telefono: c.telefono || '', email: c.email || '' });
    setClienteError(null);
    setClienteSuccess(null);
    setEditandoClienteId(c.id);
    setShowClienteDetailModal(false);
    setShowModalCliente(true);
  }

  function cerrarModalCliente() {
    setShowModalCliente(false);
    setClienteSuccess(null);
    if (editandoClienteId) {
      const id = editandoClienteId;
      setEditandoClienteId(null);
      setFormCliente({ nombre: '', rut: '', telefono: '', email: '' });
      handleOpenClienteModal(id);
      return;
    }
    if (volverAVehiculo) {
      setVolverAVehiculo(false);
      setShowModalVehiculo(true);
    }
  }

  // Guardar nuevo cliente
  async function handleSubmitCliente(e: React.FormEvent) {
    e.preventDefault();
    setClienteError(null);
    setClienteSuccess(null);

    if (!formCliente.nombre.trim()) {
      setClienteError('El nombre del cliente es obligatorio.');
      return;
    }

    if (!validarRutChileno(formCliente.rut)) {
      setClienteError('El RUT ingresado no es válido (use formato 12.345.678-K).');
      return;
    }

    setSavingCliente(true);
    try {
      if (editandoClienteId) {
        await actualizarClienteMutation.mutateAsync({
          id: editandoClienteId,
          datos: {
            nombre: formCliente.nombre.trim(),
            rut: formatearRut(formCliente.rut),
            telefono: formCliente.telefono.trim() || null,
            email: formCliente.email.trim() || null,
          },
        });
        cerrarModalCliente();
        return;
      }

      const nuevoCliente = await crearClienteMutation.mutateAsync({
        nombre: formCliente.nombre.trim(),
        rut: formatearRut(formCliente.rut),
        telefono: formCliente.telefono.trim() || undefined,
        email: formCliente.email.trim() || undefined,
      });

      if (volverAVehiculo) {
        setClienteRecienCreado(nuevoCliente);
        setFormVehiculo((prev) => ({ ...prev, clienteId: nuevoCliente.id }));
        setClienteSearchModal('');
        setShowClienteSuggestions(false);
        setFormCliente({ nombre: '', rut: '', telefono: '', email: '' });
        setVolverAVehiculo(false);
        setShowModalCliente(false);
        setShowModalVehiculo(true);
        return;
      }

      setClienteRecienCreado(nuevoCliente);
      setClienteSuccess(`${nuevoCliente.nombre} quedó registrado.`);
      setFormCliente({ nombre: '', rut: '', telefono: '', email: '' });
    } catch (err: any) {
      setClienteError(err.message || 'Error al guardar cliente.');
    } finally {
      setSavingCliente(false);
    }
  }

  // Guardar nuevo vehículo
  async function handleSubmitVehiculo(e: React.FormEvent) {
    e.preventDefault();
    setVehiculoError(null);
    setVehiculoSuccess(null);

    if (!formVehiculo.clienteId) {
      setVehiculoError('Debe seleccionar el cliente dueño del vehículo.');
      return;
    }

    if (!validarPatenteChilena(formVehiculo.patente)) {
      setVehiculoError('La patente debe tener formato chileno válido (ej: BBBB10 o AA1000).');
      return;
    }

    if (!formVehiculo.marca.trim() || !formVehiculo.modelo.trim()) {
      setVehiculoError('Marca y modelo son obligatorios.');
      return;
    }

    setSavingVehiculo(true);
    try {
      if (editandoVehiculoId) {
        const actualizado = await actualizarVehiculoMutation.mutateAsync({
          id: editandoVehiculoId,
          datos: {
            clienteId: formVehiculo.clienteId,
            patente: formatearPatente(formVehiculo.patente),
            marca: formVehiculo.marca.trim(),
            modelo: formVehiculo.modelo.trim(),
            vin: formVehiculo.vin.trim() || null,
            anio: formVehiculo.anio ? parseInt(formVehiculo.anio, 10) : null,
            kilometraje: formVehiculo.kilometraje ? parseInt(formVehiculo.kilometraje, 10) : null,
          },
        });
        handleCerrarModalVehiculo();
        await handleSelectVehiculo(actualizado as any);
        return;
      }

      const payload: any = {
        clienteId: formVehiculo.clienteId,
        patente: formatearPatente(formVehiculo.patente),
        marca: formVehiculo.marca.trim(),
        modelo: formVehiculo.modelo.trim(),
        vin: formVehiculo.vin.trim() || undefined,
        anio: formVehiculo.anio ? parseInt(formVehiculo.anio, 10) : undefined,
        kilometraje: formVehiculo.kilometraje
          ? parseInt(formVehiculo.kilometraje, 10)
          : undefined,
      };

      const nuevoVehiculo = await crearVehiculoMutation.mutateAsync(payload);

      setVehiculoSuccess(`Vehículo patente ${nuevoVehiculo.patente} registrado con éxito.`);
      setFormVehiculo({
        clienteId: '',
        patente: '',
        marca: '',
        modelo: '',
        vin: '',
        anio: '',
        kilometraje: '',
      });

      // Seleccionar automáticamente el vehículo creado para ver su ficha
      await handleSelectVehiculo(nuevoVehiculo as any);

      setTimeout(() => {
        handleCerrarModalVehiculo();
      }, 1200);
    } catch (err: any) {
      setVehiculoError(err.message || 'Error al guardar vehículo.');
    } finally {
      setSavingVehiculo(false);
    }
  }

  // Validaciones en tiempo real para feedback de formularios
  const isRutValid = formCliente.rut ? validarRutChileno(formCliente.rut) : null;
  const isPatenteValid = formVehiculo.patente
    ? validarPatenteChilena(formVehiculo.patente)
    : null;

  // Cliente seleccionado y filtrado para el modal Nuevo Vehículo
  const clienteSeleccionadoVehiculo =
    clientes.find((c) => c.id === formVehiculo.clienteId) ??
    (clienteRecienCreado?.id === formVehiculo.clienteId ? clienteRecienCreado : undefined);

  const filteredClientesModal = clientes.filter((c) => {
    if (!clienteSearchModal.trim()) return true;
    const q = clienteSearchModal.toLowerCase();
    const rutLimpio = c.rut.replace(/[^0-9kK]/g, '').toLowerCase();
    const qLimpio = q.replace(/[^0-9kK]/g, '');
    return (
      c.nombre.toLowerCase().includes(q) ||
      c.rut.toLowerCase().includes(q) ||
      (qLimpio.length >= 2 && rutLimpio.includes(qLimpio))
    );
  });

  return (
    <div className={styles.container}>
      {/* Encabezado del Módulo: título, contador y acciones rápidas */}
      <div className={styles.headerSection}>
        <div>
          <h2 className={styles.headerTitle}>Clientes y vehículos</h2>
          <p className={styles.headerSubtitle}>
            {loadingClientes
              ? 'Cargando clientes…'
              : `${clientes.length} ${clientes.length === 1 ? 'cliente registrado' : 'clientes registrados'}. Abre una ficha para ver sus vehículos y órdenes.`}
            {fetchingClientes && !loadingClientes && <span className={styles.actualizando}> Actualizando…</span>}
          </p>
        </div>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => {
              vehicleSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              setTimeout(() => patenteInputRef.current?.focus({ preventScroll: true }), 350);
            }}
            title="Ir a la búsqueda de vehículos por patente"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span>Buscar por patente</span>
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => handleAbrirModalVehiculo()}
            title="Registrar un nuevo vehículo"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>Nuevo vehículo</span>
          </button>
        </div>
      </div>

      <DataTable<Cliente>
        data={clientes}
        keyExtractor={(c) => c.id}
        storageKey="clientes-table-layout"
        searchPlaceholder="Buscar por cliente, RUT, teléfono o correo..."
        loading={loadingClientes}
        loadingMessage="Cargando directorio de clientes..."
        error={errorClientes ? errClientes : null}
        errorMessage={`Error al cargar clientes: ${(errClientes as any)?.message || 'No fue posible conectar con el servidor.'}`}
        onRetry={() => refetchClientes()}
        emptyMessage="No se encontraron clientes registrados con los criterios seleccionados."
        onRowClick={(c) => handleOpenClienteModal(c.id)}
        renderCard={(c) => {
          const vehiculosCount = c._count?.vehiculos ?? c.vehiculos?.length ?? 0;
          return (
            <div
              key={c.id}
              className={styles.clientCard}
              onClick={() => handleOpenClienteModal(c.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpenClienteModal(c.id);
                }
              }}
            >
              {/* Header: Nombre y RUT */}
              <div className={styles.clientCardHeader}>
                <div className={styles.clientCardHeaderLeft}>
                  <h4 className={styles.clientCardName}>{c.nombre}</h4>
                </div>
                <span className={styles.rutBadge}>{c.rut}</span>
              </div>

              {/* Contacto: Teléfono clicable y Correo */}
              <div className={styles.clientCardContact}>
                {c.telefono ? (
                  <a
                    href={`tel:${c.telefono}`}
                    className={styles.clientPhoneLink}
                    onClick={(e) => e.stopPropagation()}
                    title="Llamar al cliente"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                    <span>{c.telefono}</span>
                  </a>
                ) : (
                  <span className={styles.clientNoContact}>Sin teléfono</span>
                )}

                {c.email && (
                  <span className={styles.clientEmailText} title={c.email}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                    <span>{c.email}</span>
                  </span>
                )}
              </div>

              {/* Footer: Contador de Vehículos y enlace */}
              <div className={styles.clientCardFooter}>
                <span className={styles.vehicleCountPill}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.5 2.8C2.1 11 2 11.5 2 12v4c0 .6.4 1 1 1h2" />
                    <circle cx="7" cy="17" r="2" />
                    <path d="M9 17h6" />
                    <circle cx="17" cy="17" r="2" />
                  </svg>
                  <span>{vehiculosCount} {vehiculosCount === 1 ? 'vehículo' : 'vehículos'}</span>
                </span>

                <span className={styles.clientCardVerMas}>
                  Ver ficha
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </span>
              </div>
            </div>
          );
        }}
        actions={
          userRole !== 'MECANICO' ? (
            <button
              type="button"
              className={styles.btnTablePrimary}
              onClick={() => {
                setClienteError(null);
                setClienteSuccess(null);
                setShowModalCliente(true);
              }}
              title="Registrar un nuevo cliente en el sistema"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Nuevo cliente</span>
            </button>
          ) : null
        }
        columns={[
          {
            id: 'nombre',
            accessor: 'nombre',
            header: 'Nombre',
            cell: (c) => (
              <button
                type="button"
                className={styles.clientLinkBtn}
                data-row-click="true"
                onClick={() => handleOpenClienteModal(c.id)}
                title="Ver ficha"
              >
                {c.nombre}
              </button>
            ),
          },
          {
            id: 'rut',
            accessor: 'rut',
            header: 'RUT',
            cell: (c) => <span className={styles.rutBadge}>{c.rut}</span>,
          },
          {
            id: 'telefono',
            accessor: 'telefono',
            header: 'Teléfono',
            cell: (c) =>
              c.telefono ? (
                <a
                  href={`tel:${c.telefono}`}
                  className={styles.clientPhoneLink}
                  onClick={(e) => e.stopPropagation()}
                  title="Llamar al cliente"
                >
                  {c.telefono}
                </a>
              ) : (
                '—'
              ),
            filterFn: (c, q) => (c.telefono || '').toLowerCase().includes(q),
          },
          {
            id: 'email',
            accessor: 'email',
            header: 'Correo',
            cell: (c) => c.email || '—',
            filterFn: (c, q) => (c.email || '').toLowerCase().includes(q),
          },
          {
            id: 'vehiculos',
            header: 'Vehículos',
            sortable: true,
            sortFn: (a, b) =>
              (a._count?.vehiculos ?? a.vehiculos?.length ?? 0) -
              (b._count?.vehiculos ?? b.vehiculos?.length ?? 0),
            cell: (c) => (
              <span className={styles.vehicleCountPill} title="Vehículos registrados del cliente">
                {(c._count?.vehiculos ?? c.vehiculos?.length ?? 0)}{" "}
                {(c._count?.vehiculos ?? c.vehiculos?.length ?? 0) === 1 ? "vehículo" : "vehículos"}
              </span>
            ),
            filterFn: (c, q) => {
              const count = String(c._count?.vehiculos ?? c.vehiculos?.length ?? 0);
              return count.includes(q);
            },
          },
          {
            id: 'acciones',
            header: 'Acciones',
            align: 'right',
            sortable: false,
            filterable: false,
            cell: (c) => (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                <button
                  type="button"
                  className={styles.clientActionBtn}
                  data-row-click="true"
                  onClick={() => handleOpenClienteModal(c.id)}
                  title="Ver ficha"
                >
                  Ver ficha
                </button>
              </div>
            ),
          },
        ]}
      />

      {/* Consulta y Gestión de Vehículos */}
      <div className={styles.vehiclesHeaderSection} ref={vehicleSectionRef}>
        <div>
          <h4 className={styles.clientsSectionTitle}>
            <span>Buscar vehículo</span>
            {selectedVehiculo && (
              <span className={styles.historyCountBadge}>{selectedVehiculo.patente}</span>
            )}
          </h4>
          <p className={styles.clientsSectionSubtitle}>
            Escribe la patente para ver la ficha técnica y el historial de órdenes del vehículo.
          </p>
        </div>
      </div>

      {/* Barra de Búsqueda */}
      <div className={styles.toolbar}>
        <div className={styles.searchWrapper} ref={searchWrapperRef}>
          <span className={styles.searchIcon}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            ref={patenteInputRef}
            type="text"
            className={styles.searchInput}
            placeholder="Buscar vehículo por patente (autocompletado, ej: BBCL10)..."
            value={searchTerm}
            onChange={(e) => {
              skipSearchRef.current = false;
              setSearchTerm(e.target.value);
            }}
            onFocus={() => {
              if (suggestions.length > 0 && !selectedVehiculo) setShowDropdown(true);
            }}
          />
          {searchTerm && (
            <button
              type="button"
              className={styles.searchClear}
              onClick={() => {
                setSearchTerm('');
                setSuggestions([]);
                setShowDropdown(false);
              }}
              title="Limpiar búsqueda"
            >
              ✕
            </button>
          )}

          {/* Menú de Autocompletado Predictivo */}
          {showDropdown && suggestions.length > 0 && (
            <div className={styles.autocompleteDropdown}>
              {suggestions.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={styles.autocompleteItem}
                  onClick={() => handleSelectVehiculo(v)}
                >
                  <div className={styles.autocompleteInfo}>
                    <span className={styles.autocompleteVehicle}>
                      {v.marca} {v.modelo} {v.anio ? `(${v.anio})` : ''}
                    </span>
                    <span className={styles.autocompleteClient}>
                      Cliente: {v.cliente?.nombre} • RUT: {v.cliente?.rut}
                    </span>
                  </div>
                  <span className={styles.patentePlateMini}>{v.patente}</span>
                </button>
              ))}
            </div>
          )}

          {showDropdown && !isSearching && suggestions.length === 0 && searchTerm.trim().length >= 2 && (
            <div className={styles.autocompleteDropdown}>
              <div style={{ padding: '12px', fontSize: '13px', color: '#64748b', textAlign: 'center' }}>
                No se encontraron vehículos con la patente <strong>{searchTerm.toUpperCase()}</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detalle del Vehículo Seleccionado */}
      {selectedVehiculo ? (
        <div className={styles.vehicleHeroCard}>
          <div className={styles.fichaGrid}>
            <div className={styles.fichaPrincipal}>
              <div className={styles.plateContainer}>
                <div className={styles.chilePlateBadge}>
                  <span className={styles.plateCountry}>CHILE</span>
                  <span className={styles.plateText}>{selectedVehiculo.patente}</span>
                </div>
                <div className={styles.vehicleTitle}>
                  <h3>
                    {selectedVehiculo.marca} {selectedVehiculo.modelo}
                  </h3>
                  <p className={styles.fichaPropietario}>
                    {selectedVehiculo.cliente?.nombre || 'Sin cliente asignado'}
                  </p>
                  <p className={styles.fichaContacto}>
                    {selectedVehiculo.cliente?.rut && <span>RUT {selectedVehiculo.cliente.rut}</span>}
                    {selectedVehiculo.cliente?.telefono && (
                      <a href={`tel:${selectedVehiculo.cliente.telefono.replace(/\s/g, '')}`}>
                        {selectedVehiculo.cliente.telefono}
                      </a>
                    )}
                  </p>
                </div>
              </div>

              <dl className={styles.fichaDatos}>
                <div>
                  <dt>Año</dt>
                  <dd className={selectedVehiculo.anio ? '' : styles.datoVacio}>
                    {selectedVehiculo.anio || 'Sin registrar'}
                  </dd>
                </div>
                <div>
                  <dt>Kilometraje</dt>
                  <dd className={selectedVehiculo.kilometraje ? '' : styles.datoVacio}>
                    {selectedVehiculo.kilometraje
                      ? `${selectedVehiculo.kilometraje.toLocaleString('es-CL')} km`
                      : 'Sin registrar'}
                  </dd>
                </div>
                <div>
                  <dt>Chasis (VIN)</dt>
                  <dd className={selectedVehiculo.vin ? '' : styles.datoVacio}>
                    {selectedVehiculo.vin || 'Sin registrar'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className={styles.fichaLateral}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => {
                  setSelectedVehiculo(null);
                  setSearchTerm('');
                }}
              >
                Cerrar ficha
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() => abrirEditarVehiculo(selectedVehiculo)}
              >
                Editar datos
              </button>
              {/* Foto de referencia (Wikipedia) o silueta */}
              <VehiclePhoto marca={selectedVehiculo.marca} modelo={selectedVehiculo.modelo} />
            </div>
          </div>

          {/* Historial Completo de Órdenes de Trabajo */}
          <div className={styles.historySection}>
            <div className={styles.sectionHeader}>
              <h4>
                <span>Historial de órdenes</span>
                <span className={styles.historyCountBadge}>
                  {otHistory.length} {otHistory.length === 1 ? "orden registrada" : "órdenes registradas"}
                </span>
              </h4>
            </div>

            {loadingHistory ? (
              <p style={{ fontSize: '13px', color: '#64748b' }}>Cargando historial de trabajo...</p>
            ) : otHistory.length > 0 ? (
              <div className={styles.historyList}>
                {otHistory.map((ot) => {
                  const statusClass = (styles as any)[`status_${ot.estado}`] || styles.statusBadge;
                  const otIdCorto = ot.id.slice(0, 8);
                  return (
                    <Link
                      key={ot.id}
                      href={`/ordenes?id=${otIdCorto}`}
                      className={styles.otCard}
                      style={{ textDecoration: 'none', color: 'inherit', display: 'flex', cursor: 'pointer' }}
                    >
                      <div className={styles.otCardHeader}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className={styles.otNumber}>OT #{otIdCorto.toUpperCase()}</span>
                          <span className={`${styles.statusBadge} ${statusClass}`}>
                            {NOMBRE_ESTADO_OT[ot.estado] || ot.estado}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span className={styles.otDate}>Ingreso {fechaCorta(ot.fechaRecepcion)}</span>
                          <span className={styles.enlaceOt}>Ver orden</span>
                        </div>
                      </div>

                      <p className={styles.otFailure}>{ot.fallaReportada}</p>

                      <div className={styles.otMeta}>
                        <div>
                          Mecánico <span>{ot.mecanico?.nombre || 'Sin asignar'}</span>
                        </div>
                        <div>
                          Horas <span>{ot.horasHombre}</span>
                        </div>
                        {ot.fechaEntrega && (
                          <div>
                            Entrega <span>{fechaCorta(ot.fechaEntrega)}</span>
                          </div>
                        )}
                      </div>

                      {ot.detalleRepuestos && ot.detalleRepuestos.length > 0 && (
                        <div className={styles.otParts}>
                          {ot.detalleRepuestos.map((dp) => (
                            <span key={dp.id} className={styles.partPill}>
                              <span className={styles.partCodigo}>{dp.repuesto.codigo}</span> {dp.repuesto.nombre} ×{dp.cantidad}
                            </span>
                          ))}
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className={styles.emptyState}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <div className={styles.emptyStateTitle}>Sin órdenes de trabajo previas</div>
                <div className={styles.emptyStateText}>
                  Este vehículo aún no cuenta con mantenimientos u órdenes registradas en el sistema.
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Vista de Bienvenida o Estado Vacío antes de buscar */
        <div className={styles.emptyState}>
          <div className={styles.emptyStateTitle}>Ningún vehículo seleccionado</div>
          <div className={styles.emptyStateText}>
            Escribe una patente en el buscador. Si el vehículo no existe, regístralo con «Nuevo vehículo».
          </div>
        </div>
      )}

      {/* Modal Registrar Cliente */}
      {showModalCliente && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <h3>{editandoClienteId ? 'Editar cliente' : 'Nuevo cliente'}</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={cerrarModalCliente}
              >
                ✕
              </button>
            </div>

            {clienteError && (
              <div className={`${styles.alertBox} ${styles.alertError}`}>{clienteError}</div>
            )}
            {clienteSuccess && clienteRecienCreado ? (
              <div className={styles.clienteListo}>
                <p className={styles.clienteListoTexto}>{clienteSuccess}</p>
                <p className={styles.ayudaCampo}>¿Trae un vehículo? Regístralo ahora con este dueño ya elegido.</p>
                <div className={styles.modalFooter}>
                  <button type="button" className={styles.btnSecondary} onClick={cerrarModalCliente}>
                    Listo
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => {
                      const id = clienteRecienCreado.id;
                      cerrarModalCliente();
                      handleAbrirModalVehiculo(id);
                    }}
                    autoFocus
                  >
                    Registrar su vehículo
                  </button>
                </div>
              </div>
            ) : (
            <form onSubmit={handleSubmitCliente} className={styles.formGrid}>
              <div className={styles.formField}>
                <label>
                  <span>Nombre completo *</span>
                </label>
                <input
                  type="text"
                  required
                  className={styles.inputControl}
                  placeholder="Ej: Juan Pérez Morales"
                  value={formCliente.nombre}
                  onChange={(e) =>
                    setFormCliente({ ...formCliente, nombre: e.target.value })
                  }
                />
              </div>

              <div className={styles.formField}>
                <label>
                  <span>RUT *</span>
                  <span className={styles.fieldHint}>
                    {isRutValid === true && (
                      <span className={styles.fieldValid}>✓ Válido</span>
                    )}
                    {isRutValid === false && (
                      <span className={styles.fieldInvalid}>✗ Inválido</span>
                    )}
                  </span>
                </label>
                <input
                  type="text"
                  required
                  className={`${styles.inputControl} ${
                    isRutValid === false ? styles.inputError : ''
                  }`}
                  placeholder="Ej: 12.345.678-5 o 12345678-K"
                  value={formCliente.rut}
                  onChange={(e) =>
                    setFormCliente({ ...formCliente, rut: e.target.value })
                  }
                />
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formField}>
                  <label htmlFor="cliente-telefono">Teléfono</label>
                  <input
                    id="cliente-telefono"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    aria-describedby="cliente-telefono-ayuda"
                    className={styles.inputControl}
                    placeholder="+56 9 1234 5678"
                    value={formCliente.telefono}
                    onChange={(e) =>
                      setFormCliente({ ...formCliente, telefono: e.target.value })
                    }
                  />
                  <span id="cliente-telefono-ayuda" className={styles.ayudaCampo}>Se usa para avisar por WhatsApp</span>
                </div>
                <div className={styles.formField}>
                  <label>Correo electrónico</label>
                  <input
                    type="email"
                    className={styles.inputControl}
                    placeholder="cliente@correo.cl"
                    value={formCliente.email}
                    onChange={(e) =>
                      setFormCliente({ ...formCliente, email: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={cerrarModalCliente}
                  disabled={savingCliente}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingCliente}
                >
                  {savingCliente ? 'Guardando…' : editandoClienteId ? 'Guardar cambios' : 'Guardar cliente'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* Modal Registrar Vehículo */}
      {showModalVehiculo && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard}>
            <div className={styles.modalHeader}>
              <h3>{editandoVehiculoId ? 'Editar vehículo' : 'Nuevo vehículo'}</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={handleCerrarModalVehiculo}
              >
                ✕
              </button>
            </div>

            {vehiculoError && (
              <div className={`${styles.alertBox} ${styles.alertError}`}>{vehiculoError}</div>
            )}
            {vehiculoSuccess && (
              <div className={`${styles.alertBox} ${styles.alertSuccess}`}>{vehiculoSuccess}</div>
            )}

            <form onSubmit={handleSubmitVehiculo} className={styles.formGrid}>
              <div className={styles.formField}>
                <label>
                  <span>Dueño *</span>
                </label>

                {clienteSeleccionadoVehiculo ? (
                  <div className={styles.clientSelectedBox}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--accent-primary)', flexShrink: 0 }}>
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {clienteSeleccionadoVehiculo.nombre}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                          RUT: {clienteSeleccionadoVehiculo.rut} {clienteSeleccionadoVehiculo.telefono ? `• Tel: ${clienteSeleccionadoVehiculo.telefono}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={styles.clientChangeBtn}
                      onClick={() => {
                        setFormVehiculo((prev) => ({ ...prev, clienteId: '' }));
                        setClienteSearchModal('');
                        setShowClienteSuggestions(false);
                      }}
                      title="Cambiar cliente asociado"
                    >
                      Cambiar
                    </button>
                  </div>
                ) : null}
                {editandoVehiculoId && clienteSeleccionadoVehiculo ? (
                  <p className={styles.ayudaCampo}>
                    Si el auto se vendió, usa «Cambiar» para elegir al nuevo dueño. El historial de órdenes se mantiene con la patente.
                  </p>
                ) : null}
                {clienteSeleccionadoVehiculo ? null : (
                  <div style={{ position: 'relative' }} ref={clienteSearchModalRef}>
                    <div className={styles.clientSearchModalWrapper}>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={styles.clientSearchModalIcon}>
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <input
                        type="text"
                        className={styles.inputControl}
                        style={{ paddingLeft: '34px', paddingRight: clienteSearchModal ? '32px' : '14px' }}
                        placeholder="Buscar por nombre o RUT"
                        aria-label="Buscar dueño por nombre o RUT"
                        value={clienteSearchModal}
                        onChange={(e) => {
                          const val = e.target.value;
                          setClienteSearchModal(val);
                          setShowClienteSuggestions(val.trim().length > 0);
                        }}
                        autoFocus
                      />
                      {clienteSearchModal && (
                        <button
                          type="button"
                          className={styles.clientSearchClearBtn}
                          onClick={() => {
                            setClienteSearchModal('');
                            setShowClienteSuggestions(false);
                          }}
                          title="Limpiar búsqueda"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {showClienteSuggestions && clienteSearchModal.trim().length > 0 && (
                      <div className={styles.clientSuggestionsDropdown}>
                        {filteredClientesModal.slice(0, 6).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            className={styles.clientSuggestionItem}
                            onClick={() => {
                              setFormVehiculo((prev) => ({ ...prev, clienteId: c.id }));
                              setShowClienteSuggestions(false);
                              setClienteSearchModal('');
                            }}
                          >
                            <div style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', gap: '2px', minWidth: 0 }}>
                              <span style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-primary)' }}>
                                {c.nombre}
                              </span>
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                RUT: {c.rut} {c.telefono ? `• ${c.telefono}` : ''}
                              </span>
                            </div>
                            <span className={styles.rutBadgeMini}>{c.rut}</span>
                          </button>
                        ))}

                        {filteredClientesModal.length === 0 && (
                          <div style={{ padding: '14px', textAlign: 'center', fontSize: '12.5px', color: 'var(--text-muted)' }}>
                            No hay clientes con «{clienteSearchModal.trim()}».
                          </div>
                        )}
                      </div>
                    )}
                    <p className={styles.ayudaCampo}>
                      ¿Es un cliente nuevo?{' '}
                      <button type="button" className={styles.enlaceAccion} onClick={abrirClienteDesdeVehiculo}>
                        Registrar cliente nuevo
                      </button>
                    </p>
                  </div>
                )}
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formField}>
                  <label>
                    <span>Patente *</span>
                    <span className={styles.fieldHint}>
                      {isPatenteValid === true && (
                        <span className={styles.fieldValid}>✓ Válida</span>
                      )}
                      {isPatenteValid === false && (
                        <span className={styles.fieldInvalid}>✗ Inválida</span>
                      )}
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={7}
                    className={`${styles.inputControl} ${styles.inputMayus} ${
                      isPatenteValid === false ? styles.inputError : ''
                    }`}
                    placeholder="Ej: BBBB10 o AA1000"
                    value={formVehiculo.patente}
                    onChange={(e) =>
                      setFormVehiculo({
                        ...formVehiculo,
                        patente: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </div>

                <div className={styles.formField}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label style={{ margin: 0 }}>N° VIN / Chasis</label>
                    <button
                      type="button"
                      onClick={handleDecodificarVin}
                      disabled={decodificarVinMutation.isPending}
                      className={styles.enlaceAccion}
                      title="Completa marca, modelo y año consultando la base pública NHTSA"
                    >
                      {decodificarVinMutation.isPending ? 'Consultando…' : 'Completar con el VIN'}
                    </button>
                  </div>
                  <input
                    type="text"
                    className={`${styles.inputControl} ${styles.inputMayus}`}
                    placeholder="17 caracteres, opcional"
                    maxLength={17}
                    value={formVehiculo.vin}
                    onChange={(e) => {
                      setFormVehiculo({ ...formVehiculo, vin: e.target.value.toUpperCase() });
                      if (vinFeedback) setVinFeedback(null);
                    }}
                  />
                  {vinFeedback && (
                    <span
                      style={{
                        fontSize: '11px',
                        marginTop: '3px',
                        display: 'block',
                        color: vinFeedback.tipo === 'ok' ? '#10b981' : '#f43f5e',
                        fontWeight: 500,
                      }}
                    >
                      {vinFeedback.texto}
                    </span>
                  )}
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formField}>
                  <label>Marca *</label>
                  <input
                    type="text"
                    required
                    className={styles.inputControl}
                    placeholder="Ej: Toyota, Hyundai"
                    value={formVehiculo.marca}
                    onChange={(e) =>
                      setFormVehiculo({ ...formVehiculo, marca: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formField}>
                  <label>Modelo *</label>
                  <input
                    type="text"
                    required
                    className={styles.inputControl}
                    placeholder="Ej: Yaris, Accent"
                    value={formVehiculo.modelo}
                    onChange={(e) =>
                      setFormVehiculo({ ...formVehiculo, modelo: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className={styles.formRow2}>
                <div className={styles.formField}>
                  <label>Año de fabricación</label>
                  <input
                    type="number"
                    min="1950"
                    max={new Date().getFullYear() + 1}
                    className={styles.inputControl}
                    placeholder="Ej: 2020"
                    value={formVehiculo.anio}
                    onChange={(e) =>
                      setFormVehiculo({ ...formVehiculo, anio: e.target.value })
                    }
                  />
                </div>
                <div className={styles.formField}>
                  <label>Kilometraje (km)</label>
                  <input
                    type="number"
                    min="0"
                    className={styles.inputControl}
                    placeholder="Ej: 45000"
                    value={formVehiculo.kilometraje}
                    onChange={(e) =>
                      setFormVehiculo({
                        ...formVehiculo,
                        kilometraje: e.target.value,
                      })
                    }
                  />
                </div>
              </div>

              <div className={styles.modalFooter}>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={handleCerrarModalVehiculo}
                  disabled={savingVehiculo}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={savingVehiculo}
                >
                  {savingVehiculo ? 'Guardando…' : editandoVehiculoId ? 'Guardar cambios' : 'Guardar vehículo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ficha y Vehículos del Cliente */}
      {showClienteDetailModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalCard} style={{ maxWidth: '620px' }}>
            <div className={styles.modalHeader}>
              <h3>Ficha del cliente</h3>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setShowClienteDetailModal(false)}
                aria-label="Cerrar ficha del cliente"
              >
                ✕
              </button>
            </div>

            {loadingClienteModal ? (
              <p className={styles.fichaCargando}>Cargando ficha del cliente…</p>
            ) : selectedClienteModal ? (
              <div className={styles.ficha}>
                <div className={styles.fichaCabecera}>
                  <div>
                    <h4 className={styles.fichaNombre}>{selectedClienteModal.nombre}</h4>
                    <p className={styles.fichaDato}>
                      Cliente desde el {new Date(selectedClienteModal.creadoEn).toLocaleDateString('es-CL')}
                    </p>
                  </div>
                  <p className={styles.fichaDato}>RUT {selectedClienteModal.rut}</p>
                </div>

                <dl className={styles.fichaContacto}>
                  <div>
                    <dt>Teléfono</dt>
                    <dd>
                      {selectedClienteModal.telefono ? (
                        <a href={`tel:${selectedClienteModal.telefono}`} className={styles.fichaEnlace}>
                          {selectedClienteModal.telefono}
                        </a>
                      ) : (
                        'No registrado'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Correo electrónico</dt>
                    <dd>
                      {selectedClienteModal.email ? (
                        <a href={`mailto:${selectedClienteModal.email}`} className={styles.fichaEnlace}>
                          {selectedClienteModal.email}
                        </a>
                      ) : (
                        'No registrado'
                      )}
                    </dd>
                  </div>
                </dl>

                <div>
                  <div className={styles.fichaSeccion}>
                    <h4 className={styles.fichaSeccionNombre}>
                      Vehículos ({selectedClienteModal.vehiculos?.length || 0})
                    </h4>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => {
                        setShowClienteDetailModal(false);
                        handleAbrirModalVehiculo(selectedClienteModal.id);
                      }}
                    >
                      Agregar vehículo
                    </button>
                  </div>

                  {selectedClienteModal.vehiculos && selectedClienteModal.vehiculos.length > 0 ? (
                    <ul className={styles.clientVehicleList}>
                      {selectedClienteModal.vehiculos.map((v) => (
                        <li key={v.id}>
                          <button
                            type="button"
                            className={styles.clientVehicleCard}
                            onClick={() => {
                              setShowClienteDetailModal(false);
                              handleSelectVehiculo(v);
                            }}
                            aria-label={`Abrir ficha del vehículo ${v.patente}`}
                          >
                            <span className={styles.patentePlateMini}>{v.patente}</span>
                            <span className={styles.clientVehicleInfo}>
                              <span className={styles.clientVehicleTitle}>
                                {v.marca} {v.modelo}
                              </span>
                              <span className={styles.clientVehicleMeta}>
                                {[v.anio, v.kilometraje ? `${v.kilometraje.toLocaleString('es-CL')} km` : null, v.vin ? `VIN ${v.vin}` : null]
                                  .filter(Boolean)
                                  .join(', ') || 'Sin datos técnicos'}
                              </span>
                            </span>
                            <span className={styles.clientVehicleVer}>Ver ficha</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={styles.fichaVacio}>
                      Este cliente todavía no tiene vehículos. Agrégale uno con «Agregar vehículo».
                    </p>
                  )}
                </div>

                <div className={styles.modalFooter}>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => abrirEditarCliente(selectedClienteModal)}
                  >
                    Editar datos
                  </button>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => setShowClienteDetailModal(false)}
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : (
              <p className={styles.fichaError}>No se pudo cargar la ficha. Cierra y vuelve a abrirla.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
