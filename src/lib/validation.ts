import {
  BIRTHDAY_KINDS,
  type AccessMode,
  type BankAccount,
  type BirthdayKind,
  type CoverMode,
  type Dietary,
  type EventType,
  type GalleryItem,
  type GiftLink,
  type Place,
  type ScheduleItem,
  type SiteContent,
  emptyContent,
  isAccessMode,
  isBirthdayKind,
  isCoverMode,
  isEventType,
} from './content';
import { isValidTimeZone, parseIsoDate } from './expiry';
import { isPaletteId, type PaletteId } from './palettes';
import { getTemplate, isTemplateId, templateMatchesEvent, type TemplateId } from './templates';

export type FieldErrors = Record<string, string>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function keepId(value: unknown, prefix: string): string {
  const cleaned = text(value, 40);
  return cleaned || `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function dietary(value: unknown): Dietary | null {
  if (value === 'none' || value === 'celiac' || value === 'vegetarian' || value === 'vegan' || value === 'other') return value;
  return null;
}

function parsePlace(value: unknown): Place | null {
  if (!isRecord(value)) return null;
  return {
    id: keepId(value.id, 'lugar'),
    name: text(value.name, 120),
    date: parseIsoDate(text(value.date, 10)) ? text(value.date, 10) : '',
    time: /^(\d{2}):(\d{2})$/.test(text(value.time, 5)) ? text(value.time, 5) : '',
    address: text(value.address, 200),
    mapsUrl: text(value.mapsUrl, 400),
    notes: text(value.notes, 500),
  };
}

function parseAccount(value: unknown): BankAccount | null {
  if (!isRecord(value)) return null;
  return {
    id: keepId(value.id, 'cuenta'),
    bank: text(value.bank, 80),
    holder: text(value.holder, 80),
    accountType: text(value.accountType, 40),
    currency: text(value.currency, 12),
    number: text(value.number, 40),
  };
}

function parseLink(value: unknown): GiftLink | null {
  if (!isRecord(value)) return null;
  return { id: keepId(value.id, 'lista'), label: text(value.label, 80), url: text(value.url, 400) };
}

function parseSchedule(value: unknown): ScheduleItem | null {
  if (!isRecord(value)) return null;
  return {
    id: keepId(value.id, 'hora'),
    time: /^(\d{2}):(\d{2})$/.test(text(value.time, 5)) ? text(value.time, 5) : '',
    title: text(value.title, 120),
    detail: text(value.detail, 300),
  };
}

function parseGallery(value: unknown): GalleryItem | null {
  if (!isRecord(value)) return null;
  const path = text(value.path, 80);
  if (!/^[\w.-]+$/.test(path)) return null;
  return { id: keepId(value.id, 'foto'), path, alt: text(value.alt, 140) };
}

export function parseContent(input: unknown, eventType: EventType, birthdayKind: BirthdayKind | null): SiteContent {
  const base = emptyContent(eventType, birthdayKind);
  if (!isRecord(input)) return base;
  const wedding = isRecord(input.wedding) ? input.wedding : {};
  const birthday = isRecord(input.birthday) ? input.birthday : {};
  const welcome = isRecord(input.welcome) ? input.welcome : {};
  const date = isRecord(input.date) ? input.date : {};
  const story = isRecord(input.story) ? input.story : {};
  const places = isRecord(input.places) ? input.places : {};
  const schedule = isRecord(input.schedule) ? input.schedule : {};
  const dress = isRecord(input.dress) ? input.dress : {};
  const gallery = isRecord(input.gallery) ? input.gallery : {};
  const travel = isRecord(input.travel) ? input.travel : {};
  const gifts = isRecord(input.gifts) ? input.gifts : {};
  const rsvp = isRecord(input.rsvp) ? input.rsvp : {};
  const songs = isRecord(input.songs) ? input.songs : {};
  const album = isRecord(input.album) ? input.album : {};
  const closing = isRecord(input.closing) ? input.closing : {};
  const timezone = text(input.timezone, 80);
  const eventDate = text(input.eventDate, 10);
  const eventTime = text(input.eventTime, 5);
  const kind = text(birthday.kind, 20);
  const ageRaw = birthday.age;
  const age = typeof ageRaw === 'number' && Number.isFinite(ageRaw) ? Math.trunc(ageRaw) : null;
  return {
    timezone: isValidTimeZone(timezone) ? timezone : base.timezone,
    eventDate: parseIsoDate(eventDate) ? eventDate : '',
    eventTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime) ? eventTime : base.eventTime,
    wedding: {
      partnerA: text(wedding.partnerA, 80),
      partnerB: text(wedding.partnerB, 80),
      initialsA: text(wedding.initialsA, 8),
      initialsB: text(wedding.initialsB, 8),
    },
    birthday: {
      name: text(birthday.name, 80),
      initials: text(birthday.initials, 8),
      age: age !== null && age >= 0 && age <= 999 ? age : null,
      showAge: flag(birthday.showAge, base.birthday.showAge),
      kind: isBirthdayKind(kind) ? kind : base.birthday.kind,
      theme: text(birthday.theme, 80),
      guardianContact: text(birthday.guardianContact, 120),
    },
    welcome: {
      enabled: flag(welcome.enabled, base.welcome.enabled),
      title: text(welcome.title, 80) || base.welcome.title,
      body: text(welcome.body, 2000),
      musicEnabled: flag(welcome.musicEnabled, false),
      musicPath: text(welcome.musicPath, 80) && /^[\w.-]+$/.test(text(welcome.musicPath, 80)) ? text(welcome.musicPath, 80) : null,
      musicTitle: text(welcome.musicTitle, 120),
    },
    date: {
      enabled: flag(date.enabled, base.date.enabled),
      showCountdown: flag(date.showCountdown, true),
      showCalendar: flag(date.showCalendar, true),
      label: text(date.label, 80) || base.date.label,
    },
    story: {
      enabled: flag(story.enabled, false),
      title: text(story.title, 80) || base.story.title,
      body: text(story.body, 4000),
    },
    places: {
      enabled: flag(places.enabled, base.places.enabled),
      items: (Array.isArray(places.items) ? places.items : []).map(parsePlace).filter((item): item is Place => item !== null).slice(0, 6),
    },
    schedule: {
      enabled: flag(schedule.enabled, false),
      items: (Array.isArray(schedule.items) ? schedule.items : []).map(parseSchedule).filter((item): item is ScheduleItem => item !== null).slice(0, 24),
    },
    dress: { enabled: flag(dress.enabled, false), label: text(dress.label, 80), notes: text(dress.notes, 1000) },
    gallery: {
      enabled: flag(gallery.enabled, false),
      items: (Array.isArray(gallery.items) ? gallery.items : []).map(parseGallery).filter((item): item is GalleryItem => item !== null).slice(0, 24),
      videoUrl: text(gallery.videoUrl, 400),
    },
    travel: { enabled: flag(travel.enabled, false), transport: text(travel.transport, 1000), lodging: text(travel.lodging, 1000) },
    gifts: {
      enabled: flag(gifts.enabled, false),
      intro: text(gifts.intro, 1000),
      accounts: (Array.isArray(gifts.accounts) ? gifts.accounts : []).map(parseAccount).filter((item): item is BankAccount => item !== null).slice(0, 8),
      links: (Array.isArray(gifts.links) ? gifts.links : []).map(parseLink).filter((item): item is GiftLink => item !== null).slice(0, 8),
    },
    rsvp: {
      enabled: flag(rsvp.enabled, true),
      deadline: parseIsoDate(text(rsvp.deadline, 10)) ? text(rsvp.deadline, 10) : '',
      intro: text(rsvp.intro, 500) || base.rsvp.intro,
      askDietary: flag(rsvp.askDietary, true),
      askChildren: flag(rsvp.askChildren, base.rsvp.askChildren),
    },
    songs: {
      enabled: flag(songs.enabled, false),
      intro: text(songs.intro, 500),
      messagesEnabled: flag(songs.messagesEnabled, true),
      messagesIntro: text(songs.messagesIntro, 500),
    },
    album: { enabled: flag(album.enabled, false), intro: text(album.intro, 500) || base.album.intro },
    closing: { enabled: flag(closing.enabled, true), body: text(closing.body, 1000) },
  };
}

export function validateForPublish(content: SiteContent, eventType: EventType, coverMode: CoverMode): FieldErrors {
  const errors: FieldErrors = {};
  if (!content.eventDate) errors.eventDate = 'Indicá la fecha del evento.';
  if (!isValidTimeZone(content.timezone)) errors.timezone = 'Elegí una zona horaria válida.';
  if (coverMode === 'names') {
    if (eventType === 'wedding' || eventType === 'anniversary') {
      if (!content.wedding.partnerA || !content.wedding.partnerB) errors.names = 'Completá los dos nombres.';
    } else if (!content.birthday.name && eventType !== 'corporate') {
      errors.names = 'Completá el nombre.';
    } else if (eventType === 'corporate' && !content.welcome.title) {
      errors.names = 'Completá el título.';
    }
  } else if (eventType === 'wedding' || eventType === 'anniversary') {
    if (!content.wedding.initialsA || !content.wedding.initialsB) errors.initials = 'Completá las dos iniciales.';
  } else if (!content.birthday.initials) {
    errors.initials = 'Completá las iniciales.';
  }
  if (eventType === 'birthday' && content.birthday.showAge) {
    if (content.birthday.age === null || content.birthday.age < 1 || content.birthday.age > 120) {
      errors.age = 'La edad tiene que estar entre 1 y 120, o podés ocultarla.';
    }
  }
  if (content.story.enabled && !content.story.body.trim()) errors.story = 'La historia está activa y le falta el texto.';
  if (content.places.enabled && !content.places.items.some((place) => place.name.trim())) errors.places = 'Agregá al menos un lugar o apagá la sección.';
  if (content.schedule.enabled && !content.schedule.items.some((item) => item.title.trim())) errors.schedule = 'Agregá un momento al cronograma o apagá la sección.';
  if (content.dress.enabled && !content.dress.label.trim() && !content.dress.notes.trim()) errors.dress = 'Completá la vestimenta o apagá la sección.';
  if (content.gallery.enabled && content.gallery.items.length === 0 && !content.gallery.videoUrl.trim()) errors.gallery = 'Subí una foto, pegá un video o apagá la galería.';
  if (content.travel.enabled && !content.travel.transport.trim() && !content.travel.lodging.trim()) errors.travel = 'Completá traslado o alojamiento, o apagá la sección.';
  if (content.gifts.enabled) {
    const incomplete = content.gifts.accounts.some((account) => {
      const any = account.bank || account.holder || account.number || account.accountType || account.currency;
      return any && (!account.bank || !account.holder || !account.number);
    });
    if (incomplete) errors.gifts = 'Cada cuenta necesita banco, titular y número.';
  }
  if (content.closing.enabled && !content.closing.body.trim()) errors.closing = 'La despedida está activa y le falta el texto.';
  return errors;
}

export type CompanionInput = { name: string; dietary: Dietary | null; dietaryNote: string; allergies: string };
export type RsvpInput = {
  attendance: 'yes' | 'no';
  confirmedCount: number;
  guestDietary: Dietary | null;
  guestDietaryNote: string;
  guestAllergies: string;
  companions: CompanionInput[];
  children: CompanionInput[];
  contactName: string;
};

function parsePerson(value: unknown): CompanionInput | null {
  if (!isRecord(value)) return null;
  return {
    name: text(value.name, 80),
    dietary: dietary(value.dietary),
    dietaryNote: text(value.dietaryNote, 200),
    allergies: text(value.allergies, 200),
  };
}

export function validateRsvp(
  input: unknown,
  options: { slots: number; askDietary: boolean; askChildren: boolean; open: boolean },
): { ok: true; value: RsvpInput } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) return { ok: false, errors: { form: 'La respuesta está incompleta.' } };
  const attendance = input.attendance === 'no' ? 'no' : input.attendance === 'yes' ? 'yes' : null;
  if (!attendance) return { ok: false, errors: { attendance: 'Indicá si venís.' } };
  const errors: FieldErrors = {};
  const contactName = text(input.contactName, 80);
  if (options.open && !contactName) errors.contactName = 'Dejanos tu nombre.';
  const companions = (Array.isArray(input.companions) ? input.companions : []).map(parsePerson).filter((item): item is CompanionInput => item !== null).slice(0, 19);
  const children = (Array.isArray(input.children) ? input.children : []).map(parsePerson).filter((item): item is CompanionInput => item !== null).slice(0, 12);
  let confirmedCount = attendance === 'no' ? 0 : Math.round(typeof input.confirmedCount === 'number' ? input.confirmedCount : 1);
  if (attendance === 'yes') {
    if (!options.open) confirmedCount = Math.max(confirmedCount, 1);
    if (confirmedCount < 1) errors.confirmedCount = 'Indicá cuántas personas adultas vienen.';
    if (confirmedCount > options.slots) errors.confirmedCount = `Este enlace tiene ${options.slots} cupos.`;
    if (!options.open && companions.length !== Math.max(0, confirmedCount - 1)) {
      errors.companions = 'Completá el nombre de cada acompañante.';
    }
    if (options.open && companions.length > Math.max(0, confirmedCount - 1)) {
      errors.companions = 'Hay más acompañantes que cupos de adultos.';
    }
    if (companions.some((person) => !person.name)) errors.companions = 'Cada acompañante necesita un nombre.';
    const total = confirmedCount + (options.askChildren ? children.length : 0);
    if (total > options.slots) errors.confirmedCount = `Los cupos de este enlace son ${options.slots}.`;
  }
  if (!options.askChildren && children.length > 0) errors.children = 'Este evento no pide confirmación de niños.';
  if (options.askChildren && children.some((child) => !child.name)) errors.children = 'Cada niño necesita un nombre.';
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const clearDiet = (person: CompanionInput): CompanionInput =>
    options.askDietary ? person : { ...person, dietary: null, dietaryNote: '', allergies: '' };
  return {
    ok: true,
    value: {
      attendance,
      confirmedCount: attendance === 'yes' ? confirmedCount : 0,
      guestDietary: options.askDietary ? dietary(input.guestDietary) : null,
      guestDietaryNote: options.askDietary ? text(input.guestDietaryNote, 200) : '',
      guestAllergies: options.askDietary ? text(input.guestAllergies, 200) : '',
      companions: attendance === 'yes' ? companions.map(clearDiet) : [],
      children: attendance === 'yes' && options.askChildren ? children.map(clearDiet) : [],
      contactName,
    },
  };
}

export type GuestInput = {
  guestName: string;
  givenName: string;
  familyName: string;
  groupName: string;
  slots: number;
  notes: string;
  greeting: string;
  status: 'active' | 'revoked';
};

export function splitGuestName(name: string): { givenName: string; familyName: string } {
  const parts = name.trim().split(/\s+/);
  return { givenName: parts[0] ?? '', familyName: parts.slice(1).join(' ') };
}

export function joinGuestName(givenName: string, familyName: string): string {
  return [givenName.trim(), familyName.trim()].filter(Boolean).join(' ');
}

export function validateGuest(input: unknown): { ok: true; value: GuestInput } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) return { ok: false, errors: { name: 'Falta el nombre.' } };
  const givenName = text(input.givenName, 60);
  const familyName = text(input.familyName, 60);
  const combined = joinGuestName(givenName, familyName) || text(input.name ?? input.guestName, 120);
  const parts = givenName || familyName ? { givenName, familyName } : splitGuestName(combined);
  if (!combined) return { ok: false, errors: { name: 'El nombre es obligatorio.' } };
  const slots = Math.round(typeof input.slots === 'number' ? input.slots : Number(input.slots));
  if (!Number.isInteger(slots) || slots < 1 || slots > 20) return { ok: false, errors: { slots: 'Los cupos van de 1 a 20.' } };
  const status = input.status === 'revoked' ? 'revoked' : 'active';
  return {
    ok: true,
    value: {
      guestName: combined,
      givenName: parts.givenName,
      familyName: parts.familyName,
      groupName: text(input.groupName ?? input.group, 80),
      slots,
      notes: text(input.notes, 300),
      greeting: text(input.greeting, 160),
      status,
    },
  };
}

export type SongInput = { title: string; artist: string; comment: string; link: string };

export function validateSong(input: unknown): { ok: true; value: SongInput } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) return { ok: false, errors: { title: 'Falta la canción.' } };
  const title = text(input.title, 120);
  const artist = text(input.artist, 120);
  if (!title || !artist) return { ok: false, errors: { title: 'La canción y el artista son obligatorios.' } };
  return { ok: true, value: { title, artist, comment: text(input.comment, 300), link: text(input.link, 300) } };
}

export function validateMessage(input: unknown): { ok: true; value: string } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) return { ok: false, errors: { body: 'El mensaje está vacío.' } };
  const body = text(input.body, 1000);
  if (!body) return { ok: false, errors: { body: 'El mensaje está vacío.' } };
  return { ok: true, value: body };
}

export type EventPatch = {
  type: EventType;
  birthdayKind: BirthdayKind | null;
  templateId: TemplateId;
  paletteId: PaletteId;
  coverMode: CoverMode;
  accessMode: AccessMode;
  content: SiteContent;
  slugChoice: string;
};

export function parseEventPatch(input: unknown, current: EventPatch): { ok: true; value: EventPatch } | { ok: false; errors: FieldErrors } {
  if (!isRecord(input)) return { ok: false, errors: { form: 'No pudimos leer los cambios.' } };
  const type = typeof input.type === 'string' && isEventType(input.type) ? input.type : current.type;
  const kindRaw = input.birthdayKind === null ? null : typeof input.birthdayKind === 'string' ? input.birthdayKind : current.birthdayKind;
  const birthdayKind = type === 'birthday' ? (kindRaw && isBirthdayKind(kindRaw) ? kindRaw : current.birthdayKind ?? 'adulto') : null;
  if (type === 'birthday' && birthdayKind && !(BIRTHDAY_KINDS as readonly string[]).includes(birthdayKind)) {
    return { ok: false, errors: { birthdayKind: 'Elegí el tipo de cumpleaños.' } };
  }
  const templateId = typeof input.templateId === 'string' && isTemplateId(input.templateId) ? input.templateId : current.templateId;
  const template = getTemplate(templateId);
  if (!template || !templateMatchesEvent(template, type, birthdayKind)) {
    return { ok: false, errors: { templateId: 'Esa plantilla no corresponde a este evento.' } };
  }
  const paletteId = typeof input.paletteId === 'string' && isPaletteId(input.paletteId) ? input.paletteId : current.paletteId;
  const coverMode = typeof input.coverMode === 'string' && isCoverMode(input.coverMode) ? input.coverMode : current.coverMode;
  const accessMode = typeof input.accessMode === 'string' && isAccessMode(input.accessMode) ? input.accessMode : current.accessMode;
  const content = parseContent(input.content ?? current.content, type, birthdayKind);
  if (type === 'birthday' && birthdayKind) content.birthday.kind = birthdayKind;
  return {
    ok: true,
    value: { type, birthdayKind, templateId, paletteId, coverMode, accessMode, content, slugChoice: text(input.slugChoice, 60) },
  };
}

export function deadlinePassed(deadline: string, at: Date): boolean {
  if (!deadline) return false;
  const parsed = parseIsoDate(deadline);
  if (!parsed) return false;
  const end = Date.UTC(parsed.year, parsed.month - 1, parsed.day, 23, 59, 59);
  return at.getTime() > end;
}
