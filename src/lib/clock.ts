let override: number | null = null;

export function now(): Date {
  return override === null ? new Date() : new Date(override);
}

export function setNowForTests(date: Date | null): void {
  override = date ? date.getTime() : null;
}
