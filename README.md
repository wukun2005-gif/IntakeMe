# IntakeMe

> **▶ Full video demo → [https://youtu.be/I6Qp5rRlLd0](https://youtu.be/I6Qp5rRlLd0)** · **Try the live app → [https://intakeme-demo.vercel.app/](https://intakeme-demo.vercel.app/)**

![IntakeMe one-click demos — captions and voiceover](public/demo-intro.gif)

**Unified, verified intake sessions for ambulatory access centers** — an interactive, in-browser prototype of the product design document *PDD | IntakeMe v0.4* (Dec 2026, Kun Wu).

## Full documents — click to read

All documents render inline on GitHub (tables, figures and links intact); Word originals are available for download from the same page.

- **[Market research report — 中文](docs/research-report-cn.md)** · [English](docs/research-report-en.md)
- **[Product design document — PDD v0.4](docs/pdd-intake-me.md)**
- [All documents & .docx downloads →](docs/README.md)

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

## What this is

The PDD proposes **evidence-stamped, consent-gated intake**: every answer is stamped with its intake track (`T1`–`T4`), source and verification state (`V0`–`V4`), and the system acts on it only as far as that stamp allows (`A1`–`A3`: `A1` capture and show, `A2` check/stage and show, `A3` write back and trigger). A consent/access gate (`G0`/`G1`) overrides the matrix — at `G1` every track is capped at `A1` (capture, explain, route; no `A2` checks or staging, no write-back, no triggers).

This prototype turns that into a working loop you can click through:

**Patient** → answers in a bilingual (EN/ES) conversation-first, multi-modal session (conversational text : voice : form : picture ≈ 3.5 : 3.5 : 2 : 1; voice-only channel 10 : 0 : 0 : 0) → live validation, in-session 270/271 eligibility, separate consent cards → staged answers. Picture steps also demo media capture: uploading insurance card front/back photos and processing them on-session into extracted fields with confidence scores and cross-checks.
**Operations** → exception queue and agent workspace → human takeover, staff correction, 270/271 re-run → required confirmation → write-back with audit ID and downstream triggers.
**Admin & compliance** → intake builder, rules & mappings console, audit explorer, quality loop with shadow-validated configuration suggestions.

## Screens

| Screen | Role | What it shows |
|---|---|---|
| **Overview** | Demo | Rule matrix, POC gates, eight features, seven walkthrough launchers, operator shortcuts |
| **Patient intake session** | Patient | One question / form card at a time; modality mix conversation-first (text 3.5 : voice 3.5 : form 2 : picture 1) with a voice-only channel override to 10 : 0 : 0 : 0, including a live voice-call simulation (AI prompt TTS + patient speech-to-text streaming + TTS); answer-driven branching (insurance type → policyholder/subscriber fields, minor DOB → caregiver authority, pre-op vs telehealth → NPO/ride or emergency address/tech check, clinical answer → follow-up, screener cutoff → escalation); EN↔ES switch as one application of the same mechanism; inline validation; body-map picker; live “Collected so far”; pause/resume; staged → confirmed states; **Pre-op / telehealth** staged flow with NPO checklist, ride home, telehealth consent gate and interpreter routing |
| **Consent center** | Patient | Separate consent cards with purpose, version, language, signature state; NPP acknowledgment tracked as acknowledgment (never consent to treat); gate banner; interpreter toggle; submit/stage/block |
| **Agent workspace** | Staff | Queue + session detail: transcript, structured fields with T/V/A stamps, verification chips, rule stamp at the current state, contextual next action, takeover/hand-back, staff edit, eligibility re-run, clinical confirmation workflow, write-back, audit trail |
| **Exception queue** | Staff | One queue per reason code with owner, age, context, next step and resolution notes — no silent failures |
| **Downstream status board** | Staff | Per patient: registration status, eligibility, write-back + audit ID, billing pre-check, rooming/clinical prep, consent record & language |
| **Intake builder** | Admin | Question bank by track/scenario, modality per question (live override: conversational text, conversational voice, form card, picture), branching, required flags, language versions, template pool for pre-op/telehealth |
| **Rules & mappings** | Admin / Compliance | Interactive rule matrix; consent requirements (live); verification threshold; exception routing; field-to-consumer write-back registry with customization-ratio gauge and >30% No-Go warning |
| **Audit & quality** | Admin / Compliance | Live POC KPI cards, consent version/language coverage, failure clusters, configuration suggestions with Proposed → Shadow validated → Signed off workflow, searchable audit explorer |

## PDD scope notes

- **POC framing** — the eight-week POC is scoped to the administrative track (T1) plus consent gates (T4). Clinical (T2) and staged (T3) flows are implemented in the prototype so the four-track data model and rule matrix can be demonstrated; in the PDD they enter live only after their Phase 5–6 gates. The builder marks pre-op/telehealth questions as a gated template pool.
- **No auto-commit at v0.3** — every write-back requires a recorded confirmation; A3-auto for low-risk T1 fields is shown as locked in the rules console.
- **Integrations are simulated** — eligibility (270/271), EHR/PM write-back, clearinghouse, document management and interpreter services are in-browser simulations of the PDD interfaces. They correspond to open customer dependencies in the PDD appendix.
- **Metrics** — automation rate, eligibility first-pass, explainability, silent failures and audit completeness recompute live from sessions; write-back accuracy, manual re-entry reduction, AHT and run-rate are clearly labelled simulated audit-sample values.

## License

[MIT](./LICENSE)
