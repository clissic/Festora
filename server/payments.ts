import { now } from '../src/lib/clock';
import { EventModel } from './models';
import { promoteSlug } from './slugs';

type OrderDoc = {
  eventId: unknown;
  slug: string;
  status: string;
  providerRef: string;
  amountCents: number;
  currency: string;
  recipient: string;
  processedNotices: string[];
  save(): Promise<unknown>;
};

export type PaymentNotice = {
  noticeId: string;
  providerRef: string;
  status: string;
  amountCents: number;
  currency: string;
  recipient: string;
};

export function noticeMatches(order: OrderDoc, notice: PaymentNotice): boolean {
  return (
    notice.status === 'paid' &&
    notice.providerRef === order.providerRef &&
    notice.amountCents === order.amountCents &&
    notice.currency === order.currency &&
    notice.recipient === order.recipient
  );
}

export async function applyPaidNotice(order: OrderDoc, noticeId: string): Promise<{ already: boolean }> {
  const already = order.status === 'paid' || order.processedNotices.includes(noticeId);
  if (!already) order.status = 'paid';
  if (!order.processedNotices.includes(noticeId)) order.processedNotices.push(noticeId);
  await order.save();
  await promoteSlug(String(order.eventId), order.slug);
  await EventModel.updateOne({ _id: order.eventId, paidAt: null }, { paidAt: now(), slug: order.slug });
  return { already };
}
