import type { BirthdayKind, EventType } from './content';
import type { PaletteId } from './palettes';

export const TEMPLATE_CATEGORIES = ['wedding', 'kids', 'quince', 'eighteen', 'adult'] as const;
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number];

export const TEMPLATES = [
  { n: 1, id: 'toscana', name: 'Toscana', category: 'wedding', version: 1, display: 'Cormorant Garamond', text: 'Lato', cover: 'oval', number: 'serif', separator: 'branches', motion: 'leaves', luminous: false, palette: 'oliva', blurb: 'Óvalo de olivo, ramas en las esquinas y fecha en serif espaciada.' },
  { n: 2, id: 'imperial', name: 'Imperial', category: 'wedding', version: 1, display: 'Cinzel', text: 'Source Sans 3', cover: 'shield', number: 'engraved', separator: 'filigree', motion: 'shine', luminous: false, palette: 'champagne', blurb: 'Escudo con filigranas, cartelas simétricas y cifras grabadas.' },
  { n: 3, id: 'mediterranea', name: 'Mediterránea', category: 'wedding', version: 1, display: 'Marcellus', text: 'Nunito Sans', cover: 'arch', number: 'tile', separator: 'mosaic', motion: 'tiles', luminous: false, palette: 'oceano', blurb: 'Arco con azulejos, mosaico en los zócalos y el día en una baldosa.' },
  { n: 4, id: 'editorial', name: 'Editorial', category: 'wedding', version: 1, display: 'Bodoni Moda', text: 'Inter', cover: 'editorial', number: 'large', separator: 'rule', motion: 'rule', luminous: false, palette: 'midnight', blurb: 'Título asimétrico, columnas alternas y el día en gran tamaño.' },
  { n: 5, id: 'bohemia', name: 'Bohemia', category: 'wedding', version: 1, display: 'Prata', text: 'Manrope', cover: 'wheat', number: 'thin', separator: 'wheat', motion: 'wheat', luminous: false, palette: 'terracota', blurb: 'Arcos y espigas, marcos ovales y cifras de trazo fino.' },
  { n: 6, id: 'vintage', name: 'Vintage', category: 'wedding', version: 1, display: 'Libre Baskerville', text: 'IBM Plex Mono', cover: 'envelope', number: 'typewriter', separator: 'stamp', motion: 'stamp', luminous: false, palette: 'chocolate', blurb: 'Sobre impreso, postales, matasellos y fecha mecanografiada.' },
  { n: 7, id: 'eter', name: 'Éter', category: 'wedding', version: 1, display: 'Italiana', text: 'Work Sans', cover: 'lines', number: 'light', separator: 'fade', motion: 'fade', luminous: false, palette: 'pastel', blurb: 'Dos líneas, mucho aire y cifras ligeras alineadas.' },
  { n: 8, id: 'amore', name: 'Amore', category: 'wedding', version: 1, display: 'Allura', text: 'Lora', cover: 'heart', number: 'script', separator: 'stroke', motion: 'stroke', luminous: false, palette: 'borgona', blurb: 'Un trazo continuo de corazón y la fecha manuscrita.' },
  { n: 9, id: 'riviera', name: 'Riviera', category: 'wedding', version: 1, display: 'DM Serif Display', text: 'DM Sans', cover: 'waves', number: 'fan', separator: 'shells', motion: 'wave', luminous: false, palette: 'oceano', blurb: 'Ondas, conchas y la fecha sobre un abanico.' },
  { n: 10, id: 'jardin', name: 'Jardín', category: 'wedding', version: 1, display: 'Playfair Display', text: 'Karla', cover: 'diagonal', number: 'stems', separator: 'petals', motion: 'petals', luminous: false, palette: 'sakura', blurb: 'Flores en diagonal, pétalos alternos y números entre tallos.' },
  { n: 11, id: 'safari', name: 'Safari', category: 'kids', version: 1, display: 'Baloo 2', text: 'Nunito', cover: 'canopy', number: 'mottled', separator: 'prints', motion: 'peek', luminous: false, palette: 'oliva', blurb: 'Dosel de hojas, huellas entre escenas y edad moteada.' },
  { n: 12, id: 'orbita', name: 'Órbita', category: 'kids', version: 1, display: 'Fredoka', text: 'Rubik', cover: 'ellipse', number: 'rings', separator: 'orbit', motion: 'orbit', luminous: false, palette: 'oceano', blurb: 'Planetas en elipse, trayectoria vertical y edad con anillos.' },
  { n: 13, id: 'circo', name: 'Circo', category: 'kids', version: 1, display: 'Rye', text: 'Nunito Sans', cover: 'tent', number: 'marquee', separator: 'bunting', motion: 'lights', luminous: false, palette: 'sunset', blurb: 'Carpa, banderines, entradas perforadas y edad de marquesina.' },
  { n: 14, id: 'arcoiris', name: 'Arcoíris', category: 'kids', version: 1, display: 'Chewy', text: 'Quicksand', cover: 'clouds', number: 'padded', separator: 'bands', motion: 'clouds', luminous: false, palette: 'pastel', blurb: 'Bandas curvas, islas de contenido y una cifra acolchada.' },
  { n: 15, id: 'oceano', name: 'Océano', category: 'kids', version: 1, display: 'Bubblegum Sans', text: 'Nunito', cover: 'porthole', number: 'foam', separator: 'bubbles', motion: 'bubbles', luminous: false, palette: 'oceano', blurb: 'Ventana de submarino, burbujas, corales y edad de espuma.' },
  { n: 16, id: 'constelacion', name: 'Constelación', category: 'quince', version: 1, display: 'Cinzel Decorative', text: 'Raleway', cover: 'crescent', number: 'constellation', separator: 'stars', motion: 'twinkle', luminous: false, palette: 'midnight', blurb: 'Media luna, línea estelar y el 15 de puntos unidos.' },
  { n: 17, id: 'ballet', name: 'Ballet', category: 'quince', version: 1, display: 'Great Vibes', text: 'Lora', cover: 'ribbons', number: 'calligraphy', separator: 'ribbon', motion: 'ribbon', luminous: false, palette: 'sakura', blurb: 'Lazos cruzados, cintas sinuosas y un 15 caligráfico.' },
  { n: 18, id: 'cristal', name: 'Cristal', category: 'quince', version: 1, display: 'Bodoni Moda', text: 'Montserrat', cover: 'prism', number: 'carved', separator: 'facet', motion: 'facet', luminous: true, palette: 'lavanda', blurb: 'Prisma facetado, paneles diagonales y un 15 tallado.' },
  { n: 19, id: 'mariposas', name: 'Mariposas', category: 'quince', version: 1, display: 'Parisienne', text: 'Mulish', cover: 'butterflies', number: 'winged', separator: 'flight', motion: 'flutter', luminous: false, palette: 'lavanda', blurb: 'Alas enmarcando el nombre y un 15 con alas.' },
  { n: 20, id: 'aurora', name: 'Aurora', category: 'quince', version: 1, display: 'Italiana', text: 'Outfit', cover: 'veils', number: 'gradient', separator: 'veil', motion: 'glow', luminous: true, palette: 'pastel', blurb: 'Velos translúcidos, fondos en capas y un 15 en degradado.' },
  { n: 21, id: 'neon', name: 'Neón', category: 'eighteen', version: 1, display: 'Space Grotesk', text: 'Inter', cover: 'neon', number: 'tube', separator: 'glow', motion: 'neon', luminous: true, palette: 'midnight', blurb: 'Cartel tubular, contornos luminosos y el 18 de tubo.' },
  { n: 22, id: 'backstage', name: 'Backstage', category: 'eighteen', version: 1, display: 'Barlow Condensed', text: 'Barlow', cover: 'pass', number: 'stencil', separator: 'ticket', motion: 'pass', luminous: true, palette: 'midnight', blurb: 'Pase de concierto, programa por horarios y 18 de esténcil.' },
  { n: 23, id: 'club', name: 'Club', category: 'eighteen', version: 1, display: 'Archivo Black', text: 'DM Sans', cover: 'grooves', number: 'radial', separator: 'disc', motion: 'spin', luminous: true, palette: 'midnight', blurb: 'Surcos concéntricos, discos alternados y un 18 radial.' },
  { n: 24, id: 'urbano', name: 'Urbano', category: 'eighteen', version: 1, display: 'Anton', text: 'Work Sans', cover: 'torn', number: 'cutout', separator: 'collage', motion: 'layers', luminous: true, palette: 'sunset', blurb: 'Papel rasgado, collage escalonado y un 18 recortado.' },
  { n: 25, id: 'golden', name: 'Golden', category: 'adult', version: 1, display: 'Poiret One', text: 'Manrope', cover: 'fan', number: 'metal', separator: 'steps', motion: 'edge', luminous: false, palette: 'champagne', blurb: 'Abanico art déco, escalones geométricos y edad metalizada.' },
  { n: 26, id: 'brindis', name: 'Brindis', category: 'adult', version: 1, display: 'Bodoni Moda', text: 'Lato', cover: 'glasses', number: 'medallion', separator: 'clink', motion: 'clink', luminous: false, palette: 'borgona', blurb: 'Copas de línea fina, menú y la edad en un medallón.' },
  { n: 27, id: 'retro', name: 'Retro', category: 'adult', version: 1, display: 'Shrikhand', text: 'Rubik', cover: 'seventies', number: 'shadow', separator: 'wave', motion: 'slide', luminous: false, palette: 'sunset', blurb: 'Ondas setenteras y edad con sombra desplazada.' },
  { n: 28, id: 'tropical', name: 'Tropical', category: 'adult', version: 1, display: 'Bree Serif', text: 'Nunito Sans', cover: 'palms', number: 'botanical', separator: 'leaf', motion: 'sway', luminous: false, palette: 'oliva', blurb: 'Palmas enfrentadas, hojas laterales y edad con trama vegetal.' },
  { n: 29, id: 'disco', name: 'Disco', category: 'adult', version: 1, display: 'Monoton', text: 'Montserrat', cover: 'disco', number: 'mosaic', separator: 'spark', motion: 'spark', luminous: true, palette: 'midnight', blurb: 'Esfera espejada, pista cuadriculada y edad de mosaico.' },
  { n: 30, id: 'instantes', name: 'Instantes', category: 'adult', version: 1, display: 'Oswald', text: 'Source Sans 3', cover: 'slide', number: 'film', separator: 'frame', motion: 'develop', luminous: false, palette: 'chocolate', blurb: 'Marco de diapositiva, tira fotográfica y edad de película.' },
] as const;

export type TemplateId = (typeof TEMPLATES)[number]['id'];
export type Template = (typeof TEMPLATES)[number];

export function getTemplate(id: string): Template | null {
  return TEMPLATES.find((template) => template.id === id) ?? null;
}

export function isTemplateId(id: string): id is TemplateId {
  return getTemplate(id) !== null;
}

export function categoryLabel(category: TemplateCategory): string {
  switch (category) {
    case 'wedding':
      return 'Bodas';
    case 'kids':
      return 'Infantiles';
    case 'quince':
      return '15';
    case 'eighteen':
      return '18';
    case 'adult':
      return 'Adultos';
    default: {
      const unknown: never = category;
      return unknown;
    }
  }
}

export function templateMatchesEvent(template: Template, eventType: EventType, birthdayKind: BirthdayKind | null): boolean {
  switch (eventType) {
    case 'wedding':
    case 'anniversary':
      return template.category === 'wedding';
    case 'corporate':
      return template.category === 'adult';
    case 'birthday':
      switch (birthdayKind) {
        case 'infantil':
          return template.category === 'kids';
        case 'quince':
          return template.category === 'quince';
        case 'dieciocho':
          return template.category === 'eighteen';
        case 'adulto':
        case 'especial':
        case null:
          return template.category === 'adult';
        default: {
          const unknownKind: never = birthdayKind;
          return Boolean(unknownKind);
        }
      }
    default: {
      const unknown: never = eventType;
      return Boolean(unknown);
    }
  }
}

export function eventDefaultsForTemplate(template: Template): { type: EventType; birthdayKind: BirthdayKind | null } {
  const category = template.category;
  switch (category) {
    case 'wedding':
      return { type: 'wedding', birthdayKind: null };
    case 'kids':
      return { type: 'birthday', birthdayKind: 'infantil' };
    case 'quince':
      return { type: 'birthday', birthdayKind: 'quince' };
    case 'eighteen':
      return { type: 'birthday', birthdayKind: 'dieciocho' };
    case 'adult':
      return { type: 'birthday', birthdayKind: 'adulto' };
    default: {
      const unknown: never = category;
      throw new Error(unknown);
    }
  }
}

export function suggestedPalette(template: Template): PaletteId {
  return template.palette;
}
