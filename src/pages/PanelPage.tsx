import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import type { FloorPlan } from '../lib/floor';
import { emptyFloor } from '../lib/floor';

type EventRow = { id: string; title: string; status: string; slug: string | null; paid: boolean };
type Guest = { id: string; guestName: string; slots: number; status: string; token: string | null; groupName: string };
type Stats = { confirmedPeople: number; declined: number; pending: number | null; byGroup: { group: string; confirmed: number; declined: number; pending: number | null }[] };

export function PanelPage() {
  const { eventId } = useParams();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (eventId) return;
    void api<{ events: EventRow[] }>('/api/events').then((data) => setEvents(data.events)).catch(() => setError('Ingresá para ver tus eventos.'));
  }, [eventId]);

  if (!eventId) {
    return (
      <Layout>
        <div className="page">
          <h1>Mis eventos</h1>
          {error ? <p className="banner">{error} <Link to="/ingresar">Ingresar</Link></p> : null}
          <div className="grid-cards">
            {events.map((event) => (
              <article key={event.id} className="card">
                <h2>{event.title}</h2>
                <p>{event.paid ? 'Lista para compartir' : 'En preparación'} · {event.status}</p>
                {event.slug ? <p>/{event.slug}</p> : null}
                <Link to={`/panel/${event.id}`}>Operar</Link>
                <Link to={`/editor/${event.id}`}> Editar</Link>
              </article>
            ))}
          </div>
          <Link className="btn btn-primary" to="/crear">Crear mi invitación</Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <EventDesk eventId={eventId} />
    </Layout>
  );
}

function EventDesk({ eventId }: { eventId: string }) {
  const [tab, setTab] = useState<'invitados' | 'plano' | 'album' | 'puerta'>('invitados');
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [linksReady, setLinksReady] = useState(false);
  const [name, setName] = useState('');
  const [slots, setSlots] = useState(2);
  const [preview, setPreview] = useState('');
  const [albumUrl, setAlbumUrl] = useState<string | null>(null);
  const [assets, setAssets] = useState<{ id: string; originalName: string; released: boolean }[]>([]);
  const [plan, setPlan] = useState<FloorPlan>(emptyFloor());
  const [qr, setQr] = useState('');

  function loadGuests() {
    void api<{ guests: Guest[]; stats: Stats; linksReady: boolean }>(`/api/events/${eventId}/guests`).then((data) => {
      setGuests(data.guests);
      setStats(data.stats);
      setLinksReady(data.linksReady);
    });
  }

  useEffect(loadGuests, [eventId]);

  async function addGuest() {
    await api(`/api/events/${eventId}/guests`, { method: 'POST', body: JSON.stringify({ name, slots }) });
    setName('');
    loadGuests();
  }

  async function importFile(file: File, commit: boolean) {
    const body = new FormData();
    body.append('file', file);
    body.append('commit', String(commit));
    const response = await fetch(`/api/events/${eventId}/guests/import`, { method: 'POST', body, credentials: 'include' });
    const data = (await response.json()) as { duplicates?: string[]; created?: number };
    setPreview(commit ? `Se crearon ${data.created ?? 0} invitados.` : `Duplicados: ${(data.duplicates ?? []).join(', ') || 'ninguno'}.`);
    if (commit) loadGuests();
  }

  async function loadAlbum() {
    const data = await api<{ url: string | null; assets: { id: string; originalName: string; released: boolean }[] }>(`/api/events/${eventId}/album`);
    setAlbumUrl(data.url);
    setAssets(data.assets);
    if (data.url) {
      const code = await api<{ dataUrl: string }>(`/api/qr?url=${encodeURIComponent(data.url)}`);
      setQr(code.dataUrl);
    }
  }

  return (
    <div className="page">
      <p><Link to="/panel">Mis eventos</Link> · <Link to={`/editor/${eventId}`}>Editar invitación</Link></p>
      <div className="tabs">
        {(['invitados', 'plano', 'album', 'puerta'] as const).map((item) => (
          <button key={item} className={`chip ${tab === item ? 'active' : ''}`} type="button" onClick={() => { setTab(item); if (item === 'album') void loadAlbum(); if (item === 'plano') void api<{ plan: FloorPlan }>(`/api/events/${eventId}/floor`).then((data) => setPlan(data.plan)); }}>{item}</button>
        ))}
      </div>
      {tab === 'invitados' ? (
        <section>
          {stats ? <p>Confirmadas: {stats.confirmedPeople}. Rechazos: {stats.declined}. Pendientes: {stats.pending === null ? 'no se calculan en modo abierto' : stats.pending}.</p> : null}
          <ul>{stats?.byGroup.map((group) => <li key={group.group}>{group.group}: {group.confirmed} confirmadas, {group.declined} rechazos, {group.pending ?? '—'} pendientes</li>)}</ul>
          {!linksReady ? <p className="note">Los enlaces se habilitan cuando la invitación está publicada.</p> : null}
          <label>Nombre<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label>Cupos<input type="number" min={1} max={20} value={slots} onChange={(event) => setSlots(Number(event.target.value))} /></label>
          <button className="btn btn-primary" type="button" onClick={() => void addGuest()}>Agregar</button>
          <p><a href="/invitados-ejemplo.csv">Descargar CSV de ejemplo</a></p>
          <input type="file" accept=".csv,.xlsx" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file, false); }} />
          <input type="file" accept=".csv,.xlsx" onChange={(event) => { const file = event.target.files?.[0]; if (file) void importFile(file, true); }} />
          {preview ? <p>{preview}</p> : null}
          <p><a href={`/api/events/${eventId}/export.csv`}>Exportar respuestas</a></p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nombre</th><th>Grupo</th><th>Cupos</th><th>Enlace</th></tr></thead>
              <tbody>
                {guests.map((guest) => (
                  <tr key={guest.id}>
                    <td>{guest.guestName}</td>
                    <td>{guest.groupName}</td>
                    <td>{guest.slots}</td>
                    <td>{guest.token ? <a href={`/i/${guest.token}`}>/i/{guest.token.slice(0, 6)}…</a> : 'Se habilita al publicar'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {tab === 'plano' ? <FloorEditor eventId={eventId} plan={plan} setPlan={setPlan} guests={guests} /> : null}
      {tab === 'album' ? (
        <section>
          <button className="btn btn-primary" type="button" onClick={() => void api(`/api/events/${eventId}/album/link`, { method: 'POST' }).then(() => loadAlbum())}>Generar enlace del álbum</button>
          <button className="btn btn-outline-primary" type="button" onClick={() => void api(`/api/events/${eventId}/album/revoke`, { method: 'POST' }).then(() => loadAlbum())}>Revocar</button>
          {albumUrl ? <p>{albumUrl}</p> : <p>El QR se puede descargar cuando el evento está publicado.</p>}
          {qr ? <img src={qr} alt="Código del álbum" width={180} /> : null}
          <p><a href={`/api/events/${eventId}/album/download`}>Descargar todo</a></p>
          <ul>
            {assets.map((asset) => (
              <li key={asset.id}>
                {asset.originalName} · {asset.released ? 'visible' : 'solo vos'}
                <button type="button" onClick={() => void api(`/api/events/${eventId}/album/${asset.id}`, { method: 'PATCH', body: JSON.stringify({ released: !asset.released }) }).then(() => loadAlbum())}>{asset.released ? 'Ocultar' : 'Mostrar'}</button>
                <button type="button" onClick={() => void api(`/api/events/${eventId}/album/${asset.id}`, { method: 'DELETE' }).then(() => loadAlbum())}>Eliminar</button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {tab === 'puerta' ? <DoorForm eventId={eventId} /> : null}
    </div>
  );
}

function FloorEditor({ eventId, plan, setPlan, guests }: { eventId: string; plan: FloorPlan; setPlan: (value: FloorPlan | ((current: FloorPlan) => FloorPlan)) => void; guests: Guest[] }) {
  function addTable() {
    const id = crypto.randomUUID();
    setPlan({ ...plan, tables: [...plan.tables, { id, number: plan.tables.length + 1, x: 30 + plan.tables.length * 12, y: 30, shape: 'round', seats: 8, rotation: 0 }] });
  }

  async function save() {
    const data = await api<{ plan: FloorPlan }>(`/api/events/${eventId}/floor`, { method: 'PUT', body: JSON.stringify({ plan }) });
    setPlan(data.plan);
  }

  return (
    <section>
      <div className="floor">
        {plan.tables.map((table) => (
          <button
            key={table.id}
            type="button"
            className="table-node"
            data-shape={table.shape}
            style={{ left: `${table.x}%`, top: `${table.y}%` }}
            onPointerDown={(event) => {
              const board = event.currentTarget.parentElement;
              if (!board) return;
              const move = (pointer: PointerEvent) => {
                const rect = board.getBoundingClientRect();
                const x = Math.min(90, Math.max(0, ((pointer.clientX - rect.left) / rect.width) * 100));
                const y = Math.min(80, Math.max(0, ((pointer.clientY - rect.top) / rect.height) * 100));
                setPlan((current) => ({ ...current, tables: current.tables.map((item) => item.id === table.id ? { ...item, x, y } : item) }));
              };
              const up = () => {
                window.removeEventListener('pointermove', move);
                window.removeEventListener('pointerup', up);
              };
              window.addEventListener('pointermove', move);
              window.addEventListener('pointerup', up);
            }}
          >
            Mesa {table.number}
          </button>
        ))}
      </div>
      <button className="btn btn-outline-primary" type="button" onClick={addTable}>Agregar mesa</button>
      <label>Sentar invitado
        <select onChange={(event) => {
          const [invitationId, tableId] = event.target.value.split('|');
          if (!invitationId || !tableId) return;
          setPlan({
            ...plan,
            chairs: [...plan.chairs.filter((chair) => chair.invitationId !== invitationId), { id: crypto.randomUUID(), x: 0, y: 0, rotation: 0, tableId, seatIndex: 0, invitationId, role: 'guest', childIndex: null }],
          });
        }}>
          <option value="">Elegir</option>
          {guests.flatMap((guest) => plan.tables.map((table) => <option key={`${guest.id}-${table.id}`} value={`${guest.id}|${table.id}`}>{guest.guestName} en mesa {table.number}</option>))}
        </select>
      </label>
      <button className="btn btn-primary" type="button" onClick={() => void save()}>Guardar plano</button>
    </section>
  );
}

function DoorForm({ eventId }: { eventId: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [note, setNote] = useState('');
  return (
    <form onSubmit={(submit) => { submit.preventDefault(); void api(`/api/events/${eventId}/door`, { method: 'POST', body: JSON.stringify({ name, email, password }) }).then(() => setNote('El personal de puerta ya puede ingresar en Acreditar.')).catch(() => setNote('No pudimos crear ese acceso.')); }}>
      <p>Este acceso solo acredita pases de este evento.</p>
      <label>Nombre<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
      <label>Correo<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Clave<input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      <button className="btn btn-primary" type="submit">Crear acceso de puerta</button>
      {note ? <p>{note}</p> : null}
      <p><Link to="/validar">Abrir acreditación</Link></p>
    </form>
  );
}
