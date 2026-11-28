import { borrarToken, obtenerToken } from './sesion';

function getNormalizedApiUrl(): string {
  let url = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api').trim();
  // Quitar barras finales
  url = url.replace(/\/+$/, '');
  // Asegurar que termine en /api (el prefijo global de NestJS)
  if (!url.endsWith('/api')) {
    url = `${url}/api`;
  }
  return url;
}

function buildRequestUrl(endpoint: string): string {
  const base = getNormalizedApiUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${cleanEndpoint}`;
}

/**
 * Token vencido o usuario desactivado: se cierra la sesión y se vuelve al login.
 */
function sesionExpirada() {
  borrarToken();
  if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
}

export async function fetchWithAuth<T = any>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = obtenerToken();

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = buildRequestUrl(endpoint);
  
  // Timeout de 30 segundos para soportar operaciones transaccionales
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } catch (fetchErr: any) {
    if (fetchErr?.name === 'AbortError' || fetchErr?.message?.includes('aborted')) {
      throw new Error('Tiempo de espera agotado al conectar con el servidor (timeout de 30s). Por favor reintente.');
    }
    throw fetchErr;
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 401 && token) {
    sesionExpirada();
  }

  const responseData = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(responseData?.message)
      ? responseData.message.join(' | ')
      : responseData?.message || `Error en la petición (${response.status})`;
    throw new Error(message);
  }

  return responseData;
}

export async function fetchBlobWithAuth(
  endpoint: string,
  options: RequestInit = {},
): Promise<Blob> {
  const token = obtenerToken();

  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = buildRequestUrl(endpoint);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
  } catch (fetchErr: any) {
    if (fetchErr?.name === 'AbortError' || fetchErr?.message?.includes('aborted')) {
      throw new Error('Tiempo de espera agotado al descargar el documento (timeout de 30s). Por favor reintente.');
    }
    throw fetchErr;
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 401 && token) {
    sesionExpirada();
  }

  if (!response.ok) {
    const errorJson = await response.json().catch(() => null);
    const message = Array.isArray(errorJson?.message)
      ? errorJson.message.join(' | ')
      : errorJson?.message || `Error al descargar el archivo (${response.status} ${response.statusText})`;
    throw new Error(message);
  }

  return response.blob();
}

