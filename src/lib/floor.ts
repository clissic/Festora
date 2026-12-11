export type FloorShape = 'round' | 'square' | 'rect';
export type FloorSeatRole = 'guest' | 'companion' | 'child';
export type FloorObjectKind = 'bath' | 'dance' | 'stage';

export type FloorTable = {
  id: string;
  number: number;
  x: number;
  y: number;
  shape: FloorShape;
  seats: number;
  rotation: number;
};
export type FloorChair = {
  id: string;
  x: number;
  y: number;
  rotation: number;
  tableId: string | null;
  seatIndex: number | null;
  invitationId: string | null;
  role: FloorSeatRole | null;
  childIndex: number | null;
};
export type FloorWall = { id: string; x1: number; y1: number; x2: number; y2: number };
export type FloorOpening = {
  id: string;
  wallId: string;
  kind: 'door' | 'window';
  t: number;
  width: number;
  flip: boolean;
};
export type FloorObject = {
  id: string;
  kind: FloorObjectKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
};
export type FloorPlan = {
  tables: FloorTable[];
  chairs: FloorChair[];
  walls: FloorWall[];
  openings: FloorOpening[];
  objects: FloorObject[];
};

export function emptyFloor(): FloorPlan {
  return { tables: [], chairs: [], walls: [], openings: [], objects: [] };
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 80) : '';
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateFloor(input: unknown): { ok: true; value: FloorPlan } | { ok: false; message: string } {
  if (!isRecord(input)) return { ok: false, message: 'El plano no tiene el formato esperado.' };
  const tablesIn = Array.isArray(input.tables) ? input.tables.slice(0, 80) : [];
  const chairsIn = Array.isArray(input.chairs) ? input.chairs.slice(0, 400) : [];
  const wallsIn = Array.isArray(input.walls) ? input.walls.slice(0, 200) : [];
  const openingsIn = Array.isArray(input.openings) ? input.openings.slice(0, 200) : [];
  const objectsIn = Array.isArray(input.objects) ? input.objects.slice(0, 80) : [];
  const tables: FloorTable[] = [];
  const tableIds = new Set<string>();
  for (const item of tablesIn) {
    if (!isRecord(item)) return { ok: false, message: 'Hay una mesa incompleta.' };
    const id = text(item.id);
    const shape = item.shape === 'square' || item.shape === 'rect' || item.shape === 'round' ? item.shape : 'round';
    if (!id || tableIds.has(id)) return { ok: false, message: 'Cada mesa necesita un identificador propio.' };
    tableIds.add(id);
    tables.push({
      id,
      number: Math.max(1, Math.round(num(item.number, tables.length + 1))),
      x: num(item.x),
      y: num(item.y),
      shape,
      seats: Math.min(20, Math.max(0, Math.round(num(item.seats)))),
      rotation: num(item.rotation),
    });
  }
  const chairs: FloorChair[] = [];
  const seated = new Set<string>();
  for (const item of chairsIn) {
    if (!isRecord(item)) return { ok: false, message: 'Hay una silla incompleta.' };
    const id = text(item.id);
    if (!id) return { ok: false, message: 'Hay una silla sin identificador.' };
    const tableId = item.tableId === null || item.tableId === undefined || item.tableId === '' ? null : text(item.tableId);
    if (tableId && !tableIds.has(tableId)) return { ok: false, message: 'Una silla apunta a una mesa que no existe.' };
    const role = item.role === 'guest' || item.role === 'companion' || item.role === 'child' ? item.role : null;
    const invitationId = item.invitationId ? text(item.invitationId) : null;
    const childIndex = item.childIndex === null || item.childIndex === undefined ? null : Math.round(num(item.childIndex));
    if (invitationId && role) {
      const key = `${invitationId}:${role}:${childIndex ?? ''}`;
      if (seated.has(key)) return { ok: false, message: 'Una persona quedó sentada dos veces.' };
      seated.add(key);
    }
    chairs.push({
      id,
      x: num(item.x),
      y: num(item.y),
      rotation: num(item.rotation),
      tableId,
      seatIndex: item.seatIndex === null || item.seatIndex === undefined ? null : Math.round(num(item.seatIndex)),
      invitationId,
      role,
      childIndex,
    });
  }
  const walls: FloorWall[] = [];
  const wallIds = new Set<string>();
  for (const item of wallsIn) {
    if (!isRecord(item)) return { ok: false, message: 'Hay una pared incompleta.' };
    const id = text(item.id);
    if (!id) return { ok: false, message: 'Hay una pared sin identificador.' };
    wallIds.add(id);
    walls.push({ id, x1: num(item.x1), y1: num(item.y1), x2: num(item.x2), y2: num(item.y2) });
  }
  const openings: FloorOpening[] = [];
  for (const item of openingsIn) {
    if (!isRecord(item)) return { ok: false, message: 'Hay una abertura incompleta.' };
    const wallId = text(item.wallId);
    if (!wallIds.has(wallId)) return { ok: false, message: 'Una abertura apunta a una pared que no existe.' };
    const kind = item.kind === 'window' ? 'window' : 'door';
    openings.push({
      id: text(item.id) || crypto.randomUUID(),
      wallId,
      kind,
      t: Math.min(1, Math.max(0, num(item.t, 0.5))),
      width: Math.max(8, num(item.width, 40)),
      flip: Boolean(item.flip),
    });
  }
  const objects: FloorObject[] = [];
  for (const item of objectsIn) {
    if (!isRecord(item)) return { ok: false, message: 'Hay un objeto incompleto.' };
    const kind = item.kind === 'bath' || item.kind === 'dance' || item.kind === 'stage' ? item.kind : null;
    if (!kind) return { ok: false, message: 'Hay un objeto con un tipo desconocido.' };
    objects.push({
      id: text(item.id) || crypto.randomUUID(),
      kind,
      x: num(item.x),
      y: num(item.y),
      width: Math.max(10, num(item.width, 40)),
      height: Math.max(10, num(item.height, 40)),
      rotation: num(item.rotation),
    });
  }
  return { ok: true, value: { tables, chairs, walls, openings, objects } };
}
