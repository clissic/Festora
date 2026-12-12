import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { InvitationView } from '../components/InvitationView';
import { Layout } from '../components/Layout';
import { exampleForTemplate } from '../lib/examples';
import { api } from '../lib/http';
import { PALETTES, type PaletteId } from '../lib/palettes';
import { TEMPLATES, categoryLabel, type TemplateCategory } from '../lib/templates';

const filters: { id: 'all' | TemplateCategory; label: string }[] = [
  { id: 'all', label: 'Todas' },
  { id: 'wedding', label: 'Bodas' },
  { id: 'kids', label: 'Infantiles' },
  { id: 'quince', label: '15' },
  { id: 'eighteen', label: '18' },
  { id: 'adult', label: 'Adultos' },
];

export function CatalogPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<(typeof filters)[number]['id']>('all');
  const [palette, setPalette] = useState<PaletteId>('oliva');
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    void api<{ disabledTemplateIds: string[] }>('/api/settings/public')
      .then((data) => setHidden(data.disabledTemplateIds))
      .catch(() => undefined);
  }, []);

  const visible = TEMPLATES.filter((template) => !hidden.includes(template.id) && (filter === 'all' || template.category === filter));

  return (
    <Layout>
      <div className="page">
        <h1>Catálogo</h1>
        <p>Cada tarjeta es el diseño real, con datos de muestra. La paleta se cambia aparte y no toca la tipografía.</p>
        <div className="filters">
          {filters.map((item) => (
            <button key={item.id} className={`chip ${filter === item.id ? 'active' : ''}`} type="button" onClick={() => setFilter(item.id)}>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <div className="palette-grid" aria-label="Paletas">
          {PALETTES.map((item) => (
            <button key={item.id} className={`chip ${palette === item.id ? 'active' : ''}`} type="button" onClick={() => setPalette(item.id)} title={item.name}>
              <span className="swatch" style={{ background: item.accent }} />
              <span className="chip-name">{item.name}</span>
            </button>
          ))}
        </div>
        <div className="grid-cards">
          {visible.map((template) => {
            const example = exampleForTemplate(template.id);
            return (
              <article key={template.id} className="template-card card">
                <div className="miniature">
                  <InvitationView templateId={template.id} paletteId={palette} eventType={example.type} coverMode={example.coverMode} content={example.content} mode="catalog" />
                </div>
                <p>{String(template.n).padStart(2, '0')} · {categoryLabel(template.category)}</p>
                <h2>{template.name}</h2>
                <p>{template.blurb}</p>
                <div className="actions">
                  <Link to={`/ejemplos/${template.id}?paleta=${palette}`}>Ver ejemplo</Link>
                  <button className="btn btn-primary" type="button" onClick={() => navigate(`/crear?plantilla=${template.id}&paleta=${palette}`)}>
                    Crear mi invitación
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
