import { now } from '../src/lib/clock';
import { UrlModel } from './models';

export const HOLD_MS = 30 * 60 * 1000;

export class SlugTakenError extends Error {
  constructor() {
    super('taken');
    this.name = 'SlugTakenError';
  }
}

function duplicate(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
}

export async function releaseExpiredHolds(): Promise<void> {
  await UrlModel.deleteMany({ role: 'hold', expiresAt: { $lt: now() } });
}

export async function slugOwnedBy(slug: string, eventId: string): Promise<boolean> {
  await releaseExpiredHolds();
  const existing = await UrlModel.findOne({ slug });
  if (!existing) return true;
  return String(existing.eventId) === eventId;
}

export async function holdSlug(eventId: string, slug: string) {
  await releaseExpiredHolds();
  const existing = await UrlModel.findOne({ slug });
  if (existing && String(existing.eventId) !== eventId) throw new SlugTakenError();
  if (existing?.role === 'primary' || existing?.role === 'alias') return existing;
  const expiresAt = new Date(now().getTime() + HOLD_MS);
  let saved: typeof existing;
  if (existing) {
    existing.expiresAt = expiresAt;
    existing.role = 'hold';
    await existing.save();
    saved = existing;
  } else {
    try {
      saved = await UrlModel.create({ slug, eventId, role: 'hold', expiresAt });
    } catch (error) {
      if (duplicate(error)) throw new SlugTakenError();
      throw error;
    }
  }
  await UrlModel.deleteMany({ eventId, role: 'hold', slug: { $ne: slug } });
  return saved;
}

export async function promoteSlug(eventId: string, slug: string) {
  await releaseExpiredHolds();
  const existing = await UrlModel.findOne({ slug });
  if (existing && String(existing.eventId) !== eventId) throw new SlugTakenError();
  if (existing) {
    existing.role = 'primary';
    existing.expiresAt = null;
    await existing.save();
  } else {
    try {
      await UrlModel.create({ slug, eventId, role: 'primary', expiresAt: null });
    } catch (error) {
      if (duplicate(error)) throw new SlugTakenError();
      throw error;
    }
  }
  await UrlModel.updateMany({ eventId, role: 'primary', slug: { $ne: slug } }, { role: 'alias' });
}
