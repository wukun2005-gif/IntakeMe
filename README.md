# IntakeMe

**Unified, verified intake sessions for ambulatory access centers** — an interactive, in-browser prototype of the product design document *PDD | IntakeMe v0.1* (Dec 2026, Kun Wu).

> **Simulated data only.** Every patient, payer response, write-back, audit event and metric runs in your browser with fictional data. There is no backend, no API keys and no real PHI. IntakeMe is not a medical device and does not diagnose, recommend treatment, promise prior-authorization approval, guarantee coverage or guarantee claim payment.

## Run it

Requires Node ≥ 22.22.0.

```bash
npm install
npm run dev      # http://localhost:5173
```

```bash
npm run build    # tsc --noEmit && vite build
npm run preview  # serve the production build on http://localhost:4173
```

Everything is a single Vite + React + TypeScript + Tailwind app. No services, keys or `.env` needed.

## What this is

The PDD proposes **evidence-stamped, consent-gated intake**: every answer is stamped with its intake track (`T1`–`T4`), source and verification state (`V0`–`V4`), and the system acts on it only as far as that stamp allows (`A0`–`A3`). A consent/access gate (`G0`/`G1`) overrides the matrix — at `G1` every track is capped at `A0` (capture, explain, route; no checks, no write-back, no triggers).

This prototype turns that into a working loop you can click through:

**Patient** → answers in a bilingual (EN/ES) form-and-conversation session → live validation, in-session 270/271 eligibility, separate consent cards → staged answers.
**Operations** → exception queue and agent workspace → human takeover, staff correction, 270/271 re-run → required confirmation → write-back with audit ID and downstream triggers.
**Admin & compliance** → intake builder, rules & mappings console, audit explorer, quality loop with shadow-validated configuration suggestions.

## Screens

| Screen | Role | What it shows |
|---|---|---|
| **Overview** | Demo | Rule matrix, POC gates, eight features, five walkthrough launchers, operator shortcuts |
| **Patient intake session** | Patient | One question / form card at a time; modality follows question type; instant EN↔ES switch; inline validation; body-map picker; live “Collected so far”; pause/resume; staged → confirmed states; **Pre-op / telehealth** staged flow with NPO checklist, ride home, telehealth consent gate and interpreter routing |
| **Consent center** | Patient | Separate consent cards with purpose, version, language, signature state; NPP acknowledgment tracked as acknowledgment (never consent to treat); gate banner; interpreter toggle; submit/stage/block |
| **Agent workspace** | Staff | Queue + session detail: transcript, structured fields with T/V/A stamps, verification chips, rule stamp at the current state, contextual next action, takeover/hand-back, staff edit, eligibility re-run, clinical confirmation workflow, write-back, audit trail |
| **Exception queue** | Staff | One queue per reason code with owner, age, context, next step and resolution notes — no silent failures |
| **Downstream status board** | Staff | Per patient: registration status, eligibility, write-back + audit ID, billing pre-check, rooming/clinical prep, consent record & language |
| **Intake builder** | Admin | Question bank by track/scenario, modality per question (live override: form ↔ conversation), branching, required flags, language versions, template pool for pre-op/telehealth |
| **Rules & mappings** | Admin / Compliance | Interactive rule matrix; consent requirements (live); verification threshold; exception routing; field-to-consumer write-back registry with customization-ratio gauge and >30% No-Go warning |
| **Audit & quality** | Admin / Compliance | Live POC KPI cards, consent version/language coverage, failure clusters, configuration suggestions with Proposed → Shadow validated → Signed off workflow, searchable audit explorer |

## Walkthroughs to run now

1. **New-patient registration, Spanish switch, eligibility exception, write-back** — start the patient demo, pick *Español*. For the clean path use a valid member ID (`AET4820193` for Aetna PPO). For the exception path use any other format-valid ID (e.g. `AET48201`): the 271 returns inactive → exception + handoff → open the Agent workspace, take over, correct the member ID, re-run 270/271 → confirm & write back. All IDs ending in `999` simulate a timeout.
2. **Clinical intake: form grid + conversation** — medication grid, open “What brings you in today?” conversation with a red-flag follow-up, body-map picker, allergy grid → pending-confirmation record. In the Agent workspace: MA/nurse structures (`V3 · A2`), clinician confirms (`V4 · A3`), then write-back.
3. **Established-patient SMS update** — on-file cards with *Still correct / Change*; only changed fields are staged, then the delta goes to the rooming queue.
4. **Pre-op and telehealth staged intake with consent** — start the *Pre-op / telehealth* demo (S-2105). Pick in-person: health changes in conversation, meds/allergies grids, NPO checklist + ride home; informed consent is **routed to the clinician, never a checkbox**; submit → nurse structures (V3 · A2) → clinician confirms record + informed consent (V4 · A3) → write-back. Or pick telehealth: emergency address, tech check, privacy questions, then telehealth consent — declining or missing it closes gate G1 and stops the check-in (reopen with *Review telehealth consent*). Choosing “Another language — I need an interpreter” routes to the interpreter queue. Seeded `S-2057 Alan Whitaker` is already a pending pre-op record for the nurse/clinician workflow.
5. **Consent center: pre-op / telehealth & language access** — four separate patient consent cards plus the clinician-confirmed informed-consent card; optional telehealth can be declined without blocking; request an interpreter to close gate `G1` and route to interpreter services.
6. **Declined consent closes gate G1** — decline *Consent to treat* → gate G1 blocks everything, an exception opens with an owner; sign it again → gate reopens, submit, confirm, write back.

Also try: pause & resume mid-session, switching language mid-session, making *Telehealth consent* required in **Rules & mappings** (the consent center gate stays closed until it is signed), and overriding **Chief complaint** or **Medications** modality in the **Intake builder** before starting the clinical demo.

## How it is built

- **One pure rule function** — `resolveAction(track, verify, gate)` in `src/rules.ts` is the single source of truth behind every “allowed action” label in the UI.
- **One session record** — `IntakeSession` (`src/types.ts`) is the spine: answers (with track, verify, locale, source, timestamp), consent items, eligibility result, transcript, exceptions, audit log, write-back and clinical state all hang off it.
- **Deterministic scripted engine** — `src/flows.ts` defines the question bank, bilingual copy, validators and `when` branching; `src/store.ts` (Zustand) implements the session engine, consent gate, eligibility, takeover, clinical workflow, write-back and quality loop. No LLM calls; the same input always produces the same result.
- **Seeded dataset + fresh demo sessions** — `src/seed.ts` builds ~17 realistic sessions (written, staged, failed write-back, handoff, blocked, pre-op pending review) plus five fresh demo sessions (`S-2101`–`S-2105`) that reset independently. “Reset demo data” in the sidebar rebuilds everything.

```
src/
  types.ts            domain types
  rules.ts            rule matrix, payers, consents, exception catalog, field map
  flows.ts            bilingual question bank, validators, branching
  engine.ts           eligibility, consent gate, write-back/clinical builders, helpers
  seed.ts             simulated sessions, exceptions and quality suggestions
  store.ts            Zustand store + all actions (patient, consent, agent, ops, admin)
  components/ui.tsx   shared chips, cards, toggles, header
  screens/            Overview, PatientSession, ConsentCenter, AgentWorkspace,
                      ExceptionQueue, DownstreamBoard, IntakeBuilder, RulesConsole,
                      AuditQuality
```

## PDD scope notes

- **POC framing** — the eight-week POC is scoped to the administrative track (T1) plus consent gates (T4). Clinical (T2) and staged (T3) flows are implemented in the prototype so the four-track data model and rule matrix can be demonstrated; in the PDD they enter live only after their Phase 5–6 gates. The builder marks pre-op/telehealth questions as a gated template pool.
- **No auto-commit at v0.1** — every write-back requires a recorded confirmation; A3-auto for low-risk T1 fields is shown as locked in the rules console.
- **Integrations are simulated** — eligibility (270/271), EHR/PM write-back, clearinghouse, document management and interpreter services are in-browser simulations of the PDD interfaces. They correspond to open customer dependencies in the PDD appendix.
- **Metrics** — automation rate, eligibility first-pass, explainability, silent failures and audit completeness recompute live from sessions; write-back accuracy, manual re-entry reduction, AHT and run-rate are clearly labelled simulated audit-sample values.

## License

[MIT](./LICENSE)
