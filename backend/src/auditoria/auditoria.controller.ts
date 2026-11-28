import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RolUsuario } from '@prisma/client';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AuditoriaService } from './auditoria.service';

@Controller('auditoria')
@UseGuards(AuthGuard, RolesGuard)
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  @Roles(RolUsuario.ADMINISTRADOR)
  async listar(
    @Query('limite') limite?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    const lim = limite ? parseInt(limite, 10) : 100;
    return this.auditoriaService.listar(lim, sortBy, sortOrder);
  }
}
