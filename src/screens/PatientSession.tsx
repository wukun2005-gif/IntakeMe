import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bot,
  CalendarClock,
  Check,
  CheckCircle2,
  CircleAlert,
  Globe2,
  Hand,
  Hourglass,
  Languages,
  MapPin,
  MessageSquare,
  Pause,
  Phone,
  Pill,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { useApp, countCompletedSteps } from "../store";
import type { ConsentId, ConsentRecord, FlowScenario, IntakeSession, Locale } from "../types";
import {
  ALL_STEPS,
  BODY_REGIONS,
  FLOW_ORDER,
  answerDisplay,
  getStep,
  optionLabel,
  pt,
  remainingSteps,
  stepApplies,
  type FlowStep,
} from "../flows";
import {
  CONSENT_DEFS,
  FIELD_MAP_SEED,
  consentDef,
  SERVICE_DATE_LABEL,
} from "../rules";
import {
  FIELD_LABELS,
  buildClinicalItems,
  computeGate,
  detectRedFlag,
  eligibilityLabel,
  fmtClock,
} from "../engine";
import { Banner, Card, Chip, PageHeader, TrackChip, VerifyChip, cx } from "../components/ui";

const SCENARIO_TABS: { id: FlowScenario; label: string; icon: typeof Phone }[] = [
  { id: "new-patient", label: "New patient call", icon: Phone },
  { id: "clinical", label: "Clinical pre-visit", icon: Stethoscope },
  { id: "established", label: "Established SMS update", icon: MessageSquare },
  { id: "preop", label: "Pre-op / telehealth", icon: CalendarClock },
];

export default function PatientSession() {
  const sessions = useApp((s) => s.sessions);
  const activeId = useApp((s) => s.activePatientSessionId);
  const activeScenario = useApp((s) => s.activePatientScenario);
  const openPatientDemo = useApp((s) => s.openPatientDemo);
  const restartDemoSession = useApp((s) => s.restartDemoSession);
  const setScreen = useApp((s) => s.setScreen);
  const session = sessions.find((s) => s.id === activeId);
  if (!session) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Patient-facing · prototype"
        title="Patient intake session"
        subtitle="One session record, one question or form card at a time. The format follows the question type — form controls for structured answers, conversation for open description — and language switches instantly without losing a single answer."
        actions={
          <>
            <button className="btn-secondary btn-sm" onClick={() => setScreen("overview")}>
              Walkthroughs
            </button>
            <button
              className="btn-secondary btn-sm"
              onClick={() => restartDemoSession(session.scenario)}
              title="Reset this demo session to its first question"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart demo
            </button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {SCENARIO_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeScenario === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => openPatientDemo(tab.id)}
              className={cx(
                "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors",
                active
                  ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" /> {tab.label}
            </button>
          );
        })}
        <button
          onClick={() => openPatientDemo("consent")}
          className={cx(
            "inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-[13px] font-semibold transition-colors",
            session.scenario === "consent"
              ? "border-brand-600 bg-brand-600 text-white"
              : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
          )}
        >
          <ShieldCheck className="h-4 w-4" /> Consent center
        </button>
        <span className="ml-auto hidden text-[11.5px] text-faint sm:inline">
          Simulated demo patient · no real PHI
        </span>
      </div>

      <PatientBody session={session} />
    </div>
  );
}

function PatientBody({ session }: { session: IntakeSession }) {
  const terminal = ["handoff", "blocked", "pending_review", "staged", "written", "paused"].includes(
    session.status
  );

  if (terminal) {
    return (
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <PatientTopBar session={session} />
          <div className="mt-4">
            <TerminalState session={session} />
          </div>
        </div>
        <SidePanels session={session} />
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <PatientTopBar session={session} />
        <div className="mt-4">
          <StepRenderer session={session} />
        </div>
      </div>
      <SidePanels session={session} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Header / progress                                                   */
/* ------------------------------------------------------------------ */

function PatientTopBar({ session }: { session: IntakeSession }) {
  const setPatientLocale = useApp((s) => s.setPatientLocale);
  const togglePause = useApp((s) => s.togglePause);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const step = getStep(session.stepId);
  const done = countCompletedSteps(session);
  const remaining = remainingSteps(session, session.stepId);
  const total = Math.max(done + remaining.length, done + 1);
  const current = Math.min(done + 1, total);
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 100;

  const initials = session.patientName
    .split(" ")
    .map((x) => x[0])
    .slice(0, 2)
    .join("");

  const isLive = ["in_progress", "paused"].includes(session.status);

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line bg-gradient-to-r from-brand-50/80 via-surface to-surface px-5 py-4 sm:px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-[13px] font-bold text-white">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] font-semibold text-ink">{session.patientName}</span>
            <Chip className="bg-white text-muted ring-line">
              {session.channel === "phone"
                ? t("Phone call", "Llamada telefónica")
                : session.channel === "sms"
                  ? t("SMS link", "Enlace por SMS")
                  : t("Web link", "Enlace web")}
            </Chip>
          </div>
          <div className="mt-0.5 text-[12px] text-muted">
            {t("Session", "Sesión")} {session.id} ·{" "}
            {isLive ? t("Intake in progress", "Admisión en curso") : t("Session view", "Vista de sesión")}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
            <Globe2 className="ml-1.5 h-3.5 w-3.5 text-muted" />
            {(["en", "es"] as Locale[]).map((loc) => (
              <button
                key={loc}
                onClick={() => setPatientLocale(session.id, loc)}
                disabled={session.status === "written"}
                className={cx(
                  "rounded-lg px-2 py-1 text-[11.5px] font-bold transition-colors",
                  locale === loc
                    ? "bg-brand-600 text-white"
                    : "text-muted hover:bg-soft hover:text-ink"
                )}
                title={
                  loc === "es"
                    ? "Cambiar a español al instante"
                    : "Switch to English instantly"
                }
              >
                {loc.toUpperCase()}
              </button>
            ))}
          </div>
          {isLive && (
            <button
              className="btn-secondary btn-sm"
              onClick={() => togglePause(session.id)}
              title={t("Save answers and pause", "Guardar respuestas y pausar")}
            >
              {session.status === "paused" ? (
                <>
                  <Play className="h-3.5 w-3.5" /> {t("Resume", "Reanudar")}
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" /> {t("Pause", "Pausar")}
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {step && isLive && (
        <div className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
          <div className="text-[12px] font-semibold text-brand-700">
            {t("Step", "Paso")} {current} <span className="font-normal text-muted">{t("of", "de")} {total}</span>
          </div>
          <div className="h-1.5 min-w-[120px] flex-1 overflow-hidden rounded-full bg-soft">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-500"
              style={{ width: `${Math.max(pct, 4)}%` }}
            />
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-muted">
            {step.kind === "conversation" ? (
              <>
                <MessageSquare className="h-3.5 w-3.5" /> {t("Conversation", "Conversación")}
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" /> {t("Form card", "Tarjeta de formulario")}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step renderer                                                       */
/* ------------------------------------------------------------------ */

function resolveModality(
  step: FlowStep,
  overrides: Record<string, "form" | "conversation">
): "form" | "conversation" {
  if (!step.toggleable) return step.modality;
  return overrides[step.id] ?? step.modality;
}

function StepRenderer({ session }: { session: IntakeSession }) {
  const overrides = useApp((s) => s.modalityOverrides);
  const locale = session.locale;
  const step = getStep(session.stepId);
  if (!step) {
    return (
      <Card>
        <p className="text-[13px] text-muted">This session has no active question.</p>
      </Card>
    );
  }

  if (step.id === "intro" || step.id === "preopIntro") return <IntroStep session={session} />;
  if (step.id === "eligibility") return <EligibilityStep session={session} />;
  if (step.id === "consents") return <ConsentsStep session={session} />;
  if (step.id === "preopConsent") return <PreopConsentStep session={session} />;
  if (step.id === "preopTelehealthConsent") return <PreopTelehealthConsentStep session={session} />;
  if (
    step.id === "review" ||
    step.id === "clinicalReview" ||
    step.id === "estReview" ||
    step.id === "preopReview"
  )
    return <ReviewStep session={session} />;

  const modality = resolveModality(step, overrides);
  const key = `${step.id}-${modality}-${locale}`;

  if (step.kind === "confirm") return <ConfirmStep key={key} session={session} step={step} />;
  if (step.kind === "bodymap") return <BodyMapStep key={key} session={session} step={step} />;

  if (
    modality === "conversation" &&
    ["single", "multi", "grid", "text", "conversation"].includes(step.kind)
  ) {
    return <ConversationStep key={key} session={session} step={step} />;
  }

  if (step.kind === "single") return <SingleStep key={key} session={session} step={step} />;
  if (step.kind === "multi" || step.kind === "grid")
    return <MultiStep key={key} session={session} step={step} grid={step.kind === "grid"} />;
  return <TextStep key={key} session={session} step={step} />;
}

/* ------------------------------------------------------------------ */
/* Shared prompt header                                                */
/* ------------------------------------------------------------------ */

function StepHeading({
  step,
  locale,
  hint,
}: {
  step: FlowStep;
  locale: Locale;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <TrackChip track={step.track} />
        {step.fieldKey && step.kind !== "confirm" && (
          <Chip className="bg-soft text-muted ring-line">V0 · {locale === "es" ? "reportado por el paciente" : "patient-reported"}</Chip>
        )}
        {hint && <Chip className="bg-white text-muted ring-line">{hint}</Chip>}
      </div>
      <h2 className="text-[20px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[22px]">
        {step.prompt[locale]}
      </h2>
      {step.helper && (
        <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
          {step.helper[locale]}
        </p>
      )}
    </div>
  );
}

function SampleButton({
  sample,
  locale,
  onUse,
}: {
  sample: { en: string; es: string };
  locale: Locale;
  onUse: (v: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onUse(sample[locale] ?? sample.en)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-brand-300 bg-brand-50/60 px-2.5 py-1.5 text-[11.5px] font-semibold text-brand-700 transition-colors hover:bg-brand-50"
    >
      <Sparkles className="h-3.5 w-3.5" /> {pt(locale, "useSample")}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Single select (form)                                                */
/* ------------------------------------------------------------------ */

function SingleStep({ session, step }: { session: IntakeSession; step: FlowStep }) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const [selected, setSelected] = useState("");
  const options = step.options ?? [];
  const compact = options.every((o) => o.label[locale].length <= 28);
  const sample = step.sample
    ? options.find((o) => o.value === step.sample![locale])
    : undefined;

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (selected) submitAnswer(session.id, selected);
        }}
      >
        <StepHeading step={step} locale={locale} hint={pt(locale, "selectOne")} />
        <div className={cx("grid gap-2.5", compact && "sm:grid-cols-2")}>
          {options.map((opt) => {
            const active = selected === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelected(opt.value)}
                aria-pressed={active}
                className={cx(
                  "flex items-center gap-3 rounded-xl border bg-surface p-3.5 text-left text-[14.5px] font-medium transition-all",
                  active
                    ? "border-brand-600 bg-brand-50/70 text-ink ring-2 ring-brand-500/15"
                    : "border-line text-ink hover:border-line-strong hover:bg-soft/50"
                )}
              >
                <span
                  className={cx(
                    "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                    active ? "border-brand-600" : "border-line-strong"
                  )}
                >
                  {active && <span className="h-2 w-2 rounded-full bg-brand-600" />}
                </span>
                <span>{opt.label[locale]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={!selected} className="btn-primary">
            {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
          </button>
          {sample && (
            <SampleButton
              sample={{ en: sample.label.en, es: sample.label.es }}
              locale={locale}
              onUse={() => setSelected(sample.value)}
            />
          )}
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Multi select / grid                                                 */
/* ------------------------------------------------------------------ */

function isExclusiveValue(v: string): boolean {
  return v === "none" || v === "nka";
}

function toggleMulti(list: string[], value: string): string[] {
  if (list.includes(value)) return list.filter((x) => x !== value);
  if (isExclusiveValue(value)) return [value];
  const filtered = list.filter((x) => !isExclusiveValue(x));
  return [...filtered, value];
}

function MultiStep({
  session,
  step,
  grid,
}: {
  session: IntakeSession;
  step: FlowStep;
  grid?: boolean;
}) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const [selected, setSelected] = useState<string[]>([]);
  const options = step.options ?? [];
  const sampleList = step.sample ? step.sample[locale].split(",") : [];

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (selected.length > 0) submitAnswer(session.id, selected);
        }}
      >
        <StepHeading step={step} locale={locale} hint={pt(locale, "selectAll")} />
        <div className={cx("grid gap-2.5", grid || options.length > 4 ? "sm:grid-cols-2" : "")}>
          {options.map((opt) => {
            const active = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelected((prev) => toggleMulti(prev, opt.value))}
                aria-pressed={active}
                className={cx(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left text-[14px] font-medium transition-all",
                  active
                    ? "border-brand-600 bg-brand-50/70 text-ink ring-2 ring-brand-500/15"
                    : "border-line bg-surface text-ink hover:border-line-strong hover:bg-soft/50"
                )}
              >
                <span
                  className={cx(
                    "mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border-2 transition-colors",
                    active ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong bg-white"
                  )}
                >
                  {active && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="leading-snug">{opt.label[locale]}</span>
              </button>
            );
          })}
        </div>
        {selected.length === 0 && (
          <p className="mt-3 text-[12px] text-faint">{pt(locale, "selectAtLeastOne")}</p>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" disabled={selected.length === 0} className="btn-primary">
            {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
          </button>
          {step.sample && (
            <SampleButton sample={step.sample} locale={locale} onUse={() => setSelected(sampleList)} />
          )}
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Text / date / textarea                                              */
/* ------------------------------------------------------------------ */

function TextStep({ session, step }: { session: IntakeSession; step: FlowStep }) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const isDate = step.kind === "date";
  const isLong = step.kind === "conversation" || step.kind === "text" && value.length > 40;

  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const err = step.validate ? step.validate(value, locale) : value.trim() ? null : pt(locale, "fieldRequired");
          if (err) {
            setError(err);
            return;
          }
          setError(null);
          submitAnswer(session.id, value.trim());
        }}
        noValidate
      >
        <StepHeading step={step} locale={locale} />
        {isDate ? (
          <input
            type="date"
            className={cx("input max-w-[240px] text-[15px]", error && "border-rose-400 focus:border-rose-500")}
            value={value}
            max={new Date().toISOString().slice(0, 10)}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
          />
        ) : isLong ? (
          <textarea
            rows={3}
            className={cx("input resize-none text-[15px]", error && "border-rose-400 focus:border-rose-500")}
            placeholder={step.placeholder?.[locale]}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
          />
        ) : (
          <input
            type="text"
            className={cx("input text-[15px]", error && "border-rose-400 focus:border-rose-500")}
            placeholder={step.placeholder?.[locale]}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
            autoComplete="off"
          />
        )}
        {error && (
          <div className="mt-2.5 flex items-start gap-2 text-[13px] font-medium text-rose-700">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary">
            {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
          </button>
          {step.sample && (
            <SampleButton
              sample={step.sample}
              locale={locale}
              onUse={(v) => {
                setValue(v);
                setError(null);
              }}
            />
          )}
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Confirm on-file card                                                */
/* ------------------------------------------------------------------ */

function ConfirmStep({ session, step }: { session: IntakeSession; step: FlowStep }) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const onFileValue = step.onFileKey ? session.onFile?.[step.onFileKey] : undefined;
  const isInsurance = step.id === "confirmInsurance";

  return (
    <Card>
      <StepHeading step={step} locale={locale} hint={step.fieldKey?.startsWith("confirm.") ? undefined : "V0"} />
      <div className="rounded-xl border border-line bg-soft/50 p-4">
        <div className="label mb-1.5 flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" />
          {isInsurance ? t("Coverage on file", "Cobertura en archivo") : pt(locale, "onFile")}
        </div>
        <div className="text-[15px] font-medium leading-snug text-ink">
          {onFileValue ?? "—"}
        </div>
        {isInsurance && session.eligibility?.status === "active" && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-muted">
            <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
              Last eligibility: active · {t("checked", "verificado")} {new Date(session.eligibility.checkedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </Chip>
            <span>{t("Plan on file is not re-checked unless it changed.", "El plan en archivo no se vuelve a verificar salvo que haya cambiado.")}</span>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap gap-2.5">
        <button className="btn-primary" onClick={() => submitAnswer(session.id, "same")}>
          <Check className="h-4 w-4" />
          {isInsurance ? t("Same plan", "Mismo plan") : t("Still correct", "Sigue correcto")}
        </button>
        <button className="btn-secondary" onClick={() => submitAnswer(session.id, "change")}>
          {isInsurance ? t("Change plan", "Cambiar plan") : t("Change", "Cambiar")}
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Body map                                                            */
/* ------------------------------------------------------------------ */

function BodyMapStep({ session, step }: { session: IntakeSession; step: FlowStep }) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const sel = (id: string) => selected.includes(id);

  const regionProps = (id: string) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": BODY_REGIONS.find((b) => b.id === id)?.label[locale],
    "aria-pressed": sel(id),
    onClick: () => toggle(id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle(id);
      }
    },
    className: "cursor-pointer transition-opacity hover:opacity-80 focus:outline-none",
  });
  const fill = (id: string) => (sel(id) ? "#0E6E63" : "#E4EDE8");
  const stroke = (id: string) => (sel(id) ? "#0B5850" : "#B9C9C2");

  return (
    <Card>
      <StepHeading step={step} locale={locale} hint={locale === "es" ? "Opcional" : "Optional"} />
      <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="flex items-center justify-center rounded-2xl border border-line bg-soft/40 p-3">
          <svg viewBox="0 0 200 300" className="h-[260px] w-auto" aria-label={step.prompt[locale]}>
            <ellipse cx="100" cy="34" rx="22" ry="25" fill={fill("head")} stroke={stroke("head")} strokeWidth="2" {...regionProps("head")} />
            <rect x="90" y="56" width="20" height="12" rx="4" fill="#E4EDE8" />
            <rect x="64" y="66" width="72" height="66" rx="20" fill={fill("chest")} stroke={stroke("chest")} strokeWidth="2" {...regionProps("chest")} />
            <rect x="68" y="136" width="64" height="58" rx="16" fill={fill("abdomen")} stroke={stroke("abdomen")} strokeWidth="2" {...regionProps("abdomen")} />
            <ellipse cx="150" cy="120" rx="13" ry="52" transform="rotate(9 150 120)" fill={fill("leftArm")} stroke={stroke("leftArm")} strokeWidth="2" {...regionProps("leftArm")} />
            <ellipse cx="50" cy="120" rx="13" ry="52" transform="rotate(-9 50 120)" fill={fill("rightArm")} stroke={stroke("rightArm")} strokeWidth="2" {...regionProps("rightArm")} />
            <rect x="76" y="198" width="20" height="74" rx="9" fill="#E4EDE8" />
            <rect x="104" y="198" width="20" height="74" rx="9" fill="#E4EDE8" />
            {selected.length === 0 && (
              <text x="100" y="290" textAnchor="middle" fontSize="11" fill="#8A9994">
                {locale === "es" ? "Toque una zona" : "Tap an area"}
              </text>
            )}
          </svg>
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            {BODY_REGIONS.map((r) => {
              const active = sel(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => toggle(r.id)}
                  aria-pressed={active}
                  className={cx(
                    "rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    active
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink"
                  )}
                >
                  {r.label[locale]}
                </button>
              );
            })}
          </div>
          <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
            {locale === "es"
              ? "Puede marcar varias zonas o continuar sin marcar ninguna. Esto ayuda a su equipo de atención a ubicar lo que describe; no es un diagnóstico."
              : "You can tap more than one area, or continue without selecting any. This helps your care team locate what you describe — it is not a diagnosis."}
          </p>
          <button className="btn-primary mt-5" onClick={() => submitAnswer(session.id, selected)}>
            {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Conversation mode                                                   */
/* ------------------------------------------------------------------ */

function Bubble({
  role,
  text,
  locale,
  name,
}: {
  role: "ai" | "patient" | "system" | "human";
  text: string;
  locale?: Locale;
  name?: string;
}) {
  if (role === "system") {
    return (
      <div className="mx-auto max-w-[92%] text-center text-[11.5px] leading-snug text-faint">
        {text}
      </div>
    );
  }
  if (role === "patient") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[86%] rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white">
          {text}
          {locale === "es" && <span className="ml-1.5 text-[10px] font-bold text-brand-100/80">ES</span>}
        </div>
      </div>
    );
  }
  if (role === "human") {
    return (
      <div className="flex justify-start">
        <div className="max-w-[86%] rounded-2xl rounded-bl-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-amber-950">
          <div className="mb-0.5 text-[10.5px] font-bold uppercase tracking-wide text-amber-700">
            {name ?? "Registrar"}
          </div>
          {text}
        </div>
      </div>
    );
  }
  return (
    <div className="flex justify-start">
      <div className="max-w-[86%] rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink">
        {text}
      </div>
    </div>
  );
}

function ConversationStep({ session, step }: { session: IntakeSession; step: FlowStep }) {
  const submitAnswer = useApp((s) => s.submitAnswer);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const [value, setValue] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const recent = session.transcript.slice(-4);
  const isChoice = step.kind === "single" || step.kind === "multi" || step.kind === "grid";
  const options = step.options ?? [];
  const sampleList = step.sample ? step.sample[locale].split(",") : [];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [session.transcript.length, selected.length, value]);

  const submit = () => {
    if (isChoice) {
      if (selected.length === 0) return;
      submitAnswer(session.id, step.kind === "single" ? selected[0] : selected);
      return;
    }
    const err = step.validate ? step.validate(value, locale) : value.trim() ? null : pt(locale, "fieldRequired");
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    submitAnswer(session.id, value.trim());
  };

  return (
    <Card className="overflow-hidden" pad={false}>
      <div className="border-b border-line px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <TrackChip track={step.track} />
          <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
            <MessageSquare className="h-3 w-3" /> {t("Conversation", "Conversación")}
          </Chip>
          <Chip className="bg-white text-muted ring-line">V0 · {t("patient-reported", "reportado por el paciente")}</Chip>
          {step.id === "chiefComplaint" && (
            <span className="text-[11.5px] text-muted">
              {t("Open description — one clarifying follow-up comes next.", "Descripción abierta: después viene una pregunta de seguimiento.")}
            </span>
          )}
        </div>
        <div className="mt-2 text-[12.5px] leading-relaxed text-muted">
          {t(
            "Conversation mode — answer naturally. The format switches with the question type and keeps the same record.",
            "Modo conversación: responda con naturalidad. El formato cambia según el tipo de pregunta y mantiene el mismo registro."
          )}
        </div>
      </div>

      <div
        ref={scrollRef}
        className="scroll-thin max-h-[260px] space-y-3 overflow-y-auto bg-soft/35 px-5 py-4 sm:px-6"
      >
        {recent.length === 0 && (
          <div className="mx-auto max-w-[90%] text-center text-[11.5px] text-faint">
            {t(
              "This conversation keeps the same session record as the form cards.",
              "Esta conversación usa el mismo registro de sesión que las tarjetas de formulario."
            )}
          </div>
        )}
        {recent.map((m) => (
          <Bubble key={m.id} role={m.role} text={m.text} locale={m.locale} name="A. Rivera" />
        ))}
        <Bubble role="ai" text={step.prompt[locale]} locale={locale} />
        {step.helper && (
          <div className="mx-auto max-w-[92%] text-center text-[11.5px] leading-snug text-muted">
            {step.helper[locale]}
          </div>
        )}
      </div>

      <div className="border-t border-line px-5 py-4 sm:px-6">
        {isChoice ? (
          <>
            <div className="flex flex-wrap gap-2">
              {options.map((opt) => {
                const active = selected.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSelected((prev) => {
                        if (step.kind === "single") return active ? [] : [opt.value];
                        return toggleMulti(prev, opt.value);
                      })
                    }
                    className={cx(
                      "rounded-full border px-3.5 py-2 text-[13px] font-medium transition-colors",
                      active
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-line bg-surface text-ink hover:border-line-strong hover:bg-soft/50"
                    )}
                  >
                    {opt.label[locale]}
                  </button>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button className="btn-primary" onClick={submit} disabled={selected.length === 0}>
                <Send className="h-4 w-4" /> {pt(locale, "send")}
              </button>
              {step.sample && (
                <SampleButton sample={step.sample} locale={locale} onUse={() => setSelected(sampleList)} />
              )}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                className={cx(
                  "input resize-none text-[15px]",
                  error && "border-rose-400 focus:border-rose-500"
                )}
                placeholder={step.placeholder?.[locale] ?? pt(locale, "typeAnswer")}
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />
              <button className="btn-primary shrink-0" onClick={submit} aria-label={pt(locale, "send")}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">{pt(locale, "send")}</span>
              </button>
            </div>
            {error && (
              <div className="mt-2.5 flex items-start gap-2 text-[13px] font-medium text-rose-700">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {step.sample && (
                <SampleButton
                  sample={step.sample}
                  locale={locale}
                  onUse={(v) => {
                    setValue(v);
                    setError(null);
                  }}
                />
              )}
              <span className="text-[11.5px] text-faint">
                {t("Enter to send · Shift+Enter for a new line", "Enter para enviar · Mayús+Enter para nueva línea")}
              </span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Intro step (clinical)                                               */
/* ------------------------------------------------------------------ */

function IntroStep({ session }: { session: IntakeSession }) {
  const continueStep = useApp((s) => s.continueStep);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const isPreop = session.scenario === "preop";

  return (
    <Card>
      <div className="mb-2 flex items-center gap-2">
        <TrackChip track={isPreop ? "T3" : "T2"} />
        <Chip className="bg-white text-muted ring-line">
          {isPreop
            ? t("Triggered by your surgery date", "Activado por su fecha de cirugía")
            : t("About 2 minutes", "Aproximadamente 2 minutos")}
        </Chip>
        {isPreop && session.onFile?.surgeryDate && (
          <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
            {t("Procedure", "Procedimiento")} · {session.onFile.surgeryDate}
          </Chip>
        )}
      </div>
      <h2 className="text-[22px] font-semibold leading-snug tracking-[-0.01em] text-ink">
        {isPreop
          ? t(
              `Pre-op check-in for your procedure${session.onFile?.surgeryDate ? ` on ${session.onFile.surgeryDate}` : ""}`,
              `Registro preoperatorio para su procedimiento${session.onFile?.surgeryDate ? ` del ${session.onFile.surgeryDate}` : ""}`
            )
          : t("Let's prepare for your visit", "Preparemos su visita")}
      </h2>
      <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted">
        {isPreop
          ? t(
              "This staged intake runs days before surgery. We'll ask about changes since your last visit, medications and allergies, then the pre-op checklist (NPO and ride home) — or, for a telehealth visit, the telehealth check-in and consent. A nurse reviews your answers, and a clinician confirms your informed consent.",
              "Este registro escalonado se realiza días antes de la cirugía. Le preguntaremos sobre cambios desde su última visita, medicamentos y alergias, y luego la lista preoperatoria (NPO y transporte a casa) o, para una visita de telesalud, el registro de telesalud y su consentimiento. Una enfermera revisa sus respuestas y un clínico confirma su consentimiento informado."
            )
          : t(
              "We'll ask about your medicines, what brings you in, and allergies. Lists use form controls; open questions use conversation. You can switch language, pause, or change how a question is asked at any time.",
              "Le preguntaremos sobre sus medicamentos, el motivo de su visita y sus alergias. Las listas usan formularios; las preguntas abiertas usan conversación. Puede cambiar el idioma, pausar o cambiar el formato en cualquier momento."
            )}
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-line bg-soft/40 p-4">
          <div className="label mb-2">{pt(locale, "whatWeKnow")}</div>
          <ul className="space-y-2 text-[13px] text-ink">
            <li className="flex items-start gap-2">
              <UserRound className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>
                {session.patientName}
                {!isPreop && (
                  <>
                    {" "}· {t("DOB", "fecha de nacimiento")} Mar 14, 1979
                  </>
                )}
              </span>
            </li>
            {isPreop && session.onFile?.surgeryDate && (
              <li className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                <span>
                  {t("Procedure date", "Fecha del procedimiento")}: {session.onFile.surgeryDate}
                </span>
              </li>
            )}
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>{session.onFile?.address}</span>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>{session.onFile?.phone}</span>
            </li>
            <li className="flex items-start gap-2">
              <Pill className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>{session.onFile?.pharmacy}</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              <span>{session.onFile?.insurance}</span>
            </li>
          </ul>
          <p className="mt-3 text-[11.5px] leading-snug text-muted">
            {t("Pulled from your record so you don't answer it again.", "Tomado de su expediente para que no tenga que responderlo de nuevo.")}
          </p>
        </div>

        <div className="space-y-3">
          {(isPreop
            ? [
                t(
                  "Checklist form for the NPO and ride-home items; conversation for changes since your last visit.",
                  "Formulario de lista para NPO y transporte a casa; conversación para cambios desde su última visita."
                ),
                t(
                  "Informed consent for anesthesia/surgery is routed to your clinician — it is never captured as a checkbox here.",
                  "El consentimiento informado para anestesia/cirugía se envía a su clínico; nunca se captura como una casilla aquí."
                ),
                t(
                  "Your answers are a pending-confirmation record. A nurse reviews them and a clinician confirms your informed consent before anything is written to your chart.",
                  "Sus respuestas son un registro pendiente de confirmación. Una enfermera las revisa y un clínico confirma su consentimiento informado antes de escribir algo en su expediente."
                ),
                t(
                  "Need an interpreter? Tell us at the language step and we route you to the interpreter queue with your context.",
                  "¿Necesita intérprete? Indíquelo en el paso de idioma y lo enviamos a la cola de intérpretes con su contexto."
                ),
              ]
            : [
                t("Form grid for medications and allergies; conversation for your own words.", "Cuadrícula para medicamentos y alergias; conversación para sus propias palabras."),
                t("Every answer appears in “Collected so far” the moment you give it.", "Cada respuesta aparece en «Recopilado hasta ahora» en cuanto la da."),
                t("Your answers are a pending-confirmation record — not a diagnosis. A nurse or clinician confirms each item before it becomes part of your record.", "Sus respuestas son un registro pendiente de confirmación, no un diagnóstico. Una enfermera o un clínico confirma cada elemento antes de que forme parte de su expediente."),
                t("If this feels like an emergency, call 911 now.", "Si esto parece una emergencia, llame al 911 ahora."),
              ]
          ).map((line, i) => (
            <div key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ink">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <span>{line}</span>
            </div>
          ))}
        </div>
      </div>

      <button className="btn-primary mt-5" onClick={() => continueStep(session.id)}>
        {t("Start", "Comenzar")} <ArrowRight className="h-4 w-4" />
      </button>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Eligibility (270 → 271)                                             */
/* ------------------------------------------------------------------ */

function EligibilityStep({ session }: { session: IntakeSession }) {
  const runEligibility = useApp((s) => s.runEligibility);
  const continueStep = useApp((s) => s.continueStep);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const [phase, setPhase] = useState(session.eligibility ? 3 : 0);
  const started = useRef(false);

  useEffect(() => {
    if (session.eligibility) {
      setPhase(3);
      return;
    }
    if (started.current) return;
    started.current = true;
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1100),
      setTimeout(() => {
        setPhase(3);
        runEligibility(session.id);
      }, 1500),
    ];
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  const payerLabel = (() => {
    const payerId = String(session.answers.payer?.value ?? "");
    const step = getStep("payer");
    return payerId && step?.options
      ? optionLabel(step, payerId, locale)
      : payerId;
  })();
  const memberId = String(session.answers.memberId?.value ?? "");

  if (!session.eligibility) {
    const lines = [
      t(`Sending 270 eligibility request · ${payerLabel} · ${memberId}`, `Enviando solicitud de elegibilidad 270 · ${payerLabel} · ${memberId}`),
      t("Waiting for the 271 response from the clearinghouse", "Esperando la respuesta 271 de la cámara de compensación"),
      t("Parsing coverage status for Dec 18, 2026", "Analizando el estado de cobertura para el 18 de dic de 2026"),
    ];
    return (
      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <TrackChip track="T1" />
          <Chip className="bg-sky-50 text-sky-700 ring-sky-200">A1 · {t("check and show", "verificar y mostrar")}</Chip>
        </div>
        <h2 className="text-[20px] font-semibold text-ink sm:text-[22px]">
          {t("Checking your coverage for the date of service", "Verificando su cobertura para la fecha de servicio")}
        </h2>
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          {t(
            "This happens inside the session — no separate portal, no callback.",
            "Esto ocurre dentro de la sesión, sin portal aparte ni llamada de vuelta."
          )}
        </p>
        <div className="mt-5 space-y-3">
          {lines.map((line, i) => {
            const state = phase > i ? "done" : phase === i ? "active" : "todo";
            return (
              <div key={i} className="flex items-center gap-3 text-[13.5px]">
                {state === "done" ? (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                ) : state === "active" ? (
                  <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-line" />
                )}
                <span className={state === "todo" ? "text-faint" : state === "active" ? "font-medium text-ink" : "text-muted"}>
                  {line}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-5 rounded-xl border border-line bg-soft/40 px-4 py-3 text-[12px] leading-relaxed text-muted">
          {t(
            "A timeout or error is treated as a failure — it is never shown as a coverage answer. Nothing is written to your chart from this check.",
            "Un tiempo de espera agotado o un error se trata como una falla, nunca como una respuesta de cobertura. Esta verificación no escribe nada en su expediente."
          )}
        </div>
      </Card>
    );
  }

  const e = session.eligibility;
  const active = e.status === "active";
  const isSelfPay = e.status === "self_pay";

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TrackChip track="T1" />
        <Chip className={active || isSelfPay ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}>
          V2 · {t("payer-confirmed", "confirmado por la aseguradora")}
        </Chip>
        <Chip className="bg-sky-50 text-sky-700 ring-sky-200">A1 → A2</Chip>
      </div>
      <h2 className="text-[20px] font-semibold text-ink sm:text-[22px]">
        {isSelfPay
          ? t("Self-pay selected", "Pago propio seleccionado")
          : active
            ? t("Your coverage is active for the date of service", "Su cobertura está activa para la fecha de servicio")
            : t("We couldn't confirm coverage for this date", "No pudimos confirmar la cobertura para esta fecha")}
      </h2>

      {isSelfPay ? (
        <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
          {t(
            "No insurance check is needed. The financial policy consent explains costs before you sign.",
            "No se necesita verificación de seguro. El consentimiento de política financiera explica los costos antes de firmar."
          )}
        </p>
      ) : (
        <div
          className={cx(
            "mt-4 rounded-xl border p-4",
            active
              ? "border-emerald-200 bg-emerald-50/70"
              : e.status === "inactive"
                ? "border-rose-200 bg-rose-50/70"
                : "border-amber-200 bg-amber-50/70"
          )}
        >
          <div className="flex items-start gap-3">
            {active ? (
              <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            ) : (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold text-ink">
                {e.payer} · {e.plan}
              </div>
              <div className="mt-0.5 text-[12.5px] text-muted">
                {t("Member ID", "Member ID")} {e.memberId} · {t("Service date", "Fecha de servicio")} {e.serviceDate}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg bg-white/80 px-3 py-2">
                  <div className="label">{t("271 response", "Respuesta 271")}</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-ink">
                    {eligibilityLabel(e.status)} · code {e.code}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 px-3 py-2">
                  <div className="label">{t("Copay", "Copago")}</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-ink">
                    {e.copay !== undefined ? `$${e.copay}` : "—"}
                  </div>
                </div>
                <div className="rounded-lg bg-white/80 px-3 py-2">
                  <div className="label">{t("Deductible remaining", "Deducible restante")}</div>
                  <div className="mt-0.5 text-[13px] font-semibold text-ink">
                    {e.deductibleRemaining !== undefined ? `$${e.deductibleRemaining}` : "—"}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-[11.5px] text-muted">
                {t("Checked in-session at", "Verificado en la sesión a las")} {fmtClock(e.checkedAt)} ·{" "}
                {t("response code and timestamp stored", "código de respuesta y hora guardados")}
              </div>
            </div>
          </div>
        </div>
      )}

      {active && (
        <div className="mt-5">
          <p className="mb-4 max-w-2xl text-[13px] leading-relaxed text-muted">
            {t(
              "We stored this result. It is staged for billing — not written to your clinical record yet. Next, review each consent item separately.",
              "Guardamos este resultado. Está preparado para facturación, aún no escrito en su expediente clínico. A continuación, revise cada consentimiento por separado."
            )}
          </p>
          <button className="btn-primary" onClick={() => continueStep(session.id)}>
            {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
      {!active && !isSelfPay && (
        <p className="mt-4 text-[13px] text-muted">
          {t("Routing to a bilingual registrar with your context…", "Enviando a un registrador bilingüe con su contexto…")}
        </p>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Consent step (inside new-patient flow)                              */
/* ------------------------------------------------------------------ */

function ConsentDecisionButtons({
  decision,
  locale,
  acknowledge,
  onSign,
  onDecline,
  disabled,
}: {
  decision: "pending" | "signed" | "declined";
  locale: Locale;
  acknowledge?: boolean;
  onSign: () => void;
  onDecline: () => void;
  disabled?: boolean;
}) {
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={disabled}
        onClick={onSign}
        className={cx(
          "btn btn-sm border",
          decision === "signed"
            ? "border-emerald-300 bg-emerald-50 text-emerald-800"
            : "border-line-strong bg-surface text-ink hover:bg-soft"
        )}
      >
        {decision === "signed" ? (
          <>
            <Check className="h-3.5 w-3.5" />{" "}
            {acknowledge ? t("Acknowledged", "Acuse registrado") : t("Signed", "Firmado")}
          </>
        ) : acknowledge ? (
          t("Acknowledge receipt", "Acusar recibo")
        ) : (
          t("Sign", "Firmar")
        )}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onDecline}
        className={cx(
          "btn btn-sm border",
          decision === "declined"
            ? "border-rose-300 bg-rose-50 text-rose-700"
            : "border-line bg-surface text-muted hover:bg-soft hover:text-ink"
        )}
      >
        {decision === "declined" ? (
          <>
            <X className="h-3.5 w-3.5" /> {t("Declined", "Rechazado")}
          </>
        ) : (
          t("Decline", "Rechazar")
        )}
      </button>
    </div>
  );
}

function ConsentsStep({ session }: { session: IntakeSession }) {
  const submitConsentsStep = useApp((s) => s.submitConsentsStep);
  const consentRules = useApp((s) => s.consentRules);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const [decisions, setDecisions] = useState<Record<ConsentId, "signed" | "declined" | "pending">>(
    () =>
      Object.fromEntries(
        CONSENT_DEFS.map((d) => [
          d.id,
          (session.consents.find((c) => c.id === d.id)?.decision ?? "pending") as
            | "signed"
            | "declined"
            | "pending",
        ])
      ) as Record<ConsentId, "signed" | "declined" | "pending">
  );
  const [interpreter, setInterpreter] = useState(false);

  const previewRecords: ConsentRecord[] = CONSENT_DEFS.map((d) => ({
    id: d.id,
    decision: decisions[d.id],
    version: d.version,
    locale,
  }));
  const gate = computeGate(previewRecords, consentRules, { interpreterNeeded: interpreter });
  const pendingRequired = CONSENT_DEFS.filter(
    (d) => consentRules[d.id] && decisions[d.id] === "pending"
  );
  const declinedRequired = CONSENT_DEFS.filter(
    (d) => consentRules[d.id] && decisions[d.id] === "declined"
  );

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TrackChip track="T4" />
        <Chip
          className={
            gate.gate === "G0"
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : "bg-rose-50 text-rose-700 ring-rose-200"
          }
        >
          {gate.gate} · {gate.gate === "G0" ? t("open", "abierta") : t("closed", "cerrada")}
        </Chip>
        <Chip className="bg-white text-muted ring-line">
          {t("One card per document", "Una tarjeta por documento")}
        </Chip>
      </div>
      <h2 className="text-[20px] font-semibold leading-snug text-ink sm:text-[22px]">
        {t("Consents and privacy", "Consentimientos y privacidad")}
      </h2>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        {t(
          "Each document is its own decision with its own version, language and signature. The privacy-practices acknowledgment is not consent to treatment.",
          "Cada documento es una decisión separada con su propia versión, idioma y firma. El acuse del aviso de privacidad no es consentimiento para el tratamiento."
        )}
      </p>

      <div className="mt-4 space-y-3">
        {CONSENT_DEFS.filter((def) => !def.clinicianOnly).map((def) => {
          const d = decisions[def.id];
          const required = consentRules[def.id];
          return (
            <div
              key={def.id}
              className={cx(
                "rounded-xl border p-4 transition-colors",
                d === "signed"
                  ? "border-emerald-200 bg-emerald-50/40"
                  : d === "declined" && required
                    ? "border-rose-200 bg-rose-50/40"
                    : "border-line bg-surface"
              )}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-semibold text-ink">{def.title[locale]}</span>
                    <Chip
                      className={
                        required
                          ? "bg-amber-50 text-amber-800 ring-amber-200"
                          : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {required ? t("Required", "Requerido") : t("Optional", "Opcional")}
                    </Chip>
                    <Chip className="bg-white text-muted ring-line">
                      {def.version} · {locale.toUpperCase()}
                    </Chip>
                  </div>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{def.purpose[locale]}</p>
                </div>
                <ConsentDecisionButtons
                  decision={d}
                  locale={locale}
                  acknowledge={def.id === "npp_ack"}
                  onSign={() => setDecisions((p) => ({ ...p, [def.id]: p[def.id] === "signed" ? "pending" : "signed" }))}
                  onDecline={() => setDecisions((p) => ({ ...p, [def.id]: p[def.id] === "declined" ? "pending" : "declined" }))}
                />
              </div>
              {def.id === "npp_ack" && (
                <p className="mt-2 text-[11.5px] leading-snug text-faint">
                  {t(
                    "“You received our privacy notice” — a separate acknowledgment, not consent to treat.",
                    "«Recibió nuestro aviso de privacidad»: un acuse separado, no consentimiento para tratamiento."
                  )}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-soft/40 p-4">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-brand-600"
          checked={interpreter}
          onChange={(e) => setInterpreter(e.target.checked)}
        />
        <span>
          <span className="block text-[13.5px] font-semibold text-ink">
            {t(
              "I need an interpreter or another accessible format for these explanations",
              "Necesito un intérprete u otro formato accesible para estas explicaciones"
            )}
          </span>
          <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
            {t(
              "We won't continue automatically or machine-translate consent text — the session routes to interpreter services with your context.",
              "No continuaremos automáticamente ni traduciremos el consentimiento con máquinas: la sesión se envía al servicio de intérpretes con su contexto."
            )}
          </span>
        </span>
      </label>

      <p className="mt-3 text-[11.5px] leading-snug text-faint">
        {t(
          "Informed consent for anesthesia or surgery is not a checkbox — it is routed to the clinician for confirmation in the pre-op flow.",
          "El consentimiento informado para anestesia o cirugía no es una casilla: se envía al clínico para su confirmación en el flujo preoperatorio."
        )}
      </p>

      <div className="mt-4">
        {gate.gate === "G0" ? (
          <Banner tone="good" icon={<ShieldCheck className="h-4 w-4" />}>
            {t(
              "Gate G0 is open: every required consent is signed and your language need is met.",
              "La compuerta G0 está abierta: cada consentimiento requerido está firmado y su necesidad de idioma está cubierta."
            )}
          </Banner>
        ) : gate.reason === "language_unmet" ? (
          <Banner tone="warn" icon={<Languages className="h-4 w-4" />}>
            {t(
              "Gate G1: interpreter or accessible format requested — continuing routes this step to interpreter services instead of an automated consent.",
              "Compuerta G1: pidió intérprete o formato accesible; al continuar, este paso se envía al servicio de intérpretes en lugar de un consentimiento automático."
            )}
          </Banner>
        ) : declinedRequired.length > 0 ? (
          <Banner tone="bad" icon={<AlertTriangle className="h-4 w-4" />}>
            {t(
              `Gate G1 is closed: ${declinedRequired.map((d) => d.title[locale]).join(", ")} ${declinedRequired.length > 1 ? "were" : "was"} declined. Nothing will be written to your record — a staff member will explain what can happen next.`,
              `La compuerta G1 está cerrada: se rechazó ${declinedRequired.map((d) => d.title[locale]).join(", ")}. No se escribirá nada en su expediente; un miembro del personal le explicará qué puede pasar.`
            )}
          </Banner>
        ) : (
          <Banner tone="warn" icon={<CircleAlert className="h-4 w-4" />}>
            {t(
              `Still missing before the gate opens: ${pendingRequired.map((d) => d.title[locale]).join(", ")}.`,
              `Aún falta para abrir la compuerta: ${pendingRequired.map((d) => d.title[locale]).join(", ")}.`
            )}
          </Banner>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          className={gate.gate === "G0" ? "btn-primary" : "btn-secondary"}
          onClick={() => submitConsentsStep(session.id, decisions, interpreter)}
        >
          {gate.gate === "G0"
            ? t("Continue", "Continuar")
            : t("Continue (gate will block)", "Continuar (la compuerta bloqueará)")}
          <ArrowRight className="h-4 w-4" />
        </button>
        <span className="text-[11.5px] text-faint">
          {t(
            "Each decision is audited with version, language and timestamp.",
            "Cada decisión queda auditada con versión, idioma y hora."
          )}
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Pre-op consent (informed consent routed to clinician)               */
/* ------------------------------------------------------------------ */

function PreopConsentStep({ session }: { session: IntakeSession }) {
  const submitPreopConsent = useApp((s) => s.submitPreopConsent);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const [interpreter, setInterpreter] = useState(false);
  const def = consentDef("informed_consent");
  const telehealthDef = consentDef("telehealth");

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TrackChip track="T4" />
        <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
          V0 → {t("clinician confirms (V4)", "el clínico confirma (V4)")}
        </Chip>
        <Chip className="bg-sky-50 text-sky-700 ring-sky-200">A2 → A3</Chip>
      </div>
      <h2 className="text-[20px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[22px]">
        {t("Informed consent — routed to your clinician", "Consentimiento informado — enviado a su clínico")}
      </h2>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        {t(
          "Informed consent for anesthesia and surgery is not a checkbox in this session. Your pre-op answers and this consent item go to your clinician, who reviews and confirms it with you before anything is written to your record.",
          "El consentimiento informado para anestesia y cirugía no es una casilla en esta sesión. Sus respuestas preoperatorias y este consentimiento se envían a su clínico, quien lo revisa y confirma con usted antes de escribir algo en su expediente."
        )}
      </p>

      <div className="mt-4 rounded-xl border border-line bg-soft/40 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold text-ink">{def.title[locale]}</span>
          <Chip className="bg-white text-muted ring-line">
            {def.version} · {locale.toUpperCase()}
          </Chip>
          <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
            {t("Awaiting clinician confirmation", "Esperando confirmación del clínico")}
          </Chip>
        </div>
        <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted">{def.purpose[locale]}</p>
        <p className="mt-2 text-[11.5px] leading-snug text-faint">
          {t(
            "Automated flow does not capture informed consent as a patient checkbox — no signature is collected here.",
            "El flujo automático no captura el consentimiento informado como una casilla del paciente; aquí no se recoge firma."
          )}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-soft/30 px-4 py-3 text-[12px] text-muted">
        <span className="font-semibold text-ink">{telehealthDef.title[locale]}</span>
        <span>· {t("not needed for an in-person procedure", "no se necesita para un procedimiento en persona")}</span>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-soft/40 p-4">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-brand-600"
          checked={interpreter}
          onChange={(e) => setInterpreter(e.target.checked)}
        />
        <span>
          <span className="block text-[13.5px] font-semibold text-ink">
            {t(
              "I need an interpreter or another accessible format for these explanations",
              "Necesito un intérprete u otro formato accesible para estas explicaciones"
            )}
          </span>
          <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
            {t(
              "We won't continue automatically or machine-translate consent text — the session routes to interpreter services with your context and notes “interpreter needed”.",
              "No continuaremos automáticamente ni traduciremos el consentimiento con máquinas: la sesión se envía al servicio de intérpretes con su contexto y anota «intérprete necesario»."
            )}
          </span>
        </span>
      </label>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => submitPreopConsent(session.id, interpreter)}>
          {pt(locale, "continue")} <ArrowRight className="h-4 w-4" />
        </button>
        <span className="text-[11.5px] text-faint">
          {t(
            "Nothing is written to your record until the nurse and clinician confirm.",
            "Nada se escribe en su expediente hasta que la enfermera y el clínico confirmen."
          )}
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Pre-op telehealth consent step (telehealth variant)                 */
/* ------------------------------------------------------------------ */

function PreopTelehealthConsentStep({ session }: { session: IntakeSession }) {
  const submitPreopTelehealthConsent = useApp((s) => s.submitPreopTelehealthConsent);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const existing = session.consents.find((c) => c.id === "telehealth")?.decision ?? "pending";
  const [decision, setDecision] = useState<"signed" | "declined" | "pending">(
    existing === "signed" ? "signed" : existing === "declined" ? "declined" : "pending"
  );
  const [interpreter, setInterpreter] = useState(false);
  const def = consentDef("telehealth");

  const previewGate = interpreter
    ? "language_unmet"
    : decision === "declined"
      ? "consent_declined"
      : decision !== "signed"
        ? "consent_missing"
        : "open";

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TrackChip track="T4" />
        <Chip className="bg-amber-50 text-amber-800 ring-amber-200">
          {t("Required for a telehealth visit", "Requerido para una visita de telesalud")}
        </Chip>
        <Chip className="bg-sky-50 text-sky-700 ring-sky-200">A0 → A2</Chip>
      </div>
      <h2 className="text-[20px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[22px]">
        {t("Telehealth consent", "Consentimiento para telesalud")}
      </h2>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        {t(
          "A telehealth check-in needs your telehealth consent. If it is missing or declined, gate G1 stops the telehealth check-in and tells you what is needed — nothing is written to your record.",
          "El registro de telesalud necesita su consentimiento para telesalud. Si falta o se rechaza, la compuerta G1 detiene el registro de telesalud y le indica qué se necesita; nada se escribe en su expediente."
        )}
      </p>

      <div className="mt-4 rounded-xl border border-line bg-soft/40 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-semibold text-ink">{def.title[locale]}</span>
              <Chip className="bg-white text-muted ring-line">
                {def.version} · {locale.toUpperCase()}
              </Chip>
            </div>
            <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">{def.purpose[locale]}</p>
          </div>
          <ConsentDecisionButtons
            decision={decision}
            locale={locale}
            onSign={() => setDecision((p) => (p === "signed" ? "pending" : "signed"))}
            onDecline={() => setDecision((p) => (p === "declined" ? "pending" : "declined"))}
          />
        </div>
      </div>

      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-soft/40 p-4">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-brand-600"
          checked={interpreter}
          onChange={(e) => setInterpreter(e.target.checked)}
        />
        <span>
          <span className="block text-[13.5px] font-semibold text-ink">
            {t(
              "I need an interpreter or another accessible format for these explanations",
              "Necesito un intérprete u otro formato accesible para estas explicaciones"
            )}
          </span>
          <span className="mt-0.5 block text-[12px] leading-relaxed text-muted">
            {t(
              "We won't continue automatically or machine-translate consent text — the session routes to interpreter services with your context.",
              "No continuaremos automáticamente ni traduciremos el consentimiento con máquinas: la sesión se envía al servicio de intérpretes con su contexto."
            )}
          </span>
        </span>
      </label>

      <div className="mt-4">
        {previewGate === "open" ? (
          <Banner tone="good" icon={<ShieldCheck className="h-4 w-4" />}>
            {t(
              "Gate G0 is open: telehealth consent is signed and your language need is met.",
              "La compuerta G0 está abierta: el consentimiento para telesalud está firmado y su necesidad de idioma está cubierta."
            )}
          </Banner>
        ) : previewGate === "language_unmet" ? (
          <Banner tone="warn" icon={<Languages className="h-4 w-4" />}>
            {t(
              "Gate G1: interpreter or accessible format requested — continuing routes this step to interpreter services instead of an automated consent.",
              "Compuerta G1: pidió intérprete o formato accesible; al continuar, este paso se envía al servicio de intérpretes en lugar de un consentimiento automático."
            )}
          </Banner>
        ) : previewGate === "consent_declined" ? (
          <Banner tone="bad" icon={<AlertTriangle className="h-4 w-4" />}>
            {t(
              "Gate G1 will close: telehealth consent is declined. Continuing stops the telehealth check-in and opens an exception with compliance — sign it to continue.",
              "La compuerta G1 se cerrará: se rechazó el consentimiento para telesalud. Al continuar se detiene el registro de telesalud y se abre una excepción con cumplimiento; fírmelo para continuar."
            )}
          </Banner>
        ) : (
          <Banner tone="warn" icon={<CircleAlert className="h-4 w-4" />}>
            {t(
              "Telehealth consent is still missing. Sign it to continue; continuing without it stops the telehealth check-in.",
              "Aún falta el consentimiento para telesalud. Fírmelo para continuar; continuar sin él detiene el registro de telesalud."
            )}
          </Banner>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          className={previewGate === "open" ? "btn-primary" : "btn-secondary"}
          onClick={() => submitPreopTelehealthConsent(session.id, decision, interpreter)}
        >
          {previewGate === "open"
            ? pt(locale, "continue")
            : t("Continue (gate will block)", "Continuar (la compuerta bloqueará)")}
          <ArrowRight className="h-4 w-4" />
        </button>
        <span className="text-[11.5px] text-faint">
          {t(
            "Each decision is audited with version, language and timestamp.",
            "Cada decisión queda auditada con versión, idioma y hora."
          )}
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Review & submit                                                     */
/* ------------------------------------------------------------------ */

function labelForKey(key: string): string {
  if (key === "language") return "Language";
  if (key.startsWith("confirm.")) {
    const k = key.replace("confirm.", "");
    return `${FIELD_LABELS[k] ?? k} — on file`;
  }
  return FIELD_LABELS[key] ?? key;
}

function ReviewStep({ session }: { session: IntakeSession }) {
  const submitPatientReview = useApp((s) => s.submitPatientReview);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const scenario = session.scenario;
  const isClinical = scenario === "clinical";
  const isEstablished = scenario === "established";
  const isPreop = scenario === "preop";
  const preopMode = String(session.answers.preopMode?.value ?? "inperson");
  const preopTelehealth = isPreop && preopMode === "telehealth";

  const fieldKeys = session.order.filter((k) => k !== "language" && !k.startsWith("confirm."));
  const confirmKeys = session.order.filter((k) => k.startsWith("confirm."));
  const redFlag = session.flags.redFlag || (isClinical && detectRedFlag(session));
  const clinicalItems = isClinical ? session.clinical?.items ?? buildClinicalItems(session) : [];

  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {!isClinical && !isEstablished && !isPreop && <TrackChip track="T1" />}
        {isClinical && <TrackChip track="T2" />}
        {(isEstablished || isPreop) && <TrackChip track="T3" />}
        {isClinical ? (
          <Chip className="bg-violet-50 text-violet-700 ring-violet-200">V0 · {t("pending confirmation", "pendiente de confirmación")}</Chip>
        ) : isPreop && !preopTelehealth ? (
          <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
            V0 · {t("pending nurse + clinician confirmation", "pendiente de enfermería y clínico")}
          </Chip>
        ) : (
          <Chip className="bg-sky-50 text-sky-700 ring-sky-200">A2 → {t("stage for confirmation", "preparar para confirmación")}</Chip>
        )}
      </div>
      <h2 className="text-[20px] font-semibold leading-snug text-ink sm:text-[22px]">
        {isClinical
          ? t("Review and send to your care team", "Revise y envíe a su equipo de atención")
          : isEstablished
            ? t("Review your updates", "Revise sus actualizaciones")
            : isPreop
              ? preopTelehealth
                ? t("Review and submit your telehealth check-in", "Revise y envíe su registro de telesalud")
                : t("Review and submit your pre-op intake", "Revise y envíe su registro preoperatorio")
              : t("Review and submit", "Revise y envíe")}
      </h2>
      <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
        {isClinical
          ? t(
              "These answers are a pending-confirmation record, not a diagnosis or treatment advice. A nurse or clinician reviews and confirms each item before it becomes part of your medical record.",
              "Estas respuestas son un registro pendiente de confirmación, no un diagnóstico ni consejo de tratamiento. Una enfermera o un clínico revisa y confirma cada elemento antes de que forme parte de su expediente."
            )
          : isEstablished
            ? t(
                "Only the fields you changed or answered are staged. The rest stays as it is on file.",
                "Solo se preparan los campos que cambió o respondió. El resto queda como está en archivo."
              )
            : isPreop
              ? preopTelehealth
                ? t(
                    "When you submit, your telehealth check-in is staged for front-desk confirmation; nothing is written to your record until a staff member confirms.",
                    "Al enviar, su registro de telesalud queda preparado para la confirmación de recepción; nada se escribe en su expediente hasta que un miembro del personal lo confirme."
                  )
                : t(
                    "These answers are a pending-confirmation record. A nurse reviews and structures them, and a clinician confirms your informed consent and the record before anything is written to your chart.",
                    "Estas respuestas son un registro pendiente de confirmación. Una enfermera las revisa y organiza, y un clínico confirma su consentimiento informado y el registro antes de escribir algo en su expediente."
                  )
              : t(
                  "Check what we captured. When you submit, your answers are staged for front-desk confirmation; nothing is written to your record until a staff member confirms.",
                  "Revise lo que capturamos. Al enviar, sus respuestas quedan preparadas para la confirmación de recepción; nada se escribe en su expediente hasta que un miembro del personal lo confirme."
                )}
      </p>

      {isClinical ? (
        <>
          {redFlag && (
            <div className="mt-4">
              <Banner tone="warn" icon={<AlertTriangle className="h-4 w-4" />}>
                <strong className="font-semibold">
                  {t("Your care team will review these answers first.", "Su equipo de atención revisará estas respuestas primero.")}
                </strong>{" "}
                {t(
                  "Chest tightness that spreads or comes with shortness of breath is flagged for a nurse or clinician to look at before your visit. This is not a diagnosis or triage decision. If this feels like an emergency, call 911 now.",
                  "La opresión en el pecho que se corre o viene con falta de aire se marca para que una enfermera o un clínico la revise antes de su visita. Esto no es un diagnóstico ni una decisión de triaje. Si esto parece una emergencia, llame al 911 ahora."
                )}
              </Banner>
            </div>
          )}
          <div className="mt-4 space-y-2">
            {clinicalItems.map((it) => (
              <div
                key={it.key}
                className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-[11.5px] font-semibold uppercase tracking-wide text-faint">{it.label}</div>
                  <div className="mt-0.5 text-[13.5px] leading-relaxed text-ink">{it.value}</div>
                </div>
                <VerifyChip verify={it.verify} label={false} />
              </div>
            ))}
          </div>
        </>
      ) : (
        <>
          {!isEstablished && session.eligibility && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[13px] text-emerald-900">
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span className="font-semibold">
                {session.eligibility.payer} · {eligibilityLabel(session.eligibility.status)} · code {session.eligibility.code}
              </span>
              <span className="text-emerald-800/80">
                {t("for", "para")} {session.eligibility.serviceDate} · {t("member ID", "member ID")} {session.eligibility.memberId}
              </span>
            </div>
          )}
          {isEstablished && session.eligibility && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[13px] text-emerald-900">
              <BadgeCheck className="h-4 w-4 shrink-0" />
              <span className="font-semibold">
                {t("Coverage on file:", "Cobertura en archivo:")} {session.eligibility.payer} · {eligibilityLabel(session.eligibility.status)}
              </span>
            </div>
          )}
          {confirmKeys.length > 0 && (
            <div className="mt-4 space-y-1.5">
              {confirmKeys.map((k) => {
                const a = session.answers[k];
                const changed = a.value === "change";
                return (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-soft/40 px-3.5 py-2.5 text-[13px]"
                  >
                    <span className="text-muted">{labelForKey(k)}</span>
                    <Chip
                      className={
                        changed
                          ? "bg-sky-50 text-sky-700 ring-sky-200"
                          : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      }
                    >
                      {changed ? t("Changed → updated below", "Cambió → actualizado abajo") : t("Confirmed on file", "Confirmado en archivo")}
                    </Chip>
                  </div>
                );
              })}
            </div>
          )}
          <div className="mt-4 space-y-2">
            {fieldKeys.map((k) => {
              const a = session.answers[k];
              if (!a) return null;
              return (
                <div
                  key={k}
                  className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold uppercase tracking-wide text-faint">
                      {labelForKey(k)}
                    </div>
                    <div className="mt-0.5 text-[13.5px] leading-relaxed text-ink">{a.display}</div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {a.locale === "es" && <Chip className="bg-soft text-muted ring-line">ES</Chip>}
                    <VerifyChip verify={a.verify} label={false} />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {!isClinical && (!isEstablished || isPreop) && (
        <div className="mt-4 rounded-xl border border-line bg-soft/40 p-4">
          <div className="label mb-2">{t("Consents recorded separately", "Consentimientos registrados por separado")}</div>
          <div className="space-y-1.5">
            {session.consents.map((c) => {
              const def = consentDef(c.id);
              return (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-ink">{def.title[locale]}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-faint">
                      {c.version} · {c.locale.toUpperCase()}
                    </span>
                    <Chip
                      className={
                        c.decision === "signed"
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : c.decision === "declined"
                            ? "bg-rose-50 text-rose-700 ring-rose-200"
                            : def.clinicianOnly
                              ? "bg-violet-50 text-violet-700 ring-violet-200"
                              : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {c.decision === "signed"
                        ? def.clinicianOnly
                          ? t("Confirmed by clinician", "Confirmado por el clínico")
                          : t("Signed", "Firmado")
                        : c.decision === "declined"
                          ? t("Declined", "Rechazado")
                          : def.clinicianOnly
                            ? t("Routed to clinician", "Enviado al clínico")
                            : isPreop
                              ? t("Pending", "Pendiente")
                              : t("Not required", "No requerido")}
                    </Chip>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => submitPatientReview(session.id)}>
          {isClinical
            ? t("Send to care team", "Enviar al equipo de atención")
            : isEstablished
              ? t("Submit updates", "Enviar actualizaciones")
              : isPreop
                ? preopTelehealth
                  ? t("Submit telehealth check-in", "Enviar registro de telesalud")
                  : t("Submit pre-op intake", "Enviar registro preoperatorio")
                : t("Submit intake", "Enviar admisión")}
          <ArrowRight className="h-4 w-4" />
        </button>
        <span className="text-[11.5px] text-faint">
          {isClinical
            ? t("Routed to the rooming queue as pending — never auto-triaged.", "Enviado a la cola de sala como pendiente, nunca clasificado automáticamente.")
            : isPreop && !preopTelehealth
              ? t("Sent to nurse review; the clinician confirms your informed consent before write-back.", "Enviado a revisión de enfermería; el clínico confirma su consentimiento informado antes de escribir.")
              : t("Staged first; a staff member confirms before write-back.", "Se prepara primero; un miembro del personal confirma antes de escribir.")}
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Terminal states                                                     */
/* ------------------------------------------------------------------ */

function TerminalState({ session }: { session: IntakeSession }) {
  const togglePause = useApp((s) => s.togglePause);
  const restartDemoSession = useApp((s) => s.restartDemoSession);
  const reopenPreopConsent = useApp((s) => s.reopenPreopConsent);
  const openAgent = useApp((s) => s.openAgent);
  const setScreen = useApp((s) => s.setScreen);
  const exceptions = useApp((s) => s.exceptions);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const openEx = exceptions.filter(
    (e) => e.sessionId === session.id && e.status === "open"
  );
  const lastEx = openEx[0];

  let icon = <Hourglass className="h-6 w-6" />;
  let iconCls = "bg-brand-50 text-brand-700";
  let title = "";
  let body: React.ReactNode = null;
  let actions: React.ReactNode = null;
  let details: React.ReactNode = null;

  if (session.status === "paused") {
    icon = <Pause className="h-6 w-6" />;
    iconCls = "bg-amber-50 text-amber-700";
    title = pt(locale, "pausedTitle");
    body = pt(locale, "pausedBody");
    actions = (
      <>
        <button className="btn-primary" onClick={() => togglePause(session.id)}>
          <Play className="h-4 w-4" /> {pt(locale, "resume")}
        </button>
        <button className="btn-secondary" onClick={() => restartDemoSession(session.scenario)}>
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
      </>
    );
  } else if (session.status === "handoff") {
    const interpreter =
      session.flags.interpreterNeeded || session.gateReason === "language_unmet";
    const elig = session.eligibility;
    icon = interpreter ? <Languages className="h-6 w-6" /> : <Hand className="h-6 w-6" />;
    iconCls = "bg-orange-50 text-orange-700";
    if (interpreter) {
      title = t("Interpreter services are joining", "El servicio de intérpretes se está uniendo");
      body = t(
        "We paused the automated questions. A qualified interpreter will continue in your language — consent and clinical text are never machine-translated. Your context, answers and language travel with the handoff.",
        "Pausamos las preguntas automáticas. Un intérprete calificado continuará en su idioma; el consentimiento y el texto clínico nunca se traducen automáticamente. Su contexto, respuestas e idioma viajan con la transferencia."
      );
    } else if (session.flags.identityMismatch || openEx[0]?.reason === "ID-AMBIGUOUS") {
      title = t("Let's confirm it's really you", "Confirmemos que realmente es usted");
      body = t(
        "Thanks for telling us. We stopped and routed this session to the front desk to re-confirm your identity — nothing was changed or written to your record.",
        "Gracias por decírnoslo. Detuvimos la sesión y la enviamos a recepción para volver a confirmar su identidad; no se cambió ni escribió nada en su expediente."
      );
    } else if (elig?.status === "inactive") {
      title = t("We need a quick hand with your plan", "Necesitamos ayuda con su plan");
      body = t(
        `Your plan is not active for ${elig.serviceDate} (271 response code ${elig.code}). This is not a denial. A bilingual registrar will review your plan and member ID with you and re-run the check — nothing is written to your record until a person confirms it.`,
        `Su plan no está activo para ${elig.serviceDate} (código de respuesta 271: ${elig.code}). Esto no es un rechazo. Un registrador bilingüe revisará su plan y member ID con usted y repetirá la verificación; nada se escribe en su expediente hasta que una persona lo confirme.`
      );
    } else {
      title = t("We couldn't verify coverage in time", "No pudimos verificar la cobertura a tiempo");
      body = t(
        "The eligibility service didn't respond, so we stopped instead of guessing. This is a failure, not a coverage answer. A billing specialist will retry the check with your member ID — nothing is written to your record until a person confirms it.",
        "El servicio de elegibilidad no respondió, así que nos detuvimos en lugar de suponer. Es una falla, no una respuesta de cobertura. Un especialista de facturación volverá a intentarlo con su member ID; nada se escribe en su expediente hasta que una persona lo confirme."
      );
    }
    details = (
      <div className="grid gap-2 rounded-xl border border-line bg-soft/40 p-4 text-[12.5px] sm:grid-cols-2">
        <div>
          <div className="label">{t("Language", "Idioma")}</div>
          <div className="mt-0.5 font-medium text-ink">{locale === "es" ? "Español" : "English"}</div>
        </div>
        <div>
          <div className="label">{t("Answers captured", "Respuestas capturadas")}</div>
          <div className="mt-0.5 font-medium text-ink">
            {session.order.filter((k) => k !== "language").length} {t("fields travel with you", "campos viajan con usted")}
          </div>
        </div>
        <div>
          <div className="label">271 {t("response", "respuesta")}</div>
          <div className="mt-0.5 font-medium text-ink">
            {elig ? `${eligibilityLabel(elig.status)} · code ${elig.code}` : t("none yet", "aún ninguna")}
          </div>
        </div>
        <div>
          <div className="label">{t("Exception", "Excepción")}</div>
          <div className="mt-0.5 font-medium text-ink">
            {lastEx ? `${lastEx.id} · ${lastEx.owner}` : "—"}
          </div>
        </div>
      </div>
    );
    actions = (
      <>
        <button className="btn-primary" onClick={() => openAgent(session.id)}>
          <UserRound className="h-4 w-4" /> {t("Continue as staff (takeover)", "Continuar como personal (tomar control)")}
        </button>
        <button className="btn-secondary" onClick={() => restartDemoSession(session.scenario)}>
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
      </>
    );
  } else if (session.status === "blocked") {
    icon = <X className="h-6 w-6" />;
    iconCls = "bg-rose-50 text-rose-700";
    title = t("We stopped before writing anything", "Nos detuvimos antes de escribir nada");
    const reason = session.gateReason;
    body =
      reason === "consent_declined"
        ? t(
            "A required consent was declined, so gate G1 closed. Nothing was written to your record or sent to billing. A compliance specialist will explain what can happen next.",
            "Se rechazó un consentimiento requerido, así que se cerró la compuerta G1. No se escribió nada en su expediente ni se envió a facturación. Un especialista de cumplimiento le explicará qué puede pasar."
          )
        : reason === "language_unmet"
          ? t(
              "You asked for an interpreter or another accessible format, so gate G1 closed and the session was routed to interpreter services. Nothing was written to your record.",
              "Pidió un intérprete u otro formato accesible, así que se cerró la compuerta G1 y la sesión se envió al servicio de intérpretes. No se escribió nada en su expediente."
            )
          : t(
              "A required consent is still missing, so gate G1 closed. Nothing was written to your record. A staff member can help complete the missing item in your language.",
              "Aún falta un consentimiento requerido, así que se cerró la compuerta G1. No se escribió nada en su expediente. Un miembro del personal puede ayudarle a completar lo que falta en su idioma."
            );
    details = lastEx ? (
      <div className="rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-3 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip className="bg-white text-rose-700 ring-rose-200">{lastEx.reason}</Chip>
          <span className="font-semibold text-ink">{lastEx.id}</span>
          <span className="text-muted">· {lastEx.owner}</span>
        </div>
        <p className="mt-1.5 leading-relaxed text-rose-900">{lastEx.detail}</p>
      </div>
    ) : null;
    actions = (
      <>
        {session.scenario === "preop" &&
          (session.gateReason === "consent_declined" || session.gateReason === "consent_missing") && (
            <button className="btn-primary" onClick={() => reopenPreopConsent(session.id)}>
              <RotateCcw className="h-3.5 w-3.5" /> {t("Review telehealth consent", "Revisar consentimiento de telesalud")}
            </button>
          )}
        <button
          className={
            session.scenario === "preop" &&
            (session.gateReason === "consent_declined" || session.gateReason === "consent_missing")
              ? "btn-secondary"
              : "btn-primary"
          }
          onClick={() => restartDemoSession(session.scenario)}
        >
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
        <button className="btn-secondary" onClick={() => setScreen("exceptions")}>
          {t("View exception queue", "Ver cola de excepciones")}
        </button>
      </>
    );
  } else if (session.status === "pending_review") {
    const isPreop = session.scenario === "preop";
    icon = <Stethoscope className="h-6 w-6" />;
    iconCls = "bg-violet-50 text-violet-700";
    title = isPreop
      ? t("Sent for nurse review", "Enviado para revisión de enfermería")
      : t("Sent for clinical review", "Enviado para revisión clínica");
    body = isPreop
      ? t(
          "Your pre-op answers are stored as a pending-confirmation record. A nurse will review and structure them, and a clinician will confirm your informed consent and the record before anything is written to your chart.",
          "Sus respuestas preoperatorias se guardan como un registro pendiente de confirmación. Una enfermera las revisará y organizará, y un clínico confirmará su consentimiento informado y el registro antes de escribir algo en su expediente."
        )
      : t(
          "Your answers are stored as a pending-confirmation record — not a diagnosis, not a treatment recommendation, and not a clinical fact yet. A nurse or clinician reviews and confirms each item before it becomes part of your medical record. Red-flag answers are already surfaced to the clinical queue for a person to review.",
          "Sus respuestas se guardan como un registro pendiente de confirmación: no es un diagnóstico, ni una recomendación de tratamiento, ni un hecho clínico todavía. Una enfermera o un clínico revisa y confirma cada elemento antes de que forme parte de su expediente. Las respuestas de alerta ya se muestran a la cola clínica para que una persona las revise."
        );
    details = (
      <div className="rounded-xl border border-line bg-soft/40 p-4 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <TrackChip track={isPreop ? "T3" : "T2"} />
          <VerifyChip verify="V0" />
          <Chip className="bg-amber-50 text-amber-800 ring-amber-200">A0 · {t("capture & show", "capturar y mostrar")}</Chip>
          {isPreop && (
            <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
              {t("Informed consent · routed to clinician", "Consentimiento informado · enviado al clínico")}
            </Chip>
          )}
          {session.flags.redFlag && (
            <Chip className="bg-orange-50 text-orange-800 ring-orange-200">
              {t("Flagged for human review — not triaged", "Marcado para revisión humana, sin triaje")}
            </Chip>
          )}
        </div>
        <p className="mt-2 leading-relaxed text-muted">
          {isPreop
            ? t(
                "Next: a nurse structures the pre-op record, then a clinician confirms the record and your informed consent. Nothing is captured as a checkbox.",
                "Siguiente: una enfermera organiza el registro preoperatorio y luego un clínico confirma el registro y su consentimiento informado. Nada se captura como una casilla."
              )
            : t(
                "Next: a nurse or clinician reviews the record in the rooming queue. Confirm or edit to turn items into a clinical fact.",
                "Siguiente: una enfermera o un clínico revisa el registro en la cola de sala. Confirme o edite para convertirlos en un hecho clínico."
              )}
        </p>
      </div>
    );
    actions = (
      <>
        <button className="btn-primary" onClick={() => openAgent(session.id)}>
          <UserRound className="h-4 w-4" />{" "}
          {isPreop
            ? t("Open pre-op review (staff view)", "Abrir revisión preoperatoria (vista del personal)")
            : t("Open clinical review (staff view)", "Abrir revisión clínica (vista del personal)")}
        </button>
        <button className="btn-secondary" onClick={() => restartDemoSession(session.scenario)}>
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
      </>
    );
  } else if (session.status === "staged") {
    icon = <ClipboardIcon />;
    iconCls = "bg-sky-50 text-sky-700";
    const isClinical = session.scenario === "clinical";
    const isPreop = session.scenario === "preop";
    title = isClinical
      ? t("Confirmed by your clinician", "Confirmado por su clínico")
      : isPreop
        ? t("Staged — front desk will confirm next", "Preparado: recepción confirmará a continuación")
        : t("Submitted — front desk will confirm next", "Enviado: recepción confirmará a continuación");
    body = isClinical
      ? t(
          "Your clinician confirmed the clinical record. It is ready to be written to your chart with an audit ID. The rooming queue and clinical prep will be notified when it is written.",
          "Su clínico confirmó el registro clínico. Está listo para escribirse en su expediente con un ID de auditoría. La cola de sala y la preparación clínica se notificarán cuando se escriba."
        )
      : isPreop
        ? t(
            "Your pre-op answers are staged and waiting for a staff member to confirm. Nothing is final yet — the front desk confirms, then the fields are written to your record with an audit ID and the pre-op and front-desk queues are notified.",
            "Sus respuestas preoperatorias están preparadas y esperando la confirmación de un miembro del personal. Aún nada es definitivo: recepción confirma, luego los campos se escriben en su expediente con un ID de auditoría y se notifica a las colas preoperatoria y de recepción."
          )
        : t(
            "Your answers are staged and waiting for a staff member to confirm. Nothing is final yet — the front desk reviews and confirms, then the fields are written to your record with an audit ID and the billing, rooming and front-desk queues are notified.",
            "Sus respuestas están preparadas y esperando la confirmación de un miembro del personal. Aún nada es definitivo: recepción revisa y confirma, luego los campos se escriben en su expediente con un ID de auditoría y se notifica a facturación, sala y recepción."
          );
    details = session.writeBack ? (
      <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <Chip className="bg-white text-sky-700 ring-sky-200">
            {session.writeBack.status === "staged" ? "Staged" : session.writeBack.status}
          </Chip>
          <span className="font-mono text-[12px] font-semibold text-ink">{session.writeBack.auditId}</span>
          <span className="text-muted">
            · {session.writeBack.fields.length} {t("fields staged", "campos preparados")}
          </span>
        </div>
        <p className="mt-2 leading-relaxed text-muted">
          {t(
            "Reference this ID if you call. A staff member can confirm it in the agent workspace.",
            "Mencione este ID si llama. Un miembro del personal puede confirmarlo en el espacio de trabajo."
          )}
        </p>
      </div>
    ) : null;
    actions = (
      <>
        <button className="btn-primary" onClick={() => openAgent(session.id)}>
          <UserRound className="h-4 w-4" /> {t("Confirm as staff", "Confirmar como personal")}
        </button>
        <button className="btn-secondary" onClick={() => restartDemoSession(session.scenario)}>
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
      </>
    );
  } else if (session.status === "written") {
    icon = <CheckCircle2 className="h-6 w-6" />;
    iconCls = "bg-emerald-50 text-emerald-700";
    title = t("You're all set", "Todo listo");
    body = t(
      "Your intake was confirmed and written to your record with an audit ID. The queues that needed your answers were notified — you don't need to repeat any of it.",
      "Su admisión fue confirmada y escrita en su expediente con un ID de auditoría. Se notificaron las colas que necesitaban sus respuestas; no necesita repetir nada."
    );
    details = session.writeBack ? (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-[12.5px]">
        <div className="flex flex-wrap items-center gap-2">
          <BadgeCheck className="h-4 w-4 text-emerald-700" />
          <span className="font-mono text-[12px] font-semibold text-ink">{session.writeBack.auditId}</span>
          <span className="text-muted">
            · {session.writeBack.fields.length} {t("fields written", "campos escritos")}
          </span>
        </div>
        {session.writeBack.triggers.length > 0 && (
          <ul className="mt-2 space-y-1 text-muted">
            {session.writeBack.triggers.map((tr) => (
              <li key={tr} className="flex items-start gap-1.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" /> {tr}
              </li>
            ))}
          </ul>
        )}
      </div>
    ) : null;
    actions = (
      <>
        <button className="btn-primary" onClick={() => restartDemoSession(session.scenario)}>
          <RotateCcw className="h-3.5 w-3.5" /> {t("Start over", "Empezar de nuevo")}
        </button>
        <button className="btn-secondary" onClick={() => setScreen("board")}>
          {t("View downstream status board", "Ver tablero de estado posterior")}
        </button>
      </>
    );
  }

  return (
    <Card>
      <div className="flex items-start gap-4">
        <div className={cx("flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl", iconCls)}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[21px] font-semibold leading-snug text-ink">{title}</h2>
          <div className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">{body}</div>
        </div>
      </div>
      {details && <div className="mt-4">{details}</div>}
      <div className="mt-5 flex flex-wrap gap-2.5">{actions}</div>
      {session.status !== "paused" && openEx.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2 text-[11.5px] text-muted">
          <span>{t("Open exceptions:", "Excepciones abiertas:")}</span>
          {openEx.map((e) => (
            <span key={e.id} className="rounded-md bg-soft px-1.5 py-0.5 font-medium text-ink">
              {e.id} · {e.reason}
            </span>
          ))}
        </div>
      )}
    </Card>
  );
}

function ClipboardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
      <rect x="8" y="2.5" width="8" height="4" rx="1" />
      <path d="M16 4.5h2a2 2 0 0 1 2 2V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2" />
      <path d="M9 12h6M9 16h4" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Side panels: collected so far, what we know, safety                 */
/* ------------------------------------------------------------------ */

function answerLabel(key: string, locale: Locale): string {
  if (key === "language") return locale === "es" ? "Idioma" : "Language";
  if (key.startsWith("confirm.")) {
    const k = key.replace("confirm.", "");
    const base = FIELD_LABELS[k] ?? k;
    return locale === "es" ? `${base} · en archivo` : `${base} · on file`;
  }
  return FIELD_LABELS[key] ?? key;
}

function SidePanels({ session }: { session: IntakeSession }) {
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const step = getStep(session.stepId);
  const entries = session.order
    .map((k) => session.answers[k])
    .filter(Boolean);
  const remaining = remainingSteps(session, session.stepId);
  const answerableRemaining = remaining.filter((id) => {
    const st = ALL_STEPS[id];
    return (
      st &&
      st.fieldKey &&
      !id.startsWith("confirm") &&
      !["consents", "review", "clinicalReview", "estReview", "eligibility", "intro"].includes(id)
    );
  }).length;

  const nextId = remaining.length > 1 ? remaining[1] : null;
  const nextStep = nextId ? ALL_STEPS[nextId] : null;
  const nextPreview = nextStep
    ? nextStep.kind === "conversation"
      ? t("a question in your own words", "una pregunta con sus propias palabras")
      : nextStep.kind === "consent"
        ? t("separate consent cards", "tarjetas de consentimiento separadas")
        : nextStep.kind === "review" || nextStep.kind === "info"
          ? t("review and submit", "revisar y enviar")
          : nextStep.kind === "confirm"
              ? t("confirming what's on file", "confirmar lo que está en archivo")
              : t("a short form card", "una tarjeta de formulario breve")
    : null;

  return (
    <aside className="space-y-4">
      {session.onFile && (
        <div className="card p-4">
          <div className="label mb-2 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-brand-600" /> {pt(locale, "whatWeKnow")}
          </div>
          <div className="space-y-2 text-[12.5px] leading-snug text-ink">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              <span>{session.onFile.address}</span>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              <span>{session.onFile.phone}</span>
            </div>
            <div className="flex items-start gap-2">
              <Pill className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              <span>{session.onFile.pharmacy}</span>
            </div>
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" />
              <span>{session.onFile.insurance}</span>
            </div>
          </div>
          <p className="mt-2.5 text-[11.5px] leading-snug text-faint">{pt(locale, "whatWeKnowBody")}</p>
        </div>
      )}

      <div className="card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="label flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand-600" /> {pt(locale, "collected")}
          </div>
          <span className="text-[11.5px] font-medium text-muted">
            {entries.filter((e) => e.key !== "language").length}
            {answerableRemaining > 0 && (
              <span className="text-faint"> · {answerableRemaining} {pt(locale, "missing")}</span>
            )}
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="text-[12.5px] leading-relaxed text-muted">{pt(locale, "nothingYet")}</p>
        ) : (
          <div className="scroll-thin max-h-[360px] space-y-2 overflow-y-auto pr-0.5">
            {entries.map((a) => {
              const isConfirm = a.key.startsWith("confirm.");
              return (
                <div key={a.key} className="rise rounded-xl border border-line bg-soft/35 px-3 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-faint">
                      {answerLabel(a.key, locale)}
                    </span>
                    {a.locale === "es" && (
                      <span className="rounded bg-white px-1 text-[9.5px] font-bold text-muted ring-1 ring-line">ES</span>
                    )}
                    <span className="ml-auto flex items-center gap-1">
                      {a.track && <TrackChip track={a.track} short />}
                      {isConfirm ? (
                        <Chip className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                          {a.value === "change" ? t("change", "cambiar") : t("confirmed", "confirmado")}
                        </Chip>
                      ) : (
                        <VerifyChip verify={a.verify} label={false} />
                      )}
                    </span>
                  </div>
                  <div className="mt-1 break-words text-[12.5px] leading-snug text-ink">{a.display}</div>
                </div>
              );
            })}
          </div>
        )}

        {nextPreview && step && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand-50/70 px-2.5 py-2 text-[11.5px] text-brand-800">
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            <span>
              <span className="font-semibold">{pt(locale, "nextUp")}:</span> {nextPreview}
            </span>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-soft/50 p-4">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <div className="text-[11.5px] leading-relaxed text-muted">
            {t(
              "Every answer keeps its source, track, language and verification state. IntakeMe does not diagnose or recommend treatment, and nothing is written to your record without the required confirmation.",
              "Cada respuesta conserva su origen, vía, idioma y estado de verificación. IntakeMe no diagnostica ni recomienda tratamiento, y nada se escribe en su expediente sin la confirmación requerida."
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
