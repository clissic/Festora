export const EVENT_TYPES = ['wedding', 'birthday', 'anniversary', 'corporate'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const BIRTHDAY_KINDS = ['infantil', 'quince', 'dieciocho', 'adulto', 'especial'] as const;
export type BirthdayKind = (typeof BIRTHDAY_KINDS)[number];

export const COVER_MODES = ['names', 'initials'] as const;
export type CoverMode = (typeof COVER_MODES)[number];

export const ACCESS_MODES = ['open', 'personal'] as const;
export type AccessMode = (typeof ACCESS_MODES)[number];

export const DIETARY_OPTIONS = ['none', 'celiac', 'vegetarian', 'vegan', 'other'] as const;
export type Dietary = (typeof DIETARY_OPTIONS)[number];

export const SECTION_ORDER = [
  'welcome',
  'date',
  'story',
  'places',
  'schedule',
  'dress',
  'gallery',
  'travel',
  'gifts',
  'rsvp',
  'songs',
  'album',
  'closing',
] as const;

export type SectionId = (typeof SECTION_ORDER)[number];

export type BankAccount = {
  id: string;
  bank: string;
  holder: string;
  accountType: string;
  currency: string;
  number: string;
};

export type GiftLink = { id: string; label: string; url: string };
export type Place = {
  id: string;
  name: string;
  date: string;
  time: string;
  address: string;
  mapsUrl: string;
  notes: string;
};
export type ScheduleItem = { id: string; time: string; title: string; detail: string };
export type GalleryItem = { id: string; path: string; alt: string };

export type WelcomeSection = {
  enabled: boolean;
  title: string;
  body: string;
  musicEnabled: boolean;
  musicPath: string | null;
  musicTitle: string;
};
export type DateSection = { enabled: boolean; showCountdown: boolean; showCalendar: boolean; label: string };
export type StorySection = { enabled: boolean; title: string; body: string };
export type PlacesSection = { enabled: boolean; items: Place[] };
export type ScheduleSection = { enabled: boolean; items: ScheduleItem[] };
export type DressSection = { enabled: boolean; label: string; notes: string };
export type GallerySection = { enabled: boolean; items: GalleryItem[]; videoUrl: string };
export type TravelSection = { enabled: boolean; transport: string; lodging: string };
export type GiftsSection = { enabled: boolean; intro: string; accounts: BankAccount[]; links: GiftLink[] };
export type RsvpSection = {
  enabled: boolean;
  deadline: string;
  intro: string;
  askDietary: boolean;
  askChildren: boolean;
};
export type SongsSection = { enabled: boolean; intro: string; messagesEnabled: boolean; messagesIntro: string };
export type AlbumSection = { enabled: boolean; intro: string };
export type ClosingSection = { enabled: boolean; body: string };

export type WeddingProfile = { partnerA: string; partnerB: string; initialsA: string; initialsB: string };
export type BirthdayProfile = {
  name: string;
  initials: string;
  age: number | null;
  showAge: boolean;
  kind: BirthdayKind;
  theme: string;
  guardianContact: string;
};

export type SiteContent = {
  timezone: string;
  eventDate: string;
  eventTime: string;
  wedding: WeddingProfile;
  birthday: BirthdayProfile;
  welcome: WelcomeSection;
  date: DateSection;
  story: StorySection;
  places: PlacesSection;
  schedule: ScheduleSection;
  dress: DressSection;
  gallery: GallerySection;
  travel: TravelSection;
  gifts: GiftsSection;
  rsvp: RsvpSection;
  songs: SongsSection;
  album: AlbumSection;
  closing: ClosingSection;
};

export type PublicBirthday = Omit<BirthdayProfile, 'age'> & { age: number | null };

export type PublicContent = {
  timezone: string;
  eventDate: string;
  eventTime: string;
  wedding: WeddingProfile | null;
  birthday: PublicBirthday | null;
  welcome: WelcomeSection | null;
  date: DateSection | null;
  story: StorySection | null;
  places: PlacesSection | null;
  schedule: ScheduleSection | null;
  dress: DressSection | null;
  gallery: GallerySection | null;
  travel: TravelSection | null;
  gifts: GiftsSection | null;
  rsvp: RsvpSection | null;
  songs: SongsSection | null;
  album: AlbumSection | null;
  closing: ClosingSection | null;
};

function id(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

export function emptyPlace(): Place {
  return { id: id('lugar'), name: '', date: '', time: '', address: '', mapsUrl: '', notes: '' };
}

export function suggestedAge(kind: BirthdayKind | null): { age: number | null; showAge: boolean } {
  switch (kind) {
    case 'quince':
      return { age: 15, showAge: true };
    case 'dieciocho':
      return { age: 18, showAge: true };
    case 'infantil':
    case 'adulto':
    case 'especial':
    case null:
      return { age: null, showAge: true };
    default: {
      const unknown: never = kind;
      return unknown;
    }
  }
}

export function emptyContent(eventType: EventType, birthdayKind: BirthdayKind | null): SiteContent {
  const age = suggestedAge(birthdayKind);
  const storyTitle = eventType === 'birthday' ? 'Presentación' : 'Nuestra historia';
  return {
    timezone: 'America/Montevideo',
    eventDate: '',
    eventTime: '20:00',
    wedding: { partnerA: '', partnerB: '', initialsA: '', initialsB: '' },
    birthday: {
      name: '',
      initials: '',
      age: age.age,
      showAge: age.showAge,
      kind: birthdayKind ?? 'adulto',
      theme: '',
      guardianContact: '',
    },
    welcome: { enabled: true, title: 'Bienvenida', body: '', musicEnabled: false, musicPath: null, musicTitle: '' },
    date: { enabled: true, showCountdown: true, showCalendar: true, label: 'Cuándo' },
    story: { enabled: false, title: storyTitle, body: '' },
    places: { enabled: true, items: [emptyPlace()] },
    schedule: { enabled: false, items: [] },
    dress: { enabled: false, label: '', notes: '' },
    gallery: { enabled: false, items: [], videoUrl: '' },
    travel: { enabled: false, transport: '', lodging: '' },
    gifts: { enabled: false, intro: '', accounts: [], links: [] },
    rsvp: {
      enabled: true,
      deadline: '',
      intro: 'Confirmá si podés venir.',
      askDietary: true,
      askChildren: eventType === 'birthday' && birthdayKind === 'infantil',
    },
    songs: { enabled: false, intro: '', messagesEnabled: true, messagesIntro: '' },
    album: { enabled: false, intro: 'Dejá una foto de la fiesta.' },
    closing: { enabled: true, body: '' },
  };
}

export function eventTypeLabel(eventType: EventType): string {
  switch (eventType) {
    case 'wedding':
      return 'Boda';
    case 'birthday':
      return 'Cumpleaños';
    case 'anniversary':
      return 'Aniversario';
    case 'corporate':
      return 'Evento empresarial';
    default: {
      const unknown: never = eventType;
      return unknown;
    }
  }
}

export function birthdayKindLabel(kind: BirthdayKind): string {
  switch (kind) {
    case 'infantil':
      return 'Infantil';
    case 'quince':
      return '15';
    case 'dieciocho':
      return '18';
    case 'adulto':
      return 'Adulto';
    case 'especial':
      return 'Edad especial';
    default: {
      const unknown: never = kind;
      return unknown;
    }
  }
}

export function sectionLabel(id: SectionId, eventType: EventType): string {
  switch (id) {
    case 'welcome':
      return 'Bienvenida y música';
    case 'date':
      return 'Fecha, cuenta regresiva y calendario';
    case 'story':
      return eventType === 'birthday' ? 'Presentación' : 'Historia';
    case 'places':
      return 'Lugares y mapas';
    case 'schedule':
      return 'Cronograma';
    case 'dress':
      return 'Vestimenta';
    case 'gallery':
      return 'Galería y video';
    case 'travel':
      return 'Transporte y alojamiento';
    case 'gifts':
      return 'Regalos';
    case 'rsvp':
      return 'Asistencia y alimentación';
    case 'songs':
      return 'Canciones y mensajes';
    case 'album':
      return 'Álbum colaborativo';
    case 'closing':
      return 'Despedida';
    default: {
      const unknown: never = id;
      return unknown;
    }
  }
}

export function isEventType(value: string): value is EventType {
  return (EVENT_TYPES as readonly string[]).includes(value);
}

export function isBirthdayKind(value: string): value is BirthdayKind {
  return (BIRTHDAY_KINDS as readonly string[]).includes(value);
}

export function isCoverMode(value: string): value is CoverMode {
  return value === 'names' || value === 'initials';
}

export function isAccessMode(value: string): value is AccessMode {
  return value === 'open' || value === 'personal';
}
