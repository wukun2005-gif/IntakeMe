// Opening agenda card: the seven walkthroughs with the one about to run lit.
// Purely visual — the runner owns the window, clicking dismisses it early.
import { AGENDA } from "../../demo/agenda.ts";
import { useDemoStore } from "../../demo/demoStore.ts";
import { demoRunner } from "../../demo/runner.ts";
import { cx } from "../ui";

export function AgendaCard() {
  const agendaScriptId = useDemoStore((s) => s.agendaScriptId);
  const queued = useDemoStore((s) => s.queued);
  if (!agendaScriptId) return null;

  return (
    <div
      className="demo-fade fixed inset-0 z-[10001] flex cursor-pointer items-center justify-center bg-brand-950/55 px-4 backdrop-blur-[2px]"
      data-demo="demo.agenda"
      data-script={agendaScriptId}
      onClick={() => demoRunner.dismissAgenda()}
      title="Click to start now"
    >
      <div className="demo-pop w-[min(900px,94vw)] rounded-2xl bg-surface px-6 py-6 shadow-2xl ring-1 ring-black/10 sm:px-8 sm:py-7">
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
          <div className="label">One-click demo · captions + voiceover</div>
          {queued && (
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-100">
              Playing all · {queued.index}/{queued.total}
            </span>
          )}
        </div>
        <h2 className="mb-4 text-[19px] font-semibold tracking-[-0.01em] text-ink">
          Seven walkthroughs, played end to end
        </h2>
        <ul className="space-y-1.5">
          {AGENDA.map((row) => {
            const active = row.scriptId === agendaScriptId;
            return (
              <li
                key={row.scriptId}
                data-demo={`demo.agenda.${row.scriptId}`}
                data-active={active ? "true" : "false"}
                className={cx(
                  "flex flex-col gap-0.5 rounded-xl px-4 py-2.5 transition-colors sm:flex-row sm:items-baseline sm:gap-4",
                  active ? "bg-brand-600 text-white shadow-md" : "text-muted"
                )}
              >
                <span
                  className={cx(
                    "shrink-0 text-[14px] font-semibold sm:w-[270px]",
                    active ? "text-white" : "text-ink"
                  )}
                >
                  {row.name}
                </span>
                <span className={cx("text-[12.5px] leading-snug", active ? "text-white/95" : "")}>
                  {row.blurb}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-center text-[11.5px] text-faint">
          Click anywhere or press Space to start now · Esc stops the demo
        </p>
      </div>
    </div>
  );
}
