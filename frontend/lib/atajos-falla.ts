// Los atajos de falla agregan o quitan su frase del texto libre, separadas por ". ".
const SEPARADOR = '. ';

export function tieneAtajo(texto: string, frase: string): boolean {
  return texto.includes(frase);
}

/** Si la frase ya está en el texto la quita; si no, la agrega al final. */
export function alternarAtajo(texto: string, frase: string): string {
  if (!tieneAtajo(texto, frase)) {
    return texto.trim() ? `${texto}${SEPARADOR}${frase}` : frase;
  }
  if (texto.includes(SEPARADOR + frase)) return texto.replace(SEPARADOR + frase, '');
  if (texto.startsWith(frase + SEPARADOR)) return texto.slice((frase + SEPARADOR).length);
  return texto.replace(frase, '').trim();
}
