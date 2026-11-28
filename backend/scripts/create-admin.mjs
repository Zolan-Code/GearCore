// Crea los usuarios de prueba en la base local (no cambia la contraseña de los que ya existen).
// Uso: npm run seed:users
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';

process.loadEnvFile?.();
const prisma = new PrismaClient();

const defaultUsers = [
  { email: 'admin@gearcore.cl', nombre: 'Administrador Principal', rol: 'ADMINISTRADOR' },
  { email: 'recepcion@gearcore.cl', nombre: 'Recepcionista Taller', rol: 'RECEPCIONISTA' },
  { email: 'mecanico@gearcore.cl', nombre: 'Mecánico Jefe', rol: 'MECANICO' },
];
const PASSWORD = 'Password123!';

for (const u of defaultUsers) {
  const existe = await prisma.perfil.findUnique({ where: { email: u.email } });
  if (existe) {
    console.log(`- ${u.email} ya existe, se deja igual`);
    continue;
  }
  await prisma.perfil.create({
    data: { id: randomUUID(), ...u, activo: true, passwordHash: await bcrypt.hash(PASSWORD, 10) },
  });
  console.log(`- ${u.email} creado con rol ${u.rol} (clave: ${PASSWORD})`);
}

await prisma.$disconnect();
