import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { IsEmail, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { LimiteIntentos } from './limite-intentos';
import { passwordCorrecta } from './password';
import { firmarToken } from './token';

class LoginDto {
  @IsEmail({}, { message: 'El correo electrónico no es válido.' })
  email: string;

  @IsString()
  password: string;
}

@Controller('auth')
export class AuthController {
  // Por correo y no por IP: detrás del proxy de Render la IP no es confiable.
  // Contra: alguien podría bloquear 15 min una cuenta ajena a propósito.
  private readonly intentos = new LimiteIntentos();

  constructor(private readonly prisma: PrismaService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();

    const espera = this.intentos.esperaRestante(email);
    if (espera > 0) {
      throw new HttpException(
        `Demasiados intentos fallidos. Intenta de nuevo en ${Math.ceil(espera / 60_000)} minuto(s).`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const perfil = await this.prisma.perfil.findUnique({
      where: { email },
      omit: { passwordHash: false },
    });

    const valido = !!perfil?.activo && (await passwordCorrecta(dto.password, perfil.passwordHash));
    if (!perfil || !valido) {
      this.intentos.registrarFallo(email);
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    this.intentos.limpiar(email);
    return { token: firmarToken(perfil.id) };
  }
}
