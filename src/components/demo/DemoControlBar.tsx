// Bottom playback bar for the one-click demo. Ported from mailAutopilotForFS
// (src/components/demo/DemoControlBar.tsx): play/pause (Space), single-step
// (→), speed, restart, stop (Esc), chapter/beat progress, queue position.
import { useEffect } from "react";
import { Gauge, Pause, Play, RotateCcw, StepForward, X } from "lucide-react";
import { useDemoStore } from "../../demo/demoStore.ts";
import { demoRunner } from "../../demo/runner.ts";
import { SCRIPT_BY_ID } from "../../demo/scripts.ts";

const SPEEDS = [1, 2, 4];

export function DemoControlBar() {
  const status = useDemoStore((s) => s.status);
  const scriptId = useDemoStore((s) => s.scriptId);
  const beatIndex = useDemoStore((s) => s.beatIndex);
  const totalBeats = useDemoStore((s) => s.totalBeats);
  const chapter = useDemoStore((s) => s.chapter);
  const speed = useDemoStore((s) => s.speed);
  const blocker = useDemoStore((s) => s.blocker);
  const agendaScriptId = useDemoStore((s) => s.agendaScriptId);
  const queued = useDemoStore((s) => s.queued);
  const failures = useDemoStore((s) => s.failures);
  const set = useDemoStore((s) => s.set);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") {
        if (status !== "idle") demoRunner.stop();
        return;
      }
      if (agendaScriptId && (e.key === " " || e.key === "ArrowRight")) {
        e.preventDefault();
        demoRunner.dismissAgenda();
        return;
      }
      if (e.key === " ") {
        if (status === "idle") return;
        e.preventDefault();
        if (status === "playing") demoRunner.pause();
        else demoRunner.resume();
      }
      if (e.key === "ArrowRight" && status === "paused") void demoRunner.stepOnce();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [status, agendaScriptId]);

  if (status === "idle" || agendaScriptId) return null;
  const script = scriptId ? SCRIPT_BY_ID[scriptId] : null;
  const progress = totalBeats ? Math.round((beatIndex / totalBeats) * 100) : 0;
  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    set({ speed: next });
  };

  return (
    <div
      className="fixed bottom-3 left-1/2 z-[9997] w-[680px] max-w-[94vw] -translate-x-1/2 rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-2xl backdrop-blur"
      data-demo="demo.bar"
      data-status={status}
      data-script={scriptId ?? ""}
      data-beat={beatIndex}
      data-total={totalBeats}
      data-failures={failures.length}
    >
      {blocker && (
        <div data-demo="demo.blocker" className="mb-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-800">
          A required control could not be clicked ({blocker}) — use single-step (→) or restart.
        </div>
      )}
      <div className="flex items-center gap-2">
        {status === "playing" ? (
          <button
            data-demo="demo.pause"
            onClick={() => demoRunner.pause()}
            className="rounded-lg p-1.5 text-brand-800 hover:bg-soft"
            title="Pause (Space)"
          >
            <Pause size={15} />
          </button>
        ) : (
          <button
            data-demo="demo.play"
            onClick={() => demoRunner.resume()}
            className="rounded-lg p-1.5 text-brand-700 hover:bg-soft"
            title={status === "done" ? "Replay" : "Resume (Space)"}
          >
            <Play size={15} />
          </button>
        )}
        <button
          data-demo="demo.step"
          onClick={() => void demoRunner.stepOnce()}
          disabled={status !== "paused"}
          className="rounded-lg p-1.5 text-brand-800 hover:bg-soft disabled:opacity-30"
          title="Single step (→)"
        >
          <StepForward size={15} />
        </button>
        <button
          data-demo="demo.speed"
          onClick={cycleSpeed}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 font-mono text-[12.5px] text-brand-800 ring-1 ring-line"
          title="Playback speed"
        >
          <Gauge size={12} /> {speed}×
        </button>
        <button
          data-demo="demo.restart"
          onClick={() => scriptId && void demoRunner.start(scriptId)}
          className="rounded-lg p-1.5 text-brand-800 hover:bg-soft"
          title="Restart"
        >
          <RotateCcw size={14} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 text-[12.5px]">
            <span className="truncate font-semibold text-ink">
              {queued && (
                <span className="mr-1.5 rounded bg-brand-50 px-1.5 py-0.5 font-mono text-[11px] text-brand-700 ring-1 ring-brand-100">
                  {queued.index}/{queued.total}
                </span>
              )}
              {script ? script.name : ""}
              <span className="font-normal text-faint"> · {chapter}</span>
            </span>
            <span className="shrink-0 font-mono text-[11.5px] text-faint">
              {status === "done" ? "done" : `${beatIndex + 1}/${totalBeats}`}
            </span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-soft">
            <div
              className="h-full rounded-full bg-brand-500 transition-all duration-300"
              style={{
                width: queued
                  ? `${((queued.index - 1 + progress / 100) / queued.total) * 100}%`
                  : `${progress}%`,
              }}
            />
          </div>
        </div>
        <button
          data-demo="demo.stop"
          onClick={() => demoRunner.stop()}
          className="rounded-lg p-1.5 text-rose-700 hover:bg-rose-50"
          title="Stop (Esc)"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
