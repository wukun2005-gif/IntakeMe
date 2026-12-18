import type {
  Bib,
  FlowScenario,
  IntakeSession,
  Locale,
  Modality,
  OnFileRecord,
  Track,
} from "./types";

export type StepKind =
  | "single"
  | "multi"
  | "grid"
  | "text"
  | "conversation"
  | "date"
  | "confirm"
  | "bodymap"
  | "info"
  | "consent"
  | "review";

export interface StepOption {
  value: string;
  label: Bib;
}

export interface FlowStep {
  id: string;
  track: Track;
  fieldKey?: string;
  kind: StepKind;
  prompt: Bib;
  helper?: Bib;
  placeholder?: Bib;
  options?: StepOption[];
  /** Default presentation; staff can override in the Intake builder. */
  modality: Modality;
  toggleable?: boolean;
  bank?: boolean;
  sample?: Bib;
  validate?: (raw: string, locale: Locale) => string | null;
  when?: (s: IntakeSession) => boolean;
  onFileKey?: keyof OnFileRecord;
  section?: string;
  /** Shown in the live consult as a "Skip for now" control. */
  skippable?: boolean;
}

export function hasAnswer(s: IntakeSession, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(s.answers, key);
}

export function answerValue(s: IntakeSession, key: string): string {
  const v = s.answers[key]?.value;
  if (Array.isArray(v)) return v.join(",");
  return v ?? "";
}

export function answerList(s: IntakeSession, key: string): string[] {
  const v = s.answers[key]?.value;
  if (Array.isArray(v)) return v;
  return v ? [v] : [];
}

export function selectedAny(s: IntakeSession, key: string, values: string[]): boolean {
  const list = answerList(s, key);
  return values.some((v) => list.includes(v));
}

/* ----------------------------- validators ----------------------------- */

function validateName(raw: string, locale: Locale): string | null {
  if (raw.trim().length < 2) {
    return locale === "es"
      ? "Escriba su nombre legal completo."
      : "Please enter your full legal name.";
  }
  return null;
}

function validateDob(raw: string, locale: Locale): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return locale === "es"
      ? "Use el formato AAAA-MM-DD."
      : "Use the format YYYY-MM-DD.";
  }
  const year = Number(raw.slice(0, 4));
  const d = new Date(raw + "T00:00:00");
  if (Number.isNaN(d.getTime()) || year < 1900 || d.getTime() > Date.now()) {
    return locale === "es"
      ? "Verifique la fecha de nacimiento."
      : "Please check the date of birth.";
  }
  return null;
}

function validateAddress(raw: string, locale: Locale): string | null {
  const t = raw.trim();
  if (t.length < 6 || !/\d/.test(t)) {
    return locale === "es"
      ? "Incluya el número de calle y el nombre de la calle."
      : "Include your street number and street name.";
  }
  return null;
}

function validatePhone(raw: string, locale: Locale): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 10) {
    return locale === "es"
      ? "Escriba un número de teléfono de 10 dígitos."
      : "Enter a 10-digit phone number.";
  }
  return null;
}

export function isValidMemberIdFormat(raw: string): boolean {
  return /^[A-Za-z]{3}\d{5,10}$/.test(raw.trim());
}

function validateMemberId(raw: string, locale: Locale): string | null {
  if (!isValidMemberIdFormat(raw)) {
    return locale === "es"
      ? "Formato de member ID: 3 letras + 5 a 10 dígitos (ej. AET4820193)."
      : "Member ID format: 3 letters + 5–10 digits (e.g. AET4820193).";
  }
  return null;
}

function validateRequiredText(min: number, en: string, es: string) {
  return (raw: string, locale: Locale): string | null =>
    raw.trim().length < min ? (locale === "es" ? es : en) : null;
}

/** Derived from the answer to date of birth: under 18 triggers caregiver authority fields. */
export function isMinorDob(dob: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) return false;
  const d = new Date(dob.trim() + "T00:00:00");
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age < 18;
}

/** Screener answers at or above the escalation cutoff (single-item check: more than half the days). */
export function screenerAtOrAboveCutoff(session: IntakeSession): boolean {
  const v = answerValue(session, "screener");
  return v === "more_than_half" || v === "nearly_every_day";
}

/* ------------------------------ step library ------------------------------ */

const ALL_STEP_LIST: FlowStep[] = [
  /* ---------- shared / new patient ---------- */
  {
    id: "language",
    track: "T1",
    kind: "single",
    prompt: {
      en: "Welcome to the access center. Which language would you like to continue in?",
      es: "Bienvenido al centro de acceso. ¿En qué idioma desea continuar?",
    },
    helper: {
      en: "The rest of your intake switches immediately — nothing you already answered is lost. If your language isn't listed, we route you to the interpreter queue with your context intact.",
      es: "El resto de su admisión cambia de inmediato; no se pierde nada de lo que ya respondió. Si su idioma no está en la lista, lo enviamos a la cola de intérpretes con su contexto.",
    },
    options: [
      { value: "en", label: { en: "English", es: "English" } },
      { value: "es", label: { en: "Español", es: "Español" } },
      {
        value: "other",
        label: {
          en: "Another language — I need an interpreter",
          es: "Otro idioma — necesito un intérprete",
        },
      },
    ],
    modality: "voice",
    sample: { en: "en", es: "es" },
    bank: false,
    section: "Session",
  },
  {
    id: "legalName",
    track: "T1",
    fieldKey: "legalName",
    kind: "text",
    prompt: { en: "What is your full legal name?", es: "¿Cuál es su nombre legal completo?" },
    placeholder: { en: "e.g. Maria Elena Garcia", es: "ej. María Elena García" },
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: { en: "Maria Elena Garcia", es: "María Elena García" },
    validate: validateName,
  },
  {
    id: "dob",
    track: "T1",
    fieldKey: "dob",
    kind: "date",
    prompt: { en: "What is your date of birth?", es: "¿Cuál es su fecha de nacimiento?" },
    helper: {
      en: "We use it with your name to match you to the right patient record — never to guess.",
      es: "La usamos junto con su nombre para encontrar su expediente correcto, nunca para adivinar.",
    },
    modality: "chat",
    bank: true,
    section: "Identity & contact",
    sample: { en: "1987-04-12", es: "1987-04-12" },
    validate: validateDob,
  },
  {
    id: "caregiverName",
    track: "T1",
    fieldKey: "caregiverName",
    kind: "text",
    prompt: {
      en: "Because the patient is under 18, who is the parent or legal guardian completing this intake?",
      es: "Como el paciente es menor de 18 años, ¿quién es el padre, la madre o el tutor legal que completa esta admisión?",
    },
    helper: {
      en: "The date of birth entered is for a minor, so the next questions capture caregiver authority before consents.",
      es: "La fecha de nacimiento corresponde a un menor, así que las siguientes preguntas capturan la autoridad del cuidador antes de los consentimientos.",
    },
    placeholder: { en: "e.g. Ana Garcia", es: "ej. Ana García" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: { en: "Ana Garcia", es: "Ana García" },
    validate: validateName,
    when: (s) => isMinorDob(answerValue(s, "dob")),
  },
  {
    id: "caregiverRelation",
    track: "T1",
    fieldKey: "caregiverRelation",
    kind: "single",
    prompt: {
      en: "What is the caregiver's relationship to the patient?",
      es: "¿Cuál es la relación del cuidador con el paciente?",
    },
    options: [
      { value: "parent", label: { en: "Parent", es: "Padre o madre" } },
      { value: "legal_guardian", label: { en: "Legal guardian", es: "Tutor legal" } },
      {
        value: "authorized_caregiver",
        label: { en: "Other authorized caregiver", es: "Otro cuidador autorizado" },
      },
    ],
    modality: "form",
    bank: true,
    section: "Identity & contact",
    sample: { en: "parent", es: "parent" },
    when: (s) => isMinorDob(answerValue(s, "dob")),
  },
  {
    id: "caregiverAuthority",
    track: "T1",
    fieldKey: "caregiverAuthority",
    kind: "single",
    prompt: {
      en: "What authority does the caregiver have for this visit?",
      es: "¿Qué autoridad tiene el cuidador para esta visita?",
    },
    helper: {
      en: "Minor status selects the caregiver-authority branch; consents and visit information route to the person with authority.",
      es: "La condición de menor selecciona la rama de autoridad del cuidador; los consentimientos y la información de la visita se dirigen a la persona con autoridad.",
    },
    options: [
      {
        value: "parent_guardian",
        label: {
          en: "Parent or legal guardian — can sign consents and receive visit information",
          es: "Padre, madre o tutor legal — puede firmar consentimientos y recibir información de la visita",
        },
      },
      {
        value: "authorized",
        label: {
          en: "Authorized caregiver — guardian confirmation still needed",
          es: "Cuidador autorizado — aún se necesita confirmación del tutor",
        },
      },
    ],
    modality: "chat",
    bank: true,
    section: "Identity & contact",
    sample: { en: "parent_guardian", es: "parent_guardian" },
    when: (s) => isMinorDob(answerValue(s, "dob")),
  },
  {
    id: "address",
    track: "T1",
    fieldKey: "address",
    kind: "text",
    prompt: { en: "What is your home address?", es: "¿Cuál es su dirección de residencia?" },
    helper: {
      en: "Street, apartment, city, state and ZIP.",
      es: "Calle, apartamento, ciudad, estado y código postal.",
    },
    placeholder: {
      en: "e.g. 1420 SW 8th St, Apt 4, Miami, FL 33135",
      es: "ej. 1420 SW 8th St, Apt 4, Miami, FL 33135",
    },
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: {
      en: "1420 SW 8th St, Apt 4, Miami, FL 33135",
      es: "1420 SW 8th St, Apt 4, Miami, FL 33135",
    },
    validate: validateAddress,
  },
  {
    id: "phone",
    track: "T1",
    fieldKey: "phone",
    kind: "text",
    prompt: {
      en: "What is the best phone number to reach you?",
      es: "¿Cuál es el mejor número de teléfono para comunicarnos con usted?",
    },
    placeholder: { en: "(305) 555-0148", es: "(305) 555-0148" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: { en: "(305) 555-0148", es: "(305) 555-0148" },
    validate: validatePhone,
  },
  {
    id: "payer",
    track: "T1",
    fieldKey: "payer",
    kind: "single",
    prompt: {
      en: "Which insurance plan will you use for this visit?",
      es: "¿Qué plan de seguro usará para esta visita?",
    },
    options: [
      { value: "aetna", label: { en: "Aetna PPO", es: "Aetna PPO" } },
      {
        value: "bcbs",
        label: { en: "Blue Cross Blue Shield HMO", es: "Blue Cross Blue Shield HMO" },
      },
      { value: "uhc", label: { en: "UnitedHealthcare", es: "UnitedHealthcare" } },
      { value: "medicaid", label: { en: "Medicaid", es: "Medicaid" } },
      {
        value: "selfpay",
        label: { en: "Self-pay (no insurance)", es: "Pago propio (sin seguro)" },
      },
    ],
    modality: "form",
    sample: { en: "aetna", es: "aetna" },
    toggleable: true,
    bank: true,
    section: "Insurance",
    when: (s) =>
      s.scenario === "established"
        ? answerValue(s, "confirm.insurance") === "change"
        : true,
  },
  {
    id: "subscriberSame",
    track: "T1",
    fieldKey: "subscriberSame",
    kind: "single",
    prompt: {
      en: "Is the policyholder the same person as the patient?",
      es: "¿El titular de la póliza es la misma persona que el paciente?",
    },
    helper: {
      en: "Insurance type selects the subscriber branch. If someone else holds the plan (for example a parent or spouse), the next questions capture their name, date of birth and relationship.",
      es: "El tipo de seguro selecciona la rama del titular. Si otra persona tiene el plan (por ejemplo, un padre o cónyuge), las siguientes preguntas capturan su nombre, fecha de nacimiento y relación.",
    },
    options: [
      {
        value: "same",
        label: { en: "Yes — I am the policyholder", es: "Sí — yo soy el titular de la póliza" },
      },
      {
        value: "different",
        label: {
          en: "No — someone else is the policyholder (I am a dependent)",
          es: "No — otra persona es el titular (soy dependiente)",
        },
      },
    ],
    modality: "voice",
    bank: true,
    section: "Insurance",
    sample: { en: "same", es: "same" },
    when: (s) => answerValue(s, "payer") !== "selfpay",
  },
  {
    id: "subscriberName",
    track: "T1",
    fieldKey: "subscriberName",
    kind: "text",
    prompt: {
      en: "What is the policyholder's full legal name?",
      es: "¿Cuál es el nombre legal completo del titular de la póliza?",
    },
    placeholder: { en: "e.g. Carlos Garcia", es: "ej. Carlos García" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Insurance",
    sample: { en: "Carlos Garcia", es: "Carlos García" },
    validate: validateName,
    when: (s) => answerValue(s, "subscriberSame") === "different",
  },
  {
    id: "subscriberDob",
    track: "T1",
    fieldKey: "subscriberDob",
    kind: "date",
    prompt: {
      en: "What is the policyholder's date of birth?",
      es: "¿Cuál es la fecha de nacimiento del titular de la póliza?",
    },
    placeholder: { en: "YYYY-MM-DD", es: "AAAA-MM-DD" },
    modality: "voice",
    bank: true,
    section: "Insurance",
    sample: { en: "1979-08-22", es: "1979-08-22" },
    validate: validateDob,
    when: (s) => answerValue(s, "subscriberSame") === "different",
  },
  {
    id: "subscriberRelation",
    track: "T1",
    fieldKey: "subscriberRelation",
    kind: "single",
    prompt: {
      en: "How is the patient related to the policyholder?",
      es: "¿Cómo se relaciona el paciente con el titular de la póliza?",
    },
    options: [
      { value: "spouse", label: { en: "Spouse or partner", es: "Cónyuge o pareja" } },
      { value: "child", label: { en: "Child", es: "Hijo o hija" } },
      { value: "parent", label: { en: "Parent", es: "Padre o madre" } },
      { value: "other", label: { en: "Other dependent", es: "Otro dependiente" } },
    ],
    modality: "form",
    bank: true,
    section: "Insurance",
    sample: { en: "spouse", es: "spouse" },
    when: (s) => answerValue(s, "subscriberSame") === "different",
  },
  {
    id: "memberId",
    track: "T1",
    fieldKey: "memberId",
    kind: "text",
    prompt: {
      en: "What is your member ID?",
      es: "¿Cuál es su número de identificación de miembro (member ID)?",
    },
    helper: {
      en: "It's on the front of your insurance card. With a valid member ID we can check coverage while we talk.",
      es: "Está en el frente de su tarjeta de seguro. Con un member ID válido podemos verificar su cobertura mientras hablamos.",
    },
    placeholder: { en: "e.g. AET4820193", es: "ej. AET4820193" },
    modality: "picture",
    toggleable: true,
    bank: true,
    section: "Insurance",
    sample: { en: "AET4820193", es: "AET4820193" },
    validate: validateMemberId,
    when: (s) =>
      s.scenario === "established"
        ? answerValue(s, "confirm.insurance") === "change" &&
          answerValue(s, "payer") !== "selfpay"
        : answerValue(s, "payer") !== "selfpay",
  },
  {
    id: "eligibility",
    track: "T1",
    kind: "review",
    prompt: {
      en: "Checking your coverage for the date of service",
      es: "Verificando su cobertura para la fecha de servicio",
    },
    modality: "form",
    bank: false,
    section: "Insurance",
    when: (s) =>
      s.scenario === "established"
        ? answerValue(s, "confirm.insurance") === "change" &&
          answerValue(s, "payer") !== "selfpay"
        : answerValue(s, "payer") !== "selfpay",
  },
  {
    id: "consents",
    track: "T4",
    kind: "consent",
    prompt: {
      en: "Consents and privacy",
      es: "Consentimientos y privacidad",
    },
    modality: "form",
    bank: false,
    section: "Consent",
  },
  {
    id: "review",
    track: "T1",
    kind: "review",
    prompt: { en: "Review and submit", es: "Revisar y enviar" },
    modality: "form",
    bank: false,
    section: "Review",
  },

  /* ---------- clinical ---------- */
  {
    id: "intro",
    track: "T2",
    kind: "info",
    prompt: {
      en: "Let's prepare for your visit",
      es: "Preparemos su visita",
    },
    modality: "form",
    bank: false,
    section: "Clinical",
  },
  {
    id: "medications",
    track: "T2",
    fieldKey: "medications",
    kind: "grid",
    prompt: {
      en: "Which medications are you currently taking? Select all that apply.",
      es: "¿Qué medicamentos está tomando actualmente? Seleccione todos los que correspondan.",
    },
    helper: {
      en: "A nurse will review this list with you. Nothing here becomes a clinical fact until a clinician confirms it.",
      es: "Una enfermera revisará esta lista con usted. Nada aquí se convierte en un hecho clínico hasta que un clínico lo confirme.",
    },
    options: [
      { value: "lisinopril", label: { en: "Lisinopril 10 mg", es: "Lisinopril 10 mg" } },
      { value: "metformin", label: { en: "Metformin 500 mg", es: "Metformina 500 mg" } },
      { value: "atorvastatin", label: { en: "Atorvastatin 20 mg", es: "Atorvastatina 20 mg" } },
      { value: "albuterol", label: { en: "Albuterol inhaler", es: "Inhalador de albuterol" } },
      { value: "levothyroxine", label: { en: "Levothyroxine 50 mcg", es: "Levotiroxina 50 mcg" } },
      { value: "other", label: { en: "Other medication", es: "Otro medicamento" } },
      { value: "none", label: { en: "None of these", es: "Ninguno de estos" } },
    ],
    modality: "picture",
    toggleable: true,
    bank: true,
    section: "Medications",
    sample: { en: "lisinopril", es: "lisinopril" },
  },
  {
    id: "medOther",
    track: "T2",
    fieldKey: "medOther",
    kind: "text",
    prompt: {
      en: "Type the other medication name and dose, if you know it.",
      es: "Escriba el nombre y la dosis del otro medicamento, si la conoce.",
    },
    placeholder: { en: "e.g. Vitamin D 1000 IU", es: "ej. Vitamina D 1000 UI" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Medications",
    sample: { en: "Vitamin D 1000 IU", es: "Vitamina D 1000 UI" },
    validate: validateRequiredText(2, "Please type the medication name.", "Escriba el nombre del medicamento."),
    when: (s) => selectedAny(s, "medications", ["other"]),
  },
  {
    id: "chiefComplaint",
    track: "T2",
    fieldKey: "chiefComplaint",
    kind: "conversation",
    prompt: { en: "What brings you in today?", es: "¿Qué lo trae a la consulta hoy?" },
    helper: {
      en: "Tell us in your own words. We won't diagnose — your care team will review what you share.",
      es: "Cuéntenos con sus propias palabras. No haremos un diagnóstico; su equipo de atención revisará lo que comparta.",
    },
    placeholder: {
      en: "Describe how you're feeling…",
      es: "Describa cómo se siente…",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Symptoms",
    sample: {
      en: "My chest feels tight when I climb the stairs. It's been about two weeks, and sometimes it spreads into my right arm. I think it's just my neck from sitting at a desk.",
      es: "Siento presión en el pecho cuando subo las escaleras. Llevo unas dos semanas así, y a veces se me pasa al brazo derecho. Creo que es solo el cuello por estar sentado en un escritorio.",
    },
    validate: validateRequiredText(
      4,
      "Tell us a little more in your own words.",
      "Cuéntenos un poco más con sus propias palabras."
    ),
  },
  {
    id: "ccDuration",
    track: "T2",
    fieldKey: "ccDuration",
    kind: "single",
    prompt: { en: "When did this start?", es: "¿Cuándo comenzó?" },
    options: [
      { value: "today", label: { en: "Today", es: "Hoy" } },
      { value: "days", label: { en: "A few days ago", es: "Hace pocos días" } },
      { value: "weeks", label: { en: "1 to 2 weeks ago", es: "Hace 1 a 2 semanas" } },
      { value: "longer", label: { en: "More than 2 weeks ago", es: "Hace más de 2 semanas" } },
    ],
    modality: "voice",
    sample: { en: "weeks", es: "weeks" },
    toggleable: true,
    bank: true,
    section: "Symptoms",
  },
  {
    id: "ccRadiation",
    track: "T2",
    fieldKey: "ccRadiation",
    kind: "multi",
    prompt: {
      en: "Does it spread anywhere, or come with other symptoms? Select all that apply.",
      es: "¿Se corre a otra parte o viene acompañado de otros síntomas? Seleccione todo lo que aplique.",
    },
    options: [
      { value: "chest", label: { en: "Stays in the chest", es: "Solo en el pecho" } },
      { value: "left_arm", label: { en: "Left arm", es: "Brazo izquierdo" } },
      { value: "right_arm", label: { en: "Right arm", es: "Brazo derecho" } },
      { value: "jaw", label: { en: "Jaw or neck", es: "Mandíbula o cuello" } },
      { value: "back", label: { en: "Back", es: "Espalda" } },
      { value: "breathing", label: { en: "Shortness of breath", es: "Falta de aire" } },
      { value: "none", label: { en: "None of these", es: "Ninguno" } },
    ],
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Symptoms",
    sample: { en: "right_arm", es: "right_arm" },
  },
  {
    id: "bodyMap",
    track: "T2",
    fieldKey: "bodyMap",
    kind: "bodymap",
    prompt: {
      en: "Tap where you feel it most.",
      es: "Toque dónde lo siente más.",
    },
    helper: {
      en: "Optional — tap one or more areas, then continue.",
      es: "Opcional: toque una o más zonas y luego continúe.",
    },
    modality: "picture",
    sample: { en: "chest,rightArm", es: "chest,rightArm" },
    toggleable: true,
    bank: true,
    section: "Symptoms",
  },
  {
    id: "allergies",
    track: "T2",
    fieldKey: "allergies",
    kind: "grid",
    prompt: {
      en: "Do you have any medication or food allergies? Select all that apply.",
      es: "¿Tiene alguna alergia a medicamentos o alimentos? Seleccione todas las que correspondan.",
    },
    options: [
      { value: "nka", label: { en: "No known allergies", es: "Sin alergias conocidas" } },
      { value: "penicillin", label: { en: "Penicillin", es: "Penicilina" } },
      { value: "sulfa", label: { en: "Sulfa drugs", es: "Sulfas" } },
      { value: "latex", label: { en: "Latex", es: "Látex" } },
      { value: "other", label: { en: "Other allergy", es: "Otra alergia" } },
    ],
    modality: "form",
    toggleable: true,
    bank: true,
    section: "Allergies",
    sample: { en: "nka", es: "nka" },
  },
  {
    id: "familyHistory",
    track: "T2",
    fieldKey: "familyHistory",
    kind: "text",
    prompt: {
      en: "Is there any family history of heart disease, stroke, or diabetes?",
      es: "¿Hay antecedentes familiares de enfermedad cardíaca, accidente cerebrovascular o diabetes?",
    },
    helper: {
      en: "You can skip this and come back to it later.",
      es: "Puede omitir esto y responderlo más tarde.",
    },
    placeholder: {
      en: "Type what you know, or skip for now",
      es: "Escriba lo que sepa u omita por ahora",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "History",
    sample: { en: "No family history that I know of", es: "No conozco antecedentes familiares" },
    skippable: true,
  },
  {
    id: "allergyOther",
    track: "T2",
    fieldKey: "allergyOther",
    kind: "text",
    prompt: { en: "Type the other allergy.", es: "Escriba la otra alergia." },
    placeholder: { en: "e.g. Shellfish", es: "ej. Mariscos" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Allergies",
    sample: { en: "Shellfish", es: "Mariscos" },
    validate: validateRequiredText(2, "Please type the allergy.", "Escriba la alergia."),
    when: (s) => selectedAny(s, "allergies", ["other"]),
  },
  {
    id: "screener",
    track: "T2",
    fieldKey: "screener",
    kind: "single",
    prompt: {
      en: "Over the past 2 weeks, how often have you been bothered by little interest or pleasure in doing things?",
      es: "Durante las últimas 2 semanas, ¿con qué frecuencia le han molestado el poco interés o placer en hacer las cosas?",
    },
    helper: {
      en: "A short safety screener — not a diagnosis. Answers of “More than half the days” or “Nearly every day” meet the escalation cutoff and route to a care-team member before your visit.",
      es: "Un breve cuestionario de seguridad, no un diagnóstico. Las respuestas «Más de la mitad de los días» o «Casi todos los días» alcanzan el umbral de escalamiento y se dirigen a un miembro del equipo de atención antes de su visita.",
    },
    options: [
      { value: "not_at_all", label: { en: "Not at all", es: "Nada" } },
      { value: "several_days", label: { en: "Several days", es: "Varios días" } },
      {
        value: "more_than_half",
        label: { en: "More than half the days", es: "Más de la mitad de los días" },
      },
      { value: "nearly_every_day", label: { en: "Nearly every day", es: "Casi todos los días" } },
    ],
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Screener",
    sample: { en: "more_than_half", es: "more_than_half" },
  },
  {
    id: "screenerEscalation",
    track: "T2",
    fieldKey: "screenerEscalation",
    kind: "single",
    prompt: {
      en: "A care-team member will review this before your visit",
      es: "Un miembro del equipo de atención revisará esto antes de su visita",
    },
    helper: {
      en: "Your screener answer met the escalation cutoff. This is not a diagnosis or triage decision — a nurse or clinician reviews it before your visit. If this feels like an emergency, call 911 now.",
      es: "Su respuesta al cuestionario alcanzó el umbral de escalamiento. Esto no es un diagnóstico ni una decisión de triaje: una enfermera o un clínico lo revisa antes de su visita. Si esto parece una emergencia, llame al 911 ahora.",
    },
    options: [
      {
        value: "understood",
        label: {
          en: "I understand. Please have the care team review this before my visit",
          es: "Entiendo. Por favor, que el equipo de atención lo revise antes de mi visita",
        },
      },
    ],
    modality: "voice",
    bank: false,
    section: "Screener",
    sample: { en: "understood", es: "understood" },
    when: (s) => screenerAtOrAboveCutoff(s),
  },
  {
    id: "clinicalReview",
    track: "T2",
    kind: "review",
    prompt: {
      en: "Review and send to your care team",
      es: "Revisar y enviar a su equipo de atención",
    },
    modality: "form",
    bank: false,
    section: "Review",
  },

  /* ---------- established / staged ---------- */
  {
    id: "confirmAddress",
    track: "T3",
    fieldKey: "confirm.address",
    kind: "confirm",
    onFileKey: "address",
    prompt: { en: "Is this still your home address?", es: "¿Sigue siendo esta su dirección de residencia?" },
    modality: "voice",
    toggleable: true,
    bank: false,
    section: "On file",
  },
  {
    id: "editAddress",
    track: "T3",
    fieldKey: "address",
    kind: "text",
    prompt: { en: "What is your new home address?", es: "¿Cuál es su nueva dirección de residencia?" },
    placeholder: {
      en: "Street, apartment, city, state and ZIP",
      es: "Calle, apartamento, ciudad, estado y código postal",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: {
      en: "8850 Coral Way, Apt 12, Miami, FL 33165",
      es: "8850 Coral Way, Apt 12, Miami, FL 33165",
    },
    validate: validateAddress,
    when: (s) => answerValue(s, "confirm.address") === "change",
  },
  {
    id: "confirmPhone",
    track: "T3",
    fieldKey: "confirm.phone",
    kind: "confirm",
    onFileKey: "phone",
    prompt: {
      en: "Is this still the best phone number for you?",
      es: "¿Sigue siendo este su mejor número de teléfono?",
    },
    modality: "chat",
    toggleable: true,
    bank: false,
    section: "On file",
  },
  {
    id: "editPhone",
    track: "T3",
    fieldKey: "phone",
    kind: "text",
    prompt: { en: "What is your new phone number?", es: "¿Cuál es su nuevo número de teléfono?" },
    placeholder: { en: "(305) 555-0148", es: "(305) 555-0148" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: { en: "(305) 555-0177", es: "(305) 555-0177" },
    validate: validatePhone,
    when: (s) => answerValue(s, "confirm.phone") === "change",
  },
  {
    id: "confirmPharmacy",
    track: "T3",
    fieldKey: "confirm.pharmacy",
    kind: "confirm",
    onFileKey: "pharmacy",
    prompt: {
      en: "Is this still your preferred pharmacy?",
      es: "¿Sigue siendo esta su farmacia preferida?",
    },
    modality: "form",
    toggleable: true,
    bank: false,
    section: "On file",
  },
  {
    id: "editPharmacy",
    track: "T3",
    fieldKey: "pharmacy",
    kind: "text",
    prompt: {
      en: "Which pharmacy should we send your prescriptions to?",
      es: "¿A qué farmacia debemos enviar sus recetas?",
    },
    placeholder: {
      en: "Pharmacy name and address",
      es: "Nombre y dirección de la farmacia",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Identity & contact",
    sample: {
      en: "Walgreens — 2501 SW 8th St, Miami, FL 33135",
      es: "Walgreens — 2501 SW 8th St, Miami, FL 33135",
    },
    validate: validateRequiredText(4, "Tell us the pharmacy name.", "Escriba el nombre de la farmacia."),
    when: (s) => answerValue(s, "confirm.pharmacy") === "change",
  },
  {
    id: "confirmInsurance",
    track: "T3",
    fieldKey: "confirm.insurance",
    kind: "confirm",
    onFileKey: "insurance",
    prompt: {
      en: "Has your insurance plan changed since your last visit?",
      es: "¿Ha cambiado su plan de seguro desde su última visita?",
    },
    modality: "picture",
    toggleable: true,
    bank: false,
    section: "On file",
  },
  {
    id: "visitReason",
    track: "T3",
    fieldKey: "visitReason",
    kind: "single",
    prompt: {
      en: "What is the main reason for your follow-up today?",
      es: "¿Cuál es el motivo principal de su cita de seguimiento hoy?",
    },
    options: [
      { value: "bp", label: { en: "Blood pressure check", es: "Control de presión arterial" } },
      { value: "diabetes", label: { en: "Diabetes follow-up", es: "Seguimiento de diabetes" } },
      { value: "refill", label: { en: "Medication refill", es: "Renovación de recetas" } },
      { value: "symptom", label: { en: "A new symptom", es: "Un síntoma nuevo" } },
      { value: "other", label: { en: "Something else", es: "Otra cosa" } },
    ],
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: { en: "bp", es: "bp" },
  },
  {
    id: "visitOther",
    track: "T3",
    fieldKey: "visitOther",
    kind: "text",
    prompt: { en: "Tell us the reason in a few words.", es: "Cuéntenos el motivo en pocas palabras." },
    placeholder: { en: "e.g. Dizziness when standing up", es: "ej. Mareo al ponerse de pie" },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: { en: "Dizziness when standing up", es: "Mareo al ponerse de pie" },
    validate: validateRequiredText(3, "Please add a few words.", "Escriba algunas palabras."),
    when: (s) => answerValue(s, "visitReason") === "other",
  },
  {
    id: "medChanges",
    track: "T3",
    fieldKey: "medChanges",
    kind: "grid",
    prompt: {
      en: "Any medication changes since your last visit?",
      es: "¿Algún cambio en sus medicamentos desde su última visita?",
    },
    options: [
      { value: "none", label: { en: "No changes", es: "Sin cambios" } },
      { value: "newmed", label: { en: "Started a new medication", es: "Comencé un medicamento nuevo" } },
      { value: "stopped", label: { en: "Stopped a medication", es: "Dejé un medicamento" } },
      { value: "dose", label: { en: "Changed a dose", es: "Cambié una dosis" } },
    ],
    modality: "form",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: { en: "none", es: "none" },
  },
  {
    id: "medChangeDetail",
    track: "T3",
    fieldKey: "medChangeDetail",
    kind: "conversation",
    prompt: {
      en: "Tell us what changed with your medications.",
      es: "Cuéntenos qué cambió con sus medicamentos.",
    },
    placeholder: {
      en: "e.g. Stopped lisinopril two weeks ago because of a cough.",
      es: "ej. Dejé el lisinopril hace dos semanas por la tos.",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: {
      en: "Stopped lisinopril two weeks ago because of a cough.",
      es: "Dejé el lisinopril hace dos semanas por la tos.",
    },
    validate: validateRequiredText(4, "Tell us a little more.", "Cuéntenos un poco más."),
    when: (s) => {
      const list = answerList(s, "medChanges");
      return list.length > 0 && !(list.length === 1 && list[0] === "none");
    },
  },
  {
    id: "allergyChanges",
    track: "T3",
    fieldKey: "allergyChanges",
    kind: "single",
    prompt: { en: "Any new or changed allergies?", es: "¿Alguna alergia nueva o con cambios?" },
    options: [
      { value: "no", label: { en: "No", es: "No" } },
      { value: "yes", label: { en: "Yes", es: "Sí" } },
    ],
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: { en: "no", es: "no" },
  },
  {
    id: "allergyDetail",
    track: "T3",
    fieldKey: "allergyDetail",
    kind: "conversation",
    prompt: {
      en: "Tell us about the new or changed allergy.",
      es: "Cuéntenos sobre la alergia nueva o con cambios.",
    },
    placeholder: {
      en: "e.g. New rash after penicillin last month",
      es: "ej. Sarpullido nuevo después de la penicilina el mes pasado",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Visit-specific",
    sample: {
      en: "New rash after penicillin last month",
      es: "Sarpullido nuevo después de la penicilina el mes pasado",
    },
    validate: validateRequiredText(4, "Tell us a little more.", "Cuéntenos un poco más."),
    when: (s) => answerValue(s, "allergyChanges") === "yes",
  },
  {
    id: "careGap",
    track: "T3",
    fieldKey: "careGap",
    kind: "single",
    prompt: {
      en: "Have you had a flu shot this season?",
      es: "¿Se ha puesto la vacuna contra la gripe esta temporada?",
    },
    options: [
      { value: "yes", label: { en: "Yes", es: "Sí" } },
      { value: "no", label: { en: "No", es: "No" } },
      { value: "unsure", label: { en: "Not sure", es: "No estoy seguro/a" } },
    ],
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Care gaps",
    sample: { en: "yes", es: "yes" },
  },
  {
    id: "estReview",
    track: "T3",
    kind: "review",
    prompt: { en: "Review your updates", es: "Revise sus actualizaciones" },
    modality: "form",
    bank: false,
    section: "Review",
  },

  /* ---------- pre-op / telehealth staged intake ---------- */
  {
    id: "preopIntro",
    track: "T3",
    kind: "info",
    prompt: {
      en: "Pre-op check-in for your procedure",
      es: "Registro preoperatorio para su procedimiento",
    },
    modality: "form",
    bank: false,
    section: "Pre-op",
  },
  {
    id: "preopLanguage",
    track: "T1",
    fieldKey: "language",
    kind: "single",
    prompt: {
      en: "Which language would you like to use for this pre-op check-in?",
      es: "¿En qué idioma desea continuar con este registro preoperatorio?",
    },
    helper: {
      en: "The rest of the check-in switches immediately. If you need another language or an interpreter, we route you to the interpreter queue with your context.",
      es: "El resto del registro cambia de inmediato. Si necesita otro idioma o un intérprete, lo enviamos a la cola de intérpretes con su contexto.",
    },
    options: [
      { value: "en", label: { en: "English", es: "English" } },
      { value: "es", label: { en: "Español", es: "Español" } },
      {
        value: "other",
        label: {
          en: "Another language — I need an interpreter",
          es: "Otro idioma — necesito un intérprete",
        },
      },
    ],
    modality: "voice",
    sample: { en: "en", es: "es" },
    bank: false,
    section: "Session",
  },
  {
    id: "preopIdentity",
    track: "T3",
    fieldKey: "preopIdentity",
    kind: "single",
    prompt: {
      en: "First, let's confirm your identity. Is this you?",
      es: "Primero, confirmemos su identidad. ¿Es usted?",
    },
    helper: {
      en: "We matched this session to your record on file using your name and date of birth.",
      es: "Vinculamos esta sesión con su expediente usando su nombre y fecha de nacimiento.",
    },
    options: [
      { value: "confirm", label: { en: "Yes, this is me", es: "Sí, soy yo" } },
      { value: "not_me", label: { en: "No — this isn't me", es: "No — no soy yo" } },
    ],
    modality: "voice",
    bank: false,
    section: "Identity",
    sample: { en: "confirm", es: "confirm" },
  },
  {
    id: "preopMode",
    track: "T3",
    fieldKey: "preopMode",
    kind: "single",
    prompt: {
      en: "How is your pre-op visit happening?",
      es: "¿Cómo será su visita preoperatoria?",
    },
    options: [
      {
        value: "inperson",
        label: {
          en: "Surgery or procedure — in person at the ASC or hospital",
          es: "Cirugía o procedimiento — en persona en el ASC u hospital",
        },
      },
      {
        value: "telehealth",
        label: {
          en: "Telehealth visit — by video",
          es: "Visita de telesalud — por video",
        },
      },
    ],
    modality: "voice",
    bank: true,
    section: "Visit type",
    sample: { en: "inperson", es: "inperson" },
  },
  {
    id: "preopHp",
    track: "T3",
    fieldKey: "preopHp",
    kind: "conversation",
    prompt: {
      en: "Any changes to your health since your last visit?",
      es: "¿Ha habido cambios en su salud desde su última visita?",
    },
    helper: {
      en: "Tell us in your own words — new symptoms, diagnoses, hospital visits, or simply “nothing has changed”. A nurse reviews this before your procedure.",
      es: "Cuéntenos con sus propias palabras: síntomas nuevos, diagnósticos, visitas al hospital o simplemente «nada ha cambiado». Una enfermera lo revisa antes de su procedimiento.",
    },
    placeholder: {
      en: "e.g. Nothing has changed since my last visit.",
      es: "ej. Nada ha cambiado desde mi última visita.",
    },
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Changes since last visit",
    sample: {
      en: "Nothing has changed since my last visit. No new symptoms or hospital visits.",
      es: "Nada ha cambiado desde mi última visita. Sin síntomas nuevos ni visitas al hospital.",
    },
    validate: validateRequiredText(
      4,
      "Tell us a little more, or type “nothing has changed”.",
      "Cuéntenos un poco más o escriba «nada ha cambiado»."
    ),
  },
  {
    id: "preopMeds",
    track: "T3",
    fieldKey: "preopMeds",
    kind: "grid",
    prompt: {
      en: "Which medications are you taking now? Select all that apply.",
      es: "¿Qué medicamentos está tomando ahora? Seleccione todos los que correspondan.",
    },
    helper: {
      en: "Include anything new or changed since your last visit. The pre-op nurse reviews blood thinners and diabetes medicines before surgery.",
      es: "Incluya lo nuevo o cambiado desde su última visita. La enfermera preoperatoria revisa anticoagulantes y medicamentos para la diabetes antes de la cirugía.",
    },
    options: [
      { value: "lisinopril", label: { en: "Lisinopril 10 mg", es: "Lisinopril 10 mg" } },
      { value: "metformin", label: { en: "Metformin 500 mg", es: "Metformina 500 mg" } },
      { value: "atorvastatin", label: { en: "Atorvastatin 20 mg", es: "Atorvastatina 20 mg" } },
      { value: "albuterol", label: { en: "Albuterol inhaler", es: "Inhalador de albuterol" } },
      { value: "levothyroxine", label: { en: "Levothyroxine 50 mcg", es: "Levotiroxina 50 mcg" } },
      { value: "none", label: { en: "None of these", es: "Ninguno de estos" } },
    ],
    modality: "picture",
    toggleable: true,
    bank: true,
    section: "Medications",
    sample: { en: "lisinopril,metformin", es: "lisinopril,metformin" },
  },
  {
    id: "preopAllergies",
    track: "T3",
    fieldKey: "preopAllergies",
    kind: "grid",
    prompt: {
      en: "Any allergies we should know about before your procedure? Select all that apply.",
      es: "¿Alguna alergia que debamos conocer antes de su procedimiento? Seleccione todas las que correspondan.",
    },
    options: [
      { value: "nka", label: { en: "No known allergies", es: "Sin alergias conocidas" } },
      { value: "penicillin", label: { en: "Penicillin", es: "Penicilina" } },
      { value: "sulfa", label: { en: "Sulfa drugs", es: "Sulfas" } },
      { value: "latex", label: { en: "Latex", es: "Látex" } },
    ],
    modality: "form",
    toggleable: true,
    bank: true,
    section: "Allergies",
    sample: { en: "nka", es: "nka" },
  },
  {
    id: "preopNpo",
    track: "T3",
    fieldKey: "preopNpo",
    kind: "multi",
    prompt: {
      en: "NPO checklist — confirm you will not eat or drink after midnight.",
      es: "Lista NPO — confirme que no comerá ni beberá después de la medianoche.",
    },
    helper: {
      en: "Check each item that applies. Your confirmation is timestamped and sent to the pre-op nurse.",
      es: "Marque cada elemento que aplique. Su confirmación queda con hora y se envía a la enfermera preoperatoria.",
    },
    options: [
      { value: "no_food", label: { en: "I will not eat after midnight", es: "No comeré después de la medianoche" } },
      { value: "no_drink", label: { en: "I will not drink after midnight", es: "No beberé después de la medianoche" } },
      {
        value: "meds_sip",
        label: {
          en: "I take essential medicine with a small sip of water (nurse-approved)",
          es: "Tomo medicina esencial con un pequeño sorbo de agua (aprobado por la enfermera)",
        },
      },
    ],
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Pre-op checklist",
    sample: { en: "no_food,no_drink", es: "no_food,no_drink" },
    when: (s) => answerValue(s, "preopMode") === "inperson",
  },
  {
    id: "preopRide",
    track: "T3",
    fieldKey: "preopRide",
    kind: "single",
    prompt: {
      en: "Who will drive you home after the procedure?",
      es: "¿Quién lo llevará a casa después del procedimiento?",
    },
    helper: {
      en: "You will not be able to drive yourself after sedation. The nurse reviews this before discharge planning.",
      es: "No podrá conducir después de la sedación. La enfermera revisa esto antes de planificar el alta.",
    },
    options: [
      {
        value: "family",
        label: { en: "A family member or friend will drive me home", es: "Un familiar o amigo me llevará a casa" },
      },
      {
        value: "taxi",
        label: { en: "Taxi or rideshare — I will not drive myself", es: "Taxi o transporte privado — no conduciré yo mismo" },
      },
      { value: "none", label: { en: "I don't have a ride yet", es: "Aún no tengo transporte" } },
      { value: "unsure", label: { en: "I'm not sure — please call me", es: "No estoy seguro — por favor llámenme" } },
    ],
    modality: "chat",
    bank: true,
    section: "Pre-op checklist",
    sample: { en: "family", es: "family" },
    when: (s) => answerValue(s, "preopMode") === "inperson",
  },
  {
    id: "preopEmergencyAddress",
    track: "T3",
    fieldKey: "preopEmergencyAddress",
    kind: "text",
    prompt: {
      en: "What is your emergency address during the telehealth visit?",
      es: "¿Cuál es su dirección de emergencia durante la visita de telesalud?",
    },
    helper: {
      en: "Where you will be during the video visit — used only if we need to send help.",
      es: "Dónde estará durante la visita por video; se usa solo si necesitamos enviar ayuda.",
    },
    placeholder: {
      en: "e.g. 1420 SW 8th St, Apt 4, Miami, FL 33135",
      es: "ej. 1420 SW 8th St, Apt 4, Miami, FL 33135",
    },
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Telehealth check-in",
    sample: {
      en: "1420 SW 8th St, Apt 4, Miami, FL 33135",
      es: "1420 SW 8th St, Apt 4, Miami, FL 33135",
    },
    validate: validateAddress,
    when: (s) => answerValue(s, "preopMode") === "telehealth",
  },
  {
    id: "preopTech",
    track: "T3",
    fieldKey: "preopTech",
    kind: "single",
    prompt: {
      en: "Can you join a video visit with a phone, tablet or computer?",
      es: "¿Puede conectarse a una visita por video con un teléfono, tableta o computadora?",
    },
    options: [
      { value: "yes", label: { en: "Yes", es: "Sí" } },
      { value: "no", label: { en: "No — I need help with the technology", es: "No — necesito ayuda con la tecnología" } },
      { value: "unsure", label: { en: "Not sure", es: "No estoy seguro/a" } },
    ],
    modality: "chat",
    toggleable: true,
    bank: true,
    section: "Telehealth check-in",
    sample: { en: "yes", es: "yes" },
    when: (s) => answerValue(s, "preopMode") === "telehealth",
  },
  {
    id: "preopPrivacy",
    track: "T3",
    fieldKey: "preopPrivacy",
    kind: "single",
    prompt: {
      en: "Will you be in a private place where you can talk freely during the visit?",
      es: "¿Estará en un lugar privado donde pueda hablar con libertad durante la visita?",
    },
    options: [
      { value: "yes", label: { en: "Yes", es: "Sí" } },
      { value: "no", label: { en: "No", es: "No" } },
      { value: "unsure", label: { en: "Not sure", es: "No estoy seguro/a" } },
    ],
    modality: "voice",
    toggleable: true,
    bank: true,
    section: "Telehealth check-in",
    sample: { en: "yes", es: "yes" },
    when: (s) => answerValue(s, "preopMode") === "telehealth",
  },
  {
    id: "preopConsent",
    track: "T4",
    kind: "consent",
    prompt: {
      en: "Informed consent — routed to your clinician",
      es: "Consentimiento informado — enviado a su clínico",
    },
    modality: "form",
    bank: false,
    section: "Consent",
    when: (s) => answerValue(s, "preopMode") === "inperson",
  },
  {
    id: "preopTelehealthConsent",
    track: "T4",
    kind: "consent",
    prompt: {
      en: "Telehealth consent",
      es: "Consentimiento para telesalud",
    },
    modality: "form",
    bank: false,
    section: "Consent",
    when: (s) => answerValue(s, "preopMode") === "telehealth",
  },
  {
    id: "preopReview",
    track: "T3",
    kind: "review",
    prompt: {
      en: "Review and submit your pre-op intake",
      es: "Revise y envíe su registro preoperatorio",
    },
    modality: "form",
    bank: false,
    section: "Review",
  },
];

export const ALL_STEPS: Record<string, FlowStep> = Object.fromEntries(
  ALL_STEP_LIST.map((s) => [
    s.id,
    {
      ...s,
      toggleable: s.toggleable ?? !["intro", "info", "review", "consent"].includes(s.kind),
    },
  ])
);

export function getStep(id: string): FlowStep | undefined {
  return ALL_STEPS[id];
}

export const FLOW_ORDER: Record<FlowScenario, string[]> = {
  "new-patient": [
    "language",
    "legalName",
    "dob",
    "caregiverName",
    "caregiverRelation",
    "caregiverAuthority",
    "address",
    "phone",
    "payer",
    "subscriberSame",
    "subscriberName",
    "subscriberDob",
    "subscriberRelation",
    "memberId",
    "eligibility",
    "consents",
    "review",
  ],
  clinical: [
    "intro",
    "chiefComplaint",
    "medications",
    "medOther",
    "ccDuration",
    "ccRadiation",
    "bodyMap",
    "allergies",
    "familyHistory",
    "allergyOther",
    "screener",
    "screenerEscalation",
    "clinicalReview",
  ],
  established: [
    "confirmAddress",
    "editAddress",
    "confirmPhone",
    "editPhone",
    "confirmPharmacy",
    "editPharmacy",
    "confirmInsurance",
    "payer",
    "memberId",
    "eligibility",
    "visitReason",
    "visitOther",
    "medChanges",
    "medChangeDetail",
    "allergyChanges",
    "allergyDetail",
    "careGap",
    "estReview",
  ],
  "voice-call": [
    "language",
    "legalName",
    "dob",
    "address",
    "phone",
    "payer",
    "subscriberSame",
    "memberId",
    "eligibility",
    "consents",
    "review",
  ],
  "card-upload": ["memberId", "eligibility", "consents", "review"],
  preop: [
    "preopIntro",
    "preopLanguage",
    "preopIdentity",
    "preopMode",
    "preopHp",
    "preopMeds",
    "preopAllergies",
    "preopNpo",
    "preopRide",
    "preopEmergencyAddress",
    "preopTech",
    "preopPrivacy",
    "preopConsent",
    "preopTelehealthConsent",
    "preopReview",
  ],
};

export function stepApplies(session: IntakeSession, stepId: string): boolean {
  const step = ALL_STEPS[stepId];
  if (!step) return false;
  if (session.scenario === "consent") return false;
  if (!FLOW_ORDER[session.scenario].includes(stepId)) return false;
  return step.when ? step.when(session) : true;
}

/** First applicable step after `currentId` given the session's current answers. */
export function nextStepId(session: IntakeSession, currentId: string): string {
  if (session.scenario === "consent") return "";
  const order = FLOW_ORDER[session.scenario];
  const idx = order.indexOf(currentId);
  for (let i = idx + 1; i < order.length; i++) {
    if (stepApplies(session, order[i])) return order[i];
  }
  return "";
}

/** Applicable steps from the current position, for progress + "next up". */
export function remainingSteps(session: IntakeSession, fromStepId?: string): string[] {
  if (session.scenario === "consent") return [];
  const order = FLOW_ORDER[session.scenario];
  let idx = fromStepId ? order.indexOf(fromStepId) : 0;
  if (idx < 0) idx = 0;
  const out: string[] = [];
  for (let i = idx; i < order.length; i++) {
    if (stepApplies(session, order[i])) out.push(order[i]);
  }
  return out;
}

export function completedStepCount(session: IntakeSession): number {
  if (session.scenario === "consent") return 0;
  const order = FLOW_ORDER[session.scenario];
  const idx = order.indexOf(session.stepId);
  if (idx <= 0) return 0;
  let count = 0;
  for (let i = 0; i < idx; i++) {
    const id = order[i];
    if (!stepApplies(session, id)) continue;
    // steps that have been answered / passed
    if (id === "language" || id === "eligibility" || id === "consents" || id === "review") {
      count++;
    } else if (hasAnswer(session, ALL_STEPS[id]?.fieldKey ?? id)) {
      count++;
    }
  }
  return count;
}

/* ------------------------------ body map ------------------------------ */

export interface BodyRegion {
  id: string;
  label: Bib;
  onFigure: boolean;
}

export const BODY_REGIONS: BodyRegion[] = [
  { id: "head", label: { en: "Head", es: "Cabeza" }, onFigure: true },
  { id: "chest", label: { en: "Chest", es: "Pecho" }, onFigure: true },
  { id: "leftArm", label: { en: "Left arm", es: "Brazo izquierdo" }, onFigure: true },
  { id: "rightArm", label: { en: "Right arm", es: "Brazo derecho" }, onFigure: true },
  { id: "abdomen", label: { en: "Abdomen", es: "Abdomen" }, onFigure: true },
  { id: "back", label: { en: "Back", es: "Espalda" }, onFigure: false },
  { id: "jaw", label: { en: "Jaw or neck", es: "Mandíbula o cuello" }, onFigure: false },
  { id: "legs", label: { en: "Legs", es: "Piernas" }, onFigure: false },
];

/* ------------------------------ helpers ------------------------------ */

export function optionLabel(step: FlowStep, value: string, locale: Locale): string {
  const opt = step.options?.find((o) => o.value === value);
  return opt ? opt.label[locale] : value;
}

export function answerDisplay(
  step: FlowStep,
  value: string | string[],
  locale: Locale
): string {
  if (step.kind === "bodymap") {
    const ids = Array.isArray(value) ? value : [value].filter(Boolean);
    if (ids.length === 0) return locale === "es" ? "Sin zonas marcadas" : "No areas marked";
    return ids
      .map((id) => {
        const r = BODY_REGIONS.find((b) => b.id === id);
        return r ? r.label[locale] : id;
      })
      .join(", ");
  }
  if (step.kind === "confirm") {
    if (value === "change") return locale === "es" ? "Cambiar" : "Change";
    return locale === "es" ? "Confirmado" : "Confirmed";
  }
  if (Array.isArray(value)) {
    return value.map((v) => optionLabel(step, v, locale)).join(", ");
  }
  if (step.options) return optionLabel(step, value, locale);
  return value;
}

export function fieldLabel(step: FlowStep, locale: Locale = "en"): string {
  return step.section ?? step.id;
}

export function stepTitle(step: FlowStep, locale: Locale = "en"): string {
  switch (step.id) {
    case "language":
      return locale === "es" ? "Idioma preferido" : "Preferred language";
    case "intro":
      return locale === "es" ? "Antes de empezar" : "Before we start";
    case "eligibility":
      return locale === "es" ? "Verificación de cobertura" : "Coverage verification";
    case "consents":
      return locale === "es" ? "Consentimientos y privacidad" : "Consents and privacy";
    case "review":
      return locale === "es" ? "Revisar y enviar" : "Review & submit";
    case "clinicalReview":
      return locale === "es" ? "Revisar y enviar" : "Review & send";
    case "estReview":
      return locale === "es" ? "Revisar actualizaciones" : "Review updates";
    default:
      return locale === "es" ? "Pregunta" : "Question";
  }
}

/* ------------------------------ modality labels ------------------------------ */

export const MODALITY_LABEL: Record<Modality, Bib> = {
  chat: { en: "Conversational text", es: "Texto conversacional" },
  voice: { en: "Conversational voice", es: "Voz conversacional" },
  form: { en: "Form card", es: "Tarjeta de formulario" },
  picture: { en: "Picture", es: "Imagen" },
};

/** The demo-wide target mix: conversational text : voice : form : picture ≈ 3.5 : 3.5 : 2 : 1. */
export const MODALITY_MIX_TARGET: Record<Modality, number> = {
  chat: 3.5,
  voice: 3.5,
  form: 2,
  picture: 1,
};

/** Answerable question steps (special document / review cards are not modality-mixed). */
export function isModalityQuestion(step: FlowStep): boolean {
  return !["intro", "info", "review", "consent"].includes(step.kind);
}

/**
 * Effective presentation for a step:
 * - a voice-only interaction channel overrides every question to conversational voice (10 : 0 : 0 : 0);
 * - otherwise a staff override applies, or the question's default modality.
 */
export function resolveModality(
  session: IntakeSession,
  step: FlowStep,
  overrides: Record<string, Modality>
): Modality {
  if (session.voiceOnly) return "voice";
  if (!isModalityQuestion(step)) return step.modality;
  return overrides[step.id] ?? step.modality;
}

/* ------------------------------ patient UI copy ------------------------------ */

const UI_COPY: Record<string, Bib> = {
  continue: { en: "Continue", es: "Continuar" },
  submit: { en: "Submit intake", es: "Enviar admisión" },
  submitClinical: { en: "Send to care team", es: "Enviar al equipo de atención" },
  submitEstablished: { en: "Submit updates", es: "Enviar actualizaciones" },
  useSample: { en: "Use sample answer", es: "Usar respuesta de ejemplo" },
  typeAnswer: {
    en: "Type your answer in your own words…",
    es: "Escriba su respuesta con sus propias palabras…",
  },
  send: { en: "Send", es: "Enviar" },
  stillCorrect: { en: "Still correct", es: "Sigue correcto" },
  change: { en: "Change", es: "Cambiar" },
  onFile: { en: "Currently on file", es: "Actualmente registrado" },
  selectAll: { en: "Select all that apply", es: "Seleccione todo lo que aplique" },
  selectAtLeastOne: {
    en: "Select at least one option to continue.",
    es: "Seleccione al menos una opción para continuar.",
  },
  collected: { en: "Collected so far", es: "Recopilado hasta ahora" },
  nothingYet: {
    en: "Nothing captured yet. Answers appear here the moment you give them.",
    es: "Aún no hay nada capturado. Sus respuestas aparecen aquí en cuanto las da.",
  },
  missing: { en: "fields still missing", es: "campos aún pendientes" },
  nextUp: { en: "Next up", es: "A continuación" },
  language: { en: "Language", es: "Idioma" },
  modalityForm: { en: "Form card", es: "Tarjeta de formulario" },
  modalityChat: { en: "Conversational text", es: "Texto conversacional" },
  modalityVoice: { en: "Conversational voice", es: "Voz conversacional" },
  modalityPicture: { en: "Picture", es: "Imagen" },
  switchModality: {
    en: "Conversation is primary (text + voice); form and picture are supplementary — same record, same context.",
    es: "La conversación es principal (texto + voz); el formulario y la imagen son complementarios: mismo registro, mismo contexto.",
  },
  pause: { en: "Save & pause", es: "Guardar y pausar" },
  resume: { en: "Resume", es: "Reanudar" },
  pausedTitle: { en: "Your intake is saved", es: "Su admisión está guardada" },
  pausedBody: {
    en: "Take your time. Come back later and you'll pick up at the exact same question — nothing is lost.",
    es: "Tómese su tiempo. Cuando regrese, continuará en la misma pregunta; no se pierde nada.",
  },
  stepLabel: { en: "Step", es: "Paso" },
  of: { en: "of", es: "de" },
  whatWeKnow: { en: "What we already know", es: "Lo que ya sabemos" },
  whatWeKnowBody: {
    en: "Pulled from your record so you don't answer it again.",
    es: "Tomado de su expediente para que no tenga que responderlo de nuevo.",
  },
  yourAnswers: { en: "Your answers", es: "Sus respuestas" },
  notDiagnosis: {
    en: "IntakeMe does not diagnose or recommend treatment.",
    es: "IntakeMe no diagnostica ni recomienda tratamiento.",
  },
  youSaid: { en: "You", es: "Usted" },
  selectOne: { en: "Select one", es: "Seleccione una" },
  fieldRequired: { en: "Please answer this question.", es: "Por favor responda esta pregunta." },
};

export function pt(locale: Locale, key: string): string {
  const entry = UI_COPY[key];
  return entry ? entry[locale] : key;
}
