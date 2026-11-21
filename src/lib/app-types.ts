export type AppSection = "Dashboard" | "Secciones" | "Estadísticas" | "Profile";
export type FlowAccount = { id?: string; slot?: number; name: string; email: string };
export type UserSettings = { displayName: string; flowAccounts: FlowAccount[] };
