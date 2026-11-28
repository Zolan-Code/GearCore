// Token de sesión emitido por el backend (POST /auth/login). Vence a las 12 horas.
const CLAVE = 'gearcore_token';

export function obtenerToken(): string | null {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

export function guardarToken(token: string) {
  localStorage.setItem(CLAVE, token);
}

export function borrarToken() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Sin acceso a localStorage: no hay nada que borrar
  }
}
