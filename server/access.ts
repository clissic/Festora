import type { Request } from 'express';
import { now } from '../src/lib/clock';
import { isBirthdayKind, isEventType, type BirthdayKind, type EventType, type SiteContent } from '../src/lib/content';
import { formatLastPublicDay, isPubliclyActive, publicClosesAt } from '../src/lib/expiry';
import { parseContent } from '../src/lib/validation';
import { anonKey, type SessionUser } from './auth';
import { EventModel, UserModel, type EventDocument } from './models';

export type PublicationState = 'unpublished' | 'live' | 'closed';

export function readContent(raw: unknown, eventType: EventType, birthdayKind: BirthdayKind | null): SiteContent {
  return parseContent(raw, eventType, birthdayKind);
}

export function eventTypeOf(event: { type?: string }): EventType {
  return event.type && isEventType(event.type) ? event.type : 'wedding';
}

export function birthdayKindOf(event: { birthdayKind?: string | null }): BirthdayKind | null {
  if (!event.birthdayKind) return null;
  return isBirthdayKind(event.birthdayKind) ? event.birthdayKind : null;
}

export function draftContent(event: { draft?: unknown; type?: string; birthdayKind?: string | null }): SiteContent {
  return readContent(event.draft, eventTypeOf(event), birthdayKindOf(event));
}

export function publishedContent(event: { published?: unknown; type?: string; birthdayKind?: string | null }): SiteContent | null {
  if (!event.published) return null;
  return readContent(event.published, eventTypeOf(event), birthdayKindOf(event));
}

export function publicationState(event: { paidAt?: Date | null; publishedAt?: Date | null; published?: unknown; type?: string; birthdayKind?: string | null }): PublicationState {
  const content = publishedContent(event);
  if (!event.paidAt || !event.publishedAt || !content?.eventDate) return 'unpublished';
  return isPubliclyActive(content.eventDate, content.timezone, now()) ? 'live' : 'closed';
}

export function expiryLabel(event: { published?: unknown; draft?: unknown; type?: string; birthdayKind?: string | null }): string | null {
  const content = publishedContent(event) ?? draftContent(event);
  if (!content.eventDate) return null;
  return formatLastPublicDay(content.eventDate, content.timezone);
}

export function closesAt(event: { published?: unknown; draft?: unknown; type?: string; birthdayKind?: string | null }): Date | null {
  const content = publishedContent(event) ?? draftContent(event);
  if (!content.eventDate) return null;
  return publicClosesAt(content.eventDate, content.timezone);
}

export async function refreshStatus(event: EventDocument): Promise<PublicationState> {
  const state = publicationState(event);
  if (state === 'closed' && event.status !== 'expired') {
    event.status = 'expired';
    await event.save();
  }
  if (state === 'live' && event.status !== 'published') {
    event.status = 'published';
    await event.save();
  }
  return state;
}

function validId(id: string): boolean {
  return /^[a-f0-9]{24}$/i.test(id);
}

export async function eventForActor(req: Request, eventId: string): Promise<EventDocument | null> {
  if (!validId(eventId)) return null;
  const event = await EventModel.findById(eventId);
  if (!event) return null;
  const user: SessionUser | undefined = req.user;
  if (user?.role === 'platform_admin') return event;
  if (user && event.ownerId && String(event.ownerId) === user.id && user.role === 'organizer') return event;
  const key = anonKey(req);
  if (!user && key && event.anonymousKey === key && !event.ownerId) return event;
  return null;
}

export async function eventForDoor(req: Request, eventId: string): Promise<EventDocument | null> {
  if (!validId(eventId)) return null;
  const event = await EventModel.findById(eventId);
  if (!event || !req.user) return null;
  if (req.user.role === 'platform_admin') return event;
  if (event.ownerId && String(event.ownerId) === req.user.id) return event;
  if (req.user.role !== 'door') return null;
  const door = await UserModel.findById(req.user.id);
  if (!door?.eventIds.some((id) => String(id) === String(event._id))) return null;
  return event;
}
