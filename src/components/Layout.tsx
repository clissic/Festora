import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../lib/session';

export function Layout({ children }: { children: ReactNode }) {
  const { user } = useSession();
  return (
    <>
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <header className="topbar">
        <Link className="brand" to="/">Festora</Link>
        <nav className="nav">
          <Link to="/catalogo">Catálogo</Link>
          <Link to="/crear">Crear</Link>
          {user ? <Link to="/panel">Mis eventos</Link> : <Link to="/ingresar">Ingresar</Link>}
        </nav>
      </header>
      <main id="contenido">{children}</main>
      <footer className="footer">
        <span>Un pago por evento. Sin abono y sin costo por invitado.</span>
        <Link to="/contacto">Pedir un diseño a medida</Link>
      </footer>
    </>
  );
}
