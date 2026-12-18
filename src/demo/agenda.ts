// Agenda rows for the opening card. Derived from the seven scripts so the card
// and the scripts can never drift apart.
import { SCRIPTS } from "./scripts.ts";
import type { Scenario } from "../types";

export interface AgendaEntry {
  scriptId: Scenario;
  name: string;
  blurb: string;
}

export const AGENDA: AgendaEntry[] = SCRIPTS.map((s) => ({
  scriptId: s.id,
  name: s.name,
  blurb: s.blurb,
}));

/** How long the card holds the screen before the script starts, at 1×. */
export const AGENDA_MS = 5200;
