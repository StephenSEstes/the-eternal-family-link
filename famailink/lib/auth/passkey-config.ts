import "server-only";

export function pilotConfig() {
  const personId = process.env.FAMAILINK_PASSKEY_PERSON_ID?.trim();
  const origin = process.env.FAMAILINK_PASSKEY_ORIGIN?.trim();
  if (!personId || !origin) return null;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin) return null;
    return { personId, origin, rpID: url.hostname };
  } catch {
    return null;
  }
}

export function inPasskeyPilot(personId: string) {
  return pilotConfig()?.personId === personId;
}
