import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import { formatPrice } from '../lib/money';

type OrderView = { id: string; status: string; amountCents: number; currency: string; slug: string; expiresOn: string | null; paid: boolean };

export function PayPage() {
  const { orderId = '' } = useParams();
  const [order, setOrder] = useState<OrderView | null>(null);
  const [note, setNote] = useState('Los cobros reales están deshabilitados. Esta pantalla simula al proveedor y no pide datos de tarjeta.');

  useEffect(() => {
    void api<{ order: OrderView }>(`/api/orders/${orderId}`).then((data) => setOrder(data.order)).catch(() => setNote('No encontramos esta orden.'));
  }, [orderId]);

  async function confirm(path: string) {
    const data = await api<{ status: string }>(path, { method: 'POST', body: '{}' });
    setOrder((current) => (current ? { ...current, status: data.status, paid: data.status === 'paid' } : current));
    setNote(data.status === 'paid' ? 'El pago quedó acreditado. La publicación la hacés vos, cuando quieras.' : 'El pago no se acreditó. El borrador sigue intacto.');
  }

  return (
    <Layout>
      <div className="page" style={{ maxWidth: 560 }}>
        <h1>Pago</h1>
        <p>{note}</p>
        {order ? (
          <article className="price-card">
            <p>Importe calculado en el servidor: {formatPrice(order.amountCents, order.currency)}</p>
            <p>Dirección: /{order.slug}</p>
            {order.expiresOn ? <p>La invitación seguiría en línea hasta el final del {order.expiresOn}.</p> : null}
            <p>Estado: {order.status}</p>
            {order.status !== 'paid' ? (
              <div className="actions">
                <button className="btn btn-primary" type="button" onClick={() => void confirm(`/api/orders/${orderId}/sandbox-confirm`)}>Simular acreditación</button>
                <button className="btn btn-outline-primary" type="button" onClick={() => void confirm(`/api/orders/${orderId}/sandbox-fail`)}>Simular un fallo</button>
              </div>
            ) : <Link className="btn btn-primary" to="/panel">Volver al panel para publicar</Link>}
          </article>
        ) : null}
      </div>
    </Layout>
  );
}
