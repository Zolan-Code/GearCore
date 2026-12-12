-- Cambios que se aplicaron con `prisma db push` y nunca quedaron en una migración.
-- Con esto, `prisma migrate deploy` sobre una base vacía deja el mismo esquema que schema.prisma.
-- Las tablas de repuestos se renombran (no se borran) para conservar datos de bases antiguas.

-- CreateEnum
CREATE TYPE "TipoItemInventario" AS ENUM ('REPUESTO', 'INSUMO');

-- CreateEnum
CREATE TYPE "TipoMovimientoStock" AS ENUM ('ENTRADA_MANUAL', 'SALIDA_OT', 'DEVOLUCION_OT', 'AJUSTE_FISICO', 'IMPORTACION_MASIVA');

-- Repuesto -> repuestos
ALTER TABLE "Repuesto" RENAME TO "repuestos";
ALTER TABLE "repuestos" RENAME CONSTRAINT "Repuesto_pkey" TO "repuestos_pkey";
ALTER INDEX "Repuesto_codigo_key" RENAME TO "repuestos_codigo_key";
ALTER TABLE "repuestos" ADD COLUMN "tipo" "TipoItemInventario" NOT NULL DEFAULT 'REPUESTO';

-- DetalleOTRepuesto -> detalles_ot_repuestos (borrar la OT ahora borra su detalle)
ALTER TABLE "DetalleOTRepuesto" DROP CONSTRAINT "DetalleOTRepuesto_ordenId_fkey";
ALTER TABLE "DetalleOTRepuesto" DROP CONSTRAINT "DetalleOTRepuesto_repuestoId_fkey";
ALTER TABLE "DetalleOTRepuesto" RENAME TO "detalles_ot_repuestos";
ALTER TABLE "detalles_ot_repuestos" RENAME CONSTRAINT "DetalleOTRepuesto_pkey" TO "detalles_ot_repuestos_pkey";
ALTER TABLE "detalles_ot_repuestos" ADD CONSTRAINT "detalles_ot_repuestos_ordenId_fkey" FOREIGN KEY ("ordenId") REFERENCES "OrdenTrabajo"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "detalles_ot_repuestos" ADD CONSTRAINT "detalles_ot_repuestos_repuestoId_fkey" FOREIGN KEY ("repuestoId") REFERENCES "repuestos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "OrdenTrabajo" ADD COLUMN     "diagnostico" TEXT,
ADD COLUMN     "elementosValor" TEXT,
ADD COLUMN     "fotosDiagnostico" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "kilometrajeRecepcion" INTEGER,
ADD COLUMN     "nivelCombustible" TEXT,
ADD COLUMN     "rayonesCarroceria" TEXT,
ADD COLUMN     "trabajoRealizado" TEXT;

-- AlterTable
ALTER TABLE "perfiles" ADD COLUMN     "passwordHash" TEXT;

-- CreateTable
CREATE TABLE "movimientos_inventario" (
    "id" TEXT NOT NULL,
    "repuestoId" TEXT NOT NULL,
    "tipo" "TipoMovimientoStock" NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "stockAnterior" INTEGER NOT NULL,
    "stockNuevo" INTEGER NOT NULL,
    "motivo" TEXT,
    "ordenTrabajoId" TEXT,
    "usuarioId" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "movimientos_inventario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_auditoria" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "accion" TEXT NOT NULL,
    "entidad" TEXT NOT NULL,
    "entidadId" TEXT,
    "detalles" TEXT,
    "ip" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registros_auditoria_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_repuestoId_fkey" FOREIGN KEY ("repuestoId") REFERENCES "repuestos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "movimientos_inventario" ADD CONSTRAINT "movimientos_inventario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "perfiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_auditoria" ADD CONSTRAINT "registros_auditoria_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "perfiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
