import { NextRequest, NextResponse } from "next/server";
import {
  MADRID_TIMEZONE,
  madridDateKey,
  madridHour,
  type ContentLanguage,
  type ContentOpportunity,
} from "@/lib/content-opportunities";
import {
  isServerFirestoreConfigured,
  readDailyRadarFromServerFirestore,
  writeDailyRadarToServerFirestore,
} from "@/lib/firebase-admin-rest";
import { LOCAL_GUEST_UID, normalizeUserId } from "@/lib/firebase-schema";
import {
  runDailyScienceRadar,
  type DailyRadarDocument,
} from "@/lib/science-radar";

export const dynamic = "force-dynamic";

function getMadridTimestampSummary(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("es-ES", {
    timeZone: MADRID_TIMEZONE,
    dateStyle: "short",
    timeStyle: "medium",
  });
  return {
    dateKey: madridDateKey(now),
    hour: madridHour(now),
    formatted: formatter.format(now),
    utcIso: now.toISOString(),
  };
}

function getSchedulerConfigurationStatus() {
  const cronSecretConfigured = Boolean(process.env.CRON_SECRET?.trim());
  const rawUids = process.env.RADAR_TARGET_UIDS?.trim() ?? "";
  const targetUids = rawUids
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const serverFirestoreReady = isServerFirestoreConfigured();

  const missingSteps: string[] = [];
  if (!cronSecretConfigured) {
    missingSteps.push(
      "Configurar CRON_SECRET en .env.local y en Vercel → Settings → Environment Variables para autenticar llamadas automáticas.",
    );
  }
  if (targetUids.length === 0) {
    missingSteps.push(
      "Configurar RADAR_TARGET_UIDS (lista de Firebase Auth UIDs separados por coma) en variables de entorno para ejecuciones desatendidas sin sesión de navegador.",
    );
  }
  if (!serverFirestoreReady) {
    missingSteps.push(
      "Configurar FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL y FIREBASE_PRIVATE_KEY en el servidor.",
    );
  }

  return {
    timezone: MADRID_TIMEZONE,
    targetSchedule: "09:00 Europe/Madrid (CET UTC+1 / CEST UTC+2)",
    cronSecretConfigured,
    targetUidsConfigured: targetUids.length > 0,
    targetUids,
    serverFirestoreReady,
    fullyAutomatedReady: cronSecretConfigured && targetUids.length > 0 && serverFirestoreReady,
    missingSteps,
  };
}

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  const authHeader = request.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;
  const querySecret = request.nextUrl.searchParams.get("secret");
  return querySecret === secret;
}

export async function GET(request: NextRequest) {
  const madridNow = getMadridTimestampSummary();
  const schedulerStatus = getSchedulerConfigurationStatus();
  const isScheduled = request.nextUrl.searchParams.get("scheduled") === "1";
  const force = request.nextUrl.searchParams.get("force") === "1";

  if (isScheduled && !isAuthorizedCronRequest(request)) {
    return NextResponse.json(
      {
        ok: false,
        error: "No autorizado: falta cabecera Authorization: Bearer <CRON_SECRET> válida.",
        schedulerStatus,
      },
      { status: 401 },
    );
  }

  // DST-safe 09:00 Europe/Madrid guard for scheduled triggers
  if (isScheduled && !force && madridNow.hour !== 9) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: `Guardia horaria Europe/Madrid: la tarea programada solo ejecuta el lote a las 09:00 Europe/Madrid (hora actual en Madrid: ${String(madridNow.hour).padStart(2, "0")}:00).`,
      madridNow,
      schedulerStatus,
    });
  }

  const queryUid = request.nextUrl.searchParams.get("userId")?.trim();
  const dateKeyParam = request.nextUrl.searchParams.get("dateKey")?.trim() || madridNow.dateKey;
  const targetUids = queryUid
    ? [normalizeUserId(queryUid)]
    : schedulerStatus.targetUids.length > 0
      ? schedulerStatus.targetUids.map((u) => normalizeUserId(u))
      : [LOCAL_GUEST_UID];

  const results = [];
  for (const uid of targetUids) {
    const existingServer =
      uid !== LOCAL_GUEST_UID && schedulerStatus.serverFirestoreReady
        ? await readDailyRadarFromServerFirestore(uid, dateKeyParam)
        : { ok: false, document: null };

    const runResult = await runDailyScienceRadar({
      userId: uid,
      dateKey: dateKeyParam,
      existingDoc: existingServer.document,
    });

    const firestoreWrite =
      uid !== LOCAL_GUEST_UID && schedulerStatus.serverFirestoreReady
        ? await writeDailyRadarToServerFirestore({
            userId: uid,
            document: runResult.document,
            scienceItems: runResult.scienceItems,
            observations: runResult.observations,
          })
        : {
            ok: false,
            writtenPaths: [],
            error:
              uid === LOCAL_GUEST_UID
                ? "Ejecución sin UID autenticado (modo local/demo): no se escribe en Firestore desde servidor."
                : "Credenciales de servidor Firestore no configuradas.",
          };

    results.push({
      userId: uid,
      dateKey: runResult.document.dateKey,
      status: runResult.document.status,
      languageStatus: runResult.document.languageStatus,
      savedIdeasCount: runResult.document.savedIdeasCount,
      firestoreSynced: firestoreWrite.ok,
      firestoreError: firestoreWrite.error ?? null,
      writtenPathsCount: firestoreWrite.writtenPaths.length,
      document: runResult.document,
      observations: runResult.observations,
    });
  }

  return NextResponse.json(
    {
      ok: true,
      skipped: false,
      madridNow,
      schedulerStatus,
      results,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      userId?: string;
      dateKey?: string;
      existingDoc?: DailyRadarDocument | null;
      existingItems?: ContentOpportunity[];
      simulateLanguageFailure?: ContentLanguage;
    };

    const madridNow = getMadridTimestampSummary();
    const schedulerStatus = getSchedulerConfigurationStatus();
    const uid = normalizeUserId(body.userId || LOCAL_GUEST_UID);
    const dateKey =
      body.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(body.dateKey)
        ? body.dateKey
        : madridNow.dateKey;

    let priorDoc = body.existingDoc ?? null;
    if (!priorDoc && uid !== LOCAL_GUEST_UID && schedulerStatus.serverFirestoreReady) {
      const serverRead = await readDailyRadarFromServerFirestore(uid, dateKey);
      if (serverRead.ok && serverRead.document) {
        priorDoc = serverRead.document;
      }
    }

    const runResult = await runDailyScienceRadar({
      userId: uid,
      dateKey,
      existingDoc: priorDoc,
      existingItems: body.existingItems,
      simulateLanguageFailure: body.simulateLanguageFailure,
    });

    const serverFirestoreWrite =
      uid !== LOCAL_GUEST_UID && schedulerStatus.serverFirestoreReady
        ? await writeDailyRadarToServerFirestore({
            userId: uid,
            document: runResult.document,
            scienceItems: runResult.scienceItems,
            observations: runResult.observations,
          })
        : {
            ok: false,
            writtenPaths: [],
            error:
              uid === LOCAL_GUEST_UID
                ? "Modo demo local: inicia sesión con Firebase Auth para persistir en Firestore."
                : "Firestore servidor no disponible.",
          };

    return NextResponse.json(
      {
        ok: true,
        madridNow,
        schedulerStatus,
        document: runResult.document,
        scienceItems: runResult.scienceItems,
        observations: runResult.observations,
        serverFirestoreSynced: serverFirestoreWrite.ok,
        serverFirestoreError: serverFirestoreWrite.error ?? null,
        writtenPaths: serverFirestoreWrite.writtenPaths,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Error ejecutando el radar científico.",
      },
      { status: 500 },
    );
  }
}
