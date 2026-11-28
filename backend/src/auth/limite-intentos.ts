// Cuenta los inicios de sesión fallidos por correo y bloquea tras `max` fallos dentro de la ventana.
// shortcut: vive en memoria (se reinicia con el servidor y no se comparte entre instancias);
// pasar a la base de datos o Redis si el backend llega a correr con más de una instancia.
export class LimiteIntentos {
  private fallos = new Map<string, { cantidad: number; desde: number }>();
  private readonly max: number;
  private readonly ventanaMs: number;

  constructor(max = 5, ventanaMs = 15 * 60_000) {
    this.max = max;
    this.ventanaMs = ventanaMs;
  }

  /** Milisegundos que faltan para poder intentar de nuevo; 0 si puede intentar ya. */
  esperaRestante(clave: string, ahora = Date.now()): number {
    const f = this.fallos.get(clave);
    if (!f || f.cantidad < this.max) return 0;
    return Math.max(0, f.desde + this.ventanaMs - ahora);
  }

  registrarFallo(clave: string, ahora = Date.now()) {
    const f = this.fallos.get(clave);
    if (!f || ahora - f.desde >= this.ventanaMs) {
      this.fallos.set(clave, { cantidad: 1, desde: ahora });
    } else {
      f.cantidad++;
    }

    // Evita que el mapa crezca sin límite si alguien prueba miles de correos distintos
    if (this.fallos.size > 10_000) {
      for (const [k, v] of this.fallos) {
        if (ahora - v.desde >= this.ventanaMs) this.fallos.delete(k);
      }
    }
  }

  limpiar(clave: string) {
    this.fallos.delete(clave);
  }
}
