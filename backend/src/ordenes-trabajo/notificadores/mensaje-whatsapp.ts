// Texto del aviso por WhatsApp al cliente, con la etapa en palabras normales.

const NOMBRE_ETAPA: Record<string, string> = {
  RECIBIDO: 'Recibido',
  DIAGNOSTICO: 'Diagnóstico',
  COTIZACION: 'Cotización',
  APROBADO: 'Aprobado',
  EN_REPARACION: 'En reparación',
  CONTROL_CALIDAD: 'Control de calidad',
  ENTREGADO: 'Entregado',
};

export function nombreEtapa(estado: string): string {
  return NOMBRE_ETAPA[estado] ?? estado;
}

export function mensajeWhatsApp(datos: {
  clienteNombre: string;
  codigoOt: string;
  patente: string;
  estado: string;
  detalle?: string;
  taller: string;
}): string {
  return (
    `Estimado(a) ${datos.clienteNombre}:\n\n` +
    `Le informamos desde *${datos.taller}* que su vehículo patente *${datos.patente}* ` +
    `(orden de trabajo #${datos.codigoOt}) se encuentra en la etapa: *${nombreEtapa(datos.estado)}*.\n\n` +
    (datos.detalle ? `*Detalle:* ${datos.detalle}\n\n` : '') +
    `Si tiene dudas o requiere más información, responda directamente a este mensaje. ¡Muchas gracias por su confianza!`
  );
}
