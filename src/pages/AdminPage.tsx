import { useEffect, useState, type FormEvent } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import { formatPrice } from '../lib/money';
import { TEMPLATES } from '../lib/templates';
import { useSession } from '../lib/session';

type Settings = {
  priceCents: number;
  currency: string;
  maxPhotoBytes: number;
  maxVideoBytes: number;
  maxAudioBytes: number;
  albumMaxBytes: number;
  recipient: string;
  disabledTemplateIds: string[];
};

export function AdminPage() {
  const { user, refresh } = useSession();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [overview, setOverview] = useState('');
  const [requests, setRequests] = useState<{ _id: string; name: string; email: string; message: string }[]>([]);
  const [orders, setOrders] = useState<{ id: string; amountCents: number; currency: string; status: string }[]>([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  function load() {
    void api<{ settings: Settings; paymentsLive: boolean }>('/api/platform/settings').then((data) => setSettings(data.settings));
    void api<{ clients: number; events: number; paidOrders: number; requests: number }>('/api/platform/overview').then((data) => {
      setOverview(`${data.clients} clientes · ${data.events} eventos · ${data.paidOrders} pagos acreditados · ${data.requests} encargos`);
    });
    void api<{ requests: { _id: string; name: string; email: string; message: string }[] }>('/api/platform/requests').then((data) => setRequests(data.requests));
    void api<{ orders: { id: string; amountCents: number; currency: string; status: string }[] }>('/api/platform/orders').then((data) => setOrders(data.orders));
  }

  useEffect(() => {
    if (user?.role === 'platform_admin') load();
  }, [user]);

  async function login(event: FormEvent) {
    event.preventDefault();
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    await refresh();
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    const data = await api<{ settings: Settings }>('/api/platform/settings', { method: 'PUT', body: JSON.stringify(settings) });
    setSettings(data.settings);
  }

  if (user?.role !== 'platform_admin') {
    return (
      <Layout>
        <div className="page" style={{ maxWidth: 480 }}>
          <h1>Administración</h1>
          <form onSubmit={(event) => void login(event)}>
            <label>Correo<input type="email" value={email} onChange={(input) => setEmail(input.target.value)} required /></label>
            <label>Clave<input type="password" value={password} onChange={(input) => setPassword(input.target.value)} required /></label>
            <button className="btn btn-primary" type="submit">Ingresar</button>
          </form>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page">
        <h1>Festora</h1>
        <p>{overview}</p>
        <p className="note">Los cobros reales siguen deshabilitados hasta configurar un proveedor. Un cambio de precio no altera las órdenes ya creadas.</p>
        {settings ? (
          <form className="card" onSubmit={(event) => void save(event)}>
            <label>Precio en centavos<input type="number" value={settings.priceCents} onChange={(input) => setSettings({ ...settings, priceCents: Number(input.target.value) })} /></label>
            <p>Hoy se muestra como {formatPrice(settings.priceCents, settings.currency)}.</p>
            <label>Cuenta receptora<input value={settings.recipient} onChange={(input) => setSettings({ ...settings, recipient: input.target.value })} /></label>
            <label>Tope del álbum en bytes<input type="number" value={settings.albumMaxBytes} onChange={(input) => setSettings({ ...settings, albumMaxBytes: Number(input.target.value) })} /></label>
            <fieldset>
              <legend>Ocultar diseños del catálogo</legend>
              {TEMPLATES.map((template) => (
                <label key={template.id} className="check">
                  <input
                    type="checkbox"
                    checked={settings.disabledTemplateIds.includes(template.id)}
                    onChange={(input) => {
                      const disabledTemplateIds = input.target.checked
                        ? [...settings.disabledTemplateIds, template.id]
                        : settings.disabledTemplateIds.filter((id) => id !== template.id);
                      setSettings({ ...settings, disabledTemplateIds });
                    }}
                  />
                  {template.name}
                </label>
              ))}
            </fieldset>
            <button className="btn btn-primary" type="submit">Guardar configuración</button>
          </form>
        ) : null}
        <h2>Pagos</h2>
        <ul>{orders.map((order) => <li key={order.id}>{formatPrice(order.amountCents, order.currency)} · {order.status}</li>)}</ul>
        <h2>Encargos a medida</h2>
        <ul>{requests.map((request) => <li key={request._id}><strong>{request.name}</strong> · {request.email}<p>{request.message}</p></li>)}</ul>
      </div>
    </Layout>
  );
}
