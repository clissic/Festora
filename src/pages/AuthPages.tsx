import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import { useSession } from '../lib/session';

export function LoginPage() {
  const navigate = useNavigate();
  const { refresh } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      await refresh();
      navigate('/panel');
    } catch {
      setError('No pudimos ingresar. Revisá el correo y la clave.');
    }
  }

  return (
    <Layout>
      <div className="page">
        <form className="auth-card" style={{ maxWidth: 460 }} onSubmit={(event) => void submit(event)}>
          <h1>Ingresar</h1>
          <label>Correo<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Clave<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error ? <p className="banner">{error}</p> : null}
          <button className="btn btn-primary" type="submit">Entrar</button>
          <p>¿Todavía no tenés cuenta? <Link to="/registro">Crear una</Link></p>
        </form>
      </div>
    </Layout>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { refresh } = useSession();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) });
      await refresh();
      navigate('/panel');
    } catch {
      setError('No pudimos crear la cuenta. Si el correo ya existe, ingresá.');
    }
  }

  return (
    <Layout>
      <div className="page">
        <form className="auth-card" style={{ maxWidth: 460 }} onSubmit={(event) => void submit(event)}>
          <h1>Crear cuenta</h1>
          <p>Sirve para retomar el borrador en otro dispositivo.</p>
          <label>Nombre<input value={name} onChange={(event) => setName(event.target.value)} required /></label>
          <label>Correo<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
          <label>Clave<input type="password" minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
          {error ? <p className="banner">{error}</p> : null}
          <button className="btn btn-primary" type="submit">Crear cuenta</button>
        </form>
      </div>
    </Layout>
  );
}
