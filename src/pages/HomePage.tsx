import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { InvitationView } from '../components/InvitationView';
import { Layout } from '../components/Layout';
import { exampleForTemplate } from '../lib/examples';
import { api } from '../lib/http';
import { formatPrice } from '../lib/money';
import { categoryLabel, getTemplate, type TemplateId } from '../lib/templates';

const featured: TemplateId[] = ['toscana', 'constelacion', 'safari'];

type Tone = 'paper' | 'card' | 'wash' | 'mist' | 'plum';

const included = [
  'Todos los diseños y sus colores',
  'La invitación, con música, fecha, lugares y vestimenta',
  'Las respuestas de los invitados',
  'Un enlace para todos, o uno con el nombre de cada persona',
  'La lista de quién viene, para verla y para llevarla',
  'Las mesas y el lugar de cada persona',
  'Un código distinto para entrar',
  'Las fotos y los videos de la noche',
  'Los mensajes y las canciones que dejan los invitados',
  'Cambios todas las veces que haga falta',
  'Sigue disponible después de la fiesta',
];

const invitationFeatures: { icon: string; title: string; text: string }[] = [
  { icon: 'how_to_reg', title: 'Confirmación', text: 'El invitado responde desde la invitación e indica alimentación, acompañantes y niños.' },
  { icon: 'pin_drop', title: 'Lugares y mapas', text: 'Ceremonia, fiesta u otro punto, cada uno con dirección y enlace al mapa.' },
  { icon: 'calendar_month', title: 'Fecha y calendario', text: 'Cuenta regresiva mientras falte el día, y un enlace para guardar la fecha.' },
  { icon: 'schedule', title: 'Cronograma', text: 'El orden del evento, con el horario de cada momento.' },
  { icon: 'checkroom', title: 'Vestimenta', text: 'El código de ropa y las notas que quieras dejar.' },
  { icon: 'photo_library', title: 'Galería y video', text: 'Fotos de la historia y un video, si los cargás.' },
  { icon: 'music_note', title: 'Música', text: 'Una canción empieza cuando el invitado abre la invitación.' },
  { icon: 'queue_music', title: 'Canciones', text: 'Los invitados proponen temas para la pista.' },
  { icon: 'redeem', title: 'Regalos', text: 'Cuentas para copiar y enlaces a listas, en la misma sección.' },
  { icon: 'directions_bus', title: 'Viaje', text: 'Cómo llegar y dónde alojarse.' },
  { icon: 'auto_stories', title: 'Historia', text: 'En una boda, la de la pareja. En un cumpleaños, la presentación.' },
  { icon: 'favorite', title: 'Despedida', text: 'El cierre, con el texto que elijas.' },
];

const deskRows = [
  { label: 'Invitados', text: 'Confirmados, pendientes y rechazos, por persona y por grupo.' },
  { label: 'Listas', text: 'Carga manual o desde Excel y CSV, con aviso de duplicados.' },
  { label: 'Plano', text: 'Mesas y quién se sienta en cada una.' },
  { label: 'Puerta', text: 'Un acceso aparte, que solo acredita los pases de ese evento.' },
  { label: 'Presupuesto', text: 'El presupuesto completo de la fiesta se gestiona desde el panel.' },
];

const steps = [
  { index: '01', title: 'Elegís el diseño', text: 'Plantilla, paleta y portada con nombres o iniciales.' },
  { index: '02', title: 'La probás entera', text: 'Música, animaciones y una simulación de invitado. Esa prueba no se guarda.' },
  { index: '03', title: 'La dejás lista', text: 'Cuando ya se siente como la fiesta, queda preparada para salir de tu mano a la de ellos.' },
  { index: '04', title: 'La compartís', text: 'El enlace viaja de celular en celular. Si corregís un dato, llega a quien ya lo guarda.' },
];

const opinions = [
  {
    name: 'Camila y Julián',
    event: 'Boda',
    dateTime: '2026-11-28',
    date: 'sábado 28 de noviembre de 2026',
    icon: 'favorite',
    quote: 'Armamos la invitación, el padrón y las mesas en el mismo lugar. El día de la fiesta el pase QR nos ordenó la puerta.',
  },
  {
    name: 'Renata',
    event: 'Quince',
    dateTime: '2026-10-16',
    date: 'viernes 16 de octubre de 2026',
    icon: 'cake',
    quote: 'En Festora elegí el diseño, cambié la paleta y mis invitados confirmaron desde el celular. Cuando corregí el horario, no tuve que reenviar nada.',
  },
  {
    name: 'Sofía',
    event: 'Cumpleaños',
    dateTime: '2026-08-22',
    date: 'sábado 22 de agosto de 2026',
    icon: 'celebration',
    quote: 'El álbum viajó con la invitación. Los invitados subieron las fotos esa noche y yo las bajé todas juntas.',
  },
];

type Question =
  | { id: string; question: string; kind: 'text'; answer: string }
  | { id: string; question: string; kind: 'list'; items: string[] };

const invitationIncludes = [
  'Enlace para compartir',
  'Portada con nombres y foto',
  'Fecha y cuenta regresiva',
  'Ubicación con enlace',
  'Frase final',
  'Música en la tarjeta',
  'Código de vestimenta con enlaces a tiendas de alquiler',
  'Datos bancarios para el obsequio',
  'Galería de fotos',
  'Confirmación de asistencia',
  'Agregar fecha al calendario',
  'Datos alimenticios y alergias',
  'Canciones sugeridas',
  'Confirmaciones en tiempo real',
  'Mensaje privado para cumpleañero/a o parejas',
  'Resúmenes exportables',
  'Código QR para validar la invitación en la puerta',
  'Invitaciones con acompañante y/o menores',
  'Gestión de presupuesto de la fiesta',
  'Plano del salón editable',
  'Asignación de mesas y lugares',
];

function questions(): Question[] {
  return [
    {
      id: 'plan',
      question: '¿Qué trae la invitación?',
      kind: 'list',
      items: invitationIncludes,
    },
    {
      id: 'trial',
      question: '¿Puedo verla antes de compartirla?',
      kind: 'text',
      answer: 'Sí. La recorrés completa, con la música y todo. Solo vos la ves hasta que decidís que salga al mundo.',
    },
    {
      id: 'rsvp',
      question: '¿Cómo confirman los invitados?',
      kind: 'text',
      answer: 'Desde la invitación. Podés usar un enlace general o uno personal, con saludo y cupos. En el panel ves quién viene, quién no y quién falta.',
    },
    {
      id: 'qr',
      question: '¿Cómo funciona el pase QR?',
      kind: 'text',
      answer: 'Cuando alguien confirma que viene, recibe su código. En la puerta se escanea. Si ya ingresó, el sistema lo señala y no lo cuenta de nuevo.',
    },
    {
      id: 'edit',
      question: 'Si cambio un dato, ¿hay que reenviar?',
      kind: 'text',
      answer: 'No. Corregís la invitación y la actualización sale en el mismo enlace, sin perder las respuestas.',
    },
    {
      id: 'time',
      question: '¿Hasta cuándo queda en línea?',
      kind: 'text',
      answer: 'Hasta el final del día 90 posterior a la fecha del evento. Al empezar el día 91 se cierra el acceso público, incluidos los pases y el álbum.',
    },
  ];
}

function QuestionBody({ item }: { item: Question }) {
  switch (item.kind) {
    case 'text':
      return <p>{markName(item.answer)}</p>;
    case 'list':
      return (
        <ul className="faq-list">
          {item.items.map((entry) => <li key={entry}>{entry}</li>)}
        </ul>
      );
    default: {
      const exhaustive: never = item;
      return exhaustive;
    }
  }
}

function wavePath(kind: 'a' | 'b'): string {
  switch (kind) {
    case 'a':
      return 'M0 52C160 96 320 10 520 42C740 78 900 8 1100 44C1260 70 1360 24 1440 50V96H0Z';
    case 'b':
      return 'M0 28C150 74 310 6 510 36C730 70 890 16 1110 52C1270 78 1360 30 1440 58V96H0Z';
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function waveCoverPath(kind: 'a' | 'b'): string {
  switch (kind) {
    case 'a':
      return 'M0 0H1440V50C1360 24 1260 70 1100 44C900 8 740 78 520 42C320 10 160 96 0 52Z';
    case 'b':
      return 'M0 0H1440V58C1360 30 1270 78 1110 52C890 16 730 70 510 36C310 6 150 74 0 28Z';
    default: {
      const exhaustive: never = kind;
      return exhaustive;
    }
  }
}

function markName(text: string): ReactNode {
  const pieces = text.split('Festora');
  return pieces.map((piece, index) => {
    if (index === 0) return piece;
    return (
      <span key={index}>
        <span className="brand-word">Festora</span>
        {piece}
      </span>
    );
  });
}

function Band({ id, tone, next, wave, className, cover = false, children }: {
  id?: string;
  tone: Tone;
  next: Tone;
  wave: 'a' | 'b';
  className?: string;
  cover?: boolean;
  children: ReactNode;
}) {
  const style = { '--next': `var(--tone-${next})` } as CSSProperties;
  return (
    <section id={id} className={`band band-${tone}${className ? ` ${className}` : ''}`} style={style}>
      <div className="band-inner">{children}</div>
      <svg className="band-wave" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden="true">
        <path d={wavePath(wave)} />
      </svg>
      {cover ? (
        <svg className="band-wave band-wave-cover" viewBox="0 0 1440 96" preserveAspectRatio="none" aria-hidden="true">
          <path d={waveCoverPath(wave)} />
        </svg>
      ) : null}
    </section>
  );
}

export function HomePage({ missing = false }: { missing?: boolean }) {
  const [price, setPrice] = useState('USD 25');
  const [openQuestion, setOpenQuestion] = useState('plan');

  useEffect(() => {
    void api<{ priceCents: number; currency: string }>('/api/settings/public')
      .then((data) => setPrice(formatPrice(data.priceCents, data.currency)))
      .catch(() => undefined);
  }, []);

  return (
    <Layout>
      <div className="landing">
        <Band tone="paper" next="card" wave="a" className="hero bleed-photo">
          {missing ? <p className="banner">No encontramos esta página.</p> : null}
          <div className="split">
            <div className="band-copy">
              <p className="kicker">Invitaciones digitales</p>
              <h1>Con <span className="brand-word">Festora</span>, que tu día especial empiece en la invitación.</h1>
              <p className="lede">
                Los nombres, la música, el lugar y la puerta. Para que cada persona sienta, desde el primer vistazo, que la están esperando.
              </p>
              <div className="actions">
                <Link className="btn btn-primary btn-lg" to="/crear">Crear mi invitación</Link>
                <Link className="btn btn-outline-primary btn-lg" to="/catalogo">Ver diseños</Link>
              </div>
              <nav className="landing-jumps" aria-label="Secciones">
                <a href="#plan">El plan</a>
                <a href="#gestion">La gestión</a>
                <a href="#pase">El pase</a>
                <a href="#opiniones">Opiniones</a>
                <a href="#preguntas">Preguntas</a>
              </nav>
            </div>
            <figure className="band-figure">
              <img src="/landing/pareja.jpg" alt="Pareja en una recepción al aire libre, de noche" />
            </figure>
          </div>
        </Band>

        <Band tone="card" next="plum" wave="b">
          <div className="band-copy">
            <p className="kicker">Para bodas, cumpleaños y mucho más...</p>
            <h2>Elegís el diseño. El resto ya viene armado.</h2>
            <p>En <span className="brand-word">Festora</span> hay treinta plantillas y doce paletas. La tipografía queda fija en cada estilo. La paleta se cambia aparte y no toca las fuentes.</p>
          </div>
          <section className="landing-showcase" aria-label="Diseños destacados">
            {featured.map((id) => {
              const template = getTemplate(id);
              if (!template) return null;
              const example = exampleForTemplate(template.id);
              return (
                <Link key={template.id} className="showcase-card" to={`/ejemplos/${template.id}`}>
                  <div className="miniature">
                    <InvitationView
                      templateId={template.id}
                      paletteId={template.palette}
                      eventType={example.type}
                      coverMode={example.coverMode}
                      content={example.content}
                      mode="catalog"
                    />
                  </div>
                  <p className="showcase-kicker">{categoryLabel(template.category)}</p>
                  <h2>{template.name}</h2>
                </Link>
              );
            })}
          </section>
          <p className="showcase-more"><Link to="/catalogo">Ver el catálogo completo</Link></p>
        </Band>

        <Band id="plan" tone="plum" next="wash" wave="a" className="plan-band">
          <div className="plan-layout">
            <div className="plan-copy">
              <p className="kicker">Lo que nos distingue</p>
              <h2>Un solo plan para toda la celebración</h2>
              <p className="plan-statement">
                <span className="plan-price">{price}</span>
                <span className="plan-statement-rest">por evento, con la celebración completa adentro.</span>
              </p>
              <p className="plan-lead">
                Desde el diseño hasta el último invitado que entra, todo vive en el mismo lugar. Con ese valor armás la invitación, ves quién confirmó, ordenás las mesas, controlás la puerta y reunís las fotos de la noche. No hay un plan más chico ni otro más grande: si una función está en <span className="brand-word">Festora</span>, ya viene incluida.
              </p>
            </div>
            <ul className="plan-list">
              {included.map((item) => <li key={item}>{item}</li>)}
            </ul>
            <Link className="btn btn-primary btn-lg plan-action" to="/crear">Quiero empezar la mía</Link>
          </div>
        </Band>

        <Band id="gestion" tone="wash" next="mist" wave="b">
          <div className="desk-row">
            <div className="band-copy">
              <p className="kicker">Después de publicar</p>
              <h2>El panel de <span className="brand-word">Festora</span> reemplaza la planilla.</h2>
              <p>Cada respuesta entra sola. Ves confirmados, pendientes y rechazos, y exportás el listado para el salón.</p>
              <p>El enlace general sirve para una invitación abierta. El personal saluda por el nombre y respeta los cupos que cargaste.</p>
            </div>
            <figure className="band-figure wide">
              <img src="/landing/adultos.jpg" alt="Amigos brindando en un cumpleaños de adultos" />
            </figure>
          </div>
          <div className="desk-card">
            <p className="desk-title">Panel del evento</p>
            <ul>
              {deskRows.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <p>{row.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </Band>

        <Band id="funciones" tone="mist" next="paper" wave="a" cover>
          <p className="kicker">Dentro de la invitación</p>
          <h2>Todo lo que el invitado necesita de <span className="brand-word">Festora</span>, en el mismo enlace.</h2>
          <div className="feature-grid">
            {invitationFeatures.map((feature) => (
              <article key={feature.title}>
                <span className="material-symbols-outlined" aria-hidden="true">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </Band>

        <Band id="pase" tone="paper" next="card" wave="b" className="bleed-photo" cover>
          <div className="split">
            <div className="band-copy">
              <p className="kicker">Control de asistencia</p>
              <h2>Un pase QR para cada invitado que confirma.</h2>
              <p>
                En <span className="brand-word">Festora</span>, el código se activa con la confirmación. En la puerta, el personal lo escanea desde el celular. Si ese pase ya entró, queda marcado y no suma otra vez.
              </p>
              <ul className="qr-points">
                <li>El pase es de esa persona. No es el enlace de la invitación ni el QR del álbum.</li>
                <li>El acceso de puerta solo acredita ese evento.</li>
                <li>El segundo escaneo se señala y no se cuenta doble.</li>
              </ul>
            </div>
            <figure className="band-figure">
              <img src="/landing/puerta.jpg" alt="Una invitada muestra el celular en la puerta de la fiesta" />
            </figure>
          </div>
        </Band>

        <Band id="album" tone="card" next="wash" wave="a" className="bleed-left">
          <div className="split flip">
            <div className="band-copy">
              <p className="kicker">Las fotos de esa noche</p>
              <h2>El álbum de <span className="brand-word">Festora</span> también tiene su QR.</h2>
              <p>En la fiesta, el invitado escanea otro código y sube fotos o videos sin crear una cuenta. Vos las revisás, las mostrás o las bajás todas juntas. Ese código es del álbum: no abre la puerta.</p>
            </div>
            <figure className="band-figure wide">
              <img src="/landing/album.jpg" alt="Invitados fotografiando la mesa de una recepción" />
            </figure>
          </div>
        </Band>

        <Band id="pasos" tone="wash" next="mist" wave="b">
          <p className="kicker">De la idea al enlace</p>
          <h2>Cuatro pasos en <span className="brand-word">Festora</span> hasta compartirla.</h2>
          <div className="editorial-points">
            {steps.map((step) => (
              <article key={step.index}>
                <p className="index">{step.index}</p>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </article>
            ))}
          </div>
        </Band>

        <Band id="opiniones" tone="mist" next="paper" wave="a">
          <p className="kicker">Opiniones</p>
          <h2>Tres fiestas, el mismo plan.</h2>
          <div className="review-grid">
            {opinions.map((opinion) => (
              <article key={opinion.name} className="review-card">
                <span className="material-symbols-outlined review-icon" aria-hidden="true">{opinion.icon}</span>
                <blockquote>
                  <p>«{markName(opinion.quote)}»</p>
                </blockquote>
                <p className="review-who">
                  <span>{opinion.name}</span>
                  {opinion.event}
                  <time dateTime={opinion.dateTime}>{opinion.date}</time>
                </p>
              </article>
            ))}
          </div>
        </Band>

        <Band id="preguntas" tone="paper" next="plum" wave="b">
          <p className="kicker">Preguntas</p>
          <h2>Antes de encargarla.</h2>
          <div className="faq">
            {questions().map((item) => {
              const open = openQuestion === item.id;
              return (
                <article key={item.id}>
                  <button type="button" aria-expanded={open} onClick={() => setOpenQuestion(open ? '' : item.id)}>
                    {item.question}
                    <span className="material-symbols-outlined" aria-hidden="true">{open ? 'remove' : 'add'}</span>
                  </button>
                  {open ? <QuestionBody item={item} /> : null}
                </article>
              );
            })}
          </div>
        </Band>

        <Band tone="plum" next="paper" wave="a" className="landing-close">
          <p className="kicker">Cuando quieras</p>
          <h2>Cuando la abras, que se sienta el día.</h2>
          <p>Armala con calma en <span className="brand-word">Festora</span>. El borrador espera en este dispositivo y, con una cuenta, lo retomás donde estés. Si soñás un diseño que no está en el catálogo, lo hacemos con vos.</p>
          <div className="actions">
            <Link className="btn btn-primary btn-lg" to="/crear">Crear mi invitación</Link>
            <Link className="btn btn-outline-primary btn-lg" to="/contacto">Pedir un diseño a medida</Link>
          </div>
        </Band>
      </div>
    </Layout>
  );
}
