// The real consult for walkthrough 2. Every question and answer is a turn in
// the transcript, revealed one at a time by the demo director (`convTurn`).
// The active intake step renders its answer controls at the end while its
// question turn is on screen, so the question stays in the thread after it is
// answered.
import { Fragment, useEffect, useRef, type ReactNode } from "react";
import { Check, ImagePlus, PauseCircle, RotateCcw } from "lucide-react";
import { useDemoStore } from "../../demo/demoStore.ts";
import { CONVO_TURNS, PHASE_MARKERS } from "../../demo/conversation.ts";
import { getStep } from "../../flows.ts";

function noteIcon(note: string) {
  if (/Photo/i.test(note)) return <ImagePlus className="h-3 w-3" />;
  if (/skipped/i.test(note)) return <PauseCircle className="h-3 w-3" />;
  if (/Corrected|right arm/i.test(note)) return <RotateCcw className="h-3 w-3" />;
  return <Check className="h-3 w-3" />;
}

export default function AdaptiveConversation({
  children,
  currentStepId,
}: {
  children?: ReactNode;
  currentStepId?: string;
}) {
  const turn = useDemoStore((s) => s.convTurn);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [turn, currentStepId]);

  if (turn <= 0) return null;
  const shown = CONVO_TURNS.slice(0, turn);
  // Answer controls appear only once this step's question turn is on screen.
  const controlsReady =
    !currentStepId ||
    currentStepId === "intro" ||
    currentStepId === "clinicalReview" ||
    shown.some((t) => t.stepId === currentStepId);

  return (
    <section className="card overflow-hidden" data-demo="convo.card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="label">Live consult · James Whitfield</span>
          <span className="rounded-full bg-soft px-2 py-0.5 text-[10.5px] text-muted">
            {turn} / {CONVO_TURNS.length} turns
          </span>
        </div>
        <span className="text-[11px] text-muted">T2 · patient-reported · nothing is a finding yet</span>
      </div>

      <div className="space-y-3 bg-soft/35 px-5 py-4" data-demo="convo.transcript">
        {shown.map((t, i) => {
          const markers = PHASE_MARKERS.filter((m) => m.turn === i + 1);
          const text =
            t.text ?? (t.stepId ? getStep(t.stepId)?.prompt.en ?? t.stepId : "");
          return (
            <Fragment key={i}>
              {markers.map((m) => (
                <div
                  key={m.phase}
                  data-demo={`convo.phase.${m.phase.toLowerCase()}`}
                  className="flex items-center gap-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-faint"
                >
                  <span className="h-px flex-1 bg-line" />
                  {m.phase}
                  <span className="h-px flex-1 bg-line" />
                </div>
              ))}
              {t.role === "system" ? (
                <div className="mx-auto max-w-[92%] text-center text-[11.5px] text-faint">{text}</div>
              ) : (
                <div className={t.role === "patient" ? "flex justify-end" : "flex justify-start"}>
                  <div className="max-w-[88%]">
                    <div
                      className={
                        t.role === "patient"
                          ? "rounded-2xl rounded-br-md bg-brand-600 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-white"
                          : "rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink"
                      }
                      data-demo={`convo.turn.${i + 1}`}
                    >
                      {text}
                    </div>
                    {t.note && (
                      <div
                        className={`mt-1 flex items-center gap-1 text-[10.5px] text-muted ${
                          t.role === "patient" ? "justify-end" : "justify-start"
                        }`}
                      >
                        {noteIcon(t.note)} {t.note}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
        {children && controlsReady && <div className="pt-1">{children}</div>}
        <div ref={endRef} />
      </div>
    </section>
  );
}
