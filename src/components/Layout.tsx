import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ThemeSwitch } from '../lib/theme';
import { useSession } from '../lib/session';

type SocialName = 'instagram' | 'facebook' | 'whatsapp';

function SocialIcon({ name }: { name: SocialName }) {
  switch (name) {
    case 'instagram':
      return (
        <svg className="social-mark" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="17.3" cy="6.7" r="1.05" fill="currentColor" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className="social-mark" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M14.2 8.4V6.9c0-.8.4-1.2 1.3-1.2H17V3.2h-2.2C12.2 3.2 11 4.6 11 6.8v1.6H9v2.6h2V21h3.2v-9.9h2.2l.4-2.7h-2.6z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg className="social-mark" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="currentColor" d="M12 3.3A8.6 8.6 0 0 0 4.7 16.2L3.5 20.7l4.6-1.2A8.6 8.6 0 1 0 12 3.3zm4.9 12.2c-.2.6-1.2 1.1-1.7 1.1-.4.1-1 .1-1.6-.1-2.7-.9-4.5-3.1-5.2-4.4-.4-.8-.2-1.5.2-2 .2-.2.5-.4.5-.7 0-.2-.8-2-1-2.3-.2-.3-.4-.3-.6-.3h-.5c-.2 0-.5.1-.7.4-.4.5-1 1.2-1 2.9s1.1 3.3 1.2 3.5c.2.3 2.1 3.3 5.2 4.5 1.8.7 2.2.8 2.9.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.2-.3-.2-.6-.4z" />
        </svg>
      );
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

const socialNames: SocialName[] = ['instagram', 'facebook', 'whatsapp'];

function socialLabel(name: SocialName): string {
  switch (name) {
    case 'instagram':
      return 'Instagram';
    case 'facebook':
      return 'Facebook';
    case 'whatsapp':
      return 'WhatsApp';
    default: {
      const exhaustive: never = name;
      return exhaustive;
    }
  }
}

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
            <Link className="navbar-brand brand" to="/" aria-label="Festora">
              <img className="brand-logo brand-logo-light" src="/landing/FestoraLogo.png" alt="" />
              <img className="brand-logo brand-logo-dark" src="/landing/FestoraLogoWhite.png" alt="" />
            </Link>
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
          <div className="footer-mark">
            <img className="footer-logo footer-logo-light" src="/landing/FLogo.png" alt="Festora" />
            <img className="footer-logo footer-logo-dark" src="/landing/FLogoWhite.png" alt="" />
          </div>
          <ul className="footer-social">
            {socialNames.map((name) => (
              <li key={name}>
                <SocialIcon name={name} />
                <span className="visually-hidden">{socialLabel(name)}</span>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </>
  );
}
