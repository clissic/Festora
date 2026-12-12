import { Route, Routes } from 'react-router-dom';
import { SiteMotion } from './components/SiteMotion';
import { AdminPage } from './pages/AdminPage';
import { CatalogPage } from './pages/CatalogPage';
import { ContactPage } from './pages/ContactPage';
import { CreatePage } from './pages/CreatePage';
import { EditorPage } from './pages/EditorPage';
import { ExamplePage } from './pages/ExamplePage';
import { HomePage } from './pages/HomePage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { PanelPage } from './pages/PanelPage';
import { PayPage } from './pages/PayPage';
import { AlbumGuestPage, InvitePage, PublicEventPage, ValidatePage } from './pages/GuestPages';

export function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalogo" element={<CatalogPage />} />
        <Route path="/ejemplos/:templateId" element={<ExamplePage />} />
        <Route path="/crear" element={<CreatePage />} />
        <Route path="/editor/:eventId" element={<EditorPage />} />
        <Route path="/ingresar" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/panel" element={<PanelPage />} />
        <Route path="/panel/:eventId" element={<PanelPage />} />
        <Route path="/pagar/:orderId" element={<PayPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/contacto" element={<ContactPage />} />
        <Route path="/i/:token" element={<InvitePage />} />
        <Route path="/album/:token" element={<AlbumGuestPage />} />
        <Route path="/validar" element={<ValidatePage />} />
        <Route path="/:slug" element={<PublicEventPage />} />
        <Route path="*" element={<HomePage missing />} />
      </Routes>
      <SiteMotion />
    </>
  );
}
