export type ScreenId =
  | "overview"
  | "patient"
  | "consent"
  | "agent"
  | "exceptions"
  | "board"
  | "builder"
  | "rules"
  | "audit";

export type Track = "T1" | "T2" | "T3" | "T4";
export type Verify = "V0" | "V1" | "V2" | "V3" | "V4";
export type ActionLevel = "A1" | "A2" | "A3";
export type Gate = "G0" | "G1";
export type Locale = "en" | "es";
export type Scenario =
  | "new-patient"
  | "established"
  | "clinical"
  | "preop"
  | "voice-call"
  | "card-upload"
  | "consent";
export type FlowScenario =
  | "new-patient"
  | "established"
  | "clinical"
  | "preop"
  | "voice-call"
  | "card-upload";

/** How a question is presented to the patient. Conversation is primary (text + voice). */
export type Modality = "chat" | "voice" | "form" | "picture";
export type Channel = "phone" | "web" | "sms";
export type SessionStatus =
  | "in_progress"
  | "paused"
  | "handoff"
  | "blocked"
  | "pending_review"
  | "staged"
  | "written";
export type SessionMode = "ai" | "human";

/** Bilingual copy (English / Spanish) used across patient-facing surfaces. */
export interface Bib {
  en: string;
  es: string;
}

export type ConsentId =
  | "consent_to_treat"
  | "npp_ack"
  | "financial_policy"
  | "telehealth"
  | "informed_consent";

export interface AnswerRecord {
  key: string;
  value: string | string[];
  display: string;
  track: Track;
  verify: Verify;
  locale: Locale;
  source: "patient" | "staff";
  at: string;
  /** True when the patient confirmed this value from a processed media capture. */
  capture?: "insurance-card";
}

/** One field read from a photo of an insurance card (front or back). */
export interface CardField {
  key: string;
  label: Bib;
  value: string;
  confidence: number;
}

export type CardSide = "front" | "back";

export interface CardCapture {
  side: CardSide;
  fileName: string;
  source: "upload" | "sample";
  capturedAt: string;
  fields: CardField[];
}

/** Media collected from the patient and processed inside the session. */
export interface InsuranceCardMedia {
  front?: CardCapture;
  back?: CardCapture;
  /** Member ID read from the front photo and offered for confirmation. */
  memberId?: string;
  /** Cross-check of extracted fields against the session answers. */
  checks?: { label: string; ok: boolean }[];
}

export interface TranscriptEntry {
  id: string;
  at: string;
  role: "ai" | "patient" | "system" | "human";
  text: string;
  locale?: Locale;
}

export interface ConsentRecord {
  id: ConsentId;
  decision: "pending" | "signed" | "declined";
  version: string;
  locale: Locale;
  signer?: string;
  at?: string;
}

export interface EligibilityResult {
  status: "active" | "inactive" | "not_found" | "timeout" | "self_pay";
  code: string;
  payer: string;
  plan: string;
  checkedAt: string;
  serviceDate: string;
  memberId: string;
  copay?: number;
  deductibleRemaining?: number;
}

export interface AuditEvent {
  id: string;
  at: string;
  sessionId: string;
  type:
    | "session"
    | "language"
    | "answer"
    | "verification"
    | "consent"
    | "gate"
    | "takeover"
    | "writeback"
    | "exception"
    | "quality"
    | "media";
  actor: string;
  detail: string;
}

export interface WriteBack {
  auditId: string;
  status: "staged" | "written" | "failed";
  at: string;
  fields: string[];
  triggers: string[];
  rejectedFields?: string[];
}

export interface ClinicalItem {
  key: string;
  label: string;
  value: string;
  verify: Verify;
}

export interface ClinicalRecord {
  stage: "pending" | "structured" | "confirmed";
  items: ClinicalItem[];
  redFlag: boolean;
}

export interface OnFileRecord {
  address: string;
  phone: string;
  pharmacy: string;
  insurance: string;
  /** Pre-op only: the procedure date that triggered the staged intake. */
  surgeryDate?: string;
}

export interface IntakeSession {
  id: string;
  patientId: string;
  patientName: string;
  channel: Channel;
  /** Voice-only interaction channel: every question is spoken regardless of its default modality. */
  voiceOnly?: boolean;
  scenario: Scenario;
  locale: Locale;
  status: SessionStatus;
  stepId: string;
  gate: Gate;
  gateReason: "" | "consent_missing" | "consent_declined" | "language_unmet";
  mode: SessionMode;
  assignedTo?: string;
  identity: { state: Verify; identifiers: string[] };
  eligibility?: EligibilityResult;
  answers: Record<string, AnswerRecord>;
  order: string[];
  transcript: TranscriptEntry[];
  consents: ConsentRecord[];
  exceptionIds: string[];
  audit: AuditEvent[];
  writeBack?: WriteBack;
  clinical?: ClinicalRecord;
  flags: { interpreterNeeded?: boolean; accessNeed?: boolean; redFlag?: boolean; identityMismatch?: boolean };
  onFile?: OnFileRecord;
  /** Front/back insurance card photos collected from the patient and the fields read from them. */
  insuranceCard?: InsuranceCardMedia;
  createdAt: string;
  updatedAt: string;
}

export type ExceptionReason =
  | "ELIG-INACTIVE"
  | "ELIG-TIMEOUT"
  | "ID-AMBIGUOUS"
  | "CONSENT-DECLINED"
  | "CONSENT-MISSING"
  | "LANG-NO-PACK"
  | "LANG-INTERPRETER"
  | "WB-REJECTED";

export interface ExceptionItem {
  id: string;
  sessionId: string;
  patientName: string;
  reason: ExceptionReason;
  track: Track;
  owner: string;
  nextStep: string;
  detail: string;
  language: string;
  createdAt: string;
  status: "open" | "resolved";
  resolution?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface FieldMapRow {
  id: string;
  group: string;
  track: string;
  fields: string;
  consumer: string;
  trigger: string;
  fallback: string;
  requiresCustomCode: boolean;
}

export interface QualitySuggestion {
  id: string;
  reason: ExceptionReason;
  title: string;
  proposal: string;
  rationale: string;
  status: "proposed" | "shadow" | "applied" | "dismissed";
  createdAt: string;
}
