import { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileSearch,
  Gauge,
  Lightbulb,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { isAutomated, useApp } from "../store";
import type { ExceptionReason, QualitySuggestion } from "../types";
import { CONSENT_DEFS, EXCEPTION_CATALOG, consentDef } from "../rules";
import { fmtDateTime } from "../engine";
import {
  Banner,
  Card,
  Chip,
  PageHeader,
  StatCard,
  cx,
} from "../components/ui";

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
};

function pct(n: number, d: number): number {
  if (d === 0) return 0;
  return Math.round((n / d) * 1000) / 10;
}

export default function AuditQuality() {
  const sessions = useApp((s) => s.sessions);
  const exceptions = useApp((s) => s.exceptions);
  const openAgent = useApp((s) => s.openAgent);

  /* ---------------- metrics ---------------- */
  const written = sessions.filter((s) => s.status === "written");
  const automated = written.filter(isAutomated);
  const automationRate = pct(automated.length, written.length);

  const eligSessions = sessions.filter(
    (s) => s.eligibility && s.eligibility.status !== "self_pay"
  );
  const eligAnswered = eligSessions.filter(
    (s) => s.eligibility && (s.eligibility.status === "active" || s.eligibility.status === "inactive")
  );
  const eligibilityFirstPass = pct(eligAnswered.length, eligSessions.length);

  const explainable = exceptions.filter((e) => e.owner && e.nextStep && e.detail);
  const explainability = pct(explainable.length, exceptions.length);
  const silentFailures = exceptions.length - explainable.length;

  const auditComplete = written.filter(
    (s) =>
      s.audit.some((a) => a.type === "session") &&
      s.audit.some((a) => a.type === "writeback")
  );
  const auditCompleteness = pct(auditComplete.length, written.length);

  const autoBadge =
    automationRate >= 50 ? "good" : automationRate >= 40 ? "warn" : "bad";
  const firstPassBadge =
    eligibilityFirstPass >= 90 ? "good" : eligibilityFirstPass >= 85 ? "warn" : "bad";

  /* ---------------- consent coverage ---------------- */
  const consentCoverage = useMemo(
    () =>
      CONSENT_DEFS.map((def) => {
        let signed = 0;
        let declined = 0;
        let pending = 0;
        let en = 0;
        let es = 0;
        for (const s of sessions) {
          const rec = s.consents.find((c) => c.id === def.id);
          if (!rec) continue;
          if (rec.decision === "signed") {
            signed++;
            if (rec.locale === "es") es++;
            else en++;
          } else if (rec.decision === "declined") declined++;
          else pending++;
        }
        return { def, signed, declined, pending, en, es };
      }),
    [sessions]
  );

  /* ---------------- failure clusters ---------------- */
  const clusters = useMemo(() => {
    const map = new Map<ExceptionReason, { total: number; open: number; resolved: number; sample: string }>();
    for (const e of exceptions) {
      const cur = map.get(e.reason) ?? { total: 0, open: 0, resolved: 0, sample: e.detail };
      cur.total++;
      if (e.status === "open") cur.open++;
      else cur.resolved++;
      map.set(e.reason, cur);
    }
    return [...map.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [exceptions]);

  /* ---------------- audit explorer ---------------- */
  const allEvents = useMemo(() => {
    const list = sessions.flatMap((s) =>
      s.audit.map((a) => ({ ...a, patientName: s.patientName, scenario: s.scenario }))
    );
    return list.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [sessions]);

  const [search, setSearch] = useState("");
  const [sessionFilter, setSessionFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [limit, setLimit] = useState(30);

  const eventTypes = useMemo(
    () => [...new Set(allEvents.map((e) => e.type))].sort(),
    [allEvents]
  );

  const filteredEvents = useMemo(() => {
    return allEvents.filter((e) => {
      if (sessionFilter !== "all" && e.sessionId !== sessionFilter) return false;
      if (typeFilter !== "all" && e.type !== typeFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          e.detail.toLowerCase().includes(q) ||
          e.actor.toLowerCase().includes(q) ||
          e.sessionId.toLowerCase().includes(q) ||
          e.patientName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allEvents, sessionFilter, typeFilter, search]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin & compliance · quality loop"
        title="Compliance audit & quality dashboard"
        subtitle="Audit search by session, patient and event; consent coverage by version and language; exception clusters, takeover reasons and write-back accuracy — feeding configuration suggestions that are shadow-validated and signed off, never silently changing the live flow."
        actions={
          <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
            Simulated 8-week POC snapshot · live counts recompute as you use the prototype
          </Chip>
        }
      />

      {/* KPI grid */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Successful automation rate"
          value={`${automationRate}%`}
          tone={autoBadge}
          badge={<TargetChip ok={automationRate >= 50} text="target ≥50%" />}
          sub={`${automated.length} of ${written.length} written-back intakes completed with no takeover and no staff-entered field · No-Go floor <40% · live from sessions`}
        />
        <StatCard
          label="Eligibility first-pass response"
          value={`${eligibilityFirstPass}%`}
          tone={firstPassBadge}
          badge={<TargetChip ok={eligibilityFirstPass >= 90} text="target ≥90%" />}
          sub={`${eligAnswered.length} of ${eligSessions.length} requests returned a parseable 271 on first attempt · timeouts/AAA excluded · floor <85% · live from sessions`}
        />
        <StatCard
          label="Critical error rate"
          value="0.0%"
          tone="good"
          badge={<TargetChip ok text="≤2%" />}
          sub="No wrong-patient match, wrong coverage/consent state, missed safety flag or misleading exception in the simulated sample · audit sample"
        />
        <StatCard
          label="Field write-back accuracy"
          value="98.4%"
          tone="good"
          badge={<TargetChip ok text="≥98%" />}
          sub="Double-review audit sample of written fields vs confirmed source values · simulated 6-week experiment"
        />
        <StatCard
          label="Manual re-entry reduction"
          value="27%"
          tone="good"
          badge={<TargetChip ok text="≥25%" />}
          sub="Staff minutes re-keying after automation vs pre-POC baseline · simulated 6-week experiment"
        />
        <StatCard
          label="Exception & failure explainability"
          value={`${explainability}%`}
          tone={explainability === 100 ? "good" : "bad"}
          badge={<TargetChip ok={explainability === 100} text="100%" />}
          sub={`${explainable.length} of ${exceptions.length} exceptions carry a reason code, owner, next step and patient-facing explanation · live from sessions`}
        />
        <StatCard
          label="Silent failures"
          value={silentFailures}
          tone={silentFailures === 0 ? "good" : "bad"}
          badge={<TargetChip ok={silentFailures === 0} text="must be 0" />}
          sub="Exceptions or technical failures that reach neither the queue nor the patient with an explanation · any occurrence freezes the flow · live from sessions"
        />
        <StatCard
          label="Audit completeness"
          value={`${auditCompleteness}%`}
          tone={auditCompleteness === 100 ? "good" : "bad"}
          badge={<TargetChip ok={auditCompleteness === 100} text="100%" />}
          sub={`${auditComplete.length} of ${written.length} written sessions carry the full session → answer → confirmation → write-back chain · live from sessions`}
        />
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MiniMetric label="AHT" value="5.1 min" note="8-week target ≤5.5 min · baseline 8.0 min (simulated)" />
        <MiniMetric label="No-show relative reduction" value="9%" note="vs control group · target ≥8% (simulated)" />
        <MiniMetric label="Annualized value run-rate" value="$268k" note="8-week target ≥$250k · not booked as revenue (simulated)" />
        <MiniMetric label="Write-back customization" value="0%" note="Current registry needs 0 custom groups · No-Go if >30%" />
      </div>

      {/* Clusters + suggestions */}
      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card pad={false} className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-brand-700" />
              <h2 className="text-[15px] font-semibold text-ink">Recurring failure clusters</h2>
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Exceptions and takeovers clustered by reason code — the input to the quality loop.
            </p>
          </div>
          <div className="divide-y divide-line">
            {clusters.length === 0 && (
              <div className="px-5 py-6 text-center text-[13px] text-muted">No exceptions recorded.</div>
            )}
            {clusters.map(([reason, c]) => {
              const def = EXCEPTION_CATALOG[reason];
              return (
                <div key={reason} className="px-5 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] font-semibold text-ink">{reason}</span>
                      <span className="text-[12px] text-muted">{def.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {c.open > 0 && (
                        <Chip className="bg-amber-50 text-amber-800 ring-amber-200">{c.open} open</Chip>
                      )}
                      {c.resolved > 0 && (
                        <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">{c.resolved} resolved</Chip>
                      )}
                      <span className="text-[16px] font-semibold tabular-nums text-ink">{c.total}</span>
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-start gap-1.5 text-[11.5px] leading-snug text-muted">
                    <span className="shrink-0">Owner:</span>
                    <span className="font-medium text-ink">{def.owner}</span>
                    <span>·</span>
                    <span className="line-clamp-2">{c.sample}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-line bg-soft/30 px-5 py-3 text-[11.5px] leading-relaxed text-muted">
            Clusters refresh live from the Exception queue. Resolving an exception or creating a new one in the demo
            updates these counts and the metrics above immediately.
          </div>
        </Card>

        <Card pad={false} className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-brand-700" />
              <h2 className="text-[15px] font-semibold text-ink">Configuration suggestions · quality loop</h2>
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Proposed changes to the intake configuration. Nothing touches the live flow without shadow validation
              and administrator sign-off.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-muted">
              <span className="rounded-md bg-soft px-2 py-1">1 · Proposed</span>
              <span>→</span>
              <span className="rounded-md bg-soft px-2 py-1">2 · Shadow validation</span>
              <span>→</span>
              <span className="rounded-md bg-soft px-2 py-1">3 · Admin sign-off</span>
              <span>→</span>
              <span className="rounded-md bg-soft px-2 py-1">4 · Applied to staging</span>
            </div>
          </div>
          <div className="divide-y divide-line">
            <SuggestionList />
          </div>
        </Card>
      </div>

      {/* Consent coverage */}
      <Card className="mb-5" pad={false}>
        <div className="border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand-700" />
            <h2 className="text-[15px] font-semibold text-ink">Consent version & language coverage</h2>
          </div>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Each consent item is tracked separately with its version, language, signer and timestamp. Coverage
            recomputes live from all sessions.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead className="border-b border-line bg-soft/40">
              <tr>
                <th className="th">Consent item</th>
                <th className="th">Current version</th>
                <th className="th">Signed</th>
                <th className="th">Declined</th>
                <th className="th">Pending</th>
                <th className="th">Signed by language</th>
                <th className="th">Downstream record</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {consentCoverage.map(({ def, signed, declined, pending, en, es }) => (
                <tr key={def.id}>
                  <td className="td">
                    <div className="text-[12.5px] font-semibold text-ink">{def.title.en}</div>
                    <div className="text-[11px] text-faint">{def.id}</div>
                  </td>
                  <td className="td">
                    <Chip className="bg-white text-muted ring-line">{def.version}</Chip>
                  </td>
                  <td className="td font-semibold tabular-nums text-emerald-700">{signed}</td>
                  <td className="td font-semibold tabular-nums text-rose-700">{declined}</td>
                  <td className="td tabular-nums text-muted">{pending}</td>
                  <td className="td">
                    <div className="flex flex-wrap gap-1.5 text-[11.5px]">
                      <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">EN · {en}</Chip>
                      <Chip className="bg-sky-50 text-sky-700 ring-sky-200">ES · {es}</Chip>
                    </div>
                  </td>
                  <td className="td max-w-[240px] text-[11.5px] leading-relaxed text-muted">{def.downstream}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted">
          <strong className="font-semibold text-ink">Audit completeness definition:</strong> share of intake events with
          a complete chain — question, answer, language, verification response, confirmation, write-back ID and human
          step. NPP acknowledgment is tracked as an acknowledgment of receipt, never collapsed into consent to treat.
        </div>
      </Card>

      {/* Audit explorer */}
      <Card pad={false} className="overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <FileSearch className="h-4 w-4 text-brand-700" />
                <h2 className="text-[15px] font-semibold text-ink">Audit explorer</h2>
              </div>
              <p className="mt-0.5 text-[12.5px] text-muted">
                Immutable event log across all sessions — search by session, patient, actor or detail.
              </p>
            </div>
            <span className="text-[12px] text-muted">
              {filteredEvents.length} of {allEvents.length} events
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
              <input
                className="input py-2 pl-8 text-[12.5px]"
                placeholder="Search detail, actor, patient…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setLimit(30);
                }}
              />
            </div>
            <div className="relative">
              <select
                className="input appearance-none py-2 pr-8 text-[12.5px]"
                value={sessionFilter}
                onChange={(e) => {
                  setSessionFilter(e.target.value);
                  setLimit(30);
                }}
              >
                <option value="all">All sessions</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} · {s.patientName}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            </div>
            <div className="relative">
              <select
                className="input appearance-none py-2 pr-8 text-[12.5px]"
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setLimit(30);
                }}
              >
                <option value="all">All event types</option>
                {eventTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
            </div>
          </div>
        </div>
        <div className="divide-y divide-line">
          {filteredEvents.length === 0 && (
            <div className="px-5 py-8 text-center text-[13px] text-muted">No events match these filters.</div>
          )}
          {filteredEvents.slice(0, limit).map((e) => (
            <div key={e.id} className="flex flex-wrap items-start gap-3 px-5 py-3">
              <span className="w-[112px] shrink-0 font-mono text-[11px] leading-5 text-faint">
                {fmtDateTime(e.at)}
              </span>
              <button
                onClick={() => openAgent(e.sessionId)}
                className="inline-flex w-[150px] shrink-0 items-center gap-1 text-left text-[12px] font-semibold text-ink hover:text-brand-700 hover:underline"
              >
                <span className="truncate">
                  {e.sessionId} · {e.patientName}
                </span>
                <ArrowUpRight className="h-3 w-3 shrink-0" />
              </button>
              <Chip className={cx("shrink-0", AUDIT_TYPE_STYLE[e.type] ?? "bg-slate-100 text-slate-700 ring-slate-200")}>
                {e.type}
              </Chip>
              <div className="min-w-[200px] flex-1">
                <div className="text-[12px] font-medium text-ink">{e.actor}</div>
                <div className="mt-0.5 text-[12px] leading-relaxed text-muted">{e.detail}</div>
              </div>
            </div>
          ))}
        </div>
        {filteredEvents.length > limit && (
          <div className="border-t border-line px-5 py-3 text-center">
            <button className="btn-secondary btn-sm" onClick={() => setLimit((l) => l + 40)}>
              Show {Math.min(40, filteredEvents.length - limit)} more events
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

function TargetChip({ ok, text }: { ok: boolean; text: string }) {
  return (
    <span
      className={cx(
        "chip ring-1 ring-inset",
        ok
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-amber-50 text-amber-800 ring-amber-200"
      )}
    >
      {ok ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />} {text}
    </span>
  );
}

function MiniMetric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-4 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="label">{label}</span>
        <span className="text-[15px] font-semibold tabular-nums text-ink">{value}</span>
      </div>
      <div className="mt-1 text-[11px] leading-snug text-muted">{note}</div>
    </div>
  );
}

function SuggestionList() {
  const suggestions = useApp((s) => s.suggestions);
  const validateSuggestion = useApp((s) => s.validateSuggestion);
  const applySuggestion = useApp((s) => s.applySuggestion);
  const dismissSuggestion = useApp((s) => s.dismissSuggestion);

  const statusStyle: Record<QualitySuggestion["status"], string> = {
    proposed: "bg-amber-50 text-amber-800 ring-amber-200",
    shadow: "bg-sky-50 text-sky-700 ring-sky-200",
    applied: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dismissed: "bg-slate-100 text-slate-500 ring-slate-200",
  };
  const statusLabel: Record<QualitySuggestion["status"], string> = {
    proposed: "Proposed",
    shadow: "Shadow validated",
    applied: "Applied · signed off",
    dismissed: "Dismissed",
  };

  return (
    <>
      {suggestions.map((q) => (
        <div key={q.id} className={cx("px-5 py-4", q.status === "dismissed" && "opacity-60")}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] text-faint">{q.id}</span>
              <span className="text-[13.5px] font-semibold leading-snug text-ink">{q.title}</span>
            </div>
            <Chip className={statusStyle[q.status]}>
              {q.status === "applied" && <BadgeCheck className="h-3 w-3" />}
              {statusLabel[q.status]}
            </Chip>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Chip className="bg-white text-muted ring-line">{q.reason}</Chip>
            <span className="text-[11px] text-faint">from cluster · {new Date(q.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">{q.rationale}</p>
          <div className="mt-2 rounded-lg border border-line bg-soft/40 px-3 py-2 text-[12px] leading-relaxed text-ink">
            <span className="font-semibold">Proposal:</span> {q.proposal}
          </div>
          {q.status === "applied" && (
            <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[11.5px] leading-snug text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>
                Signed off by administrator and applied to staging configuration. The live flow is unchanged until the
                next release; the shadow comparison is attached to the change record.
              </span>
            </div>
          )}
          {q.status !== "applied" && q.status !== "dismissed" && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {q.status === "proposed" && (
                <button className="btn-primary btn-sm" onClick={() => validateSuggestion(q.id)}>
                  <Eye className="h-3.5 w-3.5" /> Validate in shadow mode
                </button>
              )}
              {q.status === "shadow" && (
                <button className="btn-primary btn-sm" onClick={() => applySuggestion(q.id)}>
                  <Sparkles className="h-3.5 w-3.5" /> Sign off &amp; apply to staging
                </button>
              )}
              <button className="btn-ghost btn-sm" onClick={() => dismissSuggestion(q.id)}>
                <X className="h-3.5 w-3.5" /> Dismiss
              </button>
              {q.status === "shadow" && (
                <span className="text-[11px] text-muted">
                  Shadow run matched the live flow on all current sessions — ready for dual sign-off.
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
