import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import jsQR from 'jsqr';
import { InvitationView } from '../components/InvitationView';
import { Layout } from '../components/Layout';
import type { CoverMode, EventType, PublicContent, SiteContent } from '../lib/content';
import { api, uploadWithProgress } from '../lib/http';
import type { RsvpDraft } from '../components/RsvpForm';

type PublicEvent = {
  slug: string;
  templateId: string;
  paletteId: string;
  coverMode: CoverMode;
  eventType: EventType;
  accessMode: 'open' | 'personal';
  title: string;
  content: PublicContent;
};

function asSite(content: PublicContent): SiteContent {
  return {
    timezone: content.timezone,
    eventDate: content.eventDate,
    eventTime: content.eventTime,
    wedding: content.wedding ?? { partnerA: '', partnerB: '', initialsA: '', initialsB: '' },
    birthday: content.birthday ?? { name: '', initials: '', age: null, showAge: false, kind: 'adulto', theme: '', guardianContact: '' },
    welcome: content.welcome ?? { enabled: false, title: '', body: '', musicEnabled: false, musicPath: null, musicTitle: '' },
    date: content.date ?? { enabled: false, showCountdown: false, showCalendar: false, label: '' },
    story: content.story ?? { enabled: false, title: '', body: '' },
    places: content.places ?? { enabled: false, items: [] },
    schedule: content.schedule ?? { enabled: false, items: [] },
    dress: content.dress ?? { enabled: false, label: '', notes: '' },
    gallery: content.gallery ?? { enabled: false, items: [], videoUrl: '' },
    travel: content.travel ?? { enabled: false, transport: '', lodging: '' },
    gifts: content.gifts ?? { enabled: false, intro: '', accounts: [], links: [] },
    rsvp: content.rsvp ?? { enabled: false, deadline: '', intro: '', askDietary: false, askChildren: false },
    songs: content.songs ?? { enabled: false, intro: '', messagesEnabled: false, messagesIntro: '' },
    album: content.album ?? { enabled: false, intro: '' },
    closing: content.closing ?? { enabled: false, body: '' },
  };
}

function usePassQr(passToken: string | null) {
  const [passQr, setPassQr] = useState('');

  useEffect(() => {
    if (!passToken) {
      setPassQr('');
      return;
    }
    const url = `${window.location.origin}/validar?token=${passToken}`;
    void api<{ dataUrl: string }>(`/api/qr?url=${encodeURIComponent(url)}`)
      .then((data) => setPassQr(data.dataUrl))
      .catch(() => setPassQr(''));
  }, [passToken]);

  return passQr;
}

function PassCard({ src }: { src: string }) {
  if (!src) return null;
  return (
    <section className="card">
      <h2>Tu pase</h2>
      <p>Mostralo en la puerta. Si se escanea de nuevo, queda señalado y no suma otra vez.</p>
      <img src={src} alt="Código del pase" width={220} />
    </section>
  );
}

export function PublicEventPage() {
  const { slug = '' } = useParams();
  const [data, setData] = useState<PublicEvent | null>(null);
  const [closed, setClosed] = useState('');
  const [missing, setMissing] = useState(false);
  const [passToken, setPassToken] = useState<string | null>(null);
  const passQr = usePassQr(passToken);

  useEffect(() => {
    void api<PublicEvent & { ok: boolean }>(`/api/site/${slug}`)
      .then((site) => {
        setData(site);
        document.title = site.title;
      })
      .catch((error: { status?: number; data?: { title?: string; error?: string } }) => {
        if (error.status === 410) setClosed(error.data?.title ? `${error.data.title} ya no está en línea.` : 'Esta invitación ya no está en línea.');
        else setMissing(true);
      });
  }, [slug]);

  return (
    <Layout>
      <div className="page">
        {missing ? <p>No encontramos esta invitación.</p> : null}
        {closed ? <p className="banner">{closed}</p> : null}
        {data ? (
          <InvitationView
            templateId={data.templateId}
            paletteId={data.paletteId}
            eventType={data.eventType}
            coverMode={data.coverMode}
            content={asSite(data.content)}
            mode="public"
            mediaBase={`/api/public-media/${data.slug}`}
            accessMode={data.accessMode}
            onRsvp={async (draft) => {
              const result = await api<{ passToken: string | null }>(`/api/site/${data.slug}/rsvp`, { method: 'POST', body: JSON.stringify(draft) });
              setPassToken(result.passToken);
            }}
          />
        ) : null}
        <PassCard src={passQr} />
      </div>
    </Layout>
  );
}

type InviteView = {
  guestName: string;
  greeting: string;
  slots: number;
  passToken: string | null;
  event: PublicEvent;
};

export function InvitePage() {
  const { token = '' } = useParams();
  const [view, setView] = useState<InviteView | null>(null);
  const [missing, setMissing] = useState(false);
  const passQr = usePassQr(view?.passToken ?? null);

  async function reload() {
    const data = await api<InviteView>(`/api/invitations/${token}`);
    setView(data);
    document.title = data.event.title;
  }

  useEffect(() => {
    void reload().catch(() => setMissing(true));
  }, [token]);

  async function send(path: string, body: unknown) {
    await api(path, { method: 'POST', body: JSON.stringify(body) });
  }

  return (
    <Layout>
      <div className="page">
        {missing ? <p>Este enlace no está disponible.</p> : null}
        {view ? (
          <>
            <InvitationView
              templateId={view.event.templateId}
              paletteId={view.event.paletteId}
              eventType={view.event.eventType}
              coverMode={view.event.coverMode}
              content={asSite(view.event.content)}
              mode="public"
              mediaBase={`/api/public-media/${view.event.slug}`}
              guest={{ guestName: view.guestName, greeting: view.greeting, slots: view.slots }}
              accessMode="personal"
              onRsvp={async (draft: RsvpDraft) => {
                await send(`/api/invitations/${token}/rsvp`, draft);
                await reload();
              }}
            />
            <PassCard src={passQr} />
            {view.event.content.songs ? (
              <form className="card" onSubmit={(submit) => { submit.preventDefault(); const data = new FormData(submit.currentTarget); void send(`/api/invitations/${token}/songs`, { title: data.get('title'), artist: data.get('artist'), comment: '', link: '' }); }}>
                <h2>Sugerir una canción</h2>
                <label>Canción<input name="title" required /></label>
                <label>Artista<input name="artist" required /></label>
                <button className="btn btn-outline-primary" type="submit">Enviar</button>
              </form>
            ) : null}
          </>
        ) : null}
      </div>
    </Layout>
  );
}

export function AlbumGuestPage() {
  const { token = '' } = useParams();
  const [title, setTitle] = useState('Álbum');
  const [assets, setAssets] = useState<{ id: string; kind: string; thumb: string }[]>([]);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);

  function load() {
    void api<{ title: string; assets: { id: string; kind: string; thumb: string }[] }>(`/api/album/${token}`)
      .then((data) => {
        setTitle(data.title);
        setAssets(data.assets);
        document.title = data.title;
      })
      .catch(() => setError('Este álbum no está disponible.'));
  }

  useEffect(load, [token]);

  async function send() {
    if (!file) return;
    setError('');
    try {
      await uploadWithProgress(`/api/album/${token}/uploads`, file, setProgress);
      setProgress(0);
      setFile(null);
      load();
    } catch {
      setError('No se pudo subir. Podés reintentar.');
    }
  }

  return (
    <Layout>
      <div className="page">
        <h1>{title}</h1>
        <p>Podés subir fotos y videos sin crear una cuenta. El organizador las revisa antes de mostrarlas.</p>
        {error ? <p className="banner">{error}</p> : null}
        <input type="file" accept="image/*,video/*" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
        <div className="progress" aria-hidden="true"><span style={{ width: `${progress * 100}%` }} /></div>
        <button className="btn btn-primary" type="button" onClick={() => void send()}>Subir</button>
        {error ? <button className="btn btn-outline-primary" type="button" onClick={() => void send()}>Reintentar</button> : null}
        <div className="gallery" data-arrangement="gallery">
          {assets.map((asset) => (
            <figure key={asset.id}><img src={`/api/album/${token}/files/${asset.thumb}`} alt="" /></figure>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export function ValidatePage() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') ?? '');
  const [result, setResult] = useState('');

  async function check(value: string) {
    try {
      const data = await api<{ already: boolean; guestName: string; count: number }>('/api/passes/check-in', { method: 'POST', body: JSON.stringify({ token: value }) });
      setResult(data.already ? `${data.guestName} ya había ingresado. No se suma de nuevo.` : `${data.guestName} ingresó. ${data.count} personas.`);
    } catch {
      setResult('No pudimos acreditar este pase. Revisá que hayas ingresado como personal de puerta.');
    }
  }

  async function decode(file: File) {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(bitmap, 0, 0);
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(image.data, image.width, image.height);
    const found = code?.data.split('token=').pop() ?? '';
    if (!found) {
      setResult('No leímos un código.');
      return;
    }
    setToken(found);
    await check(found);
  }

  return (
    <Layout>
      <div className="page" style={{ maxWidth: 560 }}>
        <h1>Acreditar pase</h1>
        <p>El segundo escaneo se señala y no vuelve a contar.</p>
        <label>Código<input value={token} onChange={(event) => setToken(event.target.value)} /></label>
        <input type="file" accept="image/*" capture="environment" onChange={(event) => { const file = event.target.files?.[0]; if (file) void decode(file); }} />
        <button className="btn btn-primary" type="button" onClick={() => void check(token)}>Acreditar</button>
        {result ? <p className="banner">{result}</p> : null}
      </div>
    </Layout>
  );
}
