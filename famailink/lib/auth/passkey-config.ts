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

export function invitationConfig() {
  const pilot=pilotConfig();
  const [coordinator,contactHash,extra]=(process.env.FAMAILINK_PILOT_CONTACTS || "").trim().split(":");
  if (!pilot || !coordinator || coordinator===pilot.personId || !/^[a-f0-9]{64}$/.test(contactHash) || extra!==undefined) return null;
  return {...pilot,coordinator,contactHash};
}
