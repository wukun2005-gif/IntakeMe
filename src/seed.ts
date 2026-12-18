import type {
  AnswerRecord,
  Channel,
  ConsentId,
  EligibilityResult,
  ExceptionItem,
  ExceptionReason,
  FlowScenario,
  IntakeSession,
  Locale,
  QualitySuggestion,
  SessionMode,
  SessionStatus,
  Track,
  TranscriptEntry,
  Verify,
} from "./types";
import {
  ALL_STEPS,
  FLOW_ORDER,
  answerDisplay,
  getStep,
} from "./flows";
import {
  CONSENT_DEFS,
  EXCEPTION_CATALOG,
  SERVICE_DATE_LABEL,
  consentDef,
} from "./rules";
import {
  buildClinicalRecord,
  buildPreopRecord,
  createFreshSession,
  emptySession,
  initialConsents,
  makeWriteBack,
  uid,
  writeBackFieldLabels,
} from "./engine";

const NOW = Date.now();
const ago = (mins: number) => new Date(NOW - mins * 60000).toISOString();

function ans(
  key: string,
  value: string | string[],
  track: Track,
  verify: Verify,
  locale: Locale,
  at: string,
  source: "patient" | "staff" = "patient",
  displayOverride?: string
): AnswerRecord {
  let display = displayOverride ?? "";
  if (!display) {
    const step = Object.values(ALL_STEPS).find((st) => st.fieldKey === key);
    display =
      step?.kind === "confirm"
        ? value === "change"
          ? locale === "es"
            ? "Cambiar"
            : "Change"
          : locale === "es"
            ? "Confirmado"
            : "Confirmed"
        : step
          ? answerDisplay(step, value, locale)
          : String(value);
  }
  return { key, value, display, track, verify, locale, source, at };
}

function addAnswers(session: IntakeSession, records: AnswerRecord[]): void {
  for (const r of records) {
    session.answers[r.key] = r;
    if (!session.order.includes(r.key)) session.order.push(r.key);
  }
}

function autoTranscript(
  session: IntakeSession,
  extras: Array<{ role: TranscriptEntry["role"]; text: string; locale?: Locale }> = [],
  opening?: { text: string; locale?: Locale }
): TranscriptEntry[] {
  const out: TranscriptEntry[] = [];
  const base = new Date(session.createdAt).getTime();
  let i = 0;
  const tick = () => new Date(base + (i += 1) * 20000).toISOString();

  if (opening) {
    out.push({ id: uid("T"), at: tick(), role: "ai", text: opening.text, locale: opening.locale });
  }
  if (session.scenario !== "consent") {
    const flowSteps = (FLOW_ORDER[session.scenario as FlowScenario] ?? []).map((id) => ALL_STEPS[id]);
    for (const key of session.order) {
      const a = session.answers[key];
      if (!a) continue;
      const step = flowSteps.find((st) => st.fieldKey === key);
      if (step && !key.startsWith("confirm.")) {
        out.push({
          id: uid("T"),
          at: tick(),
          role: "ai",
          text: step.prompt[a.locale] ?? step.prompt.en,
          locale: a.locale,
        });
      }
      out.push({ id: uid("T"), at: tick(), role: "patient", text: a.display, locale: a.locale });
    }
  }
  for (const ex of extras) {
    out.push({ id: uid("T"), at: tick(), role: ex.role, text: ex.text, locale: ex.locale });
  }
  return out;
}

function auditSeed(
  session: IntakeSession,
  type: IntakeSession["audit"][number]["type"],
  actor: string,
  detail: string,
  at: string
) {
  session.audit.push({ id: uid("A"), at, sessionId: session.id, type, actor, detail });
}

/* ------------------------------------------------------------------ */
/* New-patient builder                                                 */
/* ------------------------------------------------------------------ */

interface NewPatientOpts {
  id: string;
  name: string;
  channel: Channel;
  locale: Locale;
  createdAgo: number;
  updatedAgo: number;
  legalName: string;
  dob: string;
  address: string;
  phone: string;
  payer?: string;
  memberId?: string;
  status: SessionStatus;
  stepId: string;
  eligibility?: EligibilityResult;
  consents?: Partial<Record<ConsentId, "signed" | "declined" | "pending">>;
  mode?: SessionMode;
  assignedTo?: string;
  extraFields?: AnswerRecord[];
  staffMemberId?: boolean;
  identityState?: Verify;
}

function newPatientSeed(o: NewPatientOpts): IntakeSession {
  const createdAt = ago(o.createdAgo);
  const updatedAt = ago(o.updatedAgo);
  const s = emptySession({
    id: o.id,
    patientName: o.name,
    channel: o.channel,
    scenario: "new-patient",
    locale: o.locale,
    status: o.status,
    stepId: o.stepId,
    mode: o.mode ?? "ai",
    assignedTo: o.assignedTo,
    createdAt,
    updatedAt,
    identity: {
      state: o.identityState ?? "V1",
      identifiers: ["name", "DOB", ...(o.memberId ? ["member ID"] : [])],
    },
    consents: initialConsents(o.locale, o.consents ?? {}, o.legalName, updatedAt),
    eligibility: o.eligibility,
  });
  const list: AnswerRecord[] = [
    ans("language", o.locale, "T1", "V0", o.locale === "es" ? "es" : "en", createdAt, "patient", o.locale === "es" ? "Español" : "English"),
    ans("legalName", o.legalName, "T1", "V0", o.locale, updatedAt, "patient"),
    ans("dob", o.dob, "T1", "V0", o.locale, updatedAt, "patient"),
    ans("address", o.address, "T1", "V0", o.locale, updatedAt, "patient"),
    ans("phone", o.phone, "T1", "V0", o.locale, updatedAt, "patient"),
  ];
  if (o.payer && o.payer !== "selfpay") {
    const pdef = getStep("payer");
    list.push(
      ans("payer", o.payer, "T1", "V0", o.locale, updatedAt, "patient", pdef?.options?.find((x) => x.value === o.payer)?.label[o.locale] ?? o.payer)
    );
    if (o.memberId) {
      list.push(
        ans(
          "memberId",
          o.memberId,
          "T1",
          o.staffMemberId ? "V3" : "V0",
          o.locale,
          updatedAt,
          o.staffMemberId ? "staff" : "patient"
        )
      );
    }
  } else if (o.payer === "selfpay") {
    const pdef = getStep("payer");
    list.push(
      ans("payer", "selfpay", "T1", "V0", o.locale, updatedAt, "patient", pdef?.options?.find((x) => x.value === "selfpay")?.label[o.locale] ?? "Self-pay")
    );
  }
  if (o.extraFields) list.push(...o.extraFields);
  addAnswers(s, list);
  return s;
}

function activeEligibility(
  payer: string,
  memberId: string,
  checkedAt: string,
  copay: number,
  deductibleRemaining: number,
  plan: string
): EligibilityResult {
  return {
    status: "active",
    code: "1",
    payer,
    plan,
    checkedAt,
    serviceDate: SERVICE_DATE_LABEL,
    memberId,
    copay,
    deductibleRemaining,
  };
}

/* ------------------------------------------------------------------ */
/* Established builder                                                 */
/* ------------------------------------------------------------------ */

interface EstOpts {
  id: string;
  name: string;
  channel: Channel;
  locale: Locale;
  createdAgo: number;
  updatedAgo: number;
  status: SessionStatus;
  stepId: string;
  answers: AnswerRecord[];
  eligibility?: EligibilityResult;
  consents?: Partial<Record<ConsentId, "signed" | "declined" | "pending">>;
  mode?: SessionMode;
  assignedTo?: string;
  gate?: "G0" | "G1";
  gateReason?: IntakeSession["gateReason"];
  interpreterNeeded?: boolean;
}

function establishedSeed(o: EstOpts): IntakeSession {
  const createdAt = ago(o.createdAgo);
  const updatedAt = ago(o.updatedAgo);
  const s = emptySession({
    id: o.id,
    patientName: o.name,
    channel: o.channel,
    scenario: "established",
    locale: o.locale,
    status: o.status,
    stepId: o.stepId,
    mode: o.mode ?? "ai",
    assignedTo: o.assignedTo,
    gate: o.gate ?? "G0",
    gateReason: o.gateReason ?? "",
    createdAt,
    updatedAt,
    identity: { state: "V1", identifiers: ["name", "DOB", "member ID"] },
    eligibility: o.eligibility,
    consents: initialConsents(
      o.locale,
      o.consents ?? {
        consent_to_treat: "signed",
        npp_ack: "signed",
        financial_policy: "signed",
        telehealth: "pending",
      },
      o.name,
      "2026-11-12T15:02:00.000Z"
    ),
    flags: { interpreterNeeded: o.interpreterNeeded },
    onFile: {
      address: "2450 NW 7th St, Miami, FL 33125",
      phone: "(305) 555-0182",
      pharmacy: "CVS Pharmacy — 1200 SW 8th St, Miami, FL 33135",
      insurance: "Aetna PPO · Active on file · verified Nov 12, 2026",
    },
  });
  addAnswers(s, o.answers);
  return s;
}

/* ------------------------------------------------------------------ */
/* Seed factory                                                        */
/* ------------------------------------------------------------------ */

export interface SeedResult {
  sessions: IntakeSession[];
  exceptions: ExceptionItem[];
  suggestions: QualitySuggestion[];
}

export function buildSeed(): SeedResult {
  const sessions: IntakeSession[] = [];
  const exceptions: ExceptionItem[] = [];

  /* --- S-2041 Rosa Delgado · phone · Spanish · inactive plan handoff --- */
  {
    const created = ago(18);
    const updated = ago(3);
    const s = newPatientSeed({
      id: "S-2041",
      name: "Rosa Delgado",
      channel: "phone",
      locale: "es",
      createdAgo: 18,
      updatedAgo: 3,
      legalName: "Rosa Delgado",
      dob: "1974-09-03",
      address: "310 NW 22nd Ave, Miami, FL 33125",
      phone: "(305) 555-0119",
      payer: "aetna",
      memberId: "AET4820101",
      status: "handoff",
      stepId: "eligibility",
      eligibility: {
        status: "inactive",
        code: "65",
        payer: "Aetna PPO",
        plan: "Aetna Choice POS II",
        checkedAt: updated,
        serviceDate: SERVICE_DATE_LABEL,
        memberId: "AET4820101",
      },
    });
    s.exceptionIds = ["EX-301"];
    s.transcript = autoTranscript(s, [
      {
        role: "system",
        text: "270 eligibility request sent · Aetna PPO · AET4820101 · service date Dec 18, 2026 (ES)",
      },
      {
        role: "system",
        text: "271 response code 65 · plan not active for the date of service (ES)",
        locale: "es",
      },
      {
        role: "ai",
        text: "Su plan no está activo para la fecha de la cita. No podemos confirmar cobertura ahora. Le paso con un registrador bilingüe; su información y el código de respuesta viajan con la transferencia. Nada se escribe en su expediente hasta que una persona lo confirme.",
        locale: "es",
      },
      { role: "system", text: "Exception EX-301 opened · ELIG-INACTIVE · owner Billing / Eligibility" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Inbound call · intent: new patient registration · language: Spanish", created);
    auditSeed(s, "answer", "IntakeMe session engine", "Identity fields captured (name, DOB, address, phone) as V0 / T1", updated);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility response: inactive for service date · code 65 · Aetna PPO · AET4820101", updated);
    auditSeed(s, "exception", "IntakeMe session engine", "Exception EX-301 opened (ELIG-INACTIVE) · owner Billing / Eligibility · transferred to bilingual registrar", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-301",
      sessionId: "S-2041",
      patientName: "Rosa Delgado",
      reason: "ELIG-INACTIVE",
      track: "T1",
      owner: "Billing / Eligibility",
      nextStep: EXCEPTION_CATALOG["ELIG-INACTIVE"].nextStep,
      detail:
        "271 response code 65: plan not active on Dec 18, 2026. Member ID AET4820101 · Aetna PPO. Patient speaks Spanish; transfer kept language and answers.",
      language: "es",
      createdAt: ago(3),
      status: "open",
    });
  }

  /* --- S-2042 Marcus Bell · clinical · pending review with red flag --- */
  {
    const at = ago(14);
    const s = emptySession({
      id: "S-2042",
      patientName: "Marcus Bell",
      channel: "web",
      scenario: "clinical",
      locale: "en",
      status: "pending_review",
      stepId: "clinicalReview",
      createdAt: ago(26),
      updatedAt: at,
      identity: { state: "V1", identifiers: ["name", "DOB", "member ID"] },
      consents: initialConsents("en", {
        consent_to_treat: "signed",
        npp_ack: "signed",
        financial_policy: "signed",
        telehealth: "pending",
      }, "Marcus Bell", "2026-12-02T14:18:00.000Z"),
    });
    addAnswers(s, [
      ans("medications", ["metformin", "lisinopril"], "T2", "V0", "en", at),
      ans(
        "chiefComplaint",
        "I've been getting short of breath when I walk up stairs, and my chest feels tight.",
        "T2",
        "V0",
        "en",
        at
      ),
      ans("ccDuration", "weeks", "T2", "V0", "en", at),
      ans("ccRadiation", ["breathing"], "T2", "V0", "en", at),
      ans("bodyMap", ["chest"], "T2", "V0", "en", at),
      ans("allergies", ["penicillin"], "T2", "V0", "en", at),
    ]);
    s.clinical = buildClinicalRecord(s);
    s.flags.redFlag = s.clinical.redFlag;
    s.transcript = autoTranscript(s, [
      {
        role: "system",
        text: "Clinical intake submitted as a pending-confirmation record — not a clinical fact (T2 · V0 · A1)",
      },
      {
        role: "system",
        text: "Red-flag answers surfaced to the clinical queue for human review — no auto-triage",
      },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Pre-visit web link opened · matched to Dec 18 appointment", ago(26));
    auditSeed(s, "answer", "IntakeMe session engine", "6 clinical fields captured as T2 / V0 (patient-reported, pending confirmation)", at);
    auditSeed(s, "session", "IntakeMe session engine", "Submitted as pending-confirmation record → rooming queue; red flag flagged for human review (no diagnosis, no triage)", at);
    sessions.push(s);
  }

  /* --- S-2043 Hannah Cole · consent web · declined consent to treat --- */
  {
    const at = ago(22);
    const s = emptySession({
      id: "S-2043",
      patientName: "Hannah Cole",
      channel: "web",
      scenario: "consent",
      locale: "en",
      status: "blocked",
      stepId: "",
      gate: "G1",
      gateReason: "consent_declined",
      createdAt: ago(30),
      updatedAt: at,
      identity: { state: "V1", identifiers: ["name", "DOB"] },
      consents: initialConsents(
        "en",
        {
          consent_to_treat: "declined",
          npp_ack: "signed",
          financial_policy: "signed",
          telehealth: "pending",
        },
        "Hannah Cole",
        at
      ),
    });
    s.exceptionIds = ["EX-304"];
    s.transcript = [
      {
        id: uid("T"),
        at: ago(29),
        role: "system",
        text: "Consent center opened · 4 consent items · required set: consent to treat, NPP acknowledgment, financial policy",
      },
      { id: uid("T"), at: ago(25), role: "system", text: "NPP acknowledgment signed (v2026.1 · en)" },
      { id: uid("T"), at: ago(23), role: "system", text: "Assignment of benefits & financial policy signed (v2026.1 · en)" },
      { id: uid("T"), at: at, role: "system", text: "Consent to treatment declined (v2026.1 · en)" },
      {
        id: uid("T"),
        at: at,
        role: "ai",
        text: "Gate G1 is closed because consent to treatment was declined. Nothing is written to your record. A compliance specialist will explain what happens next.",
      },
    ];
    auditSeed(s, "session", "IntakeMe entry", "Consent center opened · web link · English", ago(30));
    auditSeed(s, "consent", "Patient", "NPP acknowledgment signed · v2026.1 · en", ago(25));
    auditSeed(s, "consent", "Patient", "Assignment of benefits & financial policy signed · v2026.1 · en", ago(23));
    auditSeed(s, "consent", "Patient", "Consent to treatment declined · v2026.1 · en", at);
    auditSeed(s, "gate", "IntakeMe gate", "Gate G1 closed (consent_declined) · all tracks capped at A1 · exception EX-304 opened", at);
    sessions.push(s);
    exceptions.push({
      id: "EX-304",
      sessionId: "S-2043",
      patientName: "Hannah Cole",
      reason: "CONSENT-DECLINED",
      track: "T4",
      owner: "Compliance",
      nextStep: EXCEPTION_CATALOG["CONSENT-DECLINED"].nextStep,
      detail:
        "Consent to treatment declined in session S-2043. NPP acknowledgment and financial policy signed; telehealth pending. Nothing written back.",
      language: "en",
      createdAt: at,
      status: "open",
    });
  }

  /* --- S-2044 Robert Hayes · new patient web · eligibility timeout --- */
  {
    const created = ago(42);
    const updated = ago(12);
    const s = newPatientSeed({
      id: "S-2044",
      name: "Robert Hayes",
      channel: "web",
      locale: "en",
      createdAgo: 42,
      updatedAgo: 12,
      legalName: "Robert Hayes",
      dob: "1962-01-22",
      address: "77 Pine St, Orlando, FL 32801",
      phone: "(407) 555-0163",
      payer: "aetna",
      memberId: "AET4820999",
      status: "handoff",
      stepId: "eligibility",
      eligibility: {
        status: "timeout",
        code: "TIMEOUT",
        payer: "Aetna PPO",
        plan: "Aetna Choice POS II",
        checkedAt: updated,
        serviceDate: SERVICE_DATE_LABEL,
        memberId: "AET4820999",
      },
    });
    s.exceptionIds = ["EX-302"];
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 eligibility request sent · Aetna PPO · AET4820999 · service date Dec 18, 2026" },
      { role: "system", text: "No 271 response within 20s — timeout. Treated as a failure, not a coverage answer." },
      {
        role: "ai",
        text: "The eligibility service didn't respond in time, so we can't confirm your coverage right now. This is not a denial. A billing specialist will retry the check and follow up — nothing is written to your record until a person confirms it.",
      },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Web intake link opened · new patient registration", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility timeout after 20s · no 271 response · member ID AET4820999", updated);
    auditSeed(s, "exception", "IntakeMe session engine", "Exception EX-302 opened (ELIG-TIMEOUT) · owner Billing / Eligibility", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-302",
      sessionId: "S-2044",
      patientName: "Robert Hayes",
      reason: "ELIG-TIMEOUT",
      track: "T1",
      owner: "Billing / Eligibility",
      nextStep: EXCEPTION_CATALOG["ELIG-TIMEOUT"].nextStep,
      detail: "No 271 response within 20s for AET4820999 · Aetna PPO. Treated as failure, not as a coverage answer.",
      language: "en",
      createdAt: updated,
      status: "open",
    });
  }

  /* --- S-2045 Dana Kim · phone · ambiguous identity --- */
  {
    const created = ago(65);
    const updated = ago(35);
    const s = newPatientSeed({
      id: "S-2045",
      name: "Dana Kim",
      channel: "phone",
      locale: "en",
      createdAgo: 65,
      updatedAgo: 35,
      legalName: "Dana Kim",
      dob: "1990-06-15",
      address: "410 Lakeview Dr, Tampa, FL 33602",
      phone: "(813) 555-0175",
      status: "handoff",
      stepId: "legalName",
      identityState: "V0",
    });
    s.exceptionIds = ["EX-303"];
    s.transcript = autoTranscript(s, [
      { role: "system", text: "Identity match attempted with 2 identifiers (name + DOB)" },
      {
        role: "system",
        text: "Ambiguous match: 2 records match — Dana Kim (MRN 884102) and Dana J. Kim (MRN 884119). No write-back.",
      },
      {
        role: "ai",
        text: "We found more than one record that could match you. I'm routing your session to the front desk so a team member can confirm which record is yours — nothing has been changed or written.",
      },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Inbound call · new patient registration · English", created);
    auditSeed(s, "verification", "Identity matcher", "Ambiguous match on name + DOB · candidates MRN 884102, MRN 884119 · no write-back", updated);
    auditSeed(s, "exception", "IntakeMe session engine", "Exception EX-303 opened (ID-AMBIGUOUS) · owner Front desk", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-303",
      sessionId: "S-2045",
      patientName: "Dana Kim",
      reason: "ID-AMBIGUOUS",
      track: "T1",
      owner: "Front desk",
      nextStep: EXCEPTION_CATALOG["ID-AMBIGUOUS"].nextStep,
      detail:
        "Two records match name + DOB: Dana Kim (MRN 884102) and Dana J. Kim (MRN 884119). Identity remains V0; no write-back attempted.",
      language: "en",
      createdAt: updated,
      status: "open",
    });
  }

  /* --- S-2046 Minh Tran · SMS · language pack unavailable --- */
  {
    const created = ago(48);
    const updated = ago(40);
    const s = establishedSeed({
      id: "S-2046",
      name: "Minh Tran",
      channel: "sms",
      locale: "en",
      createdAgo: 48,
      updatedAgo: 40,
      status: "handoff",
      stepId: "",
      gate: "G1",
      gateReason: "language_unmet",
      interpreterNeeded: true,
      answers: [],
    });
    s.exceptionIds = ["EX-305"];
    s.transcript = [
      { id: uid("T"), at: created, role: "system", text: "SMS follow-up link opened · established patient · matched to Dec 18 visit" },
      { id: uid("T"), at: created, role: "system", text: "Language requested: Vietnamese — no reviewed language pack available" },
      {
        id: uid("T"),
        at: updated,
        role: "ai",
        text: "A qualified interpreter will continue this intake with you. Your session is paused and routed to interpreter services — consent and clinical text are never machine-translated.",
      },
    ];
    auditSeed(s, "session", "IntakeMe entry", "SMS follow-up link opened · established patient · preferred language on file: Vietnamese", created);
    auditSeed(s, "gate", "IntakeMe gate", "Language pack not reviewed (vi) · Gate G1 · routed to interpreter services with full context", updated);
    auditSeed(s, "exception", "IntakeMe session engine", "Exception EX-305 opened (LANG-NO-PACK) · owner Interpreter services", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-305",
      sessionId: "S-2046",
      patientName: "Minh Tran",
      reason: "LANG-NO-PACK",
      track: "T4",
      owner: "Interpreter services",
      nextStep: EXCEPTION_CATALOG["LANG-NO-PACK"].nextStep,
      detail: "Patient requested Vietnamese at session start; no reviewed pack. Gate G1; interpreter queue keeps full session context.",
      language: "vi",
      createdAt: updated,
      status: "open",
    });
  }

  /* --- S-2047 Carmen Ruiz · established SMS · Spanish · written auto --- */
  {
    const created = ago(300);
    const updated = ago(220);
    const at = updated;
    const s = establishedSeed({
      id: "S-2047",
      name: "Carmen Ruiz",
      channel: "sms",
      locale: "es",
      createdAgo: 300,
      updatedAgo: 220,
      status: "written",
      stepId: "estReview",
      eligibility: activeEligibility("Aetna PPO", "AET4820193", "2026-11-12T15:05:00.000Z", 25, 350, "Aetna Choice POS II"),
      answers: [
        ans("confirm.address", "same", "T3", "V0", "es", at),
        ans("confirm.phone", "same", "T3", "V0", "es", at),
        ans("confirm.pharmacy", "change", "T3", "V0", "es", at),
        ans("pharmacy", "Walgreens — 2501 SW 8th St, Miami, FL 33135", "T3", "V0", "es", at),
        ans("confirm.insurance", "same", "T3", "V0", "es", at),
        ans("visitReason", "bp", "T3", "V0", "es", at),
        ans("medChanges", ["none"], "T3", "V0", "es", at),
        ans("allergyChanges", "no", "T3", "V0", "es", at),
        ans("careGap", "yes", "T3", "V0", "es", at),
      ],
    });
    s.writeBack = makeWriteBack(s, "WB-1007", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "SMS link opened 3 days before follow-up · record matched · record shows what is on file, asks only what changed" },
      { role: "system", text: "Visit-specific update staged → front desk confirmed → written to PM/EHR with audit WB-1007" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "SMS follow-up link opened · established patient · Spanish from record", created);
    auditSeed(s, "answer", "IntakeMe session engine", "Confirmed address, phone, insurance; changed pharmacy; visit-specific answers captured (T3)", at);
    auditSeed(s, "writeback", "Write-back adapter", "Changed fields staged for front-desk confirmation · audit WB-1007", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1007 · 5 changed fields · triggers: rooming queue, front desk queue", updated);
    sessions.push(s);
  }

  /* --- S-2048 Aisha Bello · new patient web · English · written auto --- */
  {
    const created = ago(380);
    const updated = ago(360);
    const s = newPatientSeed({
      id: "S-2048",
      name: "Aisha Bello",
      channel: "web",
      locale: "en",
      createdAgo: 380,
      updatedAgo: 360,
      legalName: "Aisha Bello",
      dob: "1991-02-08",
      address: "1200 Brickell Ave, Apt 908, Miami, FL 33131",
      phone: "(305) 555-0122",
      payer: "bcbs",
      memberId: "BCB5512094",
      status: "written",
      stepId: "review",
      eligibility: activeEligibility("Blue Cross Blue Shield HMO", "BCB5512094", updated, 20, 500, "BCBS HMO Select"),
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "pending" },
    });
    s.writeBack = makeWriteBack(s, "WB-1008", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 sent · BCB5512094 · BCBS HMO" },
      { role: "system", text: "271 response code 1 · active for Dec 18, 2026 · copay $20 · deductible remaining $500" },
      { role: "system", text: "Gate G0 · separate consents signed · staged → front desk confirmed → written (WB-1008)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Web intake link opened · new patient registration", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility active · code 1 · BCBS HMO · BCB5512094", updated);
    auditSeed(s, "consent", "Patient", "3 required consents signed separately · v2026.1 · en", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1008 · front-desk confirmed · billing pre-check triggered", updated);
    sessions.push(s);
  }

  /* --- S-2049 Thomas Becker · clinical web · clinician confirmed & written --- */
  {
    const created = ago(440);
    const updated = ago(400);
    const at = updated;
    const s = emptySession({
      id: "S-2049",
      patientName: "Thomas Becker",
      channel: "web",
      scenario: "clinical",
      locale: "en",
      status: "written",
      stepId: "clinicalReview",
      createdAt: created,
      updatedAt: updated,
      identity: { state: "V1", identifiers: ["name", "DOB", "member ID"] },
      consents: initialConsents("en", {
        consent_to_treat: "signed",
        npp_ack: "signed",
        financial_policy: "signed",
        telehealth: "pending",
      }, "Thomas Becker", "2026-11-20T10:00:00.000Z"),
    });
    addAnswers(s, [
      ans("medications", ["atorvastatin"], "T2", "V0", "en", at),
      ans("chiefComplaint", "Routine blood pressure follow-up. No new symptoms.", "T2", "V0", "en", at),
      ans("ccDuration", "weeks", "T2", "V0", "en", at),
      ans("ccRadiation", ["none"], "T2", "V0", "en", at),
      ans("allergies", ["nka"], "T2", "V0", "en", at),
    ]);
    s.clinical = buildClinicalRecord(s);
    s.clinical.stage = "confirmed";
    s.clinical.items = s.clinical.items.map((it) => ({ ...it, verify: "V4" }));
    s.writeBack = makeWriteBack(s, "WB-1009", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "Clinical intake submitted as pending-confirmation record (T2 · V0 · A1)" },
      { role: "system", text: "MA/nurse structured the record (T2 · V3 · A2)" },
      { role: "system", text: "Clinician confirmed each item (T2 · V4 · A3) → written to rooming/clinical prep (WB-1009)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Pre-visit web link opened · matched to Nov 24 visit", created);
    auditSeed(s, "answer", "IntakeMe session engine", "Clinical fields captured as T2 / V0 pending confirmation", updated);
    auditSeed(s, "verification", "M. Okafor · MA", "Structured pending-confirmation record · T2 / V3 · A2", updated);
    auditSeed(s, "verification", "Dr. S. Patel · Clinician", "Confirmed 5 clinical items · T2 / V4 · A3", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1009 · rooming queue + clinical prep triggered", updated);
    sessions.push(s);
  }

  /* --- S-2050 Grace Park · new patient web · staged, awaiting confirmation --- */
  {
    const created = ago(25);
    const updated = ago(8);
    const s = newPatientSeed({
      id: "S-2050",
      name: "Grace Park",
      channel: "web",
      locale: "en",
      createdAgo: 25,
      updatedAgo: 8,
      legalName: "Grace Park",
      dob: "1985-11-30",
      address: "88 Harbor View Rd, Miami, FL 33133",
      phone: "(305) 555-0136",
      payer: "uhc",
      memberId: "UHC7731045",
      status: "staged",
      stepId: "review",
      eligibility: activeEligibility("UnitedHealthcare", "UHC7731045", updated, 30, 420, "UHC Choice Plus"),
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "signed" },
    });
    s.writeBack = makeWriteBack(s, "WB-1010", "staged", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 sent · UHC7731045 · UnitedHealthcare" },
      { role: "system", text: "271 response code 1 · active for Dec 18, 2026 · copay $30 · deductible remaining $420" },
      { role: "system", text: "Gate G0 · 4 separate consents signed · administrative fields staged for front-desk confirmation (WB-1010)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Web intake link opened · new patient registration", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility active · code 1 · UnitedHealthcare · UHC7731045", updated);
    auditSeed(s, "consent", "Patient", "4 consents signed separately (incl. telehealth) · v2026.1 · en", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Administrative fields staged — awaiting front-desk confirmation · audit WB-1010", updated);
    sessions.push(s);
  }

  /* --- S-2051 Luis Ortega · phone · Spanish · human takeover resolved --- */
  {
    const created = ago(600);
    const updated = ago(520);
    const s = newPatientSeed({
      id: "S-2051",
      name: "Luis Ortega",
      channel: "phone",
      locale: "es",
      createdAgo: 600,
      updatedAgo: 520,
      legalName: "Luis Ortega",
      dob: "1968-03-17",
      address: "920 SW 27th Ave, Miami, FL 33135",
      phone: "(305) 555-0155",
      payer: "aetna",
      memberId: "AET4820193",
      staffMemberId: true,
      status: "written",
      stepId: "review",
      mode: "human",
      assignedTo: "A. Rivera · Bilingual Registrar",
      eligibility: activeEligibility("Aetna PPO", "AET4820193", updated, 25, 350, "Aetna Choice POS II"),
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "pending" },
    });
    s.exceptionIds = ["EX-307"];
    s.writeBack = makeWriteBack(s, "WB-1011", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 sent · AET4820105 · Aetna PPO" },
      { role: "system", text: "271 response code 65 · plan not active for the date of service" },
      { role: "system", text: "Exception opened · transferred to bilingual registrar with context" },
      { role: "human", text: "Hola, soy A. Rivera, registradora bilingüe. Revisé su tarjeta con usted: el member ID correcto es AET4820193. Voy a volver a verificar su cobertura ahora.", locale: "es" },
      { role: "system", text: "Registrar corrected member ID (source: staff) and re-ran 270/271 · active code 1 for Dec 18, 2026" },
      { role: "system", text: "Staged administrative fields → registrar confirmed → written to PM/EHR (WB-1011)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Inbound call · new patient registration · Spanish", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility response: inactive · code 65 · AET4820105", ago(560));
    auditSeed(s, "takeover", "A. Rivera · Bilingual Registrar", "Human takeover accepted · AI questioning stopped · full context and language retained", ago(545));
    auditSeed(s, "answer", "A. Rivera · Bilingual Registrar", "Member ID corrected by staff: AET4820105 → AET4820193 (T1 · V3 · source staff)", updated);
    auditSeed(s, "verification", "A. Rivera · Bilingual Registrar", "Eligibility re-run: active for service date · code 1 · AET4820193", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1011 · front desk + billing pre-check triggered", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-307",
      sessionId: "S-2051",
      patientName: "Luis Ortega",
      reason: "ELIG-INACTIVE",
      track: "T1",
      owner: "Billing / Eligibility",
      nextStep: EXCEPTION_CATALOG["ELIG-INACTIVE"].nextStep,
      detail: "271 response code 65 for AET4820105 · Aetna PPO. Transferred to bilingual registrar.",
      language: "es",
      createdAt: ago(560),
      status: "resolved",
      resolution: "Member ID corrected to AET4820193; eligibility re-run: active for service date (271 code 1).",
      resolvedAt: updated,
      resolvedBy: "A. Rivera · Bilingual Registrar",
    });
  }

  /* --- S-2052 David Cohen · established SMS · English · written auto --- */
  {
    const updated = ago(640);
    const at = updated;
    const s = establishedSeed({
      id: "S-2052",
      name: "David Cohen",
      channel: "sms",
      locale: "en",
      createdAgo: 700,
      updatedAgo: 640,
      status: "written",
      stepId: "estReview",
      eligibility: activeEligibility("Aetna PPO", "AET4820193", "2026-11-12T15:05:00.000Z", 25, 350, "Aetna Choice POS II"),
      answers: [
        ans("confirm.address", "same", "T3", "V0", "en", at),
        ans("confirm.phone", "change", "T3", "V0", "en", at),
        ans("phone", "(305) 555-0177", "T3", "V0", "en", at),
        ans("confirm.pharmacy", "same", "T3", "V0", "en", at),
        ans("confirm.insurance", "same", "T3", "V0", "en", at),
        ans("visitReason", "diabetes", "T3", "V0", "en", at),
        ans("medChanges", ["dose"], "T3", "V0", "en", at),
        ans("medChangeDetail", "Metformin increased from 500 mg to 1000 mg last week.", "T3", "V0", "en", at),
        ans("allergyChanges", "no", "T3", "V0", "en", at),
        ans("careGap", "yes", "T3", "V0", "en", at),
      ],
    });
    s.writeBack = makeWriteBack(s, "WB-1012", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "SMS link opened · record matched · English from record" },
      { role: "system", text: "Only changed fields captured (phone, medication dose) → staged → confirmed → written (WB-1012)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "SMS follow-up link opened · established patient · English", ago(700));
    auditSeed(s, "answer", "IntakeMe session engine", "Confirmed unchanged fields; captured phone change + medication dose change (T3)", at);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1012 · rooming queue + front desk queue triggered", updated);
    sessions.push(s);
  }

  /* --- S-2053 Priya Nair · new patient web · write-back field rejected --- */
  {
    const created = ago(80);
    const updated = ago(50);
    const s = newPatientSeed({
      id: "S-2053",
      name: "Priya Nair",
      channel: "web",
      locale: "en",
      createdAgo: 80,
      updatedAgo: 50,
      legalName: "Priya Nair",
      dob: "1989-07-21",
      address: "3000 NE 190th St, Aventura, FL 33180",
      phone: "3055550190",
      payer: "aetna",
      memberId: "AET4820193",
      status: "staged",
      stepId: "review",
      eligibility: activeEligibility("Aetna PPO", "AET4820193", updated, 25, 350, "Aetna Choice POS II"),
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "pending" },
    });
    s.exceptionIds = ["EX-306"];
    s.writeBack = {
      auditId: "WB-1013",
      status: "failed",
      at: updated,
      fields: writeBackFieldLabels(s),
      triggers: [],
      rejectedFields: ["phone"],
    };
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 sent · AET4820193 · Aetna PPO" },
      { role: "system", text: "271 response code 1 · active for Dec 18, 2026" },
      { role: "system", text: "Front-desk confirmation recorded → write-back attempted (WB-1013)" },
      { role: "system", text: "EHR/PM adapter rejected field `phone` (expected E.164). 8 fields committed; item routed to exception queue — staff completes without re-asking the patient." },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Web intake link opened · new patient registration", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility active · code 1 · Aetna PPO · AET4820193", updated);
    auditSeed(s, "consent", "Patient", "3 required consents signed separately · v2026.1 · en", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Partial write-back WB-1013 · field `phone` rejected by EHR/PM adapter · exception EX-306 opened", updated);
    sessions.push(s);
    exceptions.push({
      id: "EX-306",
      sessionId: "S-2053",
      patientName: "Priya Nair",
      reason: "WB-REJECTED",
      track: "T1",
      owner: "Front desk",
      nextStep: EXCEPTION_CATALOG["WB-REJECTED"].nextStep,
      detail:
        "EHR/PM adapter rejected `phone` (expected E.164). 8 other fields committed under WB-1013; complete the rejected field manually from the session record.",
      language: "en",
      createdAt: updated,
      status: "open",
    });
  }

  /* --- S-2054 Mei Lin · consent center · Spanish · optional telehealth declined --- */
  {
    const created = ago(760);
    const updated = ago(700);
    const s = emptySession({
      id: "S-2054",
      patientName: "Mei Lin",
      channel: "web",
      scenario: "consent",
      locale: "es",
      status: "written",
      stepId: "",
      gate: "G0",
      createdAt: created,
      updatedAt: updated,
      identity: { state: "V1", identifiers: ["name", "DOB"] },
      consents: initialConsents(
        "es",
        {
          consent_to_treat: "signed",
          npp_ack: "signed",
          financial_policy: "signed",
          telehealth: "declined",
        },
        "Mei Lin",
        updated
      ),
    });
    s.writeBack = makeWriteBack(s, "WB-1014", "written", updated);
    s.transcript = [
      { id: uid("T"), at: created, role: "system", text: "Centro de consentimientos abierto · 4 documentos separados · español" },
      { id: uid("T"), at: updated, role: "system", text: "3 de 4 firmados; telesalud rechazado (opcional) · Gate G0 · registro de consentimiento escrito (WB-1014)" },
    ];
    auditSeed(s, "session", "IntakeMe entry", "Consent center opened · Spanish", created);
    auditSeed(s, "consent", "Patient", "Consent to treatment, NPP acknowledgment, financial policy signed · v2026.1 · es", updated);
    auditSeed(s, "consent", "Patient", "Telehealth consent declined (optional) · v2026.1 · es", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Consent record committed · audit WB-1014 · version, language, signer recorded · billing pre-check triggered", updated);
    sessions.push(s);
  }

  /* --- S-2055 Omar Haddad · phone · Medicaid · written auto --- */
  {
    const created = ago(860);
    const updated = ago(820);
    const s = newPatientSeed({
      id: "S-2055",
      name: "Omar Haddad",
      channel: "phone",
      locale: "en",
      createdAgo: 860,
      updatedAgo: 820,
      legalName: "Omar Haddad",
      dob: "1978-12-05",
      address: "5601 N University Dr, Tamarac, FL 33321",
      phone: "(954) 555-0111",
      payer: "medicaid",
      memberId: "MCD3098122",
      status: "written",
      stepId: "review",
      eligibility: activeEligibility("Medicaid", "MCD3098122", updated, 3, 0, "State Medicaid Managed Care"),
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "pending" },
    });
    s.writeBack = makeWriteBack(s, "WB-1015", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "270 sent · MCD3098122 · Medicaid" },
      { role: "system", text: "271 response code 1 · active for Dec 18, 2026 · copay $3" },
      { role: "system", text: "Gate G0 · 3 required consents signed · written to PM/EHR (WB-1015)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Inbound call · new patient registration · English", created);
    auditSeed(s, "verification", "Eligibility service (270/271)", "Eligibility active · code 1 · Medicaid · MCD3098122", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1015 · front desk + billing pre-check triggered", updated);
    sessions.push(s);
  }

  /* --- S-2056 Julia Santos · self-pay web · written auto --- */
  {
    const created = ago(960);
    const updated = ago(930);
    const s = newPatientSeed({
      id: "S-2056",
      name: "Julia Santos",
      channel: "web",
      locale: "en",
      createdAgo: 960,
      updatedAgo: 930,
      legalName: "Julia Santos",
      dob: "1996-05-19",
      address: "2150 Collins Ave, Apt 502, Miami Beach, FL 33139",
      phone: "(305) 555-0164",
      payer: "selfpay",
      status: "written",
      stepId: "review",
      consents: { consent_to_treat: "signed", npp_ack: "signed", financial_policy: "signed", telehealth: "pending" },
    });
    // Self-pay skips the checklist "payer" answer in the live flow; keep record consistent.
    s.eligibility = undefined;
    s.writeBack = makeWriteBack(s, "WB-1016", "written", updated);
    s.transcript = autoTranscript(s, [
      { role: "system", text: "Self-pay selected — no eligibility check needed; 270/271 skipped" },
      { role: "system", text: "Gate G0 · 3 required consents signed · written to PM/EHR (WB-1016)" },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Web intake link opened · new patient registration · self-pay", created);
    auditSeed(s, "consent", "Patient", "3 required consents signed separately · v2026.1 · en", updated);
    auditSeed(s, "writeback", "Write-back adapter", "Committed to PM/EHR · audit WB-1016 · front desk queue triggered · billing pre-check flagged self-pay", updated);
    sessions.push(s);
  }

  /* --- S-2057 Alan Whitaker · pre-op (in person) · pending nurse review + informed consent routed --- */
  {
    const created = ago(95);
    const updated = ago(40);
    const s = emptySession({
      id: "S-2057",
      patientName: "Alan Whitaker",
      channel: "web",
      scenario: "preop",
      locale: "en",
      status: "pending_review",
      stepId: "preopReview",
      createdAt: created,
      updatedAt: updated,
      identity: { state: "V1", identifiers: ["name", "DOB"] },
      eligibility: activeEligibility("Aetna PPO", "AET4820193", "2026-12-10T09:00:00.000Z", 25, 350, "Aetna Choice POS II"),
      consents: initialConsents(
        "en",
        {
          consent_to_treat: "signed",
          npp_ack: "signed",
          financial_policy: "signed",
          telehealth: "pending",
          informed_consent: "pending",
        },
        "Alan Whitaker",
        "2026-11-12T15:02:00.000Z"
      ),
      onFile: {
        address: "1830 Brickell Ave, Apt 9, Miami, FL 33129",
        phone: "(305) 555-0121",
        pharmacy: "CVS Pharmacy — 1200 SW 8th St, Miami, FL 33135",
        insurance: "Aetna PPO · Active on file · verified Dec 10, 2026",
        surgeryDate: "Dec 22, 2026",
      },
    });
    addAnswers(s, [
      ans("language", "en", "T1", "V0", "en", created, "patient", "English"),
      ans("preopIdentity", "confirm", "T3", "V0", "en", created, "patient"),
      ans("preopMode", "inperson", "T3", "V0", "en", updated, "patient"),
      ans(
        "preopHp",
        "Nothing has changed since my last visit. No new symptoms or hospital visits.",
        "T3",
        "V0",
        "en",
        updated,
        "patient"
      ),
      ans("preopMeds", ["lisinopril", "metformin"], "T3", "V0", "en", updated, "patient"),
      ans("preopAllergies", ["nka"], "T3", "V0", "en", updated, "patient"),
      ans("preopNpo", ["no_food", "no_drink"], "T3", "V0", "en", updated, "patient"),
      ans("preopRide", "family", "T3", "V0", "en", updated, "patient"),
    ]);
    s.clinical = buildPreopRecord(s);
    s.transcript = autoTranscript(s, [
      {
        role: "system",
        text: "Pre-op intake submitted as a pending-confirmation record — not a clinical fact (T3 · V0 · A1)",
      },
      {
        role: "system",
        text: "Informed consent (anesthesia/surgical) routed to the clinician for confirmation — not captured as a patient checkbox",
      },
    ]);
    auditSeed(s, "session", "IntakeMe entry", "Pre-op web link opened · triggered by surgery date Dec 22, 2026", created);
    auditSeed(s, "answer", "IntakeMe session engine", "Pre-op set captured: health changes, medications, allergies, NPO checklist (timestamped), ride home (T3 / V0)", updated);
    auditSeed(s, "session", "IntakeMe session engine", "Submitted as pending-confirmation record → nurse review; clinician confirms record + informed consent", updated);
    auditSeed(s, "consent", "IntakeMe session engine", "Informed consent routed to clinician — not captured as a patient checkbox", updated);
    sessions.push(s);
  }

  /* ------------------------------------------------------------------ */
  /* Fresh interactive demo sessions                                     */
  /* ------------------------------------------------------------------ */
  sessions.push(createFreshSession("new-patient", "S-2101"));
  sessions.push(createFreshSession("clinical", "S-2102"));
  sessions.push(createFreshSession("established", "S-2103"));
  sessions.push(createFreshSession("consent", "S-2104"));
  sessions.push(createFreshSession("preop", "S-2105"));
  sessions.push(createFreshSession("voice-call", "S-2106"));
  sessions.push(createFreshSession("card-upload", "S-2107"));

  const suggestions: QualitySuggestion[] = [
    {
      id: "QS-01",
      reason: "ELIG-INACTIVE",
      title: "Add a plan active-date reminder before the 270 is sent",
      rationale:
        "Inactive plans on the service date are the largest exception cluster. A short post-member-ID reminder (\"check your plan is active on Dec 18\") with a 'check a different plan' link should reduce failed 270s before staff time is spent.",
      proposal:
        "After the member ID passes format validation and before the 270 request, show a 1-line reminder in the patient's language when payer = Aetna PPO. Validate in shadow mode on 20 sessions before enabling live.",
      status: "proposed",
      createdAt: ago(180),
    },
    {
      id: "QS-02",
      reason: "LANG-NO-PACK",
      title: "Route un-reviewed languages to the interpreter queue before question 1",
      rationale:
        "A patient whose language has no reviewed pack is currently asked one question before routing. Moving the check to session start avoids confusion and keeps consent text from ever appearing in the wrong language.",
      proposal:
        "At session start, if preferred language has no reviewed pack, open the interpreter task immediately and pre-fill the session context. No other change to the flow.",
      status: "shadow",
      createdAt: ago(260),
    },
    {
      id: "QS-03",
      reason: "CONSENT-MISSING",
      title: "Make pending consent items the first card in the consent center",
      rationale:
        "Required consent items left pending are a recurring gate reason. Surfacing pending required items first, with the exact missing item named in the patient's language, should shorten time-to-gate G0.",
      proposal:
        "Sort the consent center so pending required items appear first and show one plain-language sentence explaining what is still missing.",
      status: "proposed",
      createdAt: ago(340),
    },
  ];

  return { sessions, exceptions, suggestions };
}

export const DEMO_IDS: Record<string, string> = {
  "new-patient": "S-2101",
  clinical: "S-2102",
  established: "S-2103",
  consent: "S-2104",
  preop: "S-2105",
  "voice-call": "S-2106",
  "card-upload": "S-2107",
};
