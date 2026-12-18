import { create } from "zustand";
import type {
  AuditEvent,
  CardField,
  CardSide,
  ConsentId,
  ConsentRecord,
  ExceptionItem,
  ExceptionReason,
  FlowScenario,
  Gate,
  IntakeSession,
  Locale,
  Modality,
  QualitySuggestion,
  Scenario,
  ScreenId,
  TranscriptEntry,
  Verify,
} from "./types";
import {
  CONSENT_DEFS,
  DEFAULT_CONSENT_RULES,
  EXCEPTION_CATALOG,
  FIELD_MAP_SEED,
  consentDef,
  resolveAction,
} from "./rules";
import {
  ALL_STEPS,
  FLOW_ORDER,
  answerDisplay,
  answerList,
  answerValue,
  getStep,
  isMinorDob,
  isValidMemberIdFormat,
  nextStepId,
  optionLabel,
} from "./flows";
import {
  buildClinicalRecord,
  buildException,
  buildPreopRecord,
  checkEligibility,
  computeGate,
  createFreshSession,
  makeWriteBack,
  pushAudit,
  pushTranscript,
  triggersFor,
  uid,
} from "./engine";
import { DEMO_IDS, buildSeed } from "./seed";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function cloneSession(s: IntakeSession): IntakeSession {
  return {
    ...s,
    identity: { ...s.identity, identifiers: [...s.identity.identifiers] },
    eligibility: s.eligibility ? { ...s.eligibility } : undefined,
    answers: Object.fromEntries(
      Object.entries(s.answers).map(([k, v]) => [
        k,
        { ...v, value: Array.isArray(v.value) ? [...v.value] : v.value },
      ])
    ),
    order: [...s.order],
    transcript: s.transcript.map((t) => ({ ...t })),
    consents: s.consents.map((c) => ({ ...c })),
    exceptionIds: [...s.exceptionIds],
    audit: s.audit.map((a) => ({ ...a })),
    flags: { ...s.flags },
    writeBack: s.writeBack
      ? {
          ...s.writeBack,
          fields: [...s.writeBack.fields],
          triggers: [...s.writeBack.triggers],
          rejectedFields: s.writeBack.rejectedFields ? [...s.writeBack.rejectedFields] : undefined,
        }
      : undefined,
    clinical: s.clinical
      ? { ...s.clinical, items: s.clinical.items.map((it) => ({ ...it })) }
      : undefined,
    onFile: s.onFile ? { ...s.onFile } : undefined,
    insuranceCard: s.insuranceCard
      ? {
          ...s.insuranceCard,
          front: s.insuranceCard.front
            ? {
                ...s.insuranceCard.front,
                fields: s.insuranceCard.front.fields.map((f) => ({
                  ...f,
                  label: { ...f.label },
                })),
              }
            : undefined,
          back: s.insuranceCard.back
            ? {
                ...s.insuranceCard.back,
                fields: s.insuranceCard.back.fields.map((f) => ({
                  ...f,
                  label: { ...f.label },
                })),
              }
            : undefined,
          checks: s.insuranceCard.checks?.map((c) => ({ ...c })),
        }
      : undefined,
  };
}

function L(locale: Locale, en: string, es: string): string {
  return locale === "es" ? es : en;
}

function withException(
  session: IntakeSession,
  exceptions: ExceptionItem[],
  owners: Record<ExceptionReason, string>,
  reason: ExceptionReason,
  counter: { n: number },
  opts: { detail?: string; at?: string; language?: string } = {}
): { list: ExceptionItem[]; ex: ExceptionItem; created: boolean } {
  const existing = exceptions.find(
    (e) => e.sessionId === session.id && e.reason === reason && e.status === "open"
  );
  if (existing) {
    const list = exceptions.map((e) =>
      e.id === existing.id
        ? {
            ...e,
            detail: opts.detail ?? e.detail,
            owner: owners[reason] ?? e.owner,
            nextStep: EXCEPTION_CATALOG[reason].nextStep,
          }
        : e
    );
    if (!session.exceptionIds.includes(existing.id)) session.exceptionIds.push(existing.id);
    return { list, ex: list.find((e) => e.id === existing.id)!, created: false };
  }
  const ex = buildException(session, reason, `EX-${counter.n++}`, owners, opts);
  const list = [ex, ...exceptions];
  if (!session.exceptionIds.includes(ex.id)) session.exceptionIds.push(ex.id);
  return { list, ex, created: true };
}

function resolveOpenExceptions(
  session: IntakeSession,
  exceptions: ExceptionItem[],
  reasons: ExceptionReason[],
  resolution: string,
  by: string,
  at: string
): ExceptionItem[] {
  return exceptions.map((e) =>
    e.sessionId === session.id && e.status === "open" && reasons.includes(e.reason)
      ? { ...e, status: "resolved" as const, resolution, resolvedAt: at, resolvedBy: by }
      : e
  );
}

/**
 * Recompute the consent/access gate for a consent-center session after any
 * decision or interpreter change. Mutates `s` in place and returns the
 * updated exception list.
 */
function syncConsentGate(
  s: IntakeSession,
  exList: ExceptionItem[],
  owners: Record<ExceptionReason, string>,
  counter: { n: number },
  rules: Record<ConsentId, boolean>,
  now: string
): ExceptionItem[] {
  const prevGate = s.gate;
  const prevReason = s.gateReason;
  const res = computeGate(s.consents, rules, s.flags);
  s.gate = res.gate;
  s.gateReason = res.reason;

  if (res.gate === "G1") {
    if (s.writeBack && s.writeBack.status !== "written") s.writeBack = undefined;
    if (res.reason === "language_unmet") {
      s.status = "handoff";
      const r = withException(s, exList, owners, "LANG-INTERPRETER", counter, {
        at: now,
        detail:
          "Interpreter or accessible format requested in the consent center. Gate G1 caps the session at A1; context kept with the interpreter queue.",
      });
      exList = r.list;
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (LANG-INTERPRETER) · owner ${r.ex.owner}`,
          now
        );
      }
    } else if (res.reason === "consent_declined") {
      s.status = "blocked";
      const declined = CONSENT_DEFS.filter(
        (d) => rules[d.id] && s.consents.find((c) => c.id === d.id)?.decision === "declined"
      ).map((d) => d.title.en);
      const r = withException(s, exList, owners, "CONSENT-DECLINED", counter, {
        at: now,
        detail: `Required consent declined: ${declined.join(", ")}. Gate G1 caps all tracks at A1; nothing is written back or triggered.`,
      });
      exList = r.list;
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (CONSENT-DECLINED) · owner ${r.ex.owner}`,
          now
        );
      }
    } else {
      // Required consent still pending: gate G1 is visible, but the session
      // stays editable. A submit attempt will open CONSENT-MISSING + block.
      if (s.status === "staged") s.status = "in_progress";
      if (s.status === "blocked" && prevReason === "consent_declined") s.status = "in_progress";
    }
  } else {
    if (s.status === "blocked" || s.status === "handoff") s.status = "in_progress";
    exList = resolveOpenExceptions(
      s,
      exList,
      ["CONSENT-DECLINED", "CONSENT-MISSING", "LANG-INTERPRETER"],
      "Requirement met in this session; gate reopened to G0.",
      "IntakeMe gate",
      now
    );
  }

  if (res.gate !== prevGate || res.reason !== prevReason) {
    pushAudit(
      s,
      "gate",
      "IntakeMe gate",
      res.gate === "G1"
        ? `Gate G1 closed (${res.reason}) — all tracks capped at A1; write-back and triggers blocked`
        : "Gate G0 open — required consents satisfied; language and access needs met",
      now
    );
  }
  return exList;
}

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

export interface AppState {
  screen: ScreenId;
  sessions: IntakeSession[];
  exceptions: ExceptionItem[];
  suggestions: QualitySuggestion[];
  fieldMap: typeof FIELD_MAP_SEED;
  consentRules: Record<ConsentId, boolean>;
  exceptionOwners: Record<ExceptionReason, string>;
  identityThreshold: number;
  modalityOverrides: Record<string, Modality>;
  activePatientSessionId: string;
  activePatientScenario: FlowScenario;
  activeAgentSessionId: string;
  counters: { ex: number; wb: number };

  setScreen: (screen: ScreenId) => void;
  openPatientDemo: (scenario: Scenario, restart?: boolean) => void;
  restartDemoSession: (scenario: Scenario) => void;
  openAgent: (sessionId?: string) => void;
  resetAll: () => void;

  // patient + consent actions
  submitAnswer: (sessionId: string, value: string | string[]) => void;
  skipStep: (sessionId: string) => void;
  runEligibility: (sessionId: string) => void;
  submitConsentsStep: (
    sessionId: string,
    decisions: Record<ConsentId, "signed" | "declined" | "pending">,
    interpreterNeeded: boolean
  ) => void;
  submitPreopConsent: (sessionId: string, interpreterNeeded: boolean) => void;
  submitPreopTelehealthConsent: (
    sessionId: string,
    decision: "signed" | "declined" | "pending",
    interpreterNeeded: boolean
  ) => void;
  reopenPreopConsent: (sessionId: string) => void;
  submitPatientReview: (sessionId: string) => void;
  continueStep: (sessionId: string) => void;
  setPatientLocale: (sessionId: string, locale: Locale) => void;
  setVoiceOnly: (sessionId: string, on: boolean) => void;
  captureInsuranceCard: (
    sessionId: string,
    side: CardSide,
    capture: { fileName: string; source: "upload" | "sample"; fields: CardField[] }
  ) => void;
  togglePause: (sessionId: string) => void;
  setConsentDecision: (
    sessionId: string,
    consentId: ConsentId,
    decision: "signed" | "declined" | "pending"
  ) => void;
  setConsentInterpreter: (sessionId: string, need: boolean) => void;
  submitConsentRecord: (sessionId: string) => void;

  // agent actions
  takeOver: (sessionId: string) => void;
  handBack: (sessionId: string) => void;
  rerunEligibility: (sessionId: string, memberId: string) => void;
  agentEditField: (sessionId: string, key: string, value: string) => void;
  advanceClinical: (sessionId: string) => void;
  confirmWriteBack: (sessionId: string) => void;

  // ops / admin actions
  resolveException: (exceptionId: string, resolution: string, by?: string) => void;
  setExceptionOwner: (reason: ExceptionReason, owner: string) => void;
  setConsentRuleRequired: (consentId: ConsentId, required: boolean) => void;
  setIdentityThreshold: (n: number) => void;
  toggleFieldCustom: (rowId: string) => void;
  setModalityOverride: (stepId: string, modality: Modality | null) => void;
  validateSuggestion: (id: string) => void;
  applySuggestion: (id: string) => void;
  dismissSuggestion: (id: string) => void;
}

function initialState() {
  const seed = buildSeed();
  const owners = Object.fromEntries(
    Object.entries(EXCEPTION_CATALOG).map(([k, v]) => [k, v.owner])
  ) as Record<ExceptionReason, string>;
  return {
    screen: "overview" as ScreenId,
    sessions: seed.sessions,
    exceptions: seed.exceptions,
    suggestions: seed.suggestions,
    fieldMap: FIELD_MAP_SEED.map((r) => ({ ...r })),
    consentRules: { ...DEFAULT_CONSENT_RULES },
    exceptionOwners: owners,
    identityThreshold: 2,
    modalityOverrides: {} as Record<string, Modality>,
    activePatientSessionId: DEMO_IDS["new-patient"],
    activePatientScenario: "new-patient" as FlowScenario,
    activeAgentSessionId: "S-2041",
    counters: { ex: 400, wb: 1100 },
  };
}

export const useApp = create<AppState>()((set, get) => ({
  ...initialState(),

  setScreen: (screen) => set({ screen }),

  openPatientDemo: (scenario, restart = false) => {
    const id = DEMO_IDS[scenario];
    const state = get();
    let sessions = state.sessions;
    let exceptions = state.exceptions;
    const exists = sessions.some((s) => s.id === id);
    if (!exists) {
      sessions = [...sessions, createFreshSession(scenario, id)];
    } else if (restart) {
      sessions = sessions.map((s) => (s.id === id ? createFreshSession(scenario, id) : s));
      exceptions = exceptions.filter((e) => e.sessionId !== id);
    }
    set({
      sessions,
      exceptions,
      activePatientSessionId: id,
      activePatientScenario: scenario === "consent" ? state.activePatientScenario : scenario,
      screen: scenario === "consent" ? "consent" : "patient",
    });
  },

  restartDemoSession: (scenario) => {
    get().openPatientDemo(scenario, true);
  },

  openAgent: (sessionId) => {
    set((s) => ({
      screen: "agent",
      activeAgentSessionId: sessionId ?? s.activeAgentSessionId,
    }));
  },

  resetAll: () => set({ ...initialState(), screen: get().screen }),

  /* ----------------------------- patient flow ----------------------------- */

  submitAnswer: (sessionId, value) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (!["in_progress", "paused"].includes(s.status)) return;
    const step = getStep(s.stepId);
    if (!step) return;
    const stepId = s.stepId;
    const now = new Date().toISOString();
    const oldLocale = s.locale;
    const isLanguage = stepId === "language" || stepId === "preopLanguage";
    const isOtherLanguage = isLanguage && value === "other";
    const key = step.fieldKey ?? step.id;

    const newLocale: Locale =
      isLanguage && !isOtherLanguage ? (value === "es" ? "es" : "en") : oldLocale;
    const answerLocale: Locale = isLanguage && !isOtherLanguage ? newLocale : oldLocale;

    let display: string;
    if (isOtherLanguage) {
      display = oldLocale === "es" ? "Otro idioma — intérprete" : "Another language — interpreter needed";
    } else if (isLanguage) {
      display = newLocale === "es" ? "Español" : "English";
    } else {
      display = answerDisplay(step, value, answerLocale);
    }

    // transcript: AI prompt in the language it was shown, then the answer
    s.transcript.push({
      id: uid("T"),
      at: now,
      role: "ai",
      text: step.prompt[oldLocale] ?? step.prompt.en,
      locale: oldLocale,
    });
    s.transcript.push({
      id: uid("T"),
      at: now,
      role: "patient",
      text: display,
      locale: answerLocale,
    });

    const cardCapture =
      stepId === "memberId" && s.insuranceCard?.front ? ("insurance-card" as const) : undefined;
    s.answers[key] = {
      key,
      value,
      display,
      track: step.track,
      verify: "V0",
      locale: answerLocale,
      source: "patient",
      at: now,
      ...(cardCapture ? { capture: cardCapture } : {}),
    };
    if (!s.order.includes(key)) s.order.push(key);
    if (cardCapture && s.insuranceCard) {
      const sides = [s.insuranceCard.front?.side, s.insuranceCard.back?.side]
        .filter(Boolean)
        .join(" + ");
      const totalFields = (s.insuranceCard.front?.fields.length ?? 0) + (s.insuranceCard.back?.fields.length ?? 0);
      pushAudit(
        s,
        "media",
        "Insurance card media processor",
        `Member ID ${display} confirmed from insurance card ${sides} photo${s.insuranceCard.back ? "s" : ""} · ${totalFields} fields extracted · attached to session as media evidence (V0 patient-confirmed)`,
        now
      );
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          `Captured ${display} from the insurance card ${sides} photo${s.insuranceCard.back ? "s" : ""} (${totalFields} fields read). The card image is kept as session media and is not written to the chart.`,
          `Se capturó ${display} de las foto${s.insuranceCard.back ? "s" : ""} ${sides} de la tarjeta de seguro (${totalFields} campos leídos). La imagen de la tarjeta se guarda como medio de la sesión y no se escribe en el expediente.`
        ),
        locale: s.locale,
      });
    }

    if (isLanguage) {
      s.locale = newLocale;
      s.consents = s.consents.map((c) =>
        c.decision === "pending" ? { ...c, locale: newLocale } : c
      );
      if (newLocale !== oldLocale) {
        pushAudit(
          s,
          "language",
          "IntakeMe session engine",
          `Language switched to ${newLocale === "es" ? "Español" : "English"} mid-session — remaining questions, read-backs and consent explanations switch immediately; nothing re-asked`,
          now
        );
      }
    } else if (step.kind === "confirm") {
      const onFileLabel = step.onFileKey ?? "field";
      pushAudit(
        s,
        "answer",
        "Patient",
        value === "change"
          ? `Patient requested a change to ${onFileLabel} (confirmed on file, then edited)`
          : `Patient confirmed ${onFileLabel} on file — no re-entry needed`,
        now
      );
    } else {
      pushAudit(
        s,
        "answer",
        "Patient",
        `Captured ${key} as ${step.track} / V0 (patient-reported, ${answerLocale})`,
        now
      );
    }

    // self-pay shortcut note
    if (stepId === "payer" && value === "selfpay") {
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Self-pay selected — no insurance verification needed; eligibility check skipped.",
          "Pago propio seleccionado — no se necesita verificación de seguro; se omite la consulta de elegibilidad."
        ),
        locale: s.locale,
      });
    }

    // Language without a reviewed pack or interpreter need — all flows
    if (isOtherLanguage) {
      s.flags.interpreterNeeded = true;
      s.gate = "G1";
      s.gateReason = "language_unmet";
      s.status = "handoff";
      const counter = { n: state.counters.ex };
      const stage = stepId === "language" ? "new-patient intake" : "pre-op intake";
      const r = withException(s, state.exceptions, state.exceptionOwners, "LANG-INTERPRETER", counter, {
        at: now,
        detail: `Patient selected a language without a reviewed pack / requested an interpreter during ${stage} (${s.id}). Automated questioning stopped; full context kept with the interpreter queue.`,
        language: s.locale,
      });
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (language_unmet) — automated questioning stopped; routed to interpreter services${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (LANG-INTERPRETER) · owner ${r.ex.owner} · interpreter needed`,
          now
        );
      }
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "You selected another language. We stopped the automated questions and routed your session to the interpreter queue with your context — the record notes “interpreter needed”. Nothing is written to your record until a qualified interpreter continues in your language.",
          "Seleccionó otro idioma. Detuvimos las preguntas automáticas y enviamos su sesión a la cola de intérpretes con su contexto; el registro indica «intérprete necesario». Nada se escribe en su expediente hasta que un intérprete calificado continúe en su idioma."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions: r.list,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    // Pre-op identity confirmation failed: route to front desk, never guess the record
    if (stepId === "preopIdentity" && value === "not_me") {
      s.flags.identityMismatch = true;
      s.status = "handoff";
      const counter = { n: state.counters.ex };
      const r = withException(s, state.exceptions, state.exceptionOwners, "ID-AMBIGUOUS", counter, {
        at: now,
        detail: `Patient said the identity match on file is not them during pre-op intake (${s.id}). Automated questioning stopped; routed to the front desk to re-confirm identity — no changes made.`,
        language: s.locale,
      });
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (ID-AMBIGUOUS) · owner ${r.ex.owner} · identity confirmation failed`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "Thanks for telling us. We stopped and routed this session to the front desk to confirm your identity — nothing was changed or written to your record.",
          "Gracias por decírnoslo. Detuvimos la sesión y la enviamos a recepción para confirmar su identidad; no se cambió ni escribió nada en su expediente."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions: r.list,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    const next = nextStepId(s, stepId);
    s.stepId = next;
    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
    });
  },

  skipStep: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (!["in_progress", "paused"].includes(s.status)) return;
    const step = getStep(s.stepId);
    if (!step?.skippable) return;
    const stepId = s.stepId;
    const key = step.fieldKey ?? step.id;
    const now = new Date().toISOString();
    const display = L(s.locale, "Skipped for now", "Omitido por ahora");
    s.answers[key] = {
      key,
      value: "skipped_for_now",
      display,
      track: step.track,
      verify: "V0",
      locale: s.locale,
      source: "patient",
      at: now,
    };
    if (!s.order.includes(key)) s.order.push(key);
    pushTranscript(s, { role: "ai", text: step.prompt[s.locale] ?? step.prompt.en, locale: s.locale });
    pushTranscript(s, { role: "patient", text: display, locale: s.locale });
    s.stepId = nextStepId(s, stepId);
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  runEligibility: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (s.eligibility || s.stepId !== "eligibility") return;
    const payerId = String(s.answers.payer?.value ?? "aetna");
    const memberId = String(s.answers.memberId?.value ?? "");
    if (!memberId || payerId === "selfpay") return;

    const now = new Date().toISOString();
    const res = checkEligibility(payerId, memberId, now);
    s.eligibility = res;

    const identifiers = ["name", "DOB", ...(memberId ? ["member ID"] : [])];
    s.identity = {
      state: identifiers.length >= state.identityThreshold ? "V1" : "V0",
      identifiers,
    };

    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        `270 eligibility request sent to the clearinghouse · ${res.payer} · ${res.memberId} · service date ${res.serviceDate}`,
        `Solicitud de elegibilidad 270 enviada a la cámara de compensación · ${res.payer} · ${res.memberId} · fecha de servicio ${res.serviceDate}`
      ),
      locale: s.locale,
    });
    pushAudit(
      s,
      "verification",
      "Eligibility service (270/271)",
      `270 request sent · ${res.payer} · ${res.memberId} · service date ${res.serviceDate}`,
      now
    );

    let exceptions = state.exceptions;
    const counter = { n: state.counters.ex };
    const owners = state.exceptionOwners;

    if (res.status === "active") {
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          `271 response code 1 · active for ${res.serviceDate} · copay $${res.copay} · deductible remaining $${res.deductibleRemaining}`,
          `Respuesta 271 código 1 · activo para ${res.serviceDate} · copago $${res.copay} · deducible restante $${res.deductibleRemaining}`
        ),
        locale: s.locale,
      });
      pushAudit(
        s,
        "verification",
        "Eligibility service (270/271)",
        `271 response: active for service date · code 1 · ${res.payer} · ${res.memberId} · copay $${res.copay} · deductible remaining $${res.deductibleRemaining}`,
        now
      );
      exceptions = resolveOpenExceptions(
        s,
        exceptions,
        ["ELIG-INACTIVE", "ELIG-TIMEOUT"],
        "Eligibility re-run: active for service date (271 code 1) — exception cleared.",
        "IntakeMe session engine",
        now
      );
    } else if (res.status === "inactive") {
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "271 response code 65 · plan not active for the date of service",
          "Respuesta 271 código 65 · el plan no está activo para la fecha de servicio"
        ),
        locale: s.locale,
      });
      pushAudit(
        s,
        "verification",
        "Eligibility service (270/271)",
        `271 response: inactive for service date · code 65 · ${res.payer} · ${res.memberId}`,
        now
      );
      const r = withException(s, exceptions, owners, "ELIG-INACTIVE", counter, {
        at: now,
        detail: `271 response code 65: plan not active on ${res.serviceDate}. Member ID ${res.memberId} · ${res.payer}. Patient language: ${s.locale}.`,
      });
      exceptions = r.list;
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (ELIG-INACTIVE) · owner ${r.ex.owner} · transferred with full context`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "Your plan is not active for the date of service, so we can't confirm coverage right now. This is not a denial — a bilingual registrar will review it with you. Your answers and the response code travel with the transfer. Nothing is written to your record until a person confirms it.",
          "Su plan no está activo para la fecha de la cita, así que no podemos confirmar la cobertura ahora. Esto no es un rechazo: un registrador bilingüe lo revisará con usted. Sus respuestas y el código de respuesta viajan con la transferencia. Nada se escribe en su expediente hasta que una persona lo confirme."
        ),
        locale: s.locale,
      });
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Transferred to the exception queue (Billing / Eligibility) with context, language and response code.",
          "Transferido a la cola de excepciones (Facturación / Elegibilidad) con contexto, idioma y código de respuesta."
        ),
        locale: s.locale,
      });
      s.status = "handoff";
    } else {
      // timeout / not found
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "No 271 response within 20s — eligibility timeout. Treated as a failure, never as a coverage answer.",
          "Sin respuesta 271 en 20 s: tiempo de espera agotado. Se trata como una falla, nunca como una respuesta de cobertura."
        ),
        locale: s.locale,
      });
      pushAudit(
        s,
        "verification",
        "Eligibility service (270/271)",
        `Eligibility timeout · no usable 271 response · ${res.payer} · ${res.memberId} · treated as failure`,
        now
      );
      const r = withException(s, exceptions, owners, "ELIG-TIMEOUT", counter, {
        at: now,
        detail: `No 271 response within 20s for ${res.memberId} · ${res.payer}. Treated as failure, not as a coverage answer.`,
      });
      exceptions = r.list;
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (ELIG-TIMEOUT) · owner ${r.ex.owner}`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "The eligibility service didn't respond in time, so we can't confirm your coverage right now. This is not a denial. A billing specialist will retry the check — nothing is written to your record until a person confirms it.",
          "El servicio de elegibilidad no respondió a tiempo, así que no podemos confirmar su cobertura ahora. Esto no es un rechazo. Un especialista de facturación volverá a intentarlo; nada se escribe en su expediente hasta que una persona lo confirme."
        ),
        locale: s.locale,
      });
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Transferred to the exception queue (Billing / Eligibility) with context and member ID.",
          "Transferido a la cola de excepciones (Facturación / Elegibilidad) con contexto y member ID."
        ),
        locale: s.locale,
      });
      s.status = "handoff";
    }

    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
      counters: { ...state.counters, ex: counter.n },
    });
  },

  submitConsentsStep: (sessionId, decisions, interpreterNeeded) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (s.stepId !== "consents" || s.status === "written") return;
    const now = new Date().toISOString();
    const minor = isMinorDob(answerValue(s, "dob"));
    const caregiver = s.answers.caregiverName?.display;
    const patientLegalName = s.answers.legalName?.display || s.patientName;
    const signer =
      minor && caregiver
        ? `${caregiver} · parent/guardian for ${patientLegalName}`
        : patientLegalName;

    s.consents = CONSENT_DEFS.map((def) => {
      const decision = decisions[def.id] ?? "pending";
      return {
        id: def.id,
        decision,
        version: def.version,
        locale: s.locale,
        signer: decision === "pending" ? undefined : signer,
        at: decision === "pending" ? undefined : now,
      };
    });
    s.flags.interpreterNeeded = interpreterNeeded;

    for (const rec of s.consents) {
      if (rec.decision === "pending") continue;
      const def = consentDef(rec.id);
      pushAudit(
        s,
        "consent",
        "Patient",
        `Consent "${def.title.en}" ${rec.decision} · ${rec.version} · ${rec.locale}${rec.id === "npp_ack" ? " (acknowledgment of receipt, not consent to treat)" : ""}`,
        now
      );
    }
    if (interpreterNeeded) {
      pushAudit(
        s,
        "consent",
        "Patient",
        "Requested an interpreter or accessible format for consent explanations",
        now
      );
    }

    const gate = computeGate(s.consents, state.consentRules, s.flags);
    s.gate = gate.gate;
    s.gateReason = gate.reason;
    let exceptions = state.exceptions;
    const counter = { n: state.counters.ex };
    const owners = state.exceptionOwners;

    if (gate.gate === "G0") {
      s.stepId = nextStepId(s, "consents");
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        "Gate G0 open — each required consent signed separately; NPP acknowledgment recorded as acknowledgment; language need met",
        now
      );
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Consents recorded separately. Nothing is written to your record until a staff member confirms.",
          "Consentimientos registrados por separado. Nada se escribe en su expediente hasta que un miembro del personal lo confirme."
        ),
        locale: s.locale,
      });
    } else if (gate.reason === "language_unmet") {
      s.status = "handoff";
      const r = withException(s, exceptions, owners, "LANG-INTERPRETER", counter, {
        at: now,
        detail: `Interpreter or accessible format requested during new-patient intake (${s.id}). Session paused; consent explanations must be given by a qualified interpreter.`,
        language: s.locale,
      });
      exceptions = r.list;
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (language_unmet) — all tracks capped at A1; routed to interpreter services${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (LANG-INTERPRETER) · owner ${r.ex.owner}`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "You asked for an interpreter or another format, so we paused the automated questions and routed your session to interpreter services. Nothing is written to your record until the consent explanation happens in a way you understand.",
          "Usted pidió un intérprete u otro formato, así que pausamos las preguntas automáticas y enviamos su sesión al servicio de intérpretes. Nada se escribe en su expediente hasta que la explicación del consentimiento ocurra de una forma que usted entienda."
        ),
        locale: s.locale,
      });
    } else if (gate.reason === "consent_declined") {
      s.status = "blocked";
      const declined = CONSENT_DEFS.filter(
        (d) => state.consentRules[d.id] && s.consents.find((c) => c.id === d.id)?.decision === "declined"
      ).map((d) => d.title.en);
      const r = withException(s, exceptions, owners, "CONSENT-DECLINED", counter, {
        at: now,
        detail: `Required consent declined: ${declined.join(", ")}. Gate G1 closed — nothing written back or triggered.`,
        language: s.locale,
      });
      exceptions = r.list;
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (consent_declined) — session stopped before write-back${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (CONSENT-DECLINED) · owner ${r.ex.owner}`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "A required consent was declined, so we stopped here. Nothing is written to your record. A staff member will explain what can happen next.",
          "Se rechazó un consentimiento requerido, así que nos detuvimos aquí. Nada se escribe en su expediente. Un miembro del personal le explicará qué puede pasar a continuación."
        ),
        locale: s.locale,
      });
    } else {
      s.status = "blocked";
      const pending = CONSENT_DEFS.filter(
        (d) => state.consentRules[d.id] && s.consents.find((c) => c.id === d.id)?.decision === "pending"
      ).map((d) => d.title.en);
      const r = withException(s, exceptions, owners, "CONSENT-MISSING", counter, {
        at: now,
        detail: `Required consent still pending: ${pending.join(", ")}. Gate G1 — write-back blocked until signed.`,
        language: s.locale,
      });
      exceptions = r.list;
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (consent_missing) — required consent pending: ${pending.join(", ")}${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      pushAudit(
        s,
        "exception",
        "IntakeMe session engine",
        `Exception ${r.ex.id} opened (CONSENT-MISSING) · owner ${r.ex.owner}`,
        now
      );
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "A required consent is still missing, so nothing has been written. The consent center will explain exactly which item is missing and a staff member can help.",
          "Aún falta un consentimiento requerido, así que no se ha escrito nada. El centro de consentimientos explicará exactamente qué falta y un miembro del personal puede ayudarle."
        ),
        locale: s.locale,
      });
    }

    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
      counters: { ...state.counters, ex: counter.n },
    });
  },

  submitPreopConsent: (sessionId, interpreterNeeded) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (s.stepId !== "preopConsent" || s.status === "written") return;
    const now = new Date().toISOString();
    const counter = { n: state.counters.ex };
    s.flags.interpreterNeeded = interpreterNeeded;

    if (interpreterNeeded) {
      s.gate = "G1";
      s.gateReason = "language_unmet";
      s.status = "handoff";
      const r = withException(s, state.exceptions, state.exceptionOwners, "LANG-INTERPRETER", counter, {
        at: now,
        detail: `Interpreter or accessible format requested for the pre-op consent explanation (${s.id}). Automated questioning stopped; full context kept with the interpreter queue.`,
        language: s.locale,
      });
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (language_unmet) — all tracks capped at A1; routed to interpreter services${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (LANG-INTERPRETER) · owner ${r.ex.owner} · interpreter needed`,
          now
        );
      }
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "You asked for an interpreter or another format, so we stopped the automated questions and routed your session to the interpreter queue with your context. Nothing is written to your record until the consent explanation happens in a way you understand.",
          "Usted pidió un intérprete u otro formato, así que detuvimos las preguntas automáticas y enviamos su sesión a la cola de intérpretes con su contexto. Nada se escribe en su expediente hasta que la explicación del consentimiento ocurra de una forma que usted entienda."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions: r.list,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    // Informed consent is never a patient checkbox: route it to the clinician for confirmation.
    s.consents = s.consents.map((c) =>
      c.id === "informed_consent"
        ? {
            ...c,
            decision: "pending" as const,
            version: consentDef("informed_consent").version,
            locale: s.locale,
          }
        : c
    );
    s.gate = "G0";
    s.gateReason = "";
    pushAudit(
      s,
      "consent",
      "IntakeMe session engine",
      "Informed consent (anesthesia/surgical) routed to the clinician for confirmation — not captured as a patient checkbox",
      now
    );
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        "Informed consent for anesthesia and surgery is not a checkbox here. Your clinician will review and confirm it with you before anything is written to your record.",
        "El consentimiento informado para anestesia y cirugía no es una casilla aquí. Su clínico lo revisará y confirmará con usted antes de que se escriba algo en su expediente."
      ),
      locale: s.locale,
    });
    s.stepId = nextStepId(s, "preopConsent");
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  submitPreopTelehealthConsent: (sessionId, decision, interpreterNeeded) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (s.stepId !== "preopTelehealthConsent" || s.status === "written") return;
    const now = new Date().toISOString();
    const counter = { n: state.counters.ex };
    const def = consentDef("telehealth");
    s.consents = s.consents.map((c) =>
      c.id === "telehealth"
        ? {
            ...c,
            decision,
            version: def.version,
            locale: s.locale,
            signer: decision === "signed" ? s.patientName : undefined,
            at: decision === "signed" ? now : undefined,
          }
        : c
    );
    s.flags.interpreterNeeded = interpreterNeeded;

    if (interpreterNeeded) {
      s.gate = "G1";
      s.gateReason = "language_unmet";
      s.status = "handoff";
      const r = withException(s, state.exceptions, state.exceptionOwners, "LANG-INTERPRETER", counter, {
        at: now,
        detail: `Interpreter or accessible format requested for the telehealth consent explanation (${s.id}). Automated questioning stopped; full context kept with the interpreter queue.`,
        language: s.locale,
      });
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (language_unmet) — all tracks capped at A1; routed to interpreter services${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (LANG-INTERPRETER) · owner ${r.ex.owner} · interpreter needed`,
          now
        );
      }
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "You asked for an interpreter or another format, so we stopped the automated questions and routed your session to the interpreter queue with your context. Nothing is written to your record until the consent explanation happens in a way you understand.",
          "Usted pidió un intérprete u otro formato, así que detuvimos las preguntas automáticas y enviamos su sesión a la cola de intérpretes con su contexto. Nada se escribe en su expediente hasta que la explicación del consentimiento ocurra de una forma que usted entienda."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions: r.list,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    if (decision !== "signed") {
      const declined = decision === "declined";
      s.gate = "G1";
      s.gateReason = declined ? "consent_declined" : "consent_missing";
      s.status = "blocked";
      s.writeBack = undefined;
      const reason: ExceptionReason = declined ? "CONSENT-DECLINED" : "CONSENT-MISSING";
      const r = withException(s, state.exceptions, state.exceptionOwners, reason, counter, {
        at: now,
        detail: declined
          ? "Telehealth consent declined — gate G1 stops the telehealth check-in; nothing written back or triggered."
          : "Telehealth consent still pending — gate G1 stops the telehealth check-in until it is signed.",
        language: s.locale,
      });
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Gate G1 closed (${s.gateReason}) — telehealth check-in stopped; nothing written back${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (${reason}) · owner ${r.ex.owner}`,
          now
        );
      }
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          declined
            ? "Telehealth consent was declined, so we stopped the telehealth check-in. Nothing is written to your record. Telehealth consent is required for a video visit — sign it to continue, or a staff member can explain your options."
            : "Telehealth consent is still missing, so the telehealth check-in is paused. Telehealth consent is required for a video visit — sign it to continue, or a staff member can help.",
          declined
            ? "Se rechazó el consentimiento para telesalud, así que detuvimos el registro de telesalud. Nada se escribe en su expediente. El consentimiento para telesalud es obligatorio para una visita por video: fírmelo para continuar o un miembro del personal le explicará sus opciones."
            : "Aún falta el consentimiento para telesalud, así que el registro de telesalud está en pausa. El consentimiento para telesalud es obligatorio para una visita por video: fírmelo para continuar o un miembro del personal puede ayudarle."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions: r.list,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    s.gate = "G0";
    s.gateReason = "";
    const exceptions = resolveOpenExceptions(
      s,
      state.exceptions,
      ["CONSENT-DECLINED", "CONSENT-MISSING"],
      "Telehealth consent signed — gate G1 reopened to G0.",
      "IntakeMe session engine",
      now
    );
    pushAudit(s, "consent", "Patient", `Consent "Telehealth consent" signed · ${def.version} · ${s.locale}`, now);
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        "Telehealth consent recorded. Continuing with your telehealth check-in.",
        "Consentimiento para telesalud registrado. Continuamos con su registro de telesalud."
      ),
      locale: s.locale,
    });
    s.stepId = nextStepId(s, "preopTelehealthConsent");
    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
    });
  },

  reopenPreopConsent: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.scenario !== "preop" || raw.status !== "blocked") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    s.status = "in_progress";
    s.stepId = "preopTelehealthConsent";
    pushAudit(s, "session", "Patient", "Reopened telehealth consent step to review and sign", now);
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  submitPatientReview: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    const s = cloneSession(raw);
    if (s.status === "written") return;
    const now = new Date().toISOString();

    if (s.scenario === "preop") {
      if (s.stepId !== "preopReview") return;
      const mode = String(s.answers.preopMode?.value ?? "inperson");
      if (mode === "telehealth") {
        if (s.gate !== "G0") return;
        const wbId = `WB-${state.counters.wb}`;
        const wb = makeWriteBack(s, wbId, "staged", now);
        s.writeBack = wb;
        s.status = "staged";
        s.updatedAt = now;
        pushAudit(
          s,
          "writeback",
          "IntakeMe session engine",
          `Telehealth check-in submitted — ${wb.fields.length} fields staged for front-desk confirmation · audit ${wbId}`,
          now
        );
        pushTranscript(s, {
          role: "system",
          text: L(
            s.locale,
            "Submitted. Your telehealth check-in is staged for front-desk confirmation — nothing is written to your record until a staff member confirms.",
            "Enviado. Su registro de telesalud está preparado para la confirmación de recepción; nada se escribe en su expediente hasta que un miembro del personal lo confirme."
          ),
          locale: s.locale,
        });
        set({
          sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
          counters: { ...state.counters, wb: state.counters.wb + 1 },
        });
        return;
      }

      // In-person pre-op: pending-confirmation record for nurse review; informed consent routed to clinician
      const record = buildPreopRecord(s);
      s.clinical = record;
      s.status = "pending_review";
      s.stepId = "preopReview";
      s.consents = s.consents.map((c) =>
        c.id === "informed_consent"
          ? {
              ...c,
              decision: "pending" as const,
              version: consentDef("informed_consent").version,
              locale: s.locale,
            }
          : c
      );
      s.updatedAt = now;
      pushAudit(
        s,
        "session",
        "IntakeMe session engine",
        `Pre-op intake submitted as pending-confirmation record · ${record.items.length} items · T3 / V0 / A1 — nurse review and clinician confirmation required`,
        now
      );
      pushAudit(
        s,
        "consent",
        "IntakeMe session engine",
        "Informed consent (anesthesia/surgical) routed to the clinician for confirmation — not captured as a patient checkbox",
        now
      );
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Submitted as a pending-confirmation record. A nurse will review your pre-op answers, and a clinician will confirm your informed consent before anything is written to your record.",
          "Enviado como un registro pendiente de confirmación. Una enfermera revisará sus respuestas preoperatorias y un clínico confirmará su consentimiento informado antes de escribir algo en su expediente."
        ),
        locale: s.locale,
      });
      set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
      return;
    }

    if (s.scenario === "clinical") {
      if (!["clinicalReview"].includes(s.stepId) && s.status !== "in_progress") return;
      const clinical = buildClinicalRecord(s);
      s.clinical = clinical;
      s.flags.redFlag = clinical.redFlag;
      s.status = "pending_review";
      s.stepId = "clinicalReview";
      s.updatedAt = now;
      pushAudit(
        s,
        "session",
        "IntakeMe session engine",
        `Clinical intake submitted as pending-confirmation record · ${clinical.items.length} items · T2 / V0 / A1 — not a clinical fact`,
        now
      );
      if (clinical.redFlag) {
        pushAudit(
          s,
          "session",
          "IntakeMe session engine",
          "Red-flag answers surfaced to the clinical queue as pending for human review — no auto-triage, no diagnosis",
          now
        );
      }
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          "Submitted as a pending-confirmation record. A nurse or clinician will review and confirm each item before it becomes part of your medical record. If this feels like an emergency, call 911 now.",
          "Enviado como un registro pendiente de confirmación. Una enfermera o un clínico revisará y confirmará cada elemento antes de que forme parte de su expediente médico. Si esto parece una emergencia, llame al 911 ahora."
        ),
        locale: s.locale,
      });
      set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
      return;
    }

    if (s.scenario === "consent") return;
    if (s.gate !== "G0") return;
    const wbId = `WB-${state.counters.wb}`;
    const wb = makeWriteBack(s, wbId, "staged", now);
    s.writeBack = wb;
    s.status = "staged";
    s.updatedAt = now;
    pushAudit(
      s,
      "writeback",
      "IntakeMe session engine",
      `${s.scenario === "new-patient" || s.scenario === "voice-call" || s.scenario === "card-upload" ? "Registration" : "Visit-specific update"} submitted — ${wb.fields.length} fields staged for front-desk confirmation · audit ${wbId}`,
      now
    );
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        "Submitted. Your answers are staged for front-desk confirmation — nothing is written to your record until a staff member confirms.",
        "Enviado. Sus respuestas están preparadas para la confirmación de recepción; nada se escribe en su expediente hasta que un miembro del personal lo confirme."
      ),
      locale: s.locale,
    });
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      counters: { ...state.counters, wb: state.counters.wb + 1 },
    });
  },

  continueStep: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.status !== "in_progress") return;
    const canContinue =
      raw.stepId === "intro" ||
      raw.stepId === "preopIntro" ||
      (raw.stepId === "eligibility" && raw.eligibility?.status === "active");
    if (!canContinue) return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const from = s.stepId;
    s.stepId = nextStepId(s, from);
    if (from === "eligibility") {
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          `Coverage confirmed for ${s.eligibility?.serviceDate}. Continuing with the next step.`,
          `Cobertura confirmada para ${s.eligibility?.serviceDate}. Continuamos con el siguiente paso.`
        ),
        locale: s.locale,
      });
      pushAudit(
        s,
        "verification",
        "IntakeMe session engine",
        "Eligibility active — patient continued to next step",
        now
      );
    } else if (from === "preopIntro") {
      pushAudit(
        s,
        "session",
        "IntakeMe session engine",
        `Pre-op / telehealth staged intake started${s.onFile?.surgeryDate ? ` · triggered by surgery date ${s.onFile.surgeryDate}` : ""}`,
        now
      );
    } else {
      pushAudit(s, "session", "Patient", "Started clinical pre-visit intake", now);
    }
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  setVoiceOnly: (sessionId, on) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.voiceOnly === on || raw.status === "written") return;
    const s = cloneSession(raw);
    s.voiceOnly = on;
    const now = new Date().toISOString();
    s.updatedAt = now;
    pushAudit(
      s,
      "session",
      "IntakeMe session engine",
      on
        ? "Interaction channel changed to voice-only — every remaining question uses conversational voice regardless of question type (100% voice, 10 : 0 : 0 : 0)"
        : "Interaction channel changed back to multi-modal — conversational text, voice, form and picture mix applies again",
      now
    );
    pushTranscript(s, {
      role: "system",
      text: on
        ? L(s.locale, "Voice-only channel active. All questions are spoken.", "Canal solo de voz activo. Todas las preguntas se leen en voz alta.")
        : L(s.locale, "Multi-modal channel active again.", "Canal multimodal activo de nuevo."),
      locale: s.locale,
    });
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  captureInsuranceCard: (sessionId, side, capture) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const prev = s.insuranceCard ?? {};
    const captureRec = {
      side,
      fileName: capture.fileName,
      source: capture.source,
      capturedAt: now,
      fields: capture.fields.map((f) => ({ ...f, label: { ...f.label } })),
    };
    const nextCard = { ...prev, [side]: captureRec };
    const front = side === "front" ? captureRec : nextCard.front;
    const back = side === "back" ? captureRec : nextCard.back;
    if (front) {
      const memberField = front.fields.find((f) => f.key === "memberId");
      const payerField = front.fields.find((f) => f.key === "payer");
      const nameField = front.fields.find((f) => f.key === "memberName");
      if (memberField) nextCard.memberId = memberField.value;
      const payerId = String(s.answers.payer?.value ?? "");
      const payerStep = getStep("payer");
      const payerLabel = payerId && payerStep ? optionLabel(payerStep, payerId, s.locale) : payerId;
      const checks = [
        {
          label: L(s.locale, "Payer matches your answer", "El pagador coincide con su respuesta"),
          ok: Boolean(
            payerField &&
              payerLabel &&
              payerField.value.trim().toLowerCase() === payerLabel.trim().toLowerCase()
          ),
        },
        {
          label: L(s.locale, "Name matches this session", "El nombre coincide con esta sesión"),
          ok: Boolean(
            nameField &&
              nameField.value.trim().toLowerCase() === s.patientName.trim().toLowerCase()
          ),
        },
        {
          label: L(s.locale, "Member ID format valid", "Formato de member ID válido"),
          ok: Boolean(memberField && isValidMemberIdFormat(memberField.value)),
        },
      ];
      nextCard.checks = checks;
    }
    s.insuranceCard = nextCard;
    s.updatedAt = now;
    const confidences = captureRec.fields.map((f) => f.confidence);
    const avg = confidences.length
      ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length)
      : 0;
    pushAudit(
      s,
      "media",
      "Insurance card media processor",
      `Insurance card ${side} photo received (${capture.source === "sample" ? "sample photo" : capture.fileName}) · processed on-session · ${captureRec.fields.length} fields extracted · average confidence ${avg}% · media attached; extracted values await patient confirmation`,
      now
    );
    pushTranscript(s, {
      role: "system",
      text:
        side === "front"
          ? L(
              s.locale,
              `Insurance card front photo processed. Read ${captureRec.fields.length} fields, including member ID ${nextCard.memberId ?? "—"}. Confirm or edit the member ID below.`,
              `Foto del frente de la tarjeta procesada. Se leyeron ${captureRec.fields.length} campos, incluido el member ID ${nextCard.memberId ?? "—"}. Confirme o edite el member ID abajo.`
            )
          : L(
              s.locale,
              `Insurance card back photo processed. Read ${captureRec.fields.length} fields for claims and pharmacy routing.`,
              `Foto del reverso de la tarjeta procesada. Se leyeron ${captureRec.fields.length} campos para reclamaciones y farmacia.`
            ),
      locale: s.locale,
    });
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  setPatientLocale: (sessionId, locale) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    if (raw.locale === locale) return;
    if (raw.status === "written") return;
    const s = cloneSession(raw);
    const from = s.locale;
    s.locale = locale;
    s.consents = s.consents.map((c) =>
      c.decision === "pending" ? { ...c, locale } : c
    );
    const now = new Date().toISOString();
    s.updatedAt = now;
    pushAudit(
      s,
      "language",
      "IntakeMe session engine",
      `Language switched ${from === "es" ? "Español" : "English"} → ${locale === "es" ? "Español" : "English"} ${
        s.scenario === "consent" ? "in the consent center" : "mid-session"
      } — remaining questions, prompts, read-backs and consent explanations update in place; answered fields keep the language they were captured in`,
      now
    );
    if (s.scenario === "consent") {
      let exceptions = state.exceptions;
      const counter = { n: state.counters.ex };
      if (!["written", "staged"].includes(s.status)) {
        exceptions = syncConsentGate(s, exceptions, state.exceptionOwners, counter, state.consentRules, now);
      }
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }
    pushTranscript(s, {
      role: "system",
      text: L(
        locale,
        "Language switched to English — remaining questions follow immediately.",
        "Idioma cambiado a Español: las preguntas restantes continúan de inmediato."
      ),
      locale,
    });
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  togglePause: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw) return;
    if (!["in_progress", "paused"].includes(raw.status)) return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    if (s.status === "in_progress") {
      s.status = "paused";
      pushAudit(
        s,
        "session",
        "Patient",
        `Session paused at step "${s.stepId}" — answers retained, resumes at the same question`,
        now
      );
    } else {
      s.status = "in_progress";
      pushAudit(s, "session", "Patient", `Session resumed at step "${s.stepId}" with all answers intact`, now);
    }
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  setConsentDecision: (sessionId, consentId, decision) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.scenario !== "consent") return;
    if (raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const def = consentDef(consentId);
    s.consents = s.consents.map((c) => {
      if (c.id !== consentId) return c;
      return {
        ...c,
        decision,
        version: def.version,
        locale: s.locale,
        signer: decision === "pending" ? undefined : s.patientName,
        at: decision === "pending" ? undefined : now,
      };
    });
    pushAudit(
      s,
      "consent",
      "Patient",
      decision === "pending"
        ? `Consent "${def.title.en}" reset to pending`
        : `Consent "${def.title.en}" ${decision} · ${def.version} · ${s.locale}${consentId === "npp_ack" ? " (acknowledgment of receipt, not consent to treat)" : ""}`,
      now
    );
    const counter = { n: state.counters.ex };
    const exceptions = syncConsentGate(
      s,
      state.exceptions,
      state.exceptionOwners,
      counter,
      state.consentRules,
      now
    );
    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
      counters: { ...state.counters, ex: counter.n },
    });
  },

  setConsentInterpreter: (sessionId, need) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.scenario !== "consent") return;
    if (raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    s.flags.interpreterNeeded = need;
    s.flags.accessNeed = need;
    pushAudit(
      s,
      "consent",
      "Patient",
      need
        ? "Requested an interpreter or accessible format for consent explanations"
        : "No longer needs an interpreter or accessible format",
      now
    );
    const counter = { n: state.counters.ex };
    const exceptions = syncConsentGate(
      s,
      state.exceptions,
      state.exceptionOwners,
      counter,
      state.consentRules,
      now
    );
    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
      counters: { ...state.counters, ex: counter.n },
    });
  },

  submitConsentRecord: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.scenario !== "consent") return;
    if (raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const gate = computeGate(s.consents, state.consentRules, s.flags);
    let exceptions = state.exceptions;
    const counter = { n: state.counters.ex };
    const owners = state.exceptionOwners;

    if (gate.gate === "G1") {
      let reason: ExceptionReason;
      if (gate.reason === "language_unmet") {
        reason = "LANG-INTERPRETER";
        s.status = "handoff";
      } else if (gate.reason === "consent_declined") {
        reason = "CONSENT-DECLINED";
        s.status = "blocked";
      } else {
        reason = "CONSENT-MISSING";
        s.status = "blocked";
      }
      const pending = CONSENT_DEFS.filter(
        (d) => state.consentRules[d.id] && s.consents.find((c) => c.id === d.id)?.decision === "pending"
      ).map((d) => d.title.en);
      const declined = CONSENT_DEFS.filter(
        (d) => state.consentRules[d.id] && s.consents.find((c) => c.id === d.id)?.decision === "declined"
      ).map((d) => d.title.en);
      const detail =
        reason === "LANG-INTERPRETER"
          ? "Interpreter or accessible format requested; consent explanation cannot proceed automatically."
          : reason === "CONSENT-DECLINED"
            ? `Required consent declined: ${declined.join(", ")}. Gate G1 — nothing written back.`
            : `Required consent still pending: ${pending.join(", ")}. Gate G1 — write-back blocked until signed.`;
      const r = withException(s, exceptions, owners, reason, counter, {
        at: now,
        detail,
        language: s.locale,
      });
      exceptions = r.list;
      s.gate = "G1";
      s.gateReason = gate.reason;
      s.writeBack = undefined;
      pushAudit(
        s,
        "gate",
        "IntakeMe gate",
        `Consent submission blocked — Gate G1 (${gate.reason}); nothing written back or triggered${r.created ? ` · exception ${r.ex.id}` : ""}`,
        now
      );
      if (r.created) {
        pushAudit(
          s,
          "exception",
          "IntakeMe session engine",
          `Exception ${r.ex.id} opened (${reason}) · owner ${r.ex.owner}`,
          now
        );
      }
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        exceptions,
        counters: { ...state.counters, ex: counter.n },
      });
      return;
    }

    const wbId = `WB-${state.counters.wb}`;
    s.gate = "G0";
    s.gateReason = "";
    s.writeBack = makeWriteBack(s, wbId, "staged", now);
    s.status = "staged";
    s.updatedAt = now;
    const signed = s.consents.filter((c) => c.decision === "signed");
    pushAudit(
      s,
      "consent",
      "IntakeMe session engine",
      `Consent record assembled — ${signed.length} signed items with version, language and signer; signed only after required confirmation`,
      now
    );
    pushAudit(
      s,
      "writeback",
      "IntakeMe session engine",
      `Consent record staged for compliance/front-desk confirmation · audit ${wbId}`,
      now
    );
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      counters: { ...state.counters, wb: state.counters.wb + 1 },
    });
  },

  /* ----------------------------- agent actions ----------------------------- */

  takeOver: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.status === "written" || raw.mode === "human") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    s.mode = "human";
    s.assignedTo = "A. Rivera · Bilingual Registrar";
    if (s.status === "handoff") s.status = "in_progress";
    pushAudit(
      s,
      "takeover",
      "A. Rivera · Bilingual Registrar",
      "Human takeover accepted — AI questioning stopped; transcript, structured fields, language, verification result and exceptions retained",
      now
    );
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        "A team member (A. Rivera, bilingual registrar) joined and took over this session. Everything you already shared stays with them.",
        "Una persona del equipo (A. Rivera, registradora bilingüe) se unió y tomó el control de esta sesión. Todo lo que ya compartió queda con ella."
      ),
      locale: s.locale,
    });
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  handBack: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.mode !== "human" || raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const prev = s.assignedTo;
    s.mode = "ai";
    s.assignedTo = undefined;
    // Automation resumes from the current step: "handoff" means "waiting for a
    // human", so never leave the session in that state after handing it back.
    if (s.status === "handoff") s.status = "in_progress";
    // If the AI takes back an eligibility step whose last check did not pass,
    // re-run 270/271 with the current answers (e.g. a member ID corrected by
    // staff) instead of stranding the patient on a failed result card.
    const recheckEligibility =
      s.stepId === "eligibility" &&
      !!s.eligibility &&
      s.eligibility.status !== "active" &&
      s.eligibility.status !== "self_pay";
    if (recheckEligibility) s.eligibility = undefined;
    pushAudit(
      s,
      "takeover",
      prev ?? "Staff",
      "Handed back to AI with full context — automation resumes from the current step",
      now
    );
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        "The automated assistant is continuing this session with the same context.",
        "El asistente automatizado continúa esta sesión con el mismo contexto."
      ),
      locale: s.locale,
    });
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
    if (recheckEligibility) get().runEligibility(sessionId);
  },

  rerunEligibility: (sessionId, rawMemberId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.status === "written") return;
    const memberId = rawMemberId.trim().toUpperCase();
    if (!isValidMemberIdFormat(memberId)) return;
    if (raw.mode !== "human") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const payerId = String(s.answers.payer?.value ?? "aetna");
    const payerAnswer = s.answers.payer;
    if (!payerAnswer) {
      const payerStep = getStep("payer");
      s.answers.payer = {
        key: "payer",
        value: payerId,
        display: payerStep?.options?.find((o) => o.value === payerId)?.label[s.locale] ?? payerId,
        track: "T1",
        verify: "V0",
        locale: s.locale,
        source: "patient",
        at: now,
      };
      if (!s.order.includes("payer")) s.order.push("payer");
    }
    const prevId = s.answers.memberId?.display ?? "—";
    s.answers.memberId = {
      key: "memberId",
      value: memberId,
      display: memberId,
      track: "T1",
      verify: "V3",
      locale: s.locale,
      source: "staff",
      at: now,
    };
    if (!s.order.includes("memberId")) s.order.push("memberId");

    pushAudit(
      s,
      "answer",
      s.assignedTo ?? "A. Rivera · Bilingual Registrar",
      `Member ID corrected by staff: ${prevId} → ${memberId} (T1 · V3 · source staff — critical field entered by staff, not counted as automated)`,
      now
    );

    const res = checkEligibility(payerId, memberId, now);
    s.eligibility = res;
    s.identity = { state: "V1", identifiers: ["name", "DOB", "member ID"] };

    let exceptions = state.exceptions;
    const counter = { n: state.counters.ex };
    const owners = state.exceptionOwners;
    let wbSeq = state.counters.wb;

    if (res.status === "active") {
      pushAudit(
        s,
        "verification",
        "Eligibility service (270/271)",
        `Staff re-ran 270/271 · active for ${res.serviceDate} · code 1 · ${res.payer} · ${res.memberId} · copay $${res.copay}`,
        now
      );
      exceptions = resolveOpenExceptions(
        s,
        exceptions,
        ["ELIG-INACTIVE", "ELIG-TIMEOUT"],
        `Staff corrected member ID to ${memberId}; eligibility re-run: active for service date (271 code 1).`,
        s.assignedTo ?? "A. Rivera · Bilingual Registrar",
        now
      );
      if (s.gate === "G0") {
        const wbId = `WB-${wbSeq}`;
        wbSeq += 1;
        const wb = makeWriteBack(s, wbId, "staged", now);
        s.writeBack = wb;
        s.status = "staged";
        pushAudit(
          s,
          "writeback",
          "Write-back adapter",
          `Administrative fields staged for confirmation · audit ${wbId} · ${wb.fields.length} fields`,
          now
        );
      }
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "I corrected the member ID and re-ran your eligibility: your plan is active for the date of service. Your registration is ready to be written to your record after a final confirmation.",
          "Corregí el member ID y volví a verificar su elegibilidad: su plan está activo para la fecha de servicio. Su registro está listo para escribirse en su expediente tras una confirmación final."
        ),
        locale: s.locale,
      });
    } else {
      const reason: ExceptionReason = res.status === "inactive" ? "ELIG-INACTIVE" : "ELIG-TIMEOUT";
      pushAudit(
        s,
        "verification",
        "Eligibility service (270/271)",
        `Staff re-ran 270/271 · still ${res.status} (code ${res.code}) · ${res.memberId} · no write-back`,
        now
      );
      const detail =
        res.status === "inactive"
          ? `Staff re-ran 270/271 with ${res.memberId}: 271 code 65 — plan still not active on ${res.serviceDate}. Member ID may be for an inactive plan; verify with payer.`
          : `Staff re-ran 270/271 with ${res.memberId}: timeout — no usable 271 response. Retry or verify in the clearinghouse portal.`;
      const r = withException(s, exceptions, owners, reason, counter, {
        at: now,
        detail,
        language: s.locale,
      });
      exceptions = r.list;
      s.status = "in_progress";
      if (!s.exceptionIds.includes(r.ex.id)) s.exceptionIds.push(r.ex.id);
      pushTranscript(s, {
        role: "ai",
        text: L(
          s.locale,
          "I re-ran the check, but the plan still isn't confirmed for the date of service. I'm keeping your case with billing so they can verify it with the payer — nothing has been written to your record yet.",
          "Volví a hacer la verificación, pero el plan aún no está confirmado para la fecha de servicio. Mantengo su caso con facturación para que lo verifiquen con la aseguradora; todavía no se ha escrito nada en su expediente."
        ),
        locale: s.locale,
      });
    }

    s.updatedAt = now;
    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
      counters: { ex: counter.n, wb: wbSeq },
    });
  },

  agentEditField: (sessionId, key, value) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.mode !== "human" || raw.status === "written") return;
    const s = cloneSession(raw);
    const prev = s.answers[key];
    if (!prev) return;
    const trimmed = value.trim();
    if (!trimmed || trimmed === prev.value) return;
    const now = new Date().toISOString();
    s.answers[key] = {
      ...prev,
      value: trimmed,
      display: trimmed,
      source: "staff",
      verify: "V3",
      at: now,
      locale: s.locale,
    };
    pushAudit(
      s,
      "answer",
      s.assignedTo ?? "Staff",
      `Field ${key} edited by staff: "${prev.display}" → "${trimmed}" (source staff · V3 · no re-ask)`,
      now
    );
    if (s.writeBack && s.writeBack.status === "staged") {
      s.writeBack.fields = makeWriteBack(s, s.writeBack.auditId, "staged", now).fields;
    }
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  advanceClinical: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || !["clinical", "preop"].includes(raw.scenario) || !raw.clinical) return;
    if (raw.status === "written") return;
    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const c = s.clinical!;
    const isPreop = s.scenario === "preop";
    if (c.stage === "pending") {
      c.stage = "structured";
      c.items = c.items.map((it) => ({ ...it, verify: "V3" as Verify }));
      pushAudit(
        s,
        "verification",
        "M. Okafor · MA",
        isPreop
          ? `MA/nurse reviewed and structured the pending pre-op record (${c.items.length} items) · T3 / V3 / A2 — still pending until the clinician confirms the record and informed consent`
          : `MA/nurse reviewed and structured the pending record (${c.items.length} items) · T2 / V3 / A2 — still patient-reported until a clinician confirms`,
        now
      );
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          isPreop
            ? "A nurse structured your pre-op answers for clinician review. Informed consent is still waiting for the clinician to confirm it."
            : "A medical assistant structured your answers for clinician review. They are still pending confirmation and not yet a clinical fact.",
          isPreop
            ? "Una enfermera organizó sus respuestas preoperatorias para revisión clínica. El consentimiento informado aún espera la confirmación del clínico."
            : "Un asistente médico organizó sus respuestas para revisión clínica. Aún están pendientes de confirmación y no son un hecho clínico."
        ),
        locale: s.locale,
      });
    } else if (c.stage === "structured") {
      c.stage = "confirmed";
      c.items = c.items.map((it) => ({ ...it, verify: "V4" as Verify }));
      if (isPreop) {
        // Clinician confirms the anesthesia/surgical informed consent — never captured as a patient checkbox.
        s.consents = s.consents.map((cn) =>
          cn.id === "informed_consent"
            ? {
                ...cn,
                decision: "signed" as const,
                version: consentDef("informed_consent").version,
                locale: s.locale,
                signer: "Dr. S. Patel · Clinician",
                at: now,
              }
            : cn
        );
      }
      s.status = "staged";
      const wbId = `WB-${state.counters.wb}`;
      s.writeBack = makeWriteBack(s, wbId, "staged", now);
      pushAudit(
        s,
        "verification",
        "Dr. S. Patel · Clinician",
        isPreop
          ? `Clinician confirmed ${c.items.length} pre-op items (T3 / V4) and confirmed informed consent (anesthesia/surgical, clinician-confirmed — never a patient checkbox) · A3 — pending write-back`
          : `Clinician confirmed ${c.items.length} clinical items · T2 / V4 / A3 — clinical fact; pending write-back`,
        now
      );
      pushAudit(
        s,
        "writeback",
        "IntakeMe session engine",
        isPreop
          ? `Pre-op summary + confirmed informed consent staged for write-back · audit ${wbId}`
          : `Clinical prep summary staged for write-back · audit ${wbId}`,
        now
      );
      pushTranscript(s, {
        role: "system",
        text: L(
          s.locale,
          isPreop
            ? "A clinician confirmed your pre-op record and your informed consent. It is now ready to be written to your chart."
            : "A clinician confirmed your clinical record. It is now ready to be written to your chart.",
          isPreop
            ? "Un clínico confirmó su registro preoperatorio y su consentimiento informado. Ahora está listo para escribirse en su expediente."
            : "Un clínico confirmó su registro clínico. Ahora está listo para escribirse en su expediente."
        ),
        locale: s.locale,
      });
      s.updatedAt = now;
      set({
        sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
        counters: { ...state.counters, wb: state.counters.wb + 1 },
      });
      return;
    }
    s.updatedAt = now;
    set({ sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)) });
  },

  confirmWriteBack: (sessionId) => {
    const state = get();
    const raw = state.sessions.find((s) => s.id === sessionId);
    if (!raw || raw.status === "written") return;
    if (raw.gate !== "G0") return;
    if (
      (raw.scenario === "clinical" || (raw.scenario === "preop" && raw.clinical)) &&
      raw.clinical?.stage !== "confirmed"
    )
      return;
    if (raw.scenario === "consent" && raw.writeBack?.status !== "staged") return;
    if (
      raw.scenario === "new-patient" ||
      raw.scenario === "voice-call" ||
      raw.scenario === "card-upload" ||
      raw.scenario === "established" ||
      raw.scenario === "preop"
    ) {
      if (raw.writeBack?.status !== "staged" && raw.writeBack?.status !== "failed") return;
    }
    if (!raw.writeBack) return;

    const s = cloneSession(raw);
    const now = new Date().toISOString();
    const wb = s.writeBack!;
    const triggers = triggersFor(s);
    wb.status = "written";
    wb.at = now;
    wb.triggers = triggers;
    wb.rejectedFields = undefined;
    s.status = "written";
    s.updatedAt = now;

    pushAudit(
      s,
      "writeback",
      "Write-back adapter",
      `Committed to PM/EHR · audit ${wb.auditId} · ${wb.fields.length} fields · triggers: ${triggers.join("; ")}`,
      now
    );
    pushTranscript(s, {
      role: "system",
      text: L(
        s.locale,
        `Written to your record (audit ${wb.auditId}). Front desk, billing and care-team queues were notified.`,
        `Escrito en su expediente (auditoría ${wb.auditId}). Se notificó a recepción, facturación y al equipo de atención.`
      ),
      locale: s.locale,
    });

    const exceptions = resolveOpenExceptions(
      s,
      state.exceptions,
      ["WB-REJECTED"],
      `Rejected field completed manually from the session record; write-back retried and committed (audit ${wb.auditId}).`,
      s.assignedTo ?? "Front desk",
      now
    );

    set({
      sessions: state.sessions.map((x) => (x.id === sessionId ? s : x)),
      exceptions,
    });
  },

  /* ----------------------------- ops / admin ----------------------------- */

  resolveException: (exceptionId, resolution, by) => {
    const state = get();
    const ex = state.exceptions.find((e) => e.id === exceptionId);
    if (!ex || ex.status === "resolved") return;
    const now = new Date().toISOString();
    const actor = by ?? "A. Rivera · Operations";
    const exceptions = state.exceptions.map((e) =>
      e.id === exceptionId
        ? {
            ...e,
            status: "resolved" as const,
            resolution: resolution.trim() || "Resolved by staff.",
            resolvedAt: now,
            resolvedBy: actor,
          }
        : e
    );
    const sessions = state.sessions.map((s) => {
      if (s.id !== ex.sessionId) return s;
      const c = cloneSession(s);
      pushAudit(
        c,
        "exception",
        actor,
        `Exception ${ex.id} (${ex.reason}) resolved: ${resolution.trim() || "Resolved by staff."}`,
        now
      );
      c.updatedAt = now;
      return c;
    });
    set({ exceptions, sessions });
  },

  setExceptionOwner: (reason, owner) => {
    const state = get();
    const exceptionOwners = { ...state.exceptionOwners, [reason]: owner };
    const exceptions = state.exceptions.map((e) =>
      e.reason === reason && e.status === "open" ? { ...e, owner } : e
    );
    set({ exceptionOwners, exceptions });
  },

  setConsentRuleRequired: (consentId, required) => {
    const state = get();
    const consentRules = { ...state.consentRules, [consentId]: required };
    const now = new Date().toISOString();
    let exceptions = state.exceptions;
    const counter = { n: state.counters.ex };
    const sessions = state.sessions.map((raw) => {
      if (raw.scenario !== "consent" || raw.status === "written") return raw;
      const s = cloneSession(raw);
      exceptions = syncConsentGate(
        s,
        exceptions,
        state.exceptionOwners,
        counter,
        consentRules,
        now
      );
      return s;
    });
    set({
      consentRules,
      sessions,
      exceptions,
      counters: { ...state.counters, ex: counter.n },
    });
  },

  setIdentityThreshold: (n) => set({ identityThreshold: Math.max(1, Math.min(3, n)) }),

  toggleFieldCustom: (rowId) =>
    set((state) => ({
      fieldMap: state.fieldMap.map((r) =>
        r.id === rowId ? { ...r, requiresCustomCode: !r.requiresCustomCode } : r
      ),
    })),

  setModalityOverride: (stepId, modality) =>
    set((state) => {
      const next = { ...state.modalityOverrides };
      if (modality === null) delete next[stepId];
      else next[stepId] = modality;
      return { modalityOverrides: next };
    }),

  validateSuggestion: (id) =>
    set((state) => ({
      suggestions: state.suggestions.map((q) =>
        q.id === id && q.status === "proposed" ? { ...q, status: "shadow" } : q
      ),
    })),

  applySuggestion: (id) =>
    set((state) => ({
      suggestions: state.suggestions.map((q) =>
        q.id === id && q.status === "shadow" ? { ...q, status: "applied" } : q
      ),
    })),

  dismissSuggestion: (id) =>
    set((state) => ({
      suggestions: state.suggestions.map((q) =>
        q.id === id && q.status !== "applied" ? { ...q, status: "dismissed" } : q
      ),
    })),
}));

/* ------------------------------------------------------------------ */
/* Derived selectors                                                  */
/* ------------------------------------------------------------------ */

export function sessionAction(session: IntakeSession, track: IntakeSession["answers"][string]["track"], verify: Verify) {
  return resolveAction(track, verify, session.gate);
}

export function isAttention(s: IntakeSession): boolean {
  if (s.status === "written") return false;
  if (["handoff", "blocked", "staged", "pending_review"].includes(s.status)) return true;
  if (s.mode === "human" && s.status === "in_progress") return true;
  return false;
}

export function isAutomated(s: IntakeSession): boolean {
  if (s.status !== "written") return false;
  if (s.mode === "human") return false;
  return !Object.values(s.answers).some((a) => a.source === "staff");
}

export function countCompletedSteps(s: IntakeSession): number {
  if (s.scenario === "consent" || !FLOW_ORDER[s.scenario as FlowScenario]) return 0;
  const order = FLOW_ORDER[s.scenario as FlowScenario];
  const idx = order.indexOf(s.stepId);
  if (idx <= 0) return 0;
  let count = 0;
  for (let i = 0; i < idx; i++) {
    const id = order[i];
    const step = ALL_STEPS[id];
    if (!step) continue;
    if (step.when && !step.when(s)) continue;
    if (step.kind === "info" || step.kind === "consent" || step.kind === "review") count++;
    else if (step.fieldKey && s.answers[step.fieldKey]) count++;
    else if (id === "language" && s.answers.language) count++;
  }
  return count;
}

export function currentStepMeta(s: IntakeSession) {
  const step = getStep(s.stepId);
  const list = step ? answerList(s, step.fieldKey ?? "") : [];
  const val = step ? answerValue(s, step.fieldKey ?? "") : "";
  return { step, list, val };
}

export function lastAnswer(s: IntakeSession, key: string): string {
  return s.answers[key]?.display ?? "";
}

export type { IntakeSession, ExceptionItem, AuditEvent, ConsentRecord, TranscriptEntry, QualitySuggestion };
