import type { BirthdayKind, CoverMode, EventType, SiteContent } from './content';
import { emptyContent, emptyPlace } from './content';
import { eventDefaultsForTemplate, getTemplate, type TemplateId } from './templates';

function weddingContent(): SiteContent {
  const content = emptyContent('wedding', null);
  content.eventDate = '2026-11-14';
  content.eventTime = '19:30';
  content.wedding = { partnerA: 'Valentina Ruiz', partnerB: 'Mateo Costa', initialsA: 'V', initialsB: 'M' };
  content.welcome.body = 'Nos casamos y queremos festejarlo con ustedes.';
  content.story = {
    enabled: true,
    title: 'Nuestra historia',
    body: 'Nos conocimos en un cumpleaños, seguimos el paseo y un día la casa ya era de los dos.',
  };
  content.places.items = [
    { ...emptyPlace(), id: 'civil', name: 'Registro civil', date: '2026-11-13', time: '11:00', address: 'Calle Ejemplo 120, Montevideo', mapsUrl: 'https://maps.example/civil', notes: 'Lleguen diez minutos antes.' },
    { ...emptyPlace(), id: 'fiesta', name: 'Salón Los Cedros', date: '2026-11-14', time: '19:30', address: 'Camino de los Cedros 450, Canelones', mapsUrl: 'https://maps.example/cedros', notes: 'Hay estacionamiento.' },
  ];
  content.dress = { enabled: true, label: 'Formal', notes: 'El blanco queda para quien se casa.' };
  content.schedule = {
    enabled: true,
    items: [
      { id: 'civil-hora', time: '11:00', title: 'Ceremonia', detail: 'Registro civil' },
      { id: 'recepcion', time: '19:30', title: 'Recepción', detail: 'Salón Los Cedros' },
      { id: 'cena', time: '21:00', title: 'Cena', detail: '' },
      { id: 'baile', time: '23:00', title: 'Baile', detail: '' },
    ],
  };
  content.gifts = {
    enabled: true,
    intro: 'Si querés hacernos un regalo, podés colaborar con el viaje.',
    accounts: [{ id: 'cuenta-1', bank: 'Banco Ejemplo', holder: 'Valentina Ruiz', accountType: 'Caja de ahorro', currency: 'UYU', number: '0000000000' }],
    links: [],
  };
  content.closing.body = 'Gracias por acompañarnos. Nos hace felices compartir este día.';
  return content;
}

function birthdayContent(kind: BirthdayKind, name: string, initials: string, age: number | null, theme: string): SiteContent {
  const content = emptyContent('birthday', kind);
  content.eventDate = '2026-08-22';
  content.eventTime = '16:00';
  content.birthday = { name, initials, age, showAge: age !== null, kind, theme, guardianContact: kind === 'infantil' ? 'Ana Pérez · 099 000 000' : '' };
  content.welcome.body = theme ? `Vamos a celebrar con temática ${theme}.` : 'Los esperamos para festejar.';
  content.story = { enabled: true, title: 'Presentación', body: `${name} quiere celebrar con la gente que quiere.` };
  content.places.items = [{ ...emptyPlace(), id: 'salon', name: 'Club del Parque', date: '2026-08-22', time: '16:00', address: 'Avenida Ejemplo 88, Montevideo', mapsUrl: 'https://maps.example/parque', notes: '' }];
  content.schedule = {
    enabled: true,
    items: [
      { id: 'llegada', time: '16:00', title: 'Llegada', detail: 'Club del Parque' },
      { id: 'juegos', time: '17:00', title: 'Juegos', detail: '' },
      { id: 'torta', time: '18:30', title: 'Torta', detail: '' },
    ],
  };
  content.closing.body = 'Los esperamos con ganas.';
  content.rsvp.askChildren = kind === 'infantil';
  return content;
}

export function exampleForTemplate(templateId: TemplateId): {
  type: EventType;
  birthdayKind: BirthdayKind | null;
  coverMode: CoverMode;
  content: SiteContent;
} {
  const template = getTemplate(templateId);
  if (!template) throw new Error('Plantilla desconocida');
  const defaults = eventDefaultsForTemplate(template);
  if (defaults.type === 'wedding') return { ...defaults, coverMode: 'names', content: weddingContent() };
  const themes: Partial<Record<TemplateId, string>> = {
    safari: 'selva',
    orbita: 'planetas',
    circo: 'circo',
    arcoiris: 'arcoíris',
    oceano: 'el mar',
  };
  switch (defaults.birthdayKind) {
    case 'infantil':
      return { ...defaults, coverMode: 'names', content: birthdayContent('infantil', 'Lola Benítez', 'L', 7, themes[template.id] ?? '') };
    case 'quince':
      return { ...defaults, coverMode: 'names', content: birthdayContent('quince', 'Martina Silva', 'M', 15, '') };
    case 'dieciocho':
      return { ...defaults, coverMode: 'names', content: birthdayContent('dieciocho', 'Joaquín Pereyra', 'J', 18, '') };
    case 'adulto':
    case 'especial':
    case null:
      return { ...defaults, coverMode: 'names', content: birthdayContent(defaults.birthdayKind ?? 'adulto', 'Elena Duarte', 'E', 40, '') };
    default: {
      const unknown: never = defaults.birthdayKind;
      throw new Error(unknown);
    }
  }
}
