/**
 * Convierte un nombre o texto en un slug URL limpio sin acentos ni espacios.
 */
export function slugify(text: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normaliza texto para búsquedas insensibles a tildes y mayúsculas.
 */
export function normalizarTexto(text: string): string {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Genera variantes simples en español (singular/plural) para mejorar
 * la coincidencia en búsquedas de productos.
 */
export function obtenerVariantesToken(token: string): string[] {
  const t = normalizarTexto(token);
  if (!t) return [];

  const variantes = new Set<string>([t]);

  if (t.length >= 5 && t.endsWith('ces')) {
    variantes.add(`${t.slice(0, -3)}z`);
  }
  if (t.length >= 4 && t.endsWith('z')) {
    variantes.add(`${t.slice(0, -1)}ces`);
  }
  if (t.length >= 5 && t.endsWith('ies')) {
    variantes.add(t.slice(0, -2));
  }
  if (t.length >= 5 && /[dlnrx]es$/.test(t)) {
    variantes.add(t.slice(0, -2));
  }
  if (t.length >= 4 && t.endsWith('s')) {
    variantes.add(t.slice(0, -1));
  }

  return Array.from(variantes);
}

/**
 * Verifica que todos los términos de la consulta coincidan (en singular o plural,
 * sin importar tildes ni mayúsculas) dentro del texto objetivo.
 */
export function coincideBusqueda(textoObjetivo: string, consulta: string): boolean {
  const qNorm = normalizarTexto(consulta);
  if (!qNorm) return true;

  const targetNorm = normalizarTexto(textoObjetivo);
  const tokens = qNorm.split(/\s+/).filter(Boolean);

  return tokens.every((token) => {
    const variantes = obtenerVariantesToken(token);
    return variantes.some((v) => targetNorm.includes(v));
  });
}
