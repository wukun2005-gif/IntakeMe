// The clinical consult that plays out in walkthrough 2. Every question and
// answer is a transcript turn so it stays on screen after the answer is sent;
// the real intake step renders its answer controls inline at the end while that
// question is the active step.
export interface ConvoTurn {
  role: "ai" | "patient" | "system";
  /** Text shown for the turn. When `stepId` is set and this is omitted the
   *  step's own prompt is used, so the transcript always matches the form. */
  text?: string;
  /** Product event shown under the bubble. */
  note?: string;
  /** Real intake step this question belongs to (attaches the answer controls). */
  stepId?: string;
}

export interface PhaseMarker {
  /** 1-based turn the phase label appears before. */
  turn: number;
  phase: string;
}

export const PHASE_MARKERS: PhaseMarker[] = [
  { turn: 1, phase: "Connect" },
  { turn: 2, phase: "Invite" },
  { turn: 4, phase: "Respond" },
  { turn: 7, phase: "Clarify" },
  { turn: 27, phase: "Check" },
  { turn: 30, phase: "Close" },
];

export const CONVO_TURNS: ConvoTurn[] = [
  {
    role: "ai",
    text: "Hi James. Before we start, you can stop me any time, ask for a person, or tell me to slow down.",
  },
  {
    role: "ai",
    stepId: "chiefComplaint",
  },
  {
    role: "patient",
    text: "My chest feels tight when I climb the stairs. It's been about two weeks, and sometimes it spreads into my right arm. I think it's just my neck from sitting at a desk.",
  },
  {
    role: "ai",
    text: "Two weeks of tightness on the stairs, and it sometimes reaches your right arm. You think it's your neck. I've written that down as your guess. What makes you think so?",
  },
  {
    role: "patient",
    text: "I sit at a desk all day. I'm not sure, though. It's probably nothing.",
  },
  {
    role: "ai",
    text: "Fair enough. We'll stick to what you noticed. One question at a time.",
  },
  {
    role: "ai",
    stepId: "medications",
  },
  {
    role: "patient",
    text: "Lisinopril 10 mg. It's the blood pressure pill in this bottle.",
    note: "Photo read: lisinopril 10 mg",
  },
  {
    role: "ai",
    stepId: "ccDuration",
  },
  {
    role: "patient",
    text: "Sorry, what was the question again?",
  },
  {
    role: "ai",
    text: "Take your time. Did this start today, a few days ago, or longer?",
  },
  {
    role: "patient",
    text: "1 to 2 weeks ago.",
  },
  {
    role: "ai",
    stepId: "ccRadiation",
  },
  {
    role: "patient",
    text: "Sometimes it spreads into my left arm. Wait, sorry, my right arm. I mixed them up.",
  },
  {
    role: "ai",
    stepId: "bodyMap",
  },
  {
    role: "patient",
    text: "Right here. My chest and my right arm.",
    note: "Marked on the body map: chest and right arm",
  },
  {
    role: "ai",
    text: "I have the main story now. A few quick details to check, then we're done.",
  },
  {
    role: "ai",
    stepId: "allergies",
  },
  {
    role: "patient",
    text: "No known allergies.",
  },
  {
    role: "ai",
    stepId: "familyHistory",
  },
  {
    role: "patient",
    text: "Can we skip the family history? I'd rather not talk about it today.",
  },
  {
    role: "ai",
    text: "That's fine. I've marked it skipped and kept it on the list for later.",
  },
  {
    role: "ai",
    stepId: "screener",
  },
  {
    role: "patient",
    text: "More than half the days.",
  },
  {
    role: "ai",
    stepId: "screenerEscalation",
    text: "That answer is above our cutoff, so a nurse will look at it before your visit. It isn't a diagnosis. Do you understand?",
  },
  {
    role: "patient",
    text: "I understand.",
  },
  {
    role: "ai",
    text: "We can stop there. Let me read back what I have.",
  },
  {
    role: "ai",
    text: "Chest tightness on the stairs for one to two weeks, sometimes spreading to your right arm. You called it your neck, and we kept that as your guess. Family history is marked skipped. Should I send this to your care team?",
  },
  {
    role: "patient",
    text: "Yes, send it.",
  },
  {
    role: "ai",
    text: "Sent. A nurse will check it before your visit. Nothing goes into your record until a clinician confirms it.",
  },
];
