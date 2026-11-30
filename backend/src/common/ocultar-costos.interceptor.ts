import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { map } from 'rxjs';
import { quitarCostos } from './ocultar-costos';

/**
 * Para el rol MECANICO quita de toda respuesta JSON los costos y márgenes del
 * taller (precio de compra, margen, costo de mano de obra...). Un solo lugar:
 * cubre inventario, órdenes con sus repuestos y cualquier endpoint futuro.
 * Las respuestas enviadas con @Res() (PDF) no pasan por aquí.
 */
@Injectable()
export class OcultarCostosInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const rol = context.switchToHttp().getRequest()?.user?.rol;
    if (rol !== 'MECANICO') return next.handle();
    return next.handle().pipe(map(quitarCostos));
  }
}
