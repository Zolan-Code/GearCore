import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { verificarToken } from './token';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Falta el token de autenticación.');
    }

    const usuarioId = verificarToken(authHeader.slice(7));
    if (!usuarioId) {
      throw new UnauthorizedException('Token inválido o expirado.');
    }

    // Se revisa en cada petición: un usuario desactivado pierde el acceso al instante
    const perfil = await this.prisma.perfil.findUnique({
      where: { id: usuarioId },
      select: { id: true, email: true, rol: true, activo: true },
    });
    if (!perfil?.activo) {
      throw new UnauthorizedException('Usuario inactivo o inexistente.');
    }

    request.user = { id: perfil.id, email: perfil.email, rol: perfil.rol };
    return true;
  }
}
