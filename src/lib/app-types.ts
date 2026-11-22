import type { ContentCategory } from "@/lib/content-opportunities";
import type { SocialAccountConfig } from "@/lib/firebase-schema";

export type AppSection = "Dashboard" | "Secciones" | "Estadísticas" | "Profile";

export type FlowAccount = {
  id?: string;
  slot?: number;
  name: string;
  email: string;
  assignedSection?: ContentCategory;
};

export type UserSettings = {
  userId: string;
  displayName: string;
  workspaceName: string;
  email: string;
  flowAccounts: FlowAccount[];
  socialAccounts: SocialAccountConfig[];
  createdAt?: string;
  updatedAt?: string;
};
