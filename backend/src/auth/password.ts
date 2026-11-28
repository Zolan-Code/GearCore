import { compare, hash } from 'bcryptjs';

// bcrypt: el mismo formato que usaba Supabase Auth, así las contraseñas migradas siguen sirviendo
export const hashPassword = (password: string) => hash(password, 10);
export const passwordCorrecta = (password: string, passwordHash: string | null) =>
  passwordHash ? compare(password, passwordHash) : Promise.resolve(false);
