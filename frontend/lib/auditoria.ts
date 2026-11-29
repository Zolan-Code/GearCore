// Nombres legibles para los registros de auditoría que guarda el backend.

export const NOMBRE_ACCION: Record<string, string> = {
  CREACION_USUARIO: 'Usuario creado',
  CAMBIO_ROL: 'Rol cambiado',
  CAMBIO_ESTADO_USUARIO: 'Estado de cuenta',
  RESTABLECER_PASSWORD: 'Contraseña restablecida',
  CREAR_COTIZACION: 'Cotización creada',
  ACTUALIZAR_COTIZACION: 'Cotización editada',
  CAMBIO_ESTADO_COTIZACION: 'Estado de cotización',
  CAMBIO_PRECIO: 'Precio cambiado',
  CREACION_REPUESTO: 'Artículo creado',
  AJUSTE_STOCK: 'Ajuste de stock',
  IMPORTACION_INVENTARIO: 'Importación de inventario',
  ELIMINACION_REPUESTO: 'Artículo eliminado',
  ELIMINACION_OT: 'Orden eliminada',
  ACTUALIZAR_CONFIGURACION_TALLER: 'Ajustes del taller',
};

export const NOMBRE_MODULO: Record<string, string> = {
  Perfil: 'Usuarios',
  Cotizacion: 'Cotizaciones',
  Repuesto: 'Inventario',
  OrdenTrabajo: 'Órdenes',
  ConfiguracionTaller: 'Ajustes',
};

// Códigos que el backend guarda entre corchetes dentro del detalle
export const NOMBRE_CODIGO: Record<string, string> = {
  ADMINISTRADOR: 'Administrador',
  RECEPCIONISTA: 'Asesor de servicios',
  MECANICO: 'Mecánico',
  ACTIVO: 'activa',
  INACTIVO: 'desactivada',
};

const ESTADOS_COTIZACION: Record<string, string> = {
  BORRADOR: 'Borrador',
  ENVIADA: 'Enviada',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  VENCIDA: 'Vencida',
};

export function detalleLegible(texto: string): string {
  return texto
    .replace(/\[([A-Z_]+)\]/g, (m, c: string) => NOMBRE_CODIGO[c] ?? m)
    .replace(/\b(BORRADOR|ENVIADA|APROBADA|RECHAZADA|VENCIDA)\b/g, (c) => ESTADOS_COTIZACION[c]);
}
