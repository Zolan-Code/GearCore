import { createHmac, timingSafeEqual } from 'crypto';

// JWT HS256 mínimo: el token solo lleva el id del usuario y su vencimiento.
const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

function firma(datos: string): string {
  const secreto = process.env.JWT_SECRET;
  if (!secreto || secreto.length < 32) {
    throw new Error('JWT_SECRET falta o tiene menos de 32 caracteres en backend/.env');
  }
  return createHmac('sha256', secreto).update(datos).digest('base64url');
}

export function firmarToken(usuarioId: string, horas = 12): string {
  const exp = Math.floor(Date.now() / 1000) + horas * 3600;
  const payload = Buffer.from(JSON.stringify({ sub: usuarioId, exp })).toString('base64url');
  return `${HEADER}.${payload}.${firma(`${HEADER}.${payload}`)}`;
}

/** Devuelve el id del usuario si el token es auténtico y no venció; si no, null. */
export function verificarToken(token: string): string | null {
  const [header, payload, recibida] = token.split('.');
  if (!header || !payload || !recibida) return null;

  const a = Buffer.from(firma(`${header}.${payload}`));
  const b = Buffer.from(recibida);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return typeof sub === 'string' && typeof exp === 'number' && exp > Date.now() / 1000 ? sub : null;
  } catch {
    return null;
  }
}
