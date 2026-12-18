import { useMemo, useState } from "react";
import {
  GitBranch,
  Info,
  Languages,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Check,
  Plus,
  Camera,
  Phone,
} from "lucide-react";
import { useApp } from "../store";
import type { FlowScenario, Modality } from "../types";
import { ALL_STEPS, FLOW_ORDER, MODALITY_LABEL, type FlowStep } from "../flows";
import { SCENARIO_LABEL } from "../rules";
import { Banner, Card, Chip, PageHeader, Segmented, TrackChip, cx } from "../components/ui";

const WHEN_TEXT: Record<string, string> = {
  language: "Always first — sets session locale; a language without a reviewed pack routes to interpreter services",
  preopLanguage: "Sets session locale for the pre-op check-in; another language routes to interpreter services",
  caregiverName: "Only if date of birth shows a minor (under 18) — caregiver authority branch",
  caregiverRelation: "Only if date of birth shows a minor (under 18) — caregiver authority branch",
  caregiverAuthority: "Only if date of birth shows a minor (under 18) — selects who signs consents",
  subscriberSame: "Shown when payer ≠ Self-pay — insurance type selects the subscriber branch",
  subscriberName: "Only if policyholder is someone else (dependent coverage)",
  subscriberDob: "Only if policyholder is someone else (dependent coverage)",
  subscriberRelation: "Only if policyholder is someone else (dependent coverage)",
  memberId: "Shown after payer; skipped when payer = Self-pay",
  eligibility: "Auto-submitted after a format-valid member ID; skipped for Self-pay",
  payer: "Always",
  medOther: "Only if “Other medication” is selected",
  allergyOther: "Only if “Other allergy” is selected",
  ccDuration: "After chief complaint (answer-driven follow-up)",
  ccRadiation: "After duration — options follow the complaint thread",
  screener: "Clinical follow-up after allergies — answer at or above the cutoff selects escalation",
  screenerEscalation: "Only if screener answer is “More than half the days” or “Nearly every day”",
  editAddress: "Only if the patient chooses “Change” on the address card",
  editPhone: "Only if the patient chooses “Change” on the phone card",
  editPharmacy: "Only if the patient chooses “Change” on the pharmacy card",
  visitReason: "Always after the on-file confirmations",
  visitOther: "Only if reason for visit = “Something else”",
  medChanges: "Always in visit-specific questions",
  medChangeDetail: "Only if a medication change is selected (not “No changes”)",
  allergyChanges: "Always in visit-specific questions",
  allergyDetail: "Only if allergy changes = “Yes”",
  careGap: "Always in visit-specific questions",
  bodyMap: "Optional after symptom follow-up",
  preopMode: "Selects in-person pre-op set vs telehealth branch",
  preopHp: "Shown in both pre-op and telehealth branches",
  preopMeds: "Shown in both pre-op and telehealth branches",
  preopAllergies: "Shown in both pre-op and telehealth branches",
  preopNpo: "Only if visit type = in-person pre-op",
  preopRide: "Only if visit type = in-person pre-op",
  preopEmergencyAddress: "Only if visit type = telehealth",
  preopTech: "Only if visit type = telehealth",
  preopPrivacy: "Only if visit type = telehealth",
  preopConsent: "Only if visit type = in-person pre-op — informed consent routes to the clinician",
  preopTelehealthConsent: "Only if visit type = telehealth — required consent gate",
};

const TEMPLATE_POOL: {
  id: string;
  track: "T1" | "T2" | "T3" | "T4";
  scenarios: string;
  prompt: string;
  modality: string;
  note: string;
  wired?: boolean;
}[] = [
  {
    id: "emergencyContact",
    track: "T1",
    scenarios: "New patient · established",
    prompt: "Who should we contact if we can't reach you?",
    modality: "Form card (name + phone)",
    note: "Adds fields to identity & contact write-back group",
  },
  {
    id: "familyHistory",
    track: "T2",
    scenarios: "Clinical pre-visit",
    prompt: "Any family history of heart disease, diabetes or cancer?",
    modality: "Conversation + quick replies",
    note: "Pending-confirmation record; clinician confirms",
  },
  {
    id: "npoAck",
    track: "T3",
    scenarios: "Pre-op / ASC",
    prompt: "Confirm you will not eat or drink after midnight (NPO).",
    modality: "Checklist with timestamp",
    note: "Wired into the Pre-op / telehealth demo flow (preopNpo)",
    wired: true,
  },
  {
    id: "rideArrangement",
    track: "T3",
    scenarios: "Pre-op / ASC",
    prompt: "Who will drive you home after the procedure?",
    modality: "Form card",
    note: "Wired into the Pre-op / telehealth demo flow (preopRide)",
    wired: true,
  },
  {
    id: "telehealthTech",
    track: "T3",
    scenarios: "Telehealth",
    prompt: "Can you join a video visit with a phone, tablet or computer?",
    modality: "Single select",
    note: "Wired into the Pre-op / telehealth demo flow (preopTech) — paired with the telehealth consent gate on T4",
    wired: true,
  },
  {
    id: "interpreterNeed",
    track: "T4",
    scenarios: "All scenarios",
    prompt: "Would you like a qualified interpreter for this visit?",
    modality: "Single select → interpreter queue",
    note: "Declaring a need closes gate G1 until met",
  },
];

export default function IntakeBuilder() {
  const overrides = useApp((s) => s.modalityOverrides);
  const setModalityOverride = useApp((s) => s.setModalityOverride);
  const setScreen = useApp((s) => s.setScreen);
  const openPatientDemo = useApp((s) => s.openPatientDemo);
  const [scenarioFilter, setScenarioFilter] = useState<"all" | FlowScenario>("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    return Object.entries(ALL_STEPS)
      .filter(([, step]) => step.bank)
      .map(([id, step]) => {
        const scenarios = (Object.keys(FLOW_ORDER) as FlowScenario[]).filter((sc) =>
          FLOW_ORDER[sc].includes(id)
        );
        return { id, step, scenarios };
      })
      .filter((r) => {
        if (scenarioFilter !== "all" && !r.scenarios.includes(scenarioFilter)) return false;
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          return (
            r.step.prompt.en.toLowerCase().includes(q) ||
            r.step.prompt.es.toLowerCase().includes(q) ||
            r.id.toLowerCase().includes(q)
          );
        }
        return true;
      });
  }, [scenarioFilter, query]);

  const overrideCount = Object.keys(overrides).length;
  const scenarioCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [id, step] of Object.entries(ALL_STEPS)) {
      if (!step.bank) continue;
      for (const sc of Object.keys(FLOW_ORDER) as FlowScenario[]) {
        if (FLOW_ORDER[sc].includes(id)) counts[sc] = (counts[sc] ?? 0) + 1;
      }
    }
    return counts;
  }, []);

  return (
    <div>
      <PageHeader
        eyebrow="Admin & compliance · configuration"
        title="Admin intake builder"
        subtitle="Question bank by track and scenario, modality per question, answer-driven branching, required fields and language versions — configure the packet without code. Live in this prototype: changing a question's modality immediately changes how the patient session renders it, and branch rules fire from each answer."
        actions={
          <>
            {overrideCount > 0 && (
              <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
                {overrideCount} live override{overrideCount > 1 ? "s" : ""}
              </Chip>
            )}
            <button className="btn-secondary btn-sm" onClick={() => setScreen("patient")}>
              Preview in patient session →
            </button>
          </>
        }
      />

      <div className="mb-4">
        <Banner tone="info" icon={<Info className="h-4 w-4" />}>
          <strong className="font-semibold">Scope note (PDD §8).</strong> The POC runs on the administrative track
          (T1) plus consent gates. Clinical (T2) and staged / pre-op (T3) questions are configured here and available
          in the interactive demo (see the Pre-op / telehealth flow); their production rollout is gated on the Phase
          5–6 write-back, audit and confirmation gates. Modality overrides made here apply immediately to the
          interactive demo so you can see the same session switch between conversational text, conversational voice,
          form card and picture without losing context. Default mix across the demo is roughly conversational text
          3.5 : voice 3.5 : form 2 : picture 1; a voice-only channel overrides every question to voice (10 : 0 : 0 : 0).
        </Banner>
      </div>

      {/* Scenario overview */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(FLOW_ORDER) as FlowScenario[]).map((sc) => (
          <button
            key={sc}
            onClick={() => setScenarioFilter(scenarioFilter === sc ? "all" : sc)}
            className={cx(
              "card p-4 text-left transition-colors hover:border-line-strong",
              scenarioFilter === sc && "border-brand-500 ring-2 ring-brand-500/15"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-ink">{SCENARIO_LABEL[sc]}</span>
              <span className="text-[18px] font-semibold tabular-nums text-ink">{scenarioCounts[sc] ?? 0}</span>
            </div>
            <div className="mt-1 text-[11.5px] text-muted">
              {sc === "new-patient"
                ? "On-file: nothing · includes live 270/271 and separate consents"
                : sc === "card-upload"
                  ? "Starts at member ID · front/back card photo capture + processing"
                  : sc === "voice-call"
                    ? "Voice-only channel · every question spoken (10 : 0 : 0 : 0)"
                    : sc === "clinical"
                      ? "On-file: demographics + insurance · pre-visit questions"
                      : sc === "preop"
                        ? "On-file: demographics + insurance · pre-op / telehealth set"
                        : "On-file: address, phone, pharmacy, insurance · delta only"}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {FLOW_ORDER[sc]
                .filter((id) => ALL_STEPS[id]?.bank)
                .slice(0, 5)
                .map((id) => (
                  <Chip key={id} className="bg-soft text-muted ring-line">
                    {id}
                  </Chip>
                ))}
              {(scenarioCounts[sc] ?? 0) > 5 && (
                <Chip className="bg-soft text-muted ring-line">+{(scenarioCounts[sc] ?? 0) - 5}</Chip>
              )}
            </div>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg bg-soft p-0.5">
          {(["all", "new-patient", "clinical", "established"] as const).map((sc) => (
            <button
              key={sc}
              onClick={() => setScenarioFilter(sc)}
              className={cx(
                "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors",
                scenarioFilter === sc ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"
              )}
            >
              {sc === "all" ? "All scenarios" : SCENARIO_LABEL[sc]}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            className="input py-2 pl-8 text-[12.5px]"
            placeholder="Search question (EN / ES)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted">
          <Languages className="h-3.5 w-3.5" /> Reviewed language packs: EN · ES — other languages route to the
          interpreter queue
        </span>
      </div>

      {/* Question bank */}
      <Card pad={false} className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse">
            <thead className="border-b border-line bg-soft/50">
              <tr>
                <th className="th w-[38%]">Question · languages</th>
                <th className="th">Track · scenario</th>
                <th className="th">Answer type</th>
                <th className="th">Modality</th>
                <th className="th">Required</th>
                <th className="th">Branch rule</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[13px] text-muted">
                    No questions match this filter.
                  </td>
                </tr>
              )}
              {rows.map(({ id, step, scenarios }) => (
                <BuilderRow
                  key={id}
                  id={id}
                  step={step}
                  scenarios={scenarios}
                  override={overrides[id]}
                  onOverride={(m) => setModalityOverride(id, m === step.modality ? null : m)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Template pool */}
      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold text-ink">Template pool · pre-op, telehealth & extras</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Ready-made questions. The pre-op / telehealth items are wired into the live Pre-op / telehealth demo
              flow; the rest are added as a configuration change per customer — no code — once the track's gates are
              signed off.
            </p>
          </div>
          <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
            <Sparkles className="h-3 w-3" /> {TEMPLATE_POOL.length} templates
          </Chip>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TEMPLATE_POOL.map((tpl) => (
            <div key={tpl.id} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <TrackChip track={tpl.track} />
                <span className="font-mono text-[10.5px] text-faint">{tpl.id}</span>
              </div>
              <div className="mt-2 text-[13.5px] font-semibold leading-snug text-ink">{tpl.prompt}</div>
              <div className="mt-2 space-y-1 text-[11.5px] text-muted">
                <div>
                  <span className="font-semibold text-ink">Scenarios:</span> {tpl.scenarios}
                </div>
                <div>
                  <span className="font-semibold text-ink">Modality:</span> {tpl.modality}
                </div>
                <div>{tpl.note}</div>
              </div>
              <button
                disabled={!tpl.wired}
                onClick={() => tpl.wired && openPatientDemo("preop", true)}
                className={cx("btn-secondary btn-sm mt-3 w-full", !tpl.wired && "opacity-60")}
                title={
                  tpl.wired
                    ? "Open the Pre-op / telehealth demo flow"
                    : "Template pool only in this prototype — enable per customer after gates"
                }
              >
                <Plus className="h-3.5 w-3.5" />{" "}
                {tpl.wired ? "Open in Pre-op / telehealth demo" : "Add to packet (gated)"}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-line bg-soft/40 px-4 py-3 text-[11.5px] leading-relaxed text-muted">
        <strong className="font-semibold text-ink">Try it:</strong> flip “Chief complaint” to a form card, “Medications”
        to conversational voice, or “Member ID” from picture to conversational text, then open the Patient intake
        session → Clinical pre-visit or New patient call. The same session record, progress, “Collected so far” and V0
        stamps stay intact — only the presentation changes. Overrides are labelled and revertible; nothing changes the
        live patient flow without admin sign-off.
      </div>
    </div>
  );
}

function BuilderRow({
  id,
  step,
  scenarios,
  override,
  onOverride,
}: {
  id: string;
  step: FlowStep;
  scenarios: FlowScenario[];
  override?: Modality;
  onOverride: (m: Modality) => void;
}) {
  const kindLabel: Record<string, string> = {
    single: "Single select",
    multi: "Multi select",
    grid: "Check-box grid",
    text: "Short text",
    conversation: "Open text",
    date: "Date",
    bodymap: "Body map picker",
    confirm: "Confirm on-file card",
    info: "Info card",
    consent: "Consent cards",
    review: "Review card",
  };
  const effective = override ?? step.modality;
  const isOverridden = !!override && override !== step.modality;
  const optional = id === "bodyMap";

  return (
    <tr className={cx("align-top", isOverridden && "bg-amber-50/30")}>
      <td className="td">
        <div className="text-[12.5px] font-semibold leading-snug text-ink">{step.prompt.en}</div>
        <div className="mt-0.5 text-[12px] leading-snug text-muted">{step.prompt.es}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="font-mono text-[10.5px] text-faint">{id}</span>
          <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">EN</Chip>
          <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">ES</Chip>
          {step.helper && <span className="text-[10.5px] text-faint">· has helper copy</span>}
        </div>
      </td>
      <td className="td">
        <TrackChip track={step.track} />
        <div className="mt-1.5 flex flex-wrap gap-1">
          {scenarios.map((sc) => (
            <Chip key={sc} className="bg-soft text-muted ring-line">
              {SCENARIO_LABEL[sc]}
            </Chip>
          ))}
        </div>
        {step.section && <div className="mt-1.5 text-[11px] text-faint">Section: {step.section}</div>}
      </td>
      <td className="td">
        <span className="text-[12px] font-medium text-ink">{kindLabel[step.kind] ?? step.kind}</span>
        {step.options && (
          <div className="mt-1 text-[11px] text-muted">{step.options.length} options</div>
        )}
      </td>
      <td className="td">
        {step.toggleable ? (
          <div>
            <Segmented
              size="sm"
              value={effective}
              onChange={(v) => onOverride(v)}
              options={[
                {
                  value: "chat" as Modality,
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> Chat
                    </span>
                  ),
                },
                {
                  value: "voice" as Modality,
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="h-3 w-3" /> Voice
                    </span>
                  ),
                },
                {
                  value: "form" as Modality,
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <SlidersHorizontal className="h-3 w-3" /> Form
                    </span>
                  ),
                },
                {
                  value: "picture" as Modality,
                  label: (
                    <span className="inline-flex items-center gap-1">
                      <Camera className="h-3 w-3" /> Picture
                    </span>
                  ),
                },
              ]}
            />
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {isOverridden ? (
                <>
                  <Chip className="bg-amber-50 text-amber-800 ring-amber-200">Override · live</Chip>
                  <button
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:underline"
                    onClick={() => useApp.getState().setModalityOverride(id, null)}
                  >
                    <RotateCcw className="h-3 w-3" /> Reset to default
                  </button>
                </>
              ) : (
                <span className="text-[10.5px] text-faint">
                  Default: {MODALITY_LABEL[step.modality].en}
                </span>
              )}
            </div>
          </div>
        ) : (
          <span className="text-[11.5px] text-muted">Fixed · {kindLabel[step.kind] ?? step.kind}</span>
        )}
      </td>
      <td className="td">
        {optional ? (
          <Chip className="bg-slate-100 text-slate-600 ring-slate-200">Optional</Chip>
        ) : (
          <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
            <Check className="h-3 w-3" /> Required
          </Chip>
        )}
      </td>
      <td className="td max-w-[240px]">
        <div className="flex items-start gap-1.5 text-[11.5px] leading-snug text-muted">
          <GitBranch className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
          <span>{WHEN_TEXT[id] ?? "Always asked in this scenario"}</span>
        </div>
      </td>
    </tr>
  );
}
