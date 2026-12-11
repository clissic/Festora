import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import { formatPrice } from '../lib/money';

export function HomePage({ missing = false }: { missing?: boolean }) {
  const [price, setPrice] = useState('USD 25');

  useEffect(() => {
    void api<{ priceCents: number; currency: string }>('/api/settings/public')
      .then((data) => setPrice(formatPrice(data.priceCents, data.currency)))
      .catch(() => undefined);
  }, []);

  return (
    <Layout>
      <div className="page">
        {missing ? <p className="banner">No encontramos esta página.</p> : null}
        <section className="hero">
          <h1>La invitación, lista para compartir.</h1>
          <p className="lede">
            Diseñá la boda o el cumpleaños en el celular, probá todo antes de pagar y publicalo cuando quieras. {price} por evento, con el álbum y todos los diseños.
          </p>
          <div className="actions">
            <Link className="btn btn-primary" to="/crear">Crear mi invitación</Link>
            <Link className="btn btn-outline-primary" to="/catalogo">Ver diseños</Link>
          </div>
        </section>
        <section className="grid-cards" style={{ marginTop: '1.4rem' }}>
          <article className="price-card">
            <h2>Un solo pago</h2>
            <p>Incluye todas las funciones, el álbum colaborativo y el catálogo completo. No hay abono ni costo por invitado.</p>
          </article>
          <article className="price-card">
            <h2>Primero se prueba</h2>
            <p>Antes de pagar ves la invitación entera, con música, animaciones y una simulación de invitado. Esa prueba no se guarda como confirmación.</p>
          </article>
          <article className="price-card">
            <h2>90 días después</h2>
            <p>La página sigue en línea hasta el final del día 90 posterior a la fecha del evento. Al empezar el día 91 se cierra el acceso público.</p>
          </article>
        </section>
      </div>
    </Layout>
  );
}
