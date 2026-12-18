import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  HeartPulse,
  Languages,
  LayoutGrid,
  Search,
  ShieldAlert,
  Stethoscope,
  TriangleAlert,
} from "lucide-react";
import { useApp } from "../store";
import type { IntakeSession } from "../types";
import { CHANNEL_LABEL, SCENARIO_LABEL, STATUS_LABEL, resolveAction } from "../rules";
import { eligibilityLabel, fmtClock } from "../engine";
import { Card, Chip, PageHeader, StatCard, cx } from "../components/ui";

type BoardFilter = "all" | "committed" | "awaiting" | "attention";

export default function DownstreamBoard() {
  const sessions = useApp((s) => s.sessions);
  const openAgent = useApp((s) => s.openAgent);
  const setScreen = useApp((s) => s.setScreen);
  const [filter, setFilter] = useState<BoardFilter>("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () =>
      sessions
        .filter((s) => {
          // Hide untouched fresh demo sessions to keep the board focused on real activity
          const untouched =
            s.scenario !== "consent" &&
            ["in_progress", "paused"].includes(s.status) &&
            s.order.length <= 1 &&
            !s.eligibility &&
            !s.writeBack;
          if (untouched) return false;
          if (filter === "committed" && s.status !== "written") return false;
          if (filter === "awaiting" && !(s.status === "staged" || s.status === "pending_review")) return false;
          if (filter === "attention" && !["handoff", "blocked", "staged", "pending_review"].includes(s.status))
            return false;
          if (query.trim()) {
            const q = query.trim().toLowerCase();
            return s.patientName.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
          }
          return true;
        })
        .sort((a, b) => {
          const prio = (s: IntakeSession) => (s.status === "written" ? 2 : s.status === "staged" || s.status === "pending_review" ? 1 : 0);
          const d = prio(a) - prio(b);
          if (d !== 0) return d;
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        }),
    [sessions, filter, query]
  );

  const written = sessions.filter((s) => s.status === "written");
  const staged = sessions.filter((s) => s.status === "staged");
  const failed = sessions.filter((s) => s.writeBack?.status === "failed");
  const blocked = sessions.filter((s) => s.status === "blocked" || s.status === "handoff");

  return (
    <div>
      <PageHeader
        eyebrow="Staff-facing · operations"
        title="Downstream status board"
        subtitle="Did the answer arrive where it was needed? Registration status, eligibility result, write-back status and audit ID, billing pre-check, rooming/clinical prep and consent record — per patient, driven from the same session record."
        actions={
          <button className="btn-secondary btn-sm" onClick={() => setScreen("rules")}>
            Field-to-consumer mappings (read-only) →
          </button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Write-back committed"
          value={written.length}
          sub="Each row carries an audit ID and fired its mapped triggers."
          tone="good"
        />
        <StatCard
          label="Awaiting confirmation"
          value={staged.length + sessions.filter((s) => s.status === "pending_review").length}
          sub="Staged (A2) or pending clinical confirmation — nothing committed yet."
          tone="warn"
        />
        <StatCard
          label="Write-back field rejected"
          value={failed.length}
          sub="In the exception queue; staff completes manually without re-asking."
          tone={failed.length > 0 ? "bad" : "default"}
        />
        <StatCard
          label="Needs human / blocked at A1"
          value={blocked.length}
          sub="G1 sessions never write back or trigger downstream queues."
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg bg-soft p-0.5">
          {(
            [
              ["all", "All active"],
              ["committed", "Committed"],
              ["awaiting", "Awaiting confirmation"],
              ["attention", "Needs attention"],
            ] as [BoardFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={cx(
                "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
                filter === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-[260px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            className="input py-2 pl-8 text-[12.5px]"
            placeholder="Filter by patient or session…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="ml-auto text-[11.5px] text-faint">
          Click any row to open that session in the Agent workspace
        </span>
      </div>

      <Card pad={false} demo="board.board" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse">
            <thead className="border-b border-line bg-soft/50">
              <tr>
                <th className="th">Patient / session</th>
                <th className="th">Registration · intake</th>
                <th className="th">Eligibility</th>
                <th className="th">Write-back · audit ID</th>
                <th className="th">Billing pre-check</th>
                <th className="th">Rooming / clinical prep</th>
                <th className="th">Consent · language</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-[13px] text-muted">
                    No sessions match this view.
                  </td>
                </tr>
              )}
              {rows.map((s) => {
                const cells = deriveCells(s);
                return (
                  <tr
                    key={s.id}
                    onClick={() => openAgent(s.id)}
                    className="cursor-pointer align-top transition-colors hover:bg-brand-50/40"
                  >
                    <td className="td w-[170px] min-w-[160px]">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                        {s.patientName}
                        <ArrowUpRight className="h-3.5 w-3.5 text-faint" />
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-faint">{s.id}</div>
                      <div className="mt-1 text-[11px] text-muted">
                        {SCENARIO_LABEL[s.scenario]} · {CHANNEL_LABEL[s.channel]}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        <Chip
                          className={
                            s.status === "written"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : s.status === "blocked" || s.status === "handoff"
                                ? "bg-amber-50 text-amber-800 ring-amber-200"
                                : "bg-slate-100 text-slate-600 ring-slate-200"
                          }
                        >
                          {STATUS_LABEL[s.status]}
                        </Chip>
                        {s.gate === "G1" && (
                          <Chip className="bg-rose-50 text-rose-700 ring-rose-200">G1 · A1 cap</Chip>
                        )}
                      </div>
                    </td>
                    <td className="td min-w-[130px]">
                      <StatusCell cell={cells.registration} />
                    </td>
                    <td className="td min-w-[140px]">
                      <StatusCell cell={cells.eligibility} />
                    </td>
                    <td className="td min-w-[155px]">
                      <StatusCell cell={cells.writeBack} />
                    </td>
                    <td className="td min-w-[140px]">
                      <StatusCell cell={cells.billing} />
                    </td>
                    <td className="td min-w-[150px]">
                      <StatusCell cell={cells.rooming} />
                    </td>
                    <td className="td min-w-[150px]">
                      <StatusCell cell={cells.consent} />
                      <div className="mt-1.5 text-[11px] text-muted">
                        {s.locale === "es" ? "Español (ES)" : "English (EN)"}
                        {s.flags.interpreterNeeded ? " · interpreter" : ""}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <QueueLegend
          icon={<CreditCard className="h-4 w-4" />}
          title="Billing pre-check"
          value={sessions.filter((s) => s.writeBack?.status === "written" && s.writeBack.triggers.some((t) => t.startsWith("Billing"))).length}
          note="Fires after billing/front-desk confirmation for T1 fields with an active eligibility result."
        />
        <QueueLegend
          icon={<Stethoscope className="h-4 w-4" />}
          title="Rooming / clinical prep"
          value={sessions.filter((s) => s.writeBack?.status === "written" && (s.scenario === "clinical" || s.scenario === "established")).length}
          note="Clinical answers arrive as pending-confirmation records; only clinician-confirmed items become clinical facts."
        />
        <QueueLegend
          icon={<FileCheck2 className="h-4 w-4" />}
          title="Consent record · language service"
          value={sessions.filter((s) => s.writeBack?.status === "written" && s.scenario === "consent").length}
          note="Each signed consent item is written with its own version, language, signer and timestamp."
        />
        <QueueLegend
          icon={<ShieldAlert className="h-4 w-4" />}
          title="Exception queue"
          value={useApp.getState().exceptions.filter((e) => e.status === "open").length}
          note="Failed checks, rejected writes, missing consent and interpreter needs — never silent."
          action={() => setScreen("exceptions")}
        />
      </div>

      <div className="mt-4 rounded-xl border border-line bg-soft/40 px-4 py-3 text-[11.5px] leading-relaxed text-muted">
        <strong className="font-semibold text-ink">How to read this board:</strong> eligibility is verified inside the
        session (270/271). Administrative and staged fields are staged first and written only after the required
        confirmation, with an audit ID. Clinical answers stay a pending-confirmation record until a clinician confirms
        them — the board labels them patient-reported (V0) until then. PA is tracked as status only; no row promises
        approval or payment.
      </div>
    </div>
  );
}

function QueueLegend({
  icon,
  title,
  value,
  note,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  value: number;
  note: string;
  action?: () => void;
}) {
  return (
    <button
      onClick={action}
      disabled={!action}
      className={cx(
        "rounded-2xl border border-line bg-surface p-4 text-left",
        action && "transition-colors hover:border-line-strong hover:bg-soft/40"
      )}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-700">{icon}</span>
          {title}
        </div>
        <span className="text-[18px] font-semibold tabular-nums text-ink">{value}</span>
      </div>
      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{note}</p>
    </button>
  );
}

interface BoardCell {
  text: string;
  tone: "good" | "warn" | "bad" | "info" | "muted";
  sub?: string;
}

function StatusCell({ cell }: { cell: BoardCell }) {
  const cls: Record<BoardCell["tone"], string> = {
    good: "border-emerald-200 bg-emerald-50/60 text-emerald-900",
    warn: "border-amber-200 bg-amber-50/70 text-amber-900",
    bad: "border-rose-200 bg-rose-50/60 text-rose-900",
    info: "border-sky-200 bg-sky-50/60 text-sky-900",
    muted: "border-line bg-soft/40 text-muted",
  };
  const icon =
    cell.tone === "good" ? (
      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
    ) : cell.tone === "warn" || cell.tone === "bad" ? (
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
    ) : null;
  return (
    <div className={cx("inline-flex max-w-full items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium leading-snug", cls[cell.tone])}>
      {icon}
      <span>
        {cell.text}
        {cell.sub && <span className="mt-0.5 block font-normal opacity-80">{cell.sub}</span>}
      </span>
    </div>
  );
}

function deriveCells(s: IntakeSession): {
  registration: BoardCell;
  eligibility: BoardCell;
  writeBack: BoardCell;
  billing: BoardCell;
  rooming: BoardCell;
  consent: BoardCell;
} {
  /* Registration / intake */
  let registration: BoardCell;
  if (s.status === "written") registration = { text: "Complete", tone: "good" };
  else if (s.status === "staged") registration = { text: "Staged · awaiting confirm", tone: "info" };
  else if (s.status === "pending_review") registration = { text: "Clinical record pending review", tone: "warn" };
  else if (s.status === "handoff") registration = { text: "Handed to human", tone: "warn", sub: "context retained" };
  else if (s.status === "blocked") registration = { text: "Blocked at gate G1", tone: "bad", sub: "nothing written" };
  else if (s.status === "paused") registration = { text: "Paused by patient", tone: "muted" };
  else registration = { text: "In progress", tone: "muted" };

  /* Eligibility */
  let eligibility: BoardCell;
  if (!s.eligibility) {
    if (s.answers.payer?.value === "selfpay") eligibility = { text: "Self-pay", tone: "muted", sub: "no check needed" };
    else eligibility = { text: "—", tone: "muted" };
  } else {
    const e = s.eligibility;
    eligibility = {
      text: `${eligibilityLabel(e.status)} · code ${e.code}`,
      tone: e.status === "active" ? "good" : e.status === "self_pay" ? "muted" : e.status === "inactive" ? "bad" : "warn",
      sub: `${e.payer} · ${e.memberId}${e.status === "active" ? ` · checked ${fmtClock(e.checkedAt)}` : ""}`,
    };
  }

  /* Write-back */
  let writeBack: BoardCell;
  if (!s.writeBack) {
    writeBack = { text: "Not yet", tone: "muted", sub: s.gate === "G1" ? "blocked by gate G1" : undefined };
  } else if (s.writeBack.status === "written") {
    writeBack = { text: `Committed · ${s.writeBack.auditId}`, tone: "good", sub: `${s.writeBack.fields.length} fields · ${fmtClock(s.writeBack.at)}` };
  } else if (s.writeBack.status === "failed") {
    writeBack = {
      text: `Failed · ${s.writeBack.auditId}`,
      tone: "bad",
      sub: `rejected: ${(s.writeBack.rejectedFields ?? []).join(", ") || "field"}`,
    };
  } else {
    writeBack = { text: `Staged · ${s.writeBack.auditId}`, tone: "info", sub: `${s.writeBack.fields.length} fields awaiting confirmation` };
  }

  /* Billing pre-check */
  const triggers = s.writeBack?.triggers ?? [];
  let billing: BoardCell;
  if (s.writeBack?.status === "written") {
    billing = triggers.some((t) => t.startsWith("Billing"))
      ? { text: "Triggered", tone: "good", sub: "claim pre-check queued" }
      : { text: "Not applicable", tone: "muted" };
  } else if (s.eligibility && s.eligibility.status !== "active" && s.eligibility.status !== "self_pay") {
    billing = { text: "Held", tone: "bad", sub: "eligibility exception open" };
  } else if (s.writeBack?.status === "staged" && s.scenario !== "clinical") {
    billing = { text: "Holding", tone: "warn", sub: "until confirmation recorded" };
  } else if (s.writeBack?.status === "failed") {
    billing = { text: "Held", tone: "warn", sub: "write-back incomplete" };
  } else {
    billing = { text: "—", tone: "muted" };
  }

  /* Rooming / clinical prep */
  let rooming: BoardCell;
  if (s.scenario === "clinical") {
    if (s.status === "written" && s.clinical) {
      rooming = { text: "Written · rooming notified", tone: "good", sub: `${s.clinical.items.length} clinician-confirmed items` };
    } else if (s.clinical?.stage === "confirmed") {
      rooming = { text: "Clinician-confirmed · V4", tone: "info", sub: "ready to write back" };
    } else if (s.clinical?.stage === "structured") {
      rooming = { text: "Structured · V3", tone: "warn", sub: "awaiting clinician confirmation" };
    } else if (s.status === "pending_review") {
      rooming = {
        text: "Pending-confirmation record",
        tone: "warn",
        sub: `V0 · not a clinical fact${s.flags.redFlag ? " · red flag queued for review" : ""}`,
      };
    } else {
      rooming = { text: "—", tone: "muted" };
    }
  } else if (s.scenario === "established") {
    rooming = s.status === "written" || s.status === "staged"
      ? { text: s.status === "written" ? "Rooming queue updated" : "Staged for rooming queue", tone: s.status === "written" ? "good" : "info", sub: "delta only · unchanged fields skipped" }
      : { text: "—", tone: "muted" };
  } else if (s.scenario === "preop") {
    if (s.status === "written") {
      rooming = {
        text: "Pre-op queue notified",
        tone: "good",
        sub: s.answers.preopMode?.value === "telehealth" ? "telehealth check-in complete" : "NPO + ride acknowledged · informed consent on file",
      };
    } else if (s.status === "staged") {
      rooming = { text: "Staged for pre-op queue", tone: "info", sub: "awaiting front-desk confirmation" };
    } else if (s.clinical?.stage === "confirmed") {
      rooming = { text: "Clinician-confirmed · V4", tone: "info", sub: "record + informed consent confirmed" };
    } else if (s.clinical?.stage === "structured") {
      rooming = { text: "Nurse-structured · V3", tone: "warn", sub: "awaiting clinician confirmation" };
    } else if (s.status === "pending_review") {
      rooming = { text: "Pending nurse review", tone: "warn", sub: "V0 · informed consent routed to clinician" };
    } else {
      rooming = { text: "—", tone: "muted" };
    }
  } else {
    rooming = { text: "—", tone: "muted" };
  }

  /* Consent / language */
  let consent: BoardCell;
  const signed = s.consents.filter((c) => c.decision === "signed").length;
  const declined = s.consents.filter((c) => c.decision === "declined");
  const requiredCount = 3;
  if (s.status === "blocked" && s.gate === "G1") {
    consent = { text: "Blocked · G1", tone: "bad", sub: declined.length ? `${declined.map((c) => consentName(c.id)).join(", ")} declined` : "required consent missing" };
  } else if (s.status === "handoff" && s.gateReason === "language_unmet") {
    consent = { text: "Interpreter needed", tone: "warn", sub: "language pack not available" };
  } else if (s.writeBack?.status === "written" && s.scenario === "consent") {
    consent = { text: `Written · ${signed} signed`, tone: "good", sub: declined.length ? `${declined.length} declined (optional)` : "no gate issues" };
  } else if (s.writeBack?.status === "written") {
    consent = { text: `${signed} consent items on file`, tone: "good", sub: "version + language stored" };
  } else if (s.status === "staged" && s.scenario === "consent") {
    consent = { text: `${signed} signed · staged`, tone: "info", sub: "awaiting compliance confirm" };
  } else if (s.scenario === "preop" && s.status === "pending_review") {
    consent = { text: "Informed consent · routed to clinician", tone: "warn", sub: "never a patient checkbox — clinician confirms" };
  } else if (s.status === "staged" || s.status === "pending_review") {
    consent = { text: `${signed} signed in session`, tone: "info" };
  } else if (signed > 0) {
    consent = { text: `${signed} signed`, tone: "muted" };
  } else if (s.status === "blocked") {
    consent = { text: "G1 blocked", tone: "bad" };
  } else {
    consent = { text: "Not started", tone: "muted" };
  }

  // keep import list honest for icons not used in deriveCells
  void resolveAction;
  void requiredCount;

  return { registration, eligibility, writeBack, billing, rooming, consent };
}

function consentName(id: string): string {
  switch (id) {
    case "consent_to_treat":
      return "Consent to treat";
    case "npp_ack":
      return "NPP acknowledgment";
    case "financial_policy":
      return "Financial policy";
    case "telehealth":
      return "Telehealth consent";
    case "informed_consent":
      return "Informed consent";
    default:
      return id;
  }
}
