import type { Dispatch, RefObject, SetStateAction } from "react";

export type Opportunity = {
  id: string;
  title: string;
  kind: string;
  source: string;
  when: string;
  score: number | null;
  comments: string;
  signal: string;
  status: string;
  account: string;
  icon: string;
  a: string;
  b: string;
  c: string;
  d: string;
};

export type Section =
  | "Overview"
  | "Radar"
  | "Solicitudes"
  | "Creative studio"
  | "Clips"
  | "Biblioteca"
  | "Publicaciones"
  | "Cuentas"
  | "Integraciones";

export type DashboardPageProps = {
  items: Opportunity[];
  filtered: Opportunity[];
  current: Opportunity;
  go: Dispatch<SetStateAction<Section>>;
  notify: (message: string) => void;
  addOpportunity: () => void;
  editOpportunity: (item: Opportunity) => void;
  inputRef: RefObject<HTMLInputElement>;
  file: File | null;
  onFile: (file?: File) => void;
  filter: string;
  setFilter: Dispatch<SetStateAction<string>>;
  selected: string;
  setSelected: Dispatch<SetStateAction<string>>;
  integrationStatus: Record<string, boolean>;
};
