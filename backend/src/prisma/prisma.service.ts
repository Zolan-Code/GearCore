import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient<{ omit: { perfil: { passwordHash: true } } }>
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    // El hash de la contraseña nunca sale en ninguna consulta, salvo que se pida explícitamente
    super({ omit: { perfil: { passwordHash: true } } });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
