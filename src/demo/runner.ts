// Scenario director for the one-click demo. Ported from the
// mailAutopilotForFS demo runner (src/demo/runner.ts): non-cursor beats reset
// the world and switch screens; cursor beats move the fake pointer and click
// the real DOM control; caption beats speak a pre-generated clip in lockstep
// with the caption. Play-all chains all seven walkthroughs, each opening on
// its own agenda card.
import { useApp } from "../store.ts";
import { captionFor, narration } from "./narration.ts";
import { useDemoStore } from "./demoStore.ts";
import { SCRIPT_BY_ID, SCRIPTS } from "./scripts.ts";
import { AGENDA_MS } from "./agenda.ts";
import type { Beat, DemoScript } from "./types.ts";

const reducedMotion =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Height of the nearest scrollable ancestor (the pane the element lives in). */
function scrollportHeight(el: Element): number {
  let node: Element | null = el.parentElement;
  while (node) {
    const style = window.getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.clientHeight > 0) return node.clientHeight;
    node = node.parentElement;
  }
  return window.innerHeight;
}

class DemoRunner {
  private cancelled = false;
  private pauseResolver: (() => void) | null = null;
  private script: DemoScript | null = null;
  private loopAlive = false;
  private fast = false;
  private runId = 0;
  private queue: string[] | null = null;
  private queueIndex = -1;

  private gate(): Promise<void> {
    if (useDemoStore.getState().status !== "paused") return Promise.resolve();
    return new Promise((resolve) => {
      this.pauseResolver = resolve;
    });
  }

  private async wait(ms: number): Promise<void> {
    if (this.fast) {
      await new Promise((r) => setTimeout(r, Math.min(ms, 120)));
      return;
    }
    const speed = useDemoStore.getState().speed || 1;
    const scaled = Math.max(120, ms / speed);
    const steps = Math.ceil(scaled / 100);
    for (let i = 0; i < steps; i++) {
      if (this.cancelled) throw new Error("__CANCELLED__");
      await this.gate();
      await new Promise((r) => setTimeout(r, scaled / steps));
    }
  }

  /** Start one walkthrough with its opening agenda card. */
  async start(scriptId: string): Promise<void> {
    this.queue = null;
    this.queueIndex = -1;
    const script = await this.begin(scriptId);
    if (!script) return;
    await this.showAgenda(scriptId);
    if (this.cancelled) return;
    await this.runFrom(0);
  }

  /** One click, the whole show: all seven walkthroughs in overview order. */
  async startAll(): Promise<void> {
    this.queue = SCRIPTS.map((s) => s.id);
    this.queueIndex = 0;
    this.syncQueue();
    await this.runQueue();
  }

  private syncQueue(): void {
    useDemoStore.getState().set({
      queued: this.queue ? { index: this.queueIndex + 1, total: this.queue.length } : null,
    });
  }

  private async runQueue(fromBeat = 0): Promise<void> {
    while (this.queue && this.queueIndex < this.queue.length) {
      const scriptId = this.queue[this.queueIndex];
      if (fromBeat === 0) {
        const script = await this.begin(scriptId);
        if (!script) return;
        await this.showAgenda(scriptId);
        if (this.cancelled) return;
      }
      const finished = await this.runFrom(fromBeat);
      fromBeat = 0;
      if (!finished) return;
      this.queueIndex++;
      if (this.queueIndex < this.queue.length && !this.cancelled) {
        await this.chapterBreak();
      }
    }
    this.finish();
  }

  /** Quiet beat between chapters so the world reset is not seen half-built. */
  private async chapterBreak(): Promise<void> {
    useDemoStore.getState().set({
      visible: false,
      tooltip: "",
      cursor: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    });
    this.clearHighlight();
    try {
      await this.wait(900);
    } catch (err) {
      if ((err as Error).message === "__CANCELLED__") return;
      throw err;
    }
  }

  private finish(): void {
    this.queue = null;
    this.queueIndex = -1;
    useDemoStore.getState().set({ status: "done", tooltip: "", visible: false, queued: null });
    this.clearHighlight();
  }

  private async showAgenda(scriptId: string): Promise<void> {
    useDemoStore.getState().set({ agendaScriptId: scriptId });
    const runId = this.runId;
    try {
      await this.waitAgenda(AGENDA_MS);
    } catch (err) {
      if ((err as Error).message !== "__CANCELLED__") throw err;
    }
    if (runId === this.runId) useDemoStore.getState().set({ agendaScriptId: null });
  }

  dismissAgenda(): void {
    if (useDemoStore.getState().agendaScriptId) {
      useDemoStore.getState().set({ agendaScriptId: null });
    }
  }

  private async waitAgenda(ms: number): Promise<void> {
    const speed = useDemoStore.getState().speed || 1;
    const until = Date.now() + Math.max(3200, ms / speed);
    while (useDemoStore.getState().agendaScriptId) {
      if (this.cancelled) throw new Error("__CANCELLED__");
      if (Date.now() >= until) break;
      await this.wait(120);
    }
  }

  private async quiesce(): Promise<void> {
    this.cancelled = true;
    this.pauseResolver?.();
    this.pauseResolver = null;
    await new Promise((r) => setTimeout(r, 160));
  }

  /** Reset the app to seeded state, arm the bar for `scriptId`, beat 0. */
  private async begin(scriptId: string): Promise<DemoScript | null> {
    const script = SCRIPT_BY_ID[scriptId];
    if (!script) return null;
    await this.quiesce();
    this.stopVisual();
    this.cancelled = false;
    this.runId++;
    this.fast = false;
    this.script = script;
    useDemoStore.getState().set({
      status: "playing",
      scriptId,
      convPhase: null,
      convTurn: 0,
      fwBehavior: null,
      agendaScriptId: null,
      beatIndex: 0,
      totalBeats: script.beats.length,
      chapter: script.beats[0]?.chapter ?? "",
      failures: [],
      blocker: null,
      visible: true,
      tooltip: "",
      highlight: null,
      cursor: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    });
    // Every run starts from the same seeded dataset (17 sessions + 5 fresh
    // demo sessions) so chapters never inherit each other's state.
    useApp.getState().resetAll();
    this.loopAlive = true;
    return script;
  }

  /** Jump straight to a beat (rehearsal aid, exposed as window.__demoSeek). */
  async seek(scriptId: string, index: number): Promise<void> {
    this.queue = null;
    this.queueIndex = -1;
    const script = await this.begin(scriptId);
    if (!script) return;
    const n = Math.max(0, Math.min(Math.trunc(index), script.beats.length - 1));
    const runId = this.runId;
    this.fast = true;
    try {
      for (let i = 0; i < n; i++) {
        if (this.cancelled || runId !== this.runId) return;
        const beat = script.beats[i];
        useDemoStore.getState().set({ beatIndex: i, chapter: beat.chapter });
        try {
          await this.exec(beat);
        } catch (err) {
          if ((err as Error).message === "__CANCELLED__") return;
          useDemoStore.getState().set({
            failures: [
              ...useDemoStore.getState().failures,
              { beatId: beat.id, reason: String((err as Error).message) },
            ],
          });
        }
      }
    } finally {
      if (runId === this.runId) this.fast = false;
    }
    if (this.cancelled || runId !== this.runId) return;
    useDemoStore.getState().set({ beatIndex: n, chapter: script.beats[n].chapter });
    await this.wait(600);
    try {
      await this.exec(script.beats[n]);
    } catch (err) {
      if ((err as Error).message !== "__CANCELLED__") console.warn("[demo] seek target failed:", err);
    }
    this.loopAlive = false;
    useDemoStore.getState().set({ status: "paused" });
  }

  private async runFrom(index: number): Promise<boolean> {
    if (!this.script) return false;
    const runId = this.runId;
    this.loopAlive = true;
    for (let i = index; i < this.script.beats.length; i++) {
      if (this.cancelled || runId !== this.runId) return false;
      const beat = this.script.beats[i];
      useDemoStore.getState().set({ beatIndex: i, chapter: beat.chapter });
      try {
        await this.exec(beat);
      } catch (err) {
        if ((err as Error).message === "__CANCELLED__") return false;
        if ((err as Error).message.startsWith("__REQUIRE__")) {
          useDemoStore.getState().set({
            status: "paused",
            blocker: beat.id,
            failures: [
              ...useDemoStore.getState().failures,
              { beatId: beat.id, reason: (err as Error).message },
            ],
          });
          this.loopAlive = false;
          return false;
        }
        useDemoStore.getState().set({
          failures: [
            ...useDemoStore.getState().failures,
            { beatId: beat.id, reason: String((err as Error).message) },
          ],
        });
        console.warn(`[demo] beat ${beat.id} failed, skipping:`, err);
      }
    }
    if (this.cancelled) return false;
    this.loopAlive = false;
    if (!this.queue) this.finish();
    return true;
  }

  /** Execute exactly one beat then stay paused (single-step). */
  async stepOnce(): Promise<void> {
    const d = useDemoStore.getState();
    if (!this.script || d.status === "done" || d.beatIndex >= d.totalBeats) return;
    if (this.loopAlive) {
      d.set({ status: "playing", blocker: null });
      // Release the gate for one beat, then re-pause right after.
      const resolver = this.pauseResolver;
      this.pauseResolver = null;
      resolver?.();
      d.set({ status: "paused" });
      return;
    }
    d.set({ status: "playing", blocker: null });
    const beat = this.script.beats[d.beatIndex];
    try {
      await this.exec(beat);
      d.set({ beatIndex: d.beatIndex + 1 });
    } catch (err) {
      if ((err as Error).message !== "__CANCELLED__") console.warn("[demo] step failed:", err);
    }
    d.set({ status: "paused" });
  }

  pause(): void {
    if (useDemoStore.getState().status === "playing") {
      useDemoStore.getState().set({ status: "paused" });
    }
  }

  resume(): void {
    const d = useDemoStore.getState();
    if (d.status === "done") {
      // Replay the script that just finished.
      if (d.scriptId) void this.start(d.scriptId);
      return;
    }
    d.set({ status: "playing", blocker: null });
    this.pauseResolver?.();
    this.pauseResolver = null;
    if (this.loopAlive) return;
    if (this.queue) void this.runQueue(d.beatIndex);
    else void this.runFrom(d.beatIndex);
  }

  stop(): void {
    this.cancelled = true;
    this.pauseResolver?.();
    this.queue = null;
    this.queueIndex = -1;
    useDemoStore.getState().set({ queued: null });
    this.stopVisual();
  }

  private stopVisual(): void {
    useDemoStore.getState().set({
      status: "idle",
      visible: false,
      tooltip: "",
      clicking: false,
      agendaScriptId: null,
      voiceAnswer: null,
      convPhase: null,
      convTurn: 0,
      fwBehavior: null,
    });
    this.clearHighlight();
  }

  setSpeed(speed: number): void {
    useDemoStore.getState().set({ speed });
  }

  private async exec(beat: Beat): Promise<void> {
    const a = beat.action;
    // Every beat drops the previous caption + highlight first.
    useDemoStore.getState().set({ tooltip: "" });
    this.clearHighlight();
    switch (a.t) {
      case "open":
        useApp.getState().openPatientDemo(a.scenario, true);
        await this.wait(900);
        break;
      case "goto":
        if (a.sessionId) useApp.getState().openAgent(a.sessionId);
        else useApp.getState().setScreen(a.screen);
        await this.wait(700);
        this.reanchor();
        await this.wait(320);
        break;
      case "wait":
        if (a.real && !this.fast) {
          // Wall-clock wait (not scaled by speed): used after a click whose
          // UI owns fixed timers, e.g. the eligibility 270 → 271 animation.
          await new Promise((r) => setTimeout(r, a.ms));
          if (this.cancelled) throw new Error("__CANCELLED__");
        } else {
          await this.wait(a.ms);
        }
        break;
      case "tooltip": {
        if (a.behavior) useDemoStore.getState().set({ fwBehavior: a.behavior });
        if (a.focus) await this.frameFor(a.focus, a.point);
        useDemoStore.getState().set({ tooltip: captionFor(a.key) });
        if (this.fast) {
          await this.wait(300);
          break;
        }
        const clipMs = await narration.start(a.key);
        if (clipMs === null) {
          await this.wait(a.ms ?? 3500);
          break;
        }
        let last = Number.POSITIVE_INFINITY;
        let stuck = 0;
        while (!narration.finished()) {
          const rem = narration.remainingMs();
          if (rem === null) break;
          const playing = useDemoStore.getState().status === "playing";
          if (playing) {
            if (rem >= last) {
              if (++stuck > 30) break;
            } else {
              stuck = 0;
              last = rem;
            }
          }
          await this.wait(100);
        }
        // A tiny tail so the last word lands before the next beat clears it.
        await this.wait(180);
        break;
      }
      case "cursor":
        await this.cursorBeat(a.target, {
          click: a.click,
          type: a.type,
          waitAfter: a.wait ?? 900,
          optional: a.optional,
        });
        break;
      case "voice":
        await this.voiceBeat(a);
        break;
      case "phase":
        useDemoStore.getState().set({ convPhase: a.value });
        await this.wait(520);
        break;
      case "fwbehavior":
        useDemoStore.getState().set({ fwBehavior: a.value });
        await this.wait(420);
        break;
      case "turn":
        useDemoStore.getState().set({ convTurn: a.value });
        await this.wait(340);
        break;
    }
  }

  /**
   * Drive one conversational-voice question end to end through the real
   * VoiceStep controls: patient phrase spoken → per-character streaming STT
   * transcript → the transcript becomes the answer. The AI prompt playback is
   * deliberately skipped in demos (it adds time without showing anything new).
   * When the script needs a specific branch, publish a scripted answer for
   * VoiceStep's buildAnswer() before clicking "Answer by voice".
   */
  private async voiceBeat(a: {
    stepId: string;
    answer?: { spoken: string; recognized: string; submit: string | string[] };
    streamWait?: number;
  }): Promise<void> {
    const store = useDemoStore.getState();
    if (a.answer) {
      store.set({ voiceAnswer: { stepId: a.stepId, ...a.answer } });
    }
    // Patient answers by voice; the transcript streams in character by
    //    character and the on-file answer is set when the stream completes.
    //    Wait for the real DOM state (speak button re-enabled + a non-empty
    //    transcript) instead of a blind timer, so the submit beat always finds
    //    the answer already written at any playback speed.
    const streamMs = a.streamWait ?? Math.max(2400, (a.answer?.recognized.length ?? 40) * 95);
    await this.cursorBeat(`action.${a.stepId}.speak`, { click: true, waitAfter: 300 });
    const transcriptSel = `[data-demo="voice.${a.stepId}.transcript"]`;
    const speakSel = `[data-demo="action.${a.stepId}.speak"]`;
    const deadline = Date.now() + Math.max(9000, streamMs * 2);
    while (Date.now() < deadline) {
      const btn = document.querySelector(speakSel) as HTMLButtonElement | null;
      const txt = (document.querySelector(transcriptSel)?.textContent ?? "").trim();
      const placeholder = /^(Press|Presione)/.test(txt);
      if (btn && !btn.disabled && txt && !placeholder) break;
      await this.wait(160);
    }
    await this.wait(240);
    useDemoStore.getState().set({ voiceAnswer: null });
  }

  private async cursorBeat(
    target: string,
    opts: { click?: boolean; type?: string; waitAfter: number; optional?: boolean }
  ): Promise<void> {
    const attempts = opts.optional ? 2 : 3;
    for (let i = 0; i < attempts; i++) {
      const found = await this.locate(target);
      if (found) {
        const el = found.el as HTMLElement;
        useDemoStore.getState().set({ visible: true, cursor: this.poseFor(found.rect) });
        await this.wait(reducedMotion ? 150 : 600);
        if (opts.type !== undefined) {
          this.typeInto(el, opts.type);
          await this.wait(opts.waitAfter);
          return;
        }
        if (opts.click) {
          useDemoStore.getState().set({ clicking: true });
          await this.wait(170);
          el.click();
          useDemoStore.getState().set({ clicking: false });
        }
        await this.wait(opts.waitAfter);
        return;
      }
      if (opts.optional) return;
      await this.wait(280);
    }
    const msg = `data-demo "${target}" not found`;
    if (opts.optional) return;
    throw new Error(opts.click ? `__REQUIRE__ ${msg}` : msg);
  }

  private async frameFor(
    id: string,
    point?: "tl" | "tr" | "bl" | "br"
  ): Promise<void> {
    this.clearHighlight();
    const found = await this.locate(id);
    if (!found) {
      console.warn(`[demo] frame: target "${id}" not found (caption plays without pointer)`);
      return;
    }
    const el = found.el as HTMLElement;
    el.dataset.hl = id;
    const r = found.rect;
    useDemoStore.getState().set({
      visible: true,
      cursor: this.poseFor(r, point),
      highlight: { id, rect: { x: r.x, y: r.y, w: r.width, h: r.height } },
    });
    await this.wait(reducedMotion ? 120 : 480);
  }

  private clearHighlight(): void {
    const marked = document.querySelectorAll<HTMLElement>("[data-hl]");
    for (const el of marked) delete el.dataset.hl;
    if (useDemoStore.getState().highlight) {
      useDemoStore.getState().set({ highlight: null });
    }
  }

  private reanchor(): void {
    useDemoStore.getState().set({
      visible: true,
      cursor: {
        x: Math.round(window.innerWidth * 0.42),
        y: Math.round(Math.min(window.innerHeight * 0.4, window.innerHeight - 240)),
      },
    });
  }

  private async scrollTo(el: Element): Promise<DOMRect> {
    const before = el.getBoundingClientRect();
    const port = scrollportHeight(el);
    const align = before.height > port * 0.8 ? "start" : "center";
    el.scrollIntoView({
      block: align,
      inline: "nearest",
      behavior: reducedMotion ? "auto" : "smooth",
    });
    let rect = el.getBoundingClientRect();
    const deadline = Date.now() + 900;
    while (Date.now() < deadline) {
      await this.wait(80);
      const next = el.getBoundingClientRect();
      const settled = Math.abs(next.top - rect.top) < 1 && Math.abs(next.left - rect.left) < 1;
      rect = next;
      if (settled) break;
    }
    return rect;
  }

  private findEl(id: string): Element | null {
    const all = Array.from(document.querySelectorAll<HTMLElement>("[data-demo]")).filter(
      (el) => el.dataset.demo === id
    );
    for (const el of all) {
      const r = el.getBoundingClientRect();
      const st = window.getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none") {
        return el;
      }
    }
    return all[0] ?? null;
  }

  private async locate(id: string): Promise<{ el: Element; rect: DOMRect } | null> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const el = this.findEl(id);
      if (el) {
        const rect = await this.scrollTo(el);
        if (rect.width > 0 && rect.height > 0) return { el, rect };
      }
      await this.wait(220);
    }
    const el = this.findEl(id);
    return el ? { el, rect: el.getBoundingClientRect() } : null;
  }

  private poseFor(rect: DOMRect, point?: "tl" | "tr" | "bl" | "br"): { x: number; y: number } {
    if (point) {
      const corners = {
        tl: { x: rect.left, y: rect.top },
        tr: { x: rect.right, y: rect.top },
        bl: { x: rect.left, y: rect.bottom },
        br: { x: rect.right, y: rect.bottom },
      } as const;
      const tip = corners[point];
      return {
        x: Math.round(Math.min(Math.max(tip.x + 7, 14), window.innerWidth - 14)),
        y: Math.round(Math.min(Math.max(tip.y + 11, 14), window.innerHeight - 14)),
      };
    }
    const x = rect.left + rect.width / 2;
    const y = rect.top + Math.min(rect.height / 2, 18);
    return {
      x: Math.round(Math.min(Math.max(x, 14), window.innerWidth - 14)),
      y: Math.round(Math.min(Math.max(y, 14), window.innerHeight - 14)),
    };
  }

  private typeInto(el: Element, value: string): void {
    const target = el as HTMLInputElement | HTMLTextAreaElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
      const proto =
        target.tagName === "TEXTAREA"
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      setter?.call(target, value);
      target.dispatchEvent(new Event("input", { bubbles: true }));
      target.dispatchEvent(new Event("change", { bubbles: true }));
      target.focus?.();
    } else {
      (el as HTMLElement).click();
    }
  }
}

export const demoRunner = new DemoRunner();

// Debug affordance: `__demoSeek("new-patient", 12)` in the console jumps to a beat.
if (typeof window !== "undefined") {
  (window as unknown as { __demoSeek?: (id: string, i: number) => Promise<void> }).__demoSeek =
    (id, i) => demoRunner.seek(id, i);
}
