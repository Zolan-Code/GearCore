import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { IsEmail, IsString } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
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
  constructor(private readonly prisma: PrismaService) {}

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    const perfil = await this.prisma.perfil.findUnique({
      where: { email: dto.email.trim().toLowerCase() },
      omit: { passwordHash: false },
    });

    const valido = !!perfil?.activo && (await passwordCorrecta(dto.password, perfil.passwordHash));
    if (!perfil || !valido) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }

    return { token: firmarToken(perfil.id) };
  }
}
