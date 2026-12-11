import type { AccessMode } from './content';

export type GuestStat = {
  id: string;
  groupName: string;
  guestName: string;
  slots: number;
  status: 'active' | 'revoked';
};

export type RsvpStat = {
  invitationId: string;
  attendance: 'yes' | 'no';
  confirmedCount: number;
};

export type AttendanceStats = {
  confirmedPeople: number;
  confirmedInvites: number;
  declined: number;
  pending: number | null;
  byGroup: { group: string; confirmed: number; declined: number; pending: number | null }[];
};

export function summarizeAttendance(guests: GuestStat[], rsvps: RsvpStat[], accessMode: AccessMode): AttendanceStats {
  const byInvite = new Map(rsvps.map((rsvp) => [rsvp.invitationId, rsvp]));
  const groups = new Map<string, { confirmed: number; declined: number; pending: number }>();
  let confirmedPeople = 0;
  let confirmedInvites = 0;
  let declined = 0;
  let pending = 0;
  for (const guest of guests) {
    if (guest.status === 'revoked') continue;
    const group = guest.groupName.trim() || 'Sin grupo';
    const bucket = groups.get(group) ?? { confirmed: 0, declined: 0, pending: 0 };
    const rsvp = byInvite.get(guest.id);
    if (!rsvp) {
      pending += 1;
      bucket.pending += 1;
    } else if (rsvp.attendance === 'no') {
      declined += 1;
      bucket.declined += 1;
    } else {
      confirmedInvites += 1;
      confirmedPeople += rsvp.confirmedCount;
      bucket.confirmed += rsvp.confirmedCount;
    }
    groups.set(group, bucket);
  }
  const open = accessMode === 'open';
  return {
    confirmedPeople,
    confirmedInvites,
    declined,
    pending: open ? null : pending,
    byGroup: [...groups.entries()].map(([group, bucket]) => ({
      group,
      confirmed: bucket.confirmed,
      declined: bucket.declined,
      pending: open ? null : bucket.pending,
    })),
  };
}
