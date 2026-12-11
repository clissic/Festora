import { useState, type FormEvent } from 'react';
import type { Dietary } from '../lib/content';

const diets: { value: Dietary; label: string }[] = [
  { value: 'none', label: 'Sin restricciones' },
  { value: 'celiac', label: 'Celíaco/a — sin gluten' },
  { value: 'vegetarian', label: 'Vegetariano/a' },
  { value: 'vegan', label: 'Vegano/a' },
  { value: 'other', label: 'Otra restricción' },
];

export type RsvpDraft = {
  attendance: 'yes' | 'no';
  confirmedCount: number;
  contactName: string;
  guestDietary: Dietary | null;
  guestDietaryNote: string;
  guestAllergies: string;
  companions: { name: string; dietary: Dietary | null; dietaryNote: string; allergies: string }[];
  children: { name: string; dietary: Dietary | null; dietaryNote: string; allergies: string }[];
};

type Props = {
  slots: number;
  open: boolean;
  askDietary: boolean;
  askChildren: boolean;
  simulate?: boolean;
  onSubmit: (draft: RsvpDraft) => Promise<void>;
};

const emptyPerson = { name: '', dietary: null, dietaryNote: '', allergies: '' };

export function RsvpForm({ slots, open, askDietary, askChildren, simulate = false, onSubmit }: Props) {
  const [attendance, setAttendance] = useState<'yes' | 'no'>('yes');
  const [count, setCount] = useState(1);
  const [contactName, setContactName] = useState('');
  const [dietary, setDietary] = useState<Dietary>('none');
  const [note, setNote] = useState('');
  const [allergies, setAllergies] = useState('');
  const [companions, setCompanions] = useState([emptyPerson]);
  const [children, setChildren] = useState<typeof emptyPerson[]>([]);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);

  const adults = attendance === 'yes' ? count : 0;
  const companionRows = Math.max(0, adults - 1);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setMessage('');
    try {
      await onSubmit({
        attendance,
        confirmedCount: adults,
        contactName,
        guestDietary: askDietary ? dietary : null,
        guestDietaryNote: note,
        guestAllergies: allergies,
        companions: companions.slice(0, companionRows),
        children: askChildren ? children : [],
      });
      setMessage(simulate ? 'Así se vería la confirmación. No quedó guardada.' : 'Recibimos tu respuesta.');
    } catch {
      setMessage('No pudimos enviar la respuesta.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="rsvp-form" onSubmit={(event) => void submit(event)}>
      {simulate ? <p className="note">Estás simulando al invitado. Esta respuesta no se guarda.</p> : null}
      {open ? (
        <label>
          Tu nombre
          <input value={contactName} onChange={(event) => setContactName(event.target.value)} required />
        </label>
      ) : null}
      <fieldset>
        <legend>¿Venís?</legend>
        <label className="check">
          <input type="radio" name="asistencia" checked={attendance === 'yes'} onChange={() => setAttendance('yes')} /> Sí
        </label>
        <label className="check">
          <input type="radio" name="asistencia" checked={attendance === 'no'} onChange={() => setAttendance('no')} /> No puedo
        </label>
      </fieldset>
      {attendance === 'yes' ? (
        <>
          <label>
            Adultos
            <input
              type="number"
              min={1}
              max={slots}
              value={count}
              onChange={(event) => {
                const next = Number(event.target.value);
                setCount(next);
                setCompanions(Array.from({ length: Math.max(0, next - 1) }, (_, index) => companions[index] ?? { ...emptyPerson }));
              }}
            />
          </label>
          {companions.slice(0, companionRows).map((person, index) => (
            <label key={index}>
              Acompañante {index + 1}
              <input
                value={person.name}
                onChange={(event) => {
                  const next = [...companions];
                  next[index] = { ...person, name: event.target.value };
                  setCompanions(next);
                }}
                required
              />
            </label>
          ))}
          {askDietary ? (
            <>
              <label>
                Alimentación
                <select value={dietary} onChange={(event) => setDietary(event.target.value as Dietary)}>
                  {diets.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Alergias
                <input value={allergies} onChange={(event) => setAllergies(event.target.value)} />
              </label>
              <label>
                Aclaración
                <input value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
            </>
          ) : null}
          {askChildren ? (
            <div>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setChildren([...children, { ...emptyPerson }])}>
                Agregar un niño
              </button>
              {children.map((child, index) => (
                <label key={index}>
                  Niño {index + 1}
                  <input
                    value={child.name}
                    onChange={(event) => {
                      const next = [...children];
                      next[index] = { ...child, name: event.target.value };
                      setChildren(next);
                    }}
                    required
                  />
                </label>
              ))}
            </div>
          ) : null}
        </>
      ) : null}
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? 'Enviando…' : simulate ? 'Probar envío' : 'Confirmar'}
      </button>
      {message ? <p className="save-state">{message}</p> : null}
    </form>
  );
}
