import { SECTION_ORDER, type EventType, type SectionId, type SiteContent } from './content';

export function isSectionVisible(id: SectionId, content: SiteContent): boolean {
  switch (id) {
    case 'welcome':
      return content.welcome.enabled;
    case 'date':
      return content.date.enabled && Boolean(content.eventDate);
    case 'story':
      return content.story.enabled && Boolean(content.story.body.trim());
    case 'places':
      return content.places.enabled && content.places.items.some((place) => place.name.trim() || place.address.trim());
    case 'schedule':
      return content.schedule.enabled && content.schedule.items.some((item) => item.title.trim());
    case 'dress':
      return content.dress.enabled && Boolean(content.dress.label.trim() || content.dress.notes.trim());
    case 'gallery':
      return content.gallery.enabled && (content.gallery.items.length > 0 || Boolean(content.gallery.videoUrl.trim()));
    case 'travel':
      return content.travel.enabled && Boolean(content.travel.transport.trim() || content.travel.lodging.trim());
    case 'gifts':
      return content.gifts.enabled;
    case 'rsvp':
      return content.rsvp.enabled;
    case 'songs':
      return content.songs.enabled;
    case 'album':
      return content.album.enabled;
    case 'closing':
      return content.closing.enabled && Boolean(content.closing.body.trim());
    default: {
      const unknown: never = id;
      return Boolean(unknown);
    }
  }
}

export type SectionSeparator = { left: SectionId; right: SectionId; motifFrom: SectionId };

export function planSections(content: SiteContent): { visible: SectionId[]; separators: SectionSeparator[]; flourish: boolean } {
  const visible = SECTION_ORDER.filter((id) => isSectionVisible(id, content));
  if (visible.length <= 1) return { visible, separators: [], flourish: visible.length === 1 };
  const enabled = new Set(visible);
  const separators: SectionSeparator[] = [];
  let pending: SectionId | null = null;
  let last: SectionId | null = null;
  for (const id of SECTION_ORDER) {
    if (!enabled.has(id)) {
      pending = id;
      continue;
    }
    if (last) separators.push({ left: last, right: id, motifFrom: pending ?? id });
    pending = null;
    last = id;
  }
  return { visible, separators, flourish: false };
}

export function placeArrangement(count: number): 'none' | 'single' | 'pair' | 'sequence' {
  if (count <= 0) return 'none';
  if (count === 1) return 'single';
  if (count === 2) return 'pair';
  return 'sequence';
}

export function galleryArrangement(count: number): 'none' | 'single' | 'diptych' | 'gallery' {
  if (count <= 0) return 'none';
  if (count === 1) return 'single';
  if (count === 2) return 'diptych';
  return 'gallery';
}

export function visiblePlaces(content: SiteContent) {
  return content.places.items.filter((place) => place.name.trim() || place.address.trim());
}

export function usesWeddingProfile(eventType: EventType): boolean {
  switch (eventType) {
    case 'wedding':
    case 'anniversary':
      return true;
    case 'birthday':
    case 'corporate':
      return false;
    default: {
      const unknown: never = eventType;
      return Boolean(unknown);
    }
  }
}
