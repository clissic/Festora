import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ThemeSwitch } from '../lib/theme';
import { useSession } from '../lib/session';

export function Layout({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <>
      <a className="skip" href="#contenido">Saltar al contenido</a>
      <nav className="topbar navbar navbar-expand-lg sticky-top">
        <div className="container-xl">
          <div className="topbar-brand">
            <Link className="navbar-brand brand" to="/">Festora</Link>
          </div>
          <div className="topbar-tools d-flex align-items-center ms-auto">
            <ThemeSwitch />
            <button
              className="navbar-toggler ms-2"
              type="button"
              aria-controls="menu-principal"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? 'Cerrar el menú' : 'Abrir el menú'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className="navbar-toggler-icon" />
            </button>
          </div>
          <div className={`collapse navbar-collapse${menuOpen ? ' show' : ''}`} id="menu-principal">
            <ul className="navbar-nav align-items-lg-center">
              <li className="nav-item">
                <NavLink className="nav-link" to="/catalogo">Catálogo</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/crear">Crear</NavLink>
              </li>
              <li className="nav-item">
                {user
                  ? <NavLink className="nav-link" to="/panel">Mis eventos</NavLink>
                  : <NavLink className="nav-link" to="/ingresar">Ingresar</NavLink>}
              </li>
            </ul>
          </div>
        </div>
      </nav>
      <main id="contenido">{children}</main>
      <footer className="footer">
        <div className="container-xl">
          <p className="footer-lines">
            <span><span className="brand-word">Festora</span>, para el abrazo, la mesa y el brindis.</span>
            <span>Que cada invitado sienta que ya tiene un lugar.</span>
          </p>
          <Link to="/contacto">Pedir un diseño a medida</Link>
        </div>
      </footer>
    </>
  );
}
