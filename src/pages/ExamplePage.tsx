import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { InvitationView } from '../components/InvitationView';
import { Layout } from '../components/Layout';
import { exampleForTemplate } from '../lib/examples';
import { PALETTES, isPaletteId, type PaletteId } from '../lib/palettes';
import { getTemplate } from '../lib/templates';

export function ExamplePage() {
  const { templateId = '' } = useParams();
  const [params] = useSearchParams();
  const template = getTemplate(templateId);
  const initial = params.get('paleta');
  const [palette, setPalette] = useState<PaletteId>(initial && isPaletteId(initial) ? initial : template?.palette ?? 'oliva');
  if (!template) {
    return (
      <Layout>
        <div className="page"><p>Ese diseño no está en el catálogo.</p></div>
      </Layout>
    );
  }
  const example = exampleForTemplate(template.id);
  return (
    <Layout>
      <div className="page">
        <p><Link to="/catalogo">Catálogo</Link></p>
        <h1>{template.name}</h1>
        <p>Ejemplo con datos ficticios. No es la invitación de nadie.</p>
        <div className="palette-row">
          {PALETTES.map((item) => (
            <button key={item.id} type="button" className={`chip ${palette === item.id ? 'active' : ''}`} onClick={() => setPalette(item.id)}>
              {item.name}
            </button>
          ))}
        </div>
        <InvitationView
          templateId={template.id}
          paletteId={palette}
          eventType={example.type}
          coverMode={example.coverMode}
          content={example.content}
          mode="preview"
          onRsvp={async () => undefined}
        />
        <div className="actions">
          <Link className="btn btn-primary" to={`/crear?plantilla=${template.id}&paleta=${palette}`}>Crear mi invitación</Link>
          <Link className="btn btn-outline-primary" to="/contacto">Pedir un diseño a medida</Link>
        </div>
      </div>
    </Layout>
  );
}
