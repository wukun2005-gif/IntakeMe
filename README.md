# IntakeMe

> **▶ Full video demo → [https://youtu.be/I6Qp5rRlLd0](https://youtu.be/I6Qp5rRlLd0)** · **Try the live app → [https://intakeme-demo.vercel.app/](https://intakeme-demo.vercel.app/)**

![IntakeMe one-click demos — captions and voiceover](public/demo-intro.gif)

**Unified, verified intake sessions for ambulatory access centers** — an interactive, in-browser prototype of the product design document *PDD | IntakeMe v0.3* (Dec 2026, Kun Wu).

## Full documents — click to read

All documents render inline on GitHub (tables, figures and links intact); Word originals are available for download from the same page.

- **[Market research report — 中文](docs/research-report-cn.md)** · [English](docs/research-report-en.md)
- **[Product design document — PDD v0.3](docs/pdd-intake-me.md)**
- [Fact-check / verification report (Dec 2026)](docs/verification-report-2026-12-16.md) · [All documents & .docx downloads →](docs/README.md)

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
npm run tts      # regenerate demo narration clips from src/demo/captions.json
```

Everything is a single Vite + React + TypeScript + Tailwind app. No services, keys or `.env` needed.

## One-click demos (captions + voiceover)

Every walkthrough card on the **Overview** page has a **One-click demo · captions & voice** button, and **Play all 5 demos** runs the five PDD scenarios back to back. Each demo plays the real app (real clicks, real store state) with:

- an opening agenda card listing the five walkthroughs, the current one lit;
- a fake cursor that clicks the actual controls (options, sample answer, Sign, Take over, Re-run 270/271, Confirm & write back …);
- a caption band plus a pre-generated English voiceover clip for every beat, a highlight ring on whatever the caption is naming — the scripts follow the current PDD v0.3 answer-driven branches (minor caregiver authority, subscriber fields, language/interpreter routing, screener escalation);
- a bottom playback bar: pause/play (`Space`), single-step (`→`) when paused, speed (1×/2×/4×), restart, stop (`Esc`), beat progress and queue position.

The architecture is ported from the sibling `mailAutopilotForFS` demo (same director → captions → voice clip lockstep), not rebuilt from scratch:

```
src/demo/
  types.ts        beat model (tooltip / cursor / open / goto / wait)
  scripts.ts      the five walkthrough scripts (src/demo/scripts.ts)
  captions.json   caption + narration text, one entry per key
  agenda.ts       opening agenda card rows
  demoStore.ts    reactive playback state (status, beat, cursor, highlight)
  narration.ts    plays public/tts/en/<key>.mp3 in lockstep and checks caption hashes
  runner.ts       director: reset → screen switch → cursor/caption beats → play-all queue
src/components/demo/
  AgendaCard.tsx  opening agenda card
  FakeCursor.tsx  fake pointer + caption band
  DemoControlBar.tsx  bottom transport bar + keyboard shortcuts
tts/
  generate.py     Kokoro voiceover synthesis + manifest + transcript
  generate.sh     reuses tts/.local or ../mailAutopilotForFS/tts/.local
  transcript.en.md
public/tts/en/    generated mp3 clips (one per caption key)
public/tts/manifest.json  caption hash per clip (stale-clip guard)
```

Voice clips are generated offline with Kokoro (`af_heart`, Apache-2.0) through the same local stack as the `mailAutopilotForFS` demo. If the sibling project's `tts/.local` exists, `npm run tts` reuses it as-is; otherwise run `bash scripts/setup-local-tts.sh` once (needs `ffmpeg`). Edit a caption in `src/demo/captions.json`, run `npm run tts`, and only that clip is re-synthesised; if a caption changes without regenerating, the app detects the hash mismatch and falls back to caption-only rather than playing stale audio.

## What this is

The PDD proposes **evidence-stamped, consent-gated intake**: every answer is stamped with its intake track (`T1`–`T4`), source and verification state (`V0`–`V4`), and the system acts on it only as far as that stamp allows (`A1`–`A3`: `A1` capture and show, `A2` check/stage and show, `A3` write back and trigger). A consent/access gate (`G0`/`G1`) overrides the matrix — at `G1` every track is capped at `A1` (capture, explain, route; no `A2` checks or staging, no write-back, no triggers).

This prototype turns that into a working loop you can click through:

**Patient** → answers in a bilingual (EN/ES) form-and-conversation session → live validation, in-session 270/271 eligibility, separate consent cards → staged answers.
**Operations** → exception queue and agent workspace → human takeover, staff correction, 270/271 re-run → required confirmation → write-back with audit ID and downstream triggers.
**Admin & compliance** → intake builder, rules & mappings console, audit explorer, quality loop with shadow-validated configuration suggestions.

## Screens

| Screen | Role | What it shows |
|---|---|---|
| **Overview** | Demo | Rule matrix, POC gates, eight features, five walkthrough launchers, operator shortcuts |
| **Patient intake session** | Patient | One question / form card at a time; modality follows question type; answer-driven branching (insurance type → policyholder/subscriber fields, minor DOB → caregiver authority, pre-op vs telehealth → NPO/ride or emergency address/tech check, clinical answer → follow-up, screener cutoff → escalation); EN↔ES switch as one application of the same mechanism; inline validation; body-map picker; live “Collected so far”; pause/resume; staged → confirmed states; **Pre-op / telehealth** staged flow with NPO checklist, ride home, telehealth consent gate and interpreter routing |
| **Consent center** | Patient | Separate consent cards with purpose, version, language, signature state; NPP acknowledgment tracked as acknowledgment (never consent to treat); gate banner; interpreter toggle; submit/stage/block |
| **Agent workspace** | Staff | Queue + session detail: transcript, structured fields with T/V/A stamps, verification chips, rule stamp at the current state, contextual next action, takeover/hand-back, staff edit, eligibility re-run, clinical confirmation workflow, write-back, audit trail |
| **Exception queue** | Staff | One queue per reason code with owner, age, context, next step and resolution notes — no silent failures |
| **Downstream status board** | Staff | Per patient: registration status, eligibility, write-back + audit ID, billing pre-check, rooming/clinical prep, consent record & language |
| **Intake builder** | Admin | Question bank by track/scenario, modality per question (live override: form ↔ conversation), branching, required flags, language versions, template pool for pre-op/telehealth |
| **Rules & mappings** | Admin / Compliance | Interactive rule matrix; consent requirements (live); verification threshold; exception routing; field-to-consumer write-back registry with customization-ratio gauge and >30% No-Go warning |
| **Audit & quality** | Admin / Compliance | Live POC KPI cards, consent version/language coverage, failure clusters, configuration suggestions with Proposed → Shadow validated → Signed off workflow, searchable audit explorer |

## Walkthroughs to run now

1. **New-patient registration, Spanish switch, branching, eligibility exception, write-back** — start the patient demo, pick *Español*. The demo walkthrough uses a minor date of birth so the caregiver authority branch appears before address, then picks Aetna and *No — someone else is the policyholder* to show the subscriber fields. For the clean path use a valid member ID (`AET4820193` for Aetna PPO). For the exception path use any other format-valid ID (e.g. `AET48201`): the 271 returns inactive → exception + handoff → open the Agent workspace, take over, correct the member ID, re-run 270/271 → confirm & write back. All IDs ending in `999` simulate a timeout.
2. **Clinical intake: form grid + conversation** — medication grid, open “What brings you in today?” conversation with a red-flag follow-up, body-map picker, allergy grid, then the two-week screener; an answer at or above the cutoff inserts the escalation acknowledgment and flags the clinical queue → pending-confirmation record. In the Agent workspace: MA/nurse structures (`V3 · A2`), clinician confirms (`V4 · A3`), then write-back.
3. **Established-patient SMS update** — on-file cards with *Still correct / Change*; only changed fields are staged, then the delta goes to the rooming queue.
4. **Pre-op and telehealth staged intake with consent** — start the *Pre-op / telehealth* demo (S-2105). Pick in-person: health changes in conversation, meds/allergies grids, NPO checklist + ride home; informed consent is **routed to the clinician, never a checkbox**; submit → nurse structures (V3 · A2) → clinician confirms record + informed consent (V4 · A3) → write-back. Or pick telehealth: emergency address, tech check, privacy questions, then telehealth consent — declining or missing it closes gate G1 and stops the check-in (reopen with *Review telehealth consent*). Choosing “Another language — I need an interpreter” routes to the interpreter queue. Seeded `S-2057 Alan Whitaker` is already a pending pre-op record for the nurse/clinician workflow.
5. **Consent center: pre-op / telehealth & language access** — four separate patient consent cards plus the clinician-confirmed informed-consent card; optional telehealth can be declined without blocking; request an interpreter to close gate `G1` and route to interpreter services.
6. **Declined consent closes gate G1** — decline *Consent to treat* → gate G1 blocks everything, an exception opens with an owner; sign it again → gate reopens, submit, confirm, write back.

Also try: choose *Another language — I need an interpreter* at the language step → gate G1 and interpreter queue with context intact; enter a child's date of birth → caregiver authority fields before consents; answer *No — someone else is the policyholder* → subscriber name/DOB/relationship fields; pick *More than half the days* or *Nearly every day* on the clinical screener → escalation step and clinical-queue review; pause & resume mid-session, switching language mid-session, making *Telehealth consent* required in **Rules & mappings** (the consent center gate stays closed until it is signed), and overriding **Chief complaint** or **Medications** modality in the **Intake builder** before starting the clinical demo.

## How it is built

- **One pure rule function** — `resolveAction(track, verify, gate)` in `src/rules.ts` is the single source of truth behind every “allowed action” label in the UI.
- **One session record** — `IntakeSession` (`src/types.ts`) is the spine: answers (with track, verify, locale, source, timestamp), consent items, eligibility result, transcript, exceptions, audit log, write-back and clinical state all hang off it.
- **Deterministic scripted engine** — `src/flows.ts` defines the question bank, bilingual copy, validators and `when` branching; `src/store.ts` (Zustand) implements answer-driven branching (minor/caregiver authority, subscriber fields, pre-op/telehealth, screener escalation, interpreter routing), the session engine, consent gate, eligibility, takeover, clinical workflow, write-back and quality loop. No LLM calls; the same input always produces the same result.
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
- **No auto-commit at v0.3** — every write-back requires a recorded confirmation; A3-auto for low-risk T1 fields is shown as locked in the rules console.
- **Integrations are simulated** — eligibility (270/271), EHR/PM write-back, clearinghouse, document management and interpreter services are in-browser simulations of the PDD interfaces. They correspond to open customer dependencies in the PDD appendix.
- **Metrics** — automation rate, eligibility first-pass, explainability, silent failures and audit completeness recompute live from sessions; write-back accuracy, manual re-entry reduction, AHT and run-rate are clearly labelled simulated audit-sample values.

## License

[MIT](./LICENSE)
