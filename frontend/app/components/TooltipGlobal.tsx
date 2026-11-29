'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from './tooltip-global.module.css';
import { posicionTooltip } from '../../lib/tooltip';

/**
 * Tooltip propio para todo el sistema. Toma el atributo `title` de cualquier
 * elemento al pasar el cursor o enfocarlo con el teclado, lo guarda en
 * `data-tip` y lo quita (así no aparece el tooltip nativo de Windows).
 * Si el elemento no tiene texto visible (botón de solo ícono), el texto pasa
 * a `aria-label` para que el lector de pantalla lo siga anunciando.
 * Se dibuja con posición fija, así ninguna tabla ni modal lo recorta.
 */
export default function TooltipGlobal() {
  const [tip, setTip] = useState<{ texto: string; ancla: DOMRect } | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const burbujaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout> | undefined;
    let actual: Element | null = null;

    function tomarTexto(el: Element): string | null {
      const title = el.getAttribute('title');
      if (title) {
        el.setAttribute('data-tip', title);
        el.removeAttribute('title');
        if (!el.hasAttribute('aria-label') && !(el.textContent || '').trim()) {
          el.setAttribute('aria-label', title);
        }
      }
      return el.getAttribute('data-tip');
    }

    function mostrar(el: Element, demora: number) {
      const texto = tomarTexto(el);
      if (!texto) return;
      actual = el;
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (actual === el && el.isConnected) setTip({ texto, ancla: el.getBoundingClientRect() });
      }, demora);
    }

    function ocultar() {
      actual = null;
      clearTimeout(espera);
      setTip(null);
    }

    function alPasar(e: PointerEvent) {
      if (e.pointerType === 'touch') return;
      const el = (e.target as Element).closest?.('[title], [data-tip]');
      if (el && el !== actual) mostrar(el, 300);
      else if (!el && actual) ocultar();
    }

    function alEnfocar(e: FocusEvent) {
      const el = e.target as Element;
      if (el.matches?.(':focus-visible') && (el.hasAttribute('title') || el.hasAttribute('data-tip'))) mostrar(el, 0);
    }

    function alTeclear(e: KeyboardEvent) {
      if (e.key === 'Escape') ocultar();
    }

    document.addEventListener('pointerover', alPasar);
    document.addEventListener('pointerdown', ocultar);
    document.addEventListener('focusin', alEnfocar);
    document.addEventListener('focusout', ocultar);
    document.addEventListener('keydown', alTeclear);
    window.addEventListener('scroll', ocultar, true);
    return () => {
      clearTimeout(espera);
      document.removeEventListener('pointerover', alPasar);
      document.removeEventListener('pointerdown', ocultar);
      document.removeEventListener('focusin', alEnfocar);
      document.removeEventListener('focusout', ocultar);
      document.removeEventListener('keydown', alTeclear);
      window.removeEventListener('scroll', ocultar, true);
    };
  }, []);

  // Medir la burbuja ya dibujada y ubicarla antes de pintar
  useLayoutEffect(() => {
    if (!tip || !burbujaRef.current) {
      setPos(null);
      return;
    }
    const b = burbujaRef.current.getBoundingClientRect();
    const p = posicionTooltip(tip.ancla, { width: b.width, height: b.height }, { width: window.innerWidth, height: window.innerHeight });
    setPos({ top: p.top, left: p.left });
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={burbujaRef}
      role="tooltip"
      className={styles.burbuja}
      style={pos ? { top: pos.top, left: pos.left } : { top: -9999, left: -9999 }}
    >
      {tip.texto}
    </div>
  );
}
