import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { InvitationView } from '../components/InvitationView';
import { emptyPlace, sectionLabel, type BirthdayKind, type CoverMode, type EventType, type SectionId, type SiteContent } from '../lib/content';
import { api, uploadWithProgress } from '../lib/http';
import { formatPrice } from '../lib/money';
import { PALETTES, type PaletteId } from '../lib/palettes';
import { useSession } from '../lib/session';
import { TEMPLATES, templateMatchesEvent } from '../lib/templates';

type EditorEvent = {
  id: string;
  type: EventType;
  birthdayKind: BirthdayKind | null;
  templateId: string;
  paletteId: PaletteId;
  coverMode: CoverMode;
  accessMode: 'open' | 'personal';
  content: SiteContent;
  slugChoice: string;
  paid: boolean;
  publication: 'unpublished' | 'live' | 'closed';
  expiresOn: string | null;
  priceCents: number;
  currency: string;
  slug: string | null;
};

export function EditorPage() {
  const { eventId = '' } = useParams();
  const navigate = useNavigate();
  const { user } = useSession();
  const [event, setEvent] = useState<EditorEvent | null>(null);
  const [status, setStatus] = useState('Cargando…');
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');
  const [frame, setFrame] = useState<'phone' | 'desktop'>('phone');
  const [focus, setFocus] = useState<SectionId | null>(null);
  const [slugNote, setSlugNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void api<{ event: EditorEvent }>(`/api/events/${eventId}`)
      .then((data) => {
        setEvent(data.event);
        setStatus('Borrador listo');
      })
      .catch(() => setStatus('No pudimos abrir este borrador.'));
  }, [eventId]);

  useEffect(() => {
    if (!event || status === 'Cargando…' || status === 'Borrador listo') return;
    const timer = window.setTimeout(() => {
      setStatus('Guardando…');
      void api(`/api/events/${eventId}`, {
        method: 'PUT',
        body: JSON.stringify({
          type: event.type,
          birthdayKind: event.birthdayKind,
          templateId: event.templateId,
          paletteId: event.paletteId,
          coverMode: event.coverMode,
          accessMode: event.accessMode,
          slugChoice: event.slugChoice,
          content: event.content,
        }),
      })
        .then(() => setStatus('Guardado'))
        .catch(() => setStatus('No se pudo guardar. Reintentá.'));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [event, eventId]);

  function update(patch: Partial<EditorEvent> | ((current: EditorEvent) => EditorEvent)) {
    setEvent((current) => {
      if (!current) return current;
      return typeof patch === 'function' ? patch(current) : { ...current, ...patch };
    });
    setStatus('Sin guardar');
  }

  function patchContent(recipe: (content: SiteContent) => SiteContent) {
    update((current) => ({ ...current, content: recipe(current.content) }));
  }

  async function checkSlug(value: string) {
    const data = await api<{ slug: string | null; available: boolean }>(`/api/slugs/check?eventId=${eventId}&slug=${encodeURIComponent(value)}`);
    setSlugNote(data.available ? `${data.slug} está libre.` : 'Esa dirección no está libre.');
  }

  async function pay() {
    if (!event) return;
    setError('');
    try {
      const order = await api<{ orderId: string }>(`/api/events/${eventId}/checkout`, {
        method: 'POST',
        body: JSON.stringify({ slug: event.slugChoice }),
      });
      navigate(`/pagar/${order.orderId}`);
    } catch {
      setError('No pudimos reservar la dirección. Probá con otra.');
    }
  }

  async function publish() {
    setError('');
    try {
      const data = await api<{ slug: string }>(`/api/events/${eventId}/publish`, { method: 'POST' });
      setEvent((current) => (current ? { ...current, publication: 'live', slug: data.slug, paid: true } : current));
      setStatus('La invitación pública quedó actualizada.');
    } catch {
      setError('Revisá los campos activos antes de publicar.');
    }
  }

  if (!event) {
    return <div className="page"><p>{status}</p></div>;
  }

  const templates = TEMPLATES.filter((template) => templateMatchesEvent(template, event.type, event.birthdayKind));
  const price = formatPrice(event.priceCents, event.currency);

  return (
    <div className="editor-shell">
      <div className="editor-bar">
        <Link to="/panel">Mis eventos</Link>
        <div className="mode-switch">
          <button type="button" className={`chip ${pane === 'edit' ? 'active' : ''}`} onClick={() => setPane('edit')}>Editar</button>
          <button type="button" className={`chip ${pane === 'preview' ? 'active' : ''}`} onClick={() => setPane('preview')}>Vista previa</button>
        </div>
        <p className="save-state">{status}</p>
      </div>
      <div className="editor-layout">
        <form className={`editor-form ${pane === 'preview' ? 'd-none d-lg-block' : ''}`} onSubmit={(submit) => submit.preventDefault()}>
          <p className="banner">Solo vos podés ver este borrador.</p>
          {!user ? <p><Link to="/registro">Creá una cuenta</Link> para abrirlo en otro dispositivo.</p> : null}
          {event.expiresOn ? <p>Si publicás con esta fecha, el acceso público cierra después del {event.expiresOn}.</p> : null}
          <label>
            Plantilla
            <select value={event.templateId} onChange={(input) => update({ templateId: input.target.value })}>
              {templates.map((template) => <option key={template.id} value={template.id}>{template.name}</option>)}
            </select>
          </label>
          <label>
            Paleta
            <select value={event.paletteId} onChange={(input) => update({ paletteId: input.target.value as PaletteId })}>
              {PALETTES.map((palette) => <option key={palette.id} value={palette.id}>{palette.name}</option>)}
            </select>
          </label>
          <label>
            Portada
            <select value={event.coverMode} onChange={(input) => update({ coverMode: input.target.value as CoverMode })}>
              <option value="names">Nombres</option>
              <option value="initials">Iniciales</option>
            </select>
          </label>
          <label>
            Invitados
            <select value={event.accessMode} onChange={(input) => update({ accessMode: input.target.value as 'open' | 'personal' })}>
              <option value="personal">Enlace personal</option>
              <option value="open">Inscripción abierta</option>
            </select>
          </label>
          {event.type === 'wedding' ? (
            <>
              <label>Nombre<input value={event.content.wedding.partnerA} onChange={(input) => patchContent((content) => ({ ...content, wedding: { ...content.wedding, partnerA: input.target.value } }))} /></label>
              <label>Otro nombre<input value={event.content.wedding.partnerB} onChange={(input) => patchContent((content) => ({ ...content, wedding: { ...content.wedding, partnerB: input.target.value } }))} /></label>
              <label>Iniciales<input value={event.content.wedding.initialsA} onChange={(input) => patchContent((content) => ({ ...content, wedding: { ...content.wedding, initialsA: input.target.value } }))} /></label>
              <label>Otras iniciales<input value={event.content.wedding.initialsB} onChange={(input) => patchContent((content) => ({ ...content, wedding: { ...content.wedding, initialsB: input.target.value } }))} /></label>
            </>
          ) : (
            <>
              <label>Nombre<input value={event.content.birthday.name} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, name: input.target.value } }))} /></label>
              <label>Iniciales<input value={event.content.birthday.initials} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, initials: input.target.value } }))} /></label>
              <label className="check"><input type="checkbox" checked={event.content.birthday.showAge} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, showAge: input.target.checked } }))} /> Mostrar la edad</label>
              {event.content.birthday.showAge ? <label>Edad<input type="number" min={1} max={120} value={event.content.birthday.age ?? ''} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, age: input.target.value ? Number(input.target.value) : null } }))} /></label> : null}
              <label>Temática<input value={event.content.birthday.theme} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, theme: input.target.value } }))} /></label>
              {event.birthdayKind === 'infantil' ? <label>Adulto responsable<input value={event.content.birthday.guardianContact} onChange={(input) => patchContent((content) => ({ ...content, birthday: { ...content.birthday, guardianContact: input.target.value } }))} /></label> : null}
            </>
          )}
          <label>Fecha<input type="date" value={event.content.eventDate} onChange={(input) => patchContent((content) => ({ ...content, eventDate: input.target.value }))} /></label>
          <label>Hora<input type="time" value={event.content.eventTime} onChange={(input) => patchContent((content) => ({ ...content, eventTime: input.target.value }))} /></label>
          <label>Zona horaria
            <select value={event.content.timezone} onChange={(input) => patchContent((content) => ({ ...content, timezone: input.target.value }))}>
              {['America/Montevideo', 'America/Argentina/Buenos_Aires', 'America/Sao_Paulo', 'Europe/Madrid'].map((zone) => <option key={zone}>{zone}</option>)}
            </select>
          </label>
          <label>Dirección pública
            <input value={event.slugChoice} onChange={(input) => { update({ slugChoice: input.target.value }); void checkSlug(input.target.value); }} placeholder="valentina-y-mateo" />
          </label>
          {slugNote ? <p className="save-state">{slugNote}</p> : null}
          <SectionFields event={event} onFocus={setFocus} patchContent={patchContent} eventId={eventId} />
          {error ? <p className="banner">{error}</p> : null}
          {!event.paid ? <button className="btn btn-primary" type="button" onClick={() => void pay()}>Pagar {price} para publicar</button> : null}
          {event.paid ? <button className="btn btn-primary" type="button" onClick={() => void publish()}>{event.publication === 'live' ? 'Actualizar la invitación pública' : 'Publicar y compartir'}</button> : null}
          {event.slug ? <p><Link to={`/${event.slug}`}>Ver la invitación publicada</Link></p> : null}
        </form>
        <div className={`preview-pane ${pane === 'edit' ? 'd-none d-lg-block' : ''}`}>
          <div className="mode-switch">
            <button type="button" className={`chip ${frame === 'phone' ? 'active' : ''}`} onClick={() => setFrame('phone')}>Celular</button>
            <button type="button" className={`chip ${frame === 'desktop' ? 'active' : ''}`} onClick={() => setFrame('desktop')}>Escritorio</button>
          </div>
          <InvitationView
            templateId={event.templateId}
            paletteId={event.paletteId}
            eventType={event.type}
            coverMode={event.coverMode}
            content={event.content}
            mode="editor"
            frame={frame}
            focusSection={focus}
            mediaBase={`/api/events/${eventId}/media`}
            accessMode={event.accessMode}
            onRsvp={async () => undefined}
          />
        </div>
      </div>
    </div>
  );
}

function SectionFields({
  event,
  onFocus,
  patchContent,
  eventId,
}: {
  event: EditorEvent;
  onFocus: (id: SectionId) => void;
  patchContent: (recipe: (content: SiteContent) => SiteContent) => void;
  eventId: string;
}) {
  const sections: { id: SectionId; enabled: boolean; toggle: (enabled: boolean) => void; body: ReactNode }[] = [
    {
      id: 'welcome',
      enabled: event.content.welcome.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, welcome: { ...content.welcome, enabled } })),
      body: (
        <>
          <label>Título<input value={event.content.welcome.title} onChange={(input) => patchContent((content) => ({ ...content, welcome: { ...content.welcome, title: input.target.value } }))} /></label>
          <label>Texto<textarea value={event.content.welcome.body} onChange={(input) => patchContent((content) => ({ ...content, welcome: { ...content.welcome, body: input.target.value } }))} /></label>
          <label className="check"><input type="checkbox" checked={event.content.welcome.musicEnabled} onChange={(input) => patchContent((content) => ({ ...content, welcome: { ...content.welcome, musicEnabled: input.target.checked } }))} /> Música después de ingresar</label>
          <input type="file" accept="audio/*" onChange={(input) => {
            const file = input.target.files?.[0];
            if (!file) return;
            const body = new FormData();
            body.append('file', file);
            body.append('role', 'music');
            void fetch(`/api/events/${eventId}/media`, { method: 'POST', body, credentials: 'include' })
              .then((response) => response.json())
              .then((data: { path?: string }) => {
                if (data.path) patchContent((content) => ({ ...content, welcome: { ...content.welcome, musicPath: data.path ?? null, musicEnabled: true } }));
              });
          }} />
        </>
      ),
    },
    {
      id: 'date',
      enabled: event.content.date.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, date: { ...content.date, enabled } })),
      body: (
        <>
          <label className="check"><input type="checkbox" checked={event.content.date.showCountdown} onChange={(input) => patchContent((content) => ({ ...content, date: { ...content.date, showCountdown: input.target.checked } }))} /> Cuenta regresiva</label>
          <label className="check"><input type="checkbox" checked={event.content.date.showCalendar} onChange={(input) => patchContent((content) => ({ ...content, date: { ...content.date, showCalendar: input.target.checked } }))} /> Calendario</label>
        </>
      ),
    },
    {
      id: 'story',
      enabled: event.content.story.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, story: { ...content.story, enabled } })),
      body: <label>Texto<textarea value={event.content.story.body} onChange={(input) => patchContent((content) => ({ ...content, story: { ...content.story, body: input.target.value } }))} /></label>,
    },
    {
      id: 'places',
      enabled: event.content.places.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, places: { ...content.places, enabled } })),
      body: (
        <>
          {event.content.places.items.map((place, index) => (
            <div key={place.id} className="card">
              <label>Lugar<input value={place.name} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, name: input.target.value } : item) } }))} /></label>
              <label>Fecha del lugar<input type="date" value={place.date} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, date: input.target.value } : item) } }))} /></label>
              <label>Hora del lugar<input type="time" value={place.time} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, time: input.target.value } : item) } }))} /></label>
              <label>Dirección<input value={place.address} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, address: input.target.value } : item) } }))} /></label>
              <label>Mapa<input value={place.mapsUrl} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, mapsUrl: input.target.value } : item) } }))} /></label>
              <label>Indicaciones<input value={place.notes} onChange={(input) => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.map((item) => item.id === place.id ? { ...item, notes: input.target.value } : item) } }))} /></label>
              {index > 0 ? <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => patchContent((content) => ({ ...content, places: { ...content.places, items: content.places.items.filter((item) => item.id !== place.id) } }))}>Quitar</button> : null}
            </div>
          ))}
          {event.content.places.items.length < (event.type === 'wedding' ? 3 : 1) ? (
            <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => patchContent((content) => ({ ...content, places: { ...content.places, items: [...content.places.items, emptyPlace()] } }))}>Agregar lugar</button>
          ) : null}
        </>
      ),
    },
    {
      id: 'gifts',
      enabled: event.content.gifts.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, gifts: { ...content.gifts, enabled } })),
      body: (
        <>
          <label>Texto<textarea value={event.content.gifts.intro} onChange={(input) => patchContent((content) => ({ ...content, gifts: { ...content.gifts, intro: input.target.value } }))} /></label>
          <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => patchContent((content) => ({ ...content, gifts: { ...content.gifts, accounts: [...content.gifts.accounts, { id: crypto.randomUUID(), bank: '', holder: '', accountType: 'Caja de ahorro', currency: 'UYU', number: '' }] } }))}>Agregar cuenta</button>
          {event.content.gifts.accounts.map((account) => (
            <div key={account.id} className="card">
              <label>Banco<input value={account.bank} onChange={(input) => patchContent((content) => ({ ...content, gifts: { ...content.gifts, accounts: content.gifts.accounts.map((item) => item.id === account.id ? { ...item, bank: input.target.value } : item) } }))} /></label>
              <label>Titular<input value={account.holder} onChange={(input) => patchContent((content) => ({ ...content, gifts: { ...content.gifts, accounts: content.gifts.accounts.map((item) => item.id === account.id ? { ...item, holder: input.target.value } : item) } }))} /></label>
              <label>Número<input value={account.number} onChange={(input) => patchContent((content) => ({ ...content, gifts: { ...content.gifts, accounts: content.gifts.accounts.map((item) => item.id === account.id ? { ...item, number: input.target.value } : item) } }))} /></label>
            </div>
          ))}
        </>
      ),
    },
    {
      id: 'gallery',
      enabled: event.content.gallery.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, gallery: { ...content.gallery, enabled } })),
      body: (
        <>
          <input type="file" accept="image/*" onChange={(input) => {
            const file = input.target.files?.[0];
            if (!file) return;
            void uploadWithProgress(`/api/events/${eventId}/media`, file, () => undefined).then((result) => {
              if (!result.path) return;
              patchContent((content) => ({ ...content, gallery: { ...content.gallery, enabled: true, items: [...content.gallery.items, { id: crypto.randomUUID(), path: result.path ?? '', alt: '' }] } }));
            });
          }} />
          <label>Video<input value={event.content.gallery.videoUrl} onChange={(input) => patchContent((content) => ({ ...content, gallery: { ...content.gallery, videoUrl: input.target.value } }))} /></label>
        </>
      ),
    },
    {
      id: 'schedule',
      enabled: event.content.schedule.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, schedule: { ...content.schedule, enabled } })),
      body: <label>Momento<input value={event.content.schedule.items[0]?.title ?? ''} onChange={(input) => patchContent((content) => ({ ...content, schedule: { ...content.schedule, items: [{ id: content.schedule.items[0]?.id ?? crypto.randomUUID(), time: content.schedule.items[0]?.time ?? '21:00', title: input.target.value, detail: '' }] } }))} /></label>,
    },
    {
      id: 'dress',
      enabled: event.content.dress.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, dress: { ...content.dress, enabled } })),
      body: <label>Vestimenta<input value={event.content.dress.label} onChange={(input) => patchContent((content) => ({ ...content, dress: { ...content.dress, label: input.target.value } }))} /></label>,
    },
    {
      id: 'travel',
      enabled: event.content.travel.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, travel: { ...content.travel, enabled } })),
      body: (
        <>
          <label>Traslado<textarea value={event.content.travel.transport} onChange={(input) => patchContent((content) => ({ ...content, travel: { ...content.travel, transport: input.target.value } }))} /></label>
          <label>Alojamiento<textarea value={event.content.travel.lodging} onChange={(input) => patchContent((content) => ({ ...content, travel: { ...content.travel, lodging: input.target.value } }))} /></label>
        </>
      ),
    },
    {
      id: 'rsvp',
      enabled: event.content.rsvp.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, rsvp: { ...content.rsvp, enabled } })),
      body: (
        <>
          <label>Texto<input value={event.content.rsvp.intro} onChange={(input) => patchContent((content) => ({ ...content, rsvp: { ...content.rsvp, intro: input.target.value } }))} /></label>
          <label className="check"><input type="checkbox" checked={event.content.rsvp.askDietary} onChange={(input) => patchContent((content) => ({ ...content, rsvp: { ...content.rsvp, askDietary: input.target.checked } }))} /> Preguntar alimentación</label>
          <label className="check"><input type="checkbox" checked={event.content.rsvp.askChildren} onChange={(input) => patchContent((content) => ({ ...content, rsvp: { ...content.rsvp, askChildren: input.target.checked } }))} /> Confirmar niños</label>
        </>
      ),
    },
    {
      id: 'songs',
      enabled: event.content.songs.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, songs: { ...content.songs, enabled } })),
      body: <label className="check"><input type="checkbox" checked={event.content.songs.messagesEnabled} onChange={(input) => patchContent((content) => ({ ...content, songs: { ...content.songs, messagesEnabled: input.target.checked } }))} /> Recibir mensajes</label>,
    },
    {
      id: 'album',
      enabled: event.content.album.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, album: { ...content.album, enabled } })),
      body: <label>Texto<input value={event.content.album.intro} onChange={(input) => patchContent((content) => ({ ...content, album: { ...content.album, intro: input.target.value } }))} /></label>,
    },
    {
      id: 'closing',
      enabled: event.content.closing.enabled,
      toggle: (enabled) => patchContent((content) => ({ ...content, closing: { ...content.closing, enabled } })),
      body: <label>Despedida<textarea value={event.content.closing.body} onChange={(input) => patchContent((content) => ({ ...content, closing: { ...content.closing, body: input.target.value } }))} /></label>,
    },
  ];

  return (
    <>
      {sections.map((section) => (
        <fieldset key={section.id} className="section-card">
          <label className="check">
            <input
              type="checkbox"
              checked={section.enabled}
              onChange={(input) => {
                section.toggle(input.target.checked);
                if (input.target.checked) onFocus(section.id);
              }}
            />
            {sectionLabel(section.id, event.type)}
          </label>
          {section.enabled ? section.body : null}
        </fieldset>
      ))}
    </>
  );
}
