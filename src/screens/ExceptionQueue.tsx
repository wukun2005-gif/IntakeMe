import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Filter,
  Globe2,
  ListChecks,
  Search,
  ShieldAlert,
  UserRound,
} from "lucide-react";
import { isAttention, useApp } from "../store";
import type { ExceptionItem, ExceptionReason } from "../types";
import { CHANNEL_LABEL, EXCEPTION_CATALOG, EXCEPTION_OWNERS, SCENARIO_LABEL } from "../rules";
import { ageLabel, fmtDateTime } from "../engine";
import {
  Banner,
  Card,
  Chip,
  PageHeader,
  StatCard,
  TrackChip,
  cx,
} from "../components/ui";

const REASON_STYLE: Record<ExceptionReason, string> = {
  "ELIG-INACTIVE": "bg-rose-50 text-rose-700 ring-rose-200",
  "ELIG-TIMEOUT": "bg-amber-50 text-amber-800 ring-amber-200",
  "ID-AMBIGUOUS": "bg-orange-50 text-orange-800 ring-orange-200",
  "CONSENT-DECLINED": "bg-rose-50 text-rose-700 ring-rose-200",
  "CONSENT-MISSING": "bg-amber-50 text-amber-800 ring-amber-200",
  "LANG-NO-PACK": "bg-violet-50 text-violet-700 ring-violet-200",
  "LANG-INTERPRETER": "bg-violet-50 text-violet-700 ring-violet-200",
  "WB-REJECTED": "bg-blue-50 text-blue-700 ring-blue-200",
};

const QUICK_RESOLUTIONS: Partial<Record<ExceptionReason, string[]>> = {
  "ELIG-INACTIVE": [
    "Member ID corrected; 270/271 re-run: active for service date (code 1).",
    "Patient confirmed plan is active under a different member ID; coverage verified in clearinghouse portal.",
  ],
  "ELIG-TIMEOUT": [
    "Clearinghouse retry succeeded: active for service date (271 code 1).",
    "Verified coverage manually in the payer portal; response code and timestamp attached to session.",
  ],
  "ID-AMBIGUOUS": [
    "Front desk confirmed the correct record with a second identifier (DOB + member ID); no duplicate write.",
    "Patient verified identity with photo ID at check-in; matched to MRN 884102.",
  ],
  "CONSENT-DECLINED": [
    "Compliance re-explained consent to treatment in the patient's language; patient signed v2026.1.",
    "Patient declined care; session remains at A1, no write-back; PCP notified.",
  ],
  "CONSENT-MISSING": [
    "Missing consent item sent and signed in the patient's language; gate reopened to G0.",
  ],
  "LANG-NO-PACK": [
    "Qualified Vietnamese interpreter assigned; session resumed in interpreter-assisted mode.",
  ],
  "LANG-INTERPRETER": [
    "Qualified interpreter joined; consent explanation completed and session resumed.",
  ],
  "WB-REJECTED": [
    "Field reformatted to E.164 and write-back retried; committed with audit ID.",
    "Field completed manually from the session record — patient not re-asked.",
  ],
};

type StatusFilter = "open" | "resolved" | "all";

export default function ExceptionQueue() {
  const exceptions = useApp((s) => s.exceptions);
  const sessions = useApp((s) => s.sessions);
  const openAgent = useApp((s) => s.openAgent);
  const resolveException = useApp((s) => s.resolveException);
  const setExceptionOwner = useApp((s) => s.setExceptionOwner);
  const exceptionOwners = useApp((s) => s.exceptionOwners);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState("");

  const open = exceptions.filter((e) => e.status === "open");
  const resolved = exceptions.filter((e) => e.status === "resolved");
  const avgAge =
    open.length > 0
      ? Math.round(open.reduce((acc, e) => acc + (Date.now() - new Date(e.createdAt).getTime()) / 60000, 0) / open.length)
      : 0;

  const reasonCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of open) map.set(e.reason, (map.get(e.reason) ?? 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [open]);

  const owners = useMemo(() => {
    const set = new Set<string>([...EXCEPTION_OWNERS, ...Object.values(exceptionOwners)]);
    return [...set];
  }, [exceptionOwners]);

  const filtered = exceptions
    .filter((e) => {
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (ownerFilter !== "all" && e.owner !== ownerFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          e.id.toLowerCase().includes(q) ||
          e.patientName.toLowerCase().includes(q) ||
          e.sessionId.toLowerCase().includes(q) ||
          e.reason.toLowerCase().includes(q) ||
          e.detail.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "open" ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const startResolve = (ex: ExceptionItem) => {
    setResolvingId(ex.id);
    setResolutionText(QUICK_RESOLUTIONS[ex.reason]?.[0] ?? "");
  };

  const confirmResolve = (ex: ExceptionItem) => {
    if (!resolutionText.trim()) return;
    resolveException(ex.id, resolutionText.trim(), "A. Rivera · Operations");
    setResolvingId(null);
    setResolutionText("");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Staff-facing · operations"
        title="Exception queue"
        subtitle="One queue for invalid member ID, timeout/AAA, ambiguous identity, missing or declined consent, interpreter need and rejected write-backs — each with a reason code, patient context, named owner, age and next step. No silent failure."
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open exceptions"
          value={open.length}
          sub="Every open item has an owner and a next step."
          tone={open.length > 0 ? "warn" : "good"}
          badge={<span className="chip bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200">queue</span>}
        />
        <StatCard
          label="Oldest open age"
          value={open.length > 0 ? `${Math.max(...open.map((e) => Math.round((Date.now() - new Date(e.createdAt).getTime()) / 60000)))}m` : "0m"}
          sub="Measured from exception creation to resolution."
        />
        <StatCard
          label="Avg. open age"
          value={`${avgAge}m`}
          sub="Exceptions are clustered by reason for the quality loop."
        />
        <StatCard
          label="Resolved"
          value={resolved.length}
          sub={`${exceptions.length} total · ${Math.round((resolved.length / Math.max(1, exceptions.length)) * 100)}% resolved`}
          tone="good"
        />
      </div>

      <div className="mb-4">
        <Banner tone="info" icon={<ShieldAlert className="h-4 w-4" />}>
          <strong className="font-semibold">No silent failure rule.</strong> An exception stays open until a named owner
          resolves it. The patient is always told what happens next in their language; waiving or resetting a consent
          decision with suspicious patterns shows in the audit trail and quality loop.
        </Banner>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg bg-soft p-0.5">
          {(
            [
              ["open", `Open · ${open.length}`],
              ["resolved", `Resolved · ${resolved.length}`],
              ["all", `All · ${exceptions.length}`],
            ] as [StatusFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setStatusFilter(id)}
              className={cx(
                "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
                statusFilter === id ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            className="input py-2 pl-8 text-[12.5px]"
            placeholder="Search patient, session, reason…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="relative">
          <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <select
            className="input appearance-none py-2 pl-8 pr-8 text-[12.5px]"
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
          >
            <option value="all">All owners</option>
            {owners.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
        </div>
        {reasonCounts.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {reasonCounts.slice(0, 3).map(([reason, count]) => (
              <Chip key={reason} className={REASON_STYLE[reason as ExceptionReason]}>
                {reason} × {count}
              </Chip>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3" data-demo="exceptions.list">
        {filtered.length === 0 && (
          <Card>
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="mb-2 h-7 w-7 text-emerald-500" />
              <div className="text-[14px] font-semibold text-ink">Nothing in this view</div>
              <div className="mt-1 text-[12.5px] text-muted">
                Try “All” or clear the filters.
              </div>
            </div>
          </Card>
        )}
        {filtered.map((ex) => {
          const session = sessions.find((s) => s.id === ex.sessionId);
          const catalog = EXCEPTION_CATALOG[ex.reason];
          const isResolving = resolvingId === ex.id;
          const isOpen = ex.status === "open";
          return (
            <Card
              key={ex.id}
              className={cx("transition-colors", !isOpen && "bg-soft/30", isOpen && "hover:border-line-strong")}
            >
              <div className="flex flex-wrap items-start gap-4">
                {/* ID + reason */}
                <div className="w-[140px] shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold text-ink">{ex.id}</span>
                    {isOpen ? (
                      <span className="h-2 w-2 rounded-full bg-amber-500" title="Open" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                  </div>
                  <div className="mt-1.5">
                    <Chip className={REASON_STYLE[ex.reason]}>{ex.reason}</Chip>
                  </div>
                  <div className="mt-1.5 text-[11px] leading-snug text-muted">{catalog.label}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-faint">
                    <TrackChip track={ex.track} short />
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {isOpen ? ageLabel(ex.createdAt) : fmtDateTime(ex.resolvedAt ?? ex.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Detail */}
                <div className="min-w-[220px] flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => openAgent(ex.sessionId)}
                      className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-ink hover:text-brand-700 hover:underline"
                    >
                      {ex.patientName}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-[11px] text-faint">{ex.sessionId}</span>
                    {session && (
                      <>
                        <span className="text-[11px] text-faint">·</span>
                        <span className="text-[11px] text-muted">
                          {SCENARIO_LABEL[session.scenario]} · {CHANNEL_LABEL[session.channel]}
                        </span>
                      </>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-md bg-soft px-1.5 py-0.5 text-[10.5px] font-semibold uppercase text-muted">
                      <Globe2 className="h-3 w-3" /> {ex.language}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink">{ex.detail}</p>
                  <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-brand-50/60 px-2.5 py-2 text-[11.5px] leading-snug text-brand-900">
                    <ListChecks className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      <span className="font-semibold">Next step:</span> {ex.nextStep}
                    </span>
                  </div>
                  {!isOpen && ex.resolution && (
                    <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-[12px] leading-relaxed text-emerald-900">
                      <span className="font-semibold">Resolved:</span> {ex.resolution}
                      <span className="mt-1 block text-[11px] text-emerald-800/80">
                        {ex.resolvedBy ?? "Staff"} · {ex.resolvedAt ? fmtDateTime(ex.resolvedAt) : ""}
                      </span>
                    </div>
                  )}
                </div>

                {/* Owner + actions */}
                <div className="w-[210px] shrink-0">
                  <label className="label mb-1.5 flex items-center gap-1.5">
                    <UserRound className="h-3 w-3" /> Owner
                  </label>
                  <div className="relative">
                    <select
                      className="input appearance-none py-1.5 pr-7 text-[12px] font-medium"
                      value={ex.owner}
                      disabled={!isOpen}
                      onChange={(e) => setExceptionOwner(ex.reason, e.target.value)}
                      title="Routing rule for this reason code (changes all open items with the same reason)"
                    >
                      {owners.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                  </div>
                  {isOpen && !isResolving && (
                    <button className="btn-primary btn-sm mt-2 w-full" onClick={() => startResolve(ex)}>
                      Resolve exception
                    </button>
                  )}
                  {isOpen && (
                    <button
                      className="btn-ghost btn-sm mt-1.5 w-full"
                      onClick={() => openAgent(ex.sessionId)}
                    >
                      Open session in workspace
                    </button>
                  )}
                  {!isOpen && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                    </div>
                  )}
                </div>
              </div>

              {/* Resolve panel */}
              {isResolving && (
                <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/40 p-4">
                  <div className="label mb-2">Resolution note (recorded in the audit trail)</div>
                  <div className="mb-2.5 flex flex-wrap gap-1.5">
                    {(QUICK_RESOLUTIONS[ex.reason] ?? []).map((q) => (
                      <button
                        key={q}
                        onClick={() => setResolutionText(q)}
                        className={cx(
                          "rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-medium transition-colors",
                          resolutionText === q
                            ? "border-brand-500 bg-white text-brand-800"
                            : "border-line bg-white/70 text-muted hover:border-line-strong hover:text-ink"
                        )}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={2}
                    className="input resize-none text-[13px]"
                    placeholder="What did you do to resolve this?"
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                  />
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button
                      className="btn-primary btn-sm"
                      disabled={!resolutionText.trim()}
                      onClick={() => confirmResolve(ex)}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark resolved
                    </button>
                    <button
                      className="btn-secondary btn-sm"
                      onClick={() => {
                        setResolvingId(null);
                        setResolutionText("");
                      }}
                    >
                      Cancel
                    </button>
                    {session && (
                      <span className="ml-auto text-[11.5px] text-muted">
                        {isAttention(session)
                          ? "Session is still waiting in the Agent workspace after resolution."
                          : "Session is not waiting on staff."}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
