'use client';

import React, { useState, useEffect } from 'react';
import styles from './vehicle-photo.module.css';
import { tipoCarroceria, NOMBRE_CARROCERIA, type Carroceria } from '../../lib/carroceria';

interface VehiclePhotoProps {
  marca: string;
  modelo: string;
  className?: string;
}

// Siluetas laterales (viewBox 0 0 240 100): carrocería, ventanas y ruedas
const SILUETAS: Record<Carroceria, { cuerpo: string; ventanas: string[]; ruedas: [number, number, number, number] }> = {
  sedan: {
    cuerpo:
      'M18 74 L18 62 Q19 55 28 53 L70 50 Q86 32 110 30 L150 30 Q166 31 180 48 L212 54 Q224 56 226 64 L226 74 Q226 78 222 78 L198 78 A16 16 0 0 0 166 78 L74 78 A16 16 0 0 0 42 78 L22 78 Q18 78 18 74 Z',
    ventanas: ['M78 49 Q91 36 110 35 L128 35 L128 49 Z', 'M133 35 L149 35 Q161 36 172 49 L133 49 Z'],
    ruedas: [58, 182, 78, 13],
  },
  hatchback: {
    cuerpo:
      'M34 74 L34 60 Q35 52 42 48 L58 34 Q64 30 74 30 L136 30 Q150 31 164 47 L196 52 Q207 54 209 62 L209 74 Q209 78 205 78 L188 78 A16 16 0 0 0 156 78 L86 78 A16 16 0 0 0 54 78 L38 78 Q34 78 34 74 Z',
    ventanas: ['M52 46 L63 35 L102 35 L102 46 Z', 'M107 35 L135 35 Q146 36 156 46 L107 46 Z'],
    ruedas: [70, 172, 78, 13],
  },
  suv: {
    cuerpo:
      'M16 72 L16 50 Q17 40 26 38 L36 24 Q38 20 46 20 L160 20 Q170 21 182 38 L214 44 Q226 46 228 56 L228 72 Q228 76 224 76 L200 76 A17 17 0 0 0 166 76 L76 76 A17 17 0 0 0 42 76 L20 76 Q16 76 16 72 Z',
    ventanas: ['M38 37 L47 25 L100 25 L100 37 Z', 'M105 25 L158 25 Q166 26 176 37 L105 37 Z'],
    ruedas: [59, 183, 76, 15],
  },
  pickup: {
    cuerpo:
      'M16 72 L16 46 L98 46 L104 26 Q106 22 114 22 L150 22 Q160 23 172 40 L212 46 Q226 48 228 58 L228 72 Q228 76 224 76 L202 76 A17 17 0 0 0 168 76 L80 76 A17 17 0 0 0 46 76 L20 76 Q16 76 16 72 Z',
    ventanas: ['M108 40 L113 27 L139 27 L139 40 Z', 'M144 27 L150 27 Q158 28 167 40 L144 40 Z'],
    ruedas: [63, 185, 76, 15],
  },
};

function Silueta({ tipo, tenue }: { tipo: Carroceria; tenue?: boolean }) {
  const s = SILUETAS[tipo];
  const [x1, x2, y, r] = s.ruedas;
  return (
    <svg viewBox="0 0 240 100" className={`${styles.silueta} ${tenue ? styles.tenue : ''}`} aria-hidden="true">
      <ellipse cx="120" cy="92" rx="104" ry="4" className={styles.sombra} />
      <path d={s.cuerpo} className={styles.cuerpo} />
      {s.ventanas.map((d) => (
        <path key={d} d={d} className={styles.ventana} />
      ))}
      {[x1, x2].map((x) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} className={styles.rueda} />
          <circle cx={x} cy={y} r={r * 0.38} className={styles.llanta} />
        </g>
      ))}
    </svg>
  );
}

// Caché en memoria para no repetir peticiones a Wikipedia
const photoCache: Record<string, string | null> = {};

async function buscarFoto(term: string): Promise<string | null> {
  // 1 y 2. Página exacta en Wikipedia en español y luego en inglés
  for (const idioma of ['es', 'en']) {
    const res = await fetch(`https://${idioma}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(term)}`);
    if (res.ok) {
      const data = await res.json();
      const img = data.thumbnail?.source || data.originalimage?.source;
      if (img) return img;
    }
  }

  // 3. Búsqueda por término si el título no es idéntico
  const res = await fetch(
    `https://es.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(
      term,
    )}&gsrlimit=1&prop=pageimages&pithumbsize=400`,
  );
  if (res.ok) {
    const pages = (await res.json()).query?.pages;
    const primera: any = pages ? Object.values(pages)[0] : null;
    if (primera?.thumbnail?.source) return primera.thumbnail.source;
  }
  return null;
}

/**
 * Imagen del vehículo en la ficha: foto real de Wikipedia si existe;
 * si no hay foto (o no hay internet), una silueta lateral según el tipo de carrocería.
 */
export default function VehiclePhoto({ marca, modelo, className }: VehiclePhotoProps) {
  const term = `${marca.trim()} ${modelo.trim()}`;
  const [photoUrl, setPhotoUrl] = useState<string | null>(photoCache[term] ?? null);
  const [loading, setLoading] = useState(photoCache[term] === undefined);
  const tipo = tipoCarroceria(marca, modelo);

  useEffect(() => {
    let isMounted = true;

    if (!marca || !modelo) {
      setPhotoUrl(null);
      setLoading(false);
      return;
    }
    if (photoCache[term] !== undefined) {
      setPhotoUrl(photoCache[term]);
      setLoading(false);
      return;
    }

    setLoading(true);
    buscarFoto(term)
      .catch(() => null)
      .then((img) => {
        photoCache[term] = img;
        if (isMounted) {
          setPhotoUrl(img);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [term, marca, modelo]);

  return (
    <figure className={`${styles.figura} ${className || ''}`} title={`${marca} ${modelo}`}>
      <div className={styles.marco}>
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`${marca} ${modelo}`}
            className={styles.foto}
            onError={() => {
              photoCache[term] = null;
              setPhotoUrl(null);
            }}
          />
        ) : (
          <Silueta tipo={tipo} tenue={loading} />
        )}
      </div>
      <figcaption className={styles.leyenda}>
        {loading ? 'Buscando foto…' : photoUrl ? 'Foto de referencia' : `Silueta de referencia (${NOMBRE_CARROCERIA[tipo]})`}
      </figcaption>
    </figure>
  );
}
