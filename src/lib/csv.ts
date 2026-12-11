export type GuestImportRow = {
  name: string;
  slots: number;
  group: string;
  notes: string;
  line: number;
};

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (quoted) {
      if (char === '"') {
        if (line[index + 1] === '"') {
          current += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((line) => line.trim());
  if (lines.length === 0) return [];
  const headers = splitCsvLine(lines[0]).map((header) => header.toLowerCase());
  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((header, index) => {
      row[header] = cells[index] ?? '';
    });
    return row;
  });
}

export function toCsv(headers: string[], rows: string[][]): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const body = [headers, ...rows].map((row) => row.map((cell) => escape(cell)).join(',')).join('\r\n');
  return `\uFEFF${body}`;
}

function pick(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key] ?? row[key.toLowerCase()];
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

export function guestRowsFromRecords(records: Record<string, unknown>[]): { rows: GuestImportRow[]; errors: string[] } {
  const rows: GuestImportRow[] = [];
  const errors: string[] = [];
  records.forEach((record, index) => {
    const line = index + 2;
    const name = pick(record, ['nombre', 'name', 'Nombre']);
    const slotsRaw = pick(record, ['cupos', 'slots', 'Cupos']);
    const slots = Number(slotsRaw || '1');
    if (!name) {
      errors.push(`Fila ${line}: falta el nombre.`);
      return;
    }
    if (!Number.isInteger(slots) || slots < 1 || slots > 20) {
      errors.push(`Fila ${line}: los cupos tienen que ser un entero entre 1 y 20.`);
      return;
    }
    rows.push({
      name,
      slots,
      group: pick(record, ['grupo', 'group', 'Grupo']),
      notes: pick(record, ['observaciones', 'notes', 'Observaciones']),
      line,
    });
  });
  return { rows, errors };
}

export function duplicateNames(rows: { name: string }[], existing: string[]): string[] {
  const seen = new Set(existing.map((name) => name.trim().toLocaleLowerCase('es')));
  const duplicates = new Set<string>();
  for (const row of rows) {
    const key = row.name.trim().toLocaleLowerCase('es');
    if (seen.has(key)) duplicates.add(row.name.trim());
    seen.add(key);
  }
  return [...duplicates];
}
