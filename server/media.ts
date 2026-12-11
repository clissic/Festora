import { randomBytes } from 'node:crypto';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import sharp from 'sharp';

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 80 * 1024 * 1024 },
});

export function eventMediaDir(eventId: string): string {
  return path.resolve('data', 'media', eventId);
}

export async function savePhoto(eventId: string, buffer: Buffer): Promise<{ name: string; thumb: string; size: number }> {
  const name = `${randomBytes(16).toString('hex')}.webp`;
  const thumb = `${randomBytes(16).toString('hex')}-thumb.webp`;
  const dir = eventMediaDir(eventId);
  await mkdir(dir, { recursive: true });
  const image = sharp(buffer).rotate();
  await image.clone().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(dir, name));
  await image.clone().resize({ width: 640, height: 640, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(path.join(dir, thumb));
  const info = await stat(path.join(dir, name));
  return { name, thumb, size: info.size };
}

const audioExt: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

const videoExt: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

export function extensionFor(mime: string, table: Record<string, string>): string | null {
  return table[mime] ?? null;
}

export async function saveBuffer(eventId: string, buffer: Buffer, extension: string): Promise<{ name: string; size: number }> {
  const name = `${randomBytes(16).toString('hex')}.${extension}`;
  const dir = eventMediaDir(eventId);
  await mkdir(dir, { recursive: true });
  const target = path.join(dir, name);
  await writeFile(target, buffer);
  const info = await stat(target);
  return { name, size: info.size };
}

export function audioExtension(mime: string): string | null {
  return extensionFor(mime, audioExt);
}

export function videoExtension(mime: string): string | null {
  return extensionFor(mime, videoExt);
}

export function imageMime(mime: string): boolean {
  return mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp';
}

export async function removeStored(eventId: string, name: string | null | undefined) {
  if (!name || !/^[\w.-]+$/.test(name)) return;
  await rm(path.join(eventMediaDir(eventId), name), { force: true });
}

export function safeMediaPath(eventId: string, name: string): string | null {
  if (!/^[a-f0-9]{32}[\w.-]*$/i.test(name)) return null;
  const root = eventMediaDir(eventId);
  const target = path.resolve(root, name);
  const relative = path.relative(root, target);
  if (relative.startsWith('..') || path.isAbsolute(relative)) return null;
  return target;
}
