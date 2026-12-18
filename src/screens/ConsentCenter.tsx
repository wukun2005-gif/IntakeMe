import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Globe2,
  Languages,
  RotateCcw,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { useApp } from "../store";
import { DEMO_IDS } from "../seed";
import type { ConsentId, IntakeSession } from "../types";
import { CONSENT_DEFS, consentDef } from "../rules";
import { fmtClock } from "../engine";
import {
  Banner,
  Card,
  Chip,
  GateChip,
  PageHeader,
  StatusChip,
  TrackChip,
  cx,
} from "../components/ui";
import type { Locale } from "../types";

export default function ConsentCenter() {
  const sessions = useApp((s) => s.sessions);
  const session = sessions.find((s) => s.id === DEMO_IDS.consent);
  const restartDemoSession = useApp((s) => s.restartDemoSession);
  const setScreen = useApp((s) => s.setScreen);
  const openAgent = useApp((s) => s.openAgent);
  const openPatientDemo = useApp((s) => s.openPatientDemo);

  if (!session) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Patient-facing · prototype"
        title="Patient summary & consent center"
        subtitle="A read-only summary of what is collected plus separate consent cards — each with its own purpose, version, language, signature state and gate. The privacy-practices acknowledgment is never treated as consent to treat."
        actions={
          <>
            <button className="btn-secondary btn-sm" onClick={() => openPatientDemo("new-patient")}>
              Patient intake session
            </button>
            <button
              className="btn-secondary btn-sm"
              onClick={() => restartDemoSession("consent")}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Restart demo
            </button>
          </>
        }
      />

      <ConsentBody
        session={session}
        onRules={() => setScreen("rules")}
        onAgent={() => openAgent(session.id)}
      />
    </div>
  );
}

function ConsentBody({
  session,
  onRules,
  onAgent,
}: {
  session: IntakeSession;
  onRules: () => void;
  onAgent: () => void;
}) {
  const setPatientLocale = useApp((s) => s.setPatientLocale);
  const setConsentDecision = useApp((s) => s.setConsentDecision);
  const setConsentInterpreter = useApp((s) => s.setConsentInterpreter);
  const submitConsentRecord = useApp((s) => s.submitConsentRecord);
  const consentRules = useApp((s) => s.consentRules);
  const audit = useApp((s) => s.sessions.find((x) => x.id === session.id)?.audit ?? []);
  const locale = session.locale;
  const t = (en: string, es: string) => (locale === "es" ? es : en);
  const locked = session.status === "written";
  const staged = session.status === "staged";

  const requiredItems = CONSENT_DEFS.filter((d) => consentRules[d.id]);
  const pendingRequired = requiredItems.filter(
    (d) => session.consents.find((c) => c.id === d.id)?.decision === "pending"
  );
  const declinedRequired = requiredItems.filter(
    (d) => session.consents.find((c) => c.id === d.id)?.decision === "declined"
  );

  const sortedDefs = [...CONSENT_DEFS].sort((a, b) => {
    const rank = (id: ConsentId) => {
      const d = session.consents.find((c) => c.id === id)?.decision ?? "pending";
      if (consentRules[id] && d === "pending") return 0;
      if (consentRules[id] && d === "declined") return 1;
      if (d === "signed") return 2;
      return 3;
    };
    return rank(a.id) - rank(b.id);
  });

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        {/* Session header */}
        <div className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line bg-gradient-to-r from-brand-50/80 via-surface to-surface px-5 py-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-[13px] font-bold text-white">
              {session.patientName
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <div className="text-[15px] font-semibold text-ink">{session.patientName}</div>
              <div className="text-[12px] text-muted">
                {t("Consent center", "Centro de consentimientos")} · {session.id} ·{" "}
                {t("Web link", "Enlace web")}
              </div>
            </div>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <GateChip gate={session.gate} />
              <StatusChip status={session.status} />
              <div className="flex items-center gap-1 rounded-xl border border-line bg-white p-1">
                <Globe2 className="ml-1.5 h-3.5 w-3.5 text-muted" />
                {(["en", "es"] as Locale[]).map((loc) => (
                  <button
                    key={loc}
                    data-demo={`consent.locale.${loc}`}
                    onClick={() => setPatientLocale(session.id, loc)}
                    disabled={locked}
                    className={cx(
                      "rounded-lg px-2 py-1 text-[11.5px] font-bold transition-colors",
                      locale === loc
                        ? "bg-brand-600 text-white"
                        : "text-muted hover:bg-soft hover:text-ink"
                    )}
                  >
                    {loc.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="px-5 py-4" data-demo="consent.gateBanner">
            {session.gate === "G0" ? (
              <Banner tone="good" icon={<ShieldCheck className="h-4 w-4" />}>
                <strong className="font-semibold">
                  {t("Gate G0 is open.", "La compuerta G0 está abierta.")}
                </strong>{" "}
                {t(
                  "Every required consent is signed and your language need is met. Signing does not write anything yet — the record is staged for compliance/front-desk confirmation before write-back.",
                  "Cada consentimiento requerido está firmado y su necesidad de idioma está cubierta. Firmar aún no escribe nada: el registro se prepara para la confirmación de cumplimiento/recepción antes de escribirse."
                )}
              </Banner>
            ) : session.gateReason === "language_unmet" ? (
              <Banner tone="warn" icon={<Languages className="h-4 w-4" />}>
                <strong className="font-semibold">
                  {t("Gate G1 is closed: interpreter or accessible format requested.", "La compuerta G1 está cerrada: se pidió intérprete o formato accesible.")}
                </strong>{" "}
                {t(
                  "All tracks are capped at A1. Nothing is written back or triggered; the session keeps its context in the interpreter queue.",
                  "Todas las vías están limitadas a A1. No se escribe ni se dispara nada; la sesión conserva su contexto en la cola de intérpretes."
                )}
              </Banner>
            ) : declinedRequired.length > 0 ? (
              <Banner tone="bad" icon={<AlertTriangle className="h-4 w-4" />}>
                <strong className="font-semibold">
                  {t("Gate G1 is closed: a required consent was declined.", "La compuerta G1 está cerrada: se rechazó un consentimiento requerido.")}
                </strong>{" "}
                {t(
                  "Nothing is written to the record and no downstream action fires. You can change a decision below, or compliance follows up.",
                  "No se escribe nada en el expediente ni se activa ninguna acción posterior. Puede cambiar una decisión abajo o cumplimiento le contactará."
                )}
              </Banner>
            ) : (
              <Banner tone="warn" icon={<AlertTriangle className="h-4 w-4" />}>
                <strong className="font-semibold">
                  {t("Gate G1 is closed: required consent pending.", "La compuerta G1 está cerrada: falta un consentimiento requerido.")}
                </strong>{" "}
                {t(
                  `Still needed: ${pendingRequired.map((d) => d.title[locale]).join(", ")}. Pending required items are shown first.`,
                  `Aún falta: ${pendingRequired.map((d) => d.title[locale]).join(", ")}. Los elementos requeridos pendientes aparecen primero.`
                )}
              </Banner>
            )}
          </div>
        </div>

        {/* Consent cards */}
        <div className="grid gap-3">
          {sortedDefs.map((def) => {
            const rec = session.consents.find((c) => c.id === def.id);
            const decision = rec?.decision ?? "pending";
            const required = consentRules[def.id];
            const isNpp = def.id === "npp_ack";
            const isClinician = !!def.clinicianOnly;
            const signLabel =
              decision === "signed"
                ? isNpp
                  ? t("Acknowledged", "Acuse registrado")
                  : t("Signed", "Firmado")
                : isNpp
                  ? t("Acknowledge receipt", "Acusar recibo")
                  : t("Sign", "Firmar");
            return (
              <div
                key={def.id}
                data-demo={`consent.card.${def.id}`}
                className={cx(
                  "card p-5 transition-colors",
                  decision === "signed"
                    ? "border-emerald-200"
                    : decision === "declined" && required
                      ? "border-rose-200"
                      : ""
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TrackChip track="T4" />
                      <h3 className="text-[15.5px] font-semibold text-ink">{def.title[locale]}</h3>
                      {isClinician ? (
                        <Chip className="bg-violet-50 text-violet-700 ring-violet-200">
                          {t("Clinician-confirmed", "Confirmado por el clínico")}
                        </Chip>
                      ) : (
                        <Chip
                          className={
                            required
                              ? "bg-amber-50 text-amber-800 ring-amber-200"
                              : "bg-slate-100 text-slate-600 ring-slate-200"
                          }
                        >
                          {required ? t("Required", "Requerido") : t("Optional", "Opcional")}
                        </Chip>
                      )}
                      <Chip className="bg-white text-muted ring-line">
                        {def.version} · {locale.toUpperCase()}
                      </Chip>
                      <Chip
                        className={
                          decision === "signed"
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                            : decision === "declined"
                              ? "bg-rose-50 text-rose-700 ring-rose-200"
                              : "bg-slate-100 text-slate-600 ring-slate-200"
                        }
                      >
                        {decision === "signed" ? (
                          <>
                            <Check className="h-3 w-3" /> {isNpp ? t("Acknowledged", "Acuse") : t("Signed", "Firmado")}
                          </>
                        ) : decision === "declined" ? (
                          <>
                            <X className="h-3 w-3" /> {t("Declined", "Rechazado")}
                          </>
                        ) : (
                          t("Pending", "Pendiente")
                        )}
                      </Chip>
                    </div>
                    <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted">
                      {def.purpose[locale]}
                    </p>
                    {isNpp && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-[12px] leading-relaxed text-amber-900">
                        {t(
                          "“You received our privacy notice” is an acknowledgment of receipt. It is tracked as its own item and never as consent to treatment.",
                          "«Recibió nuestro aviso de privacidad» es un acuse de recibo. Se registra como un elemento propio y nunca como consentimiento para el tratamiento."
                        )}
                      </div>
                    )}
                    {decision !== "pending" && rec && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                        <span className="font-medium text-ink">
                          {t("Recorded", "Registrado")}:
                        </span>
                        <span>{decision === "signed" ? t("signed", "firmado") : t("declined", "rechazado")}</span>
                        <span>· {rec.version}</span>
                        <span>· {rec.locale.toUpperCase()}</span>
                        {rec.signer && <span>· {rec.signer}</span>}
                        {rec.at && <span>· {fmtClock(rec.at)}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col gap-2">
                    {isClinician ? (
                      <div className="max-w-[220px] rounded-xl border border-violet-200 bg-violet-50/60 px-3 py-2 text-[11.5px] leading-relaxed text-violet-900">
                        {t(
                          "Routed to the clinician for confirmation — the automated flow never captures informed consent as a patient checkbox.",
                          "Enviado al clínico para su confirmación: el flujo automático nunca captura el consentimiento informado como una casilla del paciente."
                        )}
                      </div>
                    ) : (
                      <>
                        <button
                          disabled={locked || staged}
                          data-demo={`consent.${def.id}.sign`}
                          onClick={() =>
                            setConsentDecision(
                              session.id,
                              def.id,
                              decision === "signed" ? "pending" : "signed"
                            )
                          }
                          className={cx(
                            "btn btn-sm border min-w-[132px]",
                            decision === "signed"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                              : "border-brand-600 bg-brand-600 text-white hover:bg-brand-700"
                          )}
                          title={decision === "signed" ? t("Click to undo", "Clic para deshacer") : undefined}
                        >
                          {decision === "signed" ? <Check className="h-3.5 w-3.5" /> : <ArrowRight className="h-3.5 w-3.5" />}
                          {signLabel}
                        </button>
                        <button
                          disabled={locked || staged}
                          data-demo={`consent.${def.id}.decline`}
                          onClick={() =>
                            setConsentDecision(
                              session.id,
                              def.id,
                              decision === "declined" ? "pending" : "declined"
                            )
                          }
                          className={cx(
                            "btn btn-sm border",
                            decision === "declined"
                              ? "border-rose-300 bg-rose-50 text-rose-700"
                              : "border-line bg-surface text-muted hover:bg-soft hover:text-ink"
                          )}
                        >
                          <X className="h-3.5 w-3.5" />
                          {decision === "declined" ? t("Declined", "Rechazado") : t("Decline", "Rechazar")}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interpreter / access need */}
        <div className="card p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              data-demo="consent.interpreter"
              className="mt-0.5 h-4 w-4 accent-brand-600"
              checked={!!session.flags.interpreterNeeded}
              disabled={locked || staged}
              onChange={(e) => setConsentInterpreter(session.id, e.target.checked)}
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
                  "The gate closes (G1) and the session routes to interpreter services with its context. Consent text is never machine-translated.",
                  "La compuerta se cierra (G1) y la sesión se envía al servicio de intérpretes con su contexto. El texto del consentimiento nunca se traduce automáticamente."
                )}
              </span>
            </span>
          </label>
        </div>

        {/* Submit / state actions */}
        <div className="card p-5">
          {session.status === "written" ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <BadgeCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[15px] font-semibold text-ink">
                    {t("Consent record written with an audit ID", "Registro de consentimiento escrito con ID de auditoría")}
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-muted">
                    {t(
                      "Signed items were written to the EHR/document record after confirmation. Each item keeps its own version, language, signer and timestamp.",
                      "Los elementos firmados se escribieron en el expediente documental tras la confirmación. Cada elemento conserva su versión, idioma, firmante y hora."
                    )}
                  </p>
                  {session.writeBack && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
                      <span className="font-mono font-semibold text-ink">{session.writeBack.auditId}</span>
                      <span className="text-muted">
                        · {session.writeBack.fields.length} {t("items", "elementos")}
                      </span>
                      {session.writeBack.triggers.map((tr) => (
                        <Chip key={tr} className="bg-emerald-50 text-emerald-700 ring-emerald-200">
                          <Check className="h-3 w-3" /> {tr}
                        </Chip>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-secondary btn-sm" onClick={onAgent}>
                  {t("View audit trail in Agent workspace", "Ver auditoría en el espacio del agente")}
                </button>
              </div>
            </div>
          ) : staged ? (
            <div className="flex flex-wrap items-center justify-between gap-4" data-demo="consent.staged">
              <div>
                <div className="text-[14.5px] font-semibold text-ink">
                  {t("Consent record staged — awaiting compliance/front-desk confirmation", "Registro de consentimiento preparado: esperando confirmación de cumplimiento/recepción")}
                </div>
                <p className="mt-1 text-[12.5px] text-muted">
                  {session.writeBack?.auditId} · {t("nothing is committed to the EHR until a staff member confirms.", "nada se confirma en el expediente hasta que un miembro del personal lo confirme.")}
                </p>
              </div>
              <button className="btn-primary" data-demo="consent.openAgent" onClick={onAgent}>
                <UserRound className="h-4 w-4" /> {t("Open Agent workspace to confirm", "Abrir espacio del agente para confirmar")}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-xl">
                <div className="text-[14.5px] font-semibold text-ink">
                  {t("Submit consent record", "Enviar registro de consentimiento")}
                </div>
                <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                  {session.gate === "G0"
                    ? t(
                        "Gate G0 is open. Submitting stages the signed items with version, language, signer and timestamp — a staff member confirms before write-back.",
                        "La compuerta G0 está abierta. Al enviar se preparan los elementos firmados con versión, idioma, firmante y hora; un miembro del personal confirma antes de escribir."
                      )
                    : t(
                        "Gate G1 is closed. Submitting will not write anything: it records the gate reason, opens an exception with an owner, and routes to staff or interpreter services.",
                        "La compuerta G1 está cerrada. Enviar no escribirá nada: registra el motivo de la compuerta, abre una excepción con responsable y envía al personal o a intérpretes."
                      )}
                </p>
              </div>
              <button
                className={session.gate === "G0" ? "btn-primary" : "btn-secondary"}
                data-demo="consent.submit"
                onClick={() => submitConsentRecord(session.id)}
              >
                {session.gate === "G0"
                  ? t("Submit consent record", "Enviar registro de consentimiento")
                  : t("Submit (gate blocks write-back)", "Enviar (la compuerta impide escribir)")}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Sidebar */}
      <aside className="space-y-4">
        <div className="card p-4">
          <div className="label mb-3 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />{" "}
            {t("What did I sign?", "¿Qué firmé?")}
          </div>
          <div className="space-y-2">
            {CONSENT_DEFS.map((def) => {
              const rec = session.consents.find((c) => c.id === def.id);
              const d = rec?.decision ?? "pending";
              const req = consentRules[def.id];
              return (
                <div key={def.id} className="rounded-xl border border-line bg-soft/30 px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[12px] font-medium leading-snug text-ink">
                      {def.title[locale]}
                    </span>
                    <Chip
                      className={
                        d === "signed"
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : d === "declined"
                            ? "bg-rose-50 text-rose-700 ring-rose-200"
                            : "bg-slate-100 text-slate-600 ring-slate-200"
                      }
                    >
                      {d === "signed"
                        ? t("Signed", "Firmado")
                        : d === "declined"
                          ? t("Declined", "Rechazado")
                          : def.clinicianOnly
                            ? t("Clinician", "Clínico")
                            : req
                              ? t("Pending", "Pendiente")
                              : t("Optional", "Opcional")}
                    </Chip>
                  </div>
                  <div className="mt-1 text-[11px] text-faint">
                    {def.version}
                    {rec && d !== "pending" ? ` · ${rec.locale.toUpperCase()} · ${rec.at ? fmtClock(rec.at) : ""}` : ""}
                    {d === "pending" && req ? ` · ${t("required", "requerido")}` : ""}
                  </div>
                </div>
              );
            })}
          </div>
          <button
            onClick={onRules}
            className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-700 hover:underline"
          >
            {t("Consent requirements are configured in Rules & mappings", "Los requisitos de consentimiento se configuran en Reglas y mapeos")} →
          </button>
        </div>

        <div className="card p-4">
          <div className="label mb-2">{t("Gate & rule stamp", "Compuerta y sello de regla")}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            <TrackChip track="T4" />
            <GateChip gate={session.gate} />
            <Chip className="bg-amber-50 text-amber-800 ring-amber-200">V3 → A2</Chip>
          </div>
          <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
            {t(
              "Consent items are checked by compliance or the front desk (V3) and staged for confirmation (A2). Nothing on T4 has an auto-commit level.",
              "Cumplimiento o recepción verifican los consentimientos (V3) y se preparan para confirmación (A2). Nada en T4 tiene nivel de escritura automática."
            )}
          </p>
        </div>

        <div className="card p-4">
          <div className="label mb-2">{t("Audit trail", "Registro de auditoría")}</div>
          <div className="scroll-thin max-h-[260px] space-y-2 overflow-y-auto pr-1">
            {[...audit]
              .slice()
              .reverse()
              .slice(0, 8)
              .map((a) => (
                <div key={a.id} className="text-[11.5px] leading-snug">
                  <span className="font-mono text-faint">{fmtClock(a.at)}</span>{" "}
                  <span className="font-medium text-ink">{a.actor}</span>
                  <div className="text-muted">{a.detail}</div>
                </div>
              ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
