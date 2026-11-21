import { NextResponse } from "next/server";
import { providers } from "@/lib/integrations";

export const dynamic = "force-dynamic";

export async function GET() {
  const integrations = providers.map((provider) => {
    const missing = provider.env.filter((name) => !process.env[name]);
    return {
      key: provider.key,
      name: provider.name,
      kind: provider.kind,
      mode: provider.mode,
      configured: provider.env.length > 0 && missing.length === 0,
      requiredVariables: provider.env,
      missingVariables: missing,
      note: provider.note,
    };
  });
  return NextResponse.json(
    { integrations, checkedAt: new Date().toISOString() },
    {
      headers: { "Cache-Control": "no-store" },
    },
  );
}
