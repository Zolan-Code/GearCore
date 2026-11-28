import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RolUsuario } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuditoriaService } from '../auditoria/auditoria.service';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { CambiarRolDto } from './dto/cambiar-rol.dto';
import { CambiarEstadoDto } from './dto/cambiar-estado.dto';
import { hashPassword } from '../auth/password';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditoriaService: AuditoriaService,
  ) {}

  /**
   * Listar todos los perfiles de usuario con métricas operativas
   */
  async listarTodos(sortBy?: string, sortOrder: 'asc' | 'desc' = 'desc') {
    const validSortFields = ['nombre', 'email', 'rol', 'activo', 'creadoEn'];
    const orderField = sortBy && validSortFields.includes(sortBy) ? sortBy : 'creadoEn';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    return this.prisma.perfil.findMany({
      orderBy: { [orderField]: orderDirection },
      include: {
        _count: {
          select: { ordenesAsignadas: true },
        },
      },
    });
  }

  /**
   * Crear nuevo usuario con contraseña cifrada en la tabla perfiles (SCRUM-39)
   */
  async crear(dto: CrearUsuarioDto, adminUserId?: string) {
    const emailNorm = dto.email.trim().toLowerCase();

    // 1. Validar unicidad en base de datos local
    const existe = await this.prisma.perfil.findUnique({
      where: { email: emailNorm },
    });
    if (existe) {
      throw new BadRequestException(`Ya existe un usuario registrado con el correo ${emailNorm}.`);
    }

    // 2. Crear registro en tabla perfiles con la contraseña cifrada
    const nuevoPerfil = await this.prisma.perfil.create({
      data: {
        id: randomUUID(),
        passwordHash: await hashPassword(dto.password),
        nombre: dto.nombre.trim(),
        email: emailNorm,
        rol: dto.rol,
        activo: true,
      },
      include: {
        _count: { select: { ordenesAsignadas: true } },
      },
    });

    // 3. Log de Auditoría (SCRUM-41)
    await this.auditoriaService.registrar({
      usuarioId: adminUserId,
      accion: 'CREACION_USUARIO',
      entidad: 'Perfil',
      entidadId: nuevoPerfil.id,
      detalles: `Usuario ${nuevoPerfil.nombre} (${nuevoPerfil.email}) creado con rol [${nuevoPerfil.rol}].`,
    });

    return nuevoPerfil;
  }

  /**
   * Cambiar rol de usuario (SCRUM-39)
   */
  async cambiarRol(id: string, dto: CambiarRolDto, adminUserId?: string) {
    const perfil = await this.prisma.perfil.findUnique({ where: { id } });
    if (!perfil) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado.`);
    }

    if (adminUserId === id && dto.rol !== RolUsuario.ADMINISTRADOR) {
      throw new BadRequestException('Por seguridad, no puedes remover tu propio rol de Administrador.');
    }

    const rolAnterior = perfil.rol;

    // Actualizar en Prisma
    const actualizado = await this.prisma.perfil.update({
      where: { id },
      data: { rol: dto.rol },
      include: {
        _count: { select: { ordenesAsignadas: true } },
      },
    });

    // Log de Auditoría (SCRUM-41)
    await this.auditoriaService.registrar({
      usuarioId: adminUserId,
      accion: 'CAMBIO_ROL',
      entidad: 'Perfil',
      entidadId: id,
      detalles: `Rol modificado de [${rolAnterior}] a [${dto.rol}] para el usuario ${perfil.nombre}.`,
    });

    return actualizado;
  }

  /**
   * Activar o desactivar usuario (SCRUM-39)
   */
  async cambiarEstado(id: string, dto: CambiarEstadoDto, adminUserId?: string) {
    const perfil = await this.prisma.perfil.findUnique({ where: { id } });
    if (!perfil) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado.`);
    }

    if (adminUserId === id && !dto.activo) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta de Administrador.');
    }

    const actualizado = await this.prisma.perfil.update({
      where: { id },
      data: { activo: dto.activo },
      include: {
        _count: { select: { ordenesAsignadas: true } },
      },
    });

    // Log de Auditoría (SCRUM-41)
    await this.auditoriaService.registrar({
      usuarioId: adminUserId,
      accion: 'CAMBIO_ESTADO_USUARIO',
      entidad: 'Perfil',
      entidadId: id,
      detalles: `Estado cambiado a [${dto.activo ? 'ACTIVO' : 'INACTIVO'}] para el usuario ${perfil.nombre}.`,
    });

    return actualizado;
  }

  /**
   * Restablecer la contraseña de un usuario (reemplaza el correo de recuperación de Supabase)
   */
  async restablecerPassword(id: string, password: string, adminUserId?: string) {
    const perfil = await this.prisma.perfil.findUnique({ where: { id } });
    if (!perfil) {
      throw new NotFoundException(`Usuario con ID ${id} no encontrado.`);
    }

    await this.prisma.perfil.update({
      where: { id },
      data: { passwordHash: await hashPassword(password) },
    });

    await this.auditoriaService.registrar({
      usuarioId: adminUserId,
      accion: 'RESTABLECER_PASSWORD',
      entidad: 'Perfil',
      entidadId: id,
      detalles: `Contraseña restablecida para el usuario ${perfil.nombre}.`,
    });

    return { ok: true };
  }
}
