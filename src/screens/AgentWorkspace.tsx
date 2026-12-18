import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleDot,
  Clock,
  FileText,
  Hand,
  ImagePlus,
  Languages,
  MessageSquare,
  Pencil,
  Phone,
  Play,
  RotateCcw,
  ScanLine,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCheck,
  UserRound,
  X,
} from "lucide-react";
import { isAttention, useApp } from "../store";
import type { CardField, CardSide, IntakeSession, Locale, Track, Verify } from "../types";
import {
  CHANNEL_LABEL,
  CONSENT_DEFS,
  EXCEPTION_CATALOG,
  SCENARIO_LABEL,
  consentDef,
  resolveAction,
} from "../rules";
import { FIELD_LABELS, eligibilityLabel, fmtClock, fmtDateTime } from "../engine";
import { isValidMemberIdFormat } from "../flows";
import {
  ActionChip,
  Banner,
  Card,
  Chip,
  EligibilityChip,
  GateChip,
  PageHeader,
  StatusChip,
  TrackChip,
  VerifyChip,
  cx,
} from "../components/ui";

type ListFilter = "attention" | "all" | "written";

export default function AgentWorkspace() {
  const sessions = useApp((s) => s.sessions);
  const activeId = useApp((s) => s.activeAgentSessionId);
  const openAgent = useApp((s) => s.openAgent);
  const [filter, setFilter] = useState<ListFilter>("attention");
  const [query, setQuery] = useState("");

  const sorted = useMemo(() => {
    const order = (s: IntakeSession) => {
      if (["handoff", "blocked"].includes(s.status)) return 0;
      if (s.status === "pending_review" || s.status === "staged") return 1;
      if (s.mode === "human" && s.status === "in_progress") return 2;
      if (s.status === "in_progress" || s.status === "paused") return 3;
      return 4;
    };
    return [...sessions]
      .filter((s) => {
        if (filter === "attention" && !isAttention(s)) return false;
        if (filter === "written" && s.status !== "written") return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          return (
            s.patientName.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.scenario.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const d = order(a) - order(b);
        if (d !== 0) return d;
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [sessions, filter, query]);

  const active = sessions.find((s) => s.id === activeId) ?? sorted[0] ?? sessions[0];
  const attentionCount = sessions.filter(isAttention).length;
  const writtenCount = sessions.filter((s) => s.status === "written").length;

  return (
    <div>
      <PageHeader
        eyebrow="Staff-facing · operations"
        title="Agent live session workspace"
        subtitle="Transcript, structured fields with T / V / A stamps, verification chips, language status, exceptions, takeover and hand-back — so a human taking over never re-asks a question the patient already answered."
        actions={
          <div className="flex items-center gap-2 text-[12px] text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-500" /> {attentionCount} need attention
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {writtenCount} written back
            </span>
          </div>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Queue */}
        <div className="card flex max-h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden">
          <div className="border-b border-line p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patient or session…"
                className="input py-2 pl-8 text-[12.5px]"
              />
            </div>
            <div className="mt-2.5 flex gap-1 rounded-lg bg-soft p-0.5">
              {(
                [
                  ["attention", `Needs attention · ${attentionCount}`],
                  ["all", `All · ${sessions.length}`],
                  ["written", `Written · ${writtenCount}`],
                ] as [ListFilter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={cx(
                    "flex-1 rounded-md px-1.5 py-1.5 text-[11px] font-semibold transition-colors",
                    filter === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="scroll-thin flex-1 overflow-y-auto p-2">
            {sorted.length === 0 && (
              <div className="px-3 py-8 text-center text-[12.5px] text-faint">
                No sessions in this view.
              </div>
            )}
            {sorted.map((s) => {
              const selected = active?.id === s.id;
              const initials = s.patientName
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("");
              return (
                <button
                  key={s.id}
                  onClick={() => openAgent(s.id)}
                  className={cx(
                    "mb-1 flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition-colors",
                    selected ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-soft/70"
                  )}
                >
                  <span
                    className={cx(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                      selected ? "bg-brand-600 text-white" : "bg-soft text-muted"
                    )}
                  >
                    {initials}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-[13px] font-semibold text-ink">{s.patientName}</span>
                      <StatusChip status={s.status} />
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                      <span>{SCENARIO_LABEL[s.scenario]}</span>
                      <span>·</span>
                      <span>{CHANNEL_LABEL[s.channel]}</span>
                      <span>·</span>
                      <span className="font-semibold uppercase">{s.locale}</span>
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-1">
                      <span className="font-mono text-[10.5px] text-faint">{s.id}</span>
                      {s.gate === "G1" && (
                        <Chip className="bg-rose-50 text-rose-700 ring-rose-200">G1</Chip>
                      )}
                      {s.mode === "human" && (
                        <Chip className="bg-amber-50 text-amber-800 ring-amber-200">Human</Chip>
                      )}
                      {s.status === "written" && s.writeBack && (
                        <span className="text-[10.5px] text-faint">{s.writeBack.auditId}</span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detail */}
        {active && <SessionDetail key={active.id} session={active} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Session detail                                                      */
/* ------------------------------------------------------------------ */

function stampFor(s: IntakeSession): { track: Track; verify: Verify; note: string } {
  if (s.scenario === "consent") {
    const decidedRequired = s.consents.every((c) => c.decision !== "pending");
    return {
      track: "T4",
      verify: s.status === "staged" || s.status === "written" ? "V3" : decidedRequired ? "V3" : "V0",
      note: "Consent & compliance",
    };
  }
  if (s.scenario === "clinical") {
    const stage = s.clinical?.stage;
    return {
      track: "T2",
      verify: stage === "confirmed" ? "V4" : stage === "structured" ? "V3" : "V0",
      note: "Clinical intake",
    };
  }
  if (s.scenario === "preop") {
    const stage = s.clinical?.stage;
    const note = "Pre-op / telehealth staged intake";
    if (stage === "confirmed") return { track: "T3", verify: "V4", note };
    if (stage === "structured") return { track: "T3", verify: "V3", note };
    if (s.status === "staged" || s.status === "written") return { track: "T3", verify: "V3", note };
    if (s.eligibility?.status === "active") return { track: "T3", verify: "V2", note };
    return { track: "T3", verify: "V0", note };
  }
  if (s.scenario === "established") {
    if (s.status === "staged" || s.status === "written") return { track: "T3", verify: "V3", note: "Staged / visit-specific" };
    if (s.eligibility?.status === "active") return { track: "T3", verify: "V2", note: "Staged / visit-specific" };
    return { track: "T3", verify: "V0", note: "Staged / visit-specific" };
  }
  if (s.eligibility?.status === "active") {
    const staffId = s.answers.memberId?.source === "staff";
    return { track: "T1", verify: staffId ? "V3" : "V2", note: "Administrative registration" };
  }
  if (s.eligibility && s.eligibility.status !== "self_pay") {
    return { track: "T1", verify: "V1", note: "Administrative registration" };
  }
  if (s.status === "staged" || s.status === "written") return { track: "T1", verify: "V3", note: "Administrative registration" };
  return { track: "T1", verify: "V0", note: "Administrative registration" };
}

function SessionDetail({ session }: { session: IntakeSession }) {
  const [tab, setTab] = useState<"fields" | "transcript" | "audit">("fields");
  const takeOver = useApp((s) => s.takeOver);
  const handBack = useApp((s) => s.handBack);
  const rerunEligibility = useApp((s) => s.rerunEligibility);
  const advanceClinical = useApp((s) => s.advanceClinical);
  const confirmWriteBack = useApp((s) => s.confirmWriteBack);
  const agentEditField = useApp((s) => s.agentEditField);
  const setScreen = useApp((s) => s.setScreen);
  const exceptions = useApp((s) => s.exceptions);

  const stamp = stampFor(session);
  const allowed = resolveAction(stamp.track, stamp.verify, session.gate);
  const openExceptions = exceptions.filter(
    (e) => e.sessionId === session.id && e.status === "open"
  );
  const written = session.status === "written";
  const initials = session.patientName
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");

  const consentNeedsAttention = session.consents.some(
    (c) => c.decision !== "pending" || session.scenario === "consent"
  );

  return (
    <div className="min-w-0 space-y-4">
      {/* Header */}
      <div className="card p-5" data-demo="agent.header">
        <div className="flex flex-wrap items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-600 text-[14px] font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[19px] font-semibold tracking-[-0.01em] text-ink">
                {session.patientName}
              </h2>
              <StatusChip status={session.status} />
              <GateChip gate={session.gate} />
              {session.mode === "human" ? (
                <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
                  <UserCheck className="h-3 w-3" /> Human · {session.assignedTo ?? "assigned"}
                </Chip>
              ) : (
                <Chip className="bg-brand-50 text-brand-700 ring-brand-100">
                  <Bot className="h-3 w-3" /> AI handling
                </Chip>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
              <span className="font-mono">{session.id}</span>
              <span>{SCENARIO_LABEL[session.scenario]}</span>
              <span className="inline-flex items-center gap-1">
                {session.channel === "phone" ? (
                  <Phone className="h-3 w-3" />
                ) : session.channel === "sms" ? (
                  <MessageSquare className="h-3 w-3" />
                ) : (
                  <FileText className="h-3 w-3" />
                )}
                {CHANNEL_LABEL[session.channel]}
              </span>
              <span className="inline-flex items-center gap-1">
                <Languages className="h-3.5 w-3.5" />
                {session.locale === "es" ? "Español (ES)" : "English (EN)"}
                {session.flags.interpreterNeeded && " · interpreter needed"}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3" /> updated {fmtClock(session.updatedAt)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!written && session.mode === "ai" && (
              <button className="btn-primary btn-sm" data-demo="agent.takeover" onClick={() => takeOver(session.id)}>
                <Hand className="h-3.5 w-3.5" /> Take over
              </button>
            )}
            {!written && session.mode === "human" && session.status !== "staged" && (
              <button className="btn-secondary btn-sm" onClick={() => handBack(session.id)}>
                <Bot className="h-3.5 w-3.5" /> Hand back to AI
              </button>
            )}
            {written && (
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                <BadgeCheck className="h-3 w-3" /> Written · {session.writeBack?.auditId}
              </Chip>
            )}
          </div>
        </div>

        {/* Verification chips */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5" data-demo="agent.chips">
          <Chip
            className={
              session.identity.state === "V1"
                ? "bg-sky-50 text-sky-700 ring-sky-200"
                : "bg-slate-100 text-slate-600 ring-slate-200"
            }
            title="Identity state and identifiers used for matching"
          >
            Identity {session.identity.state}
            {session.identity.identifiers.length > 0 && (
              <span className="font-medium opacity-80">
                · {session.identity.identifiers.length} identifiers
              </span>
            )}
          </Chip>
          {session.eligibility ? (
            <>
              <EligibilityChip status={session.eligibility.status} />
              <Chip className="bg-white text-muted ring-line">
                {session.eligibility.payer} · {session.eligibility.memberId}
              </Chip>
            </>
          ) : (
            <Chip className="bg-white text-muted ring-line">
              Eligibility · {session.answers.payer?.value === "selfpay" ? "self-pay (not needed)" : "not checked"}
            </Chip>
          )}
          <Chip className="bg-white text-muted ring-line" title="Prior authorization is asynchronous: submit, flag gaps, track status — never promise approval or payment">
            PA status · not requested / tracked only
          </Chip>
          {session.scenario === "preop" && (() => {
            const ic = session.consents.find((c) => c.id === "informed_consent");
            const confirmed = ic?.decision === "signed";
            return (
              <Chip
                className={
                  confirmed
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                    : "bg-violet-50 text-violet-700 ring-violet-200"
                }
                title="Informed consent is never a patient checkbox — it is routed to the clinician for confirmation."
              >
                {confirmed
                  ? "Informed consent · clinician-confirmed"
                  : "Informed consent · routed to clinician"}
              </Chip>
            );
          })()}
          {(session.status === "staged" || written) && (
            <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
              Write-back ·{" "}
              {session.writeBack?.status === "failed"
                ? "failed (field rejected)"
                : written
                  ? "committed"
                  : "staged, awaiting confirm"}
            </Chip>
          )}
        </div>

        {/* Rule stamp */}
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-soft/45 px-4 py-3" data-demo="agent.ruleStamp">
          <div className="label">Rule stamp right now</div>
          <TrackChip track={stamp.track} />
          <VerifyChip verify={stamp.verify} />
          <span className="text-faint">→</span>
          <ActionChip level={allowed} label />
          <div className="min-w-[200px] flex-1 text-[11.5px] leading-snug text-muted">
            {session.gate === "G1"
              ? "Gate G1 overrides the matrix: every track is capped at A1 — capture, explain and route only."
              : `${stamp.note}: highest allowed action is ${allowed} at ${stamp.track} / ${stamp.verify}.`}
          </div>
        </div>
      </div>

      {session.gate === "G1" && (
        <div data-demo="agent.gateBanner">
        <Banner tone="bad" icon={<ShieldAlert className="h-4 w-4" />}>
          <strong className="font-semibold">Gate G1 is closed{session.gateReason ? ` (${session.gateReason.replace("_", " ")})` : ""}.</strong>{" "}
          Nothing can be written back or triggered. The session is capped at A1 until the consent/access requirement is met.
          {openExceptions[0] && (
            <span className="mt-1 block">
              Open exception: <span className="font-semibold">{openExceptions[0].id}</span> ·{" "}
              {openExceptions[0].reason} · owner {openExceptions[0].owner}
            </span>
          )}
        </Banner>
        </div>
      )}

      {/* Contextual next action */}
      <div data-demo="agent.nextaction">
        <NextAction
          session={session}
          allowed={allowed}
          formatError
          onTakeOver={() => takeOver(session.id)}
          onRerun={(id) => rerunEligibility(session.id, id)}
          onAdvanceClinical={() => advanceClinical(session.id)}
          onConfirmWriteBack={() => confirmWriteBack(session.id)}
          onOpenExceptions={() => setScreen("exceptions")}
        />
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-line">
        {(
          [
            ["fields", `Structured fields (${session.order.length})`],
            ["transcript", `Transcript (${session.transcript.length})`],
            ["audit", `Audit trail (${session.audit.length})`],
          ] as [typeof tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            data-demo={`agent.tab.${id}`}
            onClick={() => setTab(id)}
            className={cx(
              "-mb-px border-b-2 px-3.5 py-2.5 text-[12.5px] font-semibold transition-colors",
              tab === id
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-muted hover:text-ink"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "fields" && (
        <div data-demo="agent.fields">
          <FieldsTab
            session={session}
            consentNeedsAttention={consentNeedsAttention}
            onEdit={(key, value) => agentEditField(session.id, key, value)}
          />
        </div>
      )}
      {tab === "transcript" && (
        <div data-demo="agent.transcript">
          <TranscriptTab session={session} />
        </div>
      )}
      {tab === "audit" && (
        <div data-demo="agent.audit">
          <AuditTab session={session} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Next action panel                                                   */
/* ------------------------------------------------------------------ */

function NextAction({
  session,
  allowed,
  onTakeOver,
  onRerun,
  onAdvanceClinical,
  onConfirmWriteBack,
  onOpenExceptions,
}: {
  session: IntakeSession;
  allowed: string;
  formatError?: boolean;
  onTakeOver: () => void;
  onRerun: (memberId: string) => void;
  onAdvanceClinical: () => void;
  onConfirmWriteBack: () => void;
  onOpenExceptions: () => void;
}) {
  const [memberId, setMemberId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const allExceptions = useApp((s) => s.exceptions);
  const openExceptions = allExceptions.filter(
    (e) => e.sessionId === session.id && e.status === "open"
  );
  const payerId = String(session.answers.payer?.value ?? "aetna");
  const sampleId =
    payerId === "bcbs"
      ? "BCB5512094"
      : payerId === "uhc"
        ? "UHC7731045"
        : payerId === "medicaid"
          ? "MCD3098122"
          : "AET4820193";
  const t = (en: string, es: string) => (session.locale === "es" ? es : en);

  const submitRerun = () => {
    if (!isValidMemberIdFormat(memberId)) {
      setError("Member ID format: 3 letters + 5–10 digits (e.g. AET4820193).");
      return;
    }
    setError(null);
    onRerun(memberId);
    setEditing(false);
  };

  /* Written */
  if (session.status === "written" && session.writeBack) {
    return (
      <Card demo="agent.written" className="border-emerald-200 bg-emerald-50/40">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-semibold text-ink">
              Committed to EHR/PM · audit {session.writeBack.auditId} · {session.writeBack.fields.length} fields
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {session.writeBack.triggers.map((tr) => (
                <Chip key={tr} className="bg-white text-emerald-800 ring-emerald-200">
                  <Check className="h-3 w-3" /> {tr}
                </Chip>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Committed at {fmtDateTime(session.writeBack.at)} with an audit ID. Every confirmation, correction and
              handoff is attached to the session record.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  /* Clinical / pre-op confirmation workflow */
  if ((session.scenario === "clinical" || session.scenario === "preop") && session.clinical) {
    const stage = session.clinical.stage;
    const isPreop = session.scenario === "preop";
    if (session.status === "pending_review" || stage !== "pending") {
      return (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="label mb-1">
                {isPreop ? "Pre-op confirmation workflow · T3 + T4" : "Clinical confirmation workflow · T2"}
              </div>
              <div className="text-[14.5px] font-semibold text-ink">
                {stage === "pending"
                  ? isPreop
                    ? "Pending-confirmation pre-op record — nurse review next; informed consent routed to clinician"
                    : "Pending-confirmation record — not a clinical fact"
                  : stage === "structured"
                    ? isPreop
                      ? "Nurse structured the pre-op record (V3 · A2) — clinician confirms the record and informed consent"
                      : "Structured by MA/nurse (V3 · A2) — clinician confirmation required"
                    : isPreop
                      ? "Clinician confirmed the pre-op record and informed consent (V4 · A3) — write-back staged"
                      : "Clinician confirmed (V4 · A3) — write-back staged"}
              </div>
              <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
                {stage === "pending"
                  ? isPreop
                    ? "Pre-op answers stay labelled patient-reported (V0 · A1). Informed consent for anesthesia/surgery is routed to the clinician — the automated flow never captures it as a checkbox."
                    : "Patient-reported answers stay labelled patient-reported (V0 · A1). No diagnosis, no auto-triage. A red flag is surfaced to the clinical queue for human review only."
                  : stage === "structured"
                    ? isPreop
                      ? "The nurse structured the pre-op set for review. The record is not confirmed and informed consent is not signed until a clinician confirms both."
                      : "The MA/nurse structured the record for review. It is still not a clinical fact until a clinician confirms or edits each item."
                    : `Write-back ${session.writeBack?.auditId ?? ""} is staged. Confirm to commit the ${
                        isPreop ? "pre-op summary, confirmed informed consent" : "clinical prep summary"
                      } and notify the ${isPreop ? "pre-op" : "rooming"} queue.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {stage === "pending" && (
                <button className="btn-primary" data-demo="agent.advanceClinical" onClick={onAdvanceClinical}>
                  <Stethoscope className="h-4 w-4" /> MA/nurse: review &amp; structure (V3 · A2)
                </button>
              )}
              {stage === "structured" && (
                <button className="btn-primary" data-demo="agent.advanceClinical" onClick={onAdvanceClinical}>
                  <Stethoscope className="h-4 w-4" />{" "}
                  {isPreop
                    ? "Clinician: confirm record & informed consent (V4 · A3)"
                    : "Clinician: confirm record (V4 · A3)"}
                </button>
              )}
              {stage === "confirmed" && (
                <button className="btn-primary" data-demo="agent.confirmWriteBack" onClick={onConfirmWriteBack}>
                  <Send className="h-4 w-4" /> Confirm &amp; write back (A3)
                </button>
              )}
            </div>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {(["pending", "structured", "confirmed"] as const).map((st, i) => (
              <div
                key={st}
                className={cx(
                  "rounded-lg border px-3 py-2 text-[11.5px] font-medium",
                  stage === st
                    ? "border-brand-300 bg-brand-50 text-brand-800"
                    : ["pending", "structured"].indexOf(stage) > i
                      ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                      : "border-line bg-soft/40 text-faint"
                )}
              >
                {i + 1}.{" "}
                {st === "pending"
                  ? "Submitted (V0 · A1)"
                  : st === "structured"
                    ? "MA/nurse structures (V3 · A2)"
                    : isPreop
                      ? "Clinician confirms record + informed consent (V4 · A3)"
                      : "Clinician confirms (V4 · A3)"}
              </div>
            ))}
          </div>
        </Card>
      );
    }
  }

  /* Blocked by G1 and not clinical */
  if (session.gate === "G1") {
    const ex = session.exceptionIds.length > 0;
    return (
      <Card className="border-rose-200 bg-rose-50/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="label mb-1 text-rose-500">Action blocked by gate G1</div>
            <div className="text-[14px] font-semibold text-ink">
              {session.gateReason === "language_unmet"
                ? "Interpreter or accessible format needed — routed to interpreter services"
                : session.gateReason === "consent_declined"
                  ? "A required consent was declined — routed to compliance"
                  : "Required consent pending — no write-back at A1"}
            </div>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
              Gate G1 caps every track at A1. Staff can still explain, capture and route — but nothing can be written
              to the EHR/PM or trigger a downstream queue until the gate is open.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ex && (
              <button className="btn-secondary btn-sm" onClick={onOpenExceptions}>
                Open exception queue
              </button>
            )}
            {session.mode === "ai" && (
              <button className="btn-primary btn-sm" data-demo="agent.next.takeover" onClick={onTakeOver}>
                <Hand className="h-3.5 w-3.5" /> Take over to explain
              </button>
            )}
          </div>
        </div>
      </Card>
    );
  }

  /* Staged & ready for confirmation */
  if (session.status === "staged" && session.writeBack) {
    const failed = session.writeBack.status === "failed";
    if (session.mode === "ai" && session.scenario === "new-patient" && session.writeBack.status === "staged" && !session.writeBack.triggers.length) {
      // Normal patient-submitted session waiting for front desk
    }
    return (
      <Card className={cx(failed && "border-amber-300 bg-amber-50/40")}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="label mb-1">
              {failed ? "Write-back partially failed" : "Ready for required confirmation · A3"}
            </div>
            <div className="text-[14.5px] font-semibold text-ink">
              {failed
                ? `Field rejected by EHR/PM adapter · audit ${session.writeBack.auditId}`
                : `${session.mode === "human" ? "Staff-confirmed (V3)" : "Staged"} — ${session.writeBack.fields.length} fields ready · ${session.writeBack.auditId}`}
            </div>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
              {failed
                ? `Rejected fields: ${(session.writeBack.rejectedFields ?? []).join(", ") || "—"}. Complete the field manually from the session record — do not re-ask the patient — then retry the write-back.`
                : session.mode === "human"
                  ? "A named staff member has confirmed the fields. Committing writes them with the audit ID and fires the mapped downstream triggers."
                  : "Confirming records the required confirmation, commits the staged fields to the EHR/PM with the audit ID, and fires the mapped downstream triggers."}
            </p>
          </div>
          <button className="btn-primary" data-demo="agent.confirmWriteBack" onClick={onConfirmWriteBack}>
            <Send className="h-4 w-4" />{" "}
            {failed
              ? "Complete & retry write-back"
              : session.scenario === "consent"
                ? "Confirm consent record & write back"
                : "Confirm & write back (A3)"}
          </button>
        </div>
      </Card>
    );
  }

  /* Human mode with eligibility exception → correction form + HITL */
  if (
    session.mode === "human" &&
    session.eligibility &&
    session.eligibility.status !== "active" &&
    session.status !== "staged"
  ) {
    const failedId = session.answers.memberId?.display ?? "—";
    return (
      <Card className="border-amber-200 bg-amber-50/30">
        <div className="label mb-1">Human resolution · in-session eligibility re-run</div>
        <div className="text-[14.5px] font-semibold text-ink">
          {session.scenario === "established" ? "Insurance change path" : "Registration"} · correct the eligibility exception without re-asking
        </div>
        <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
          Current 271 result: <strong>{eligibilityLabel(session.eligibility.status)} · code {session.eligibility.code}</strong>{" "}
          for {session.eligibility.payer} · member ID {failedId}. Enter the corrected member ID and re-run the 270/271 check
          in-session. Staff-entered values are stamped source: staff · T1 · V3 and are not counted as automated.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2.5">
          <div className="min-w-[220px] flex-1">
            <label className="label mb-1.5 block">Corrected member ID</label>
            <input
              data-demo="agent.rerun.input"
              className={cx("input font-mono text-[13px] uppercase", error && "border-rose-400")}
              placeholder="e.g. AET4820193"
              value={memberId}
              onChange={(e) => {
                setMemberId(e.target.value.toUpperCase());
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitRerun();
              }}
            />
            {error && (
              <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-medium text-rose-700">
                <CircleAlert className="h-3.5 w-3.5" /> {error}
              </div>
            )}
          </div>
          <button className="btn-primary" data-demo="agent.rerun.submit" onClick={submitRerun}>
            <RotateCcw className="h-4 w-4" /> Re-run 270 / 271
          </button>
          <button
            className="btn-ghost btn-sm"
            type="button"
            data-demo="agent.rerun.sample"
            onClick={() => {
              setMemberId(sampleId);
              setError(null);
            }}
            title="Simulate the member ID read back from the patient's card"
          >
            <Sparkles className="h-3.5 w-3.5" /> Use {sampleId}
          </button>
        </div>
        <p className="mt-2.5 text-[11.5px] leading-snug text-faint">
          Result will be {t(
            "explained to the patient in their session language before anything is staged.",
            "explicado al paciente en el idioma de su sesión antes de preparar nada."
          )}
        </p>
      </Card>
    );
  }

  /* AI handoff waiting */
  if (session.mode === "ai" && session.status === "handoff") {
    return (
      <Card className="border-orange-200 bg-orange-50/40">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="label mb-1">AI paused · waiting for a human</div>
            <div className="text-[14.5px] font-semibold text-ink">
              Take over with the full transcript, language and exception context — nothing is re-asked
            </div>
            <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted">
              {openExceptions[0]
                ? `${openExceptions[0].id} · ${EXCEPTION_CATALOG[openExceptions[0].reason].label} — ${openExceptions[0].nextStep}`
                : "No open exception."}
            </p>
          </div>
          <button className="btn-primary" data-demo="agent.next.takeover" onClick={onTakeOver}>
            <Hand className="h-4 w-4" /> Take over session
          </button>
        </div>
      </Card>
    );
  }

  /* Human active without eligibility issue (e.g. mid-explanation) */
  if (session.mode === "human" && session.status === "in_progress") {
    return (
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="label mb-1">Human handling</div>
            <div className="text-[14px] font-semibold text-ink">
              {session.assignedTo ?? "Staff"} has control. AI questioning is stopped; context is shared.
            </div>
            <p className="mt-1 text-[12.5px] text-muted">
              Allowed action at this stamp: {allowed}. Hand back any time to resume automation from the current step.
            </p>
          </div>
        </div>
      </Card>
    );
  }

  /* In-progress or paused with AI */
  if (session.mode === "ai") {
    return (
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="label mb-1">Session with the AI</div>
            <div className="text-[14px] font-semibold text-ink">
              {session.status === "paused"
                ? "Patient paused — answers retained; resumes at the same question"
                : "Intake in progress — live answers appear below as they are captured"}
            </div>
            <p className="mt-1 text-[12.5px] text-muted">
              Allowed action at {stampSummary(session)}: {allowed}. You can take over at any point.
            </p>
          </div>
          <button className="btn-secondary btn-sm" data-demo="agent.next.takeover" onClick={onTakeOver}>
            <Hand className="h-3.5 w-3.5" /> Take over
          </button>
        </div>
      </Card>
    );
  }

  return null;
}

function stampSummary(s: IntakeSession): string {
  const st = stampFor(s);
  return `${st.track} / ${st.verify}`;
}

/* ------------------------------------------------------------------ */
/* Fields tab                                                          */
/* ------------------------------------------------------------------ */

function FieldsTab({
  session,
  consentNeedsAttention,
  onEdit,
}: {
  session: IntakeSession;
  consentNeedsAttention: boolean;
  onEdit: (key: string, value: string) => void;
}) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const canEdit = session.mode === "human" && session.status !== "written";

  const groups: { track: Track; title: string; keys: string[] }[] = [
    { track: "T1", title: "T1 · Administrative registration", keys: [] },
    { track: "T2", title: "T2 · Clinical intake", keys: [] },
    { track: "T3", title: "T3 · Staged / visit-specific", keys: [] },
    { track: "T4", title: "T4 · Consent and compliance", keys: [] },
  ];
  for (const key of session.order) {
    const a = session.answers[key];
    if (!a) continue;
    const g = groups.find((x) => x.track === a.track) ?? groups[0];
    g.keys.push(key);
  }
  const totalFields = session.order.length;

  return (
    <div className="space-y-4">
      {totalFields === 0 && !consentNeedsAttention && (
        <Card>
          <div className="py-6 text-center text-[13px] text-muted">
            No structured fields captured yet. As the patient answers, each field appears here with its track,
            source, language and verification state.
          </div>
        </Card>
      )}

      {session.insuranceCard && (() => {
        const card = session.insuranceCard!;
        const sides = (["front", "back"] as CardSide[]).filter((side) => card[side]);
        const allFields: Array<CardField & { side: CardSide }> = sides.flatMap((side) =>
          (card[side]?.fields ?? []).map((f) => ({ ...f, side }))
        );
        return (
          <div data-demo="agent.insuranceCard">
            <Card pad={false} className="overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-indigo-50/50 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <ScanLine className="h-3.5 w-3.5 text-indigo-600" />
                  <span className="text-[12.5px] font-semibold text-ink">
                    Insurance card media · front/back photo capture
                  </span>
                </div>
                <span className="text-[11px] text-muted">
                  {allFields.length} fields extracted in-session · simulated OCR
                </span>
              </div>
              <div className="grid gap-2 border-b border-line bg-soft/30 px-4 py-3 sm:grid-cols-2">
                {sides.map((side) => {
                  const cap = card[side]!;
                  return (
                    <div key={side} className="flex items-start gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <ImagePlus className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[12px] font-semibold text-ink">
                            {side === "front" ? "Front of card" : "Back of card"}
                          </span>
                          <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> processed
                          </Chip>
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-muted">
                          {cap.source === "sample" ? "Sample photo (fictional)" : cap.fileName} ·{" "}
                          {cap.fields.length} fields · {fmtClock(cap.capturedAt)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="divide-y divide-line">
                {allFields.map((f) => (
                  <div key={`${f.side}-${f.key}`} className="flex flex-wrap items-start gap-3 px-4 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-faint">
                          {f.label.en}
                        </span>
                        <span className="font-mono text-[10px] text-faint">
                          card.{f.side}.{f.key}
                        </span>
                        <Chip className="bg-indigo-50 text-indigo-700 ring-indigo-200">
                          photo · OCR {f.confidence}%
                        </Chip>
                      </div>
                      <div className="mt-0.8 break-words text-[13px] leading-relaxed text-ink">{f.value}</div>
                    </div>
                  </div>
                ))}
              </div>
              {card.checks && card.checks.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-soft/30 px-4 py-2.5">
                  <span className="text-[11px] font-semibold text-muted">Cross-check with answers:</span>
                  {card.checks.map((c) => (
                    <Chip
                      key={c.label}
                      className={
                        c.ok
                          ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                          : "bg-rose-50 text-rose-700 ring-rose-200"
                      }
                    >
                      {c.ok ? <Check className="h-3 w-3" /> : <CircleAlert className="h-3 w-3" />} {c.label}
                    </Chip>
                  ))}
                </div>
              )}
              <div className="border-t border-line px-4 py-2 text-[11px] leading-relaxed text-faint">
                Media evidence stays attached to the session; only confirmed fields are written to the chart
                (member ID is patient-confirmed V0 before eligibility).
              </div>
            </Card>
          </div>
        );
      })()}

      {groups.map((g) => {
        if (g.keys.length === 0) return null;
        return (
          <Card key={g.track} pad={false} className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line bg-soft/40 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <TrackChip track={g.track} />
                <span className="text-[12.5px] font-semibold text-ink">{g.title}</span>
              </div>
              <span className="text-[11.5px] text-faint">{g.keys.length} fields</span>
            </div>
            <div className="divide-y divide-line">
              {g.keys.map((key) => {
                const a = session.answers[key];
                const isConfirm = key.startsWith("confirm.");
                const label = isConfirm
                  ? `${FIELD_LABELS[key.replace("confirm.", "")] ?? key} — confirmation`
                  : FIELD_LABELS[key] ?? key;
                const editable =
                  canEdit && !isConfirm && typeof a.value === "string" && !Array.isArray(a.value);
                return (
                  <div key={key} className="flex flex-wrap items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11.5px] font-semibold uppercase tracking-wide text-faint">
                          {label}
                        </span>
                        <span className="font-mono text-[10.5px] text-faint">{key}</span>
                        {a.locale === "es" && (
                          <Chip className="bg-soft text-muted ring-line">ES</Chip>
                        )}
                        {a.source === "staff" && (
                          <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
                            source: staff
                          </Chip>
                        )}
                        {a.capture === "insurance-card" && (
                          <Chip className="bg-indigo-50 text-indigo-700 ring-indigo-200">
                            <ImagePlus className="h-3 w-3" /> from card photo
                          </Chip>
                        )}
                      </div>
                      {editingKey === key ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            className="input max-w-md py-1.5 text-[13px]"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && draft.trim()) {
                                onEdit(key, draft);
                                setEditingKey(null);
                              }
                              if (e.key === "Escape") setEditingKey(null);
                            }}
                            autoFocus
                          />
                          <button
                            className="btn-primary btn-sm"
                            onClick={() => {
                              if (draft.trim()) {
                                onEdit(key, draft);
                                setEditingKey(null);
                              }
                            }}
                          >
                            <Check className="h-3.5 w-3.5" /> Save
                          </button>
                          <button className="btn-ghost btn-sm" onClick={() => setEditingKey(null)}>
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="mt-1 break-words text-[13.5px] leading-relaxed text-ink">
                          {isConfirm && a.value === "same"
                            ? `${a.display} — no re-entry needed`
                            : a.display}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isConfirm ? (
                        <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                          <CheckCircle2 className="h-3 w-3" /> on file
                        </Chip>
                      ) : (
                        <>
                          <VerifyChip verify={a.verify} label={false} />
                          {editable && editingKey !== key && (
                            <button
                              className="btn-ghost btn-sm px-1.5"
                              title="Edit field as staff (records source: staff · V3, no re-ask)"
                              onClick={() => {
                                setEditingKey(key);
                                setDraft(String(a.value));
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        );
      })}

      {consentNeedsAttention && (
        <Card pad={false} className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line bg-soft/40 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <TrackChip track="T4" />
              <span className="text-[12.5px] font-semibold text-ink">Consent items</span>
            </div>
            <span className="text-[11.5px] text-faint">
              each item keeps version · language · signer · timestamp
            </span>
          </div>
          <div className="divide-y divide-line">
            {CONSENT_DEFS.map((def) => {
              const rec = session.consents.find((c) => c.id === def.id);
              const d = rec?.decision ?? "pending";
              return (
                <div key={def.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-ink">{def.title.en}</div>
                    <div className="mt-0.5 text-[11.5px] text-faint">
                      {def.id === "npp_ack"
                        ? "Acknowledgment of receipt — never treated as consent to treat · "
                        : ""}
                      {rec?.version ?? def.version} · {(rec?.locale ?? session.locale).toUpperCase()}
                      {rec?.at ? ` · ${fmtClock(rec.at)}` : ""}
                      {rec?.signer && d !== "pending" ? ` · ${rec.signer}` : ""}
                      {" · "}
                      {def.downstream}
                    </div>
                  </div>
                  <Chip
                    className={
                      d === "signed"
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : d === "declined"
                          ? "bg-rose-50 text-rose-700 ring-rose-200"
                          : def.clinicianOnly
                            ? "bg-violet-50 text-violet-700 ring-violet-200"
                            : "bg-slate-100 text-slate-600 ring-slate-200"
                    }
                  >
                    {def.clinicianOnly
                      ? d === "signed"
                        ? "Clinician-confirmed"
                        : "Routed to clinician"
                      : d === "signed"
                        ? "Signed"
                        : d === "declined"
                          ? "Declined"
                          : "Pending"}
                  </Chip>
                </div>
              );
            })}
            {session.flags.interpreterNeeded && (
              <div className="px-4 py-3 text-[12px] text-amber-900">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Languages className="h-3.5 w-3.5" /> Interpreter / accessible format requested
                </span>{" "}
                — gate G1; route to interpreter services, no machine translation of consent or clinical text.
              </div>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Transcript tab                                                      */
/* ------------------------------------------------------------------ */

function TranscriptTab({ session }: { session: IntakeSession }) {
  if (session.transcript.length === 0) {
    return (
      <Card>
        <div className="py-6 text-center text-[13px] text-muted">
          No transcript yet. Every prompt, answer, language and system event will appear here.
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
        <Chip className="bg-white text-muted ring-line">Session language {session.locale.toUpperCase()}</Chip>
        <span>
          Prompt, answer, language, verification response, confirmation, write-back and human step are all kept on
          one timeline.
        </span>
      </div>
      <div className="space-y-3">
        {session.transcript.map((m) => {
          if (m.role === "system") {
            return (
              <div key={m.id} className="mx-auto max-w-[92%] rounded-lg bg-soft/50 px-3 py-1.5 text-center text-[11.5px] leading-snug text-muted">
                <span className="mr-1.5 font-mono text-[10.5px] text-faint">{fmtClock(m.at)}</span>
                {m.text}
              </div>
            );
          }
          if (m.role === "patient") {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[80%]">
                  <div className="mb-1 flex items-center justify-end gap-1.5 text-[10.5px] text-faint">
                    {m.locale && <span className="font-bold uppercase">{m.locale}</span>}
                    <span>{fmtClock(m.at)}</span>
                    <span>Patient</span>
                  </div>
                  <div className="rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
                    {m.text}
                  </div>
                </div>
              </div>
            );
          }
          if (m.role === "human") {
            return (
              <div key={m.id} className="flex justify-start">
                <div className="max-w-[80%]">
                  <div className="mb-1 flex items-center gap-1.5 text-[10.5px] text-faint">
                    <span>{fmtClock(m.at)}</span>
                    <span className="font-semibold text-amber-700">
                      {session.assignedTo ?? "Human"}
                    </span>
                  </div>
                  <div className="rounded-2xl rounded-bl-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-950">
                    {m.text}
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div key={m.id} className="flex justify-start">
              <div className="max-w-[80%]">
                <div className="mb-1 flex items-center gap-1.5 text-[10.5px] text-faint">
                  <span>{fmtClock(m.at)}</span>
                  <span>IntakeMe AI</span>
                  {m.locale && <span className="font-bold uppercase">{m.locale}</span>}
                </div>
                <div className="rounded-2xl rounded-bl-md border border-line bg-soft/30 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">
                  {m.text}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Audit tab                                                           */
/* ------------------------------------------------------------------ */

const AUDIT_TYPE_STYLE: Record<string, string> = {
  session: "bg-slate-100 text-slate-700 ring-slate-200",
  language: "bg-cyan-50 text-cyan-800 ring-cyan-200",
  answer: "bg-blue-50 text-blue-700 ring-blue-200",
  verification: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  consent: "bg-amber-50 text-amber-800 ring-amber-200",
  gate: "bg-rose-50 text-rose-700 ring-rose-200",
  takeover: "bg-orange-50 text-orange-800 ring-orange-200",
  writeback: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  exception: "bg-rose-50 text-rose-700 ring-rose-200",
  quality: "bg-violet-50 text-violet-700 ring-violet-200",
  media: "bg-indigo-50 text-indigo-700 ring-indigo-200",
};

function AuditTab({ session }: { session: IntakeSession }) {
  if (session.audit.length === 0) {
    return (
      <Card>
        <div className="py-6 text-center text-[13px] text-muted">No audit events yet.</div>
      </Card>
    );
  }
  const events = [...session.audit].reverse();
  return (
    <Card pad={false} className="overflow-hidden">
      <div className="border-b border-line bg-soft/40 px-4 py-2.5 text-[11.5px] text-muted">
        Append-only event log for {session.id} — every question, answer, language, verification, confirmation, write-back
        and human step.
      </div>
      <div className="divide-y divide-line">
        {events.map((a) => (
          <div key={a.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
            <span className="w-[72px] shrink-0 font-mono text-[11px] text-faint">{fmtDateTime(a.at)}</span>
            <Chip className={AUDIT_TYPE_STYLE[a.type] ?? "bg-slate-100 text-slate-700 ring-slate-200"}>
              {a.type}
            </Chip>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-semibold text-ink">{a.actor}</div>
              <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{a.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
