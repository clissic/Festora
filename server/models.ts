import mongoose, { Schema, type HydratedDocument, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: '' },
    role: { type: String, enum: ['organizer', 'platform_admin', 'door'], default: 'organizer' },
    eventIds: { type: [Schema.Types.ObjectId], ref: 'Event', default: [] },
  },
  { timestamps: true },
);

const eventSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    anonymousKey: { type: String, default: null, index: true },
    type: { type: String, required: true },
    birthdayKind: { type: String, default: null },
    status: { type: String, enum: ['draft', 'published', 'expired'], default: 'draft' },
    templateId: { type: String, required: true },
    paletteId: { type: String, required: true },
    coverMode: { type: String, enum: ['names', 'initials'], default: 'names' },
    accessMode: { type: String, enum: ['open', 'personal'], default: 'personal' },
    draft: { type: Schema.Types.Mixed, required: true },
    published: { type: Schema.Types.Mixed, default: null },
    publishedTemplateVersion: { type: Number, default: null },
    publishedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    slug: { type: String, default: null },
    slugChoice: { type: String, default: '' },
  },
  { timestamps: true },
);

const urlSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    role: { type: String, enum: ['hold', 'primary', 'alias'], required: true },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true },
);

const orderSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    amountCents: { type: Number, required: true },
    currency: { type: String, required: true },
    recipient: { type: String, required: true },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    provider: { type: String, default: 'sandbox' },
    providerRef: { type: String, required: true, unique: true },
    slug: { type: String, required: true },
    processedNotices: { type: [String], default: [] },
  },
  { timestamps: true },
);

const invitationSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    token: { type: String, required: true, unique: true },
    guestName: { type: String, required: true },
    givenName: { type: String, default: '' },
    familyName: { type: String, default: '' },
    groupName: { type: String, default: '' },
    slots: { type: Number, required: true, min: 1, max: 20 },
    status: { type: String, enum: ['active', 'revoked'], default: 'active' },
    notes: { type: String, default: '' },
    greeting: { type: String, default: '' },
    source: { type: String, enum: ['personal', 'open'], default: 'personal' },
  },
  { timestamps: true },
);

const personSchema = new Schema(
  { name: String, dietary: { type: String, default: null }, dietaryNote: { type: String, default: '' }, allergies: { type: String, default: '' } },
  { _id: false },
);

const rsvpSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, unique: true },
    attendance: { type: String, enum: ['yes', 'no'], required: true },
    confirmedCount: { type: Number, required: true },
    guestDietary: { type: String, default: null },
    guestDietaryNote: { type: String, default: '' },
    guestAllergies: { type: String, default: '' },
    companions: { type: [personSchema], default: [] },
    children: { type: [personSchema], default: [] },
    contactName: { type: String, default: '' },
    afterDeadline: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const songSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, index: true },
    title: { type: String, required: true },
    artist: { type: String, required: true },
    comment: { type: String, default: '' },
    link: { type: String, default: '' },
  },
  { timestamps: true },
);

const messageSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, unique: true },
    body: { type: String, required: true },
  },
  { timestamps: true },
);

const floorSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },
    plan: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
);

const passSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    invitationId: { type: Schema.Types.ObjectId, ref: 'Invitation', required: true, unique: true },
    token: { type: String, required: true, unique: true },
    accreditedAt: { type: Date, default: null },
    accreditedCount: { type: Number, default: 0 },
    voided: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const albumLinkSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },
    token: { type: String, required: true, unique: true },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const albumAssetSchema = new Schema(
  {
    eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    kind: { type: String, enum: ['photo', 'video'], required: true },
    storedName: { type: String, required: true },
    originalName: { type: String, default: '' },
    mime: { type: String, default: '' },
    size: { type: Number, required: true },
    thumbName: { type: String, default: null },
    released: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const requestSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    eventType: { type: String, default: '' },
  },
  { timestamps: true },
);

const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    priceCents: { type: Number, required: true },
    currency: { type: String, required: true },
    maxPhotoBytes: { type: Number, required: true },
    maxVideoBytes: { type: Number, required: true },
    maxAudioBytes: { type: Number, required: true },
    albumMaxBytes: { type: Number, required: true },
    recipient: { type: String, required: true },
    disabledTemplateIds: { type: [String], default: [] },
  },
  { timestamps: true },
);

export const UserModel = mongoose.model('User', userSchema);
export const EventModel = mongoose.model('Event', eventSchema);
export const UrlModel = mongoose.model('UrlReservation', urlSchema);
export const OrderModel = mongoose.model('Order', orderSchema);
export const InvitationModel = mongoose.model('Invitation', invitationSchema);
export const RsvpModel = mongoose.model('Rsvp', rsvpSchema);
export const SongModel = mongoose.model('SongSuggestion', songSchema);
export const MessageModel = mongoose.model('Message', messageSchema);
export const FloorModel = mongoose.model('FloorPlan', floorSchema);
export const PassModel = mongoose.model('EntryPass', passSchema);
export const AlbumLinkModel = mongoose.model('AlbumLink', albumLinkSchema);
export const AlbumAssetModel = mongoose.model('AlbumAsset', albumAssetSchema);
export const DesignRequestModel = mongoose.model('DesignRequest', requestSchema);
export const SettingsModel = mongoose.model('PlatformSettings', settingsSchema);

export type EventDocument = HydratedDocument<InferSchemaType<typeof eventSchema>>;
export type UserDocument = HydratedDocument<InferSchemaType<typeof userSchema>>;
