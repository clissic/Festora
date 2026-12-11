import { hashPassword } from './auth';
import { SettingsModel, UserModel } from './models';

export const DEFAULT_LIMITS = {
  priceCents: 2500,
  currency: 'USD',
  maxPhotoBytes: 8 * 1024 * 1024,
  maxVideoBytes: 80 * 1024 * 1024,
  maxAudioBytes: 12 * 1024 * 1024,
  albumMaxBytes: 500 * 1024 * 1024,
  recipient: 'festora-comercial',
  disabledTemplateIds: [] as string[],
};

export async function ensurePlatform(): Promise<void> {
  const current = await SettingsModel.findOne({ key: 'default' });
  if (!current) await SettingsModel.create({ key: 'default', ...DEFAULT_LIMITS });
  const email = process.env.PLATFORM_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.PLATFORM_ADMIN_PASSWORD ?? '';
  if (!email || password.length < 8) return;
  const passwordHash = await hashPassword(password);
  await UserModel.updateOne(
    { email },
    { email, passwordHash, name: 'Administración Festora', role: 'platform_admin', eventIds: [] },
    { upsert: true },
  );
}

export async function getSettings() {
  return (await SettingsModel.findOne({ key: 'default' })) ?? SettingsModel.create({ key: 'default', ...DEFAULT_LIMITS });
}
