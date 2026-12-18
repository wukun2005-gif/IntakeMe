import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bot,
  Check,
  FileCheck2,
  FileSearch,
  GitBranch,
  Headset,
  LayoutGrid,
  ListChecks,
  ListTree,
  MessageSquareText,
  Phone,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Users,
  Wallet,
} from "lucide-react";
import { isAttention, useApp } from "../store";
import type { Scenario, ScreenId } from "../types";
import {
  ACTION_LEVELS,
  ACTION_STYLES,
  MATRIX,
  TRACKS,
  VERIFY_STATES,
  resolveAction,
} from "../rules";
import { Card, Chip, GateChip, TrackChip, cx } from "../components/ui";
import { demoRunner } from "../demo/runner";

const FEATURES: {
  n: number;
  name: string;
  priority: "P0" | "P1";
  problem: string;
  screen: ScreenId;
  link: string;
  icon: typeof Phone;
}[] = [
  {
    n: 1,
    name: "Unified four-track intake session",
    priority: "P0",
    problem: "Registration, clinical, staged and consent intake live in separate forms and separate records.",
    screen: "agent",
    link: "Open workspace",
    icon: Users,
  },
  {
    n: 2,
    name: "Conversation-first, multi-modal intake",
    priority: "P0",
    problem: "Typing a long form is slow, open conversation is awkward for check-box answers, and a photo is quicker for a card or medicine list. Conversation (text + voice) leads; form and picture steps are supplementary at roughly 3.5 : 3.5 : 2 : 1, and a voice-only channel becomes 10 : 0 : 0 : 0.",
    screen: "builder",
    link: "Open builder",
    icon: MessageSquareText,
  },
  {
    n: 3,
    name: "Answer-driven flow and branching",
    priority: "P0",
    problem:
      "Static forms ask every question regardless of earlier answers — minors sign as adults, telehealth never asks for an emergency address, and a language choice applies only after submission.",
    screen: "patient",
    link: "Try the flow",
    icon: ListTree,
  },
  {
    n: 4,
    name: "Live feedback and inline verification",
    priority: "P0",
    problem: "Patients learn about errors, missing fields or coverage problems only after submitting or days later.",
    screen: "patient",
    link: "Try the flow",
    icon: Activity,
  },
  {
    n: 5,
    name: "In-session identity and insurance verification",
    priority: "P0",
    problem: "Registration and insurance checks happen in separate systems, and exceptions fall into voicemail.",
    screen: "agent",
    link: "Resolve an exception",
    icon: ShieldCheck,
  },
  {
    n: 6,
    name: "Structured write-back and downstream triggers",
    priority: "P0",
    problem: "Answers are re-keyed by staff and never reach the billing, rooming or clinical queue that needs them.",
    screen: "board",
    link: "Status board",
    icon: LayoutGrid,
  },
  {
    n: 7,
    name: "Consent gates, audit, human takeover and quality loop",
    priority: "P0",
    problem: "Consent is collapsed into one checkbox; no one can see who said what; failures are not reviewed.",
    screen: "consent",
    link: "Consent center",
    icon: FileCheck2,
  },
  {
    n: 8,
    name: "Clinical intake as a pending-confirmation record",
    priority: "P1",
    problem: "Patient-reported clinical answers are treated as confirmed history, or never captured in a reviewable form.",
    screen: "agent",
    link: "Review pending record",
    icon: Stethoscope,
  },
];

const WALKTHROUGHS: {
  n: number;
  title: string;
  steps: string[];
  cta: string;
  scenario: Scenario;
  accent: string;
}[] = [
  {
    n: 1,
    title: "Registration with Spanish switch, branching, eligibility exception & write-back",
    steps: [
      "Patient picks Español — next prompt switches instantly; language is one answer-driven branch",
      "Minor date of birth inserts caregiver authority questions; Aetna with another policyholder inserts subscriber fields",
      "Inline validation catches a missing street number before the 270 is sent",
      "Inactive plan returns inside the call → exception with owner → human takeover",
      "Registrar corrects the member ID, re-runs 270/271, confirms & writes back",
    ],
    cta: "Start new-patient call",
    scenario: "new-patient",
    accent: "from-brand-50 to-transparent",
  },
  {
    n: 2,
    title: "Clinical intake: form grid + conversation in one session",
    steps: [
      "Medication check-box grid (form is better)",
      "“What brings you in today?” answered in the patient's own words",
      "Body-map picker + allergy grid return to form controls without losing context",
      "Screener answer at or above the cutoff inserts an escalation step and flags clinical review",
      "Submitted as a pending-confirmation record — never a diagnosis",
    ],
    cta: "Start clinical pre-visit",
    scenario: "clinical",
    accent: "from-violet-50 to-transparent",
  },
  {
    n: 3,
    title: "Established-patient interval update via SMS link",
    steps: [
      "Session opens in Spanish from the record with what's on file",
      "Only changed fields are captured — no full new-patient packet",
      "Visit-specific questions + pause/resume at the same question",
      "Delta staged for front-desk confirmation, then rooming queue",
    ],
    cta: "Start SMS update",
    scenario: "established",
    accent: "from-cyan-50 to-transparent",
  },
  {
    n: 4,
    title: "Pre-op and telehealth staged intake with consent",
    steps: [
      "Pre-op set: health changes in conversation, meds & allergies grids, NPO checklist + ride home",
      "Informed consent is routed to the clinician — never captured as a checkbox",
      "Nurse structures the pending record; clinician confirms record + informed consent → write-back",
      "Telehealth variant: tech check + telehealth consent gate; interpreter request routes to the queue",
    ],
    cta: "Start pre-op / telehealth intake",
    scenario: "preop",
    accent: "from-violet-50 to-transparent",
  },
  {
    n: 5,
    title: "Declined consent closes gate G1 — nothing is written",
    steps: [
      "Decline consent to treat on its own card",
      "Gate G1 caps every track at A1 and opens a compliance exception",
      "Patient sees exactly what is missing and what happens next",
      "Sign it again → gate G0 reopens, submit, confirm, write back with audit ID",
    ],
    cta: "Open consent center",
    scenario: "consent",
    accent: "from-rose-50 to-transparent",
  },
  {
    n: 6,
    title: "Voice-only phone call: every question spoken (10 : 0 : 0 : 0)",
    steps: [
      "Voice-only channel overrides every question type to conversational voice",
      "Agent prompt plays as TTS; patient speech plays as TTS and streams character by character as live STT",
      "Spoken answers drive the same branches: payer → subscriber, in-call 270/271 eligibility, separate consent cards",
      "Staged registration → front-desk confirmation → write-back with audit ID and triggers",
    ],
    cta: "Start voice-only call",
    scenario: "voice-call",
    accent: "from-teal-50 to-transparent",
  },
  {
    n: 7,
    title: "Insurance card photos: front/back upload, OCR fields and cross-check",
    steps: [
      "Patient uploads the front and back of the insurance card (file picker, drag-and-drop or sample photo)",
      "On-session processing: quality check → OCR → extracted fields with confidence scores",
      "Extracted payer, name and member ID are cross-checked against answers; member ID auto-fills for confirmation",
      "Media stays attached as evidence; review, agent workspace and audit show the fields read from each side",
    ],
    cta: "Start card-photo intake",
    scenario: "card-upload",
    accent: "from-indigo-50 to-transparent",
  },
];

export default function Overview() {
  const openPatientDemo = useApp((s) => s.openPatientDemo);
  const setScreen = useApp((s) => s.setScreen);
  const sessions = useApp((s) => s.sessions);
  const exceptions = useApp((s) => s.exceptions);
  const attention = sessions.filter(isAttention).length;
  const openEx = exceptions.filter((e) => e.status === "open").length;

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="card dotgrid relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-100/50 blur-3xl" />
        <div className="relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Chip className="bg-brand-600 text-white ring-brand-600">PDD v0.4 · Dec 2026</Chip>
              <Chip className="bg-white/80 text-muted ring-line">Interactive prototype</Chip>
              <Chip className="bg-amber-50 text-amber-800 ring-amber-200">Simulated data · no PHI</Chip>
            </div>
            <h1 className="text-[36px] font-semibold leading-[1.05] tracking-[-0.03em] text-ink sm:text-[44px]">
              IntakeMe
            </h1>
            <p className="mt-2 font-display text-[19px] italic leading-snug text-brand-800 sm:text-[21px]">
              Unified, verified intake sessions for ambulatory access centers.
            </p>
            <p className="mt-4 max-w-xl text-[13.5px] leading-relaxed text-muted">
              One session record carries the patient across registration, clinical, staged and consent intake. Every
              answer is stamped with its <strong className="font-semibold text-ink">track</strong>,{" "}
              <strong className="font-semibold text-ink">source</strong> and{" "}
              <strong className="font-semibold text-ink">verification state</strong>, gated by consent and language
              access — and the system acts on it only as far as that stamp allows.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button className="btn-primary" onClick={() => openPatientDemo("new-patient", true)}>
                <Phone className="h-4 w-4" /> Start patient intake demo
              </button>
              <button className="btn-secondary" onClick={() => setScreen("agent")}>
                <Headset className="h-4 w-4" /> Open agent workspace
                {attention > 0 && (
                  <span className="rounded-full bg-orange-100 px-1.5 py-0.5 text-[10.5px] font-bold text-orange-800">
                    {attention}
                  </span>
                )}
              </button>
              <button className="btn-ghost" onClick={() => setScreen("exceptions")}>
                <ListChecks className="h-4 w-4" /> Exception queue ({openEx})
              </button>
              <button
                className="btn-secondary"
                data-demo="demo.playAll.hero"
                onClick={() => void demoRunner.startAll()}
                title="Play the 7 walkthroughs with captions and voiceover"
              >
                <Play className="h-4 w-4" /> One-click demo tour
              </button>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5 text-brand-600" /> 8 features · 7 P0 + 1 P1
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5 text-brand-600" /> Rule matrix T × V → A, gate G overrides
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> No auto-commit at v0.3
              </span>
            </div>
          </div>

          {/* Mechanism panel */}
          <div className="rounded-2xl border border-line bg-white/85 p-5 backdrop-blur">
            <div className="label mb-3">Evidence-stamped, consent-gated intake</div>
            <div className="space-y-2.5">
              <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[12px] font-bold text-blue-700">
                  T
                </span>
                <div>
                  <div className="text-[12.5px] font-semibold text-ink">Intake track — what kind of answer is it?</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted">
                    T1 admin · T2 clinical · T3 staged/visit-specific · T4 consent. Each has one downstream consumer.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-[12px] font-bold text-indigo-700">
                  V
                </span>
                <div>
                  <div className="text-[12.5px] font-semibold text-ink">Verification state — how far has it been checked?</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted">
                    V0 patient-reported → V1 identity-matched → V2 payer-confirmed → V3 staff → V4 clinician.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-[12px] font-bold text-amber-700">
                  G
                </span>
                <div>
                  <div className="text-[12.5px] font-semibold text-ink">Consent & access gate — may we act at all?</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-muted">
                    G1 caps every track at A1: capture, explain, route. Nothing is written back or triggered.
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-soft/70 px-2 py-2">
                <div className="text-[17px] font-semibold tabular-nums text-ink">≥50%</div>
                <div className="text-[10.5px] text-muted">POC automation target · floor 40%</div>
              </div>
              <div className="rounded-lg bg-soft/70 px-2 py-2">
                <div className="text-[17px] font-semibold tabular-nums text-ink">$369k</div>
                <div className="text-[10.5px] text-muted">annual gross value model · ACV $105k</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rule matrix + guardrails */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        <Card pad={false} className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-[15px] font-semibold text-ink">The rule matrix</h2>
              <p className="mt-0.5 text-[12px] text-muted">
                Highest action allowed at each (track × verification) stamp. Gate G1 overrides everything to A1.
              </p>
            </div>
            <button
              className="btn-secondary btn-sm"
              onClick={() => setScreen("rules")}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Rules console
            </button>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr>
                  <th className="px-2 pb-2 text-left text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                    Track
                  </th>
                  {VERIFY_STATES.map((v) => (
                    <th key={v.id} className="px-1.5 pb-2 text-center">
                      <div className="font-mono text-[11px] font-semibold text-ink">{v.id}</div>
                      <div className="text-[9.5px] leading-tight text-faint">{v.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TRACKS.map((t) => (
                  <tr key={t.id}>
                    <td className="px-2 py-1.5">
                      <TrackChip track={t.id} short />
                      <div className="mt-0.5 text-[10.5px] leading-tight text-muted">{t.short}</div>
                    </td>
                    {VERIFY_STATES.map((v) => {
                      const level = MATRIX[t.id][v.id];
                      return (
                        <td key={v.id} className="px-1.5 py-1.5 text-center">
                          <span
                            className={cx(
                              "inline-block min-w-[44px] rounded-lg px-2 py-1.5 text-[11.5px] font-bold ring-1 ring-inset",
                              ACTION_STYLES[level]
                            )}
                            title={`${t.id} × ${v.id} → ${level} (G0)`}
                          >
                            {level}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-5 py-3 text-[11px] text-muted">
            {ACTION_LEVELS.map((a) => (
              <span key={a.id} className="inline-flex items-center gap-1.5">
                <span className={cx("chip ring-1 ring-inset", ACTION_STYLES[a.id])}>{a.id}</span>
                {a.name}
              </span>
            ))}
          </div>
        </Card>

        <div className="grid gap-4">
          <Card>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <h3 className="text-[14px] font-semibold text-ink">Gate G1 — the hard override</h3>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              A required consent missing or withdrawn, or an unmet language/accessibility need, caps{" "}
              <em>every</em> track at A1: capture, explain in plain language, route to a human or interpreter. No A2
              check or staging, no write-back, no trigger. The patient is never left in silence or given a guess.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <GateChip gate="G0" />
              <GateChip gate="G1" />
              <Chip className="bg-white text-muted ring-line">T4 · V3 · A2</Chip>
            </div>
          </Card>
          <Card>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Wallet className="h-4 w-4" />
              </span>
              <h3 className="text-[14px] font-semibold text-ink">POC gates (8 weeks, T1 + consent)</h3>
            </div>
            <ul className="mt-2 space-y-1.5 text-[12px] text-muted">
              {[
                "Successful automation ≥50% (No-Go <40%)",
                "Eligibility first-pass ≥90% (floor 85%)",
                "Critical error rate ≤2% · silent failures 0",
                "Write-back accuracy ≥98% · customization ≤30%",
                "Audit completeness 100% · explainability 100%",
              ].map((line) => (
                <li key={line} className="flex items-start gap-1.5">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <button
              className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:underline"
              onClick={() => setScreen("audit")}
            >
              Open audit & quality dashboard <ArrowRight className="h-3 w-3" />
            </button>
          </Card>
        </div>
      </div>

      {/* Features */}
      <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">Eight features, in priority order</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              P0 is required for the 8-week POC closed loop or a No-Go dependency; P1 completes the four-track
              platform after the POC gate.
            </p>
          </div>
          <Chip className="bg-white text-muted ring-line">Click a card to see it in the prototype</Chip>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.n}
                onClick={() => setScreen(f.screen)}
                className="card group p-4 text-left transition-all hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Chip
                      className={
                        f.priority === "P0"
                          ? "bg-rose-50 text-rose-700 ring-rose-200"
                          : "bg-violet-50 text-violet-700 ring-violet-200"
                      }
                    >
                      {f.priority}
                    </Chip>
                    <span className="font-mono text-[11px] text-faint">0{f.n}</span>
                  </span>
                </div>
                <div className="mt-3 text-[13.5px] font-semibold leading-snug text-ink">{f.name}</div>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{f.problem}</p>
                <div className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700">
                  {f.link}
                  <ArrowUpRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Walkthroughs */}
      <div>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-ink">Seven walkthroughs you can run now</h2>
            <p className="mt-0.5 text-[12.5px] text-muted">
              Replay the PDD §5 scenarios end to end: patient session → exception/takeover → confirmation → downstream
              board & audit trail. Every run resets its own demo session. Or press <strong className="font-semibold text-ink">One-click demo</strong> on any card to watch it played with captions and voiceover.
            </p>
          </div>
          <button
            className="btn-primary btn-sm"
            data-demo="demo.playAll"
            onClick={() => void demoRunner.startAll()}
            title="Play all seven one-click demos in sequence with captions and voiceover"
          >
            <Play className="h-3.5 w-3.5" /> Play all 7 demos
          </button>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {WALKTHROUGHS.map((w) => (
            <div key={w.n} className="card overflow-hidden">
              <div className={cx("bg-gradient-to-r px-5 pb-3 pt-4", w.accent)}>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[12px] font-bold text-brand-700 ring-1 ring-line">
                    {w.n}
                  </span>
                  <span className="label">Walkthrough {w.n}</span>
                </div>
                <h3 className="mt-2 text-[14.5px] font-semibold leading-snug text-ink">{w.title}</h3>
              </div>
              <div className="px-5 pb-4 pt-3">
                <ol className="space-y-1.5">
                  {w.steps.map((st, i) => (
                    <li key={i} className="flex items-start gap-2 text-[12px] leading-snug text-muted">
                      <span className="mt-[3px] font-mono text-[10px] font-semibold text-faint">{i + 1}.</span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    className="btn-primary btn-sm w-full"
                    data-demo={`demo.launch.${w.scenario}`}
                    onClick={() => void demoRunner.start(w.scenario)}
                    title="Play this walkthrough with captions and voiceover"
                  >
                    <Play className="h-3.5 w-3.5" /> One-click demo · captions &amp; voice
                  </button>
                  <button
                    className="btn-secondary btn-sm w-full group"
                    onClick={() => openPatientDemo(w.scenario, true)}
                  >
                    {w.cta}
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Operator shortcuts */}
          <div className="card flex flex-col justify-between bg-brand-950 p-5 text-white">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-200">
                <Sparkles className="h-3.5 w-3.5" /> After the patient step
              </div>
              <h3 className="mt-2 text-[16px] font-semibold leading-snug">
                Finish the loop as staff
              </h3>
              <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-brand-100/85">
                <li>Take over a handed-off session, correct the member ID and re-run 270/271 in-session.</li>
                <li>Confirm staged fields → write back with an audit ID and fire downstream queues.</li>
                <li>Review the pending-confirmation clinical record: MA structures (V3), clinician confirms (V4).</li>
                <li>Resolve exceptions with a resolution note; watch the audit & quality dashboard recompute.</li>
              </ul>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
                onClick={() => setScreen("agent")}
              >
                <Headset className="mb-1 h-4 w-4" /> Agent workspace
              </button>
              <button
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
                onClick={() => setScreen("exceptions")}
              >
                <ListChecks className="mb-1 h-4 w-4" /> Exceptions
              </button>
              <button
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
                onClick={() => setScreen("board")}
              >
                <LayoutGrid className="mb-1 h-4 w-4" /> Status board
              </button>
              <button
                className="rounded-lg bg-white/10 px-3 py-2 text-left text-[12px] font-semibold text-white transition-colors hover:bg-white/15"
                onClick={() => setScreen("audit")}
              >
                <FileSearch className="mb-1 h-4 w-4" /> Audit & quality
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scope note */}
      <div className="rounded-2xl border border-line bg-soft/50 px-5 py-4 text-[11.5px] leading-relaxed text-muted">
        <strong className="font-semibold text-ink">About this prototype.</strong> Built from the PDD{" "}
        <em>IntakeMe — Unified, verified intake sessions for ambulatory access centers</em> (v0.4, Dec 2026). Every
        patient, payer response, write-back and metric is simulated in your browser — no backend, no API keys, no real
        PHI. IntakeMe is not a medical device and does not diagnose, recommend treatment, promise PA approval, guarantee
        coverage or guarantee claim payment. EHR/PM, clearinghouse and language-pack integrations are demonstrated as
        in-browser simulations and remain to be proven in a customer pilot (PDD §6, §8, §9).
      </div>
    </div>
  );
}
