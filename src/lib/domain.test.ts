import { describe, expect, it } from 'vitest';
import { ageDigits, coverView, interiorNumber, publicTitle, wrapName } from './cover';
import { emptyContent } from './content';
import { buttonText } from './contrast';
import { isPubliclyActive, publicClosesAt } from './expiry';
import { toPublicContent } from './publicContent';
import { planSections } from './sections';
import { PALETTES } from './palettes';
import { normalizeSlug } from './slug';
import { summarizeAttendance } from './stats';
import { TEMPLATES } from './templates';

describe('dominio de la invitación', () => {
  it('ofrece treinta plantillas y doce paletas', () => {
    expect(TEMPLATES).toHaveLength(30);
    expect(new Set(TEMPLATES.map((item) => item.id)).size).toBe(30);
    expect(PALETTES).toHaveLength(12);
    expect(TEMPLATES.map((item) => item.id)).toEqual(expect.arrayContaining(['toscana', 'orbita', 'neon']));
  });

  it('normaliza tildes, espacios y reservas las rutas del sistema', () => {
    expect(normalizeSlug('José  Álvarez')).toBe('jose-alvarez');
    expect(normalizeSlug('Admin')).toBeNull();
    expect(normalizeSlug('a')).toBeNull();
  });

  it('mantiene el día 90 abierto y cierra al empezar el día 91', () => {
    const eventDate = '2026-12-19';
    const zone = 'America/Montevideo';
    const closes = publicClosesAt(eventDate, zone);
    expect(closes?.toISOString()).toBe('2027-03-20T03:00:00.000Z');
    expect(isPubliclyActive(eventDate, zone, new Date('2027-03-20T02:59:00.000Z'))).toBe(true);
    expect(isPubliclyActive(eventDate, zone, new Date('2027-03-20T03:00:00.000Z'))).toBe(false);
  });

  it('no pone la edad en la portada y adapta 5, 15 y 100', () => {
    const content = emptyContent('birthday', 'infantil');
    content.birthday.name = 'Lola Benítez';
    content.birthday.showAge = true;
    content.birthday.age = 5;
    expect(coverView(content, 'birthday', 'names').showAgeOnCover).toBe(false);
    expect(interiorNumber(content, 'birthday')).toMatchObject({ digits: '5', digitsClass: '1' });
    content.birthday.age = 15;
    expect(interiorNumber(content, 'birthday')).toMatchObject({ digits: '15', digitsClass: '2' });
    content.birthday.age = 100;
    expect(interiorNumber(content, 'birthday')).toMatchObject({ digits: '100', digitsClass: '3' });
    content.birthday.showAge = false;
    expect(interiorNumber(content, 'birthday')).toBeNull();
    expect(publicTitle(content, 'birthday')).toBe('Lola Benítez');
    expect(toPublicContent(content, 'birthday').birthday?.age).toBeNull();
  });

  it('parte un nombre largo en varias líneas antes de achicarlo', () => {
    expect(wrapName('Maximiliano Constantino', 12).length).toBeGreaterThan(1);
  });

  it('oculta regalos sin dejar un separador doble y traslada el adorno', () => {
    const content = emptyContent('wedding', null);
    content.eventDate = '2026-11-14';
    content.travel.enabled = true;
    content.travel.transport = 'Hay combis desde el centro.';
    content.gifts.enabled = false;
    content.gifts.accounts = [{ id: '1', bank: 'Banco Ejemplo', holder: 'Ana', accountType: 'Caja', currency: 'UYU', number: '123' }];
    content.rsvp.enabled = true;
    const plan = planSections(content);
    expect(plan.visible).not.toContain('gifts');
    expect(plan.separators).toHaveLength(Math.max(0, plan.visible.length - 1));
    expect(plan.separators.some((item) => item.left === 'travel' && item.right === 'rsvp' && item.motifFrom === 'gifts')).toBe(true);
    expect(toPublicContent(content, 'wedding').gifts).toBeNull();
  });

  it('elige el texto del botón por contraste', () => {
    expect(buttonText('#111111')).toBe('#ffffff');
    expect(buttonText('#F7F7FC')).toBe('#111111');
  });

  it('no calcula pendientes cuando la invitación es abierta', () => {
    const stats = summarizeAttendance(
      [{ id: '1', groupName: 'Familia', guestName: 'Ana', slots: 2, status: 'active' }],
      [],
      'open',
    );
    expect(stats.pending).toBeNull();
  });
});
