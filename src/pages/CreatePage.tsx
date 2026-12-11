import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Layout } from '../components/Layout';
import { api } from '../lib/http';
import { isPaletteId } from '../lib/palettes';
import { TEMPLATES, categoryLabel, getTemplate, isTemplateId } from '../lib/templates';

export function CreatePage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get('plantilla') ?? '';
  const palette = params.get('paleta') ?? '';
  const [templateId, setTemplateId] = useState(isTemplateId(requested) ? requested : 'toscana');
  const [error, setError] = useState('');
  const template = getTemplate(templateId);

  async function create() {
    setError('');
    try {
      const data = await api<{ id: string }>('/api/events', {
        method: 'POST',
        body: JSON.stringify({ templateId, paletteId: isPaletteId(palette) ? palette : template?.palette }),
      });
      navigate(`/editor/${data.id}`);
    } catch {
      setError('No pudimos crear el borrador.');
    }
  }

  return (
    <Layout>
      <div className="page" style={{ maxWidth: 640 }}>
        <h1>Crear mi invitación</h1>
        <p>Podés probar sin cuenta. Para seguir en otro dispositivo, te vamos a pedir que te identifiques.</p>
        <label>
          Diseño
          <select value={templateId} onChange={(event) => { if (isTemplateId(event.target.value)) setTemplateId(event.target.value); }}>
            {TEMPLATES.map((item) => (
              <option key={item.id} value={item.id}>
                {String(item.n).padStart(2, '0')} {item.name} · {categoryLabel(item.category)}
              </option>
            ))}
          </select>
        </label>
        {error ? <p className="banner">{error}</p> : null}
        <button className="btn btn-primary" type="button" onClick={() => void create()}>Empezar el borrador</button>
      </div>
    </Layout>
  );
}
