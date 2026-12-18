import type {
  AnswerRecord,
  AuditEvent,
  ClinicalItem,
  ClinicalRecord,
  ConsentId,
  ConsentRecord,
  EligibilityResult,
  ExceptionItem,
  ExceptionReason,
  FlowScenario,
  IntakeSession,
  Locale,
  Scenario,
  TranscriptEntry,
  WriteBack,
} from "./types";
import {
  ALL_STEPS,
  BODY_REGIONS,
  FLOW_ORDER,
  answerDisplay,
  answerList,
  answerValue,
  getStep,
  optionLabel,
  screenerAtOrAboveCutoff,
} from "./flows";
import {
  CONSENT_DEFS,
  EXCEPTION_CATALOG,
  SERVICE_DATE_LABEL,
  consentDef,
  payerDef,
} from "./rules";

let localSeq = 1;
export function uid(prefix: string): string {
  localSeq += 1;
  return `${prefix}-${Date.now().toString(36)}${localSeq.toString(36)}`;
}

export function fmtClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function ageLabel(iso: string, now = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ${mins % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
}

/* ------------------------------ consent helpers ------------------------------ */

export function initialConsents(
  locale: Locale,
  decisions: Partial<Record<ConsentId, "signed" | "declined" | "pending">> = {},
  signer?: string,
  atIso?: string
): ConsentRecord[] {
  return CONSENT_DEFS.map((def) => {
    const decision = decisions[def.id] ?? "pending";
    return {
      id: def.id,
      decision,
      version: def.version,
      locale,
      signer: decision === "pending" ? undefined : signer,
      at: decision === "pending" ? undefined : atIso,
    };
  });
}

export interface GateResult {
  gate: "G0" | "G1";
  reason: "" | "consent_missing" | "consent_declined" | "language_unmet";
}

export function computeGate(
  consents: ConsentRecord[],
  consentRules: Record<ConsentId, boolean>,
  flags: IntakeSession["flags"]
): GateResult {
  if (flags.interpreterNeeded || flags.accessNeed) {
    return { gate: "G1", reason: "language_unmet" };
  }
  const required = CONSENT_DEFS.filter((d) => consentRules[d.id]);
  for (const def of required) {
    const rec = consents.find((c) => c.id === def.id);
    if (rec?.decision === "declined") return { gate: "G1", reason: "consent_declined" };
  }
  for (const def of required) {
    const rec = consents.find((c) => c.id === def.id);
    if (rec?.decision !== "signed") return { gate: "G1", reason: "consent_missing" };
  }
  return { gate: "G0", reason: "" };
}

/* ------------------------------ eligibility ------------------------------ */

export function checkEligibility(
  payerId: string,
  memberId: string,
  atIso: string
): EligibilityResult {
  const p = payerDef(payerId);
  const id = memberId.trim().toUpperCase();
  const base = {
    payer: p.label.en,
    plan: p.plan,
    checkedAt: atIso,
    serviceDate: SERVICE_DATE_LABEL,
    memberId: id,
  };
  if (payerId === "selfpay") {
    return { ...base, status: "self_pay", code: "SELF-PAY", payer: "Self-pay", plan: "Self-pay" };
  }
  if (id.endsWith("999")) {
    return { ...base, status: "timeout", code: "TIMEOUT" };
  }
  if (id === p.activeMemberId) {
    return {
      ...base,
      status: "active",
      code: "1",
      copay: p.copay,
      deductibleRemaining: p.deductibleRemaining,
    };
  }
  return { ...base, status: "inactive", code: "65" };
}

export function eligibilityLabel(status: EligibilityResult["status"]): string {
  switch (status) {
    case "active":
      return "Active";
    case "inactive":
      return "Inactive";
    case "not_found":
      return "Not found";
    case "timeout":
      return "Timeout";
    case "self_pay":
      return "Self-pay";
  }
}

/* ------------------------------ clinical ------------------------------ */

export function detectRedFlag(session: IntakeSession): boolean {
  const text = (session.answers.chiefComplaint?.display ?? "").toString().toLowerCase();
  const rad = answerList(session, "ccRadiation");
  const map = answerList(session, "bodyMap");
  const chest =
    /chest|tightness|pressure|pecho|opresi[oó]n/.test(text) || map.includes("chest");
  const spread =
    rad.includes("left_arm") ||
    rad.includes("right_arm") ||
    rad.includes("jaw") ||
    rad.includes("breathing") ||
    /left arm|brazo izquierdo|shortness of breath|falta de aire/.test(text);
  return (chest && spread) || /chest pain|dolor de pecho/.test(text) || screenerAtOrAboveCutoff(session);
}

export function buildClinicalItems(session: IntakeSession): ClinicalItem[] {
  const out: ClinicalItem[] = [];
  const push = (key: string, label: string) => {
    const a = session.answers[key];
    if (!a) return;
    if (Array.isArray(a.value) && a.value.length === 0) return;
    const value = a.display;
    if (!value) return;
    out.push({ key, label, value, verify: "V0" });
  };
  push("medications", "Medications");
  push("medOther", "Other medication");
  push("chiefComplaint", "Chief complaint — patient's own words");
  push("ccDuration", "Duration");
  push("ccRadiation", "Spread / associated symptoms");
  push("bodyMap", "Body map");
  push("allergies", "Allergies");
  push("allergyOther", "Other allergy");
  push("screener", "Two-week interest/pleasure screener");
  return out;
}

export function buildClinicalRecord(session: IntakeSession): ClinicalRecord {
  return {
    stage: "pending",
    items: buildClinicalItems(session),
    redFlag: detectRedFlag(session),
  };
}

/* ------------------------------ pre-op / telehealth ------------------------------ */

export function buildPreopItems(session: IntakeSession): ClinicalItem[] {
  const out: ClinicalItem[] = [];
  const push = (key: string, label: string, withTime = false) => {
    const a = session.answers[key];
    if (!a) return;
    if (Array.isArray(a.value) && a.value.length === 0) return;
    if (!a.display) return;
    out.push({
      key,
      label,
      value: withTime ? `${a.display} · acknowledged ${fmtClock(a.at)}` : a.display,
      verify: "V0",
    });
  };
  push("preopHp", "Changes since last visit — patient's own words");
  push("preopMeds", "Medications");
  push("preopAllergies", "Allergies");
  push("preopNpo", "NPO checklist (timestamped)", true);
  push("preopRide", "Ride home arrangement");
  return out;
}

export function buildPreopRecord(session: IntakeSession): ClinicalRecord {
  return {
    stage: "pending",
    items: buildPreopItems(session),
    redFlag: false,
  };
}

/* ------------------------------ write-back ------------------------------ */

export const FIELD_LABELS: Record<string, string> = {
  legalName: "Legal name",
  dob: "Date of birth",
  address: "Address",
  phone: "Phone",
  payer: "Payer",
  subscriberSame: "Policyholder is the patient",
  subscriberName: "Policyholder legal name",
  subscriberDob: "Policyholder date of birth",
  subscriberRelation: "Patient relationship to policyholder",
  caregiverName: "Parent / legal guardian name",
  caregiverRelation: "Caregiver relationship",
  caregiverAuthority: "Caregiver authority",
  memberId: "Member ID",
  language: "Preferred language",
  medications: "Medications",
  medOther: "Other medication",
  chiefComplaint: "Chief complaint",
  ccDuration: "Duration",
  ccRadiation: "Spread / symptoms",
  bodyMap: "Body map",
  allergies: "Allergies",
  allergyOther: "Other allergy",
  screener: "Two-week interest/pleasure screener",
  screenerEscalation: "Screener escalation acknowledgment",
  pharmacy: "Pharmacy",
  visitReason: "Reason for visit",
  visitOther: "Reason detail",
  medChanges: "Medication changes",
  medChangeDetail: "Medication change detail",
  allergyChanges: "Allergy changes",
  allergyDetail: "Allergy detail",
  careGap: "Flu shot this season",
  preopIdentity: "Identity confirmation",
  preopMode: "Visit type",
  preopHp: "Changes since last visit",
  preopMeds: "Medications",
  preopAllergies: "Allergies",
  preopNpo: "NPO checklist",
  preopRide: "Ride home arrangement",
  preopEmergencyAddress: "Emergency address",
  preopTech: "Video technology check",
  preopPrivacy: "Private place for the visit",
};

export function fieldLabelForKey(key: string): string {
  return FIELD_LABELS[key] ?? key;
}

/** Structured fields that will be written back (confirmations excluded). */
export function writeBackFieldLabels(session: IntakeSession): string[] {
  if (session.scenario === "consent") {
    return session.consents
      .filter((c) => c.decision === "signed")
      .map((c) => {
        const def = consentDef(c.id);
        return `${def.title.en} · ${c.version} · ${c.locale} · signed`;
      });
  }
  if (session.scenario === "clinical") {
    const items = session.clinical?.items ?? buildClinicalItems(session);
    return items.map((it) => `${it.label}: ${it.value}`);
  }
  if (session.scenario === "preop") {
    const items = session.clinical
      ? session.clinical.items.map((it) => `${it.label}: ${it.value}`)
      : session.order
          .filter((k) => !k.startsWith("confirm.") && k !== "language")
          .filter((k) => session.answers[k])
          .map((k) => `${fieldLabelForKey(k)}: ${session.answers[k].display}`);
    const signed = session.consents
      .filter((c) => c.decision === "signed" && (c.id === "informed_consent" || c.id === "telehealth"))
      .map((c) => {
        const def = consentDef(c.id);
        return c.id === "informed_consent"
          ? `${def.title.en}: confirmed by clinician · ${c.version} · ${c.locale}`
          : `${def.title.en}: signed · ${c.version} · ${c.locale}`;
      });
    return [...items, ...signed];
  }
  const keys = session.order.filter((k) => !k.startsWith("confirm."));
  return keys
    .filter((k) => session.answers[k])
    .map((k) => `${fieldLabelForKey(k)}: ${session.answers[k].display}`);
}

export function triggersFor(session: IntakeSession): string[] {
  if (
    session.scenario === "new-patient" ||
    session.scenario === "voice-call" ||
    session.scenario === "card-upload"
  ) {
    const out = [
      "Front desk queue — registration complete",
      "Billing pre-check — eligibility verified",
    ];
    if (session.consents.some((c) => c.decision === "signed")) {
      out.push("Consent record — signed items written");
    }
    return out;
  }
  if (session.scenario === "established") {
    return [
      "Rooming queue — visit-specific update",
      "Front desk queue — changed fields confirmed",
    ];
  }
  if (session.scenario === "clinical") {
    const out = ["Rooming queue — pending-confirmation record confirmed"];
    if (session.clinical?.redFlag) {
      out.push("Clinical queue — red-flag answers flagged for human review");
    }
    if (screenerAtOrAboveCutoff(session)) {
      out.push("Clinical queue — screener at or above cutoff escalated for human review");
    }
    out.push("Clinical prep — structured record written");
    return out;
  }
  if (session.scenario === "consent") {
    const out = ["Consent record — signed items written"];
    const fin = session.consents.find((c) => c.id === "financial_policy");
    if (fin?.decision === "signed") out.push("Billing pre-check — financial policy on file");
    if (session.consents.some((c) => c.id === "telehealth" && c.decision === "signed")) {
      out.push("Telehealth — consent on file");
    }
    return out;
  }
  if (session.scenario === "preop") {
    if (session.answers.preopMode?.value === "telehealth") {
      const out = ["Front desk queue — telehealth check-in complete"];
      if (session.consents.some((c) => c.id === "telehealth" && c.decision === "signed")) {
        out.push("Telehealth — consent on file");
      }
      out.push("Billing pre-check — staged intake confirmed");
      return out;
    }
    const out = ["Pre-op / surgery queue — pre-op set confirmed"];
    if (session.consents.some((c) => c.id === "informed_consent" && c.decision === "signed")) {
      out.push("EHR documents — informed consent confirmed by clinician");
    }
    out.push("Front desk queue — staged intake confirmed");
    return out;
  }
  return [];
}

export function makeWriteBack(
  session: IntakeSession,
  auditId: string,
  status: WriteBack["status"] = "staged",
  nowIso = new Date().toISOString()
): WriteBack {
  return {
    auditId,
    status,
    at: nowIso,
    fields: writeBackFieldLabels(session),
    triggers: status === "written" ? triggersFor(session) : [],
  };
}

/* ------------------------------ session builders ------------------------------ */

export function emptySession(partial: Partial<IntakeSession> & Pick<IntakeSession, "id" | "patientName" | "scenario">): IntakeSession {
  const now = new Date().toISOString();
  return {
    patientId: `PT-${partial.id.replace(/\D/g, "").padStart(5, "0")}`,
    channel: "web",
    voiceOnly: false,
    locale: "en",
    status: "in_progress",
    stepId: "",
    gate: "G0",
    gateReason: "",
    mode: "ai",
    identity: { state: "V0", identifiers: [] },
    answers: {},
    order: [],
    transcript: [],
    consents: initialConsents("en"),
    exceptionIds: [],
    audit: [],
    flags: {},
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

export function createFreshSession(
  scenario: Scenario,
  id: string,
  nowIso = new Date().toISOString()
): IntakeSession {
  const audit: AuditEvent[] = [
    {
      id: uid("A"),
      at: nowIso,
      sessionId: id,
      type: "session",
      actor: "IntakeMe entry",
      detail: `Session created · ${scenario} · simulated demo patient`,
    },
  ];

  if (scenario === "new-patient") {
    return emptySession({
      id,
      patientName: "Maria Garcia",
      channel: "phone",
      scenario,
      locale: "en",
      stepId: "language",
      consents: initialConsents("en"),
      createdAt: nowIso,
      updatedAt: nowIso,
      audit,
    });
  }

  if (scenario === "voice-call") {
    return emptySession({
      id,
      patientName: "Maria Garcia",
      channel: "phone",
      voiceOnly: true,
      scenario,
      locale: "en",
      stepId: "language",
      consents: initialConsents("en"),
      createdAt: nowIso,
      updatedAt: nowIso,
      audit: [
        ...audit,
        {
          id: uid("A"),
          at: nowIso,
          sessionId: id,
          type: "session",
          actor: "IntakeMe entry",
          detail: "Voice-only phone call channel — every question renders as conversational voice (100% voice, 10 : 0 : 0 : 0)",
        },
      ],
    });
  }

  if (scenario === "card-upload") {
    const pre: Array<[string, string]> = [
      ["language", "en"],
      ["legalName", "Maria Garcia"],
      ["dob", "1987-04-12"],
      ["address", "1420 SW 8th St, Apt 4, Miami, FL 33135"],
      ["phone", "(305) 555-0148"],
      ["payer", "aetna"],
      ["subscriberSame", "same"],
    ];
    const answers: Record<string, AnswerRecord> = {};
    const order: string[] = [];
    const transcript: TranscriptEntry[] = [];
    const baseMs = new Date(nowIso).getTime();
    pre.forEach(([stepId, value], i) => {
      const step = getStep(stepId);
      if (!step) return;
      const key = step.fieldKey ?? step.id;
      const at = new Date(baseMs + i * 15000).toISOString();
      answers[key] = {
        key,
        value,
        display: answerDisplay(step, value, "en"),
        track: step.track,
        verify: "V0",
        locale: "en",
        source: "patient",
        at,
      };
      order.push(key);
      transcript.push(
        { id: uid("T"), at, role: "ai", text: step.prompt.en, locale: "en" },
        { id: uid("T"), at, role: "patient", text: answerDisplay(step, value, "en"), locale: "en" }
      );
    });
    return emptySession({
      id,
      patientName: "Maria Garcia",
      channel: "web",
      scenario,
      locale: "en",
      stepId: "memberId",
      answers,
      order,
      transcript,
      consents: initialConsents("en"),
      createdAt: nowIso,
      updatedAt: nowIso,
      audit: [
        ...audit,
        {
          id: uid("A"),
          at: nowIso,
          sessionId: id,
          type: "session",
          actor: "IntakeMe entry",
          detail:
            "Resumed at picture step · member ID with insurance card front/back photo upload and on-session extraction",
        },
      ],
    });
  }

  if (scenario === "clinical") {
    return emptySession({
      id,
      patientName: "James Whitfield",
      channel: "web",
      scenario,
      locale: "en",
      stepId: "intro",
      identity: { state: "V1", identifiers: ["name", "DOB", "member ID"] },
      eligibility: {
        status: "active",
        code: "1",
        payer: "Aetna PPO",
        plan: "Aetna Choice POS II",
        checkedAt: "2026-12-02T14:20:00.000Z",
        serviceDate: SERVICE_DATE_LABEL,
        memberId: "AET4820193",
        copay: 25,
        deductibleRemaining: 350,
      },
      consents: initialConsents("en", {
        consent_to_treat: "signed",
        npp_ack: "signed",
        financial_policy: "signed",
        telehealth: "signed",
      }, "James Whitfield", "2026-12-02T14:18:00.000Z"),
      onFile: {
        address: "1420 SW 8th St, Apt 4, Miami, FL 33135",
        phone: "(305) 555-0148",
        pharmacy: "CVS Pharmacy — 1200 SW 8th St, Miami, FL 33135",
        insurance: "Aetna PPO · Active on file · verified Dec 2, 2026",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      audit,
    });
  }

  if (scenario === "established") {
    return emptySession({
      id,
      patientName: "Elena Morales",
      channel: "sms",
      scenario,
      locale: "es",
      stepId: "confirmAddress",
      identity: { state: "V1", identifiers: ["name", "DOB", "member ID"] },
      eligibility: {
        status: "active",
        code: "1",
        payer: "Aetna PPO",
        plan: "Aetna Choice POS II",
        checkedAt: "2026-11-12T15:05:00.000Z",
        serviceDate: SERVICE_DATE_LABEL,
        memberId: "AET4820193",
        copay: 25,
        deductibleRemaining: 350,
      },
      consents: initialConsents("es", {
        consent_to_treat: "signed",
        npp_ack: "signed",
        financial_policy: "signed",
        telehealth: "pending",
      }, "Elena Morales", "2026-11-12T15:02:00.000Z"),
      onFile: {
        address: "2450 NW 7th St, Miami, FL 33125",
        phone: "(305) 555-0182",
        pharmacy: "CVS Pharmacy — 1200 SW 8th St, Miami, FL 33135",
        insurance: "Aetna PPO · Activo en archivo · verificado el 12 de nov",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      audit,
    });
  }

  if (scenario === "preop") {
    return emptySession({
      id,
      patientName: "Nora Bennett",
      channel: "web",
      scenario,
      locale: "en",
      stepId: "preopIntro",
      identity: { state: "V1", identifiers: ["name", "DOB"] },
      eligibility: {
        status: "active",
        code: "1",
        payer: "Aetna PPO",
        plan: "Aetna Choice POS II",
        checkedAt: "2026-12-10T09:00:00.000Z",
        serviceDate: SERVICE_DATE_LABEL,
        memberId: "AET4820193",
        copay: 25,
        deductibleRemaining: 350,
      },
      consents: initialConsents(
        "en",
        {
          consent_to_treat: "signed",
          npp_ack: "signed",
          financial_policy: "signed",
          telehealth: "pending",
          informed_consent: "pending",
        },
        "Nora Bennett",
        "2026-11-12T15:02:00.000Z"
      ),
      onFile: {
        address: "1420 SW 8th St, Apt 4, Miami, FL 33135",
        phone: "(305) 555-0148",
        pharmacy: "CVS Pharmacy — 1200 SW 8th St, Miami, FL 33135",
        insurance: "Aetna PPO · Active on file · verified Dec 10, 2026",
        surgeryDate: "Dec 22, 2026",
      },
      createdAt: nowIso,
      updatedAt: nowIso,
      audit,
    });
  }

  // consent center
  return emptySession({
    id,
    patientName: "Sofia Ramirez",
    channel: "web",
    scenario: "consent",
    locale: "es",
    stepId: "",
    gate: "G1",
    gateReason: "consent_missing",
    identity: { state: "V1", identifiers: ["name", "DOB"] },
    consents: initialConsents("es"),
    createdAt: nowIso,
    updatedAt: nowIso,
    audit,
  });
}

/* ------------------------------ display helpers ------------------------------ */

export function answerRecord(
  session: IntakeSession,
  key: string,
  value: string | string[],
  override: Partial<AnswerRecord> = {}
): AnswerRecord {
  const step = Object.values(ALL_STEPS).find((st) => st.fieldKey === key);
  const locale = override.locale ?? session.locale;
  return {
    key,
    value,
    display: step ? answerDisplay(step, value, locale) : String(value),
    track: step?.track ?? "T1",
    verify: "V0",
    locale,
    source: "patient",
    at: new Date().toISOString(),
    ...override,
  };
}

/** Insert or replace an answer while keeping the order list deduped. */
export function putAnswer(session: IntakeSession, rec: AnswerRecord): void {
  session.answers[rec.key] = rec;
  if (!session.order.includes(rec.key)) session.order.push(rec.key);
}

export function pushTranscript(
  session: IntakeSession,
  entry: Omit<TranscriptEntry, "id" | "at"> & { at?: string }
): void {
  session.transcript.push({
    id: uid("T"),
    at: entry.at ?? new Date().toISOString(),
    ...entry,
  });
}

export function pushAudit(
  session: IntakeSession,
  type: AuditEvent["type"],
  actor: string,
  detail: string,
  at?: string
): void {
  session.audit.push({
    id: uid("A"),
    at: at ?? new Date().toISOString(),
    sessionId: session.id,
    type,
    actor,
    detail,
  });
}

export function buildException(
  session: IntakeSession,
  reason: ExceptionReason,
  id: string,
  owners: Record<ExceptionReason, string>,
  opts: { detail?: string; language?: string; at?: string; status?: "open" | "resolved" } = {}
): ExceptionItem {
  const def = EXCEPTION_CATALOG[reason];
  return {
    id,
    sessionId: session.id,
    patientName: session.patientName,
    reason,
    track: def.track,
    owner: owners[reason] ?? def.owner,
    nextStep: def.nextStep,
    detail: opts.detail ?? def.detail,
    language: opts.language ?? session.locale,
    createdAt: opts.at ?? new Date().toISOString(),
    status: opts.status ?? "open",
  };
}

export function stepPrompt(stepId: string, locale: Locale): string {
  const step = getStep(stepId);
  return step ? step.prompt[locale] : "";
}

export function optionText(stepId: string, value: string, locale: Locale): string {
  const step = getStep(stepId);
  return step ? optionLabel(step, value, locale) : value;
}

export function localizedList(ids: string[], locale: Locale): string {
  return ids
    .map((id) => {
      const r = BODY_REGIONS.find((b) => b.id === id);
      return r ? r.label[locale] : id;
    })
    .join(", ");
}

export function flowStepCount(session: IntakeSession): number {
  if (session.scenario === "consent") return 0;
  return FLOW_ORDER[session.scenario].length;
}

export function sessionFieldValue(session: IntakeSession, key: string): string {
  return answerValue(session, key);
}
