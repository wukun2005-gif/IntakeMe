// Seven one-click demo scripts: the five PDD walkthroughs, the voice-only
// phone call and the insurance card photo upload on the Overview page.
// Ported from the mailAutopilotForFS demo director: every beat drives the real
// IntakeMe store and real DOM controls (`data-demo`), captions come from
// captions.json and their voice clips from public/tts/en (npm run tts).
import type { DemoScript } from "./types.ts";

// ── 1 · New-patient registration: Spanish switch, minor caregiver branch,
//    subscriber fields, inline validation, eligibility exception, takeover ───
const newPatient: DemoScript = {
  id: "new-patient",
  name: "Walkthrough 1 · New-patient registration",
  blurb: "Brief Español switch, then back to English → minor caregiver branch → subscriber fields → inactive-plan exception → registrar takeover → write-back",
  beats: [
    { id: "np-1", chapter: "registration", action: { t: "open", scenario: "new-patient" } },
    { id: "np-2", chapter: "registration", action: { t: "wait", ms: 375 } },
    { id: "np-3", chapter: "registration", action: { t: "tooltip", key: "np.language", ms: 3900, focus: "patient.stepCard" } },
    // Voice: AI asks in speech, Maria says "Español" and the transcript streams in.
    { id: "np-4", chapter: "registration", action: { t: "voice", stepId: "language", answer: { spoken: "Español", recognized: "Español", submit: ["es"] }, streamWait: 2400 } },
    { id: "np-6", chapter: "registration", action: { t: "cursor", target: "action.language.submit", click: true, wait: 488 } },
    { id: "np-5", chapter: "registration", action: { t: "tooltip", key: "np.spanish", ms: 3900, focus: "patient.stepCard" } },
    { id: "np-6a", chapter: "registration", action: { t: "cursor", target: "patient.locale.en", click: true, wait: 488 } },
    { id: "np-7", chapter: "registration", action: { t: "tooltip", key: "np.name", ms: 4800, focus: "patient.stepCard" } },
    // Voice: legal name spoken and streamed as live STT (Maria Elena Garcia).
    { id: "np-8", chapter: "registration", action: { t: "voice", stepId: "legalName", streamWait: 2600 } },
    { id: "np-9", chapter: "registration", action: { t: "cursor", target: "action.legalName.submit", click: true, wait: 488 } },
    { id: "np-10", chapter: "registration", action: { t: "cursor", target: "input.dob", type: "2012-06-15", wait: 338 } },
    { id: "np-11", chapter: "registration", action: { t: "cursor", target: "action.dob.submit", click: true, wait: 488 } },
    { id: "np-11a", chapter: "registration", action: { t: "tooltip", key: "np.caregiver", ms: 5100, focus: "patient.stepCard" } },
    { id: "np-11b", chapter: "registration", action: { t: "cursor", target: "action.caregiverName.sample", click: true, wait: 300 } },
    { id: "np-11c", chapter: "registration", action: { t: "cursor", target: "action.caregiverName.submit", click: true, wait: 488 } },
    { id: "np-11d", chapter: "registration", action: { t: "cursor", target: "option.caregiverRelation.parent", click: true, wait: 262 } },
    { id: "np-11e", chapter: "registration", action: { t: "cursor", target: "action.caregiverRelation.submit", click: true, wait: 488 } },
    { id: "np-11f", chapter: "registration", action: { t: "cursor", target: "option.caregiverAuthority.parent_guardian", click: true, wait: 262 } },
    { id: "np-11g", chapter: "registration", action: { t: "cursor", target: "action.caregiverAuthority.submit", click: true, wait: 488 } },
    { id: "np-12", chapter: "validation", action: { t: "tooltip", key: "np.addressValidation", ms: 4200, focus: "patient.stepCard" } },
    { id: "np-13", chapter: "validation", action: { t: "cursor", target: "input.address", type: "Miami", wait: 300 } },
    { id: "np-14", chapter: "validation", action: { t: "cursor", target: "action.address.submit", click: true, wait: 412 } },
    // Voice: after the inline-validation miss, the full address is spoken and
    // streamed back as text, which also fills the editable transcript field.
    { id: "np-15", chapter: "validation", action: { t: "voice", stepId: "address", streamWait: 4600 } },
    { id: "np-16", chapter: "validation", action: { t: "cursor", target: "action.address.submit", click: true, wait: 488 } },
    { id: "np-17", chapter: "validation", action: { t: "cursor", target: "action.phone.sample", click: true, wait: 262 } },
    { id: "np-18", chapter: "validation", action: { t: "cursor", target: "action.phone.submit", click: true, wait: 488 } },
    { id: "np-19", chapter: "eligibility", action: { t: "tooltip", key: "np.payer", ms: 3750, focus: "patient.stepCard" } },
    { id: "np-20", chapter: "eligibility", action: { t: "cursor", target: "option.payer.aetna", click: true, wait: 262 } },
    { id: "np-21", chapter: "eligibility", action: { t: "cursor", target: "action.payer.submit", click: true, wait: 488 } },
    { id: "np-21a", chapter: "eligibility", action: { t: "tooltip", key: "np.subscriber", ms: 5100, focus: "patient.stepCard" } },
    // Voice: she answers no — someone else holds the plan → subscriber branch.
    { id: "np-21b", chapter: "eligibility", action: { t: "voice", stepId: "subscriberSame", answer: { spoken: "No, my parent is the policyholder.", recognized: "No — my parent is the policyholder", submit: ["different"] }, streamWait: 2800 } },
    { id: "np-21c", chapter: "eligibility", action: { t: "cursor", target: "action.subscriberSame.submit", click: true, wait: 488 } },
    { id: "np-21d", chapter: "eligibility", action: { t: "cursor", target: "action.subscriberName.sample", click: true, wait: 300 } },
    { id: "np-21e", chapter: "eligibility", action: { t: "cursor", target: "action.subscriberName.submit", click: true, wait: 488 } },
    { id: "np-21f", chapter: "eligibility", action: { t: "voice", stepId: "subscriberDob", answer: { spoken: "August twenty-second, nineteen seventy-nine", recognized: "1979-08-22", submit: "1979-08-22" }, streamWait: 2600 } },
    { id: "np-21g", chapter: "eligibility", action: { t: "cursor", target: "action.subscriberDob.submit", click: true, wait: 488 } },
    { id: "np-21h", chapter: "eligibility", action: { t: "cursor", target: "option.subscriberRelation.child", click: true, wait: 262 } },
    { id: "np-21i", chapter: "eligibility", action: { t: "cursor", target: "action.subscriberRelation.submit", click: true, wait: 488 } },
    { id: "np-22", chapter: "eligibility", action: { t: "cursor", target: "input.memberId", type: "AET48201", wait: 338 } },
    { id: "np-23", chapter: "eligibility", action: { t: "cursor", target: "action.memberId.submit", click: true, wait: 300 } },
    { id: "np-23a", chapter: "eligibility", action: { t: "wait", ms: 1700, real: true } },
    { id: "np-24", chapter: "eligibility", action: { t: "tooltip", key: "np.eligibility", ms: 4650, focus: "terminal.card" } },
    { id: "np-25", chapter: "handoff", action: { t: "tooltip", key: "np.handoff", ms: 4350, focus: "terminal.card" } },
    { id: "np-26", chapter: "handoff", action: { t: "goto", screen: "exceptions" } },
    { id: "np-27", chapter: "handoff", action: { t: "tooltip", key: "np.exceptions", ms: 3900, focus: "exceptions.list" } },
    { id: "np-28", chapter: "takeover", action: { t: "goto", screen: "agent", sessionId: "S-2101" } },
    { id: "np-29", chapter: "takeover", action: { t: "tooltip", key: "np.takeover", ms: 4200, focus: "agent.takeover" } },
    { id: "np-30", chapter: "takeover", action: { t: "cursor", target: "agent.takeover", click: true, wait: 562 } },
    { id: "np-31", chapter: "resolution", action: { t: "tooltip", key: "np.rerun", ms: 4650, focus: "agent.nextaction" } },
    { id: "np-32", chapter: "resolution", action: { t: "cursor", target: "agent.rerun.input", type: "AET4820193", wait: 375 } },
    { id: "np-33", chapter: "resolution", action: { t: "cursor", target: "agent.rerun.submit", click: true, wait: 638 } },
    { id: "np-34", chapter: "resolution", action: { t: "tooltip", key: "np.staged", ms: 4200, focus: "agent.nextaction" } },
    { id: "np-35", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 600 } },
    { id: "np-36", chapter: "writeback", action: { t: "tooltip", key: "np.written", ms: 4200, focus: "agent.written" } },
    { id: "np-37", chapter: "writeback", action: { t: "goto", screen: "board" } },
    { id: "np-38", chapter: "writeback", action: { t: "tooltip", key: "np.board", ms: 4200, focus: "board.board" } },
  ],
};

// ── 2 · Feature 2 in one sitting: adaptive, listening-led conversation ──
//    2.1 question-type routing (grid vs conversation) → 2.2 six listening
//    phases with the behavior library → 2.3 visible, correctable memory →
//    pending record → MA/clinician confirm → write-back.
const clinical: DemoScript = {
  id: "clinical",
  name: "Walkthrough 2 · Listening-led conversation",
  blurb: "A real consult: the patient hesitates, guesses, corrects himself and has to leave — watch the assistant's questions change with him",
  beats: [
    // Memory first: what the system already knows, and a live correction.
    { id: "cl-1", chapter: "memory", action: { t: "open", scenario: "clinical" } },
    { id: "cl-2", chapter: "memory", action: { t: "wait", ms: 375 } },
    { id: "cl-2a", chapter: "memory", action: { t: "phase", value: "connect" } },
    { id: "cl-memory", chapter: "memory", action: { t: "tooltip", key: "cl.memory", ms: 4200, focus: "fw.memory", behavior: "fact" } },
    { id: "cl-memory-c", chapter: "memory", action: { t: "cursor", target: "fw.memory.correct", click: true, wait: 488 } },
    { id: "cl-memory-ok", chapter: "memory", action: { t: "tooltip", key: "cl.memoryCorrect", ms: 4350, focus: "fw.memory.corrected" } },

    // Deterministic fields still use the form; that contrast is the routing.
    { id: "cl-3", chapter: "routing", action: { t: "tooltip", key: "cl.intro", ms: 3600, focus: "patient.stepCard" } },
    { id: "cl-4", chapter: "routing", action: { t: "cursor", target: "action.intro.start", click: true, wait: 488 } },
    { id: "cl-5", chapter: "routing", action: { t: "tooltip", key: "cl.meds", ms: 3200, focus: "patient.stepCard" } },
    { id: "cl-7", chapter: "routing", action: { t: "cursor", target: "action.medications.sample", click: true, wait: 338 } },
    { id: "cl-8", chapter: "routing", action: { t: "cursor", target: "action.medications.submit", click: true, wait: 488 } },

    // Phase 2 · Invite: the actual open question and the patient's own words.
    { id: "cl-9", chapter: "invite", action: { t: "phase", value: "invite" } },
    { id: "cl-t1", chapter: "invite", action: { t: "turn", value: 1 } },
    { id: "cl-10", chapter: "invite", action: { t: "tooltip", key: "cl.invite", ms: 3800, focus: "convo.card" } },
    { id: "fw-b0", chapter: "clarify", action: { t: "fwbehavior", value: "listener" } },
    { id: "cl-t2", chapter: "invite", action: { t: "turn", value: 2 } },
    { id: "fw-b1", chapter: "clarify", action: { t: "fwbehavior", value: "belief" } },
    { id: "cl-t3", chapter: "invite", action: { t: "turn", value: 3 } },
    { id: "fw-b2", chapter: "clarify", action: { t: "fwbehavior", value: "validate" } },
    // The chief complaint step is the same record the conversation just filled.
    { id: "cl-11", chapter: "invite", action: { t: "cursor", target: "action.chiefComplaint.sample", click: true, wait: 375 } },
    { id: "cl-12", chapter: "invite", action: { t: "cursor", target: "action.chiefComplaint.submit", click: true, wait: 488 } },

    // Phase 3 · Respond: hesitation changes the next question's wording and pace.
    { id: "cl-13", chapter: "respond", action: { t: "phase", value: "respond" } },
    { id: "cl-t4", chapter: "respond", action: { t: "turn", value: 4 } },
    { id: "fw-b3", chapter: "clarify", action: { t: "fwbehavior", value: "premature" } },
    { id: "cl-t5", chapter: "respond", action: { t: "turn", value: 5 } },
    { id: "fw-b4", chapter: "clarify", action: { t: "fwbehavior", value: "infogain" } },
    { id: "cl-t6", chapter: "respond", action: { t: "turn", value: 6 } },
    { id: "cl-t7", chapter: "respond", action: { t: "turn", value: 7 } },
    { id: "fw-b5", chapter: "clarify", action: { t: "fwbehavior", value: "state" } },
    { id: "cl-respond-cap", chapter: "respond", action: { t: "tooltip", key: "cv.rephrase", ms: 3800, focus: "convo.turn.7" } },

    // Phase 4 · Clarify: timeline, a correction, a photo, a skip, time pressure.
    { id: "cl-16", chapter: "clarify", action: { t: "phase", value: "clarify" } },
    { id: "fw-b7", chapter: "clarify", action: { t: "fwbehavior", value: "phases" } },
    { id: "cl-t8", chapter: "clarify", action: { t: "turn", value: 8 } },
    { id: "cl-t9", chapter: "clarify", action: { t: "turn", value: 9 } },
    { id: "fw-b6", chapter: "clarify", action: { t: "fwbehavior", value: "timeline" } },
    { id: "cl-t10", chapter: "clarify", action: { t: "turn", value: 10 } },
    { id: "fw-b8", chapter: "clarify", action: { t: "fwbehavior", value: "correction" } },
    { id: "cl-correct-cap", chapter: "clarify", action: { t: "tooltip", key: "cv.correct", ms: 3600, focus: "convo.turn.10" } },
    { id: "cl-t11", chapter: "clarify", action: { t: "turn", value: 11 } },
    { id: "cl-t12", chapter: "clarify", action: { t: "turn", value: 12 } },
    { id: "fw-b9", chapter: "clarify", action: { t: "fwbehavior", value: "multimodal" } },
    { id: "cl-t13", chapter: "clarify", action: { t: "turn", value: 13 } },
    { id: "cl-t14", chapter: "clarify", action: { t: "turn", value: 14 } },
    { id: "fw-b10", chapter: "clarify", action: { t: "fwbehavior", value: "skip" } },
    { id: "cl-t15", chapter: "clarify", action: { t: "turn", value: 15 } },
    { id: "cl-t16", chapter: "clarify", action: { t: "turn", value: 16 } },
    { id: "fw-b11", chapter: "clarify", action: { t: "fwbehavior", value: "goal" } },
    { id: "cl-t17", chapter: "clarify", action: { t: "turn", value: 17 } },
    { id: "cl-skip-cap", chapter: "clarify", action: { t: "tooltip", key: "cv.skip", ms: 3400, focus: "convo.turn.15" } },
    { id: "cl-t18", chapter: "clarify", action: { t: "turn", value: 18 } },
    { id: "cl-t19", chapter: "clarify", action: { t: "turn", value: 19 } },
    { id: "fw-b12", chapter: "clarify", action: { t: "fwbehavior", value: "defer" } },
    { id: "cl-leave-cap", chapter: "clarify", action: { t: "tooltip", key: "cv.leave", ms: 3800, focus: "convo.turn.19" } },

    // The rest of the record is still captured through the real form steps.
    { id: "cl-18", chapter: "clarify", action: { t: "voice", stepId: "ccDuration", streamWait: 2600 } },
    { id: "cl-19", chapter: "clarify", action: { t: "cursor", target: "action.ccDuration.submit", click: true, wait: 488 } },
    { id: "cl-20", chapter: "clarify", action: { t: "cursor", target: "action.ccRadiation.sample", click: true, wait: 262 } },
    { id: "cl-21", chapter: "clarify", action: { t: "cursor", target: "action.ccRadiation.submit", click: true, wait: 488 } },
    { id: "cl-22", chapter: "clarify", action: { t: "tooltip", key: "cl.bodymap", ms: 3200, focus: "patient.stepCard" } },
    { id: "cl-23", chapter: "clarify", action: { t: "cursor", target: "option.bodyMap.chest", click: true, wait: 225 } },
    { id: "cl-24", chapter: "clarify", action: { t: "cursor", target: "option.bodyMap.rightArm", click: true, wait: 225 } },
    { id: "cl-25", chapter: "clarify", action: { t: "cursor", target: "action.bodyMap.continue", click: true, wait: 488 } },
    { id: "cl-27", chapter: "clarify", action: { t: "tooltip", key: "cl.allergies", ms: 3200, focus: "patient.stepCard" } },
    { id: "cl-28", chapter: "clarify", action: { t: "cursor", target: "action.allergies.sample", click: true, wait: 262 } },
    { id: "cl-29", chapter: "clarify", action: { t: "cursor", target: "action.allergies.submit", click: true, wait: 488 } },
    { id: "cl-30", chapter: "clarify", action: { t: "tooltip", key: "cl.screener", ms: 4600, focus: "patient.stepCard" } },
    { id: "cl-31", chapter: "clarify", action: { t: "voice", stepId: "screener", answer: { spoken: "More than half the days", recognized: "More than half the days", submit: ["more_than_half"] }, streamWait: 2800 } },
    { id: "cl-32", chapter: "clarify", action: { t: "cursor", target: "action.screener.submit", click: true, wait: 488 } },
    { id: "cl-33", chapter: "clarify", action: { t: "tooltip", key: "cl.escalation", ms: 4600, focus: "patient.stepCard" } },
    { id: "cl-34", chapter: "clarify", action: { t: "voice", stepId: "screenerEscalation", answer: { spoken: "I understand", recognized: "I understand", submit: ["understood"] }, streamWait: 2200 } },
    { id: "cl-35", chapter: "clarify", action: { t: "cursor", target: "action.screenerEscalation.submit", click: true, wait: 488 } },

    // Phase 5 · Check: the assistant reads it back in the conversation.
    { id: "cl-36", chapter: "check", action: { t: "phase", value: "check" } },
    { id: "cl-t20", chapter: "check", action: { t: "turn", value: 20 } },
    { id: "fw-b13", chapter: "clarify", action: { t: "fwbehavior", value: "roles" } },
    { id: "cl-t21", chapter: "check", action: { t: "turn", value: 21 } },
    { id: "cl-t22", chapter: "check", action: { t: "turn", value: 22 } },
    { id: "fw-b14", chapter: "clarify", action: { t: "fwbehavior", value: "interaction" } },
    { id: "cl-38", chapter: "check", action: { t: "tooltip", key: "cl.review", ms: 3800, focus: "patient.stepCard" } },
    { id: "cl-39", chapter: "check", action: { t: "cursor", target: "action.clinicalReview.submit", click: true, wait: 638 } },
    { id: "cl-40", chapter: "check", action: { t: "tooltip", key: "cl.pending", ms: 4350, focus: "terminal.card" } },

    // Phase 6 · Close: named next step and the human chain.
    { id: "cl-41", chapter: "close", action: { t: "phase", value: "close" } },
    { id: "cl-t23", chapter: "close", action: { t: "turn", value: 23 } },
    { id: "cl-t24", chapter: "close", action: { t: "turn", value: 24 } },
    { id: "cl-42", chapter: "close", action: { t: "tooltip", key: "cl.close", ms: 3800, focus: "convo.phase.close" } },
    { id: "cl-43", chapter: "close", action: { t: "cursor", target: "action.terminal.agent", click: true, wait: 562 } },
    { id: "cl-44", chapter: "close", action: { t: "tooltip", key: "cl.structure", ms: 4050, focus: "agent.nextaction" } },
    { id: "cl-45", chapter: "close", action: { t: "cursor", target: "agent.advanceClinical", click: true, wait: 638 } },
    { id: "cl-46", chapter: "close", action: { t: "tooltip", key: "cl.confirm", ms: 4050, focus: "agent.nextaction" } },
    { id: "cl-47", chapter: "close", action: { t: "cursor", target: "agent.advanceClinical", click: true, wait: 638 } },
    { id: "cl-48", chapter: "close", action: { t: "tooltip", key: "cl.writeback", ms: 3600, focus: "agent.nextaction" } },
    { id: "cl-49", chapter: "close", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "cl-50", chapter: "close", action: { t: "tooltip", key: "cl.written", ms: 4050, focus: "agent.written" } },
  ],
};

// ── 3 · Established-patient SMS update: on-file cards, only the delta,
//    pause/resume, front-desk confirmation → rooming queue ───────────────────
const established: DemoScript = {
  id: "established",
  name: "Walkthrough 3 · Established SMS update",
  blurb: "Opens in Español, back to English in one tap → only changed fields → pause & resume → delta confirmed to rooming",
  beats: [
    { id: "es-1", chapter: "on-file", action: { t: "open", scenario: "established" } },
    { id: "es-2", chapter: "on-file", action: { t: "wait", ms: 412 } },
    { id: "es-3", chapter: "on-file", action: { t: "tooltip", key: "es.onfile", ms: 4500, focus: "patient.stepCard" } },
    { id: "es-3a", chapter: "on-file", action: { t: "cursor", target: "patient.locale.en", click: true, wait: 488 } },
    { id: "es-3b", chapter: "on-file", action: { t: "tooltip", key: "es.english", ms: 4200, focus: "patient.stepCard" } },
    { id: "es-4", chapter: "delta", action: { t: "tooltip", key: "es.address", ms: 3900, focus: "patient.stepCard" } },
    { id: "es-5", chapter: "delta", action: { t: "cursor", target: "action.confirmAddress.change", click: true, wait: 488 } },
    { id: "es-6", chapter: "delta", action: { t: "cursor", target: "action.editAddress.sample", click: true, wait: 300 } },
    { id: "es-7", chapter: "delta", action: { t: "cursor", target: "action.editAddress.submit", click: true, wait: 488 } },
    { id: "es-8", chapter: "delta", action: { t: "tooltip", key: "es.confirm", ms: 3900, focus: "patient.stepCard" } },
    { id: "es-9", chapter: "delta", action: { t: "cursor", target: "action.confirmPhone.same", click: true, wait: 412 } },
    { id: "es-10", chapter: "delta", action: { t: "cursor", target: "action.confirmPharmacy.same", click: true, wait: 412 } },
    { id: "es-11", chapter: "delta", action: { t: "cursor", target: "action.confirmInsurance.same", click: true, wait: 488 } },
    { id: "es-12", chapter: "visit", action: { t: "tooltip", key: "es.visit", ms: 3600, focus: "patient.stepCard" } },
    { id: "es-13", chapter: "visit", action: { t: "cursor", target: "action.visitReason.sample", click: true, wait: 262 } },
    { id: "es-14", chapter: "visit", action: { t: "cursor", target: "action.visitReason.submit", click: true, wait: 488 } },
    { id: "es-15", chapter: "visit", action: { t: "cursor", target: "action.medChanges.sample", click: true, wait: 262 } },
    { id: "es-16", chapter: "visit", action: { t: "cursor", target: "action.medChanges.submit", click: true, wait: 488 } },
    { id: "es-17", chapter: "visit", action: { t: "cursor", target: "action.allergyChanges.sample", click: true, wait: 262 } },
    { id: "es-18", chapter: "visit", action: { t: "cursor", target: "action.allergyChanges.submit", click: true, wait: 488 } },
    { id: "es-19", chapter: "pause", action: { t: "tooltip", key: "es.pauseIntro", ms: 3450, focus: "patient.stepCard" } },
    { id: "es-20", chapter: "pause", action: { t: "cursor", target: "patient.pause", click: true, wait: 412 } },
    { id: "es-21", chapter: "pause", action: { t: "tooltip", key: "es.paused", ms: 3900, focus: "terminal.card" } },
    { id: "es-22", chapter: "pause", action: { t: "cursor", target: "action.terminal.resume", click: true, wait: 488 } },
    { id: "es-23", chapter: "review", action: { t: "cursor", target: "action.careGap.sample", click: true, wait: 262 } },
    { id: "es-24", chapter: "review", action: { t: "cursor", target: "action.careGap.submit", click: true, wait: 488 } },
    { id: "es-25", chapter: "review", action: { t: "tooltip", key: "es.review", ms: 4050, focus: "patient.stepCard" } },
    { id: "es-26", chapter: "review", action: { t: "cursor", target: "action.estReview.submit", click: true, wait: 638 } },
    { id: "es-27", chapter: "writeback", action: { t: "cursor", target: "action.terminal.agent", click: true, wait: 562 } },
    { id: "es-28", chapter: "writeback", action: { t: "tooltip", key: "es.confirmwb", ms: 4050, focus: "agent.nextaction" } },
    { id: "es-29", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "es-30", chapter: "writeback", action: { t: "tooltip", key: "es.written", ms: 4200, focus: "agent.written" } },
  ],
};

// ── 4 · Pre-op / telehealth staged intake: conversation + grids + NPO +
//    ride home; informed consent routed to clinician; nurse → clinician ─────
const preop: DemoScript = {
  id: "preop",
  name: "Walkthrough 4 · Pre-op & telehealth intake",
  blurb: "Staged pre-op set → informed consent routed to the clinician (never a checkbox) → nurse V3 → clinician V4 → write-back",
  beats: [
    { id: "po-1", chapter: "intro", action: { t: "open", scenario: "preop" } },
    { id: "po-2", chapter: "intro", action: { t: "wait", ms: 375 } },
    { id: "po-3", chapter: "intro", action: { t: "tooltip", key: "po.intro", ms: 4650, focus: "patient.stepCard" } },
    { id: "po-4", chapter: "intro", action: { t: "cursor", target: "action.preopIntro.start", click: true, wait: 488 } },
    { id: "po-5", chapter: "intake", action: { t: "tooltip", key: "po.language", ms: 4500, focus: "patient.stepCard" } },
    // Voice: language, identity and visit mode are spoken answers streamed as STT.
    { id: "po-6", chapter: "intake", action: { t: "voice", stepId: "preopLanguage", answer: { spoken: "English", recognized: "English", submit: ["en"] }, streamWait: 2200 } },
    { id: "po-7", chapter: "intake", action: { t: "cursor", target: "action.preopLanguage.submit", click: true, wait: 488 } },
    { id: "po-8", chapter: "intake", action: { t: "tooltip", key: "po.identity", ms: 4200, focus: "patient.stepCard" } },
    { id: "po-9", chapter: "intake", action: { t: "voice", stepId: "preopIdentity", answer: { spoken: "Yes, this is me", recognized: "Yes — this is me", submit: ["confirm"] }, streamWait: 2200 } },
    { id: "po-10", chapter: "intake", action: { t: "cursor", target: "action.preopIdentity.submit", click: true, wait: 488 } },
    { id: "po-11", chapter: "intake", action: { t: "tooltip", key: "po.mode", ms: 4500, focus: "patient.stepCard" } },
    { id: "po-12", chapter: "intake", action: { t: "voice", stepId: "preopMode", answer: { spoken: "In person, at the surgery center", recognized: "In person — at the ASC", submit: ["inperson"] }, streamWait: 2400 } },
    { id: "po-13", chapter: "intake", action: { t: "cursor", target: "action.preopMode.submit", click: true, wait: 488 } },
    { id: "po-14", chapter: "preop-set", action: { t: "tooltip", key: "po.hp", ms: 3600, focus: "patient.stepCard" } },
    { id: "po-15", chapter: "preop-set", action: { t: "cursor", target: "action.preopHp.sample", click: true, wait: 300 } },
    { id: "po-16", chapter: "preop-set", action: { t: "cursor", target: "action.preopHp.submit", click: true, wait: 488 } },
    { id: "po-17", chapter: "preop-set", action: { t: "tooltip", key: "po.meds", ms: 3900, focus: "patient.stepCard" } },
    { id: "po-18", chapter: "preop-set", action: { t: "cursor", target: "action.preopMeds.sample", click: true, wait: 300 } },
    { id: "po-19", chapter: "preop-set", action: { t: "cursor", target: "action.preopMeds.submit", click: true, wait: 450 } },
    { id: "po-20", chapter: "preop-set", action: { t: "cursor", target: "action.preopAllergies.sample", click: true, wait: 300 } },
    { id: "po-21", chapter: "preop-set", action: { t: "cursor", target: "action.preopAllergies.submit", click: true, wait: 488 } },
    { id: "po-22", chapter: "preop-set", action: { t: "tooltip", key: "po.npo", ms: 4050, focus: "patient.stepCard" } },
    { id: "po-23", chapter: "preop-set", action: { t: "cursor", target: "action.preopNpo.sample", click: true, wait: 300 } },
    { id: "po-24", chapter: "preop-set", action: { t: "cursor", target: "action.preopNpo.submit", click: true, wait: 450 } },
    { id: "po-25", chapter: "preop-set", action: { t: "cursor", target: "action.preopRide.sample", click: true, wait: 300 } },
    { id: "po-26", chapter: "preop-set", action: { t: "cursor", target: "action.preopRide.submit", click: true, wait: 488 } },
    { id: "po-27", chapter: "consent", action: { t: "tooltip", key: "po.consent", ms: 4500, focus: "patient.stepCard" } },
    { id: "po-28", chapter: "consent", action: { t: "cursor", target: "action.preopConsent.continue", click: true, wait: 488 } },
    { id: "po-29", chapter: "consent", action: { t: "tooltip", key: "po.review", ms: 4350, focus: "patient.stepCard" } },
    { id: "po-30", chapter: "consent", action: { t: "cursor", target: "action.preopReview.submit", click: true, wait: 638 } },
    { id: "po-31", chapter: "confirm", action: { t: "tooltip", key: "po.pending", ms: 3450, focus: "terminal.card" } },
    { id: "po-32", chapter: "confirm", action: { t: "cursor", target: "action.terminal.agent", click: true, wait: 562 } },
    { id: "po-33", chapter: "confirm", action: { t: "tooltip", key: "po.structure", ms: 4050, focus: "agent.nextaction" } },
    { id: "po-34", chapter: "confirm", action: { t: "cursor", target: "agent.advanceClinical", click: true, wait: 638 } },
    { id: "po-35", chapter: "confirm", action: { t: "tooltip", key: "po.confirm", ms: 4350, focus: "agent.nextaction" } },
    { id: "po-36", chapter: "confirm", action: { t: "cursor", target: "agent.advanceClinical", click: true, wait: 638 } },
    { id: "po-37", chapter: "writeback", action: { t: "tooltip", key: "po.writeback", ms: 3750, focus: "agent.nextaction" } },
    { id: "po-38", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "po-39", chapter: "writeback", action: { t: "tooltip", key: "po.written", ms: 4200, focus: "agent.written" } },
  ],
};

// ── 5 · Consent center: declined consent closes gate G1 and writes nothing;
//    sign again → G0 reopens → stage → confirm → write-back ─────────────────
const consent: DemoScript = {
  id: "consent",
  name: "Walkthrough 5 · Consent gate G1",
  blurb: "Decline consent to treat → G1 caps every track at A1 → exception → sign again → G0 → stage → confirm → write-back",
  beats: [
    { id: "co-1", chapter: "gate", action: { t: "open", scenario: "consent" } },
    { id: "co-2", chapter: "gate", action: { t: "wait", ms: 412 } },
    { id: "co-3", chapter: "gate", action: { t: "tooltip", key: "co.start", ms: 4650, focus: "consent.gateBanner" } },
    { id: "co-3a", chapter: "gate", action: { t: "cursor", target: "consent.locale.en", click: true, wait: 488 } },
    { id: "co-3b", chapter: "gate", action: { t: "tooltip", key: "co.english", ms: 4200, focus: "consent.gateBanner" } },
    { id: "co-4", chapter: "gate", action: { t: "cursor", target: "consent.consent_to_treat.decline", click: true, wait: 562 } },
    { id: "co-5", chapter: "gate", action: { t: "tooltip", key: "co.declined", ms: 4500, focus: "consent.gateBanner" } },
    { id: "co-6", chapter: "gate", action: { t: "cursor", target: "consent.submit", click: true, wait: 638 } },
    { id: "co-7", chapter: "gate", action: { t: "tooltip", key: "co.blocked", ms: 4200, focus: "consent.gateBanner" } },
    { id: "co-8", chapter: "exception", action: { t: "goto", screen: "exceptions" } },
    { id: "co-9", chapter: "exception", action: { t: "tooltip", key: "co.exceptions", ms: 4050, focus: "exceptions.list" } },
    { id: "co-10", chapter: "reopen", action: { t: "goto", screen: "consent" } },
    { id: "co-11", chapter: "reopen", action: { t: "tooltip", key: "co.resign", ms: 4650, focus: "consent.gateBanner" } },
    { id: "co-12", chapter: "reopen", action: { t: "cursor", target: "consent.consent_to_treat.sign", click: true, wait: 375 } },
    { id: "co-13", chapter: "reopen", action: { t: "cursor", target: "consent.npp_ack.sign", click: true, wait: 375 } },
    { id: "co-14", chapter: "reopen", action: { t: "cursor", target: "consent.financial_policy.sign", click: true, wait: 562 } },
    { id: "co-15", chapter: "reopen", action: { t: "tooltip", key: "co.reopened", ms: 4350, focus: "consent.gateBanner" } },
    { id: "co-16", chapter: "writeback", action: { t: "cursor", target: "consent.submit", click: true, wait: 638 } },
    { id: "co-17", chapter: "writeback", action: { t: "tooltip", key: "co.staged", ms: 3900, focus: "consent.staged" } },
    { id: "co-18", chapter: "writeback", action: { t: "cursor", target: "consent.openAgent", click: true, wait: 562 } },
    { id: "co-19", chapter: "writeback", action: { t: "tooltip", key: "co.confirm", ms: 3750, focus: "agent.nextaction" } },
    { id: "co-20", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "co-21", chapter: "writeback", action: { t: "tooltip", key: "co.written", ms: 4200, focus: "agent.written" } },
  ],
};


// ── 6 · Voice-only phone call: the modality mix becomes 10 : 0 : 0 : 0;
//    patient speech streamed as live STT → answer-driven branching →
//    eligibility → consents → staged → write-back ─────────────────────────
const voiceCall: DemoScript = {
  id: "voice-call",
  name: "Walkthrough 6 · Voice-only phone call",
  blurb: "Voice-only channel 10 : 0 : 0 : 0 → patient speech streamed as live STT → eligibility → consents → staged → write-back",
  beats: [
    { id: "vc-1", chapter: "call", action: { t: "open", scenario: "voice-call" } },
    { id: "vc-2", chapter: "call", action: { t: "wait", ms: 375 } },
    { id: "vc-3", chapter: "call", action: { t: "tooltip", key: "vc.intro", ms: 5400, focus: "patient.stepCard" } },
    { id: "vc-5", chapter: "language", action: { t: "tooltip", key: "vc.language", ms: 4800, focus: "voice.language.transcript" } },
    { id: "vc-6", chapter: "language", action: { t: "cursor", target: "action.language.speak", click: true, wait: 1088 } },
    { id: "vc-7", chapter: "language", action: { t: "cursor", target: "action.language.submit", click: true, wait: 488 } },

    { id: "vc-8", chapter: "identity", action: { t: "tooltip", key: "vc.name", ms: 4200, focus: "voice.legalName.transcript" } },
    { id: "vc-10", chapter: "identity", action: { t: "cursor", target: "action.legalName.speak", click: true, wait: 1538 } },
    { id: "vc-11", chapter: "identity", action: { t: "cursor", target: "action.legalName.submit", click: true, wait: 488 } },

    { id: "vc-12", chapter: "identity", action: { t: "tooltip", key: "vc.dob", ms: 3900, focus: "voice.dob.transcript" } },
    { id: "vc-14", chapter: "identity", action: { t: "cursor", target: "action.dob.speak", click: true, wait: 1988 } },
    { id: "vc-15", chapter: "identity", action: { t: "cursor", target: "action.dob.submit", click: true, wait: 488 } },

    { id: "vc-16", chapter: "identity", action: { t: "tooltip", key: "vc.address", ms: 4500, focus: "voice.address.transcript" } },
    { id: "vc-18", chapter: "identity", action: { t: "cursor", target: "action.address.speak", click: true, wait: 4875 } },
    { id: "vc-19", chapter: "identity", action: { t: "cursor", target: "action.address.submit", click: true, wait: 488 } },

    { id: "vc-20", chapter: "identity", action: { t: "tooltip", key: "vc.phone", ms: 4050, focus: "voice.phone.transcript" } },
    { id: "vc-22", chapter: "identity", action: { t: "cursor", target: "action.phone.speak", click: true, wait: 3075 } },
    { id: "vc-23", chapter: "identity", action: { t: "cursor", target: "action.phone.submit", click: true, wait: 488 } },

    { id: "vc-24", chapter: "coverage", action: { t: "tooltip", key: "vc.payer", ms: 4650, focus: "patient.stepCard" } },
    { id: "vc-26", chapter: "coverage", action: { t: "cursor", target: "action.payer.speak", click: true, wait: 1350 } },
    { id: "vc-27", chapter: "coverage", action: { t: "cursor", target: "action.payer.submit", click: true, wait: 488 } },

    { id: "vc-28", chapter: "coverage", action: { t: "tooltip", key: "vc.subscriber", ms: 4200, focus: "voice.subscriberSame.transcript" } },
    { id: "vc-30", chapter: "coverage", action: { t: "cursor", target: "action.subscriberSame.speak", click: true, wait: 1800 } },
    { id: "vc-31", chapter: "coverage", action: { t: "cursor", target: "action.subscriberSame.submit", click: true, wait: 488 } },

    { id: "vc-32", chapter: "coverage", action: { t: "tooltip", key: "vc.memberId", ms: 4500, focus: "voice.memberId.transcript" } },
    { id: "vc-34", chapter: "coverage", action: { t: "cursor", target: "action.memberId.speak", click: true, wait: 2588 } },
    { id: "vc-35", chapter: "coverage", action: { t: "cursor", target: "action.memberId.submit", click: true, wait: 562 } },
    { id: "vc-36", chapter: "coverage", action: { t: "wait", ms: 1800, real: true } },
    { id: "vc-37", chapter: "coverage", action: { t: "tooltip", key: "vc.eligibility", ms: 4500, focus: "patient.stepCard" } },
    { id: "vc-38", chapter: "coverage", action: { t: "cursor", target: "action.eligibility.continue", click: true, wait: 488 } },

    { id: "vc-39", chapter: "consents", action: { t: "tooltip", key: "vc.consents", ms: 4800, focus: "patient.stepCard" } },
    { id: "vc-40", chapter: "consents", action: { t: "cursor", target: "consent.consent_to_treat.sign", click: true, wait: 338 } },
    { id: "vc-41", chapter: "consents", action: { t: "cursor", target: "consent.npp_ack.sign", click: true, wait: 338 } },
    { id: "vc-42", chapter: "consents", action: { t: "cursor", target: "consent.financial_policy.sign", click: true, wait: 450 } },
    { id: "vc-43", chapter: "consents", action: { t: "cursor", target: "action.consents.continue", click: true, wait: 562 } },

    { id: "vc-44", chapter: "review", action: { t: "tooltip", key: "vc.review", ms: 4500, focus: "patient.stepCard" } },
    { id: "vc-45", chapter: "review", action: { t: "cursor", target: "action.review.submit", click: true, wait: 638 } },
    { id: "vc-46", chapter: "review", action: { t: "tooltip", key: "vc.staged", ms: 4050, focus: "terminal.card" } },
    { id: "vc-47", chapter: "writeback", action: { t: "cursor", target: "action.terminal.agent", click: true, wait: 600 } },
    { id: "vc-48", chapter: "writeback", action: { t: "tooltip", key: "vc.agent", ms: 4500, focus: "agent.nextaction" } },
    { id: "vc-49", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "vc-50", chapter: "writeback", action: { t: "tooltip", key: "vc.written", ms: 4500, focus: "agent.written" } },
  ],
};

// ── 7 · Insurance card photo upload: front + back media capture →
//    on-session OCR extraction → cross-check → member ID auto-fill →
//    eligibility → consents → staged → write-back ─────────────────────────────
const cardUpload: DemoScript = {
  id: "card-upload",
  name: "Walkthrough 7 · Insurance card photos",
  blurb: "Front + back card photo capture → on-session OCR extraction with confidence → cross-check against answers → member ID auto-fill → eligibility → staged → write-back",
  beats: [
    { id: "cu-1", chapter: "capture", action: { t: "open", scenario: "card-upload" } },
    { id: "cu-2", chapter: "capture", action: { t: "wait", ms: 375 } },
    { id: "cu-3", chapter: "capture", action: { t: "tooltip", key: "cu.intro", ms: 5400, focus: "patient.stepCard" } },
    { id: "cu-4", chapter: "front", action: { t: "tooltip", key: "cu.front", ms: 4350, focus: "card.memberId.front" } },
    { id: "cu-5", chapter: "front", action: { t: "cursor", target: "action.memberId.photo", click: true, wait: 262 } },
    { id: "cu-6", chapter: "front", action: { t: "wait", ms: 1400, real: true } },
    { id: "cu-7", chapter: "front", action: { t: "tooltip", key: "cu.extract", ms: 5250, focus: "card.memberId.fields" } },
    { id: "cu-8", chapter: "back", action: { t: "tooltip", key: "cu.back", ms: 4200, focus: "card.memberId.back" } },
    { id: "cu-9", chapter: "back", action: { t: "cursor", target: "action.memberId.sampleBack", click: true, wait: 262 } },
    { id: "cu-10", chapter: "back", action: { t: "wait", ms: 1400, real: true } },
    { id: "cu-11", chapter: "back", action: { t: "tooltip", key: "cu.crosscheck", ms: 5100, focus: "card.memberId.crosscheck" } },
    { id: "cu-12", chapter: "confirm", action: { t: "cursor", target: "action.memberId.submit", click: true, wait: 562 } },
    { id: "cu-13", chapter: "confirm", action: { t: "wait", ms: 1900, real: true } },
    { id: "cu-14", chapter: "confirm", action: { t: "tooltip", key: "cu.eligibility", ms: 4650, focus: "patient.eligibility.result" } },
    { id: "cu-15", chapter: "confirm", action: { t: "cursor", target: "action.eligibility.continue", click: true, wait: 562 } },
    { id: "cu-16", chapter: "consents", action: { t: "tooltip", key: "cu.consents", ms: 4350, focus: "patient.stepCard" } },
    { id: "cu-17", chapter: "consents", action: { t: "cursor", target: "consent.consent_to_treat.sign", click: true, wait: 338 } },
    { id: "cu-18", chapter: "consents", action: { t: "cursor", target: "consent.npp_ack.sign", click: true, wait: 338 } },
    { id: "cu-19", chapter: "consents", action: { t: "cursor", target: "consent.financial_policy.sign", click: true, wait: 338 } },
    { id: "cu-20", chapter: "consents", action: { t: "cursor", target: "action.consents.continue", click: true, wait: 562 } },
    { id: "cu-21", chapter: "review", action: { t: "tooltip", key: "cu.review", ms: 5100, focus: "patient.insuranceCard" } },
    { id: "cu-22", chapter: "review", action: { t: "cursor", target: "action.review.submit", click: true, wait: 638 } },
    { id: "cu-23", chapter: "review", action: { t: "tooltip", key: "cu.staged", ms: 4050, focus: "terminal.card" } },
    { id: "cu-24", chapter: "writeback", action: { t: "cursor", target: "action.terminal.agent", click: true, wait: 600 } },
    { id: "cu-25", chapter: "writeback", action: { t: "tooltip", key: "cu.agent", ms: 4950, focus: "agent.insuranceCard" } },
    { id: "cu-26", chapter: "writeback", action: { t: "cursor", target: "agent.confirmWriteBack", click: true, wait: 638 } },
    { id: "cu-27", chapter: "writeback", action: { t: "tooltip", key: "cu.written", ms: 4500, focus: "agent.written" } },
  ],
};

export const SCRIPTS: DemoScript[] = [newPatient, clinical, established, preop, consent, voiceCall, cardUpload];

export const SCRIPT_BY_ID: Record<string, DemoScript> = Object.fromEntries(
  SCRIPTS.map((s) => [s.id, s])
);
