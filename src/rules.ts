import type {
  ActionLevel,
  Bib,
  ConsentId,
  ExceptionReason,
  FieldMapRow,
  Gate,
  Track,
  Verify,
} from "./types";

/* ------------------------------------------------------------------ */
/* Rule matrix (PDD §3.1)                                              */
/* ------------------------------------------------------------------ */

export const TRACKS: { id: Track; name: string; short: string }[] = [
  { id: "T1", name: "Administrative registration", short: "Admin" },
  { id: "T2", name: "Clinical intake", short: "Clinical" },
  { id: "T3", name: "Staged / visit-specific intake", short: "Staged" },
  { id: "T4", name: "Consent and compliance", short: "Consent" },
];

export const VERIFY_STATES: { id: Verify; name: string }[] = [
  { id: "V0", name: "Patient-reported" },
  { id: "V1", name: "Identity-matched" },
  { id: "V2", name: "Payer-confirmed" },
  { id: "V3", name: "Staff-confirmed" },
  { id: "V4", name: "Clinician-confirmed" },
];

// PDD v0.3 §3.1: three action levels (A1 capture, A2 check/stage, A3 write back).
export const ACTION_LEVELS: {
  id: ActionLevel;
  name: string;
  blurb: string;
}[] = [
  {
    id: "A1",
    name: "Capture and show",
    blurb: "Collect, format-validate and show back. Session record only — no external check, no staging, no EHR/PM write, no downstream trigger.",
  },
  {
    id: "A2",
    name: "Check, stage and show",
    blurb: "Run a real-time identity or eligibility check and show the status; assemble structured output for a named role to confirm or correct. Nothing commits downstream until that confirmation is recorded.",
  },
  {
    id: "A3",
    name: "Write back and trigger",
    blurb: "After the required confirmation is recorded, write structured fields with an audit ID and fire the mapped downstream actions.",
  },
];

// PDD v0.3 matrix: same shape as v0.2 with A0 removed (capture → A1) and
// check-only cells folded into A2 (check, stage and show).
export const MATRIX: Record<Track, Record<Verify, ActionLevel>> = {
  T1: { V0: "A1", V1: "A2", V2: "A2", V3: "A3", V4: "A3" },
  T2: { V0: "A1", V1: "A1", V2: "A1", V3: "A2", V4: "A3" },
  T3: { V0: "A1", V1: "A2", V2: "A2", V3: "A3", V4: "A3" },
  T4: { V0: "A1", V1: "A1", V2: "A1", V3: "A2", V4: "A3" },
};

/** Highest action allowed for a (track, verification) stamp under a gate. G1 caps at A1. */
export function resolveAction(track: Track, verify: Verify, gate: Gate): ActionLevel {
  if (gate === "G1") return "A1";
  return MATRIX[track][verify];
}

export const MATRIX_CELL_NOTES: Partial<Record<`${Track}:${Verify}`, string>> = {
  "T1:V1": "Identity matched → shown to the caller; no check, staging or write-back.",
  "T1:V2": "Eligibility active → staged for billing confirmation (A2).",
  "T1:V3": "Front desk or billing confirms → write back with audit ID (A3) and fire claim pre-check.",
  "T2:V3": "MA/nurse structures the answer → pending-confirmation record (A2) for a clinician.",
  "T2:V4": "Clinician confirms or edits → A3; clinical fact, written to rooming/clinical prep.",
  "T3:V3": "Changed admin fields → A3; clinical items stay A2 for MA/nurse.",
  "T3:V4": "Clinician confirms → A3 write-back.",
  "T4:V3": "Compliance or front desk checks version, language and signer → A2.",
  "T4:V4": "Clinician confirms informed consent → A3; admin consents reach A3 after V3.",
};

export const ACTION_STYLES: Record<ActionLevel, string> = {
  A1: "bg-slate-100 text-slate-700 ring-slate-200",
  A2: "bg-amber-50 text-amber-800 ring-amber-200",
  A3: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export const TRACK_STYLES: Record<Track, string> = {
  T1: "bg-blue-50 text-blue-700 ring-blue-200",
  T2: "bg-violet-50 text-violet-700 ring-violet-200",
  T3: "bg-cyan-50 text-cyan-800 ring-cyan-200",
  T4: "bg-amber-50 text-amber-800 ring-amber-200",
};

export const VERIFY_STYLES: Record<Verify, string> = {
  V0: "bg-slate-100 text-slate-600 ring-slate-200",
  V1: "bg-sky-50 text-sky-700 ring-sky-200",
  V2: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  V3: "bg-amber-50 text-amber-800 ring-amber-200",
  V4: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

/* ------------------------------------------------------------------ */
/* Eligibility catalog                                                 */
/* ------------------------------------------------------------------ */

export interface PayerDef {
  id: string;
  label: Bib;
  plan: string;
  activeMemberId: string;
  copay: number;
  deductibleRemaining: number;
}

export const PAYERS: PayerDef[] = [
  {
    id: "aetna",
    label: { en: "Aetna PPO", es: "Aetna PPO" },
    plan: "Aetna Choice POS II",
    activeMemberId: "AET4820193",
    copay: 25,
    deductibleRemaining: 350,
  },
  {
    id: "bcbs",
    label: { en: "Blue Cross Blue Shield HMO", es: "Blue Cross Blue Shield HMO" },
    plan: "BCBS HMO Select",
    activeMemberId: "BCB5512094",
    copay: 20,
    deductibleRemaining: 500,
  },
  {
    id: "uhc",
    label: { en: "UnitedHealthcare", es: "UnitedHealthcare" },
    plan: "UHC Choice Plus",
    activeMemberId: "UHC7731045",
    copay: 30,
    deductibleRemaining: 420,
  },
  {
    id: "medicaid",
    label: { en: "Medicaid", es: "Medicaid" },
    plan: "State Medicaid Managed Care",
    activeMemberId: "MCD3098122",
    copay: 3,
    deductibleRemaining: 0,
  },
  {
    id: "selfpay",
    label: { en: "Self-pay (no insurance)", es: "Pago propio (sin seguro)" },
    plan: "Self-pay",
    activeMemberId: "",
    copay: 0,
    deductibleRemaining: 0,
  },
];

export function payerDef(id: string): PayerDef {
  return PAYERS.find((p) => p.id === id) ?? PAYERS[0];
}

export const SERVICE_DATE_LABEL = "Dec 18, 2026";

/* ------------------------------------------------------------------ */
/* Consent catalog (PDD Feature 7)                                     */
/* ------------------------------------------------------------------ */

export interface ConsentDef {
  id: ConsentId;
  title: Bib;
  purpose: Bib;
  version: string;
  track: Track;
  downstream: string;
  /** Confirmed by the clinician — the automated flow never captures it as a patient checkbox. */
  clinicianOnly?: boolean;
}

export const CONSENT_DEFS: ConsentDef[] = [
  {
    id: "consent_to_treat",
    title: { en: "Consent to treatment", es: "Consentimiento para el tratamiento" },
    purpose: {
      en: "I agree to receive medical care from this practice and understand who will provide it.",
      es: "Acepto recibir atención médica de esta práctica y entiendo quién la brindará.",
    },
    version: "v2026.1",
    track: "T4",
    downstream: "EHR document management · legal authorization",
  },
  {
    id: "npp_ack",
    title: {
      en: "Notice of Privacy Practices — acknowledgment",
      es: "Aviso de Prácticas de Privacidad — acuse de recibo",
    },
    purpose: {
      en: "I confirm I received the Notice of Privacy Practices. This is an acknowledgment of receipt — it is not consent to treatment.",
      es: "Confirmo que recibí el Aviso de Prácticas de Privacidad. Este es un acuse de recibo, no un consentimiento para el tratamiento.",
    },
    version: "v2026.1",
    track: "T4",
    downstream: "Privacy compliance · HIPAA acknowledgment record",
  },
  {
    id: "financial_policy",
    title: {
      en: "Assignment of benefits & financial policy",
      es: "Asignación de beneficios y política financiera",
    },
    purpose: {
      en: "I assign benefits to the practice and agree to the financial responsibility policy for this visit.",
      es: "Asigno los beneficios a la práctica y acepto la política de responsabilidad financiera para esta visita.",
    },
    version: "v2026.1",
    track: "T4",
    downstream: "Billing · claim pre-check",
  },
  {
    id: "telehealth",
    title: { en: "Telehealth consent", es: "Consentimiento para telesalud" },
    purpose: {
      en: "I agree to receive care by video when clinically appropriate. Optional for in-person visits.",
      es: "Acepto recibir atención por video cuando sea clínicamente apropiado. Opcional para visitas en persona.",
    },
    version: "v2026.1",
    track: "T4",
    downstream: "Telehealth eligibility · visit modality record",
  },
  {
    id: "informed_consent",
    title: {
      en: "Informed consent — anesthesia / surgery",
      es: "Consentimiento informado — anestesia / cirugía",
    },
    purpose: {
      en: "Explains the procedure, its risks, benefits and alternatives. Routed to the clinician for confirmation — the automated flow does not capture informed consent as a checkbox.",
      es: "Explica el procedimiento, sus riesgos, beneficios y alternativas. Se envía al clínico para su confirmación; el flujo automático no captura el consentimiento informado como una casilla.",
    },
    version: "v2026.1",
    track: "T4",
    downstream: "EHR document management · clinician confirmation",
    clinicianOnly: true,
  },
];

export function consentDef(id: ConsentId): ConsentDef {
  return CONSENT_DEFS.find((c) => c.id === id) ?? CONSENT_DEFS[0];
}

export const DEFAULT_CONSENT_RULES: Record<ConsentId, boolean> = {
  consent_to_treat: true,
  npp_ack: true,
  financial_policy: true,
  telehealth: false,
  informed_consent: false,
};

/* ------------------------------------------------------------------ */
/* Exception catalog                                                   */
/* ------------------------------------------------------------------ */

export const EXCEPTION_OWNERS = [
  "Billing / Eligibility",
  "Front desk",
  "Compliance",
  "Interpreter services",
  "Clinical review",
];

export interface ExceptionDef {
  label: string;
  track: Track;
  owner: string;
  nextStep: string;
  detail: string;
}

export const EXCEPTION_CATALOG: Record<ExceptionReason, ExceptionDef> = {
  "ELIG-INACTIVE": {
    label: "Inactive plan for service date",
    track: "T1",
    owner: "Billing / Eligibility",
    nextStep:
      "Call the patient with a bilingual registrar to verify plan and member ID, then re-run the 270/271 check in-session.",
    detail: "271 response: the plan is not active on the date of service.",
  },
  "ELIG-TIMEOUT": {
    label: "Eligibility timeout / AAA",
    track: "T1",
    owner: "Billing / Eligibility",
    nextStep:
      "Retry the 270 request; if it fails again, verify coverage in the clearinghouse portal within 1 business hour.",
    detail: "No usable 271 response (timeout). Treated as a failure, never as an answer.",
  },
  "ID-AMBIGUOUS": {
    label: "Ambiguous identity match",
    track: "T1",
    owner: "Front desk",
    nextStep:
      "Compare the candidate records using at least two identifiers before any write-back; never guess the record.",
    detail: "Two or more patient records match the submitted identifiers.",
  },
  "CONSENT-DECLINED": {
    label: "Required consent declined",
    track: "T4",
    owner: "Compliance",
    nextStep:
      "Explain the consequence in the patient's language. Route to compliance before treatment-related intake continues.",
    detail: "A required consent item was declined. Gate G1 caps the session at A1.",
  },
  "CONSENT-MISSING": {
    label: "Required consent missing",
    track: "T4",
    owner: "Compliance",
    nextStep:
      "Send the missing consent item in the patient's language; keep write-back blocked until it is signed.",
    detail: "One or more required consent items are pending. Gate G1.",
  },
  "LANG-NO-PACK": {
    label: "Language pack not reviewed",
    track: "T4",
    owner: "Interpreter services",
    nextStep:
      "Assign a qualified interpreter and keep the full session context. Never machine-translate consent or clinical text.",
    detail: "Patient requested a language without a reviewed language pack.",
  },
  "LANG-INTERPRETER": {
    label: "Interpreter or accessible format needed",
    track: "T4",
    owner: "Interpreter services",
    nextStep:
      "Connect a qualified interpreter in the patient's language; the gate reopens once the need is met.",
    detail: "Patient requested an interpreter or an accessible format.",
  },
  "WB-REJECTED": {
    label: "Write-back field rejected",
    track: "T1",
    owner: "Front desk",
    nextStep:
      "Complete the rejected field manually from the session record — do not re-ask the patient.",
    detail: "The EHR/PM adapter rejected a mapped field. The item stays open until a named owner resolves it.",
  },
};

/* ------------------------------------------------------------------ */
/* Field mapping registry (PDD Feature 6 table)                        */
/* ------------------------------------------------------------------ */

export const FIELD_MAP_SEED: FieldMapRow[] = [
  {
    id: "fm-identity",
    group: "Identity and contact",
    track: "T1",
    fields:
      "Legal name, preferred name, DOB, caregiver name/relationship/authority (when minor), address, phone, email, emergency contact",
    consumer: "Patient matching, contact and results routing",
    trigger:
      "Match shown in-session; record update written after front-desk confirmation",
    fallback:
      "Ambiguous or no match: exception to front desk, no write. Rejected field: exception queue with reason; staff completes without re-asking the patient.",
    requiresCustomCode: false,
  },
  {
    id: "fm-insurance",
    group: "Insurance and financial",
    track: "T1",
    fields:
      "Payer, member ID, group number, policyholder same/different, subscriber name/DOB/relationship, secondary insurance, COB, financial policy",
    consumer: "Eligibility/benefits, billing and claim pre-check",
    trigger:
      "270 request sent at capture; result staged for billing; claim pre-check after billing confirmation",
    fallback:
      "Invalid ID, timeout, AAA or inactive plan: exception queue, patient told next step; pre-check holds until resolved.",
    requiresCustomCode: false,
  },
  {
    id: "fm-clinical",
    group: "Clinical safety",
    track: "T2",
    fields: "Medications, allergies, past medical and surgical history, symptoms/HPI, family and social history, ROS, screeners and PRO",
    consumer: "Rooming, medication reconciliation, clinical prep and risk flags",
    trigger:
      "Red flags surfaced to the clinical queue immediately as pending; MA/nurse structures; clinician confirms",
    fallback:
      "Unreviewed items stay pending and labelled patient-reported; clinician edits or rejects; no auto-triage on any failure.",
    requiresCustomCode: false,
  },
  {
    id: "fm-consent",
    group: "Consent and privacy",
    track: "T4",
    fields: "Consent to treat, informed consent, NPP acknowledgment, ROI authorization, telehealth consent, assignment of benefits",
    consumer: "EHR/document management, privacy compliance and audit",
    trigger:
      "Written only after required confirmation: admin consents after compliance/front-desk check, informed consent after clinician confirmation",
    fallback:
      "Missing or withdrawn consent or unmet language need: gate G1 stops write-back and triggers, explains and routes to staff or interpreter.",
    requiresCustomCode: false,
  },
  {
    id: "fm-quality",
    group: "Quality and care coordination",
    track: "T2, T3",
    fields: "Race/ethnicity, preferred language, PRO, preventive screeners, referrals, care gaps",
    consumer: "Quality reporting, care coordination, follow-up and language service",
    trigger:
      "Structured fields and language-service task written after required confirmation; interpreter task created when the language need is declared",
    fallback:
      "Missing language pack or interpreter need: interpreter queue with context; unreviewed fields stay pending and are not reported as final.",
    requiresCustomCode: false,
  },
  {
    id: "fm-exceptions",
    group: "Exceptions and rejected writes",
    track: "All",
    fields: "Failed check, unmatched identity, timeout, ambiguous answer or rejected field",
    consumer: "Exception queue and audit log",
    trigger:
      "Opened immediately on failure with reason code, owner and next step",
    fallback:
      "No silent failure: item stays open until a named owner resolves it; staff can complete manually; audit records the resolution.",
    requiresCustomCode: false,
  },
];

/* ------------------------------------------------------------------ */
/* UI labels                                                           */
/* ------------------------------------------------------------------ */

export const STATUS_LABEL: Record<string, string> = {
  in_progress: "In progress",
  paused: "Paused",
  handoff: "Needs human",
  blocked: "Gate G1 · blocked",
  pending_review: "Pending confirmation",
  staged: "Staged · awaiting confirm",
  written: "Written back",
};

export const STATUS_STYLES: Record<string, string> = {
  in_progress: "bg-slate-100 text-slate-700 ring-slate-200",
  paused: "bg-amber-50 text-amber-800 ring-amber-200",
  handoff: "bg-orange-50 text-orange-800 ring-orange-200",
  blocked: "bg-rose-50 text-rose-700 ring-rose-200",
  pending_review: "bg-violet-50 text-violet-700 ring-violet-200",
  staged: "bg-sky-50 text-sky-700 ring-sky-200",
  written: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export const CHANNEL_LABEL: Record<string, string> = {
  phone: "Phone",
  web: "Web link",
  sms: "SMS link",
};

export const SCENARIO_LABEL: Record<string, string> = {
  "new-patient": "New patient registration",
  established: "Established-patient update",
  clinical: "Clinical pre-visit intake",
  preop: "Pre-op / telehealth staged intake",
  "voice-call": "Voice-only phone intake",
  "card-upload": "Insurance card photo upload",
  consent: "Consent center",
};
