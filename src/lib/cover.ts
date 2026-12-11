import type { CoverMode, EventType, SiteContent } from './content';
import { usesWeddingProfile } from './sections';

export function wrapName(name: string, maxChars = 18): string[] {
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (!trimmed) return [];
  if (trimmed.length <= maxChars) return [trimmed];
  const words = trimmed.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (word.length > maxChars) {
      if (current) lines.push(current);
      for (let index = 0; index < word.length; index += maxChars) lines.push(word.slice(index, index + maxChars));
      current = '';
      continue;
    }
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export type CoverView = {
  mode: CoverMode;
  lines: string[][];
  initials: string[];
  showAgeOnCover: false;
};

export function coverView(content: SiteContent, eventType: EventType, coverMode: CoverMode): CoverView {
  if (usesWeddingProfile(eventType)) {
    if (coverMode === 'initials') {
      return {
        mode: 'initials',
        lines: [],
        initials: [content.wedding.initialsA.trim(), content.wedding.initialsB.trim()].filter(Boolean),
        showAgeOnCover: false,
      };
    }
    return {
      mode: 'names',
      lines: [wrapName(content.wedding.partnerA), wrapName(content.wedding.partnerB)].filter((lines) => lines.length > 0),
      initials: [],
      showAgeOnCover: false,
    };
  }
  if (coverMode === 'initials') {
    return {
      mode: 'initials',
      lines: [],
      initials: [content.birthday.initials.trim()].filter(Boolean),
      showAgeOnCover: false,
    };
  }
  return {
    mode: 'names',
    lines: [wrapName(content.birthday.name)].filter((lines) => lines.length > 0),
    initials: [],
    showAgeOnCover: false,
  };
}

export function ageDigits(age: number | null, showAge: boolean): string | null {
  if (!showAge || age === null || !Number.isFinite(age)) return null;
  const rounded = Math.trunc(age);
  if (rounded < 0 || rounded > 999) return null;
  return String(rounded);
}

export type InteriorNumber =
  | { kind: 'age'; digits: string; digitsClass: '1' | '2' | '3' }
  | { kind: 'day'; digits: string; digitsClass: '1' | '2' }
  | null;

function digitClass(digits: string): '1' | '2' | '3' {
  if (digits.length >= 3) return '3';
  if (digits.length === 2) return '2';
  return '1';
}

export function interiorNumber(content: SiteContent, eventType: EventType): InteriorNumber {
  if (!usesWeddingProfile(eventType)) {
    const digits = ageDigits(content.birthday.age, content.birthday.showAge);
    if (!digits) return null;
    return { kind: 'age', digits, digitsClass: digitClass(digits) };
  }
  const day = content.eventDate.slice(8, 10).replace(/^0/, '');
  if (!day) return null;
  return { kind: 'day', digits: day, digitsClass: day.length >= 2 ? '2' : '1' };
}

export function publicTitle(content: SiteContent, eventType: EventType): string {
  if (usesWeddingProfile(eventType)) {
    const first = content.wedding.partnerA.trim();
    const second = content.wedding.partnerB.trim();
    if (first && second) return `${first} y ${second}`;
    return first || second || 'Nuestra celebración';
  }
  if (eventType === 'corporate') {
    return content.welcome.title.trim() || 'Evento';
  }
  const name = content.birthday.name.trim() || 'Cumpleaños';
  const digits = ageDigits(content.birthday.age, content.birthday.showAge);
  if (!digits) return name;
  return `${name} cumple ${digits}`;
}

export function countdownParts(target: Date, at: Date): { days: number; hours: number; minutes: number } | null {
  const diff = target.getTime() - at.getTime();
  if (diff <= 0) return null;
  const minutes = Math.floor(diff / 60000);
  return {
    days: Math.floor(minutes / (60 * 24)),
    hours: Math.floor((minutes % (60 * 24)) / 60),
    minutes: minutes % 60,
  };
}
