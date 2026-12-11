import { createReadStream } from 'node:fs';
import { access as fileAccess } from 'node:fs/promises';
import type { Express, Request, Response } from 'express';
import archiver from 'archiver';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import { now } from '../src/lib/clock';
import { duplicateNames, guestRowsFromRecords, parseCsv, toCsv } from '../src/lib/csv';
import { formatLastPublicDay, publicClosesAt } from '../src/lib/expiry';
import { emptyFloor, validateFloor } from '../src/lib/floor';
import { PALETTES, isPaletteId } from '../src/lib/palettes';
import { referencedMedia, toPublicContent, publicMetaTitle } from '../src/lib/publicContent';
import { normalizeSlug } from '../src/lib/slug';
import { summarizeAttendance } from '../src/lib/stats';
import { TEMPLATES, getTemplate, isTemplateId } from '../src/lib/templates';
import {
  deadlinePassed,
  parseEventPatch,
  validateForPublish,
  validateGuest,
  validateMessage,
  validateRsvp,
  validateSong,
  type EventPatch,
  type RsvpInput,
} from '../src/lib/validation';
import {
  birthdayKindOf,
  draftContent,
  eventForActor,
  eventForDoor,
  eventTypeOf,
  expiryLabel,
  publicationState,
  publishedContent,
  refreshStatus,
} from './access';
import {
  anonKey,
  checkPassword,
  claimAnonymousEvents,
  consumeLimit,
  ensureAnon,
  hashPassword,
  newToken,
  sameSecret,
  setSession,
  clearSession,
  webhookSecret,
} from './auth';
import {
  AlbumAssetModel,
  AlbumLinkModel,
  DesignRequestModel,
  EventModel,
  FloorModel,
  InvitationModel,
  MessageModel,
  OrderModel,
  PassModel,
  RsvpModel,
  SongModel,
  UrlModel,
  UserModel,
} from './models';
import { audioExtension, imageMime, removeStored, safeMediaPath, saveBuffer, savePhoto, upload, videoExtension } from './media';
import { applyPaidNotice, noticeMatches, type PaymentNotice } from './payments';
import { getSettings } from './seed';
import { SlugTakenError, holdSlug, promoteSlug, slugOwnedBy } from './slugs';

function fail(res: Response, status: number, error: string, extra: Record<string, unknown> = {}) {
  res.status(status).json({ ok: false, error, ...extra });
}

function ipOf(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function originOf(req: Request): string {
  return `${req.protocol}://${req.get('host')}`;
}

function patchFromEvent(event: {
  type?: string;
  birthdayKind?: string | null;
  templateId: string;
  paletteId: string;
  coverMode?: string;
  accessMode?: string;
  draft?: unknown;
  slugChoice?: string;
}): EventPatch {
  const type = eventTypeOf(event);
  return {
    type,
    birthdayKind: birthdayKindOf(event),
    templateId: isTemplateId(event.templateId) ? event.templateId : 'toscana',
    paletteId: isPaletteId(event.paletteId) ? event.paletteId : 'oliva',
    coverMode: event.coverMode === 'initials' ? 'initials' : 'names',
    accessMode: event.accessMode === 'open' ? 'open' : 'personal',
    content: draftContent(event),
    slugChoice: event.slugChoice ?? '',
  };
}

function isLive(event: Parameters<typeof publicationState>[0]): boolean {
  return publicationState(event) === 'live';
}

function routeParam(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

async function loadOwned(req: Request, res: Response) {
  const event = await eventForActor(req, routeParam(req.params.id));
  if (!event) {
    fail(res, 404, 'not_found');
    return null;
  }
  return event;
}

export function registerRoutes(app: Express) {
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/settings/public', async (_req: Request, res: Response) => {
    const settings = await getSettings();
    res.json({
      ok: true,
      priceCents: settings.priceCents,
      currency: settings.currency,
      validityDays: 90,
      disabledTemplateIds: settings.disabledTemplateIds,
      paymentsLive: false,
    });
  });

  app.get('/api/catalog', async (_req: Request, res: Response) => {
    const settings = await getSettings();
    const hidden = new Set(settings.disabledTemplateIds);
    res.json({
      ok: true,
      templates: TEMPLATES.filter((template) => !hidden.has(template.id)),
      palettes: PALETTES,
    });
  });

  app.post('/api/design-requests', async (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 2000) : '';
    const eventType = typeof req.body?.eventType === 'string' ? req.body.eventType.slice(0, 40) : '';
    if (name.length < 2 || !email.includes('@') || message.length < 8) {
      fail(res, 400, 'validation', { errors: { form: 'Completá nombre, correo y un mensaje breve.' } });
      return;
    }
    if (!consumeLimit(`design:${ipOf(req)}`, 8, 60 * 60 * 1000)) {
      fail(res, 429, 'rate_limited');
      return;
    }
    await DesignRequestModel.create({ name, email, message, eventType });
    res.status(201).json({ ok: true });
  });

  app.post('/api/auth/register', async (req: Request, res: Response) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email.includes('@') || password.length < 8 || name.length < 2) {
      fail(res, 400, 'validation', { errors: { form: 'Revisá el nombre, el correo y usá una clave de al menos 8 caracteres.' } });
      return;
    }
    const taken = await UserModel.findOne({ email });
    if (taken) {
      fail(res, 409, 'email');
      return;
    }
    const user = await UserModel.create({ email, name, passwordHash: await hashPassword(password), role: 'organizer' });
    const session = { id: String(user._id), role: 'organizer' as const, email };
    setSession(res, session);
    await claimAnonymousEvents(session.id, anonKey(req));
    res.status(201).json({ ok: true, email, name, role: 'organizer' });
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!consumeLimit(`login:${ipOf(req)}:${email}`, 8, 15 * 60 * 1000)) {
      fail(res, 429, 'rate_limited');
      return;
    }
    const user = await UserModel.findOne({ email });
    if (!user || !(await checkPassword(password, user.passwordHash))) {
      fail(res, 401, 'invalid');
      return;
    }
    const role = user.role === 'platform_admin' || user.role === 'door' ? user.role : 'organizer';
    setSession(res, { id: String(user._id), role, email: user.email });
    if (role === 'organizer') await claimAnonymousEvents(String(user._id), anonKey(req));
    res.json({ ok: true, email: user.email, name: user.name, role });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    clearSession(res);
    res.json({ ok: true });
  });

  app.get('/api/auth/session', async (req: Request, res: Response) => {
    if (!req.user) {
      res.json({ ok: true, user: null });
      return;
    }
    const user = await UserModel.findById(req.user.id).select('email name role');
    if (!user) {
      res.json({ ok: true, user: null });
      return;
    }
    res.json({ ok: true, user: { email: user.email, name: user.name, role: user.role } });
  });

  app.post('/api/events', async (req: Request, res: Response) => {
    const settings = await getSettings();
    const templateId = typeof req.body?.templateId === 'string' ? req.body.templateId : 'toscana';
    const template = getTemplate(templateId);
    if (!template || settings.disabledTemplateIds.includes(template.id)) {
      fail(res, 400, 'template');
      return;
    }
    const type = template.category === 'wedding' ? 'wedding' : 'birthday';
    const birthdayKind =
      template.category === 'kids'
        ? 'infantil'
        : template.category === 'quince'
          ? 'quince'
          : template.category === 'eighteen'
            ? 'dieciocho'
            : template.category === 'adult'
              ? 'adulto'
              : null;
    const paletteId = typeof req.body?.paletteId === 'string' && isPaletteId(req.body.paletteId) ? req.body.paletteId : template.palette;
    const content = draftContent({ type, birthdayKind, draft: req.body?.content });
    const owner = req.user?.role === 'organizer' ? req.user.id : null;
    const anonymousKey = owner ? null : ensureAnon(req, res);
    const event = await EventModel.create({
      ownerId: owner,
      anonymousKey,
      type,
      birthdayKind: type === 'birthday' ? birthdayKind : null,
      templateId: template.id,
      paletteId,
      coverMode: 'names',
      accessMode: 'personal',
      draft: content,
      slugChoice: '',
    });
    res.status(201).json({ ok: true, id: String(event._id) });
  });

  app.get('/api/events', async (req: Request, res: Response) => {
    if (!req.user || req.user.role !== 'organizer') {
      fail(res, 401, 'auth');
      return;
    }
    const events = await EventModel.find({ ownerId: req.user.id }).sort({ updatedAt: -1 });
    res.json({
      ok: true,
      events: events.map((event) => ({
        id: String(event._id),
        title: publicMetaTitle(draftContent(event), eventTypeOf(event)),
        type: event.type,
        status: publicationState(event) === 'closed' ? 'expired' : event.status,
        slug: isLive(event) ? event.slug : null,
        paid: Boolean(event.paidAt),
        templateId: event.templateId,
        paletteId: event.paletteId,
      })),
    });
  });

  app.get('/api/events/:id', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const state = await refreshStatus(event);
    const settings = await getSettings();
    res.json({
      ok: true,
      event: {
        id: String(event._id),
        type: event.type,
        birthdayKind: event.birthdayKind,
        templateId: event.templateId,
        paletteId: event.paletteId,
        coverMode: event.coverMode,
        accessMode: event.accessMode,
        content: draftContent(event),
        slugChoice: event.slugChoice,
        slug: state === 'live' ? event.slug : null,
        paid: Boolean(event.paidAt),
        status: state === 'closed' ? 'expired' : event.status,
        publication: state,
        expiresOn: expiryLabel(event),
        priceCents: settings.priceCents,
        currency: settings.currency,
      },
    });
  });

  app.put('/api/events/:id', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const settings = await getSettings();
    const parsed = parseEventPatch(req.body, patchFromEvent(event));
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    if (parsed.value.templateId !== event.templateId && settings.disabledTemplateIds.includes(parsed.value.templateId)) {
      fail(res, 400, 'template');
      return;
    }
    event.type = parsed.value.type;
    event.birthdayKind = parsed.value.birthdayKind;
    event.templateId = parsed.value.templateId;
    event.paletteId = parsed.value.paletteId;
    event.coverMode = parsed.value.coverMode;
    event.accessMode = parsed.value.accessMode;
    event.slugChoice = parsed.value.slugChoice;
    event.draft = parsed.value.content;
    event.markModified('draft');
    await event.save();
    res.json({ ok: true });
  });

  app.get('/api/slugs/check', async (req: Request, res: Response) => {
    const event = await eventForActor(req, String(req.query.eventId ?? ''));
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    const slug = normalizeSlug(String(req.query.slug ?? ''));
    if (!slug) {
      res.json({ ok: true, slug: null, available: false });
      return;
    }
    res.json({ ok: true, slug, available: await slugOwnedBy(slug, String(event._id)) });
  });

  app.post('/api/events/:id/checkout', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    if (event.paidAt) {
      fail(res, 409, 'paid');
      return;
    }
    const slug = normalizeSlug(typeof req.body?.slug === 'string' ? req.body.slug : event.slugChoice);
    if (!slug) {
      fail(res, 400, 'validation', { errors: { slug: 'Elegí una dirección de al menos 3 caracteres, sin tildes ni espacios.' } });
      return;
    }
    const settings = await getSettings();
    try {
      await holdSlug(String(event._id), slug);
    } catch (error) {
      if (error instanceof SlugTakenError) {
        fail(res, 409, 'taken');
        return;
      }
      throw error;
    }
    event.slugChoice = slug;
    await event.save();
    const pending = await OrderModel.findOne({ eventId: event._id, status: { $in: ['pending', 'failed'] } }).sort({ createdAt: -1 });
    if (pending) {
      pending.slug = slug;
      pending.status = 'pending';
      await pending.save();
      res.json({ ok: true, orderId: String(pending._id), amountCents: pending.amountCents, currency: pending.currency, slug });
      return;
    }
    const order = await OrderModel.create({
      eventId: event._id,
      amountCents: settings.priceCents,
      currency: settings.currency,
      recipient: settings.recipient,
      status: 'pending',
      provider: 'sandbox',
      providerRef: newToken(),
      slug,
    });
    res.status(201).json({ ok: true, orderId: String(order._id), amountCents: order.amountCents, currency: order.currency, slug });
  });

  app.get('/api/orders/:id', async (req: Request, res: Response) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) {
      fail(res, 404, 'not_found');
      return;
    }
    const event = await eventForActor(req, String(order.eventId));
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    const content = draftContent(event);
    res.json({
      ok: true,
      order: {
        id: String(order._id),
        status: order.status,
        amountCents: order.amountCents,
        currency: order.currency,
        slug: order.slug,
        expiresOn: content.eventDate ? formatLastPublicDay(content.eventDate, content.timezone) : null,
        paid: Boolean(event.paidAt),
      },
    });
  });

  app.post('/api/orders/:id/sandbox-confirm', async (req: Request, res: Response) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) {
      fail(res, 404, 'not_found');
      return;
    }
    const event = await eventForActor(req, String(order.eventId));
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    const notice: PaymentNotice = {
      noticeId: `${order.providerRef}:sandbox-confirm`,
      providerRef: order.providerRef,
      status: 'paid',
      amountCents: order.amountCents,
      currency: order.currency,
      recipient: order.recipient,
    };
    if (!noticeMatches(order, notice)) {
      fail(res, 422, 'mismatch');
      return;
    }
    const result = await applyPaidNotice(order, notice.noticeId);
    res.json({ ok: true, already: result.already, status: 'paid' });
  });

  app.post('/api/orders/:id/sandbox-fail', async (req: Request, res: Response) => {
    const order = await OrderModel.findById(req.params.id);
    if (!order) {
      fail(res, 404, 'not_found');
      return;
    }
    const event = await eventForActor(req, String(order.eventId));
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    if (order.status === 'paid') {
      res.json({ ok: true, status: 'paid' });
      return;
    }
    order.status = 'failed';
    await order.save();
    res.json({ ok: true, status: 'failed' });
  });

  app.post('/api/payments/notice', async (req: Request, res: Response) => {
    const secret = webhookSecret();
    const header = req.get('x-festora-payment-secret') ?? '';
    if (!secret || !sameSecret(header, secret)) {
      fail(res, 401, 'unauthorized');
      return;
    }
    const body = req.body ?? {};
    const order = await OrderModel.findOne({ providerRef: body.providerRef });
    if (!order) {
      fail(res, 404, 'not_found');
      return;
    }
    const notice: PaymentNotice = {
      noticeId: typeof body.noticeId === 'string' ? body.noticeId.slice(0, 120) : '',
      providerRef: typeof body.providerRef === 'string' ? body.providerRef : '',
      status: typeof body.status === 'string' ? body.status : '',
      amountCents: typeof body.amountCents === 'number' ? body.amountCents : -1,
      currency: typeof body.currency === 'string' ? body.currency : '',
      recipient: typeof body.recipient === 'string' ? body.recipient : '',
    };
    if (!notice.noticeId || !noticeMatches(order, notice)) {
      fail(res, 422, 'mismatch');
      return;
    }
    const result = await applyPaidNotice(order, notice.noticeId);
    res.json({ ok: true, already: result.already });
  });

  app.post('/api/events/:id/publish', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    if (!event.paidAt) {
      fail(res, 402, 'unpaid');
      return;
    }
    const primary = await UrlModel.findOne({ eventId: event._id, role: 'primary' });
    if (!primary) {
      fail(res, 400, 'validation', { errors: { slug: 'Reservá la dirección antes de publicar.' } });
      return;
    }
    const content = draftContent(event);
    const errors = validateForPublish(content, eventTypeOf(event), event.coverMode === 'initials' ? 'initials' : 'names');
    if (Object.keys(errors).length > 0) {
      fail(res, 400, 'validation', { errors });
      return;
    }
    const template = getTemplate(event.templateId);
    event.published = content;
    event.markModified('published');
    event.publishedAt = now();
    event.publishedTemplateVersion = template?.version ?? 1;
    event.status = 'published';
    event.slug = primary.slug;
    event.expiresAt = publicClosesAt(content.eventDate, content.timezone);
    await event.save();
    res.json({ ok: true, slug: primary.slug, expiresOn: expiryLabel(event) });
  });

  app.post('/api/events/:id/slug', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    if (!event.paidAt) {
      fail(res, 402, 'unpaid');
      return;
    }
    const slug = normalizeSlug(typeof req.body?.slug === 'string' ? req.body.slug : '');
    if (!slug) {
      fail(res, 400, 'validation', { errors: { slug: 'Esa dirección no se puede usar.' } });
      return;
    }
    try {
      await promoteSlug(String(event._id), slug);
    } catch (error) {
      if (error instanceof SlugTakenError) {
        fail(res, 409, 'taken');
        return;
      }
      throw error;
    }
    event.slug = slug;
    event.slugChoice = slug;
    await event.save();
    res.json({ ok: true, slug });
  });

  app.get('/api/site/:slug', async (req: Request, res: Response) => {
    const slug = normalizeSlug(routeParam(req.params.slug)) ?? '';
    const reservation = slug ? await UrlModel.findOne({ slug, role: { $in: ['primary', 'alias'] } }) : null;
    if (!reservation) {
      fail(res, 404, 'not_found');
      return;
    }
    const event = await EventModel.findById(reservation.eventId);
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    const state = await refreshStatus(event);
    if (state === 'unpublished') {
      fail(res, 404, 'not_found');
      return;
    }
    const content = publishedContent(event);
    if (!content) {
      fail(res, 404, 'not_found');
      return;
    }
    if (state === 'closed') {
      res.status(410).json({ ok: false, error: 'closed', title: publicMetaTitle(content, eventTypeOf(event)) });
      return;
    }
    res.json({
      ok: true,
      slug: event.slug,
      alias: reservation.role === 'alias',
      templateId: event.templateId,
      templateVersion: event.publishedTemplateVersion,
      paletteId: event.paletteId,
      coverMode: event.coverMode,
      eventType: event.type,
      accessMode: event.accessMode,
      title: publicMetaTitle(content, eventTypeOf(event)),
      expiresOn: formatLastPublicDay(content.eventDate, content.timezone),
      content: toPublicContent(content, eventTypeOf(event)),
    });
  });

  app.post('/api/site/:slug/rsvp', async (req: Request, res: Response) => {
    const outcome = await liveBySlug(routeParam(req.params.slug));
    if (!outcome) {
      fail(res, 404, 'unavailable');
      return;
    }
    if (outcome.state !== 'live' || outcome.event.accessMode !== 'open' || !outcome.publicContent.rsvp) {
      fail(res, 404, 'unavailable');
      return;
    }
    if (!consumeLimit(`rsvp:${ipOf(req)}:${outcome.event.slug}`, 20, 60 * 60 * 1000)) {
      fail(res, 429, 'rate_limited');
      return;
    }
    const parsed = validateRsvp(req.body, { slots: 10, askDietary: outcome.publicContent.rsvp.askDietary, askChildren: outcome.publicContent.rsvp.askChildren, open: true });
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    const invitation = await InvitationModel.create({
      eventId: outcome.event._id,
      token: newToken(),
      guestName: parsed.value.contactName,
      slots: Math.max(1, parsed.value.confirmedCount + parsed.value.children.length),
      source: 'open',
      status: 'active',
    });
    await saveRsvp(outcome.event._id, invitation._id, parsed.value, outcome.publicContent);
    const pass = await PassModel.findOne({ invitationId: invitation._id, voided: false });
    res.status(201).json({ ok: true, passToken: pass?.token ?? null });
  });

  app.get('/api/invitations/:token', async (req: Request, res: Response) => {
    const loaded = await liveInvitation(routeParam(req.params.token));
    if (!loaded) {
      fail(res, 404, 'unavailable');
      return;
    }
    const rsvp = await RsvpModel.findOne({ invitationId: loaded.invitation._id });
    const songs = await SongModel.find({ invitationId: loaded.invitation._id }).sort({ createdAt: 1 });
    const message = await MessageModel.findOne({ invitationId: loaded.invitation._id });
    const pass = await PassModel.findOne({ invitationId: loaded.invitation._id, voided: false });
    res.json({
      ok: true,
      guestName: loaded.invitation.guestName,
      greeting: loaded.invitation.greeting,
      slots: loaded.invitation.slots,
      rsvp: rsvp ? presentRsvp(rsvp) : null,
      songs: songs.map((song) => ({ title: song.title, artist: song.artist, comment: song.comment, link: song.link })),
      message: message?.body ?? '',
      passToken: pass && loaded.publicContent.rsvp ? pass.token : null,
      event: publicPayload(loaded.event, loaded.reservationSlug, loaded.publicContent),
    });
  });

  app.post('/api/invitations/:token/rsvp', async (req: Request, res: Response) => {
    const loaded = await liveInvitation(routeParam(req.params.token));
    if (!loaded || !loaded.publicContent.rsvp) {
      fail(res, 404, 'unavailable');
      return;
    }
    if (!consumeLimit(`rsvp:${ipOf(req)}:${routeParam(req.params.token)}`, 30, 60 * 60 * 1000)) {
      fail(res, 429, 'rate_limited');
      return;
    }
    const parsed = validateRsvp(req.body, {
      slots: loaded.invitation.slots,
      askDietary: loaded.publicContent.rsvp.askDietary,
      askChildren: loaded.publicContent.rsvp.askChildren,
      open: false,
    });
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    const saved = await saveRsvp(loaded.event._id, loaded.invitation._id, parsed.value, loaded.publicContent);
    res.json({ ok: true, rsvp: presentRsvp(saved) });
  });

  app.post('/api/invitations/:token/songs', async (req: Request, res: Response) => {
    const loaded = await liveInvitation(routeParam(req.params.token));
    if (!loaded || !loaded.publicContent.songs) {
      fail(res, 404, 'unavailable');
      return;
    }
    const parsed = validateSong(req.body);
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    const count = await SongModel.countDocuments({ invitationId: loaded.invitation._id });
    if (count >= 5) {
      fail(res, 400, 'validation', { errors: { title: 'Ya sugeriste 5 canciones.' } });
      return;
    }
    await SongModel.create({ eventId: loaded.event._id, invitationId: loaded.invitation._id, ...parsed.value });
    res.status(201).json({ ok: true });
  });

  app.post('/api/invitations/:token/message', async (req: Request, res: Response) => {
    const loaded = await liveInvitation(routeParam(req.params.token));
    if (!loaded || !loaded.publicContent.songs?.messagesEnabled) {
      fail(res, 404, 'unavailable');
      return;
    }
    const parsed = validateMessage(req.body);
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    await MessageModel.updateOne({ invitationId: loaded.invitation._id }, { eventId: loaded.event._id, invitationId: loaded.invitation._id, body: parsed.value }, { upsert: true });
    res.json({ ok: true });
  });

  app.get('/api/events/:id/guests', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const live = isLive(event);
    const invitations = await InvitationModel.find({ eventId: event._id, source: 'personal' }).sort({ createdAt: 1 });
    const rsvps = await RsvpModel.find({ eventId: event._id });
    const byId = new Map(rsvps.map((rsvp) => [String(rsvp.invitationId), rsvp]));
    const stats = summarizeAttendance(
      invitations.map((guest) => ({
        id: String(guest._id),
        groupName: guest.groupName,
        guestName: guest.guestName,
        slots: guest.slots,
        status: guest.status === 'revoked' ? 'revoked' : 'active',
      })),
      rsvps
        .filter((rsvp) => invitations.some((guest) => String(guest._id) === String(rsvp.invitationId)))
        .map((rsvp) => ({ invitationId: String(rsvp.invitationId), attendance: rsvp.attendance === 'no' ? 'no' : 'yes', confirmedCount: rsvp.confirmedCount })),
      event.accessMode === 'open' ? 'open' : 'personal',
    );
    res.json({
      ok: true,
      accessMode: event.accessMode,
      linksReady: live,
      stats,
      guests: invitations.map((guest) => ({
        id: String(guest._id),
        guestName: guest.guestName,
        givenName: guest.givenName,
        familyName: guest.familyName,
        groupName: guest.groupName,
        slots: guest.slots,
        status: guest.status,
        notes: guest.notes,
        greeting: guest.greeting,
        token: live && guest.status === 'active' ? guest.token : null,
        rsvp: byId.get(String(guest._id)) ? presentRsvp(byId.get(String(guest._id))!) : null,
      })),
    });
  });

  app.post('/api/events/:id/guests', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const parsed = validateGuest(req.body);
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    const guest = await InvitationModel.create({ eventId: event._id, token: newToken(), source: 'personal', ...parsed.value });
    res.status(201).json({ ok: true, id: String(guest._id) });
  });

  app.patch('/api/events/:id/guests/:guestId', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const guest = await InvitationModel.findOne({ _id: req.params.guestId, eventId: event._id, source: 'personal' });
    if (!guest) {
      fail(res, 404, 'not_found');
      return;
    }
    const parsed = validateGuest({ ...guest.toObject(), ...req.body, name: req.body?.guestName ?? req.body?.name ?? guest.guestName });
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: parsed.errors });
      return;
    }
    const confirmed = await RsvpModel.findOne({ invitationId: guest._id, attendance: 'yes' });
    if (confirmed && parsed.value.slots < confirmed.confirmedCount + confirmed.children.length) {
      fail(res, 400, 'validation', { errors: { slots: 'Ya hay más personas confirmadas que esos cupos.' } });
      return;
    }
    Object.assign(guest, parsed.value);
    await guest.save();
    res.json({ ok: true });
  });

  app.delete('/api/events/:id/guests/:guestId', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const guest = await InvitationModel.findOne({ _id: req.params.guestId, eventId: event._id });
    if (!guest) {
      fail(res, 404, 'not_found');
      return;
    }
    await Promise.all([
      RsvpModel.deleteOne({ invitationId: guest._id }),
      SongModel.deleteMany({ invitationId: guest._id }),
      MessageModel.deleteOne({ invitationId: guest._id }),
      PassModel.deleteOne({ invitationId: guest._id }),
      guest.deleteOne(),
    ]);
    res.json({ ok: true });
  });

  app.post('/api/events/:id/guests/import', upload.single('file'), async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const commit = req.body?.commit === 'true' || req.body?.commit === true;
    const allowDuplicates = req.body?.allowDuplicates === 'true' || req.body?.allowDuplicates === true;
    let records: Record<string, unknown>[] = [];
    if (req.file) {
      const name = req.file.originalname.toLowerCase();
      if (name.endsWith('.csv')) records = parseCsv(req.file.buffer.toString('utf8'));
      else {
        const book = XLSX.read(req.file.buffer, { type: 'buffer' });
        const sheet = book.Sheets[book.SheetNames[0]];
        records = XLSX.utils.sheet_to_json(sheet, { defval: '' });
      }
    } else if (Array.isArray(req.body?.rows)) {
      records = req.body.rows;
    }
    const parsed = guestRowsFromRecords(records);
    const existing = await InvitationModel.find({ eventId: event._id, source: 'personal' });
    const duplicates = duplicateNames(parsed.rows, existing.map((guest) => guest.guestName));
    if (!commit) {
      res.json({ ok: true, rows: parsed.rows, errors: parsed.errors, duplicates });
      return;
    }
    const duplicateSet = new Set(duplicates.map((name) => name.toLocaleLowerCase('es')));
    let created = 0;
    for (const row of parsed.rows) {
      if (!allowDuplicates && duplicateSet.has(row.name.toLocaleLowerCase('es'))) continue;
      const guest = validateGuest({ name: row.name, slots: row.slots, groupName: row.group, notes: row.notes });
      if (!guest.ok) continue;
      await InvitationModel.create({ eventId: event._id, token: newToken(), source: 'personal', ...guest.value });
      created += 1;
    }
    res.json({ ok: true, created, duplicates, errors: parsed.errors });
  });

  app.get('/api/events/:id/export.csv', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const [guests, rsvps, songs, messages] = await Promise.all([
      InvitationModel.find({ eventId: event._id }),
      RsvpModel.find({ eventId: event._id }),
      SongModel.find({ eventId: event._id }),
      MessageModel.find({ eventId: event._id }),
    ]);
    const rsvpBy = new Map(rsvps.map((rsvp) => [String(rsvp.invitationId), rsvp]));
    const rows = guests.map((guest) => {
      const rsvp = rsvpBy.get(String(guest._id));
      const guestSongs = songs.filter((song) => String(song.invitationId) === String(guest._id)).map((song) => `${song.title} — ${song.artist}`);
      const message = messages.find((item) => String(item.invitationId) === String(guest._id));
      return [
        guest.guestName,
        guest.groupName,
        String(guest.slots),
        guest.status,
        rsvp?.attendance ?? '',
        rsvp ? String(rsvp.confirmedCount) : '',
        rsvp?.companions.map((person) => person.name).join('; ') ?? '',
        rsvp?.children.map((person) => person.name).join('; ') ?? '',
        [rsvp?.guestDietary, rsvp?.guestAllergies].filter(Boolean).join(' '),
        guestSongs.join(' | '),
        message?.body ?? '',
      ];
    });
    const csv = toCsv(['nombre', 'grupo', 'cupos', 'estado', 'asistencia', 'confirmados', 'acompanantes', 'ninos', 'alimentacion', 'canciones', 'mensaje'], rows);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.send(csv);
  });

  app.get('/api/events/:id/floor', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const floor = await FloorModel.findOne({ eventId: event._id });
    res.json({ ok: true, plan: floor?.plan ?? emptyFloor() });
  });

  app.put('/api/events/:id/floor', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const parsed = validateFloor(req.body?.plan ?? req.body);
    if (!parsed.ok) {
      fail(res, 400, 'validation', { errors: { plan: parsed.message } });
      return;
    }
    const guests = await InvitationModel.find({ eventId: event._id });
    const ids = new Set(guests.map((guest) => String(guest._id)));
    for (const chair of parsed.value.chairs) {
      if (chair.invitationId && !ids.has(chair.invitationId)) chair.invitationId = null;
    }
    await FloorModel.updateOne({ eventId: event._id }, { eventId: event._id, plan: parsed.value }, { upsert: true });
    res.json({ ok: true, plan: parsed.value });
  });

  app.post('/api/events/:id/door', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    if (!req.user || req.user.role === 'door') {
      fail(res, 403, 'forbidden');
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email.includes('@') || password.length < 8 || name.length < 2) {
      fail(res, 400, 'validation', { errors: { form: 'Nombre, correo y una clave de al menos 8 caracteres.' } });
      return;
    }
    const existing = await UserModel.findOne({ email });
    if (existing && existing.role !== 'door') {
      fail(res, 409, 'email');
      return;
    }
    if (existing) {
      if (!existing.eventIds.some((id) => String(id) === String(event._id))) existing.eventIds.push(event._id);
      existing.name = name;
      existing.passwordHash = await hashPassword(password);
      await existing.save();
    } else {
      await UserModel.create({
        email,
        name,
        passwordHash: await hashPassword(password),
        role: 'door',
        eventIds: [event._id],
      });
    }
    res.status(201).json({ ok: true });
  });

  app.post('/api/passes/check-in', async (req: Request, res: Response) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const pass = await PassModel.findOne({ token });
    if (!pass) {
      fail(res, 404, 'unavailable');
      return;
    }
    const event = await eventForDoor(req, String(pass.eventId));
    if (!event || !isLive(event) || pass.voided) {
      fail(res, 404, 'unavailable');
      return;
    }
    const rsvp = await RsvpModel.findOne({ invitationId: pass.invitationId, attendance: 'yes' });
    const invitation = await InvitationModel.findById(pass.invitationId);
    if (!rsvp || !invitation) {
      fail(res, 409, 'not_confirmed');
      return;
    }
    if (pass.accreditedAt) {
      res.json({ ok: true, already: true, guestName: invitation.guestName, count: pass.accreditedCount, total: pass.accreditedCount });
      return;
    }
    pass.accreditedAt = now();
    pass.accreditedCount = rsvp.confirmedCount + rsvp.children.length;
    await pass.save();
    res.json({ ok: true, already: false, guestName: invitation.guestName, count: pass.accreditedCount, total: pass.accreditedCount });
  });

  app.get('/api/events/:id/check-ins', async (req: Request, res: Response) => {
    const event = await eventForDoor(req, routeParam(req.params.id));
    if (!event) {
      fail(res, 404, 'not_found');
      return;
    }
    const passes = await PassModel.find({ eventId: event._id, accreditedAt: { $ne: null } }).sort({ accreditedAt: -1 });
    const invitations = await InvitationModel.find({ eventId: event._id });
    const names = new Map(invitations.map((guest) => [String(guest._id), guest.guestName]));
    const rsvps = await RsvpModel.find({ eventId: event._id });
    const breakdown = { celiac: 0, vegetarian: 0, vegan: 0, other: 0, allergies: 0, children: 0 };
    for (const rsvp of rsvps) {
      const diets = [rsvp.guestDietary, ...rsvp.companions.map((person) => person.dietary), ...rsvp.children.map((person) => person.dietary)];
      for (const diet of diets) {
        if (diet === 'celiac') breakdown.celiac += 1;
        if (diet === 'vegetarian') breakdown.vegetarian += 1;
        if (diet === 'vegan') breakdown.vegan += 1;
        if (diet === 'other') breakdown.other += 1;
      }
      if (rsvp.guestAllergies || rsvp.companions.some((person) => person.allergies) || rsvp.children.some((person) => person.allergies)) breakdown.allergies += 1;
      breakdown.children += rsvp.children.length;
    }
    res.json({
      ok: true,
      total: passes.reduce((sum, pass) => sum + pass.accreditedCount, 0),
      breakdown,
      entries: passes.map((pass) => ({
        guestName: names.get(String(pass.invitationId)) ?? 'Invitado',
        count: pass.accreditedCount,
        accreditedAt: pass.accreditedAt,
      })),
    });
  });

  app.get('/api/events/:id/album', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const link = await AlbumLinkModel.findOne({ eventId: event._id });
    const assets = await AlbumAssetModel.find({ eventId: event._id }).sort({ createdAt: -1 });
    const live = isLive(event);
    res.json({
      ok: true,
      revoked: link?.revoked ?? false,
      url: live && link && !link.revoked ? `${originOf(req)}/album/${link.token}` : null,
      assets: assets.map(presentAsset),
    });
  });

  app.post('/api/events/:id/album/link', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    if (!event.paidAt) {
      fail(res, 402, 'unpaid');
      return;
    }
    let link = await AlbumLinkModel.findOne({ eventId: event._id });
    if (!link) link = await AlbumLinkModel.create({ eventId: event._id, token: newToken(), revoked: false });
    else {
      link.revoked = false;
      link.token = newToken();
      await link.save();
    }
    const live = isLive(event);
    res.json({ ok: true, url: live ? `${originOf(req)}/album/${link.token}` : null });
  });

  app.post('/api/events/:id/album/revoke', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    await AlbumLinkModel.updateOne({ eventId: event._id }, { revoked: true });
    res.json({ ok: true });
  });

  app.patch('/api/events/:id/album/:assetId', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const asset = await AlbumAssetModel.findOne({ _id: req.params.assetId, eventId: event._id });
    if (!asset) {
      fail(res, 404, 'not_found');
      return;
    }
    if (typeof req.body?.released === 'boolean') asset.released = req.body.released;
    await asset.save();
    res.json({ ok: true, asset: presentAsset(asset) });
  });

  app.delete('/api/events/:id/album/:assetId', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const asset = await AlbumAssetModel.findOne({ _id: req.params.assetId, eventId: event._id });
    if (!asset) {
      fail(res, 404, 'not_found');
      return;
    }
    await removeStored(String(event._id), asset.storedName);
    await removeStored(String(event._id), asset.thumbName);
    await asset.deleteOne();
    res.json({ ok: true });
  });

  app.get('/api/events/:id/album/download', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const assets = await AlbumAssetModel.find({ eventId: event._id });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="album-festora.zip"');
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.on('error', () => res.destroy());
    archive.pipe(res);
    for (const asset of assets) {
      const target = safeMediaPath(String(event._id), asset.storedName);
      if (!target) continue;
      try {
        await fileAccess(target);
        archive.append(createReadStream(target), { name: asset.originalName || asset.storedName });
      } catch {
        continue;
      }
    }
    await archive.finalize();
  });

  app.get('/api/album/:token', async (req: Request, res: Response) => {
    const loaded = await liveAlbum(routeParam(req.params.token));
    if (!loaded) {
      fail(res, 404, 'unavailable');
      return;
    }
    const assets = await AlbumAssetModel.find({ eventId: loaded.event._id, released: true }).sort({ createdAt: -1 });
    res.json({
      ok: true,
      title: publicMetaTitle(loaded.content, eventTypeOf(loaded.event)),
      intro: loaded.publicContent.album?.intro ?? '',
      assets: assets.map((asset) => ({ id: String(asset._id), kind: asset.kind, thumb: asset.thumbName ?? asset.storedName })),
    });
  });

  app.post('/api/album/:token/uploads', upload.single('file'), async (req: Request, res: Response) => {
    const loaded = await liveAlbum(routeParam(req.params.token));
    if (!loaded || !req.file) {
      fail(res, loaded ? 400 : 404, loaded ? 'file' : 'unavailable');
      return;
    }
    const settings = await getSettings();
    const used = await AlbumAssetModel.aggregate<{ total: number }>([{ $match: { eventId: loaded.event._id } }, { $group: { _id: null, total: { $sum: '$size' } } }]);
    const total = used[0]?.total ?? 0;
    try {
      const saved = await storeUpload(String(loaded.event._id), req.file, settings, 'album');
      if (!saved) {
        fail(res, 400, 'file');
        return;
      }
      if (total + saved.size > settings.albumMaxBytes) {
        await removeStored(String(loaded.event._id), saved.name);
        await removeStored(String(loaded.event._id), saved.thumb);
        fail(res, 413, 'quota');
        return;
      }
      const asset = await AlbumAssetModel.create({
        eventId: loaded.event._id,
        kind: saved.kind === 'video' ? 'video' : 'photo',
        storedName: saved.name,
        originalName: req.file.originalname.slice(0, 120),
        mime: req.file.mimetype,
        size: saved.size,
        thumbName: saved.thumb,
        released: false,
      });
      res.status(201).json({ ok: true, id: String(asset._id) });
    } catch {
      fail(res, 400, 'file');
    }
  });

  app.get('/api/album/:token/files/:name', async (req: Request, res: Response) => {
    const loaded = await liveAlbum(routeParam(req.params.token));
    if (!loaded) {
      fail(res, 404, 'not_found');
      return;
    }
    const asset = await AlbumAssetModel.findOne({
      eventId: loaded.event._id,
      released: true,
      $or: [{ thumbName: req.params.name }, { storedName: req.params.name }],
    });
    if (!asset) {
      fail(res, 404, 'not_found');
      return;
    }
    const target = safeMediaPath(String(loaded.event._id), routeParam(req.params.name));
    if (!target) {
      fail(res, 404, 'not_found');
      return;
    }
    res.sendFile(target);
  });

  app.post('/api/events/:id/media', upload.single('file'), async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event || !req.file) {
      if (event) fail(res, 400, 'file');
      return;
    }
    const settings = await getSettings();
    const role = req.body?.role === 'music' ? 'music' : 'gallery';
    try {
      const saved = await storeUpload(String(event._id), req.file, settings, role);
      if (!saved || (role === 'music' && saved.kind !== 'audio') || (role === 'gallery' && saved.kind !== 'photo')) {
        if (saved) await removeStored(String(event._id), saved.name);
        fail(res, 400, 'file');
        return;
      }
      res.status(201).json({ ok: true, path: saved.name, thumb: saved.thumb });
    } catch {
      fail(res, 400, 'file');
    }
  });

  app.delete('/api/events/:id/media', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const name = typeof req.body?.path === 'string' ? req.body.path : '';
    await removeStored(String(event._id), name);
    const draft = draftContent(event);
    draft.gallery.items = draft.gallery.items.filter((item) => item.path !== name);
    if (draft.welcome.musicPath === name) draft.welcome.musicPath = null;
    event.draft = draft;
    event.markModified('draft');
    await event.save();
    res.json({ ok: true });
  });

  app.get('/api/events/:id/media/:name', async (req: Request, res: Response) => {
    const event = await loadOwned(req, res);
    if (!event) return;
    const target = safeMediaPath(String(event._id), routeParam(req.params.name));
    if (!target) {
      fail(res, 404, 'not_found');
      return;
    }
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(target);
  });

  app.get('/api/public-media/:slug/:name', async (req: Request, res: Response) => {
    const outcome = await liveBySlug(routeParam(req.params.slug));
    if (!outcome || outcome.state !== 'live') {
      fail(res, 404, 'not_found');
      return;
    }
    const allowed = new Set(referencedMedia(outcome.publicContent));
    if (!allowed.has(routeParam(req.params.name))) {
      fail(res, 404, 'not_found');
      return;
    }
    const target = safeMediaPath(String(outcome.event._id), routeParam(req.params.name));
    if (!target) {
      fail(res, 404, 'not_found');
      return;
    }
    res.sendFile(target);
  });

  app.get('/api/qr', async (req: Request, res: Response) => {
    const target = typeof req.query.url === 'string' ? req.query.url : '';
    if (!target.startsWith(`${originOf(req)}/`)) {
      fail(res, 400, 'url');
      return;
    }
    const dataUrl = await QRCode.toDataURL(target, { margin: 1, width: 480 });
    res.json({ ok: true, dataUrl });
  });

  app.get('/api/platform/settings', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const settings = await getSettings();
    res.json({ ok: true, settings: publicSettings(settings), paymentsLive: false });
  });

  app.put('/api/platform/settings', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const settings = await getSettings();
    const price = Number(req.body?.priceCents);
    if (Number.isInteger(price) && price >= 100 && price <= 1_000_000) settings.priceCents = price;
    const recipient = typeof req.body?.recipient === 'string' ? req.body.recipient.trim().slice(0, 80) : '';
    if (recipient) settings.recipient = recipient;
    for (const key of ['maxPhotoBytes', 'maxVideoBytes', 'maxAudioBytes', 'albumMaxBytes'] as const) {
      const value = Number(req.body?.[key]);
      if (Number.isInteger(value) && value >= 1024 * 1024 && value <= 50 * 1024 * 1024 * 1024) settings[key] = value;
    }
    if (Array.isArray(req.body?.disabledTemplateIds)) {
      settings.disabledTemplateIds = req.body.disabledTemplateIds.filter((id: unknown) => typeof id === 'string' && isTemplateId(id));
    }
    await settings.save();
    res.json({ ok: true, settings: publicSettings(settings), paymentsLive: false });
  });

  app.get('/api/platform/overview', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const [clients, events, orders, requests] = await Promise.all([
      UserModel.countDocuments({ role: 'organizer' }),
      EventModel.countDocuments(),
      OrderModel.countDocuments({ status: 'paid' }),
      DesignRequestModel.countDocuments(),
    ]);
    res.json({ ok: true, clients, events, paidOrders: orders, requests });
  });

  app.get('/api/platform/clients', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const users = await UserModel.find().select('email name role createdAt').sort({ createdAt: -1 }).limit(200);
    res.json({ ok: true, clients: users.map((user) => ({ id: String(user._id), email: user.email, name: user.name, role: user.role })) });
  });

  app.get('/api/platform/events', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const events = await EventModel.find().sort({ updatedAt: -1 }).limit(200);
    res.json({
      ok: true,
      events: events.map((event) => ({
        id: String(event._id),
        ownerId: event.ownerId ? String(event.ownerId) : null,
        title: publicMetaTitle(draftContent(event), eventTypeOf(event)),
        type: event.type,
        status: publicationState(event),
        slug: event.slug,
        paid: Boolean(event.paidAt),
      })),
    });
  });

  app.get('/api/platform/orders', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const orders = await OrderModel.find().sort({ createdAt: -1 }).limit(200);
    res.json({
      ok: true,
      orders: orders.map((order) => ({
        id: String(order._id),
        eventId: String(order.eventId),
        amountCents: order.amountCents,
        currency: order.currency,
        status: order.status,
        recipient: order.recipient,
        slug: order.slug,
      })),
    });
  });

  app.get('/api/platform/requests', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      fail(res, 404, 'not_found');
      return;
    }
    const requests = await DesignRequestModel.find().sort({ createdAt: -1 }).limit(200);
    res.json({ ok: true, requests });
  });
}

function isAdmin(req: Request): boolean {
  return req.user?.role === 'platform_admin';
}

function publicSettings(settings: { priceCents: number; currency: string; maxPhotoBytes: number; maxVideoBytes: number; maxAudioBytes: number; albumMaxBytes: number; recipient: string; disabledTemplateIds: string[] }) {
  return {
    priceCents: settings.priceCents,
    currency: settings.currency,
    maxPhotoBytes: settings.maxPhotoBytes,
    maxVideoBytes: settings.maxVideoBytes,
    maxAudioBytes: settings.maxAudioBytes,
    albumMaxBytes: settings.albumMaxBytes,
    recipient: settings.recipient,
    disabledTemplateIds: settings.disabledTemplateIds,
  };
}

function peopleOf(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = item && typeof item === 'object' ? item as Record<string, unknown> : {};
    return {
      name: typeof record.name === 'string' ? record.name : '',
      dietary: typeof record.dietary === 'string' ? record.dietary : null,
      dietaryNote: typeof record.dietaryNote === 'string' ? record.dietaryNote : '',
      allergies: typeof record.allergies === 'string' ? record.allergies : '',
    };
  });
}

function presentRsvp(rsvp: {
  attendance: string;
  confirmedCount: number;
  guestDietary?: string | null;
  guestDietaryNote?: string;
  guestAllergies?: string;
  companions?: unknown;
  children?: unknown;
  contactName?: string;
  afterDeadline?: boolean;
}) {
  return {
    attendance: rsvp.attendance,
    confirmedCount: rsvp.confirmedCount,
    guestDietary: rsvp.guestDietary ?? null,
    guestDietaryNote: rsvp.guestDietaryNote ?? '',
    guestAllergies: rsvp.guestAllergies ?? '',
    companions: peopleOf(rsvp.companions),
    children: peopleOf(rsvp.children),
    contactName: rsvp.contactName ?? '',
    afterDeadline: Boolean(rsvp.afterDeadline),
  };
}

function presentAsset(asset: { _id: unknown; kind: string; originalName: string; size: number; released: boolean; createdAt?: Date }) {
  return {
    id: String(asset._id),
    kind: asset.kind,
    originalName: asset.originalName,
    size: asset.size,
    released: asset.released,
    createdAt: asset.createdAt ?? null,
  };
}

function publicPayload(event: { templateId: string; paletteId: string; coverMode?: string; type?: string; accessMode?: string; publishedTemplateVersion?: number | null; slug?: string | null }, slug: string, content: ReturnType<typeof toPublicContent>) {
  return {
    slug,
    templateId: event.templateId,
    templateVersion: event.publishedTemplateVersion ?? 1,
    paletteId: event.paletteId,
    coverMode: event.coverMode,
    eventType: event.type,
    accessMode: event.accessMode,
    title: publicMetaTitle(publishedContent(event as { published?: unknown }) ?? draftContent(event as { draft?: unknown }), eventTypeOf(event)),
    content,
  };
}

async function liveBySlug(slugValue: string) {
  const slug = normalizeSlug(slugValue);
  if (!slug) return null;
  const reservation = await UrlModel.findOne({ slug, role: { $in: ['primary', 'alias'] } });
  if (!reservation) return null;
  const event = await EventModel.findById(reservation.eventId);
  if (!event) return null;
  const state = await refreshStatus(event);
  const stored = publishedContent(event);
  if (!stored) return null;
  return { event, state, reservationSlug: slug, content: stored, publicContent: toPublicContent(stored, eventTypeOf(event)) };
}

async function liveInvitation(token: string) {
  if (!/^[a-f0-9]{32}$/i.test(token)) return null;
  const invitation = await InvitationModel.findOne({ token, status: 'active' });
  if (!invitation) return null;
  const event = await EventModel.findById(invitation.eventId);
  if (!event || !isLive(event)) return null;
  const stored = publishedContent(event);
  if (!stored) return null;
  return {
    invitation,
    event,
    reservationSlug: event.slug ?? '',
    publicContent: toPublicContent(stored, eventTypeOf(event)),
  };
}

async function liveAlbum(token: string) {
  if (!/^[a-f0-9]{32}$/i.test(token)) return null;
  const link = await AlbumLinkModel.findOne({ token, revoked: false });
  if (!link) return null;
  const event = await EventModel.findById(link.eventId);
  if (!event || !isLive(event)) return null;
  const stored = publishedContent(event);
  if (!stored) return null;
  const publicContent = toPublicContent(stored, eventTypeOf(event));
  if (!publicContent.album) return null;
  return { event, content: stored, publicContent };
}

async function saveRsvp(eventId: unknown, invitationId: unknown, value: RsvpInput, content: { rsvp: { deadline?: string } | null }) {
  const afterDeadline = deadlinePassed(content.rsvp?.deadline ?? '', now());
  const saved = await RsvpModel.findOneAndUpdate(
    { invitationId },
    { eventId, invitationId, ...value, afterDeadline },
    { upsert: true, new: true },
  );
  await syncPass(eventId, invitationId, value.attendance === 'yes');
  if (!saved) throw new Error('No se pudo guardar la respuesta.');
  return saved;
}

async function syncPass(eventId: unknown, invitationId: unknown, attending: boolean) {
  const existing = await PassModel.findOne({ invitationId });
  if (!attending) {
    if (existing) {
      existing.voided = true;
      await existing.save();
    }
    return;
  }
  if (existing) {
    existing.voided = false;
    await existing.save();
    return;
  }
  await PassModel.create({ eventId, invitationId, token: newToken(), voided: false });
}

type StoredUpload = { name: string; thumb: string | null; size: number; kind: 'photo' | 'audio' | 'video' };

async function storeUpload(
  eventId: string,
  file: { buffer: Buffer; mimetype: string; size: number },
  settings: { maxPhotoBytes: number; maxAudioBytes: number; maxVideoBytes: number },
  role: 'gallery' | 'music' | 'album',
): Promise<StoredUpload | null> {
  if (role !== 'music' && imageMime(file.mimetype)) {
    if (file.size > settings.maxPhotoBytes) return null;
    const saved = await savePhoto(eventId, file.buffer);
    return { name: saved.name, thumb: saved.thumb, size: saved.size, kind: 'photo' };
  }
  if (role !== 'gallery') {
    const audio = audioExtension(file.mimetype);
    if (audio) {
      if (file.size > settings.maxAudioBytes) return null;
      const saved = await saveBuffer(eventId, file.buffer, audio);
      return { name: saved.name, thumb: null, size: saved.size, kind: 'audio' };
    }
  }
  if (role === 'album') {
    const video = videoExtension(file.mimetype);
    if (!video || file.size > settings.maxVideoBytes) return null;
    const saved = await saveBuffer(eventId, file.buffer, video);
    return { name: saved.name, thumb: null, size: saved.size, kind: 'video' };
  }
  return null;
}
