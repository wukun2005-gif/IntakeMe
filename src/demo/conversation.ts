// The clinical consult that actually plays out in walkthrough 2. Every turn is
// real dialogue: the patient says something that triggers an adaptation and the
// assistant's next line shows the adaptation in its wording. The small `note`
// lines are product events (a field was saved, corrected or deferred), not an
// explanation of the research behind them.
export interface ConvoTurn {
  role: "ai" | "patient" | "system";
  text: string;
  /** Product event shown under the bubble: saved, corrected, skipped, deferred. */
  note?: string;
}

/** A phase boundary drawn inside the transcript, not in a separate rail note.
 *  `turn` is the 1-based turn the line appears before. */
export interface PhaseMarker {
  turn: number;
  phase: string;
  line: string;
}

export const PHASE_MARKERS: PhaseMarker[] = [
  {
    turn: 1,
    phase: "Connect",
    line: "The system states the purpose once and hands the patient the controls: pause any time, or ask for a person.",
  },
  {
    turn: 1,
    phase: "Invite",
    line: "One open question. Then the system stops talking and listens.",
  },
  {
    turn: 4,
    phase: "Respond",
    line: "The system reflects what it heard before it asks anything new.",
  },
  {
    turn: 8,
    phase: "Clarify",
    line: "The system fills the real gaps one at a time and adapts wording and pace to the patient.",
  },
  {
    turn: 20,
    phase: "Check",
    line: "The system reads the structured draft back and lets the patient correct any line.",
  },
  {
    turn: 23,
    phase: "Close",
    line: "The system names the next step; anything unfinished keeps a resume path.",
  },
];

export const CONVO_TURNS: ConvoTurn[] = [
  {
    role: "ai",
    text: "Before we start, you can stop me any time or ask for a person. What brings you in today?",
  },
  {
    role: "patient",
    text: "It's my chest. Tight when I go up the stairs. Been a few weeks. I think it's just my neck from sitting at a desk.",
    note: "Saved in your words: chest tightness on stairs · a few weeks",
  },
  {
    role: "ai",
    text: "I've written the tightness and the stairs in your words. You also said you think it's your neck. What makes it feel like it's coming from your neck?",
  },
  {
    role: "patient",
    text: "I sit all day. It's probably nothing. I'm not really sure.",
  },
  {
    role: "ai",
    text: "We don't have to guess. Let's take it a bit at a time. The one thing that would help most right now: did it come on suddenly, or build up?",
  },
  {
    role: "patient",
    text: "Build up, I think. Sorry, what was the question again?",
  },
  {
    role: "ai",
    text: "Did the tightness start all at once, or slowly over days? Take your time.",
    note: "Rephrased and slowed after a hesitation",
  },
  {
    role: "patient",
    text: "Slowly. It was worse last week than it is today.",
  },
  {
    role: "ai",
    text: "So worse last week, a little better now. When you say tight, is it pressure, or more like running out of breath?",
    note: "Timeline saved: worse last week · better today",
  },
  {
    role: "patient",
    text: "Pressure. And sometimes it goes into my arm. Actually, no, my right arm. I said left before by mistake.",
    note: "Corrected: left arm → right arm",
  },
  {
    role: "ai",
    text: "Thanks for catching that. I've changed it to your right arm. When did you notice it had moved sides?",
  },
  {
    role: "patient",
    text: "Yesterday, I think. Look, here's a photo of the pill bottle my husband told me to bring.",
  },
  {
    role: "ai",
    text: "I can read lisinopril 10 mg on the label. I've added it to your medicines. There are two small things left to confirm.",
    note: "Photo added to medicines · 2 items left",
  },
  {
    role: "patient",
    text: "Can we skip the family history? I'd rather not talk about that today.",
  },
  {
    role: "ai",
    text: "Of course. I've marked it skipped and we'll move on. No pressure.",
    note: "Family history skipped, kept on the list",
  },
  {
    role: "patient",
    text: "You're asking a lot of questions. Could you just ask what you need?",
  },
  {
    role: "ai",
    text: "Understood. One question. Any allergies?",
    note: "Kept short to match your preference",
  },
  {
    role: "patient",
    text: "No allergies. Oh — I have to go. I only have a minute.",
  },
  {
    role: "ai",
    text: "That's fine. Just one thing before you go: do you get short of breath at rest? I'll text you for the rest and we'll pick it up next visit. Nothing gets lost.",
    note: "Cut to must-ask · rest deferred to text",
  },
  {
    role: "patient",
    text: "No, only on the stairs. That's all I've got.",
  },
  {
    role: "ai",
    text: "That's everything I need today. I have the picture now; I'll read it back and then send it to your nurse.",
    note: "Moved from listening to confirming details",
  },
  {
    role: "ai",
    text: "Here's what I have: chest tightness on the stairs for a few weeks, worse last week, moving to your right arm. You called it your neck and asked us not to guess, so I've kept that as how you see it, not as a finding. Is anything wrong?",
  },
  {
    role: "patient",
    text: "That's right. You remembered I like short questions too.",
    note: "Remembered from your last visit, kept visible",
  },
  {
    role: "ai",
    text: "I did. Your nurse will check this before your visit, so nothing here is a diagnosis yet. Thank you, James.",
  },
];
