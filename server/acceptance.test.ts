import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { emptyContent } from '../src/lib/content';
import { setNowForTests } from '../src/lib/clock';
import { createApp } from './app';
import { connectDb, disconnectDb } from './db';
import { EventModel, InvitationModel, OrderModel, PassModel, RsvpModel, SettingsModel } from './models';
import { ensurePlatform } from './seed';

let memory: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'festora-test-secret-key';
  process.env.PAYMENT_WEBHOOK_SECRET = 'festora-webhook-secreto';
  memory = await MongoMemoryServer.create();
  await connectDb(memory.getUri());
  app = createApp();
});

beforeEach(async () => {
  setNowForTests(null);
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) await collection.deleteMany({});
  await ensurePlatform();
});

afterAll(async () => {
  await disconnectDb();
  await memory.stop();
});

type Agent = ReturnType<typeof request.agent>;

async function organizer(email: string): Promise<Agent> {
  const agent = request.agent(app);
  const response = await agent.post('/api/auth/register').send({ name: 'Valeria Costa', email, password: 'clave-segura' });
  expect(response.status).toBe(201);
  return agent;
}

function weddingContent() {
  const content = emptyContent('wedding', null);
  content.eventDate = '2026-11-14';
  content.eventTime = '19:30';
  content.timezone = 'America/Montevideo';
  content.wedding = { partnerA: 'Valentina Ruiz', partnerB: 'Mateo Costa', initialsA: 'V', initialsB: 'M' };
  content.places.items[0].name = 'Salón Los Cedros';
  content.places.items[0].address = 'Calle Ejemplo 10';
  content.closing.body = 'Gracias por acompañarnos.';
  content.gifts.enabled = true;
  content.gifts.intro = 'Si querés colaborar con el viaje.';
  content.gifts.accounts = [{ id: 'cuenta-1', bank: 'Banco Ejemplo', holder: 'Valentina Ruiz', accountType: 'Caja de ahorro', currency: 'UYU', number: '0000000000' }];
  return content;
}

async function saveDraft(agent: Agent, id: string, content = weddingContent(), extra: Record<string, unknown> = {}) {
  const response = await agent.put(`/api/events/${id}`).send({
    type: 'wedding',
    birthdayKind: null,
    templateId: 'toscana',
    paletteId: 'oliva',
    coverMode: 'names',
    accessMode: 'personal',
    slugChoice: 'valentina-y-mateo',
    content,
    ...extra,
  });
  expect(response.status).toBe(200);
}

async function pay(agent: Agent, id: string, slug = 'valentina-y-mateo') {
  const checkout = await agent.post(`/api/events/${id}/checkout`).send({ slug });
  expect(checkout.status).toBe(201);
  const confirm = await agent.post(`/api/orders/${checkout.body.orderId}/sandbox-confirm`).send({});
  expect(confirm.body.status).toBe('paid');
  return checkout.body.orderId as string;
}

describe('criterios de aceptación', () => {
  it('no deja ver un borrador por la dirección copiada ni publicar con un pago pendiente', async () => {
    const owner = await organizer('ana@ejemplo.test');
    const stranger = request.agent(app);
    const created = await owner.post('/api/events').send({ templateId: 'toscana', paletteId: 'oliva' });
    const id = created.body.id as string;
    expect((await stranger.get(`/api/events/${id}`)).status).toBe(404);
    await saveDraft(owner, id);
    const checkout = await owner.post(`/api/events/${id}/checkout`).send({ slug: 'valentina-y-mateo' });
    expect((await owner.post(`/api/events/${id}/publish`)).status).toBe(402);
    expect((await stranger.get('/api/site/valentina-y-mateo')).status).toBe(404);
    await owner.post(`/api/orders/${checkout.body.orderId}/sandbox-fail`).send({});
    expect((await owner.post(`/api/events/${id}/publish`)).status).toBe(402);
  });

  it('publica después del pago, actualiza la dirección ya enviada y no vuelve a cobrar', async () => {
    const owner = await organizer('luz@ejemplo.test');
    const created = await owner.post('/api/events').send({ templateId: 'toscana', paletteId: 'oliva' });
    const id = created.body.id as string;
    await saveDraft(owner, id);
    await pay(owner, id);
    const published = await owner.post(`/api/events/${id}/publish`).send({});
    expect(published.status).toBe(200);
    const site = await request(app).get('/api/site/valentina-y-mateo');
    expect(site.body.content.places.items[0].address).toBe('Calle Ejemplo 10');
    const guest = await owner.post(`/api/events/${id}/guests`).send({ name: 'Ana Pérez', slots: 2 });
    const stored = await InvitationModel.findById(guest.body.id);
    await request(app).post(`/api/invitations/${stored?.token}/rsvp`).send({
      attendance: 'yes',
      confirmedCount: 2,
      companions: [{ name: 'Leo Pérez', dietary: 'none', dietaryNote: '', allergies: '' }],
      children: [],
    });
    const content = weddingContent();
    content.places.items[0].address = 'Calle Nueva 20';
    await saveDraft(owner, id, content);
    expect((await owner.post(`/api/events/${id}/publish`)).status).toBe(200);
    const updated = await request(app).get('/api/site/valentina-y-mateo');
    expect(updated.body.content.places.items[0].address).toBe('Calle Nueva 20');
    expect(await RsvpModel.countDocuments({ eventId: id })).toBe(1);
    expect(await OrderModel.countDocuments({ eventId: id, status: 'paid' })).toBe(1);
  });

  it('reserva una sola vez el slug y lo conserva después del vencimiento', async () => {
    const first = await organizer('uno@ejemplo.test');
    const second = await organizer('dos@ejemplo.test');
    const a = (await first.post('/api/events').send({ templateId: 'toscana' })).body.id as string;
    const b = (await second.post('/api/events').send({ templateId: 'imperial' })).body.id as string;
    await saveDraft(first, a);
    await pay(first, a, 'salon-los-cedros');
    await first.post(`/api/events/${a}/publish`).send({});
    expect((await second.post(`/api/events/${b}/checkout`).send({ slug: 'salon-los-cedros' })).status).toBe(409);
    await EventModel.updateOne({ _id: a }, { published: { ...weddingContent(), eventDate: '2000-01-01' } });
    expect((await request(app).get('/api/site/salon-los-cedros')).status).toBe(410);
    expect((await second.post(`/api/events/${b}/checkout`).send({ slug: 'salon-los-cedros' })).status).toBe(409);
    const other = weddingContent();
    other.wedding = { partnerA: 'Elena Duarte', partnerB: 'Julián Paz', initialsA: 'E', initialsB: 'J' };
    await saveDraft(second, b, other, { templateId: 'imperial', paletteId: 'champagne', slugChoice: 'otro-salon' });
    await pay(second, b, 'otro-salon');
    expect((await second.post(`/api/events/${b}/publish`).send({})).status).toBe(200);
    expect((await second.post(`/api/events/${b}/slug`).send({ slug: 'salon-nuevo' })).status).toBe(200);
    const alias = await request(app).get('/api/site/otro-salon');
    expect(alias.status).toBe(200);
    expect(alias.body.slug).toBe('salon-nuevo');
    expect((await first.post('/api/events').send({ templateId: 'toscana' })).status).toBe(201);
  });

  it('conserva el contenido al cambiar de Toscana a Imperial y de Oliva a Midnight', async () => {
    const owner = await organizer('color@ejemplo.test');
    const id = (await owner.post('/api/events').send({ templateId: 'toscana', paletteId: 'oliva' })).body.id as string;
    const content = weddingContent();
    await saveDraft(owner, id, content, { templateId: 'imperial', paletteId: 'midnight' });
    const loaded = await owner.get(`/api/events/${id}`);
    expect(loaded.body.event.templateId).toBe('imperial');
    expect(loaded.body.event.paletteId).toBe('midnight');
    expect(loaded.body.event.content.wedding.partnerA).toBe('Valentina Ruiz');
    expect(loaded.body.event.content.gifts.accounts[0].number).toBe('0000000000');
  });

  it('saca los datos bancarios del sitio público cuando se ocultan los regalos', async () => {
    const owner = await organizer('regalos@ejemplo.test');
    const id = (await owner.post('/api/events').send({ templateId: 'toscana' })).body.id as string;
    await saveDraft(owner, id);
    await pay(owner, id, 'sin-regalos');
    await owner.post(`/api/events/${id}/publish`).send({});
    expect((await request(app).get('/api/site/sin-regalos')).body.content.gifts.accounts[0].number).toBe('0000000000');
    const hidden = weddingContent();
    hidden.gifts.enabled = false;
    await saveDraft(owner, id, hidden, { slugChoice: 'sin-regalos' });
    await owner.post(`/api/events/${id}/publish`).send({});
    const site = await request(app).get('/api/site/sin-regalos');
    expect(site.body.content.gifts).toBeNull();
    expect(JSON.stringify(site.body)).not.toContain('0000000000');
  });

  it('aísla fotos, pagos, listas y respuestas entre organizadores', async () => {
    const owner = await organizer('dueno@ejemplo.test');
    const other = await organizer('otro@ejemplo.test');
    const id = (await owner.post('/api/events').send({ templateId: 'orbita' })).body.id as string;
    await owner.post(`/api/events/${id}/guests`).send({ name: 'Lola Benítez', slots: 3 });
    expect((await other.get(`/api/events/${id}/guests`)).status).toBe(404);
    expect((await other.get(`/api/events/${id}/album`)).status).toBe(404);
    expect((await other.get('/api/platform/orders')).status).toBe(404);
  });

  it('no cambia el importe de una orden ya creada cuando cambia el precio', async () => {
    const owner = await organizer('precio@ejemplo.test');
    const id = (await owner.post('/api/events').send({ templateId: 'neon' })).body.id as string;
    const checkout = await owner.post(`/api/events/${id}/checkout`).send({ slug: 'joaquin-18' });
    await SettingsModel.updateOne({ key: 'default' }, { priceCents: 4000 });
    const notice = await request(app)
      .post('/api/payments/notice')
      .set('x-festora-payment-secret', 'festora-webhook-secreto')
      .send({ noticeId: 'aviso-1', providerRef: (await OrderModel.findById(checkout.body.orderId))?.providerRef, status: 'paid', amountCents: 4000, currency: 'USD', recipient: 'festora-comercial' });
    expect(notice.status).toBe(422);
    const ok = await request(app)
      .post('/api/payments/notice')
      .set('x-festora-payment-secret', 'festora-webhook-secreto')
      .send({ noticeId: 'aviso-1', providerRef: (await OrderModel.findById(checkout.body.orderId))?.providerRef, status: 'paid', amountCents: 2500, currency: 'USD', recipient: 'festora-comercial' });
    expect(ok.body.ok).toBe(true);
    const duplicate = await request(app)
      .post('/api/payments/notice')
      .set('x-festora-payment-secret', 'festora-webhook-secreto')
      .send({ noticeId: 'aviso-1', providerRef: (await OrderModel.findById(checkout.body.orderId))?.providerRef, status: 'paid', amountCents: 2500, currency: 'USD', recipient: 'festora-comercial' });
    expect(duplicate.body.already).toBe(true);
    expect(await OrderModel.countDocuments({ eventId: id, status: 'paid' })).toBe(1);
  });

  it('marca el segundo escaneo y no suma de nuevo', async () => {
    const owner = await organizer('puerta@ejemplo.test');
    const id = (await owner.post('/api/events').send({ templateId: 'toscana' })).body.id as string;
    await saveDraft(owner, id);
    await pay(owner, id, 'pase-fiesta');
    await owner.post(`/api/events/${id}/publish`).send({});
    const guest = await owner.post(`/api/events/${id}/guests`).send({ name: 'Ana Pérez', slots: 1 });
    const stored = await InvitationModel.findById(guest.body.id);
    const rsvp = await request(app).post(`/api/invitations/${stored?.token}/rsvp`).send({ attendance: 'yes', confirmedCount: 1, companions: [], children: [] });
    expect(rsvp.status).toBe(200);
    const pass = await PassModel.findOne({ invitationId: stored?._id });
    const first = await owner.post('/api/passes/check-in').send({ token: pass?.token });
    const second = await owner.post('/api/passes/check-in').send({ token: pass?.token });
    expect(first.body.already).toBe(false);
    expect(second.body.already).toBe(true);
    expect(second.body.count).toBe(first.body.count);
  });
});
