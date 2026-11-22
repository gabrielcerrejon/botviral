import { createSign } from "node:crypto";
import type { ContentOpportunity } from "@/lib/content-opportunities";
import type { SourceRecord } from "@/lib/provider-contracts";
import type { DailyRadarDocument } from "@/lib/science-radar";

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) {
    return { nullValue: null };
  }
  if (typeof val === "boolean") {
    return { booleanValue: val };
  }
  if (typeof val === "number") {
    if (!Number.isFinite(val)) return { nullValue: null };
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
  if (typeof val === "string") {
    return { stringValue: val };
  }
  if (Array.isArray(val)) {
    return {
      arrayValue: {
        values: val.map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return null;
  if ("nullValue" in val) return null;
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("stringValue" in val) return val.stringValue;
  if ("arrayValue" in val) {
    return (val.arrayValue.values ?? []).map((v) => fromFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields ?? {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function toFirestoreDocumentFields(obj: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  return fields;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export function isServerFirestoreConfigured(): boolean {
  return Boolean(
    (process.env.FIREBASE_PROJECT_ID?.trim() || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim()) &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim(),
  );
}

async function getServiceAccountAccessToken(): Promise<string | null> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (!clientEmail || !rawPrivateKey) return null;

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const nowSec = Math.floor(Date.now() / 1000);

  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      iss: clientEmail,
      sub: clientEmail,
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
      scope: "https://www.googleapis.com/auth/datastore",
    }),
  ).toString("base64url");

  const unsigned = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsigned);
  const signature = signer.sign(privateKey, "base64url");
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) return null;

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return data.access_token;
}

function getProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    ""
  );
}

export async function readDailyRadarFromServerFirestore(
  userId: string,
  dateKey: string,
): Promise<{
  ok: boolean;
  document: DailyRadarDocument | null;
  error?: string;
}> {
  const projectId = getProjectId();
  if (!projectId || !isServerFirestoreConfigured()) {
    return {
      ok: false,
      document: null,
      error: "Credenciales de servidor Firebase (FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY) no configuradas.",
    };
  }

  try {
    const token = await getServiceAccountAccessToken();
    if (!token) {
      return {
        ok: false,
        document: null,
        error: "No se pudo obtener token OAuth2 con la cuenta de servicio de Firebase.",
      };
    }

    const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents`;
    const docUrl = `${baseUrl}/users/${encodeURIComponent(userId)}/dailyOpportunities/${encodeURIComponent(dateKey)}`;
    const res = await fetch(docUrl, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(8000),
    });

    if (res.status === 404) {
      const errBody = await res.text();
      if (errBody.includes("database (default) does not exist")) {
        return {
          ok: false,
          document: null,
          error: `La base de datos Firestore (default) aún no está creada en el proyecto "${projectId}".`,
        };
      }
      return { ok: true, document: null };
    }

    if (!res.ok) {
      return {
        ok: false,
        document: null,
        error: `Firestore REST GET devolvió HTTP ${res.status}.`,
      };
    }

    const json = (await res.json()) as { fields?: Record<string, FirestoreValue> };
    const parsed = fromFirestoreValue({ mapValue: { fields: json.fields } }) as DailyRadarDocument | null;
    return { ok: true, document: parsed };
  } catch (error) {
    return {
      ok: false,
      document: null,
      error: error instanceof Error ? error.message : "Error de red leyendo Firestore en servidor.",
    };
  }
}

export async function writeDailyRadarToServerFirestore(params: {
  userId: string;
  document: DailyRadarDocument;
  scienceItems: ContentOpportunity[];
  observations: SourceRecord[];
}): Promise<{
  ok: boolean;
  writtenPaths: string[];
  error?: string;
}> {
  const projectId = getProjectId();
  if (!projectId || !isServerFirestoreConfigured()) {
    return {
      ok: false,
      writtenPaths: [],
      error: "Credenciales de servidor Firebase no configuradas.",
    };
  }

  try {
    const token = await getServiceAccountAccessToken();
    if (!token) {
      return {
        ok: false,
        writtenPaths: [],
        error: "No se pudo obtener token OAuth2 de cuenta de servicio.",
      };
    }

    const { userId, document, scienceItems, observations } = params;
    const dateKey = document.dateKey;
    const dbRoot = `projects/${projectId}/databases/(default)/documents`;
    const commitUrl = `https://firestore.googleapis.com/v1/${dbRoot}:commit`;

    const writes: Array<{
      update: {
        name: string;
        fields: Record<string, FirestoreValue>;
      };
    }> = [];

    const writtenPaths: string[] = [];

    // 1. Daily document: users/{uid}/dailyOpportunities/{YYYY-MM-DD}
    const dailyRelativePath = `users/${userId}/dailyOpportunities/${dateKey}`;
    writes.push({
      update: {
        name: `${dbRoot}/${dailyRelativePath}`,
        fields: toFirestoreDocumentFields(document as unknown as Record<string, unknown>),
      },
    });
    writtenPaths.push(dailyRelativePath);

    // 2. Subcollection items: users/{uid}/dailyOpportunities/{YYYY-MM-DD}/items/{science-es-01}
    for (const item of scienceItems) {
      const itemRelativePath = `users/${userId}/dailyOpportunities/${dateKey}/items/${item.id}`;
      writes.push({
        update: {
          name: `${dbRoot}/${itemRelativePath}`,
          fields: toFirestoreDocumentFields({
            ...item,
            userId,
            updatedAt: document.updatedAt,
          } as unknown as Record<string, unknown>),
        },
      });
      writtenPaths.push(itemRelativePath);
    }

    // 3. Subcollection observations: users/{uid}/dailyOpportunities/{YYYY-MM-DD}/observations/{obsId}
    observations.forEach((obs, idx) => {
      const obsId = `obs-${obs.platform}-${String(idx + 1).padStart(2, "0")}`;
      const obsRelativePath = `users/${userId}/dailyOpportunities/${dateKey}/observations/${obsId}`;
      writes.push({
        update: {
          name: `${dbRoot}/${obsRelativePath}`,
          fields: toFirestoreDocumentFields({
            id: obsId,
            userId,
            dateKey,
            ...obs,
          } as unknown as Record<string, unknown>),
        },
      });
      writtenPaths.push(obsRelativePath);
    });

    const res = await fetch(commitUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ writes }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        writtenPaths: [],
        error: errText.includes("database (default) does not exist")
          ? `La base de datos Firestore (default) aún no existe en "${projectId}". Créala en Firebase Console → Firestore Database.`
          : `Firestore REST commit devolvió HTTP ${res.status}: ${errText.slice(0, 220)}`,
      };
    }

    return {
      ok: true,
      writtenPaths,
    };
  } catch (error) {
    return {
      ok: false,
      writtenPaths: [],
      error: error instanceof Error ? error.message : "Error escribiendo en Firestore desde el servidor.",
    };
  }
}
