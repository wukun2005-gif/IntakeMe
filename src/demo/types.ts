// Demo beat model. Ported from the mailAutopilotForFS one-click demo
// (src/demo/types.ts) so the two prototypes share one director/caption/voice
// architecture. Beats drive the real IntakeMe store and real DOM controls;
// cursor beats move the fake pointer and click the actual button.
import type { Scenario, ScreenId } from "../types";

/** The six phases of the listening-led conversation in Feature 2. */
export type ConvPhase = "connect" | "invite" | "respond" | "clarify" | "check" | "close";

export type BeatAction =
  /**
   * Advance the six-phase rail. The rail is a view of where the conversation
   * is; the caption says what the system does at that phase.
   */
  | { t: "phase"; value: ConvPhase }
  /**
   * Narration beat. `focus` is the data-demo id the caption is about: the fake
   * cursor points at it and the element itself is marked with `data-hl`
   * (styled in index.css), so a caption that names a detail is findable
   * without moving or resizing the page. `point` picks the corner the pointer
   * tip touches instead of the default top-centre pose.
   */
  | { t: "tooltip"; key: string; ms?: number; focus?: string; point?: "tl" | "tr" | "bl" | "br"; behavior?: string }
  /**
   * Light up one row of the Feature 2 behavior panel without adding a new
   * narration caption (the panel carries its own short explanation on screen).
   */
  | { t: "fwbehavior"; value: string }
  /** Reveal up to turn N of the live consult (1-based; 0 hides it). */
  | { t: "turn"; value: number }
  | { t: "cursor"; target: string; click?: boolean; type?: string; wait?: number; optional?: boolean }
  /**
   * Conversational-voice beat. Clicks the step's "Answer by voice" control so
   * the patient phrase is spoken and streamed back as live STT, one character
   * at a time, before submitting. The AI prompt playback is skipped in demos.
   * `answer` overrides the clip/sample when the scripted reply must select a
   * specific branch (e.g. language = Español, subscriberSame = different).
   */
  | {
      t: "voice";
      stepId: string;
      answer?: { spoken: string; recognized: string; submit: string | string[] };
      streamWait?: number;
    }
  /** Reset that scenario's demo session and open its patient/consent screen. */
  | { t: "open"; scenario: Scenario }
  | { t: "goto"; screen: ScreenId; sessionId?: string }
  | { t: "wait"; ms: number; real?: boolean };

export interface Beat {
  id: string;
  chapter: string;
  action: BeatAction;
}

export interface DemoScript {
  id: Scenario;
  /** Short title shown in the agenda card and playback bar. */
  name: string;
  /** One-line description for the agenda card. */
  blurb: string;
  beats: Beat[];
}
