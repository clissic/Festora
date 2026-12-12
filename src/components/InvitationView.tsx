import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { calendarLinks } from '../lib/calendar';
import { countdownParts, coverView, interiorNumber, publicTitle } from '../lib/cover';
import type { CoverMode, EventType, SectionId, SiteContent } from '../lib/content';
import { now } from '../lib/clock';
import { eventInstant } from '../lib/expiry';
import { buttonText, isDarkBackground } from '../lib/contrast';
import { getPalette } from '../lib/palettes';
import { galleryArrangement, placeArrangement, planSections, visiblePlaces } from '../lib/sections';
import { getTemplate, type Template } from '../lib/templates';
import { CopyButton } from './CopyButton';
import { ConstellationDigits } from './invitationArt';
import { CoverArt } from './ornaments';
import { RsvpForm, type RsvpDraft } from './RsvpForm';

export type InvitationGuest = {
  guestName: string;
  greeting: string;
  slots: number;
};

type Props = {
  templateId: string;
  paletteId: string;
  eventType: EventType;
  coverMode: CoverMode;
  content: SiteContent;
  mode: 'catalog' | 'editor' | 'public' | 'preview';
  frame?: 'phone' | 'desktop';
  focusSection?: SectionId | null;
  mediaBase?: string;
  slug?: string;
  guest?: InvitationGuest | null;
  accessMode?: 'open' | 'personal';
  onRsvp?: (draft: RsvpDraft) => Promise<void>;
};

export function InvitationView(props: Props) {
  const template = getTemplate(props.templateId);
  const palette = getPalette(props.paletteId);
  const [open, setOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const frame = props.frame ?? 'phone';

  useEffect(() => {
    if (!props.focusSection) return;
    document.getElementById(`bloque-${props.focusSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [props.focusSection, props.content]);

  if (!template || !palette) return <p>No encontramos este diseño.</p>;
  const cover = coverView(props.content, props.eventType, props.coverMode);
  const plan = planSections(props.content);
  const dark = isDarkBackground(palette.background);
  const musicSrc = props.content.welcome.musicEnabled && props.content.welcome.musicPath && props.mediaBase ? `${props.mediaBase}/${props.content.welcome.musicPath}` : '';

  function enter() {
    setOpen(true);
    if (musicSrc) void audioRef.current?.play().catch(() => undefined);
  }

  return (
    <article
      className="invite"
      data-template={template.id}
      data-cover={template.cover}
      data-motion={template.motion}
      data-number={template.number}
      data-luminous={template.luminous ? 'true' : 'false'}
      data-frame={frame}
      data-open={open ? 'true' : 'false'}
      style={{
        '--bg': palette.background,
        '--ink': palette.ink,
        '--accent': palette.accent,
        '--ornament': palette.ornament,
        '--on-accent': buttonText(palette.accent),
        '--display': `"${template.display}", Georgia, serif`,
        '--text': `"${template.text}", "Segoe UI", sans-serif`,
        colorScheme: dark ? 'dark' : 'light',
      } as CSSProperties}
    >
      <Cover template={template} lines={cover.lines} initials={cover.initials} mode={cover.mode} open={open} onEnter={enter} catalog={props.mode === 'catalog'} />
      {musicSrc ? <audio ref={audioRef} src={musicSrc} loop preload="none" /> : null}
      {open && props.mode !== 'catalog' ? (
        <div className="interior">
          <NumberBand template={template} content={props.content} eventType={props.eventType} />
          {plan.visible.map((id, index) => (
            <Fragment key={id}>
              <section id={`bloque-${id}`} className="block">
                <SectionBody {...props} section={id} template={template} />
              </section>
              {plan.separators[index] ? (
                <div className="between" data-motif={plan.separators[index].motifFrom}>
                  <CoverArt templateId={template.id} variant="rule" />
                </div>
              ) : null}
            </Fragment>
          ))}
          {plan.flourish ? (
            <div className="flourish">
              <CoverArt templateId={template.id} variant="rule" />
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function Cover({
  template,
  lines,
  initials,
  mode,
  open,
  catalog,
  onEnter,
}: {
  template: Template;
  lines: string[][];
  initials: string[];
  mode: 'names' | 'initials';
  open: boolean;
  catalog: boolean;
  onEnter: () => void;
}) {
  const longNames = lines.some((group) => group.length > 1);
  return (
    <header className={`cover ${mode === 'initials' ? 'initials' : 'names'} ${longNames ? 'long' : 'short'}`}>
      <div className="cover-art">
        <CoverArt templateId={template.id} variant="frame" />
      </div>
      {mode === 'initials' ? (
        <p className="cover-initials">
          {initials.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </p>
      ) : (
        <h1 className="cover-name">
          {lines.map((group, index) => (
            <span key={`${group.join('-')}-${index}`} className="name-group">
              {group.map((line) => (
                <span key={line}>{line}</span>
              ))}
              {index < lines.length - 1 ? <span className="join">y</span> : null}
            </span>
          ))}
        </h1>
      )}
      {catalog ? (
        <span className="btn btn-primary cover-enter">Ingresar</span>
      ) : open ? null : (
        <button type="button" className="btn btn-primary cover-enter" onClick={onEnter}>
          Ingresar
        </button>
      )}
    </header>
  );
}

function NumberBand({ template, content, eventType }: { template: Template; content: SiteContent; eventType: EventType }) {
  if (eventType === 'wedding' || eventType === 'anniversary' || eventType === 'corporate') return null;
  const number = interiorNumber(content, eventType);
  if (!number) {
    return (
      <div className="number-zone motif-only">
        <CoverArt templateId={template.id} variant="rule" />
      </div>
    );
  }
  return (
    <div className="number-zone">
      <p className="number-mark" data-style={template.number} data-digits={number.digitsClass}>
        {template.number === 'constellation' ? (
          <>
            <span className="visually-hidden">{number.digits}</span>
            <ConstellationDigits digits={number.digits} />
          </>
        ) : (
          number.digits
        )}
      </p>
    </div>
  );
}

function SectionBody(props: Props & { section: SectionId; template: Template }) {
  const { content, section, template, eventType } = props;
  switch (section) {
    case 'welcome':
      return (
        <>
          <h2>{content.welcome.title}</h2>
          {content.welcome.body ? <p>{content.welcome.body}</p> : null}
          {props.guest ? <p className="greeting">{props.guest.greeting || `${props.guest.guestName}, te esperamos.`}</p> : null}
        </>
      );
    case 'date':
      return <DateBlock content={content} template={template} eventType={eventType} />;
    case 'story':
      return (
        <>
          <h2>{content.story.title}</h2>
          {content.story.body.split('\n').filter(Boolean).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </>
      );
    case 'places':
      return <Places templateId={template.id} content={content} />;
    case 'schedule':
      return (
        <>
          <h2>Cronograma</h2>
          <ol className="schedule">
            {content.schedule.items.filter((item) => item.title.trim()).map((item) => (
              <li key={item.id}>
                <strong>{item.time}</strong> {item.title}
                {item.detail ? <span>{item.detail}</span> : null}
              </li>
            ))}
          </ol>
        </>
      );
    case 'dress':
      return (
        <>
          <h2>Vestimenta</h2>
          {content.dress.label ? <p className="lead">{content.dress.label}</p> : null}
          {content.dress.notes ? <p>{content.dress.notes}</p> : null}
        </>
      );
    case 'gallery':
      return <Gallery content={content} mediaBase={props.mediaBase} />;
    case 'travel':
      return (
        <>
          <h2>Cómo llegar y dónde quedarse</h2>
          {content.travel.transport ? <p>{content.travel.transport}</p> : null}
          {content.travel.lodging ? <p>{content.travel.lodging}</p> : null}
        </>
      );
    case 'gifts':
      return (
        <>
          <h2>Regalos</h2>
          {content.gifts.intro ? <p>{content.gifts.intro}</p> : null}
          <ul className="accounts">
            {content.gifts.accounts.filter((account) => account.number).map((account) => (
              <li key={account.id}>
                <strong>{account.bank}</strong>
                <span>
                  {account.holder} · {account.accountType} · {account.currency}
                </span>
                <span className="account-number">{account.number}</span>
                <CopyButton value={account.number} />
              </li>
            ))}
          </ul>
          {content.gifts.links.filter((link) => link.url).map((link) => (
            <a key={link.id} href={link.url} className="btn btn-outline-primary">
              {link.label || 'Ver lista'}
            </a>
          ))}
        </>
      );
    case 'rsvp':
      return <RsvpBlock {...props} />;
    case 'songs':
      return (
        <>
          <h2>Canciones y mensajes</h2>
          {content.songs.intro ? <p>{content.songs.intro}</p> : null}
          {content.songs.messagesEnabled && content.songs.messagesIntro ? <p>{content.songs.messagesIntro}</p> : null}
        </>
      );
    case 'album':
      return (
        <>
          <h2>Álbum</h2>
          <p>{content.album.intro}</p>
        </>
      );
    case 'closing':
      return <h2 className="closing-line">{content.closing.body}</h2>;
    default: {
      const unknown: never = section;
      return unknown;
    }
  }
}

function formatWhen(date: string, time: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = time ? ` · ${time}` : '';
  if (!match) return `${date}${clock}`.trim();
  const formatted = new Intl.DateTimeFormat('es-UY', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const label = `${formatted.charAt(0).toUpperCase()}${formatted.slice(1)}`;
  return `${label}${clock}`;
}

function DateBlock({ content, template, eventType }: { content: SiteContent; template: Template; eventType: EventType }) {
  const instant = content.eventDate ? eventInstant(content.eventDate, content.eventTime || '00:00', content.timezone) : null;
  const count = content.date.showCountdown && instant ? countdownParts(instant, now()) : null;
  const links = content.date.showCalendar
    ? calendarLinks({
        title: publicTitle(content, eventType),
        eventDate: content.eventDate,
        eventTime: content.eventTime,
        timeZone: content.timezone,
        place: content.places.items.find((place) => place.name)?.name ?? '',
      })
    : null;
  const day = interiorNumber(content, eventType);
  return (
    <>
      <h2>{content.date.label}</h2>
      <p className="when">
        {eventType === 'wedding' || eventType === 'anniversary' ? (
          day ? (
            <span className="number-mark inline" data-style={template.number} data-digits={day.digitsClass}>
              {day.digits}
            </span>
          ) : null
        ) : null}{' '}
        {formatWhen(content.eventDate, content.eventTime)}
      </p>
      {count ? (
        <p className="countdown" aria-label="Cuenta regresiva">
          <span>{count.days} días</span>
          <span>{count.hours} h</span>
          <span>{count.minutes} min</span>
        </p>
      ) : null}
      {links ? (
        <p className="calendar-links">
          <a href={links.google} target="_blank" rel="noreferrer">
            Agregar al calendario
          </a>
          <span aria-hidden="true">·</span>
          <a href={`data:text/calendar;charset=utf-8,${encodeURIComponent(links.ics)}`} download="evento.ics">
            Descargar .ics
          </a>
        </p>
      ) : null}
    </>
  );
}

function Places({ templateId, content }: { templateId: string; content: SiteContent }) {
  const places = visiblePlaces(content);
  const arrangement = placeArrangement(places.length);
  return (
    <>
      <h2>Lugares</h2>
      <div className="places" data-arrangement={arrangement}>
        {places.map((place, index) => (
          <article key={place.id} className="place">
            <h3>{place.name}</h3>
            {place.date || place.time ? <p>{formatWhen(place.date, place.time)}</p> : null}
            {place.address ? <p>{place.address}</p> : null}
            {place.notes ? <p>{place.notes}</p> : null}
            {place.mapsUrl ? (
              <a href={place.mapsUrl} target="_blank" rel="noreferrer">
                Ver mapa
              </a>
            ) : null}
            {templateId === 'toscana' && places.length === 1 ? (
              <div className={place.mapsUrl ? 'under-map' : 'place-foot'}>
                <CoverArt templateId="toscana" variant="rule" />
              </div>
            ) : null}
            {templateId === 'toscana' && places.length === 2 && index === 0 ? (
              <div className="between-places">
                <CoverArt templateId="toscana" variant="rule" />
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}

function Gallery({ content, mediaBase }: { content: SiteContent; mediaBase?: string }) {
  const items = content.gallery.items;
  const arrangement = galleryArrangement(items.length);
  return (
    <>
      <h2>Fotos</h2>
      {arrangement === 'none' ? null : (
        <div className="gallery" data-arrangement={arrangement}>
          {items.map((item) => (
            <figure key={item.id}>
              <img src={mediaBase ? `${mediaBase}/${item.path}` : item.path} alt={item.alt || ''} />
            </figure>
          ))}
        </div>
      )}
      {content.gallery.videoUrl ? (
        <p>
          <a href={content.gallery.videoUrl} target="_blank" rel="noreferrer">
            Ver el video
          </a>
        </p>
      ) : null}
    </>
  );
}

function RsvpBlock(props: Props) {
  const askDietary = props.content.rsvp.askDietary;
  const askChildren = props.content.rsvp.askChildren;
  const simulate = props.mode === 'preview' || props.mode === 'editor';
  const personalBlocked = props.accessMode === 'personal' && !props.guest && props.mode === 'public';
  return (
    <>
      <h2>Asistencia</h2>
      {props.content.rsvp.intro ? <p>{props.content.rsvp.intro}</p> : null}
      {props.guest ? <p>Hola, {props.guest.guestName}. Tenés {props.guest.slots} cupos.</p> : null}
      {props.eventType === 'birthday' && props.content.birthday.kind === 'infantil' && props.content.birthday.guardianContact ? (
        <p>Adulto responsable: {props.content.birthday.guardianContact}</p>
      ) : null}
      {personalBlocked ? <p>Esta invitación es personal. Usá el enlace que te enviaron para confirmar.</p> : null}
      {!personalBlocked && props.onRsvp ? (
        <RsvpForm slots={props.guest?.slots ?? 10} open={!props.guest} askDietary={askDietary} askChildren={askChildren} simulate={simulate} onSubmit={props.onRsvp} />
      ) : null}
    </>
  );
}
