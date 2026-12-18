import type { ConvPhase } from "./types.ts";
// Reactive state for the one-click demo. Ported from mailAutopilotForFS
// (src/demo/demoStore.ts): playback status, beat/chapter progress, fake-cursor
// pose, caption, highlight and failures.
import { create } from "zustand";

export type DemoStatus = "idle" | "playing" | "paused" | "done";

export interface DemoFailure {
  beatId: string;
  reason: string;
}

/** Text highlight for a caption beat: marks the element the caption names. */
export interface Highlight {
  id: string;
  rect: { x: number; y: number; w: number; h: number };
}

/** Scripted spoken answer for a voice beat, when the step's clip/sample would
 *  select a different option than the walkthrough's story needs. */
export interface VoiceAnswer {
  stepId: string;
  spoken: string;
  recognized: string;
  submit: string | string[];
}

interface DemoState {
  voiceAnswer: VoiceAnswer | null;
  /** Current phase of the listening-led conversation rail (Feature 2). */
  convPhase: ConvPhase | null;
  /** How many turns of the live consult are visible (0 = hidden). */
  convTurn: number;
  /** Behavior currently lit in the Feature 2 behavior panel. */
  fwBehavior: string | null;
  status: DemoStatus;
  scriptId: string | null;
  /** Script whose row is lit while the opening agenda card is up. */
  agendaScriptId: string | null;
  /** Progress of a chained "play all" run, or null for a single script. */
  queued: { index: number; total: number } | null;
  beatIndex: number;
  totalBeats: number;
  chapter: string;
  tooltip: string;
  cursor: { x: number; y: number };
  visible: boolean;
  clicking: boolean;
  speed: number;
  highlight: Highlight | null;
  failures: DemoFailure[];
  blocker: string | null;
  set: (p: Partial<DemoState>) => void;
  reset: () => void;
}

const INITIAL = {
  voiceAnswer: null as VoiceAnswer | null,
  convPhase: null as ConvPhase | null,
  convTurn: 0,
  fwBehavior: null as string | null,
  status: "idle" as DemoStatus,
  scriptId: null as string | null,
  agendaScriptId: null as string | null,
  queued: null as { index: number; total: number } | null,
  beatIndex: 0,
  totalBeats: 0,
  chapter: "",
  tooltip: "",
  cursor: { x: -100, y: -100 },
  visible: false,
  clicking: false,
  speed: 1,
  highlight: null as Highlight | null,
  failures: [] as DemoFailure[],
  blocker: null as string | null,
};

export const useDemoStore = create<DemoState>((set) => ({
  ...INITIAL,
  set: (p) => set(p),
  reset: () => set({ ...INITIAL }),
}));
