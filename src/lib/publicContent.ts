import { ageDigits, publicTitle } from './cover';
import type { EventType, PublicContent, SiteContent } from './content';
import { isSectionVisible, usesWeddingProfile } from './sections';

export function toPublicContent(content: SiteContent, eventType: EventType): PublicContent {
  const welcome = isSectionVisible('welcome', content) ? structuredClone(content.welcome) : null;
  if (welcome && !welcome.musicEnabled) welcome.musicPath = null;
  const songs = isSectionVisible('songs', content) ? structuredClone(content.songs) : null;
  if (songs && !songs.messagesEnabled) songs.messagesIntro = '';
  const birthday = usesWeddingProfile(eventType) || eventType === 'corporate' ? null : structuredClone(content.birthday);
  if (birthday) birthday.age = ageDigits(birthday.age, birthday.showAge) === null ? null : birthday.age;
  return {
    timezone: content.timezone,
    eventDate: content.eventDate,
    eventTime: content.eventTime,
    wedding: usesWeddingProfile(eventType) ? structuredClone(content.wedding) : null,
    birthday,
    welcome,
    date: isSectionVisible('date', content) ? structuredClone(content.date) : null,
    story: isSectionVisible('story', content) ? structuredClone(content.story) : null,
    places: isSectionVisible('places', content) ? structuredClone(content.places) : null,
    schedule: isSectionVisible('schedule', content) ? structuredClone(content.schedule) : null,
    dress: isSectionVisible('dress', content) ? structuredClone(content.dress) : null,
    gallery: isSectionVisible('gallery', content) ? structuredClone(content.gallery) : null,
    travel: isSectionVisible('travel', content) ? structuredClone(content.travel) : null,
    gifts: isSectionVisible('gifts', content) ? structuredClone(content.gifts) : null,
    rsvp: isSectionVisible('rsvp', content) ? structuredClone(content.rsvp) : null,
    songs,
    album: isSectionVisible('album', content) ? structuredClone(content.album) : null,
    closing: isSectionVisible('closing', content) ? structuredClone(content.closing) : null,
  };
}

export function publicMetaTitle(content: SiteContent, eventType: EventType): string {
  return publicTitle(content, eventType);
}

export function referencedMedia(content: PublicContent): string[] {
  const names = new Set<string>();
  if (content.welcome?.musicPath) names.add(content.welcome.musicPath);
  for (const item of content.gallery?.items ?? []) names.add(item.path);
  return [...names];
}
