import "server-only";
import type { WebAuthnCredential } from "@simplewebauthn/server";
import oracledb from "oracledb";
import { withConnection } from "@/lib/oci/client";
import { inPasskeyPilot } from "./passkey-config";
import type { FamailinkSession } from "./session";
import type { Connection } from "@/lib/family/network.server";

type StoredKey = {
  CREDENTIAL_ID: string;
  USER_HANDLE: string;
  PUBLIC_KEY_B64: string;
  SIGN_COUNT: number;
  ACCOUNT_VERSION: string;
};

export async function readPasskey(personId: string): Promise<StoredKey | null> {
  return withConnection(async db => {
    const result = await db.execute(
      `SELECT credential_id, user_handle, public_key_b64, sign_count, account_version
       FROM famailink_passkeys WHERE person_id=:personId`,
      {personId}, {outFormat:oracledb.OUT_FORMAT_OBJECT},
    );
    return result.rows?.[0] ?? null;
  });
}

export async function credentialOwner(id:unknown) {
  if(typeof id!=="string" || !id || id.length>1400) throw Error("unknown_credential");
  return withConnection(async db=>{
    const result=await db.execute("SELECT person_id FROM famailink_passkeys WHERE credential_id=:keyId",
      {keyId:id},{outFormat:oracledb.OUT_FORMAT_OBJECT});
    const owner=result.rows?.[0]?.PERSON_ID;
    if(!owner || !inPasskeyPilot(owner)) throw Error("unknown_credential");
    return String(owner);
  });
}

export async function activePasskey(session: FamailinkSession) {
  if (!inPasskeyPilot(session.personId)) return false;
  const key = await readPasskey(session.personId);
  return key?.CREDENTIAL_ID === session.passkeyId && key?.ACCOUNT_VERSION === session.credentialVersion;
}

export async function pilotIdentity(personId: string) {
  return withConnection(async db => {
    const result = await db.execute(
      "SELECT username, user_email FROM user_access WHERE person_id=:personId",
      {personId}, {outFormat:oracledb.OUT_FORMAT_OBJECT},
    );
    if (result.rows?.length !== 1) throw new Error("account_unavailable");
    const user = result.rows[0];
    return {personId,username:String(user.USERNAME ?? "").trim(),userEmail:String(user.USER_EMAIL ?? "").trim()};
  });
}

type Change =
  | { kind: "enroll"; credential: WebAuthnCredential; handle: string }
  | { kind: "login"; id: string; previous: number; next: number };

export async function insertFirstKey(db: Connection, session: FamailinkSession,
  credential: WebAuthnCredential, handle: string, stamp: string) {
  await db.execute(
    `INSERT INTO famailink_passkeys
     (person_id,credential_id,user_handle,public_key_b64,sign_count,account_version,created_at)
     VALUES (:personId,:keyId,:userHandle,:publicData,:signCount,:versionTag,:stamp)`,
    {personId:session.personId,versionTag:session.credentialVersion,keyId:credential.id,userHandle:handle,
      publicData:Buffer.from(credential.publicKey).toString("base64url"),signCount:credential.counter,stamp},
  );
}

export async function saveVerified(
  session: FamailinkSession, challenge: string, expires: number, change: Change,
) {
  return withConnection(async db => {
    try {
      const now = new Date().toISOString();
      if (expires <= Date.now() || !inPasskeyPilot(session.personId)) throw new Error("invalid_ceremony");
      // The unique insert and the write must succeed together, across all instances.
      await db.execute("DELETE FROM famailink_passkey_receipts WHERE expires_at <= :stamp", {stamp:now});
      await db.execute(
        "INSERT INTO famailink_passkey_receipts (challenge,expires_at) VALUES (:nonce,:expiry)",
        {nonce:challenge,expiry:new Date(expires).toISOString()},
      );
      const account = {personId:session.personId,versionTag:session.credentialVersion};
      if (change.kind === "enroll") {
        const {credential,handle} = change;
        // A password change invalidates the old key. A current key requires explicit removal.
        await db.execute("DELETE FROM famailink_passkeys WHERE person_id=:personId AND account_version<>:versionTag",account);
        await insertFirstKey(db,session,credential,handle,now);
      } else {
        const updated = await db.execute(
          `UPDATE famailink_passkeys SET sign_count=:newCount
           WHERE person_id=:personId AND credential_id=:keyId AND account_version=:versionTag AND sign_count=:oldCount`,
          {...account,keyId:change.id,oldCount:change.previous,newCount:change.next},
        );
        if (updated.rowsAffected !== 1) throw new Error("credential_changed");
      }
      await db.commit();
    } catch (error) {
      await db.rollback();
      throw error;
    }
  });
}

export async function removePasskey(session: FamailinkSession) {
  await withConnection(async db => {
    await db.execute(
      "DELETE FROM famailink_passkeys WHERE person_id=:personId AND account_version=:versionTag",
      {personId:session.personId,versionTag:session.credentialVersion},
    );
    await db.commit();
  });
}
