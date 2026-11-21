import type { FlowAccount } from "@/lib/app-types";
import type { ContentCategory } from "@/lib/content-opportunities";

export const FLOW_DASHBOARD_BASE_URL = "https://flow.google.com/";
export const FLOW_ACCOUNT_SLOTS = 3;

const defaultSectionOrder: ContentCategory[] = ["Personal", "Ciencia", "Videojuegos"];

export const defaultFlowAccounts: FlowAccount[] = [
  { id: "flow-1", slot: 0, name: "Cuenta Google 1", email: "", assignedSection: "Personal" },
  { id: "flow-2", slot: 1, name: "Cuenta Google 2", email: "", assignedSection: "Ciencia" },
  { id: "flow-3", slot: 2, name: "Cuenta Google 3", email: "", assignedSection: "Videojuegos" },
];

/** Normalizes a Google account email for consistent comparison and URL routing. */
export function normalizeFlowEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Returns unique normalized emails that appear in more than one Flow account slot. */
export function findDuplicateFlowEmails(accounts: FlowAccount[]): string[] {
  const counts = new Map<string, number>();
  for (const account of accounts) {
    const normalized = normalizeFlowEmail(account.email ?? "");
    if (!normalized) continue;
    counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .filter(([, count]) => count > 1)
    .map(([email]) => email);
}

/** Normalizes the fixed three Flow account slots and clears duplicate emails on later slots. */
export function normalizeFlowAccounts(input?: Partial<FlowAccount>[]): FlowAccount[] {
  const seenEmails = new Set<string>();
  return Array.from({ length: FLOW_ACCOUNT_SLOTS }, (_, index) => {
    const fallback = defaultFlowAccounts[index];
    const source = input?.[index];
    const name = source?.name?.trim() || fallback.name;
    const assignedSection =
      source?.assignedSection && defaultSectionOrder.includes(source.assignedSection)
        ? source.assignedSection
        : fallback.assignedSection;
    let email = normalizeFlowEmail(source?.email ?? "");
    if (email) {
      if (seenEmails.has(email)) {
        email = "";
      } else {
        seenEmails.add(email);
      }
    }
    return {
      id: `flow-${index + 1}`,
      slot: index,
      name,
      email,
      assignedSection,
    };
  });
}

/** Builds a dedicated Google Flow dashboard URL bound to the given account or browser slot. */
export function getFlowDashboardUrl(account: FlowAccount, index: number): string {
  const email = normalizeFlowEmail(account.email ?? "");
  if (email) {
    const target = `${FLOW_DASHBOARD_BASE_URL}?authuser=${encodeURIComponent(email)}`;
    return `https://accounts.google.com/AccountChooser?Email=${encodeURIComponent(email)}&continue=${encodeURIComponent(target)}`;
  }
  return `${FLOW_DASHBOARD_BASE_URL}?authuser=${index}`;
}

/** Formats consistent dashboard labels and tooltips for a Flow account slot. */
export function getFlowAccountDisplay(account: FlowAccount, index: number) {
  const defaultName = defaultFlowAccounts[index]?.name ?? `Cuenta Google ${index + 1}`;
  const label = account.name.trim() || defaultName;
  const email = normalizeFlowEmail(account.email ?? "");
  const isCustomName = label.toLowerCase() !== defaultName.toLowerCase();

  return {
    slotBadge: String(index + 1).padStart(2, "0"),
    title: isCustomName ? `Flow · ${label}` : "Google Flow",
    subtitle: email || `${label} · Asocia correo en Profile`,
    tooltip: email
      ? `${label} (${email})`
      : `${label} · Sesión Google #${index + 1} (authuser=${index})`,
  };
}
