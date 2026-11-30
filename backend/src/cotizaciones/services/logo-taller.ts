/**
 * Logo del taller para el PDF. Se descarga desde la dirección configurada en
 * Ajustes (solo la edita un administrador) y se guarda en memoria.
 * Si la dirección no responde, no es PNG/JPG o es muy pesada, el PDF sale sin logo.
 */
const LIMITE_BYTES = 2 * 1024 * 1024;
const ESPERA_MS = 4000;

// shortcut: caché en memoria por proceso y sin vencimiento; si el logo cambia
// en la misma dirección, se ve al reiniciar el backend. Para algo más, guardar el archivo en la base.
const cache = new Map<string, Buffer | null>();

/** pdfkit solo dibuja PNG y JPEG: se reconocen por sus primeros bytes. */
export function esImagenSoportada(datos: Uint8Array): boolean {
  const png = datos.length > 8 && datos[0] === 0x89 && datos[1] === 0x50 && datos[2] === 0x4e && datos[3] === 0x47;
  const jpg = datos.length > 3 && datos[0] === 0xff && datos[1] === 0xd8 && datos[2] === 0xff;
  return png || jpg;
}

/** Logo subido desde el dispositivo: viene como data URL (data:image/png;base64,...). */
export function logoDesdeDataUrl(valor: string): Buffer | null {
  const m = /^data:image\/(png|jpe?g);base64,([A-Za-z0-9+/=\s]+)$/i.exec(valor);
  if (!m) return null;
  const datos = Buffer.from(m[2], 'base64');
  return datos.length <= LIMITE_BYTES && esImagenSoportada(datos) ? datos : null;
}

export async function cargarLogo(url: string | null | undefined): Promise<Buffer | null> {
  if (url?.startsWith('data:')) return logoDesdeDataUrl(url);
  if (!url || !/^https?:\/\//i.test(url)) return null;
  if (cache.has(url)) return cache.get(url) ?? null;

  let logo: Buffer | null = null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(ESPERA_MS), redirect: 'follow' });
    const largo = Number(res.headers.get('content-length') || 0);
    if (res.ok && largo <= LIMITE_BYTES) {
      const datos = new Uint8Array(await res.arrayBuffer());
      if (datos.length <= LIMITE_BYTES && esImagenSoportada(datos)) logo = Buffer.from(datos);
    }
  } catch {
    logo = null; // sin red, dirección caída o demasiado lenta: el PDF sale igual
  }
  cache.set(url, logo);
  return logo;
}
