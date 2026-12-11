export const RESERVED_SLUGS = [
  'admin',
  'album',
  'api',
  'assets',
  'catalogo',
  'contacto',
  'crear',
  'cuenta',
  'editor',
  'ejemplos',
  'i',
  'ingresar',
  'media',
  'pagar',
  'panel',
  'pase',
  'preview',
  'registro',
  'salud',
  'validar',
] as const;

const reserved = new Set<string>(RESERVED_SLUGS);

export function normalizeSlug(input: string): string | null {
  const slug = input
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (slug.length < 3 || reserved.has(slug)) return null;
  return slug;
}
