export type ViralityInputs = {
  a: number | null;
  b: number | null;
  c: number | null;
  d: number | null;
};

// Null means unavailable. We do not substitute zero or invent a proxy for missing source data.
export function scoreVirality({ a, b, c, d }: ViralityInputs) {
  if (
    [a, b, c, d].some(
      (value) =>
        value === null ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > 1,
    )
  )
    return null;
  return Number((a! * b! * c! * d!).toFixed(4));
}

export function urgencyFor(score: number | null) {
  if (score === null) return { label: "Datos incompletos", tone: "unknown" };
  if (score >= 0.22) return { label: "Emergencia", tone: "urgent" };
  if (score >= 0.1) return { label: "Alta", tone: "high" };
  if (score >= 0.04) return { label: "Oportunidad", tone: "medium" };
  return { label: "En observación", tone: "low" };
}
