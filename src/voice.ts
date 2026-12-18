// Voice simulation helpers for conversational voice steps and the voice-call
// scenario.
//
// - Pre-generated Kokoro clips in public/tts/call/en (<step>.ai.mp3 /
//   <step>.patient.mp3) are used for the scripted voice-call dialogue. They are
//   hash-checked against manifest.json ("call-en") so stale audio falls back to
//   live speech synthesis instead of playing yesterday's words.
// - Anything else falls back to the browser's speech synthesis (TTS) when the
//   environment exposes it; timing still runs when it does not, so the
//   character-by-character streaming transcript always works.
import type { Locale } from "./types";
import voiceCallClips from "./demo/voiceCallClips.json";
import { useDemoStore } from "./demo/demoStore";

export interface VoiceCallClipEntry {
  ai: string;
  patient: string;
  recognized?: string;
}

const CALL_CLIPS = voiceCallClips as Record<string, VoiceCallClipEntry>;

export function voiceCallClip(stepId: string): VoiceCallClipEntry | undefined {
  return CALL_CLIPS[stepId];
}

export type VoiceRole = "ai" | "patient";

/** Playback speed mirrors the demo speed multiplier (1× when not in a demo). */
function currentSpeed(): number {
  const speed = useDemoStore.getState().speed || 1;
  return Math.min(Math.max(speed, 0.5), 4);
}

/** 32-bit FNV-1a over UTF-16-LE bytes (same function as tts/generate.py). */
function fnv1a(text: string): string {
  const buffer = new ArrayBuffer(text.length * 2);
  const view = new Uint16Array(buffer);
  for (let i = 0; i < text.length; i++) view[i] = text.charCodeAt(i);
  const bytes = new Uint8Array(buffer);
  let h = 0x811c9dc5;
  for (const byte of bytes) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

let manifestPromise: Promise<Record<string, Record<string, string>> | null> | null = null;

function loadManifest(): Promise<Record<string, Record<string, string>> | null> {
  if (!manifestPromise) {
    manifestPromise = new Promise((resolve) => {
      const timer = window.setTimeout(() => resolve(null), 1500);
      void fetch(`${import.meta.env.BASE_URL}tts/manifest.json`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => resolve(j as Record<string, Record<string, string>> | null))
        .catch(() => resolve(null))
        .finally(() => window.clearTimeout(timer));
    });
  }
  return manifestPromise;
}

/** Resolve a pre-generated voice-call clip URL only when it matches the text. */
async function resolveClip(
  clipKey: string | undefined,
  text: string,
  locale: Locale
): Promise<string | null> {
  if (!clipKey || locale !== "en") return null;
  const manifest = await loadManifest();
  const recorded = manifest?.["call-en"]?.[clipKey];
  if (!recorded || recorded !== fnv1a(text)) return null;
  return `${import.meta.env.BASE_URL}tts/call/en/${clipKey}.mp3`;
}

function estimateMs(text: string, locale: Locale, role: VoiceRole): number {
  const perChar = locale === "es" ? 58 : role === "patient" ? 50 : 54;
  return Math.max(900, Math.round(text.length * perChar));
}

// Browser fallback voices must match the pre-generated Kokoro speakers:
// the patient is af_heart (female), the agent is am_michael (male). Picking
// the first language match made Maria sound male on some systems and female
// on others, depending on which voice the browser listed first.
const FEMALE_VOICE_HINTS = [
  "samantha", "victoria", "karen", "moira", "tessa", "fiona", "zira",
  "aria", "jenny", "allison", "ava", "emma", "serena", "female", "af_",
  "google us english", "microsoft aria", "microsoft jenny",
];
const MALE_VOICE_HINTS = [
  "daniel", "alex", "fred", "george", "mark", "david", "ryan",
  "christopher", "guy", "male", "am_", "google uk english male",
  "microsoft mark", "microsoft david",
];

// Chrome populates the voice list asynchronously; nudge it once so the first
// spoken line is not stuck with the browser's default (often male) voice.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      window.speechSynthesis.getVoices();
    });
  } catch {
    /* ignore */
  }
}

function pickVoice(locale: Locale, role: VoiceRole): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices?.() ?? [];
  const lang = (locale === "es" ? "es" : "en").toLowerCase();
  const candidates = voices.filter((v) => (v.lang || "").toLowerCase().startsWith(lang));
  if (candidates.length === 0) return undefined;
  const hints = role === "patient" ? FEMALE_VOICE_HINTS : MALE_VOICE_HINTS;
  const avoid = role === "patient" ? MALE_VOICE_HINTS : FEMALE_VOICE_HINTS;
  const score = (v: SpeechSynthesisVoice): number => {
    const name = (v.name || "").toLowerCase();
    let s = 0;
    if (hints.some((h) => name.includes(h))) s += 2;
    if (avoid.some((h) => name.includes(h))) s -= 2;
    if (v.localService) s += 1;
    return s;
  };
  return candidates.slice().sort((a, b) => score(b) - score(a))[0];
}

function synthSpeak(text: string, locale: Locale, role: VoiceRole): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = locale === "es" ? "es-ES" : "en-US";
    u.rate = Math.min(4, (role === "patient" ? 1.02 : 0.95) * currentSpeed());
    u.pitch = role === "patient" ? 1.08 : 1;
    u.volume = 1;
    const voice = pickVoice(locale, role);
    if (voice) u.voice = voice;
    synth.speak(u);
    return true;
  } catch {
    return false;
  }
}

function cancelSynth(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  }
}

function stopAudio(audio: HTMLAudioElement): void {
  try {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  } catch {
    /* ignore */
  }
}

export interface SpeechHandle {
  cancel(): void;
  done: Promise<number | null>;
}

/**
 * Speak a prompt or phrase once (AI prompt, confirm utterance). Prefers a
 * hash-matched pre-generated clip; falls back to browser speech synthesis, and
 * resolves on a timer even when no audio backend is available.
 */
export function playSpeech(opts: {
  text: string;
  locale: Locale;
  role: VoiceRole;
  clipKey?: string;
}): SpeechHandle {
  let cancelled = false;
  let audio: HTMLAudioElement | null = null;
  let timer: number | null = null;
  let settle: ((ms: number | null) => void) | null = null;

  const cleanup = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    if (audio) {
      stopAudio(audio);
      audio = null;
    }
    cancelSynth();
  };

  const done = new Promise<number | null>((resolve) => {
    settle = (ms) => {
      if (settle === null) return;
      settle = null;
      cleanup();
      resolve(ms);
    };

    const fallback = () => {
      if (cancelled) return;
      const speed = currentSpeed();
      const ms = Math.round(estimateMs(opts.text, opts.locale, opts.role) / speed);
      synthSpeak(opts.text, opts.locale, opts.role);
      timer = window.setTimeout(() => {
        if (!cancelled) settle?.(ms);
      }, ms);
    };

    void resolveClip(opts.clipKey, opts.text, opts.locale)
      .then((url) => {
        if (cancelled) return;
        if (!url) {
          fallback();
          return;
        }
        const a = new Audio();
        audio = a;
        let started = false;
        let startedAt = 0;
        const settleFallback = (ms: number) => {
          if (audio) {
            stopAudio(audio);
            audio = null;
          }
          if (!cancelled) settle?.(ms);
        };
        const limit = window.setTimeout(() => {
          if (!started) fallback();
        }, 900);
        a.preload = "auto";
        a.addEventListener(
          "loadedmetadata",
          () => {
            window.clearTimeout(limit);
            started = true;
            startedAt = Date.now();
            const ms = Number.isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 : null;
            if (!ms) {
              settleFallback(estimateMs(opts.text, opts.locale, opts.role));
              return;
            }
            const speed = currentSpeed();
            try {
              a.playbackRate = speed;
            } catch {
              /* ignore */
            }
            void a
              .play()
              .then(() => {
                if (cancelled) return;
                // Resolve when playback ends (or on a wall-clock safety timer).
                const wallMs = Math.round(ms / speed);
                const onEnd = () => settle?.(wallMs);
                a.addEventListener("ended", onEnd, { once: true });
                timer = window.setTimeout(
                  () => settle?.(Math.max(wallMs, Math.round((Date.now() - startedAt) * speed))),
                  wallMs + 250
                );
              })
              .catch(() => {
                settleFallback(estimateMs(opts.text, opts.locale, opts.role));
              });
          },
          { once: true }
        );
        a.addEventListener("error", () => {
          window.clearTimeout(limit);
          fallback();
        });
        a.src = url;
      })
      .catch(() => {
        if (!cancelled) fallback();
      });
  });

  return {
    cancel() {
      if (cancelled) return;
      cancelled = true;
      settle?.(null);
    },
    done,
  };
}

export interface StreamHandle {
  cancel(): void;
}

/**
 * Simulate streaming speech-to-text: play TTS (pre-generated clip when
 * available, otherwise browser speech synthesis) and reveal `recognized` one
 * character at a time in lockstep with the spoken audio — a character becomes
 * visible as soon as it is spoken.
 */
export function streamSpeech(opts: {
  spoken: string;
  recognized: string;
  locale: Locale;
  role: VoiceRole;
  clipKey?: string;
  onChar: (chars: number) => void;
  onDone: () => void;
}): StreamHandle {
  const text = opts.recognized;
  let cancelled = false;
  let audio: HTMLAudioElement | null = null;
  let interval: number | null = null;
  let fallbackTimer: number | null = null;
  let finished = false;
  let lastChars = 0;

  const cleanup = () => {
    if (interval !== null) {
      window.clearInterval(interval);
      interval = null;
    }
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (audio) {
      stopAudio(audio);
      audio = null;
    }
    cancelSynth();
  };

  const finish = () => {
    if (cancelled || finished) return;
    finished = true;
    if (text.length !== lastChars) {
      lastChars = text.length;
      opts.onChar(text.length);
    }
    cleanup();
    opts.onDone();
  };

  const runTicker = (totalMs: number, mode: "audio" | "timer", startedAt: number) => {
    if (cancelled || finished) return;
    const tick = () => {
      if (cancelled || finished) return;
      let elapsed: number;
      if (mode === "audio" && audio) {
        elapsed = Math.min(totalMs, audio.currentTime * 1000);
      } else {
        elapsed = Math.min(totalMs, (Date.now() - startedAt) * currentSpeed());
      }
      const chars =
        elapsed >= totalMs
          ? text.length
          : Math.min(text.length, Math.ceil((elapsed / totalMs) * text.length));
      if (chars !== lastChars) {
        lastChars = chars;
        opts.onChar(chars);
      }
      if (chars >= text.length) finish();
    };
    interval = window.setInterval(tick, 25);
    tick();
  };

  const fallback = () => {
    if (cancelled || finished) return;
    if (audio) {
      stopAudio(audio);
      audio = null;
    }
    const speed = currentSpeed();
    const totalMs = estimateMs(opts.spoken, opts.locale, opts.role);
    synthSpeak(opts.spoken, opts.locale, opts.role);
    runTicker(totalMs, "timer", Date.now());
    fallbackTimer = window.setTimeout(() => {
      if (!cancelled && !finished) finish();
    }, Math.round(totalMs / speed) + 1200);
  };

  void resolveClip(opts.clipKey, opts.spoken, opts.locale)
    .then((url) => {
      if (cancelled || finished) return;
      if (!url) {
        fallback();
        return;
      }
      const a = new Audio();
      audio = a;
      let started = false;
      const limit = window.setTimeout(() => {
        if (!started) {
          started = true;
          fallback();
        }
      }, 900);
      a.preload = "auto";
      a.addEventListener(
        "loadedmetadata",
        () => {
          window.clearTimeout(limit);
          if (cancelled || finished) return;
          started = true;
          const totalMs = Number.isFinite(a.duration) && a.duration > 0 ? a.duration * 1000 : 0;
          if (!totalMs) {
            fallback();
            return;
          }
          try {
            a.playbackRate = currentSpeed();
          } catch {
            /* ignore */
          }
          void a
            .play()
            .then(() => {
              if (cancelled || finished) return;
              a.addEventListener("ended", finish, { once: true });
              runTicker(totalMs, "audio", Date.now());
            })
            .catch(() => {
              fallback();
            });
        },
        { once: true }
      );
      a.addEventListener("error", () => {
        window.clearTimeout(limit);
        fallback();
      });
      a.src = url;
    })
    .catch(() => {
      if (!cancelled) fallback();
    });

  return {
    cancel() {
      cancelled = true;
      cleanup();
    },
  };
}
