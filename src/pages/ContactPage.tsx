import { useState, type FormEvent } from 'react';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [eventType, setEventType] = useState('Boda');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/design-requests', { method: 'POST', body: JSON.stringify({ name, email, eventType, message }) });
      setDone(true);
    } catch {
      setError('No pudimos enviar el pedido. Probá de nuevo en unos minutos.');
    }
  }

  return (
    <Layout>
      <div className="page" style={{ maxWidth: 640 }}>
        <h1>Pedir un diseño a medida</h1>
        <p>Es un trabajo aparte del catálogo. Te respondemos con un presupuesto, sin cargo por la consulta.</p>
        {done ? <p className="banner">Recibimos el pedido. Te escribimos a {email}.</p> : (
          <form onSubmit={(event) => void submit(event)}>
            <label>Nombre<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
            <label>Correo<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label>Tipo de evento<input value={eventType} onChange={(event) => setEventType(event.target.value)} /></label>
            <label>Qué necesitás<textarea value={message} onChange={(event) => setMessage(event.target.value)} required minLength={8} /></label>
            {error ? <p className="banner">{error}</p> : null}
            <button className="btn btn-primary" type="submit">Enviar</button>
          </form>
        )}
      </div>
    </Layout>
  );
}
