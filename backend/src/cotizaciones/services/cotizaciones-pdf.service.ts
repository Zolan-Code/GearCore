import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../../prisma/prisma.service';
import { cargarLogo } from './logo-taller';

export interface ItemPdfData {
  descripcion: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  tipo: string;
}

export interface CotizacionPdfData {
  numero: number;
  creadoEn: Date | string;
  validezDias: number;
  fechaVencimiento?: Date | string | null;
  observaciones?: string | null;
  ordenTrabajo: {
    id: string;
    fallaReportada: string;
    vehiculo: {
      patente: string;
      marca: string;
      modelo: string;
      anio?: number | null;
      kilometraje?: number | null;
      cliente: {
        nombre: string;
        rut: string;
        telefono?: string | null;
        email?: string | null;
      };
    };
  };
  subtotalRepuestos: number;
  subtotalManoObra: number;
  subtotalOtros: number;
  descuento: number;
  subtotalNeto: number;
  aplicaIva: boolean;
  iva: number;
  total: number;
  items: ItemPdfData[];
}

@Injectable()
export class CotizacionesPdfService {
  constructor(private readonly prisma: PrismaService) {}

  async generarPdf(data: CotizacionPdfData): Promise<Buffer> {
    let configTaller: any = null;
    try {
      configTaller = await this.prisma.configuracionTaller.findUnique({
        where: { id: 'taller-config' },
      });
    } catch (err) {
      console.error('Error al leer configuracion en PDF:', err);
    }

    const nombreTaller = configTaller?.nombreComercial || 'GearCore';
    const logo = await cargarLogo(configTaller?.logoUrl);
    const ivaPorc = configTaller?.ivaPorDefecto ?? 19;
    const lineasTaller = [
      configTaller?.rut ? `RUT ${configTaller.rut}` : '',
      configTaller?.direccion || '',
      [configTaller?.telefono, configTaller?.email].filter(Boolean).join('     '),
    ].filter(Boolean);

    // Paleta sobria, la misma del sistema
    const TINTA = '#23262b';
    const GRIS = '#5b616a';
    const GRIS_CLARO = '#8a9099';
    const LINEA = '#d5d9de';
    const LINEA_SUAVE = '#e8eaed';

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 40, size: 'LETTER' });
        const buffers: Buffer[] = [];

        doc.on('data', (chunk) => buffers.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(buffers)));
        doc.on('error', (err) => reject(err));

        const IZQ = 40;
        const DER = 572;
        const ANCHO = DER - IZQ;

        // Montos en pesos sin decimales; la moneda se aclara al pie
        const moneda = (val: number) => `$${Math.round(val || 0).toLocaleString('es-CL')}`;
        const fecha = (f: Date | string) =>
          new Date(f).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Santiago' });
        const vence =
          data.fechaVencimiento ??
          new Date(new Date(data.creadoEn).getTime() + data.validezDias * 24 * 60 * 60 * 1000);

        // ================= ENCABEZADO =================
        // Logo del taller (si se configuró y se pudo cargar) a la izquierda del nombre
        let xTaller = IZQ;
        if (logo) {
          try {
            doc.image(logo, IZQ, 38, { fit: [60, 60], valign: 'center' });
            xTaller = IZQ + 74;
          } catch {
            // archivo dañado: se omite el logo y el PDF sale igual
          }
        }
        const anchoTaller = 332 - xTaller;
        doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(18).text(nombreTaller, xTaller, 40, { width: anchoTaller });
        doc.font('Helvetica').fontSize(8.5).fillColor(GRIS);
        let yTaller = doc.y + 4;
        for (const linea of lineasTaller) {
          doc.text(linea, xTaller, yTaller, { width: anchoTaller });
          yTaller = doc.y + 1;
        }
        if (xTaller !== IZQ) yTaller = Math.max(yTaller, 98);

        doc.fillColor(GRIS).font('Helvetica').fontSize(9).text('Cotización', 372, 40, { width: 200, align: 'right' });
        doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(20).text(`N° ${String(data.numero).padStart(5, '0')}`, 372, 52, { width: 200, align: 'right' });
        doc.font('Helvetica').fontSize(8.5).fillColor(GRIS);
        doc.text(`Emitida el ${fecha(data.creadoEn)}`, 372, 78, { width: 200, align: 'right' });
        doc.text(`Válida hasta el ${fecha(vence)}`, 372, 90, { width: 200, align: 'right' });

        const yRegla = Math.max(yTaller, 104) + 10;
        doc.moveTo(IZQ, yRegla).lineTo(DER, yRegla).lineWidth(1).strokeColor(TINTA).stroke();

        // ================= CLIENTE Y VEHÍCULO =================
        const bloque = (titulo: string, x: number, y: number, filas: [string, string][]) => {
          doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(9.5).text(titulo, x, y);
          let yy = y + 17;
          for (const [etiqueta, valor] of filas) {
            doc.fillColor(GRIS_CLARO).font('Helvetica').fontSize(8.5).text(etiqueta, x, yy, { width: 72 });
            doc.fillColor(TINTA).font('Helvetica').fontSize(9).text(valor, x + 74, yy, { width: 176 });
            yy = Math.max(doc.y, yy + 13) + 3;
          }
          return yy;
        };

        const v = data.ordenTrabajo.vehiculo;
        const yDatos = yRegla + 16;
        const finCliente = bloque('Cliente', IZQ, yDatos, [
          ['Nombre', v.cliente.nombre],
          ['RUT', v.cliente.rut],
          ['Teléfono', v.cliente.telefono || 'Sin registrar'],
          ['Correo', v.cliente.email || 'Sin registrar'],
        ]);
        const finVehiculo = bloque('Vehículo', 322, yDatos, [
          ['Vehículo', `${v.marca} ${v.modelo}${v.anio ? ` (${v.anio})` : ''}`],
          ['Patente', v.patente],
          ['Kilometraje', v.kilometraje ? `${v.kilometraje.toLocaleString('es-CL')} km` : 'Sin registrar'],
          ['Orden', `#${data.ordenTrabajo.id.slice(0, 8).toUpperCase()}`],
        ]);

        // Motivo de ingreso: lo que el cliente pidió revisar
        let y = Math.max(finCliente, finVehiculo) + 8;
        if (data.ordenTrabajo.fallaReportada) {
          doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(9.5).text('Motivo de ingreso', IZQ, y);
          doc.fillColor(GRIS).font('Helvetica').fontSize(9).text(data.ordenTrabajo.fallaReportada, IZQ, y + 15, { width: ANCHO });
          y = doc.y + 18;
        }

        // ================= DETALLE =================
        const COL = {
          tipo: { x: IZQ, w: 78 },
          detalle: { x: IZQ + 82, w: 236 },
          cant: { x: 360, w: 38 },
          precio: { x: 404, w: 80 },
          subtotal: { x: 490, w: 82 },
        };
        const encabezadoTabla = (yy: number) => {
          doc.fillColor(GRIS).font('Helvetica-Bold').fontSize(8.5);
          doc.text('Tipo', COL.tipo.x, yy, { width: COL.tipo.w });
          doc.text('Detalle', COL.detalle.x, yy, { width: COL.detalle.w });
          doc.text('Cant.', COL.cant.x, yy, { width: COL.cant.w, align: 'right' });
          doc.text('Precio unit.', COL.precio.x, yy, { width: COL.precio.w, align: 'right' });
          doc.text('Subtotal', COL.subtotal.x, yy, { width: COL.subtotal.w, align: 'right' });
          doc.moveTo(IZQ, yy + 15).lineTo(DER, yy + 15).lineWidth(1).strokeColor(TINTA).stroke();
          return yy + 22;
        };

        y = encabezadoTabla(y);
        data.items.forEach((item) => {
          doc.font('Helvetica').fontSize(9);
          const alto = Math.max(20, Math.ceil(doc.heightOfString(item.descripcion, { width: COL.detalle.w, lineGap: 2 })) + 10);
          if (y + alto > 660) {
            doc.addPage();
            y = encabezadoTabla(50);
            doc.font('Helvetica').fontSize(9); // el encabezado deja la fuente en negrita
          }
          const tipo = item.tipo === 'REPUESTO' ? 'Repuesto' : item.tipo === 'MANO_DE_OBRA' ? 'Mano de obra' : 'Servicio';
          doc.fillColor(GRIS).text(tipo, COL.tipo.x, y, { width: COL.tipo.w });
          doc.fillColor(TINTA).text(item.descripcion, COL.detalle.x, y, { width: COL.detalle.w, lineGap: 2 });
          doc.text(String(item.cantidad), COL.cant.x, y, { width: COL.cant.w, align: 'right' });
          doc.text(moneda(item.precioUnitario), COL.precio.x, y, { width: COL.precio.w, align: 'right' });
          doc.text(moneda(item.subtotal), COL.subtotal.x, y, { width: COL.subtotal.w, align: 'right' });
          y += alto;
          doc.moveTo(IZQ, y - 5).lineTo(DER, y - 5).lineWidth(0.5).strokeColor(LINEA_SUAVE).stroke();
        });

        // ================= TOTALES Y OBSERVACIONES =================
        y += 10;
        if (y > 620) {
          doc.addPage();
          y = 50;
        }
        const yTotales = y;

        if (data.observaciones) {
          doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(9.5).text('Observaciones', IZQ, yTotales);
          doc.fillColor(GRIS).font('Helvetica').fontSize(8.5).text(data.observaciones, IZQ, yTotales + 15, { width: 290, lineGap: 1.5 });
        }

        const filaTotal = (etiqueta: string, valor: string, yy: number) => {
          doc.text(etiqueta, 372, yy, { width: 110 });
          doc.text(valor, 482, yy, { width: 90, align: 'right' });
          return yy + 15;
        };
        doc.fillColor(GRIS).font('Helvetica').fontSize(9);
        let yt = filaTotal('Repuestos', moneda(data.subtotalRepuestos), yTotales);
        yt = filaTotal('Mano de obra', moneda(data.subtotalManoObra), yt);
        if (data.descuento > 0) yt = filaTotal('Descuento', `-${moneda(data.descuento)}`, yt);
        if (data.aplicaIva) {
          yt = filaTotal('Neto', moneda(data.subtotalNeto), yt);
          yt = filaTotal(`IVA (${ivaPorc}%)`, moneda(data.iva), yt);
        }
        doc.moveTo(372, yt + 1).lineTo(DER, yt + 1).lineWidth(1).strokeColor(TINTA).stroke();
        doc.fillColor(TINTA).font('Helvetica-Bold').fontSize(12);
        doc.text('Total', 372, yt + 8, { width: 110 });
        doc.text(moneda(data.total), 452, yt + 8, { width: 120, align: 'right' });

        // ================= FIRMAS Y PIE =================
        const yFirmas = Math.max(yt + 70, 680);
        doc.moveTo(70, yFirmas).lineTo(250, yFirmas).lineWidth(0.8).strokeColor(LINEA).stroke();
        doc.moveTo(352, yFirmas).lineTo(532, yFirmas).lineWidth(0.8).strokeColor(LINEA).stroke();
        doc.fillColor(GRIS).font('Helvetica').fontSize(8);
        doc.text(`Firma y timbre de ${nombreTaller}`, 70, yFirmas + 5, { width: 180, align: 'center' });
        doc.text('Aprobación y firma del cliente', 352, yFirmas + 5, { width: 180, align: 'center' });

        doc.fillColor(GRIS_CLARO).fontSize(7.5).text('Valores en pesos chilenos (CLP).', IZQ, yFirmas + 34, { width: ANCHO });

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}
