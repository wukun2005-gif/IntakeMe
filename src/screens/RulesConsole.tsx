import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Info,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Workflow,
} from "lucide-react";
import { useApp } from "../store";
import { DEMO_IDS } from "../seed";
import type { ConsentId, ExceptionReason, Track, Verify } from "../types";
import {
  ACTION_LEVELS,
  ACTION_STYLES,
  CONSENT_DEFS,
  EXCEPTION_CATALOG,
  EXCEPTION_OWNERS,
  MATRIX,
  MATRIX_CELL_NOTES,
  TRACKS,
  VERIFY_STATES,
} from "../rules";
import { computeGate } from "../engine";
import {
  ActionChip,
  Banner,
  Card,
  Chip,
  GateChip,
  PageHeader,
  Segmented,
  Toggle,
  TrackChip,
  cx,
} from "../components/ui";

export default function RulesConsole() {
  const fieldMap = useApp((s) => s.fieldMap);
  const toggleFieldCustom = useApp((s) => s.toggleFieldCustom);
  const consentRules = useApp((s) => s.consentRules);
  const setConsentRuleRequired = useApp((s) => s.setConsentRuleRequired);
  const identityThreshold = useApp((s) => s.identityThreshold);
  const setIdentityThreshold = useApp((s) => s.setIdentityThreshold);
  const exceptionOwners = useApp((s) => s.exceptionOwners);
  const setExceptionOwner = useApp((s) => s.setExceptionOwner);
  const sessions = useApp((s) => s.sessions);

  const customCount = fieldMap.filter((r) => r.requiresCustomCode).length;
  const ratio = Math.round((customCount / Math.max(1, fieldMap.length)) * 100);
  const ratioOver = ratio > 30;

  const consentSession = sessions.find((s) => s.id === DEMO_IDS.consent);
  const liveGate = consentSession
    ? computeGate(consentSession.consents, consentRules, consentSession.flags)
    : null;

  const openByReason = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of useApp.getState().exceptions) {
      if (e.status === "open") map.set(e.reason, (map.get(e.reason) ?? 0) + 1);
    }
    return map;
  }, [sessions]);

  return (
    <div>
      <PageHeader
        eyebrow="Admin & compliance · configuration"
        title="Rules & mappings console"
        subtitle="Consent requirements, language and accessibility rules, verification thresholds, exception routing and the field-to-consumer write-back mapping — reviewable configuration instead of logic hidden in code."
      />

      {/* 1. Rule matrix */}
      <Card className="mb-4 overflow-hidden" pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Rule matrix · intake track × verification state</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Each cell holds the highest action allowed at that stamp. The system starts at the lowest cell and climbs
              only when a stamp is written. Enforced by one pure function across every screen.
            </p>
          </div>
          <Chip className="bg-rose-50 text-rose-700 ring-rose-200">G1 overrides: all tracks → A1</Chip>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr className="border-b border-line bg-soft/40">
                <th className="th w-[220px]">Intake track</th>
                {VERIFY_STATES.map((v) => (
                  <th key={v.id} className="th text-center">
                    <div className="font-mono text-[12px] text-ink">{v.id}</div>
                    <div className="mt-0.5 text-[10.5px] font-medium normal-case tracking-normal text-muted">
                      {v.name}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {TRACKS.map((t) => (
                <tr key={t.id}>
                  <td className="td">
                    <TrackChip track={t.id} />
                    <div className="mt-1 text-[12px] font-medium text-ink">{t.name}</div>
                  </td>
                  {VERIFY_STATES.map((v) => {
                    const level = MATRIX[t.id][v.id];
                    const note = MATRIX_CELL_NOTES[`${t.id}:${v.id}` as `${Track}:${Verify}`];
                    return (
                      <td key={v.id} className="td text-center">
                        <div className="inline-flex flex-col items-center gap-1" title={note ?? `${t.id} × ${v.id} → ${level}`}>
                          <span className={cx("chip ring-1 ring-inset text-[12px] px-2.5 py-1", ACTION_STYLES[level])}>
                            {level}
                          </span>
                          {note && (
                            <span className="max-w-[140px] text-[10.5px] leading-snug text-muted">{note}</span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-2 border-t border-line bg-soft/30 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACTION_LEVELS.map((a) => (
            <div key={a.id} className="flex items-start gap-2">
              <span className={cx("chip shrink-0 ring-1 ring-inset", ACTION_STYLES[a.id])}>{a.id}</span>
              <div className="text-[11.5px] leading-snug text-muted">
                <span className="font-semibold text-ink">{a.name}.</span> {a.blurb}
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted">
          <strong className="font-semibold text-ink">Gate G1:</strong> a required consent is missing or withdrawn, or the
          language/accessibility need is not met. Every track is capped at A1 — capture, explain and route only; A2 checks
          and staging, A3 write-back and downstream triggers are blocked. The patient is never left in silence or given a
          guess.
        </div>
      </Card>

      {/* 2. Consent requirements */}
      <Card className="mb-4" pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Consent requirements</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Required items close gate G1 when pending or declined. Toggles apply live to the consent center and the
              new-patient consent step.
            </p>
          </div>
          {liveGate && (
            <div className="flex items-center gap-2 text-[12px] text-muted">
              <span>Consent center demo now:</span>
              <GateChip gate={liveGate.gate} />
            </div>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse">
            <thead className="border-b border-line bg-soft/40">
              <tr>
                <th className="th">Consent item</th>
                <th className="th">Purpose (plain language)</th>
                <th className="th">Version</th>
                <th className="th">Languages</th>
                <th className="th">Downstream consumer</th>
                <th className="th text-right">Required</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {CONSENT_DEFS.map((def) => (
                <tr key={def.id} className="align-top">
                  <td className="td min-w-[190px]">
                    <div className="text-[12.5px] font-semibold text-ink">{def.title.en}</div>
                    <div className="mt-0.5 text-[11.5px] text-muted">{def.title.es}</div>
                    <div className="mt-1 font-mono text-[10.5px] text-faint">{def.id}</div>
                  </td>
                  <td className="td max-w-[320px] text-[12px] leading-relaxed text-muted">{def.purpose.en}</td>
                  <td className="td">
                    <Chip className="bg-white text-muted ring-line">{def.version}</Chip>
                  </td>
                  <td className="td">
                    <div className="flex gap-1">
                      <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">EN</Chip>
                      <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">ES</Chip>
                    </div>
                  </td>
                  <td className="td max-w-[220px] text-[11.5px] leading-relaxed text-muted">{def.downstream}</td>
                  <td className="td text-right">
                    <div className="inline-flex flex-col items-end gap-1">
                      <Toggle
                        checked={consentRules[def.id as ConsentId]}
                        onChange={(v) => setConsentRuleRequired(def.id as ConsentId, v)}
                        label={`Require ${def.title.en}`}
                      />
                      <span
                        className={cx(
                          "text-[11px] font-semibold",
                          consentRules[def.id] ? "text-amber-700" : "text-faint"
                        )}
                      >
                        {consentRules[def.id] ? "Required" : "Optional"}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="border-t border-line px-5 py-3 text-[11.5px] leading-relaxed text-muted">
          <ShieldCheck className="mr-1 inline h-3.5 w-3.5 text-brand-600" />
          NPP acknowledgment is always tracked as an acknowledgment of receipt — never as consent to treat. Try making
          Telehealth consent required, then open the Consent center: the gate now stays closed until it is signed.
        </div>
      </Card>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        {/* 3. Verification thresholds */}
        <Card>
          <h2 className="text-[15px] font-semibold text-ink">Verification thresholds</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Identity match uses at least two identifiers against the customer's PM/EHR: name, DOB, and member ID or MRN.
            Ambiguous or unmatched identity is an exception, never a write.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-soft/40 px-4 py-3">
            <div>
              <div className="text-[13px] font-semibold text-ink">Minimum identifiers for V1 identity match</div>
              <div className="text-[11.5px] text-muted">Applied to new sessions; PDD default is 2.</div>
            </div>
            <Segmented
              value={String(identityThreshold)}
              onChange={(v) => setIdentityThreshold(Number(v))}
              options={[
                { value: "1", label: "1" },
                { value: "2", label: "2 · default" },
                { value: "3", label: "3" },
              ]}
            />
          </div>
          {identityThreshold !== 2 && (
            <div className="mt-2.5">
              <Banner tone="warn" icon={<AlertTriangle className="h-4 w-4" />}>
                {identityThreshold === 1
                  ? "Below the PDD default: a single identifier would be enough for V1 — weakens patient matching and increases wrong-record risk."
                  : "Stricter than the PDD default: sessions with only name + DOB stay at V0 until a member ID or MRN is captured."}
              </Banner>
            </div>
          )}
          <div className="mt-4">
            <div className="label mb-2">POC guardrail thresholds (read-only)</div>
            <div className="flex flex-wrap gap-2">
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Eligibility first-pass ≥ 90%</Chip>
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Critical error rate ≤ 2%</Chip>
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Write-back accuracy ≥ 98%</Chip>
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Audit completeness 100%</Chip>
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Silent failures 0</Chip>
              <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">Write-back customization ≤ 30%</Chip>
            </div>
          </div>
          <div className="mt-4 rounded-xl border border-dashed border-line-strong bg-soft/30 px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                <Lock className="h-3.5 w-3.5 text-faint" /> A3-auto for low-risk T1 fields
              </div>
              <Chip className="bg-slate-100 text-slate-600 ring-slate-200">Locked at v0.3</Chip>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
              At v0.3 no track has an auto-commit level. After the POC write-back audit passes and the customer signs
              off the field list, low-risk administrative fields that reach V2 may move from A2 to A3-auto with an audit
              ID and exception queue. Clinical, consent and exception fields never auto-commit.
            </p>
          </div>
        </Card>

        {/* 4. Exception routing */}
        <Card pad={false} className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Exception routing</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Each reason code maps to a named owner queue and a next step. Changing an owner re-routes open items of
              that reason immediately.
            </p>
          </div>
          <div className="divide-y divide-line">
            {Object.entries(EXCEPTION_CATALOG).map(([reason, def]) => {
              const count = openByReason.get(reason) ?? 0;
              return (
                <div key={reason} className="flex flex-wrap items-start gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-ink">{reason}</span>
                      <TrackChip track={def.track} short />
                      {count > 0 && (
                        <Chip className="bg-amber-50 text-amber-800 ring-amber-200">{count} open</Chip>
                      )}
                    </div>
                    <div className="mt-0.5 text-[12px] font-medium text-ink">{def.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-muted">{def.nextStep}</div>
                  </div>
                  <select
                    className="input w-[170px] shrink-0 py-1.5 text-[12px]"
                    value={exceptionOwners[reason as ExceptionReason] ?? def.owner}
                    onChange={(e) => setExceptionOwner(reason as ExceptionReason, e.target.value)}
                    title="Default owner queue for this reason code"
                  >
                    {EXCEPTION_OWNERS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* 5. Field-to-consumer mapping */}
      <Card className="mb-4" pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">Field-to-consumer write-back registry</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Field → consumer → trigger → fallback. Each field is mapped to the queue that needs it; failed or
              ambiguous items route to the exception queue with a manual fallback.
            </p>
          </div>
          <div className="min-w-[230px] rounded-xl border border-line bg-soft/40 px-3.5 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="label">Customization ratio</span>
              <span
                className={cx(
                  "text-[14px] font-semibold tabular-nums",
                  ratioOver ? "text-rose-700" : "text-emerald-700"
                )}
              >
                {ratio}% {ratioOver ? "· No-Go" : "· OK"}
              </span>
            </div>
            <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-line">
              <div
                className={cx("h-full rounded-full transition-all", ratioOver ? "bg-rose-500" : "bg-brand-500")}
                style={{ width: `${Math.min(100, ratio)}%` }}
              />
              <div
                className="absolute top-[-2px] h-3 w-0.5 bg-ink/50"
                style={{ left: "30%" }}
                title="No-Go threshold 30%"
              />
            </div>
            <div className="mt-1.5 text-[10.5px] leading-snug text-muted">
              {customCount} of {fieldMap.length} groups need customer-specific code or manual mapping. No-Go if &gt; 30%.
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] border-collapse">
            <thead className="border-b border-line bg-soft/40">
              <tr>
                <th className="th">Field group</th>
                <th className="th">Fields</th>
                <th className="th">Downstream consumer</th>
                <th className="th">Trigger</th>
                <th className="th">Failure & manual fallback</th>
                <th className="th text-right">Custom code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {fieldMap.map((row) => (
                <tr key={row.id} className="align-top">
                  <td className="td min-w-[170px]">
                    <div className="text-[12.5px] font-semibold text-ink">{row.group}</div>
                    <div className="mt-1">
                      <Chip className="bg-soft text-muted ring-line">{row.track}</Chip>
                    </div>
                  </td>
                  <td className="td max-w-[210px] text-[12px] leading-relaxed text-muted">{row.fields}</td>
                  <td className="td max-w-[180px] text-[12px] leading-relaxed text-ink">{row.consumer}</td>
                  <td className="td max-w-[230px] text-[12px] leading-relaxed text-muted">{row.trigger}</td>
                  <td className="td max-w-[240px] text-[12px] leading-relaxed text-muted">{row.fallback}</td>
                  <td className="td text-right">
                    <div className="inline-flex flex-col items-end gap-1">
                      <Toggle
                        checked={row.requiresCustomCode}
                        onChange={() => toggleFieldCustom(row.id)}
                        label={`Custom code for ${row.group}`}
                      />
                      <span
                        className={cx(
                          "text-[10.5px] font-semibold",
                          row.requiresCustomCode ? "text-rose-700" : "text-faint"
                        )}
                      >
                        {row.requiresCustomCode ? "custom adapter" : "standard registry"}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {ratioOver && (
          <div className="border-t border-line px-5 py-3">
            <Banner tone="bad" icon={<AlertTriangle className="h-4 w-4" />}>
              <strong className="font-semibold">No-Go threshold exceeded.</strong> More than 30% of write-back
              configuration requires customer-specific code. Per PDD §7–§8 this triggers a No-Go review before
              productization; keep the exception queue with manual entry instead of claiming write-back.
            </Banner>
          </div>
        )}
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
            <Workflow className="h-4 w-4 text-brand-700" /> Downstream triggers
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
            Billing pre-check, rooming/clinical prep summary, consent and language-service record all fire only after
            the required confirmation is recorded — never straight from a patient-reported answer.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
            <SlidersHorizontal className="h-4 w-4 text-brand-700" /> Language & access rules
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
            Reviewed packs: EN, ES. Any other language, interpreter need or accessible-format request closes gate G1,
            keeps the session context and routes to interpreter services. Machine translation is never used for
            consent or clinical confirmation.
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
            <Info className="h-4 w-4 text-brand-700" /> Configuration audit
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
            Every toggle on this page is a reviewable configuration change. In production, changes are versioned,
            shadow-validated and signed off by the administrator / compliance before affecting the live flow.
          </p>
        </div>
      </div>
    </div>
  );
}
